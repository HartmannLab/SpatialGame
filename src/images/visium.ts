// Synthetic spot-based spatial transcriptomics map (total UMIs per spot) with a technical artefact.
import { Rand } from "../game/rng";
import { blob, makeCanvas, pathPolygon, pointInPolygon } from "./geometry";
import type { Generated } from "./index";

const VIRIDIS = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"];

export function viridis(v: number): string {
  const x = Math.min(1, Math.max(0, v)) * (VIRIDIS.length - 1);
  const i = Math.min(VIRIDIS.length - 2, Math.floor(x));
  const f = x - i;
  const a = parseInt(VIRIDIS[i].slice(1), 16);
  const b = parseInt(VIRIDIS[i + 1].slice(1), 16);
  const mix = (sh: number) => Math.round(((a >> sh) & 255) * (1 - f) + ((b >> sh) & 255) * f);
  return `rgb(${mix(16)},${mix(8)},${mix(0)})`;
}

/** Artefact "bubble": a sharp-edged circular hole with near-zero counts. A biological low-count zone is the distractor. */
export function visiumArtefact(seed: number, _params: Record<string, unknown>, size: number): Generated {
  const r = new Rand(seed);
  const { canvas, ctx } = makeCanvas(size);
  const s = size / 600;
  ctx.fillStyle = "#f5f4f8";
  ctx.fillRect(0, 0, size, size);
  const tissue = blob(r, size / 2 + r.range(-20, 20) * s, size / 2 + r.range(-20, 20) * s, 235 * s, 0.1);
  const inTissue = (x: number, y: number) => pointInPolygon(x, y, tissue);
  ctx.fillStyle = "#ebe5ef";
  pathPolygon(ctx, tissue);
  ctx.fill();

  // Biology: a high-count band across the tissue, gentle texture, and a soft low-count zone.
  const bandAngle = r.range(0, Math.PI);
  const bandOffset = r.range(-60, 60) * s;
  const waves = Array.from({ length: 4 }, () => ({ kx: r.range(0.005, 0.02) / s, ky: r.range(0.005, 0.02) / s, p: r.range(0, 6.3), a: r.range(0.03, 0.08) }));
  const pickInside = (minR: number): [number, number] => {
    for (let i = 0; i < 500; i++) {
      const x = r.range(0.2, 0.8) * size;
      const y = r.range(0.2, 0.8) * size;
      if (tissue.every(([tx, ty]) => Math.hypot(tx - x, ty - y) > minR)) return [x, y];
    }
    return [size / 2, size / 2];
  };
  const [dx, dy] = pickInside(70 * s);
  let bubble: [number, number] = pickInside(80 * s);
  for (let i = 0; i < 40 && Math.hypot(bubble[0] - dx, bubble[1] - dy) < 170 * s; i++) bubble = pickInside(80 * s);
  const br = r.range(40, 52) * s;

  const field = (x: number, y: number) => {
    const d = (x - size / 2) * Math.cos(bandAngle) + (y - size / 2) * Math.sin(bandAngle) - bandOffset;
    let v = 0.42 + 0.38 * Math.exp(-(d * d) / (2 * (55 * s) ** 2));
    v += waves.reduce((sum, w) => sum + w.a * Math.sin(w.kx * x + w.ky * y + w.p), 0);
    const dd = Math.hypot(x - dx, y - dy);
    v -= 0.3 * Math.exp(-(dd * dd) / (2 * (48 * s) ** 2));
    return v + r.normal() * 0.04;
  };

  const pitch = 14 * s;
  const spotR = 5.2 * s;
  for (let row = 0; row * pitch * 0.866 < size; row++) {
    const y = 8 * s + row * pitch * 0.866;
    for (let col = 0; col * pitch < size; col++) {
      const x = 8 * s + col * pitch + (row % 2 ? pitch / 2 : 0);
      ctx.beginPath();
      if (!inTissue(x, y)) {
        ctx.fillStyle = "#dedbe6";
        ctx.arc(x, y, spotR * 0.8, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      let v = field(x, y);
      if (Math.hypot(x - bubble[0], y - bubble[1]) < br) v = 0.02 + Math.abs(r.normal()) * 0.03;
      ctx.fillStyle = viridis(v);
      ctx.arc(x, y, spotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Colour legend.
  const lx = 16 * s;
  const ly = size - 26 * s;
  const lw = 120 * s;
  const grad = ctx.createLinearGradient(lx, 0, lx + lw, 0);
  VIRIDIS.forEach((c, i) => grad.addColorStop(i / (VIRIDIS.length - 1), c));
  ctx.fillStyle = grad;
  ctx.fillRect(lx, ly, lw, 9 * s);
  ctx.fillStyle = "#2b2140";
  ctx.font = `${11 * s}px system-ui, sans-serif`;
  ctx.fillText("UMIs per spot: low → high", lx, ly - 4 * s);

  return { canvas, targets: [{ shape: "circle", cx: bubble[0] / size, cy: bubble[1] / size, r: (br + 10 * s) / size }] };
}
