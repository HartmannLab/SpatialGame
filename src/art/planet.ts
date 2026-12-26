// The Earth as a tiny pixel map, shared by the horizon at the end of every page and the globe on the home page.
import { EARTH_H, EARTH_ROWS, EARTH_W } from "./earth-map";

export type Rgb = [number, number, number];
export const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as Rgb;

/** o: ocean, l: land, d: desert, i: ice. */
export type Ground = "o" | "l" | "d" | "i";

const MAP: string[] = EARTH_ROWS.split(",").map((r) => r.replace(/([a-z])(\d+)/g, (_, k: string, n: string) => k.repeat(Number(n))));

/** What lies at a place. Degrees; the longitude counts from 180 W eastwards and may be any number. */
export function groundAt(lat: number, lon: number): Ground {
  const east = ((lon % 360) + 360) % 360;
  const row = MAP[Math.min(EARTH_H - 1, Math.max(0, Math.floor(((90 - lat) / 180) * EARTH_H)))];
  return row[Math.min(EARTH_W - 1, Math.floor((east / 360) * EARTH_W))] as Ground;
}

/**
 * The longitude facing the viewer after some seconds. It falls, because the Earth turns eastwards: with north up, the
 * continents pass from left to right.
 */
export const facing = (from: number, seconds: number, turnSeconds: number): number => from - (seconds / turnSeconds) * 360;
