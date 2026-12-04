import type { RoundResult } from "../game/scoring";
import { sprite } from "../art/sprites";
import { h } from "../ui/dom";

export type Mood = "happy" | "wow" | "sad";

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

export function alienSays(text: string, mood: Mood = "happy"): HTMLElement {
  const id = mood === "wow" ? "alien-wow" : mood === "sad" ? "alien-sad" : "alien";
  return h("div", { class: "alien-says" }, sprite(id, 3, "bob"), h("div", { class: "bubble" }, text));
}

/** Restart a CSS animation class on an element. */
export function replay(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
