// The DNA double helix in pixels, with the proportions of the common B form: right-handed (the strand facing you climbs
// to the right), 3.4 nm per turn for a width of 2 nm, about 10.5 base pairs per turn, and two unequal grooves.

/** Pixels: distance from the axis to the middle of a strand, rows per turn, and rows between two base pairs. */
const RADIUS = 10;
const PITCH = 42;
const STEP = 4;
/** How far the second strand runs ahead of the first, in radians: a minor groove of 13 Å and a major one of 21 Å. */
const GROOVE = 2.4;
const WIDTH = 2 * RADIUS + 8;
/** A and G have two rings, T and C only one, so they take the larger part of a pair. */
const PURINE_SHARE = 0.58;

const INK = "#2b2140";
/** Strand colours: facing us, and in the shade at the back. */
const STRANDS = [
  { front: "#7ec8f2", back: "#4f97c9" },
  { front: "#ff9fb5", back: "#d46f8d" },
];
/** Base colours that stand out on the golden rays, and from the two strands. */
export const BASES = { A: "#ff8264", T: "#62cf92", G: "#ab92f5", C: "#fff8ef" } as const;
export type Base = keyof typeof BASES;
export const PARTNER: Record<Base, Base> = { A: "T", T: "A", G: "C", C: "G" };
/** The sequence drawn, read from the top. */
const SEQUENCE: Base[] = ["A", "G", "T", "C", "C", "A", "T", "G", "A", "C", "G", "T"];

/** Where a strand is at row `y` (downwards) after `turn` radians: `x` from the axis, `depth` from -1 (back) to 1 (facing us). */
export function strandAt(strand: 0 | 1, y: number, turn: number, radius = RADIUS, pitch = PITCH): { x: number; depth: number } {
  const phase = (2 * Math.PI * y) / pitch + turn + strand * GROOVE;
  return { x: radius * Math.sin(phase), depth: -Math.cos(phase) };
}

/** Draw `rows` rows of the helix, from the bottom up to the share `grown` (0 to 1). */
export function drawHelix(c: CanvasRenderingContext2D, rows: number, turn: number, grown = 1): void {
  c.clearRect(0, 0, WIDTH, rows);
  // Three rows of air at the top: the outline closes around the two loose ends.
  const top = Math.round(rows * (1 - grown)) + 3;
  const mid = WIDTH / 2;
  /** A round-ish blob, `r` pixels around a point. */
  const blob = (x: number, y: number, r: number, fill: string) => {
    c.fillStyle = fill;
    c.fillRect(Math.round(mid + x) - r, y - r + 1, 2 * r, 2 * r - 2);
    c.fillRect(Math.round(mid + x) - r + 1, y - r, 2 * r - 2, 2 * r);
  };
  const strands = (front: boolean) => {
    // Outline first, colour second, so a strand has no lines across it.
    for (const outline of [true, false])
      for (const s of [0, 1] as const)
        for (let y = top; y <= rows + 2; y += 0.25) {
          const { x, depth } = strandAt(s, y, turn);
          if (depth >= 0 === front) blob(x, Math.round(y), outline ? 3 : 2, outline ? INK : STRANDS[s][front ? "front" : "back"]);
        }
  };
  strands(false);
  for (let y = STEP / 2, i = 0; y < rows; y += STEP, i++) {
    if (y < top) continue;
    const from = strandAt(0, y, turn).x;
    const to = strandAt(1, y, turn).x;
    const base = SEQUENCE[i % SEQUENCE.length];
    const middle = from + (to - from) * (base === "A" || base === "G" ? PURINE_SHARE : 1 - PURINE_SHARE);
    const bar = (a: number, b: number, fill: string) => {
      const left = Math.round(mid + Math.min(a, b));
      c.fillStyle = fill;
      const width = Math.round(mid + Math.max(a, b)) - left;
      c.fillRect(left, y - 1, width, 2);
      c.fillStyle = INK;
      c.fillRect(left, y + 1, width, 1);
    };
    bar(from, middle, BASES[base]);
    bar(middle, to, BASES[PARTNER[base]]);
  }
  strands(true);
}

/** A helix canvas `rows` rows high, at `scale` CSS pixels per pixel. */
export function helixCanvas(rows: number, scale: number, className: string): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = WIDTH;
  cv.height = rows;
  cv.className = `sprite ${className}`;
  cv.style.width = `${WIDTH * scale}px`;
  cv.style.height = `${rows * scale}px`;
  return cv;
}
