// The question card: a little context in light type, then the question in bold, then an optional hint to open.
import type { RoundT } from "../content/schema";
import { lt, t } from "../i18n";
import { h } from "./dom";

export function promptCard(round: RoundT): HTMLElement {
  return h(
    "section",
    { class: "postcard prompt" },
    round.context ? h("p", { class: "prompt-context" }, lt(round.context)) : null,
    h("h2", {}, lt(round.prompt)),
    round.prompt_note ? h("p", { class: "prompt-note" }, lt(round.prompt_note)) : null,
    round.hint ? h("details", { class: "hint" }, h("summary", {}, t("hint.label")), h("p", {}, lt(round.hint))) : null,
  );
}
