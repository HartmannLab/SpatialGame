// Name it: type one answer before the timer ends. Retries are allowed until time is up.
import type { NameRoundT, TierT } from "../content/schema";
import { matchAnswer } from "../game/match";
import { scoreName, TIER_POINTS } from "../game/scoring";
import { lt, t } from "../i18n";
import { h } from "../ui/dom";
import { moodFor, replay, type RoundOutcome } from "./common";

const SHOWN_PER_TIER = 10;

function answerList(round: NameRoundT, chosen: number | null): HTMLElement {
  const el = h("div", { class: "answer-list" });
  if (chosen !== null) {
    const a = round.answers[chosen];
    el.append(h("p", { class: "your-answer" }, h("strong", {}, `${t("name.yourAnswer")}: ${a.canonical}`), a.note ? ` · ${lt(a.note)}` : ""));
  }
  for (const tier of [3, 2, 1] as TierT[]) {
    const names = round.answers.filter((a) => a.tier === tier).map((a) => a.canonical);
    if (!names.length) continue;
    const shown = names.slice(0, SHOWN_PER_TIER).join(", ");
    const more = names.length > SHOWN_PER_TIER ? ` ${t("name.more", { n: names.length - SHOWN_PER_TIER })}` : "";
    el.append(h("p", { class: `tier-line tier-${tier}` }, h("span", { class: "tier-tag" }, `${t(`tier.${tier}`)} · ${TIER_POINTS[tier]}`), ` ${shown}${more}`));
  }
  return el;
}

export function playName(round: NameRoundT, mount: HTMLElement): Promise<RoundOutcome> {
  const input = h("input", {
    type: "text",
    class: "name-input",
    placeholder: t("name.placeholder"),
    autocomplete: "off",
    autocorrect: "off",
    autocapitalize: "off",
    spellcheck: "false",
    enterkeyhint: "go",
    "aria-label": t("name.placeholder"),
  });
  const go = h("button", { class: "btn primary", type: "submit" }, t("name.submit"));
  const form = h("form", { class: "name-form" }, input, go);
  const fill = h("div", { class: "timer-fill" });
  const feedback = h("p", { class: "status" }, t("name.hint"));
  mount.append(h("div", { class: "timer" }, fill), form, feedback);
  setTimeout(() => input.focus(), 50);

  return new Promise((resolve) => {
    const total = round.time_limit_s * 1000;
    const start = performance.now();
    let done = false;
    let raf = 0;

    const end = (idx: number | null, message: string, good: boolean) => {
      done = true;
      cancelAnimationFrame(raf);
      input.disabled = true;
      go.disabled = true;
      feedback.textContent = message;
      feedback.classList.add(good ? "good-text" : "bad-text");
      const result = scoreName(round, idx);
      resolve({ result, details: answerList(round, idx), mood: moodFor(result) });
    };

    const tick = () => {
      if (done) return;
      const left = total - (performance.now() - start);
      fill.style.width = `${Math.max(0, left / total) * 100}%`;
      fill.classList.toggle("hurry", left < 5000);
      if (left <= 0) end(null, t("name.timeUp"), false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (done || !input.value.trim()) return;
      const m = matchAnswer(round, input.value);
      if (m.kind === "answer") {
        const a = round.answers[m.index];
        end(m.index, t("name.accepted", { answer: a.canonical, tier: t(`tier.${a.tier}`), points: TIER_POINTS[a.tier] }), true);
        return;
      }
      feedback.textContent = m.kind === "wrong" ? lt(round.wrong[m.index].note) : t("name.notFound");
      replay(input, "shake");
      input.select();
    });
  });
}
