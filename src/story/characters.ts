// The two hosts. Both are fictional aliens and playful easter eggs, not portraits of real people,
// and nothing in the game should suggest that anyone endorses it.
import type { SpeakerT } from "../content/schema";

export type Mood = "happy" | "wow" | "sad";

export interface Character {
  nameKey: "char.lumma" | "char.noly";
  /** Which side of the screen the character speaks from. */
  side: "left" | "right";
}

export const CHARACTERS: Record<SpeakerT, Character> = {
  lumma: { nameKey: "char.lumma", side: "left" },
  noly: { nameKey: "char.noly", side: "right" },
};

export function spriteId(speaker: SpeakerT, mood: Mood): string {
  return mood === "happy" ? speaker : `${speaker}-${mood}`;
}
