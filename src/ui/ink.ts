// Rubber stamps: worn ink pressed onto paper or onto a photo. One word each, plus the points.
import { t } from "../i18n";
import type { TierT } from "../content/schema";
import { h } from "./dom";

let ready = false;
/** The wear of the rubber, drawn once: mostly solid, with bare specks and a few thin patches. */
function prepare(): void {
  if (ready) return;
  ready = true;
  const n = 96;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, n, n);
  let s = 5;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 9; i++) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 12 + r() * 14);
    g.addColorStop(0, "rgba(0,0,0,.17)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.setTransform(1.6, 0, 0, 0.8, r() * n, r() * n);
    ctx.fillRect(-30, -30, 60, 60);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.6})`;
    const w = r() < 0.12 ? 2 : 1;
    ctx.fillRect(Math.floor(r() * n), Math.floor(r() * n), w, w);
  }
  document.documentElement.style.setProperty("--wear", `url(${c.toDataURL()})`);
}

function ink(cls: string, ...text: (string | HTMLElement)[]): HTMLElement {
  prepare();
  const el = h("span", { class: `ink ${cls}` }, h("span", { class: "ink-face" }, ...text));
  // Nobody stamps twice at the same angle, nor with the same patch of ink.
  el.style.setProperty("--turn", `${(-9 + Math.random() * 7).toFixed(1)}deg`);
  el.style.setProperty("--patch", `${Math.floor(Math.random() * 96)}px ${Math.floor(Math.random() * 96)}px`);
  return el;
}

/** "SEEN +22"; a rare find gets its own word and golden ink. The rarity is spelled out for screen readers. */
export function seenStamp(tier: TierT, points: number): HTMLElement {
  return ink(`tier-${tier}`, t(tier === 3 ? "stamp.rare" : "stamp.seen"), h("b", {}, `+${points}`), h("span", { class: "sr" }, ` ${t(`tier.${tier}`)}`));
}

export function returnStamp(): HTMLElement {
  return ink("returned", t("stamp.returned"));
}
