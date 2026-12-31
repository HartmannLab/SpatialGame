// The treat for reaching the deepest zoom level: a turning double helix, golden rays, and base pairs flying out of it.
import { BASES, drawHelix, helixCanvas, PARTNER, type Base } from "../art/helix";
import { h } from "./dom";

const FPS = 12;
/** Seconds per turn, and seconds to grow to full height. */
const TURN_S = 5;
const GROW_S = 0.7;
const ROWS = 58;
const PAIRS = 18;

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The double helix for the postcard. It turns for as long as it is on the page. */
export function turningHelix(grow: boolean): HTMLCanvasElement {
  const canvas = helixCanvas(ROWS, 3, "poster-helix");
  const c = canvas.getContext("2d")!;
  const start = performance.now();
  const draw = () => {
    const s = (performance.now() - start) / 1000;
    drawHelix(c, ROWS, (2 * Math.PI * s) / TURN_S, grow ? Math.min(1, s / GROW_S) : 1);
  };
  if (still()) drawHelix(c, ROWS, 0);
  else {
    draw();
    const timer = setInterval(() => {
      if (!canvas.isConnected) clearInterval(timer);
      else if (!document.hidden) draw();
    }, 1000 / FPS);
  }
  return canvas;
}

/** Base pairs (A–T and G–C) fly out of `from` and fall off the screen. Decoration only: hidden from screen readers. */
export function burstOfPairs(from: HTMLElement): void {
  if (still()) return;
  const box = from.getBoundingClientRect();
  const layer = h("div", { class: "pairs", "aria-hidden": true });
  const names = Object.keys(BASES) as Base[];
  let last = 0;
  for (let i = 0; i < PAIRS; i++) {
    const base = names[i % names.length];
    const half = (b: Base) => {
      const el = h("b", {}, b);
      el.style.background = BASES[b];
      return el;
    };
    const pair = h("span", { class: "pair" }, half(base), half(PARTNER[base]));
    // Spread them evenly from left to right, with some disorder.
    const side = ((i * 7) % PAIRS) / (PAIRS - 1) - 0.5;
    const delay = 0.3 + Math.random() * 0.5;
    const time = 2 + Math.random() * 0.9;
    last = Math.max(last, delay + time);
    const set = (name: string, value: string) => pair.style.setProperty(name, value);
    set("left", `${box.left + box.width / 2}px`);
    set("top", `${box.top + box.height * 0.35}px`);
    set("--x", `${Math.round(side * innerWidth * 1.05)}px`);
    set("--up", `${-Math.round(60 + Math.random() * 130)}px`);
    set("--spin", `${Math.round((Math.random() - 0.5) * 260)}deg`);
    set("animation-delay", `${delay.toFixed(2)}s`);
    set("animation-duration", `${time.toFixed(2)}s`);
    layer.append(pair);
  }
  // In the screen itself, not the page: whoever moves on quickly doesn't take the shower along.
  (from.closest("#app") ?? document.body).append(layer);
  setTimeout(() => layer.remove(), last * 1000 + 100);
}
