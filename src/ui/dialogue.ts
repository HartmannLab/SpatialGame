// Speech bubbles for the two hosts, and the per-mode reveal view
// (education: a short dialogue; expert: a neutral note).
import type { RevealT, SpeakerT } from "../content/schema";
import type { Mode } from "../game/daily";
import { lt, t } from "../i18n";
import { CHARACTERS, type Mood } from "../story/characters";
import { h } from "./dom";
import { hostSprite } from "./host";

export function say(speaker: SpeakerT, text: string, mood: Mood = "happy", scale = 3): HTMLElement {
  const c = CHARACTERS[speaker];
  return h(
    "div",
    { class: `say ${c.side}` },
    hostSprite(speaker, mood, scale).el,
    h("div", { class: "bubble" }, h("span", { class: "speaker" }, t(c.nameKey)), text),
  );
}

export function note(text: string): HTMLElement {
  return h("div", { class: "note" }, h("span", { class: "note-label" }, t("reveal.note")), text);
}

/** The round's reveal. The first speaker reacts to the player's result; the other answers. */
export function revealView(reveal: RevealT, mode: Mode, mood: Mood): HTMLElement {
  if (!Array.isArray(reveal)) return mode === "expert" ? note(lt(reveal)) : say("lumma", lt(reveal), mood);
  if (mode === "expert") return note(reveal.map((l) => lt(l.text)).join(" "));
  return h("div", { class: "dialogue" }, ...reveal.map((l, i) => say(l.speaker, lt(l.text), i === 0 ? mood : "happy")));
}

/** A reveal's take-home message without speaker names, for the end-of-game recap. */
export function revealSummary(reveal: RevealT): string {
  return Array.isArray(reveal) ? reveal.map((l) => lt(l.text)).join(" ") : lt(reveal);
}

/** Plain text of a reveal, for the review page. */
export function revealText(reveal: RevealT): string {
  if (!Array.isArray(reveal)) return lt(reveal);
  return reveal.map((l) => `${t(CHARACTERS[l.speaker].nameKey)}: ${lt(l.text)}`).join("  ");
}
