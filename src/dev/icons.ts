// App icon designer (dev only: open /icons.html with `npm run dev`; not part of the game build).
// Icons are pixel art on a 48×48 grid, upscaled 9× to Android's 432 px adaptive-icon layer.
// Phones show only the central 32×32 (72 of 108 dp) through a circle or rounded-square mask.
import { PALETTE, largeIcon, sprite } from "../art/sprites";

const P: Record<string, string> = { ...PALETTE, e: "#4fa3e0", f: "#6fcf7f", m: "#d9f4e4", V: "#3c5bd6", c: "#fff8ef", L: "#c9b6ff" };
export const GRID = 48;
export const VISIBLE = 32;
const OFF = (GRID - VISIBLE) / 2;

const MINI_EARTH = [
  "...kkkk...",
  ".kkeeeekk.",
  ".kffeeeek.",
  "kfeeeeffek",
  "keeeeefffk",
  "keefeeeffk",
  "keffeeeeek",
  ".keffeeek.",
  ".kkeeeekk.",
  "...kkkk...",
];

const MINI_CELL = [
  "...kkkkkk...",
  "..kmmmmmmk..",
  ".kmmmmvvmmk.",
  "kmmmmvvvvmmk",
  "kmommvVvvmmk",
  "kmommvvvvmmk",
  "kmmmmmvvmmmk",
  "kmmmmmmmmomk",
  ".kmmommmmok.",
  ".kmmmmmmmmk.",
  "..kmmmmmmk..",
  "...kkkkkk...",
];

type Ctx = CanvasRenderingContext2D;

function rows(ctx: Ctx, map: string[], x: number, y: number): void {
  map.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (ch === ".") return;
      ctx.fillStyle = P[ch] ?? "#ff00ff";
      ctx.fillRect(x + i, y + j, 1, 1);
    }),
  );
}

function spr(ctx: Ctx, id: string, x: number, y: number): void {
  ctx.drawImage(sprite(id, 1), x, y);
}

/** Night sky in hard colour bands (no smooth gradient, so it stays pixel art), with a few stars. */
export function background(ctx: Ctx): void {
  const bands = ["#241f4a", "#29234f", "#2e2756", "#342c5e", "#3a3168", "#413672", "#4a3d82"];
  for (let y = 0; y < GRID; y++) {
    ctx.fillStyle = bands[Math.min(bands.length - 1, Math.floor((y / GRID) * bands.length))];
    ctx.fillRect(0, y, GRID, 1);
  }
  ctx.fillStyle = "#ffffff";
  for (const [x, y] of [[11, 12], [35, 10], [38, 22], [10, 30], [31, 36], [14, 20]]) ctx.fillRect(x, y, 1, 1);
  ctx.fillStyle = "#ffe9a8";
  for (const [x, y] of [[33, 15], [12, 37]]) ctx.fillRect(x, y, 1, 1);
}

/** Tractor beam: a widening, translucent trapezoid in two tones (the look the user preferred). */
function beam(ctx: Ctx, cx: number, top: number, bottom: number, w0: number, w1: number): void {
  for (let y = top; y <= bottom; y++) {
    const f = (y - top) / Math.max(1, bottom - top);
    const half = Math.round((w0 + (w1 - w0) * f) / 2);
    ctx.fillStyle = "rgba(255, 215, 94, 0.42)";
    ctx.fillRect(cx - half, y, half * 2, 1);
    ctx.fillStyle = "rgba(255, 235, 160, 0.35)";
    ctx.fillRect(cx - Math.max(1, half - 2), y, Math.max(2, half * 2 - 4), 1);
  }
}

function ring(ctx: Ctx, cx: number, cy: number, r: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d <= r) ctx.fillRect(cx + x, cy + y, 1, 1);
    }
}

export interface IconDesign {
  id: string;
  name: string;
  /** Draws the foreground (sprites only; transparent elsewhere). */
  foreground: (ctx: Ctx) => void;
}

export const DESIGNS: IconDesign[] = [
  {
    id: "ufo-planet",
    name: "UFO over Earth (title screen)",
    foreground: (c) => {
      spr(c, "ufo", 16, 9);
      beam(c, 24, 19, 27, 4, 12);
      spr(c, "earth", 13, 25);
    },
  },
  {
    id: "ufo-cow",
    name: "UFO abducting a cow",
    foreground: (c) => {
      spr(c, "ufo", 16, 9);
      beam(c, 24, 19, 39, 4, 18);
      spr(c, "cow", 19, 28);
    },
  },
  {
    id: "ufo-cell",
    name: "UFO beaming up a cell",
    foreground: (c) => {
      spr(c, "ufo", 16, 9);
      beam(c, 24, 19, 39, 4, 18);
      rows(c, MINI_CELL, 18, 25);
    },
  },
  {
    id: "ufo-earth-mini",
    name: "UFO and a tiny planet",
    foreground: (c) => {
      spr(c, "ufo", 16, 11);
      beam(c, 24, 21, 30, 4, 10);
      rows(c, MINI_EARTH, 19, 29);
    },
  },
  {
    id: "scope-cell",
    name: "Microscope view of a cell (end screen)",
    foreground: (c) => {
      ring(c, 24, 24, 15, P.k);
      ring(c, 24, 24, 14, P.L);
      ring(c, 24, 24, 12, P.k);
      ring(c, 24, 24, 11, P.c);
      spr(c, "cell", 13, 13);
    },
  },
  {
    id: "ufo-scientist",
    name: "UFO beaming up a scientist",
    foreground: (c) => {
      spr(c, "ufo", 16, 9);
      beam(c, 24, 19, 39, 4, 18);
      c.drawImage(largeIcon("scientist", 24), 11, 19);
    },
  },
  {
    id: "microscope",
    name: "Microscope",
    foreground: (c) => c.drawImage(largeIcon("microscope", 26), 10, 10),
  },
  {
    id: "ufo-microscope",
    name: "UFO beaming up a microscope",
    foreground: (c) => {
      spr(c, "ufo", 16, 9);
      beam(c, 24, 19, 39, 4, 18);
      spr(c, "microscope", 13, 21);
    },
  },
  {
    id: "noly",
    name: "Noly",
    foreground: (c) => spr(c, "noly", 14, 13),
  },
  {
    id: "lumma",
    name: "Lumma",
    foreground: (c) => spr(c, "lumma", 14, 14),
  },
];

/** Full icon at grid resolution: background + foreground. */
export function renderGrid(d: IconDesign, withBackground = true): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = GRID;
  const ctx = cv.getContext("2d")!;
  if (withBackground) background(ctx);
  d.foreground(ctx);
  return cv;
}

/** Upscale with hard pixels. `crop` keeps only the visible 32×32 area (what a masked launcher icon shows). */
export function upscale(src: HTMLCanvasElement, size: number, crop = false): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  if (crop) ctx.drawImage(src, OFF, OFF, VISIBLE, VISIBLE, 0, 0, size, size);
  else ctx.drawImage(src, 0, 0, size, size);
  return cv;
}

function preview(): void {
  const root = document.getElementById("icons")!;
  for (const d of DESIGNS) {
    const grid = renderGrid(d);
    const card = document.createElement("div");
    card.className = "icon-card";
    const title = document.createElement("h3");
    title.textContent = `${d.name}  (${d.id})`;
    const row = document.createElement("div");
    row.className = "row";
    for (const [cls, size] of [["circle", 168], ["squircle", 168], ["circle small", 48], ["squircle small", 48]] as const) {
      const c = upscale(grid, size * 2, true);
      c.className = cls;
      c.style.width = c.style.height = `${size}px`;
      row.append(c);
    }
    card.append(title, row);
    root.append(card);
  }
}

if (typeof document !== "undefined" && document.getElementById("icons")) preview();
