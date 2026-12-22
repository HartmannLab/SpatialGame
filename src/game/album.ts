// The stamp album: which scales the player has reached so far, per mode. Pure, except for load and save, which use
// this device's storage only.
import type { Mode } from "./daily";

/** Level id -> the day (YYYY-MM-DD) it was first reached. */
export type Album = Record<string, string>;

/**
 * Adds every scale a session passed on its way in (from the Earth to where it stopped), so a good game never leaves
 * holes in the album and nobody has to play badly on purpose to fill them. Returns the new ids separately.
 */
export function collect(album: Album, levelIds: readonly string[], reached: number, day: string): { album: Album; fresh: string[] } {
  const fresh = levelIds.slice(0, reached + 1).filter((id) => !album[id]);
  return { album: { ...album, ...Object.fromEntries(fresh.map((id) => [id, day])) }, fresh };
}

const storageKey = (mode: Mode) => `labgame:stamps:${mode}`;

export function loadAlbum(mode: Mode): Album {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(mode)) ?? "{}") as unknown;
    return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Album) : {};
  } catch {
    return {};
  }
}

export function saveAlbum(mode: Mode, album: Album): void {
  try {
    localStorage.setItem(storageKey(mode), JSON.stringify(album));
  } catch {
    /* ignore: no storage, no album */
  }
}
