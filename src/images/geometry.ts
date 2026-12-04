import type { TargetT } from "../content/schema";
import type { Rand } from "../game/rng";

export type Pt = [number, number];

/** A smooth irregular closed shape (tissue outline, tumour region...). */
export function blob(r: Rand, cx: number, cy: number, radius: number, irregularity = 0.12, n = 48): Pt[] {
  const waves = [2, 3, 4, 5].map((k) => ({ k, a: r.range(0, irregularity), phase: r.range(0, Math.PI * 2) }));
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const f = 1 + waves.reduce((s, w) => s + w.a * Math.sin(w.k * t + w.phase), 0);
    pts.push([cx + Math.cos(t) * radius * f, cy + Math.sin(t) * radius * f]);
  }
  return pts;
}

export function pointInPolygon(x: number, y: number, pts: readonly Pt[] | readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Hit test in normalised coordinates (0..1). */
export function hitTarget(x: number, y: number, t: TargetT): boolean {
  if (t.shape === "circle") return Math.hypot(x - t.cx, y - t.cy) <= t.r;
  return pointInPolygon(x, y, t.points);
}

export function pathPolygon(ctx: CanvasRenderingContext2D, pts: readonly Pt[] | readonly [number, number][], scale = 1): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * scale, y * scale) : ctx.moveTo(x * scale, y * scale)));
  ctx.closePath();
}

export interface Circle {
  x: number;
  y: number;
  r: number;
}

/** Place non-overlapping circles by rejection sampling. Returns as many as fit. */
export function placeCircles(
  r: Rand,
  size: number,
  n: number,
  rmin: number,
  rmax: number,
  avoid: Circle[],
  margin: number,
  pad: number,
  accept: (c: Circle) => boolean = () => true,
): Circle[] {
  const out: Circle[] = [];
  for (let tries = 0; out.length < n && tries < 4000; tries++) {
    const c = { x: r.range(margin, size - margin), y: r.range(margin, size - margin), r: r.range(rmin, rmax) };
    const clash = [...avoid, ...out].some((o) => Math.hypot(o.x - c.x, o.y - c.y) < o.r + c.r + pad);
    if (!clash && accept(c)) out.push(c);
  }
  return out;
}

export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, angle: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

export function makeCanvas(w: number, h = w): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}
