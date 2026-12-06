// Reviewer mode: hidden by default so the game feels finished; a triple tap on the title UFO toggles it.
// It shows what group members need while checking content: round ids, draft badges and the content review page.
const KEY = "labgame:reviewer";

let on = (() => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
})();

export function isReviewer(): boolean {
  return on;
}

export function toggleReviewer(): boolean {
  on = !on;
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore: the mode then lasts for this visit only */
  }
  return on;
}

/** Call `fn` when `el` is tapped three times in quick succession. */
export function onTripleTap(el: HTMLElement, fn: () => void, windowMs = 700): void {
  let taps: number[] = [];
  el.addEventListener("pointerdown", () => {
    const now = performance.now();
    taps = [...taps.filter((t) => now - t < windowMs), now];
    if (taps.length >= 3) {
      taps = [];
      fn();
    }
  });
}
