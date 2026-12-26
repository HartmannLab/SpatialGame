// A pause before every timed round: it says that the clock will run, and the clock only starts when the player says so.
import { sprite } from "../art/sprites";
import type { NameRoundT } from "../content/schema";
import { t } from "../i18n";
import { h } from "./dom";

/** The card to show instead of the question. `started` resolves on the tap, so the answer box may take the focus at once. */
export function getReady(round: NameRoundT): { el: HTMLElement; started: Promise<void> } {
  const start = h("button", { class: "btn primary big", type: "button" }, t("ready.start"));
  const el = h(
    "section",
    { class: "postcard prompt ready" },
    sprite("stopwatch", 4, "ready-clock"),
    h("h2", {}, t("ready.title")),
    h("p", {}, t(round.multi ? "ready.many" : "ready.one", { n: round.time_limit_s })),
    h("p", { class: "prompt-note" }, t("ready.note")),
    start,
  );
  return { el, started: new Promise((resolve) => start.addEventListener("click", () => resolve(), { once: true })) };
}
