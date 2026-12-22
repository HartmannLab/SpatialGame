// Pick until you bust: tap valid candidates one by one; Stop banks; a wrong pick ends the round at half points.
import type { PickRoundT } from "../content/schema";
import { shuffled } from "../game/rng";
import { pickCandidatePoints, pickPointsSoFar, scorePick } from "../game/scoring";
import { lt, t } from "../i18n";
import { cloneCanvas, renderImage } from "../images";
import { MULTIPLEX_CHANNELS } from "../images/multiplex";
import { h } from "../ui/dom";
import { returnStamp, seenStamp } from "../ui/ink";
import { creditText, moodFor, replay, type RoundOutcome } from "./common";
import { singleColumn } from "./layout";

function legend(): HTMLElement {
  return h(
    "div",
    { class: "legend" },
    h("span", { class: "legend-title" }, t("legend")),
    ...MULTIPLEX_CHANNELS.map((c) => h("span", { class: "legend-item" }, h("i", { style: `background:${c.color}` }), c.marker)),
  );
}

export function playPick(round: PickRoundT, mount: HTMLElement): Promise<RoundOutcome> {
  const order = shuffled(round.candidates);
  const hasImages = order.some((c) => c.image);
  const usesMultiplex = order.some((c) => c.image && "generator" in c.image && c.image.generator === "multiplex");
  const picked: string[] = [];
  let points = 0;
  let ended = false;

  // The rules come before the options: below ten of them, a phone would hide them until the first mistake.
  const hint = h("p", { class: "status pick-hint" }, t("pick.hint"));
  const status = h("p", { class: "status", role: "status" });
  // Long text labels get one full-width button per row, so they stay readable on a phone.
  const longLabels = singleColumn(order);
  const grid = h("div", { class: `pick-grid ${hasImages ? "images" : "chips"}${longLabels ? " single" : ""}` });
  const stopBtn = h("button", { class: "btn secondary", type: "button" }, t("pick.stopEmpty"));
  const buttons = new Map<string, HTMLButtonElement>();
  // A photo is stamped on the picture itself, so the stamp stays there when the notes appear underneath.
  const stampOn = (b: HTMLElement) => b.querySelector(".cand-img") ?? b;
  for (const c of order) {
    const btn = h("button", { class: "cand", type: "button" });
    if (c.image) {
      if (!c.label && "alt" in c.image) btn.setAttribute("aria-label", lt(c.image.alt));
      const holder = h("div", { class: "cand-img" });
      btn.append(holder);
      void renderImage(c.image, 300).then((g) => holder.append(cloneCanvas(g.canvas)));
    }
    if (c.label) btn.append(h("span", { class: "cand-label" }, lt(c.label)));
    buttons.set(c.id, btn);
    grid.append(btn);
  }
  // The image the question is about, if any, sits above the options at full width.
  let asked: HTMLElement | "" = "";
  if (round.image) {
    asked = h("div", { class: "asked-image" });
    if ("alt" in round.image) {
      asked.setAttribute("role", "img");
      asked.setAttribute("aria-label", lt(round.image.alt));
    }
    const holder = asked;
    void renderImage(round.image, 600).then((g) => holder.append(cloneCanvas(g.canvas)));
  }
  const credits = [...new Set([round.image, ...order.map((c) => c.image)].flatMap((i) => (i && "src" in i ? [`${i.credit} (${i.license})`] : [])))];
  const creditLine = credits.length ? h("p", { class: "img-credit" }, creditText(credits)) : "";
  const bar = h("div", { class: "actions pick-bar" }, stopBtn);
  mount.append(asked, hint, usesMultiplex ? legend() : "", grid, creditLine, status, bar);

  return new Promise((resolve) => {
    const finish = (busted: boolean, message: string) => {
      ended = true;
      for (const c of order) {
        const b = buttons.get(c.id)!;
        b.disabled = true;
        if (!picked.includes(c.id)) {
          b.classList.add(c.valid ? "missed" : "decoy");
          if (c.valid) b.append(h("span", { class: "cand-tier" }, `${t("pick.missed")} · ${t(`tier.${c.tier!}`)}`));
        }
        if (c.note) b.append(h("span", { class: "cand-note" }, lt(c.note)));
      }
      bar.remove();
      status.textContent = message;
      status.classList.add(busted ? "bad-text" : "good-text");
      const result = scorePick(round, picked, busted);
      resolve({ result, details: null, mood: moodFor(result) });
    };

    for (const c of order) {
      const b = buttons.get(c.id)!;
      b.addEventListener("click", () => {
        if (ended || picked.includes(c.id)) return;
        picked.push(c.id);
        if (c.valid) {
          points = pickPointsSoFar(round, picked);
          b.classList.add("good", `tier-${c.tier}`);
          b.disabled = true;
          stampOn(b).append(seenStamp(c.tier!, pickCandidatePoints(round, c.tier!)));
          replay(b, "pop");
          stopBtn.textContent = t("pick.stop", { points });
          bar.classList.add("sticky"); // with points at stake, Stop stays in reach however long the list is
          const allFound = order.every((x) => !x.valid || picked.includes(x.id));
          if (allFound) finish(false, t("pick.perfect"));
        } else {
          b.classList.add("bad");
          stampOn(b).append(returnStamp());
          replay(b, "shake");
          finish(true, t("pick.bust"));
        }
      });
    }
    stopBtn.addEventListener("click", () => {
      if (!ended) finish(false, picked.length ? t("pick.banked", { points }) : t("name.none"));
    });
  });
}
