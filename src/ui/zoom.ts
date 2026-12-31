// Zoom progress shown after every round: a small microscope view stepping down the scale ladder.
import { sprite } from "../art/sprites";
import type { ScaleLevelT } from "../content/schema";
import { localNumber, lt, t } from "../i18n";
import { h, wait } from "./dom";

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function zoomStrip(levels: ScaleLevelT[], startIdx: number): { el: HTMLElement; goTo: (idx: number) => Promise<void> } {
  const scope = h("div", { class: "mini-scope" });
  const name = h("strong", {});
  const rungs = levels.map((lv, i) => {
    const rung = h("span", { class: "rung", title: `${lt(lv.name)} (${localNumber(lv.size_label)})` });
    rung.style.setProperty("--i", String(i));
    return rung;
  });
  const el = h(
    "div",
    { class: "zoom-strip" },
    scope,
    h("div", { class: "zoom-text" }, h("span", { class: "muted" }, t("zoom.now")), name, h("div", { class: "ladder small" }, ...rungs)),
  );
  let current = startIdx;
  const show = (i: number) => {
    scope.replaceChildren(sprite(levels[i].sprite ?? "", 2, "zoom-in"));
    name.textContent = `${capitalize(lt(levels[i].name))} · ${localNumber(levels[i].size_label)}`;
    rungs.forEach((r, j) => r.classList.toggle("on", j <= i));
  };
  show(current);
  return {
    el,
    async goTo(idx: number) {
      while (current < idx) {
        await wait(280);
        show(++current);
      }
      // Nothing deeper: the scope glows and the ladder does a wave.
      el.classList.toggle("deepest", current === levels.length - 1);
    },
  };
}
