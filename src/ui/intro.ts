// Short, skippable intro: the UFO arrives, Lumma and Noly explain why they need the player's help.
// Shown automatically on the first visit; replayable from the title screen.
import { sprite } from "../art/sprites";
import { hostSprite, type Host } from "./host";
import type { SpeakerT } from "../content/schema";
import { t } from "../i18n";
import { CHARACTERS, type Mood } from "../story/characters";
import { clear, h } from "./dom";

type IntroKey = `intro.${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;

const SCRIPT: { speaker: SpeakerT; key: IntroKey; mood: Mood }[] = [
  { speaker: "noly", key: "intro.1", mood: "wow" },
  { speaker: "lumma", key: "intro.2", mood: "happy" },
  { speaker: "noly", key: "intro.3", mood: "wow" },
  { speaker: "lumma", key: "intro.4", mood: "happy" },
  { speaker: "noly", key: "intro.5", mood: "happy" },
  { speaker: "lumma", key: "intro.6", mood: "wow" },
  { speaker: "noly", key: "intro.7", mood: "happy" },
  { speaker: "lumma", key: "intro.8", mood: "wow" },
];
/** The line at which the hosts pull out a postcard. */
const POSTCARD_LINE = 3;

const SEEN_KEY = "labgame:introSeen";

export function introSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function showIntro(done: () => void): void {
  const root = document.getElementById("app")!;
  clear(root);
  window.scrollTo(0, 0);

  const hosts: Record<SpeakerT, Host> = { lumma: hostSprite("lumma", "happy", 4), noly: hostSprite("noly", "happy", 4) };
  const holders: Record<SpeakerT, HTMLElement> = {
    lumma: h("div", { class: "crew-member" }, hosts.lumma.el),
    noly: h("div", { class: "crew-member" }, hosts.noly.el),
  };
  const setMood = (s: SpeakerT, mood: Mood) => hosts[s].setMood(mood);

  const name = h("span", { class: "speaker" });
  const text = h("p", { class: "intro-text" });
  const hint = h("p", { class: "intro-hint" }, t("intro.tap"));
  const box = h("div", { class: "intro-box bubble" }, name, text, hint);
  const skip = h("button", { class: "btn secondary intro-skip", type: "button" }, t("intro.skip"));
  const postcard = h("div", { class: "postcard poster intro-postcard" }, h("div", { class: "poster-art burst-night" }, sprite("earth", 4)));
  const scene = h(
    "div",
    { class: "intro" },
    skip,
    h("div", { class: "intro-stage", "aria-hidden": "true" }, h("div", { class: "intro-ufo" }, sprite("ufo", 6)), postcard),
    h("div", { class: "intro-crew" }, holders.lumma, holders.noly),
    box,
  );
  root.append(scene);

  let i = -1;
  let typing = 0;
  let full = "";
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    clearInterval(typing);
    document.removeEventListener("keydown", onKey);
    markSeen();
    done();
  };

  const next = () => {
    if (finished) return;
    if (typing) {
      // First tap completes the current line.
      clearInterval(typing);
      typing = 0;
      text.textContent = full;
      return;
    }
    i++;
    if (i >= SCRIPT.length) return finish();
    const line = SCRIPT[i];
    postcard.classList.toggle("out", i >= POSTCARD_LINE);
    setMood(line.speaker, line.mood);
    for (const s of ["lumma", "noly"] as const) holders[s].classList.toggle("talking", s === line.speaker);
    box.classList.toggle("from-right", CHARACTERS[line.speaker].side === "right");
    name.textContent = t(CHARACTERS[line.speaker].nameKey);
    full = t(line.key);
    text.textContent = "";
    let n = 0;
    typing = window.setInterval(() => {
      n = Math.min(full.length, n + 2);
      text.textContent = full.slice(0, n);
      if (n >= full.length) {
        clearInterval(typing);
        typing = 0;
      }
    }, 16);
    hint.textContent = i === SCRIPT.length - 1 ? t("intro.start") : t("intro.tap");
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") finish();
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      next();
    }
  };
  document.addEventListener("keydown", onKey);
  skip.addEventListener("click", (e) => {
    e.stopPropagation();
    finish();
  });
  scene.addEventListener("click", next);
  // Let the UFO arrive before the first line.
  setTimeout(() => i < 0 && next(), 1300);
}
