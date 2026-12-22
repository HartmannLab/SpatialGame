// Which rounds make up a session, and in which order (rules from the lead, 2026-12-22). Pure and deterministic: the
// same shuffled pool always gives the same session, so everyone gets the same Daily.
import type { RoundT } from "../content/schema";

/** What the player physically does in a round. Image picks and text picks feel different, so they count apart. */
export type Interaction = "pick-text" | "pick-image" | "spot" | "name" | "estimate";
export interface Traits {
  interaction: Interaction;
  /** A "name as many as you can" round. */
  multi: boolean;
}

export function traitsOf(r: RoundT): Traits {
  if (r.type === "pick") return { interaction: r.image || r.candidates.some((c) => c.image) ? "pick-image" : "pick-text", multi: false };
  return { interaction: r.type, multi: r.type === "name" && r.multi };
}

const isImage = (t: Traits) => t.interaction === "spot" || t.interaction === "pick-image";

export const SESSION_RULES = {
  /** "Name as many as you can" rounds per session. */
  multi: { min: 1, max: 2 },
  /** Timed typing rounds in all (more could not be spread out). */
  maxTyping: 3,
  /** "Guess the number" rounds, so they stay a surprise. */
  maxEstimate: 1,
  minImages: 2,
  minSpot: 1,
  /** An image comes up at least once within this many opening rounds. */
  imageWithin: 2,
  /** Never more than this many rounds in a row with the same interaction. */
  maxRun: 2,
};

/**
 * Picks n rounds from a shuffled pool: first one spot round, one "name as many" round and enough image rounds (each
 * the first of its kind in the shuffle), then the rest in shuffle order within the caps. Rules the pool cannot meet
 * are dropped rather than leaving the session short.
 */
export function composeSession<T>(order: readonly T[], n: number, traits: (r: T) => Traits): T[] {
  const picked = new Set<T>();
  const count = (test: (t: Traits) => boolean) => [...picked].filter((r) => test(traits(r))).length;
  const fits = (t: Traits) =>
    (!t.multi || count((x) => x.multi) < SESSION_RULES.multi.max) &&
    (t.interaction !== "name" || count((x) => x.interaction === "name") < SESSION_RULES.maxTyping) &&
    (t.interaction !== "estimate" || count((x) => x.interaction === "estimate") < SESSION_RULES.maxEstimate);
  const need = (min: number, test: (t: Traits) => boolean) => {
    for (const r of order) {
      if (count(test) >= min || picked.size >= n) return;
      if (!picked.has(r) && test(traits(r)) && fits(traits(r))) picked.add(r);
    }
  };
  need(SESSION_RULES.minSpot, (t) => t.interaction === "spot");
  need(SESSION_RULES.multi.min, (t) => t.multi);
  need(SESSION_RULES.minImages, isImage);
  for (const r of order) if (picked.size < n && !picked.has(r) && fits(traits(r))) picked.add(r);
  for (const r of order) if (picked.size < n) picked.add(r);
  return arrange(order.filter((r) => picked.has(r)), traits);
}

/** The first ordering (closest to the given one) that opens well and never repeats an interaction three times in a row. */
export function arrange<T>(rounds: readonly T[], traits: (r: T) => Traits): T[] {
  const runs = (seq: T[]) => {
    const tail = seq.slice(-(SESSION_RULES.maxRun + 1)).map((r) => traits(r).interaction);
    return tail.length <= SESSION_RULES.maxRun || new Set(tail).size > 1;
  };
  const opens = (seq: T[]) =>
    (seq.length !== 1 || traits(seq[0]).interaction !== "name") &&
    (seq.length !== SESSION_RULES.imageWithin || seq.some((r) => isImage(traits(r))));
  const search = (ok: (seq: T[]) => boolean): T[] | null => {
    const walk = (seq: T[], left: readonly T[]): T[] | null => {
      if (!left.length) return seq;
      for (const r of left) {
        const next = [...seq, r];
        const found = ok(next) ? walk(next, left.filter((x) => x !== r)) : null;
        if (found) return found;
      }
      return null;
    };
    return walk([], rounds);
  };
  return search((s) => opens(s) && runs(s)) ?? search(opens) ?? search(runs) ?? rounds.slice();
}
