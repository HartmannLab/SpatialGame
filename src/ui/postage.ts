// Postage stamps: one per scale of the ladder, with real perforations. Collected ones live in an album on this device.
import { sprite } from "../art/sprites";
import type { ScaleLevelT } from "../content/schema";
import { localNumber, lt, t } from "../i18n";
import { h } from "./dom";

/** Paper colours, so neighbouring stamps differ. */
const TINTS = ["#bfe0f7", "#ffdfae", "#dcd2ff", "#ffd0da", "#c9f0d8", "#ffe7a3"];
/** Drawn at this many pixels per CSS pixel. */
const K = 3;

/** A stamp `width` CSS pixels wide. An uncollected one is only its empty place in the album. */
export function postage(level: ScaleLevelT, index: number, width: number, collected = true): HTMLElement {
  const w = width * K;
  const hh = Math.round(w * 1.24);
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = hh;
  cv.style.width = `${width}px`;
  cv.style.height = `${hh / K}px`;
  const c = cv.getContext("2d")!;
  c.fillStyle = collected ? "#fffdf8" : "rgba(255,255,255,.1)";
  c.fillRect(0, 0, w, hh);
  if (collected) {
    // Printed area: a coloured field inside a thin engraved frame, the picture, and the "price", which is the size.
    const m = w * 0.105;
    const foot = hh * 0.2;
    c.fillStyle = TINTS[index % TINTS.length];
    c.fillRect(m, m, w - 2 * m, hh - 2 * m);
    c.strokeStyle = "rgba(43,33,64,.55)";
    c.lineWidth = Math.max(1.5, w * 0.012);
    c.strokeRect(m + w * 0.028, m + w * 0.028, w - 2 * m - w * 0.056, hh - 2 * m - w * 0.056);
    const art = sprite(level.sprite ?? "", 1);
    const s = Math.min((w - 2 * m) * 0.74, hh - 2 * m - foot);
    c.imageSmoothingEnabled = false;
    c.drawImage(art, (w - s) / 2, m + (hh - 2 * m - foot - s) / 2 + w * 0.03, s, s * (art.height / art.width));
    c.fillStyle = "#2b2140";
    c.font = `900 ${Math.round(w * 0.15)}px Nunito, sans-serif`;
    c.textAlign = "center";
    c.fillText(localNumber(level.size_label), w / 2, hh - m - w * 0.075, w - 2 * m - w * 0.1);
  }
  // Punch the perforations last, through paper and print alike.
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  const holes = (length: number, at: (d: number) => [number, number]) => {
    const n = Math.round(length / (w / 8));
    for (let i = 0; i <= n; i++) {
      c.beginPath();
      c.arc(...at((length * i) / n), w * 0.036, 0, Math.PI * 2);
      c.fill();
    }
  };
  holes(w, (d) => [d, 0]);
  holes(w, (d) => [d, hh]);
  holes(hh, (d) => [0, d]);
  holes(hh, (d) => [w, d]);
  const el = h("span", { class: `postage${collected ? "" : " empty"}` }, cv);
  el.style.setProperty("--turn", `${[-3, 2, -1.5, 3, -2.5, 1.5, 2.5][index % 7]}deg`);
  return el;
}

/** "An egg cell, 120 µm" for labels. */
export const levelLabel = (l: ScaleLevelT) => `${lt(l.name)}, ${localNumber(l.size_label)}`;

/** A closer look at one stamp of the album. */
export function showPostage(level: ScaleLevelT, index: number, collectedOn: string | undefined, pointsToGet: number): void {
  const close = h("button", { class: "btn primary", type: "button" }, t("album.close"));
  const dialog = h(
    "dialog",
    { class: "ask card stamp-card" },
    postage(level, index, 118, Boolean(collectedOn)),
    h("h2", {}, collectedOn ? lt(level.name).charAt(0).toUpperCase() + lt(level.name).slice(1) : t("album.empty")),
    h("p", {}, collectedOn ? lt(level.fact) : t("album.get", { points: pointsToGet })),
    h("div", { class: "actions" }, close),
  );
  const end = () => dialog.remove();
  close.addEventListener("click", end);
  dialog.addEventListener("cancel", end);
  dialog.addEventListener("click", (e) => e.target === dialog && end());
  document.body.append(dialog);
  dialog.showModal();
}
