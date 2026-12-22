// Spot the region: tap the image; each distinct target found counts, up to the number of taps.
import type { SpotRoundT, TargetT } from "../content/schema";
import { scoreSpot, spotReachable } from "../game/scoring";
import { lt, t } from "../i18n";
import { renderImage } from "../images";
import { hitTarget, makeCanvas, pathPolygon } from "../images/geometry";
import { h } from "../ui/dom";
import { creditText, moodFor, type RoundOutcome } from "./common";

const SIZE = 600;

function outline(ctx: CanvasRenderingContext2D, tg: TargetT): void {
  if (tg.shape === "circle") {
    ctx.beginPath();
    ctx.arc(tg.cx * SIZE, tg.cy * SIZE, tg.r * SIZE, 0, Math.PI * 2);
  } else {
    pathPolygon(ctx, tg.points, SIZE);
  }
}

export async function playSpot(round: SpotRoundT, mount: HTMLElement): Promise<RoundOutcome> {
  const gen = await renderImage(round.image, SIZE, round.targets ?? []);
  const targets = round.targets?.length ? round.targets : gen.targets;
  const { canvas, ctx } = makeCanvas(SIZE);
  canvas.className = "spot-canvas";
  if ("alt" in round.image) {
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", lt(round.image.alt));
  }
  const taps: { x: number; y: number; hit: boolean }[] = [];
  const found = new Set<number>();
  const counter = h("p", { class: "status" }, t("spot.taps", { n: round.taps }));

  const draw = (reveal: boolean) => {
    ctx.drawImage(gen.canvas, 0, 0);
    if (reveal) {
      ctx.save();
      ctx.setLineDash([10, 7]);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(43,33,64,0.7)";
      targets.forEach((tg) => (outline(ctx, tg), ctx.stroke()));
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffd75e";
      targets.forEach((tg) => (outline(ctx, tg), ctx.stroke()));
      ctx.restore();
    }
    for (const tap of taps) {
      const x = tap.x * SIZE;
      const y = tap.y * SIZE;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      if (tap.hit) {
        ctx.strokeStyle = "#2b2140";
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#5ee08f";
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else {
        for (const [w, c] of [[7, "#2b2140"], [3.5, "#ff5a6e"]] as const) {
          ctx.lineWidth = w;
          ctx.strokeStyle = c;
          ctx.beginPath();
          ctx.moveTo(x - 12, y - 12);
          ctx.lineTo(x + 12, y + 12);
          ctx.moveTo(x + 12, y - 12);
          ctx.lineTo(x - 12, y + 12);
          ctx.stroke();
        }
      }
    }
  };
  draw(false);
  const credit = "src" in round.image ? h("p", { class: "img-credit" }, creditText([`${round.image.credit} (${round.image.license})`])) : "";
  // Give up (or bank what was found so far) instead of spending every tap.
  const stopBtn = h("button", { class: "btn secondary", type: "button" }, t("pick.stopEmpty"));
  mount.append(h("div", { class: "spot-wrap print" }, canvas), credit, counter, h("div", { class: "actions" }, stopBtn));

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      done = true;
      stopBtn.remove();
      draw(true);
      counter.textContent = t("spot.found", { hits: found.size, total: spotReachable(round.taps, targets.length) });
      counter.classList.add(found.size ? "good-text" : "bad-text");
      const result = scoreSpot(round.id, found.size, round.taps, targets.length);
      resolve({ result, details: null, mood: moodFor(result) });
    };
    stopBtn.addEventListener("click", () => !done && finish());
    // "click", not "pointerdown": on a phone, starting to scroll on the image must not cost a tap.
    canvas.addEventListener("click", (ev) => {
      if (done) return;
      const rect = canvas.getBoundingClientRect();
      const x = (ev.clientX - rect.left) / rect.width;
      const y = (ev.clientY - rect.top) / rect.height;
      if (targets.some((tg, i) => found.has(i) && hitTarget(x, y, tg))) return; // already found: free retap
      const idx = targets.findIndex((tg) => hitTarget(x, y, tg));
      if (idx >= 0) found.add(idx);
      taps.push({ x, y, hit: idx >= 0 });
      const left = round.taps - taps.length;
      counter.textContent = t("spot.taps", { n: left });
      if (left <= 0 || found.size >= spotReachable(round.taps, targets.length)) finish();
      else {
        draw(false);
        if (found.size) stopBtn.textContent = t("pick.stop", { points: scoreSpot(round.id, found.size, round.taps, targets.length).points });
      }
    });
  });
}
