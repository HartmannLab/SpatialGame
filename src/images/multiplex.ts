// Synthetic multiplexed immunofluorescence panels (tumour tissue) for "which of these show a TLS?".
import { Rand } from "../game/rng";
import { ellipse, makeCanvas, placeCircles, type Circle } from "./geometry";
import type { Generated } from "./index";

export const MULTIPLEX_CHANNELS = [
  { marker: "DAPI", color: "#5a7bff" },
  { marker: "panCK", color: "#00dcff" },
  { marker: "CD20", color: "#ff3cd2" },
  { marker: "CD3", color: "#3cff6e" },
  { marker: "CD21", color: "#ffe146" },
  { marker: "PNAd", color: "#ffffff" },
  { marker: "CD68", color: "#ff963c" },
] as const;

const C = {
  dapi: "rgba(70,100,255,0.33)",
  ck: "rgba(0,220,255,0.30)",
  b: "rgba(255,60,210,0.55)",
  t: "rgba(60,255,110,0.55)",
  fdc: "rgba(255,225,70,0.35)",
  hev: "rgba(235,240,255,0.85)",
  mac: "rgba(255,150,60,0.5)",
};

function dots(ctx: CanvasRenderingContext2D, n: number, color: string, rad: number, at: () => [number, number]): void {
  for (let i = 0; i < n; i++) {
    const [x, y] = at();
    ellipse(ctx, x, y, rad, rad, 0, color);
  }
}

/** Variants: tls, tls-small (organised follicles: valid); infiltrate, desert, macrophages (decoys). */
export function multiplex(seed: number, params: Record<string, unknown>, size: number): Generated {
  const r = new Rand(seed);
  const { canvas, ctx } = makeCanvas(size);
  const s = size / 300;
  const variant = String(params.variant ?? "tls");
  ctx.fillStyle = "#04050a";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";

  const follicle: Circle | null =
    variant === "tls" || variant === "tls-small"
      ? { x: r.range(0.35, 0.65) * size, y: r.range(0.35, 0.65) * size, r: (variant === "tls" ? r.range(48, 58) : r.range(28, 34)) * s }
      : null;
  const nests = placeCircles(r, size, r.int(3, 4), 35 * s, 60 * s, follicle ? [{ ...follicle, r: follicle.r * 1.6 }] : [], 20 * s, 10 * s);
  const inNest = (x: number, y: number) => nests.some((n) => Math.hypot(n.x - x, n.y - y) < n.r);
  const anywhere = (): [number, number] => [r.range(0, size), r.range(0, size)];
  const stroma = (): [number, number] => {
    for (let i = 0; i < 50; i++) {
      const p = anywhere();
      if (!inNest(...p)) return p;
    }
    return anywhere();
  };

  dots(ctx, 1500 * s * s, C.dapi, 1.6 * s, anywhere);
  ctx.lineWidth = 1.2 * s;
  ctx.strokeStyle = C.ck;
  for (const n of nests) {
    for (let i = 0; i < (n.r / s) ** 2 / 9; i++) {
      const t = r.range(0, Math.PI * 2);
      const rad = Math.sqrt(r.float()) * n.r;
      ctx.beginPath();
      ctx.arc(n.x + Math.cos(t) * rad, n.y + Math.sin(t) * rad, 4 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const around = (c: Circle, rMin: number, rMax: number): (() => [number, number]) => () => {
    const t = r.range(0, Math.PI * 2);
    const rad = r.range(rMin, rMax) * c.r;
    return [c.x + Math.cos(t) * rad, c.y + Math.sin(t) * rad];
  };
  const core = (c: Circle, sd: number): (() => [number, number]) => () => {
    const rad = Math.min(Math.abs(r.normal()) * sd, 1) * c.r;
    const t = r.range(0, Math.PI * 2);
    return [c.x + Math.cos(t) * rad, c.y + Math.sin(t) * rad];
  };

  if (follicle) {
    const big = variant === "tls";
    dots(ctx, big ? 420 : 170, C.b, 2.2 * s, core(follicle, 0.5));
    ctx.strokeStyle = C.fdc;
    ctx.lineWidth = 1.1 * s;
    for (let i = 0; i < (big ? 45 : 16); i++) {
      const [x, y] = core(follicle, 0.3)();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + r.range(-8, 8) * s, y + r.range(-8, 8) * s, x + r.range(-12, 12) * s, y + r.range(-12, 12) * s);
      ctx.stroke();
    }
    dots(ctx, big ? 330 : 150, C.t, 2.1 * s, around(follicle, 0.85, 1.6));
    ctx.strokeStyle = C.hev;
    ctx.lineWidth = 2.4 * s;
    for (let i = 0; i < (big ? 3 : 1); i++) {
      const [x, y] = around(follicle, 1.15, 1.45)();
      ctx.beginPath();
      ctx.arc(x, y, r.range(5, 7) * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    dots(ctx, 30, C.t, 2.1 * s, stroma);
  } else if (variant === "infiltrate") {
    dots(ctx, 420, C.t, 2.1 * s, () => {
      const p = anywhere();
      return inNest(...p) && r.float() < 0.5 ? anywhere() : p;
    });
    dots(ctx, 40, C.b, 2.2 * s, stroma);
  } else if (variant === "desert") {
    dots(ctx, 25, C.t, 2.1 * s, stroma);
    dots(ctx, 6, C.b, 2.2 * s, stroma);
  } else if (variant === "macrophages") {
    const centres = [stroma(), stroma()];
    for (let i = 0; i < 140; i++) {
      const [cx, cy] = r.pick(centres);
      ellipse(ctx, cx + r.normal() * 28 * s, cy + r.normal() * 28 * s, r.range(4, 7) * s, r.range(3, 5) * s, r.range(0, Math.PI), C.mac);
    }
    dots(ctx, 60, C.t, 2.1 * s, stroma);
  }
  ctx.globalCompositeOperation = "source-over";
  return { canvas, targets: [] };
}
