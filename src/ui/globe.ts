// The home page's Earth: a small pixel globe spinning on its axis. The axis stands upright in the picture, so the north
// pole stays where it is, right under the UFO, while the continents pass by.
import { facing, groundAt, hex, type Ground, type Rgb } from "../art/planet";
import { PALETTE } from "../art/sprites";

/** Pixels across, outline included, and screen pixels per drawn pixel (as large as the hosts' pixels). */
const N = 30;
const PX = 4;
const TURN_S = 45;
const FPS = 8;
/** Seen from a little above the equator, so the ice around the pole shows as a cap. */
const TILT = (20 * Math.PI) / 180;
/** Starts with Europe and Africa in view. */
const START = 195;

const COLOURS: Record<Ground, Rgb> = { o: hex("#4fa3e0"), l: hex("#6fcf7f"), d: hex("#ecd394"), i: hex("#ffffff") };
const OUTLINE = hex(PALETTE.k);
const RANK: Ground[] = ["o", "l", "d", "i"];

/** For every pixel on the disc, the places it covers (3 x 3 samples): one sample alone would make coasts flicker. */
type Pixel = { i: number; places: [number, number][] };

function pixels(img: ImageData): Pixel[] {
  const r = N / 2 - 1;
  const out: Pixel[] = [];
  const onDisc = (x: number, y: number) => Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) < r;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      if (!onDisc(x, y)) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => onDisc(x + dx, y + dy));
        if (edge) img.data.set([...OUTLINE, 255], i);
        continue;
      }
      const places: Pixel["places"] = [];
      for (const sy of [1 / 6, 1 / 2, 5 / 6])
        for (const sx of [1 / 6, 1 / 2, 5 / 6]) {
          let px = (x + sx - N / 2) / r;
          let py = (N / 2 - (y + sy)) / r;
          const d = Math.hypot(px, py);
          if (d > 0.999) [px, py] = [(px / d) * 0.999, (py / d) * 0.999];
          const pz = Math.sqrt(1 - px * px - py * py); // towards the viewer
          const lat = Math.asin(py * Math.cos(TILT) + pz * Math.sin(TILT));
          const lon = Math.atan2(px, pz * Math.cos(TILT) - py * Math.sin(TILT));
          places.push([(lat * 180) / Math.PI, (lon * 180) / Math.PI]);
        }
      out.push({ i, places });
    }
  return out;
}

/** The spinning globe. It stops by itself once it leaves the page, and stands still if the player prefers less motion. */
export function globe(className: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  canvas.className = `sprite ${className}`;
  canvas.style.width = canvas.style.height = `${N * PX}px`;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  const disc = pixels(img);
  const draw = (centre: number) => {
    for (const { i, places } of disc) {
      const votes = { o: 0, l: 0, d: 0, i: 0 };
      // The sea ice around the pole is not on the map; it keeps the pole white all the way round.
      for (const [lat, lon] of places) votes[lat > 73 ? "i" : groundAt(lat, lon + centre)]++;
      const winner = RANK.reduce((a, b) => (votes[b] > votes[a] ? b : a));
      img.data.set([...COLOURS[winner], 255], i);
    }
    ctx.putImageData(img, 0, 0);
  };
  draw(START);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const start = performance.now();
  const timer = setInterval(() => {
    if (!canvas.isConnected) clearInterval(timer);
    else if (!document.hidden && !still.matches) draw(facing(START, (performance.now() - start) / 1000, TURN_S));
  }, 1000 / FPS);
  return canvas;
}
