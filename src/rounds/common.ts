import type { RoundResult } from "../game/scoring";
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

/** Restart a CSS animation class on an element. */
export function replay(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
