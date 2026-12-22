import type { RoundResult } from "../game/scoring";
import { t } from "../i18n";
import type { Mood } from "../story/characters";

export interface RoundOutcome {
  result: RoundResult;
  /** Extra reveal content (e.g. the full answer list), or null. */
  details: HTMLElement | null;
  mood: Mood;
}

export function moodFor(result: RoundResult): Mood {
  if (result.busted || result.fraction === 0) return "sad";
  return result.fraction >= 0.75 ? "wow" : "happy";
}

/** The credit line under images. Some sources require their own "Image credit: ..." wording, which needs no second label. */
export function creditText(credits: string[]): string {
  const text = credits.join("; ");
  return /^image credit/i.test(text) ? text : `${t("images.credit")}${t("punct.colon")}${text}`;
}

/** Restart a CSS animation class on an element. */
export function replay(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
