// Leaving a session: an in-game question instead of losing everything to a stray tap, and the browser's or phone's
// back button treated like the Home button. Nothing is stored; the history entry only marks "a session is open".
import { t } from "../i18n";
import { h } from "./dom";

/** Resolves true when the player really wants to leave. Escape, the backdrop and "Keep playing" all mean stay. */
export function askLeave(): Promise<boolean> {
  if (document.querySelector("dialog.ask")) return Promise.resolve(false);
  return new Promise((resolve) => {
    const stay = h("button", { class: "btn primary", type: "button" }, t("leave.stay"));
    const go = h("button", { class: "btn", type: "button" }, t("leave.go"));
    const dialog = h("dialog", { class: "ask card" }, h("h2", {}, t("leave.title")), h("p", {}, t("leave.text")), h("div", { class: "actions" }, go, stay));
    const close = (leave: boolean) => {
      dialog.remove();
      resolve(leave);
    };
    stay.addEventListener("click", () => close(false));
    go.addEventListener("click", () => close(true));
    dialog.addEventListener("cancel", () => close(false));
    dialog.addEventListener("click", (e) => e.target === dialog && close(false));
    document.body.append(dialog);
    dialog.showModal();
    stay.focus();
  });
}

const open = () => (history.state as { inGame?: boolean } | null)?.inGame === true;
// History can be unavailable (some file:// contexts); the Home button still works then.
const attempt = (fn: () => void) => {
  try {
    fn();
  } catch {
    /* ignore */
  }
};
// After a reload the title screen shows, so a leftover marker means nothing.
attempt(() => open() && history.replaceState(null, ""));
// The question appears over the round as it was; the browser must not scroll it on "back".
attempt(() => (history.scrollRestoration = "manual"));

let onBack: (() => void) | null = null;
window.addEventListener("popstate", () => onBack?.());

/** While a session (or its end screen) is open, "back" runs the handler instead of leaving the game. */
export function trapBack(handler: () => void): void {
  onBack = handler;
  attempt(() => open() || history.pushState({ inGame: true }, ""));
}

export function releaseBack(): void {
  onBack = null;
  attempt(() => open() && history.back());
}
