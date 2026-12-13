// Daily mode without a server: the date seeds which rounds everyone gets; results live in the browser.
import { hashString, shuffled, mulberry32 } from "./rng";
import { SESSION_ROUNDS, type RoundResult } from "./scoring";

export type Mode = "education" | "expert";

/** Local calendar date as YYYY-MM-DD, so the Daily changes at the player's midnight. */
export function dateKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Every session has between this many "name as many as you can" rounds (when the pool allows). */
export const MULTI_PER_SESSION = { min: 1, max: 2 };
/** At most this many rounds of a capped kind ("guess the number") per session, so they stay a surprise. */
export const CAPPED_PER_SESSION = 1;

/**
 * Take the first n rounds of a shuffled pool, then swap rounds in from the rest of the shuffle (in order, so the
 * Daily stays deterministic) until the session holds between MULTI_PER_SESSION.min and .max multi rounds and at
 * most CAPPED_PER_SESSION capped rounds.
 */
export function composeSession<T>(order: readonly T[], n: number, isMulti: (r: T) => boolean, isCapped: (r: T) => boolean = () => false): T[] {
  const picked = order.slice(0, n);
  const rest = order.slice(n);
  const count = () => picked.filter(isMulti).length;
  const swap = (out: (r: T) => boolean, inn: (r: T) => boolean): boolean => {
    const j = rest.findIndex(inn);
    const i = picked.map(out).lastIndexOf(true);
    if (i < 0 || j < 0) return false;
    picked[i] = rest.splice(j, 1)[0];
    return true;
  };
  while (count() < MULTI_PER_SESSION.min && swap((r) => !isMulti(r), isMulti));
  while (count() > MULTI_PER_SESSION.max && swap(isMulti, (r) => !isMulti(r)));
  const plain = (r: T) => !isMulti(r) && !isCapped(r);
  while (picked.filter(isCapped).length > CAPPED_PER_SESSION && swap(isCapped, plain));
  return picked;
}

const never = () => false;

/** Same date + mode + pool => same rounds, in the same order, on every device. */
export function dailyPick<T extends { id: string }>(pool: readonly T[], key: string, mode: Mode, isMulti: (r: T) => boolean = never, isCapped: (r: T) => boolean = never, n = SESSION_ROUNDS): T[] {
  const sorted = pool.slice().sort((a, b) => a.id.localeCompare(b.id));
  return composeSession(shuffled(sorted, mulberry32(hashString(`${key}:${mode}`))), n, isMulti, isCapped);
}

export function quickPick<T>(pool: readonly T[], isMulti: (r: T) => boolean = never, isCapped: (r: T) => boolean = never, n = SESSION_ROUNDS): T[] {
  return composeSession(shuffled(pool), n, isMulti, isCapped);
}

export interface DailyRecord {
  key: string;
  mode: Mode;
  /** The best attempt of the day (highest share of points; the earlier one on a tie). */
  results: RoundResult[];
  fraction: number;
  levelId: string;
  /** How many times the Daily was played that day (records saved before v0.7 count as 1). */
  attempts?: number;
  /** Which attempt the best result came from (1 = first try). */
  bestAttempt?: number;
}

/** One finished Daily run, before it is merged into the day's record. */
export type DailyRun = Omit<DailyRecord, "attempts" | "bestAttempt">;

/** Adds a finished run to the day's record: counts the attempt and keeps the best result. */
export function recordDailyRun(prev: DailyRecord | null, run: DailyRun): DailyRecord {
  const attempts = (prev ? (prev.attempts ?? 1) : 0) + 1;
  if (prev && prev.fraction >= run.fraction) return { ...prev, attempts, bestAttempt: prev.bestAttempt ?? 1 };
  return { ...run, attempts, bestAttempt: attempts };
}

const storageKey = (key: string, mode: Mode) => `labgame:daily:${key}:${mode}`;

// Storage can be unavailable (private windows, file:// on some browsers); the game must still work.
export function loadDaily(key: string, mode: Mode): DailyRecord | null {
  try {
    const raw = localStorage.getItem(storageKey(key, mode));
    return raw ? (JSON.parse(raw) as DailyRecord) : null;
  } catch {
    return null;
  }
}

export function saveDaily(rec: DailyRecord): void {
  try {
    localStorage.setItem(storageKey(rec.key, rec.mode), JSON.stringify(rec));
  } catch {
    /* ignore */
  }
}

/** Daily number shown in share text, counted from the game's first Daily. */
export function dailyNumber(key: string, epoch = "2026-12-01"): number {
  const ms = Date.parse(`${key}T00:00:00Z`) - Date.parse(`${epoch}T00:00:00Z`);
  return Math.floor(ms / 86_400_000) + 1;
}
