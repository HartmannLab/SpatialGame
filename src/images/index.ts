// Image registry: code-drawn synthetic images (with exact targets) and bundled image files.
import type { ImageRefT, TargetT } from "../content/schema";
import { heTumour, heVessels } from "./he";
import { multiplex } from "./multiplex";
import { visiumArtefact } from "./visium";
import { makeCanvas } from "./geometry";

export interface Generated {
  canvas: HTMLCanvasElement;
  targets: TargetT[];
}

type Generator = (seed: number, params: Record<string, unknown>, size: number) => Generated;

export const GENERATORS: Record<string, Generator> = {
  "he-vessels": heVessels,
  "he-tumour": heTumour,
  multiplex,
  "visium-artefact": visiumArtefact,
};

// Image files live in content/images/ and are inlined into the build (single-file friendly).
const files = import.meta.glob<string>("/content/images/**/*.{png,jpg,jpeg,webp}", { eager: true, query: "?url", import: "default" });

const cache = new Map<string, Promise<Generated>>();

export function renderImage(ref: ImageRefT, size: number, fileTargets: TargetT[] = []): Promise<Generated> {
  const key = JSON.stringify(ref) + size;
  let p = cache.get(key);
  if (!p) {
    p = "generator" in ref ? Promise.resolve(generate(ref.generator, ref.seed, ref.params, size)) : loadFile(ref.src, size, fileTargets);
    cache.set(key, p);
  }
  return p;
}

/** Generated canvases are cached and shared, so each DOM use needs its own copy. */
export function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(src.width, src.height);
  ctx.drawImage(src, 0, 0);
  return canvas;
}

function generate(name: string, seed: number, params: Record<string, unknown>, size: number): Generated {
  const g = GENERATORS[name];
  if (!g) throw new Error(`Unknown image generator '${name}'`);
  return g(seed, params, size);
}

function loadFile(src: string, size: number, targets: TargetT[]): Promise<Generated> {
  const url = files[`/content/images/${src}`];
  if (!url) return Promise.reject(new Error(`Image not found: content/images/${src}`));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { canvas, ctx } = makeCanvas(size);
      // Centre-crop to a square.
      const m = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
      resolve({ canvas, targets });
    };
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = url;
  });
}
