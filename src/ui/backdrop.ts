// The scene behind every screen: a pixel sky, and the Earth turning slowly at the end of the page. The planet sits below
// the content instead of under it, so text never has to be read against continents.
import { EARTH_H, EARTH_ROWS, EARTH_W } from "../art/earth-map";

/** Screen pixels per drawn pixel. */
const PX = 4;
/** One turn of the planet, in seconds, and how often it is redrawn. */
const TURN_S = 200;
const FPS = 8;
/** Latitude at the top of the horizon: high enough to show Europe and Asia, Africa and the Americas passing by. */
const TILT = (47 * Math.PI) / 180;

type Rgb = [number, number, number];
const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as Rgb;
const COLOURS: Record<string, Rgb> = { o: hex("#4a9bdc"), l: hex("#79cf82"), d: hex("#ecd394"), i: hex("#f3fbff") };
const CLOUD = hex("#ffffff");
const HALO = ["#9fd8f7", "#5f8fd6", "#3f4f9c"].map(hex);

const MAP: string[] = EARTH_ROWS.split(",").map((r) => r.replace(/([a-z])(\d+)/g, (_, k: string, n: string) => k.repeat(Number(n))));

/** A few drifting cloud banks: [longitude, latitude, half width, half height] in degrees. */
const CLOUDS = [[-160, 24, 16, 3], [-118, 8, 20, 2.5], [-70, 34, 14, 3], [-32, 14, 22, 2.5], [6, 38, 12, 2.5], [48, 4, 18, 3], [84, 26, 15, 2.5], [126, 12, 20, 3], [158, 36, 15, 2.5]];
const isCloud = (lon: number, lat: number) =>
  CLOUDS.some(([a, b, w, h]) => {
    const d = ((lon - a + 540) % 360) - 180;
    // Two overlapping ellipses make a lumpy bank rather than an egg.
    return (d / w) ** 2 + ((lat - b) / h) ** 2 < 1 || ((d - w * 0.7) / (w * 0.7)) ** 2 + ((lat - b - h * 0.8) / h) ** 2 < 1;
  });

interface Horizon {
  ctx: CanvasRenderingContext2D;
  img: ImageData;
  /** For every drawn pixel on the planet: its index, latitude and longitude (degrees) before rotation, and shade. */
  ground: { i: number; lat: number; lon: number; shade: number }[];
}

function horizon(canvas: HTMLCanvasElement, width: number): Horizon {
  const w = Math.ceil(width / PX);
  const R = w * 1.2;
  const sag = R - Math.sqrt(R * R - (w * w) / 4);
  const h = Math.round(sag + 21);
  canvas.width = w;
  canvas.height = h;
  canvas.style.height = `${h * PX}px`;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const ground: Horizon["ground"] = [];
  const top = HALO.length + 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const dx = x + 0.5 - w / 2;
      const dy = R + top - (y + 0.5); // height above the planet's centre
      const d = Math.hypot(dx, dy);
      if (d >= R) {
        const k = Math.floor(d - R);
        if (k < HALO.length) img.data.set([...HALO[k], [235, 170, 105][k]], i);
        continue;
      }
      const [px, py] = [dx / R, dy / R];
      const pz = Math.sqrt(Math.max(0, 1 - px * px - py * py)); // towards the viewer
      const lat = Math.asin(py * Math.sin(TILT) - pz * Math.cos(TILT));
      const lon = Math.atan2(px, py * Math.cos(TILT) + pz * Math.sin(TILT));
      ground.push({ i, lat: (lat * 180) / Math.PI, lon: (lon * 180) / Math.PI, shade: d > R - 1.5 ? 1.18 : d > R - 4 ? 1.07 : 1 });
    }
  return { ctx, img, ground };
}

function turn({ ctx, img, ground }: Horizon, degrees: number): void {
  for (const g of ground) {
    const lon = (((g.lon + degrees) % 360) + 360) % 360; // 0 = 180 W, as in the map
    const row = MAP[Math.min(EARTH_H - 1, Math.floor(((90 - g.lat) / 180) * EARTH_H))];
    const c = isCloud(lon - 180 + degrees * 0.12, g.lat) ? CLOUD : COLOURS[row[Math.floor((lon / 360) * EARTH_W)]];
    for (let k = 0; k < 3; k++) img.data[g.i + k] = Math.min(255, c[k] * g.shade);
    img.data[g.i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** Bands of night sky with small square stars, the same on every visit. */
function sky(canvas: HTMLCanvasElement, width: number, height: number): void {
  const w = Math.ceil(width / PX);
  const h = Math.ceil(height / PX);
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  const bands = ["#17132f", "#1a1637", "#1f1a41", "#252049", "#2b2555", "#322a61"];
  bands.forEach((b, i) => {
    c.fillStyle = b;
    c.fillRect(0, Math.floor((h * i) / bands.length), w, Math.ceil(h / bands.length) + 1);
  });
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // Text runs down the middle of the page: bright stars keep to the edges, faint ones may be anywhere.
  for (let i = 0; i < (w * h) / 330; i++) {
    const x = Math.floor(r() * w);
    const edge = x < w * 0.045 || x > w * 0.955 || (w > 160 && Math.abs(x - w / 2) > 72);
    c.fillStyle = (edge ? ["#ffffff", "#cfe8ff", "#ffe9a8", "#7b72b0"] : ["#4a4380", "#4a4380", "#574f8f", "#3f3972"])[Math.floor(r() * 4)];
    c.fillRect(x, Math.floor(r() * h), 1, 1);
  }
}

/** Adds the scene to the page and keeps the planet turning (not in background tabs, nor if the player prefers less motion). */
export function startBackdrop(): void {
  const night = document.createElement("canvas");
  night.className = "sky";
  const planet = document.createElement("canvas");
  planet.className = "horizon";
  for (const c of [night, planet]) c.setAttribute("aria-hidden", "true");
  document.body.prepend(night);
  document.body.append(planet);

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const start = performance.now();
  const angle = () => (still.matches ? 175 : 175 + ((performance.now() - start) / 1000 / TURN_S) * 360);
  let scene: Horizon;
  let size = "";
  const build = () => {
    // Phones change the window's height when their toolbars hide: only a new width, or a much taller window, redraws.
    const key = `${innerWidth}x${Math.ceil(innerHeight / 200)}`;
    if (key === size) return;
    size = key;
    sky(night, innerWidth, Math.max(innerHeight, screen.height || 0));
    scene = horizon(planet, document.documentElement.clientWidth);
    turn(scene, angle());
  };
  build();
  addEventListener("resize", build);
  setInterval(() => {
    if (!document.hidden && !still.matches) turn(scene, angle());
  }, 1000 / FPS);
}
