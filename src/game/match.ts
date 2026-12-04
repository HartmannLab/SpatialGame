// Answer matching for "Name it" rounds: normalise, then exact match on canonical names and aliases.
// Fuzzy matching is deliberately limited: gene symbols are short and dense (CD4 vs CD8, IL2 vs IL21).
import type { NameRoundT } from "../content/schema";

const GREEK: Record<string, string> = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", κ: "kappa", λ: "lambda", μ: "mu", τ: "tau", ω: "omega",
};

export function normalizeAnswer(s: string): string {
  let t = s.normalize("NFKC").toLowerCase().trim();
  t = t.replace(/[αβγδεκλμτω]/g, (c) => GREEK[c] ?? c);
  t = t.normalize("NFKD").replace(/[̀-ͯ]/g, ""); // strip accents
  return t.replace(/[\s\-_.,'’"()/+]/g, "");
}

/** Levenshtein distance with an early exit once it exceeds `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Minimum normalised length before a single typo is forgiven. */
export const FUZZY_MIN_LENGTH = 8;

export type MatchResult =
  | { kind: "answer"; index: number; fuzzy: boolean }
  | { kind: "wrong"; index: number }
  | { kind: "none" };

export function matchAnswer(round: Pick<NameRoundT, "answers" | "wrong">, input: string): MatchResult {
  const n = normalizeAnswer(input);
  if (!n) return { kind: "none" };
  const answerIdx = round.answers.findIndex((a) => [a.canonical, ...a.aliases].some((f) => normalizeAnswer(f) === n));
  if (answerIdx >= 0) return { kind: "answer", index: answerIdx, fuzzy: false };
  const wrongIdx = round.wrong.findIndex((w) => [w.text, ...w.aliases].some((f) => normalizeAnswer(f) === n));
  if (wrongIdx >= 0) return { kind: "wrong", index: wrongIdx };
  if (n.length >= FUZZY_MIN_LENGTH) {
    // Accept one typo only if exactly one answer is that close, and no known wrong answer is.
    const close = round.answers
      .map((a, i) => ({ i, d: Math.min(...[a.canonical, ...a.aliases].map((f) => editDistance(normalizeAnswer(f), n, 1))) }))
      .filter((x) => x.d <= 1);
    const closeWrong = round.wrong.some((w) => [w.text, ...w.aliases].some((f) => editDistance(normalizeAnswer(f), n, 1) <= 1));
    if (close.length === 1 && !closeWrong) return { kind: "answer", index: close[0].i, fuzzy: true };
  }
  return { kind: "none" };
}
