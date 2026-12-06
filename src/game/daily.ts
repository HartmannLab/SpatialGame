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

/**
 * Take the first n rounds of a shuffled pool, then swap rounds in from the rest of the shuffle (in order, so the
 * Daily stays deterministic) until the session holds between MULTI_PER_SESSION.min and .max multi rounds.
 */
export function composeSession<T>(order: readonly T[], n: number, isMulti: (r: T) => boolean): T[] {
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
  return picked;
}

const never = () => false;

/** Same date + mode + pool => same rounds, in the same order, on every device. */
export function dailyPick<T extends { id: string }>(pool: readonly T[], key: string, mode: Mode, isMulti: (r: T) => boolean = never, n = SESSION_ROUNDS): T[] {
  const sorted = pool.slice().sort((a, b) => a.id.localeCompare(b.id));
  return composeSession(shuffled(sorted, mulberry32(hashString(`${key}:${mode}`))), n, isMulti);
}

export function quickPick<T>(pool: readonly T[], isMulti: (r: T) => boolean = never, n = SESSION_ROUNDS): T[] {
  return composeSession(shuffled(pool), n, isMulti);
}

export interface DailyRecord {
  key: string;
  mode: Mode;
  results: RoundResult[];
  fraction: number;
  levelId: string;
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
