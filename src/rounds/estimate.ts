// Guess the number: type an estimate; the closer it is (on a log scale), the more points.
import type { EstimateRoundT } from "../content/schema";
import { formatEstimate, parseNumber } from "../game/number";
import { estimateOff, estimateTolerance, scoreEstimate } from "../game/scoring";
import { localNumber, lt, t } from "../i18n";
import { h } from "../ui/dom";
import { moodFor, type RoundOutcome } from "./common";

type EstimateLike = Pick<EstimateRoundT, "answer" | "full_range" | "tolerance" | "dimensions" | "unit">;

/** A value with the round's unit, written the local way ("10,000×", "180 hairs", French "10 000×"). */
export function estimateValue(round: Pick<EstimateRoundT, "unit">, n: number): string {
  const unit = lt(round.unit);
  const gap = unit && /^\p{L}/u.test(unit) ? " " : "";
  return `${localNumber(formatEstimate(n))}${gap}${unit}`;
}

/** "2", "1.5" or "30": how many times off, rounded for reading. */
function factorText(f: number): string {
  return localNumber(String(f < 10 ? Math.round(f * 10) / 10 : Math.round(f)));
}

/** Two significant digits, for the ends of the scale (1,581 -> 1,600). */
const nice = (n: number) => Number(n.toPrecision(2));

/** A log-scale bar from 10^tolerance below the answer to 10^tolerance above, with the full-score band and both marks. */
function scaleBar(round: EstimateLike, guess: number | undefined): HTMLElement {
  const tol = estimateTolerance(round);
  const span = 2 * tol;
  const lo = Math.log10(round.answer) - tol;
  const pos = (x: number) => Math.min(100, Math.max(0, ((Math.log10(x) - lo) / span) * 100));
  const [a, b] = round.full_range ?? [round.answer, round.answer];
  const bar = h(
    "div",
    { class: "estimate-bar", "aria-hidden": "true" },
    h("div", { class: "estimate-band", style: `left:${pos(a)}%;width:${Math.max(1.5, pos(b) - pos(a))}%` }),
    h("div", { class: "estimate-mark answer", style: `left:${pos(round.answer)}%` }),
  );
  if (guess !== undefined) {
    const p = pos(guess);
    bar.append(h("div", { class: `estimate-mark guess${p === 0 || p === 100 ? " out" : ""}`, style: `left:${p}%` }));
  }
  return h(
    "div",
    { class: "estimate-scale" },
    bar,
    h("div", { class: "estimate-ends" }, h("span", {}, estimateValue(round, nice(10 ** lo))), h("span", {}, estimateValue(round, nice(10 ** (lo + span))))),
  );
}

/** The reveal: the answer, the player's guess, the scale bar and where the answer comes from. */
export function estimateDetails(round: EstimateRoundT, guess: number | undefined): HTMLElement {
  const range = round.full_range
    ? ` (${t("estimate.range", { low: estimateValue(round, round.full_range[0]), high: estimateValue(round, round.full_range[1]) })})`
    : "";
  return h(
    "div",
    { class: "estimate-reveal" },
    h("p", { class: "your-answer" }, h("strong", {}, t("estimate.answer", { value: estimateValue(round, round.answer) })), range),
    guess !== undefined ? h("p", {}, t("estimate.yours", { value: estimateValue(round, guess) })) : "",
    scaleBar(round, guess),
    h("p", { class: "muted" }, lt(round.explain)),
  );
}

export function playEstimate(round: EstimateRoundT, mount: HTMLElement): Promise<RoundOutcome> {
  const input = h("input", {
    type: "text",
    inputmode: "decimal",
    class: "name-input estimate-input",
    placeholder: t("estimate.placeholder"),
    autocomplete: "off",
    enterkeyhint: "go",
    "aria-label": t("estimate.placeholder"),
  });
  const unit = lt(round.unit);
  const go = h("button", { class: "btn primary", type: "submit" }, t("estimate.submit"));
  const form = h("form", { class: "name-form estimate-form" }, input, unit ? h("span", { class: "estimate-unit" }, unit) : "", go);
  const feedback = h("p", { class: "status" }, t("estimate.hint"));
  mount.append(form, feedback);
  setTimeout(() => input.focus(), 50);

  return new Promise((resolve) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const guess = parseNumber(input.value);
      if (guess === null || guess <= 0) {
        feedback.textContent = t("estimate.invalid");
        feedback.classList.add("bad-text");
        return;
      }
      input.disabled = true;
      go.disabled = true;
      const result = scoreEstimate(round, guess);
      const off = estimateOff(round, guess);
      feedback.classList.remove("bad-text");
      feedback.classList.add(result.fraction >= 0.5 ? "good-text" : "bad-text");
      feedback.textContent =
        off.direction === "on" ? t("estimate.on", { points: result.points }) : t(`estimate.${off.direction}`, { factor: factorText(off.factor), points: result.points });
      resolve({ result, details: estimateDetails(round, guess), mood: moodFor(result) });
    });
  });
}
