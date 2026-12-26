// Pixel sprites. Characters are hand-drawn as text maps; scale-ladder icons are drawn small in code,
// then snapped to hard pixels and outlined so everything shares one sprite-art look.

export const PALETTE: Record<string, string> = {
  k: "#2b2140", // outline
  w: "#ffffff",
  g: "#8fe3b0", // Lumma's skin
  G: "#3fbf6a", // bright green (protein stain)
  p: "#ff9fb5", // cheeks, antenna tips
  y: "#ffd75e", // Lumma's hair
  b: "#9fd8f7",
  s: "#d9d4e6",
  S: "#9a93ad",
  l: "#c9b6ff", // Noly's skin
  h: "#f2f0f8", // Noly's white beard
  H: "#b3aec9", // Noly's silver hair
  n: "#3a4a8c", // Noly's blazer
  N: "#26305e",
  d: "#5a5570", // Lumma's space suit
  D: "#3b3752",
  o: "#ffb06b",
  v: "#4f7bff", // blue (nucleus stain)
  r: "#e8475f", // red (suit accents, microtubule stain)
  F: "#ffd2b8", // skin (scientist)
  z: "#8a5a36", // brown hair (scientist)
  B: "#27408b", // flag blue
  K: "#16121d", // flag black
  Y: "#f7c325", // flag gold
};

export type Mood = "happy" | "wow" | "sad";
// Mouth rows per mood, swapped into each character's base map.
const MOUTHS: Record<Mood, [string, string]> = { happy: ["k..k", ".kk."], wow: [".kk.", ".kk."], sad: [".kk.", "k..k"] };
const mouth = (m: Mood, fill: string): [string, string] => [MOUTHS[m][0].replaceAll(".", fill), MOUTHS[m][1].replaceAll(".", fill)];

/**
 * Lumma: a playful, fictional nod to a pioneer of spatial proteomics and citizen science
 * (blonde hair pulled back, a dark armoured space suit with white panels and red accents, like her
 * sci-fi game character, and a patch in protein-atlas stain colours). Not a portrait.
 */
function lumma(m: Mood, blink: boolean): string[] {
  const [m1, m2] = mouth(m, "g");
  return [
    "....p..........p....",
    "....k..........k....",
    ".....k........k.....",
    "......kyyyyyyk......",
    "....kkyyyyyyyykk....",
    "...kyyyyyyyyyyyyk...",
    "..kyyyyyyyyyyyyyyk..",
    "..kyyyggggggggyyyk..",
    "..kyggggggggggggyk..",
    blink ? "..kyggggggggggggyk.." : "..kyggwwggggwwggyk..",
    blink ? "..kyggkkggggkkggyk.." : "..kyggwkggggwkggyk..",
    "..kypggggggggggpyk..",
    `..kygggg${m1}ggggyk..`,
    `...kgggg${m2}ggggk...`,
    "....kggggggggggk....",
    ".....kkkkkkkkkk.....",
    "....kdddwwwwdddk....",
    "...kwwddddddddwwk...",
    "..kdwddGvddrrddwdk..",
    "..kdwddvrddrrddwdk..",
    "..kgdddddrrdddddgk..",
    "...kDDDDDDDDDDDDk...",
    "....kDDDk..kDDDk....",
    "....kkkkk..kkkkk....",
  ];
}

/**
 * Noly: a playful, fictional nod to a spatial-biology pioneer with a soft spot for UFOs
 * (silver crop, thick rectangular dark glasses, short white beard, navy blazer, a multi-coloured
 * "multiplexed" antenna). Not a portrait.
 */
function noly(m: Mood, blink: boolean): string[] {
  const [m1, m2] = mouth(m, "h");
  return [
    ".........yp.........",
    "..........k.........",
    "..........k.........",
    "......kkkkkkkk......",
    "....kkHHHHHHHHkk....",
    "...kHHHHHHHHHHHHk...",
    "..kHHHHHHHHHHHHHHk..",
    "..kHHllllllllllHHk..",
    ".kllkkkkkkkkkkkkllk.",
    blink ? ".kllkllkllllkllkllk." : ".kllkwwkllllkwwkllk.",
    blink ? ".kllkkkkllllkkkkllk." : ".kllkwkkllllkwkkllk.",
    ".klpkkkkllllkkkkplk.",
    ".kllllllllllllllllk.",
    `.kllllhh${m1}hhllllk.`,
    `..klllhh${m2}hhlllk..`,
    "...kllhhhhhhhhllk...",
    ".....kkhhhhhhkk.....",
    ".......kkkkkk.......",
    "....kknnnwwwwnnnkk..",
    "...knnnnnwwnnnnnk...",
    "..knnnnnnwwnnnnnnk..",
    "..knlnnnnwwnnnnlnk..",
    "..knnnnnnnnnnnnnnk..",
    "...kNNNk....kNNNk...",
    "...kkkkk....kkkkk...",
  ];
}

const hosts: Record<string, string[]> = {};
for (const [id, draw] of [["lumma", lumma], ["noly", noly]] as const) {
  for (const m of ["happy", "wow", "sad"] as const) {
    const base = m === "happy" ? id : `${id}-${m}`;
    hosts[base] = draw(m, false);
    hosts[`${base}-blink`] = draw(m, true);
  }
}

/** Language flags for the title screen: 15×9 inside a 1-pixel outline. */
const flagRows = (rows: string[]) => ["k".repeat(17), ...rows.map((r) => `k${r}k`), "k".repeat(17)];
const FLAGS: Record<string, string[]> = {
  "flag-en": flagRows([
    "rrwBBBwrwBBBwrr",
    "BwrwBBwrwBBwrwB",
    "BBwrrwwrwwrrwBB",
    "wwwwwwwrwwwwwww",
    "rrrrrrrrrrrrrrr",
    "wwwwwwwrwwwwwww",
    "BBwrrwwrwwrrwBB",
    "BwrwBBwrwBBwrwB",
    "rrwBBBwrwBBBwrr",
  ]),
  "flag-fr": flagRows(Array(9).fill("BBBBBwwwwwrrrrr")),
  "flag-de": flagRows([...Array(3).fill("K".repeat(15)), ...Array(3).fill("r".repeat(15)), ...Array(3).fill("Y".repeat(15))]),
};

export const TEXT_SPRITES: Record<string, string[]> = {
  ...hosts,
  ...FLAGS,
  ufo: [
    "......kkkk......",
    ".....kbbbbk.....",
    "....kbwbbbbk....",
    "....kbbgbbbk....",
    "..kkkkkkkkkkkk..",
    ".kssssssssssssk.",
    "kSsysSsysSsysSsk",
    ".kSSSSSSSSSSSSk.",
    "..kkkkkkkkkkkk..",
    "...k.k....k.k...",
  ],
  // Before a timed round.
  stopwatch: [
    ".....kkkkk.....",
    ".....kSSSk.....",
    "......kSk...kk.",
    "....kkkkkkk.kk.",
    "..kkwwwwwwwkk..",
    ".kkwwwwkwwwwkk.",
    ".kwwwwwrwwwwwk.",
    "kwwwwwwrwwwwwwk",
    "kwwwwwwrwwwwwwk",
    "kwkwwwwrrrrwkwk",
    "kwwwwwwwwwwwwwk",
    "kswwwwwwwwwwwsk",
    ".kswwwwwwwwwsk.",
    ".kksswwkwwsskk.",
    "..kkksssssskk..",
    "....kkkkkkk....",
  ],
  // A tiny, gender-neutral scientist being beamed up: chin-length bob, dot eyes, and a long lab coat
  // (lapels in a V, front opening, breast pocket with a pen) over a plain top.
  scientist: [
    ".kk............kk.",
    "kFFk...kkkk...kFFk",
    "kFFk..kzzzzk..kFFk",
    ".kwwkkzzzzzzkkwwk.",
    "..kwwkzFFFFzkwwk..",
    "..kwwkzkFFkzkwwk..",
    "...kwkzFFFFzkwk...",
    "...kwkkFppFkkwk...",
    "....kwkkFFkkwk....",
    "....kwsggggswk....",
    "....kwwsggswwk....",
    "....kwvwwswwwk....",
    "....kwsswswwwk....",
    "....kwwwwswwwk....",
    "....kwwwwswwwk....",
    "....kwwwwswwwk....",
    "....kkkkkkkkkk....",
    ".....knnk.knnk....",
    ".....kkkk.kkkk....",
  ],
  // Tiny abductees for the title screen.
  cow: ["........kk", ".kkkkkkkwk", "kwwkwwwwwk", "kwkkwwkwwk", ".kwwwwwwk.", ".k.k..k.k.", ".k.k..k.k."],
  flask: ["..kkkk..", "..kssk..", "..kssk..", ".kssssk.", ".kppppk.", "kppppppk", "kppppppk", ".kkkkkk."],
};

type Draw = (c: CanvasRenderingContext2D) => void;

const disc = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
};
const line = (c: CanvasRenderingContext2D, pts: number[][], stroke: string, w: number) => {
  c.strokeStyle = stroke;
  c.lineWidth = w;
  c.lineCap = "round";
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

/** 20x20 drawings, one per scale-ladder sprite id. */
const ICONS: Record<string, Draw> = {
  earth: (c) => {
    disc(c, 10, 10, 9, 9, "#4fa3e0");
    disc(c, 6.5, 7, 3.2, 2.4, "#6fcf7f");
    disc(c, 13.5, 12, 3.4, 2.8, "#6fcf7f");
    disc(c, 6, 14, 2, 1.5, "#6fcf7f");
    disc(c, 12.5, 4.5, 1.8, 1.2, "#6fcf7f");
    disc(c, 10, 1.8, 3, 1, "#ffffff");
  },
  city: (c) => {
    c.fillStyle = "#9fa8d6";
    c.fillRect(1, 9, 4, 10);
    c.fillRect(6, 4, 4, 15);
    c.fillRect(11, 7, 3, 12);
    c.fillRect(15, 11, 4, 8);
    c.fillStyle = "#ffd75e";
    [[7, 6], [8, 9], [7, 12], [2, 11], [12, 9], [12, 13], [16, 13]].forEach(([x, y]) => c.fillRect(x, y, 1.2, 1.2));
  },
  human: (c) => {
    disc(c, 10, 4, 3, 3, "#ffd2b8");
    c.fillStyle = "#7ec8f2";
    c.fillRect(7, 8, 6, 6);
    c.fillStyle = "#ffd2b8";
    c.fillRect(4.5, 8.5, 2, 5);
    c.fillRect(13.5, 8.5, 2, 5);
    c.fillStyle = "#4b5fb0";
    c.fillRect(7, 14, 2.5, 5);
    c.fillRect(10.5, 14, 2.5, 5);
  },
  kidney: (c) => {
    disc(c, 9, 10, 6.5, 8.5, "#d9606f");
    c.globalCompositeOperation = "destination-out";
    disc(c, 15.5, 10, 3.2, 3.2, "#000");
    c.globalCompositeOperation = "source-over";
    line(c, [[12.5, 10], [18, 9]], "#e8475f", 1.6);
    line(c, [[12.5, 11], [18, 13]], "#7ec8f2", 1.6);
  },
  slide: (c) => {
    c.fillStyle = "#dff3ff";
    c.fillRect(0.5, 5.5, 19, 9);
    c.fillStyle = "#f4f4f4";
    c.fillRect(0.5, 5.5, 5, 9);
    disc(c, 12.5, 10, 4.5, 3, "#f08fb0");
    disc(c, 13.5, 9.5, 1.5, 1, "#c94f75");
  },
  lobule: (c) => {
    c.fillStyle = "#e8a07a";
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = 10 + Math.cos(t) * 9;
      const y = 10 + Math.sin(t) * 9;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.fill();
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2 + Math.PI / 6;
      line(c, [[10, 10], [10 + Math.cos(t) * 7, 10 + Math.sin(t) * 7]], "#c97a55", 1);
      disc(c, 10 + Math.cos(t) * 8, 10 + Math.sin(t) * 8, 1.3, 1.3, "#d9606f");
    }
    disc(c, 10, 10, 2, 2, "#ffffff");
  },
  eye: (c) => {
    // An eyeball seen from the front and a little to the side, with its optic nerve at the back.
    line(c, [[15.5, 12.5], [19.3, 15.5]], "#ff9fb5", 2.6);
    disc(c, 9, 10, 8.4, 8.4, "#ffffff");
    disc(c, 9.8, 13.4, 6.6, 4.6, "#e9e4f3");
    disc(c, 8.4, 10, 7.6, 6.6, "#ffffff");
    line(c, [[15.8, 6.8], [13.6, 7.6]], "#ff9fb5", 0.8);
    line(c, [[15.4, 13.6], [13.4, 12.4]], "#ff9fb5", 0.8);
    disc(c, 7, 9.6, 4.4, 4.4, "#4f9bd9");
    disc(c, 7, 9.6, 3.4, 3.4, "#7ec8f2");
    disc(c, 7, 9.6, 2, 2, "#2b2140");
    disc(c, 5.8, 8.2, 0.9, 0.9, "#ffffff");
  },
  egg: (c) => {
    // An egg cell: a clear coat (zona pellucida), the big round cell, and its nucleus, a little off-centre.
    disc(c, 10, 10, 9, 9, "#a9c8f5");
    disc(c, 10, 10, 7.6, 7.6, "#e9f3ff");
    disc(c, 10, 10, 6.4, 6.4, "#e8ac2e");
    disc(c, 9.4, 9.4, 5.6, 5.6, "#ffd75e");
    disc(c, 7.2, 7.4, 1.7, 1.3, "#fff2b8");
    disc(c, 11.6, 11.2, 2.5, 2.5, "#6f7fe0");
    disc(c, 12.2, 11.6, 0.9, 0.9, "#3f4bb0");
  },
  glomerulus: (c) => {
    disc(c, 10, 10, 9, 9, "#ffe0ea");
    disc(c, 10, 10.5, 6.5, 6.5, "#f08fb0");
    c.strokeStyle = "#c94f75";
    c.lineWidth = 1.1;
    [[8, 8, 2.2], [12, 9, 2.4], [9, 13, 2.3], [13, 13, 1.8]].forEach(([x, y, r]) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    });
    line(c, [[10, 17], [10, 19.5]], "#e8475f", 2);
  },
  spot: (c) => {
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 4; col++) {
        const x = 3 + col * 4.6 + (row % 2) * 2.3;
        const y = 3 + row * 4.4;
        if (x < 19) disc(c, x, y, 1.7, 1.7, "#3b528b");
      }
    disc(c, 10.2, 11.8, 2.8, 2.8, "#fde725");
  },
  cell: (c) => {
    // A polygonal tissue cell (like a hepatocyte), nucleus off-centre, a few organelles.
    c.fillStyle = "#d9f4e4";
    c.beginPath();
    [[3, 4], [11, 1], [18, 5], [18, 14], [10, 19], [2, 15]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
    disc(c, 12.5, 8.5, 3.2, 3, "#6c8cff");
    disc(c, 13, 8, 1, 1, "#3c5bd6");
    disc(c, 6, 12, 2, 1, "#ffb06b");
    disc(c, 9.5, 15, 1.6, 0.9, "#ffb06b");
    line(c, [[5, 7], [8, 6], [9, 9]], "#b39ae0", 1);
  },
  rbc: (c) => {
    disc(c, 10, 10, 9, 9, "#e8475f");
    disc(c, 10, 10, 4, 4, "#f58796");
  },
  mitochondrion: (c) => {
    disc(c, 10, 10, 9.5, 5.5, "#ffb06b");
    disc(c, 10, 10, 7.8, 3.9, "#ffd8a8");
    line(c, [[3.5, 10], [5, 7], [6.5, 13], [8, 7], [9.5, 13], [11, 7], [12.5, 13], [14, 7], [15.5, 13], [16.5, 10]], "#e07b39", 1.1);
  },
  lysosome: (c) => {
    disc(c, 10, 10, 8, 8, "#c9b6ff");
    [[7, 7], [12, 6.5], [13.5, 11], [8, 12.5], [10.5, 9.5], [11, 14]].forEach(([x, y]) => disc(c, x, y, 1.2, 1.2, "#7d5fd0"));
  },
  ribosome: (c) => {
    // Two subunits (large below, small above) with the messenger RNA running through the channel between them.
    disc(c, 10, 14, 9, 5.6, "#4f9bd9"); // large subunit
    disc(c, 8, 13, 4.6, 2.2, "#7ec8f2");
    disc(c, 10, 4.8, 6.8, 3.9, "#9fd8f7"); // small subunit
    disc(c, 8.6, 3.8, 3.4, 1.6, "#d6f0ff");
    line(c, [[2.6, 9.6], [17.4, 9.6]], "#2b2140", 3.2); // the channel
    line(c, [[0.3, 10.8], [2, 9.6], [18, 9.6], [19.7, 10.8]], "#e8475f", 1.5); // mRNA
    [4.5, 7.5, 10.5, 13.5].forEach((x) => line(c, [[x, 9.6], [x, 8.4]], "#ff9fb5", 0.9)); // its bases
  },
  microscope: (c) => {
    // Classic upright microscope, facing left. Parts get distinct colours so the silhouette reads at icon size.
    c.fillStyle = "#3a4a8c";
    c.fillRect(3, 17, 14, 2.6); // base
    c.fillStyle = "#b9b4cf";
    c.fillRect(13.2, 10.5, 2.6, 7); // pillar
    line(c, [[14.5, 11], [14, 7.5], [11.8, 5.2]], "#b9b4cf", 2.6); // arm
    line(c, [[11.2, 10.2], [7.2, 2.6]], "#f4f2fa", 3.4); // body tube
    c.fillStyle = "#3a4a8c";
    c.fillRect(5, 0.4, 3.8, 2.2); // eyepiece
    c.fillRect(10.1, 9.8, 2.4, 2.4); // objective
    c.fillStyle = "#5a5570";
    c.fillRect(4.5, 12.8, 9, 1.7); // stage
    c.fillStyle = "#9fd8f7";
    c.fillRect(6.5, 12, 4.5, 0.9); // slide
    disc(c, 16.4, 13.6, 1.3, 1.3, "#ff9fb5"); // focus knob
    disc(c, 10.8, 15.7, 1.1, 0.9, "#ffd75e"); // light
  },
  antibody: (c) => {
    line(c, [[10, 19], [10, 10.5], [4, 3]], "#5cc28a", 3);
    line(c, [[10, 10.5], [16, 3]], "#5cc28a", 3);
    line(c, [[6.5, 10.5], [2, 5]], "#8fe3b0", 2);
    line(c, [[13.5, 10.5], [18, 5]], "#8fe3b0", 2);
  },
  dna: (c) => {
    const a: number[][] = [];
    const b: number[][] = [];
    for (let y = 0.5; y <= 19.5; y += 0.5) {
      a.push([10 + 6 * Math.sin(y * 0.5), y]);
      b.push([10 - 6 * Math.sin(y * 0.5), y]);
    }
    for (let y = 1.5; y < 19; y += 2.6) line(c, [[10 + 6 * Math.sin(y * 0.5), y], [10 - 6 * Math.sin(y * 0.5), y]], "#ffd75e", 1);
    line(c, a, "#7ec8f2", 2);
    line(c, b, "#ff9fb5", 2);
  },
};

const OUTLINE = [0x2b, 0x21, 0x40];
const baseCache = new Map<string, HTMLCanvasElement>();

function fromText(rows: string[]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const c = canvas.getContext("2d")!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      c.fillStyle = PALETTE[ch] ?? "#ff00ff";
      c.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
}

const hexToRgb = (hex: string): number[] => {
  const n = parseInt(hex.slice(1).replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3"), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Record every colour a drawing uses, so anti-aliased pixels can be snapped back to that palette. */
function recordColours(c: CanvasRenderingContext2D): number[][] {
  const used: number[][] = [];
  for (const prop of ["fillStyle", "strokeStyle"] as const) {
    const desc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, prop)!;
    Object.defineProperty(c, prop, {
      get: () => desc.get!.call(c),
      set: (v: string) => {
        if (/^#[0-9a-f]{3,6}$/i.test(v)) used.push(hexToRgb(v));
        desc.set!.call(c, v);
      },
    });
  }
  return used;
}

/** Render a 20×20 drawing at `inner` pixels (default 20), snapped to its palette and outlined. */
function fromDrawing(draw: Draw, inner = 20): HTMLCanvasElement {
  const N = inner + 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  const c = canvas.getContext("2d")!;
  const palette = recordColours(c);
  c.translate(1, 1);
  c.scale(inner / 20, inner / 20);
  draw(c);
  const img = c.getImageData(0, 0, N, N);
  const d = img.data;
  const solid = new Uint8Array(N * N);
  for (let i = 0; i < solid.length; i++) {
    solid[i] = d[i * 4 + 3] >= 110 ? 1 : 0;
    d[i * 4 + 3] = solid[i] ? 255 : 0;
    if (solid[i] && palette.length) {
      // Snap to the nearest colour the drawing actually used: hard pixel edges, no blur.
      const px = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
      let best = palette[0];
      let bestDist = Infinity;
      for (const p of palette) {
        const dist = (p[0] - px[0]) ** 2 + (p[1] - px[1]) ** 2 + (p[2] - px[2]) ** 2;
        if (dist < bestDist) [best, bestDist] = [p, dist];
      }
      d.set(best, i * 4);
    }
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (solid[i]) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < N && ny < N && solid[ny * N + nx];
      });
      if (near) d.set([...OUTLINE, 255], i * 4);
    }
  c.putImageData(img, 0, 0);
  return canvas;
}

function base(id: string): HTMLCanvasElement {
  let cv = baseCache.get(id);
  if (!cv) {
    if (TEXT_SPRITES[id]) cv = fromText(TEXT_SPRITES[id]);
    else if (ICONS[id]) cv = fromDrawing(ICONS[id]);
    else cv = fromDrawing((c) => disc(c, 10, 10, 8, 8, "#d9d4e6"));
    baseCache.set(id, cv);
  }
  return cv;
}

/** A drawn icon rendered larger (more pixels, same pixel style), e.g. for the app icon. */
export function largeIcon(id: string, inner: number): HTMLCanvasElement {
  if (!ICONS[id]) throw new Error(`No drawn icon '${id}'`);
  return fromDrawing(ICONS[id], inner);
}

export function hasSprite(id: string): boolean {
  return id in TEXT_SPRITES || id in ICONS;
}

/** A fresh canvas element showing the sprite, scaled up with crisp pixels. */
export function sprite(id: string, scale = 4, className = ""): HTMLCanvasElement {
  const src = base(id);
  const cv = document.createElement("canvas");
  cv.width = src.width;
  cv.height = src.height;
  cv.getContext("2d")!.drawImage(src, 0, 0);
  cv.className = `sprite ${className}`.trim();
  cv.style.width = `${src.width * scale}px`;
  cv.style.height = `${src.height * scale}px`;
  return cv;
}
