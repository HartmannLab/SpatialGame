// Scoring rules. Every round yields a fraction in [0, 1]; a session's score is the mean fraction,
// which maps onto the scale ladder (from planet Earth down to molecules).
import type { NameRoundT, PickRoundT, ScaleLevelT, TierT } from "../content/schema";

export const TIER_POINTS: Record<TierT, number> = { 1: 10, 2: 25, 3: 50 };
export const SESSION_ROUNDS = 5;

export interface RoundResult {
  roundId: string;
  type: "pick" | "name" | "spot";
  points: number;
  maxPoints: number;
  fraction: number;
  busted?: boolean;
}

/** Pick until you bust: valid picks earn tier points; a wrong pick ends the round and halves them. */
export function scorePick(round: Pick<PickRoundT, "id" | "candidates">, pickedIds: string[], busted: boolean): RoundResult {
  const byId = new Map(round.candidates.map((c) => [c.id, c]));
  const maxPoints = round.candidates.filter((c) => c.valid).reduce((s, c) => s + TIER_POINTS[c.tier!], 0);
  let points = 0;
  for (const id of pickedIds) {
    const c = byId.get(id);
    if (c?.valid) points += TIER_POINTS[c.tier!];
  }
  if (busted) points = Math.floor(points / 2);
  return { roundId: round.id, type: "pick", points, maxPoints, fraction: maxPoints ? points / maxPoints : 0, busted };
}

/** Name it: one accepted answer, worth its tier. Obvious answers float, rare ones sink in. */
export function scoreName(round: Pick<NameRoundT, "id" | "answers">, answerIndex: number | null): RoundResult {
  const maxPoints = TIER_POINTS[3];
  const points = answerIndex === null ? 0 : TIER_POINTS[round.answers[answerIndex].tier];
  return { roundId: round.id, type: "name", points, maxPoints, fraction: points / maxPoints };
}

export const DEFAULT_PAR_POINTS = 150;

/** Name as many as you can: distinct accepted answers add up; reaching par gives a full score. */
export function scoreNameMulti(round: Pick<NameRoundT, "id" | "answers" | "par_points">, answerIndices: number[]): RoundResult {
  const par = round.par_points ?? DEFAULT_PAR_POINTS;
  const points = [...new Set(answerIndices)].reduce((sum, i) => sum + TIER_POINTS[round.answers[i].tier], 0);
  return { roundId: round.id, type: "name", points, maxPoints: par, fraction: Math.min(1, points / par) };
}

/** Spot the region: each distinct target hit counts, up to the number of taps. */
export function scoreSpot(roundId: string, hits: number, taps: number, targetCount: number): RoundResult {
  const reachable = Math.max(1, Math.min(taps, targetCount));
  const fraction = Math.min(1, hits / reachable);
  const maxPoints = 50;
  return { roundId, type: "spot", points: Math.round(fraction * maxPoints), maxPoints, fraction };
}

export function sessionFraction(results: RoundResult[]): number {
  if (!results.length) return 0;
  return results.reduce((s, r) => s + r.fraction, 0) / results.length;
}

/** Map a session fraction onto the ladder: 0 = the first (largest) level, 1 = the smallest. */
export function ladderIndex(fraction: number, levelCount: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  return Math.min(levelCount - 1, Math.round(f * (levelCount - 1)));
}

export function ladderLevel<T extends ScaleLevelT>(fraction: number, levels: T[]): T {
  return levels[ladderIndex(fraction, levels.length)];
}

/** One emoji per round, on the game's scale theme: how deep that round let you zoom. */
export function resultTile(r: RoundResult): string {
  if (r.busted) return "💥";
  if (r.fraction >= 0.75) return "🧬";
  if (r.fraction >= 0.4) return "🔬";
  if (r.fraction > 0) return "🫁";
  return "🌍";
}
