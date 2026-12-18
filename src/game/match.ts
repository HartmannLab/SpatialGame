// Answer matching for "Name it" rounds: normalise, then exact match on canonical names and aliases.
// Fuzzy matching is deliberately limited: gene symbols are short and dense (CD4 vs CD8, IL2 vs IL21).
import type { NameRoundT } from "../content/schema";

const GREEK: Record<string, string> = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", κ: "kappa", λ: "lambda", μ: "mu", τ: "tau", ω: "omega",
};

/** A leading article, so "le foie", "die Leber" and "the liver" match "foie", "Leber" and "liver". */
const ARTICLE = /^(?:(?:the|an?|les?|la|une?|des|der|die|das|dem|den|eine?)\s+|l['’]\s*)/;

export function normalizeAnswer(s: string): string {
  let t = s.normalize("NFKC").toLowerCase().trim();
  t = t.replace(ARTICLE, "").replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae");
  t = t.replace(/[αβγδεκλμτω]/g, (c) => GREEK[c] ?? c);
  t = t.normalize("NFKD").replace(/[̀-ͯ]/g, ""); // strip accents
  return t.replace(/[\s\-–—_.,'’"()/+]/g, "");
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

type LocalNames = { names?: Partial<Record<string, string[]>> };
/** Every accepted spelling, in every language: a French player typing the English name is right too. */
const answerForms = (a: { canonical: string; aliases: string[] } & LocalNames) => [a.canonical, ...a.aliases, ...Object.values(a.names ?? {}).flatMap((n) => n ?? [])];
const wrongForms = (w: { text: string; aliases: string[] } & LocalNames) => [w.text, ...w.aliases, ...Object.values(w.names ?? {}).flatMap((n) => n ?? [])];

export function matchAnswer(round: Pick<NameRoundT, "answers" | "wrong">, input: string): MatchResult {
  const n = normalizeAnswer(input);
  if (!n) return { kind: "none" };
  const answerIdx = round.answers.findIndex((a) => answerForms(a).some((f) => normalizeAnswer(f) === n));
  if (answerIdx >= 0) return { kind: "answer", index: answerIdx, fuzzy: false };
  const wrongIdx = round.wrong.findIndex((w) => wrongForms(w).some((f) => normalizeAnswer(f) === n));
  if (wrongIdx >= 0) return { kind: "wrong", index: wrongIdx };
  // No typo tolerance for inputs with digits: gene symbols in a family differ by one character (PAFAH1B1 vs PAFAH1B2).
  if (n.length >= FUZZY_MIN_LENGTH && !/\d/.test(n)) {
    // Accept one typo only if exactly one answer is that close, and no known wrong answer is.
    const close = round.answers
      .map((a, i) => ({ i, d: Math.min(...answerForms(a).map((f) => editDistance(normalizeAnswer(f), n, 1))) }))
      .filter((x) => x.d <= 1);
    const closeWrong = round.wrong.some((w) => wrongForms(w).some((f) => editDistance(normalizeAnswer(f), n, 1) <= 1));
    if (close.length === 1 && !closeWrong) return { kind: "answer", index: close[0].i, fuzzy: true };
  }
  return { kind: "none" };
}

/** Separators between several answers typed at once: commas, semicolons, new lines, "and"/"et"/"und"/"&". */
const LIST_SEPARATOR = /[,;\n]+|\s+(?:and|et|und|&)\s+/i;

/**
 * True when an input that matched nothing looks like several answers typed at once ("acne, eczema" or
 * "acne eczema"), so the player can be told to type them one by one.
 */
export function looksLikeList(round: Pick<NameRoundT, "answers" | "wrong">, input: string): boolean {
  const parts = input.split(LIST_SEPARATOR).map((x) => x.trim()).filter(Boolean);
  if (parts.length >= 2) return true;
  // Spaces alone: only when every word is an answer on its own (answers can have several words).
  const words = input.trim().split(/\s+/);
  return words.length >= 2 && words.every((w) => matchAnswer(round, w).kind === "answer");
}
