// Synthetic H&E-like tissue. Stylised, not realistic: placeholders until the group supplies real images.
import type { TargetT } from "../content/schema";
import { Rand } from "../game/rng";
import { blob, ellipse, makeCanvas, pathPolygon, placeCircles, pointInPolygon, type Circle, type Pt } from "./geometry";
import type { Generated } from "./index";

const NUCLEI = ["#4b2a7b", "#5a3490", "#6a3f9c", "#43246f"];

function paintStroma(ctx: CanvasRenderingContext2D, r: Rand, size: number, s: number): void {
  ctx.fillStyle = "#f3c5d8";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(226,150,185,${r.range(0.06, 0.18).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(r.range(0, size), r.range(0, size), r.range(20, 70) * s, r.range(10, 40) * s, r.range(0, Math.PI), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 280; i++) {
    const x = r.range(0, size);
    const y = r.range(0, size);
    const a = r.range(0, Math.PI);
    const len = r.range(30, 90) * s;
    ctx.strokeStyle = `rgba(210,115,158,${r.range(0.12, 0.32).toFixed(2)})`;
    ctx.lineWidth = r.range(1, 2.5) * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + (Math.cos(a) * len) / 2 + r.range(-10, 10) * s,
      y + (Math.sin(a) * len) / 2 + r.range(-10, 10) * s,
      x + Math.cos(a) * len,
      y + Math.sin(a) * len,
    );
    ctx.stroke();
  }
}

function stromalNuclei(ctx: CanvasRenderingContext2D, r: Rand, size: number, s: number, count: number, keepOut: (x: number, y: number) => boolean): void {
  for (let i = 0; i < count; i++) {
    const x = r.range(0, size);
    const y = r.range(0, size);
    if (keepOut(x, y)) continue;
    ellipse(ctx, x, y, r.range(2.5, 5) * s, r.range(1.3, 2.4) * s, r.range(0, Math.PI), r.pick(NUCLEI));
  }
}

function drawVessel(ctx: CanvasRenderingContext2D, r: Rand, v: Circle, s: number): void {
  const wall = v.r + r.range(5, 11) * s;
  ctx.fillStyle = "#e79cbc";
  ctx.beginPath();
  ctx.arc(v.x, v.y, wall, 0, Math.PI * 2);
  ctx.fill();
  for (let k = 0; k < Math.round(wall / (3 * s)); k++) {
    const t = r.range(0, Math.PI * 2);
    const rad = r.range(v.r + 2 * s, wall - 1.5 * s);
    ellipse(ctx, v.x + Math.cos(t) * rad, v.y + Math.sin(t) * rad, 4.5 * s, 1.4 * s, t + Math.PI / 2, "#58348a");
  }
  ctx.fillStyle = "#fcf0f4";
  ctx.beginPath();
  ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2);
  ctx.fill();
  const endo = r.int(5, 8);
  for (let k = 0; k < endo; k++) {
    const t = (k / endo) * Math.PI * 2 + r.range(-0.3, 0.3);
    ellipse(ctx, v.x + Math.cos(t) * (v.r - 1 * s), v.y + Math.sin(t) * (v.r - 1 * s), 4 * s, 1.3 * s, t + Math.PI / 2, "#4b2a7b");
  }
  // Red blood cells pool towards one side of the lumen.
  const n = Math.floor((0.35 * (v.r / s) ** 2) / 12);
  const bias = r.range(0, Math.PI * 2);
  for (let k = 0; k < n; k++) {
    const t = bias + r.normal() * 1.1;
    const rad = Math.sqrt(r.float()) * (v.r - 5 * s);
    const x = v.x + Math.cos(t) * rad;
    const y = v.y + Math.sin(t) * rad;
    ellipse(ctx, x, y, 3.6 * s, 3.3 * s, 0, "#dd3049");
    ellipse(ctx, x, y, 1.4 * s, 1.3 * s, 0, "#ef6b7c");
  }
}

function drawFat(ctx: CanvasRenderingContext2D, r: Rand, f: Circle, s: number): void {
  const cells: Circle[] = [];
  for (let tries = 0; tries < 400 && cells.length < 14; tries++) {
    const t = r.range(0, Math.PI * 2);
    const rad = Math.sqrt(r.float()) * f.r;
    const c = { x: f.x + Math.cos(t) * rad, y: f.y + Math.sin(t) * rad, r: r.range(13, 18) * s };
    if (cells.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > 16 * s)) cells.push(c);
  }
  ctx.fillStyle = "#fefafc";
  for (const c of cells) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#e3a0bf";
  ctx.lineWidth = 1.6 * s;
  for (const c of cells) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const c of cells.slice(0, 3)) {
    const t = r.range(0, Math.PI * 2);
    ellipse(ctx, c.x + Math.cos(t) * c.r, c.y + Math.sin(t) * c.r, 3.5 * s, 1.2 * s, t + Math.PI / 2, "#4b2a7b");
  }
}

/** Connective tissue with blood vessels (targets) and fat cells (empty-looking decoys). */
export function heVessels(seed: number, params: Record<string, unknown>, size: number): Generated {
  const r = new Rand(seed);
  const { canvas, ctx } = makeCanvas(size);
  const s = size / 600;
  paintStroma(ctx, r, size, s);
  const vessels = placeCircles(r, size, Number(params.vessels ?? 4), 22 * s, 42 * s, [], 55 * s, 34 * s);
  const fats = placeCircles(r, size, Number(params.fat ?? 2), 42 * s, 58 * s, vessels, 60 * s, 34 * s);
  const features = [...vessels, ...fats];
  stromalNuclei(ctx, r, size, s, 1100 * s * s, (x, y) => features.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + 14 * s));
  fats.forEach((f) => drawFat(ctx, r, f, s));
  vessels.forEach((v) => drawVessel(ctx, r, v, s));
  const targets: TargetT[] = vessels.map((v) => ({ shape: "circle", cx: v.x / size, cy: v.y / size, r: (v.r + 12 * s) / size }));
  return { canvas, targets };
}

function drawGland(ctx: CanvasRenderingContext2D, r: Rand, g: Circle, s: number): void {
  ctx.fillStyle = "#e9b3d0";
  ctx.beginPath();
  ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fdf3f7";
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, g.r * 0.45, g.r * 0.38, r.range(0, Math.PI), 0, Math.PI * 2);
  ctx.fill();
  const n = Math.round((2 * Math.PI * g.r * 0.75) / (8.5 * s));
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2;
    ellipse(ctx, g.x + Math.cos(t) * g.r * 0.76, g.y + Math.sin(t) * g.r * 0.76, 3.2 * s, 2.5 * s, t, "#4f2d80");
  }
}

/** Tissue with regular glands and one region of crowded, enlarged, dark, irregular nuclei (target). */
export function heTumour(seed: number, _params: Record<string, unknown>, size: number): Generated {
  const r = new Rand(seed);
  const { canvas, ctx } = makeCanvas(size);
  const s = size / 600;
  paintStroma(ctx, r, size, s);
  const cx = r.range(0.35, 0.65) * size;
  const cy = r.range(0.35, 0.65) * size;
  const R = r.range(115, 150) * s;
  const tumour: Pt[] = blob(r, cx, cy, R, 0.14);
  const inTumour = (x: number, y: number) => pointInPolygon(x, y, tumour);
  const glands = placeCircles(r, size, 7, 26 * s, 38 * s, [{ x: cx, y: cy, r: R * 1.25 }], 40 * s, 22 * s);
  stromalNuclei(ctx, r, size, s, 700 * s * s, (x, y) => inTumour(x, y) || glands.some((g) => Math.hypot(g.x - x, g.y - y) < g.r + 6 * s));
  glands.forEach((g) => drawGland(ctx, r, g, s));

  ctx.fillStyle = "#d99ec4";
  pathPolygon(ctx, tumour);
  ctx.fill();
  const dark = ["#3a1c63", "#2e1352", "#4a2577", "#33175a"];
  for (let i = 0; i < 900 * s * s; i++) {
    const x = r.range(cx - R * 1.3, cx + R * 1.3);
    const y = r.range(cy - R * 1.3, cy + R * 1.3);
    if (!inTumour(x, y)) continue;
    ellipse(ctx, x, y, r.range(4.5, 8.5) * s, r.range(3.5, 6.5) * s, r.range(0, Math.PI), r.pick(dark));
    if (r.float() < 0.25) ellipse(ctx, x + r.range(-2, 2) * s, y + r.range(-2, 2) * s, 1.3 * s, 1.3 * s, 0, "#170828");
  }
  for (let m = 0; m < 4; m++) {
    const t = r.range(0, Math.PI * 2);
    const x = cx + Math.cos(t) * R * r.range(0, 0.6);
    const y = cy + Math.sin(t) * R * r.range(0, 0.6);
    for (let k = 0; k < 7; k++) ellipse(ctx, x + r.normal() * 3 * s, y + r.normal() * 3 * s, 1.6 * s, 0.9 * s, r.range(0, Math.PI), "#12051f");
  }
  // Lymphocytes gather at the invasive margin.
  for (let i = 0; i < 160; i++) {
    const [px, py] = r.pick(tumour);
    ellipse(ctx, px + r.normal() * 12 * s, py + r.normal() * 12 * s, 2.2 * s, 2.1 * s, 0, "#2c1449");
  }
  return { canvas, targets: [{ shape: "polygon", points: tumour.map(([x, y]) => [x / size, y / size] as [number, number]) }] };
}
