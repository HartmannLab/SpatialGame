// Content review page (#review): every round with its answers, decoys, notes, sources and review status,
// so group members can validate content in the browser without touching git or YAML.
import { allRounds, ladder } from "../content";
import type { RoundT, TargetT } from "../content/schema";
import { multiPar, nameAnswerPoints, pickCandidatePoints } from "../game/scoring";
import { lt } from "../i18n";
import { cloneCanvas, renderImage } from "../images";
import { makeCanvas, pathPolygon } from "../images/geometry";
import { revealText } from "./dialogue";
import { clear, h } from "./dom";

function withTargets(src: HTMLCanvasElement, targets: TargetT[]): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(src.width, src.height);
  ctx.drawImage(src, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffd75e";
  ctx.setLineDash([8, 5]);
  for (const tg of targets) {
    if (tg.shape === "circle") {
      ctx.beginPath();
      ctx.arc(tg.cx * src.width, tg.cy * src.height, tg.r * src.width, 0, Math.PI * 2);
    } else pathPolygon(ctx, tg.points, src.width);
    ctx.stroke();
  }
  return canvas;
}

/** Long lists are folded by default so the question itself stays easy to read. */
const FOLD_OVER = 12;
function collapsible(title: string, items: HTMLElement[]): HTMLElement {
  const list = h("ul", { class: "review-list" }, ...items);
  if (items.length <= FOLD_OVER) return h("div", {}, h("p", { class: "list-title" }, title), list);
  return h("details", { class: "review-fold" }, h("summary", {}, `${title}: tap to expand`), list);
}

function body(r: RoundT): HTMLElement {
  if (r.type === "pick") {
    return h(
      "ul",
      { class: "review-list" },
      ...r.candidates.map((c) => {
        const li = h(
          "li",
          { class: c.valid ? "ok" : "no" },
          h("strong", {}, `${c.valid ? "✓" : "✗"} ${c.label ? lt(c.label) : c.id}`),
          c.valid ? ` · tier ${c.tier} (+${pickCandidatePoints(r, c.tier!)} of 100)` : " · decoy",
          c.note ? h("div", { class: "muted" }, lt(c.note)) : null,
        );
        if (c.image) {
          const holder = h("div", { class: "review-thumb" });
          li.prepend(holder);
          void renderImage(c.image, 300).then((g) => holder.append(cloneCanvas(g.canvas)));
        }
        return li;
      }),
    );
  }
  if (r.type === "name") {
    const answers = r.answers.map((a) =>
      h(
        "li",
        { class: "ok" },
        h("strong", {}, a.canonical),
        ` · tier ${a.tier}`,
        a.aliases.length ? h("span", { class: "muted" }, ` · also: ${a.aliases.join(", ")}`) : null,
        a.note ? h("div", { class: "muted" }, lt(a.note)) : null,
      ),
    );
    const wrong = r.wrong.map((w) => h("li", { class: "no" }, h("strong", {}, `✗ ${w.text}`), h("div", { class: "muted" }, lt(w.note))));
    const tiers = ([1, 2, 3] as const).map((t) => `tier ${t}: ${r.answers.filter((a) => a.tier === t).length}`).join(", ");
    return h(
      "div",
      {},
      h("p", { class: "muted" }, `${r.multi ? "Name as many as you can (worth 120)" : `One answer (tier 1/2/3 = ${nameAnswerPoints(1)}/${nameAnswerPoints(2)}/${nameAnswerPoints(3)} of 100)`} · timer ${r.time_limit_s} s${r.multi ? ` · full score at about ${Math.round(multiPar(r))} answers (one every ${r.seconds_per_answer ?? 5} s); tier 2/3 answers count 1.5×/2×` : ""}`),
      collapsible(`${r.answers.length} accepted answers (${tiers})`, answers),
      wrong.length ? collapsible(`${wrong.length} known wrong answers`, wrong) : null,
    );
  }
  const holder = h("div", { class: "review-spot" });
  void renderImage(r.image, 600, r.targets ?? []).then((g) => holder.append(withTargets(g.canvas, r.targets?.length ? r.targets : g.targets)));
  return h("div", {}, h("p", { class: "muted" }, `${r.taps} tap(s); targets outlined in yellow`), holder);
}

export function showReview(): void {
  const root = document.getElementById("app")!;
  clear(root);
  root.append(
    h("header", { class: "title" }, h("h1", {}, "Content review"), h("a", { href: "#" }, "← back to the game")),
    h("p", { class: "muted" }, `${allRounds.length} rounds. Check facts, decoys, tiers and wording; send corrections to the maintainer with the round id.`),
  );
  for (const r of allRounds) {
    root.append(
      h(
        "section",
        { class: "card review", id: r.id },
        h("p", { class: "muted" }, `${r.id} · ${r.mode} · ${r.type} · `, h("span", { class: r.status === "draft" ? "badge" : "badge ok" }, r.status)),
        h("h2", {}, lt(r.prompt)),
        r.prompt_note ? h("p", { class: "prompt-note" }, lt(r.prompt_note)) : null,
        body(r),
        h("p", {}, h("strong", {}, "Reveal: "), revealText(r.reveal)),
        h("p", {}, h("strong", {}, "Sources: "), ...r.sources.map((s, i) => [i ? "; " : "", s.url ? h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.label) : s.label]).flat()),
        h(
          "p",
          { class: "muted" },
          `Drafted by ${r.review.drafted_by}; reviewed by ${r.review.reviewed_by.join(", ") || "nobody yet"}`,
          r.review.notes ? h("div", { class: "review-notes" }, `Notes: ${r.review.notes}`) : null,
        ),
      ),
    );
  }
  root.append(
    h(
      "section",
      { class: "card review" },
      h("h2", {}, "Scale ladder"),
      h("ul", { class: "review-list" }, ...ladder.levels.map((l) => h("li", {}, h("strong", {}, `${lt(l.name)} · ${l.size_label}`), h("div", { class: "muted" }, lt(l.fact))))),
    ),
  );
}
