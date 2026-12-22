// Scoring rules. Every round is worth the same budget (100 points; open "name as many" rounds 120, as they take
// longer and are less bounded), so no round dominates a session. A session's score is the share of all available
// points, which maps onto the scale ladder (from planet Earth down to molecules): the deepest level needs ~96%.
import type { EstimateRoundT, NameRoundT, PickRoundT, ScaleLevelT, TierT } from "../content/schema";

/** Relative rarity weights inside a round (pick and multi rounds): rarer valid answers are worth more. */
export const TIER_WEIGHT: Record<TierT, number> = { 1: 10, 2: 25, 3: 50 };
/** Single-answer Name it: share of the round's points earned by an answer of each tier. */
export const NAME_TIER_SHARE: Record<TierT, number> = { 1: 0.4, 2: 0.7, 3: 1 };
export const ROUND_POINTS = 100;
export const MULTI_ROUND_POINTS = 120;
export const SESSION_ROUNDS = 7;
/**
 * Multi rounds: the full 120 means scoring non-stop at a reasonable typing pace (one answer every few seconds),
 * not finding every answer. Rarer answers count for more, so fewer of them are needed.
 */
export const SECONDS_PER_ANSWER = 5;
export const MULTI_TIER_VALUE: Record<TierT, number> = { 1: 1, 2: 1.5, 3: 2 };

export interface RoundResult {
  roundId: string;
  type: "pick" | "name" | "spot" | "estimate";
  points: number;
  maxPoints: number;
  fraction: number;
  busted?: boolean;
  /** For the end-of-game recap: picked candidate ids (pick) or accepted answers' canonical names (name). */
  picks?: string[];
  /** For the end-of-game recap: distinct targets found (spot). */
  hits?: number;
  /** For the end-of-game recap: the number typed (estimate). */
  guess?: number;
}

const result = (
  roundId: string,
  type: RoundResult["type"],
  fraction: number,
  maxPoints: number,
  extra: Pick<RoundResult, "busted" | "picks" | "hits" | "guess"> = {},
): RoundResult => ({
  roundId,
  type,
  fraction,
  maxPoints,
  points: Math.round(fraction * maxPoints),
  ...extra,
});

type PickLike = Pick<PickRoundT, "id" | "candidates">;
const pickMaxWeight = (round: PickLike) => round.candidates.filter((c) => c.valid).reduce((s, c) => s + TIER_WEIGHT[c.tier!], 0);
const pickWeight = (round: PickLike, ids: string[]) =>
  ids.reduce((s, id) => {
    const c = round.candidates.find((x) => x.id === id);
    return c?.valid ? s + TIER_WEIGHT[c.tier!] : s;
  }, 0);

/** Points one valid candidate adds (for the on-screen "+N"). */
export function pickCandidatePoints(round: PickLike, tier: TierT): number {
  return Math.round((ROUND_POINTS * TIER_WEIGHT[tier]) / pickMaxWeight(round));
}

/** Points banked so far in a pick round, before any bust. */
export function pickPointsSoFar(round: PickLike, pickedIds: string[]): number {
  return Math.round((ROUND_POINTS * pickWeight(round, pickedIds)) / pickMaxWeight(round));
}

/** Pick until you bust: share of the valid answers' rarity weight found; a wrong pick ends the round and halves it. */
export function scorePick(round: PickLike, pickedIds: string[], busted: boolean): RoundResult {
  const max = pickMaxWeight(round);
  const fraction = max ? (pickWeight(round, pickedIds) / max) * (busted ? 0.5 : 1) : 0;
  return result(round.id, "pick", fraction, ROUND_POINTS, { busted, picks: [...pickedIds] });
}

/** Points for a single-answer Name it, by tier. */
export function nameAnswerPoints(tier: TierT): number {
  return Math.round(ROUND_POINTS * NAME_TIER_SHARE[tier]);
}

/** Name it: one accepted answer. Obvious answers still score, rare ones score full. */
export function scoreName(round: Pick<NameRoundT, "id" | "answers">, answerIndex: number | null): RoundResult {
  const fraction = answerIndex === null ? 0 : NAME_TIER_SHARE[round.answers[answerIndex].tier];
  return result(round.id, "name", fraction, ROUND_POINTS, { picks: answerIndex === null ? [] : [round.answers[answerIndex].canonical] });
}

type MultiLike = Pick<NameRoundT, "id" | "answers" | "time_limit_s" | "seconds_per_answer">;
const multiValue = (round: MultiLike, indices: number[]) => [...new Set(indices)].reduce((sum, i) => sum + MULTI_TIER_VALUE[round.answers[i].tier], 0);

/** How many tier-1 answers earn the full score: the number a player scoring non-stop at a reasonable pace would type. */
export function multiPar(round: Pick<NameRoundT, "time_limit_s" | "seconds_per_answer">): number {
  return round.time_limit_s / (round.seconds_per_answer ?? SECONDS_PER_ANSWER);
}

/** Points one accepted answer adds in a multi round (for the on-screen "+N"). */
export function multiAnswerPoints(round: MultiLike, tier: TierT): number {
  return Math.round((MULTI_ROUND_POINTS * MULTI_TIER_VALUE[tier]) / multiPar(round));
}

/** Points shown so far in a multi round (capped at the round's budget). */
export function multiPointsSoFar(round: MultiLike, indices: number[]): number {
  return Math.round(MULTI_ROUND_POINTS * Math.min(1, multiValue(round, indices) / multiPar(round)));
}

/** Name as many as you can: distinct accepted answers add up towards the pace-based par (full budget: 120). */
export function scoreNameMulti(round: MultiLike, answerIndices: number[]): RoundResult {
  const picks = [...new Set(answerIndices)].map((i) => round.answers[i].canonical);
  return result(round.id, "name", Math.min(1, multiValue(round, answerIndices) / multiPar(round)), MULTI_ROUND_POINTS, { picks });
}

/** How many targets a player can find at most: some images hold more targets than there are taps. */
export function spotReachable(taps: number, targetCount: number): number {
  return Math.max(1, Math.min(taps, targetCount));
}

/** Spot the region: each distinct target hit counts, up to the number of taps. */
export function scoreSpot(roundId: string, hits: number, taps: number, targetCount: number): RoundResult {
  return result(roundId, "spot", Math.min(1, hits / spotReachable(taps, targetCount)), ROUND_POINTS, { hits });
}

/** Share of all available points in the session (rounds weighted by their budget). */
export function sessionFraction(results: RoundResult[]): number {
  const max = results.reduce((s, r) => s + r.maxPoints, 0);
  return max ? results.reduce((s, r) => s + r.fraction * r.maxPoints, 0) / max : 0;
}

/** What a round is worth. */
export function roundBudget(r: { type: RoundResult["type"]; multi?: boolean }): number {
  return r.type === "name" && r.multi ? MULTI_ROUND_POINTS : ROUND_POINTS;
}

/**
 * How far the zoom has got during a session: points so far as a share of everything the whole session is worth.
 * After the last round this equals sessionFraction, so the last zoom shown in the game is the one on the end screen.
 */
export function sessionProgress(results: RoundResult[], rounds: { type: RoundResult["type"]; multi?: boolean }[]): number {
  const budget = rounds.reduce((s, r) => s + roundBudget(r), 0);
  return budget ? results.reduce((s, r) => s + r.fraction * r.maxPoints, 0) / budget : 0;
}

/** Map a session fraction onto the ladder: 0 = the first (largest) level, 1 = the smallest. */
export function ladderIndex(fraction: number, levelCount: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  return Math.min(levelCount - 1, Math.round(f * (levelCount - 1)));
}

/** Session share needed to reach a level (ladderIndex rounds, so half a step before it is enough). */
export function fractionForLevel(index: number, levelCount: number): number {
  return index <= 0 ? 0 : (index - 0.5) / (levelCount - 1);
}

/** Points still missing to the next level at the end of a session, or null at the last level. */
export function pointsToNext(results: RoundResult[], levelCount: number): number | null {
  const max = results.reduce((s, r) => s + r.maxPoints, 0);
  const next = ladderIndex(sessionFraction(results), levelCount) + 1;
  if (next >= levelCount || !max) return null;
  return Math.max(1, Math.ceil((fractionForLevel(next, levelCount) - sessionFraction(results)) * max - 1e-9));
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

type EstimateLike = Pick<EstimateRoundT, "id" | "answer" | "full_range" | "tolerance"> & Partial<Pick<EstimateRoundT, "dimensions">>;

/** Powers of ten off (outside the range) at which a guess scores nothing: the tolerance, per length of the quantity. */
export function estimateTolerance(round: Omit<EstimateLike, "id">): number {
  return round.tolerance * (round.dimensions ?? 1);
}

/** How many powers of ten a guess is outside the full-score range (0 inside it). */
export function estimateDistance(round: Omit<EstimateLike, "id">, guess: number): number {
  const [lo, hi] = round.full_range ?? [round.answer, round.answer];
  if (guess < lo) return Math.log10(lo / guess);
  if (guess > hi) return Math.log10(guess / hi);
  return 0;
}

/** Guess the number: full points inside the accepted range, then linearly fewer per power of ten off, down to 0. */
export function scoreEstimate(round: EstimateLike, guess: number | null): RoundResult {
  const fraction = guess === null || !(guess > 0) ? 0 : Math.max(0, 1 - estimateDistance(round, guess) / estimateTolerance(round));
  return result(round.id, "estimate", fraction, ROUND_POINTS, guess === null ? {} : { guess });
}

/** How far off a guess is, for the feedback line: a factor (≥ 1) relative to the answer, and its direction. */
export function estimateOff(round: Omit<EstimateLike, "id">, guess: number): { factor: number; direction: "low" | "high" | "on" } {
  if (estimateDistance(round, guess) === 0) return { factor: 1, direction: "on" };
  return guess < round.answer ? { factor: round.answer / guess, direction: "low" } : { factor: guess / round.answer, direction: "high" };
}
