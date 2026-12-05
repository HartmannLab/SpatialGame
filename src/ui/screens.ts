// Title screen, session flow (rounds + reveals with zoom progress) and the zoom-in summary.
import { sprite } from "../art/sprites";
import { INCLUDE_DRAFTS, allRounds, ladder, roundsFor } from "../content";
import type { RoundT } from "../content/schema";
import { dailyNumber, dailyPick, dateKey, loadDaily, quickPick, saveDaily, type Mode } from "../game/daily";
import { ladderIndex, resultTile, sessionFraction, type RoundResult } from "../game/scoring";
import { lt, t } from "../i18n";
import type { RoundOutcome } from "../rounds/common";
import { playName } from "../rounds/name";
import { playPick } from "../rounds/pick";
import { playSpot } from "../rounds/spot";
import { note, revealView, say } from "./dialogue";
import { clear, clicked, h, wait } from "./dom";
import { showCredits } from "./credits";
import { showIntro } from "./intro";
import { zoomStrip } from "./zoom";

type Kind = "daily" | "quick";

const app = () => document.getElementById("app")!;

function loadMode(): Mode {
  try {
    return localStorage.getItem("labgame:mode") === "expert" ? "expert" : "education";
  } catch {
    return "education";
  }
}
let mode: Mode = loadMode();
function setMode(m: Mode): void {
  mode = m;
  try {
    localStorage.setItem("labgame:mode", m);
  } catch {
    /* ignore */
  }
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Every few seconds the UFO beams up something tiny from the planet's surface. */
const ABDUCTEES: [string, number][] = [
  ["cow", 2],
  ["human", 1],
  ["flask", 2],
  ["microscope", 1],
  ["scientist", 1],
  ["dna", 1],
  ["mitochondrion", 1],
  ["antibody", 1],
];
/** Irregular gaps: at least 5 s, about 12 s on average, occasionally much longer. */
const nextAbduction = () => Math.min(30_000, 5000 - Math.log(1 - Math.random()) * 7000);
function startAbductions(scene: HTMLElement): void {
  const tick = () => {
    if (!scene.isConnected) return;
    const [id, scale] = ABDUCTEES[Math.floor(Math.random() * ABDUCTEES.length)];
    const item = sprite(id, scale, "abductee");
    scene.append(item);
    scene.classList.add("abducting");
    item.addEventListener("animationend", () => {
      item.remove();
      scene.classList.remove("abducting");
    });
    setTimeout(tick, nextAbduction());
  };
  setTimeout(tick, 2500 + Math.random() * 6000);
}

export function showTitle(): void {
  const root = app();
  clear(root);
  window.scrollTo(0, 0);
  const daily = loadDaily(dateKey(), mode);
  const modeBtn = (m: Mode) =>
    h(
      "button",
      { class: `seg ${m === mode ? "on" : ""}`, type: "button", "aria-pressed": String(m === mode), onclick: () => (setMode(m), showTitle()) },
      t(`mode.${m}`),
    );
  const scene = h(
    "div",
    { class: "title-scene", "aria-hidden": "true" },
    h("div", { class: "ufo-wrap" }, sprite("ufo", 5, "ufo"), h("div", { class: "beam" })),
    sprite("earth", 6, "earth"),
  );
  root.append(
    h("header", { class: "title" }, h("h1", {}, t("title")), h("span", { class: "working" }, t("version", { version: __APP_VERSION__ }))),
    scene,
    say("lumma", t("tagline")),
    h(
      "section",
      { class: "card menu" },
      h("div", { class: "segmented", role: "group" }, modeBtn("education"), modeBtn("expert")),
      h("p", { class: "mode-desc" }, t(`mode.${mode}.desc`)),
      h(
        "button",
        { class: "btn primary big", type: "button", onclick: () => (daily ? showSummary(daily.results, "daily", false) : runSession("daily")) },
        daily ? t("play.dailyDone") : t("play.daily"),
      ),
      h("button", { class: "btn big", type: "button", onclick: () => runSession("quick") }, t("play.quick")),
      h("button", { class: "btn credits-btn", type: "button", onclick: () => showCredits(showTitle) }, t("play.credits")),
    ),
    h(
      "footer",
      { class: "footer" },
      t("footer", { count: allRounds.length }),
      h("br", {}),
      h("a", { href: "#", onclick: (e: Event) => (e.preventDefault(), showIntro(showTitle)) }, t("play.intro")),
      " · ",
      h("a", { href: "#review" }, "content review"),
    ),
  );
  startAbductions(scene);
}

function play(round: RoundT, mount: HTMLElement): Promise<RoundOutcome> {
  if (round.type === "pick") return playPick(round, mount);
  if (round.type === "name") return playName(round, mount);
  return playSpot(round, mount);
}

function sourcesEl(round: RoundT): HTMLElement {
  return h(
    "details",
    { class: "sources" },
    h("summary", {}, t("reveal.sources")),
    h("ul", {}, ...round.sources.map((s) => h("li", {}, s.url ? h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.label) : s.label))),
  );
}

async function runSession(kind: Kind): Promise<void> {
  const pool = roundsFor(mode);
  const root = app();
  if (!pool.length) {
    clear(root);
    root.append(h("p", {}, t("empty")), h("button", { class: "btn", onclick: showTitle }, t("summary.home")));
    return;
  }
  const rounds = kind === "daily" ? dailyPick(pool, dateKey(), mode) : quickPick(pool);
  const levels = ladder.levels;
  const results: RoundResult[] = [];
  let total = 0;
  let cumulative = 0;
  let levelIdx = 0;
  for (let i = 0; i < rounds.length; i++) {
    const round = rounds[i];
    clear(root);
    window.scrollTo(0, 0);
    const dots = h("div", { class: "progress" }, ...rounds.map((_, j) => h("span", { class: j < i ? "done" : j === i ? "now" : "" })));
    const score = h("span", { class: "score" }, `${total} pts`);
    const body = h("div", { class: "round-body" });
    root.append(
      h(
        "div",
        { class: "round-header" },
        h("button", { class: "home", type: "button", onclick: showTitle, "aria-label": t("summary.home") }, "⌂"),
        h("span", { class: "counter" }, t("round.counter", { i: i + 1, n: rounds.length })),
        round.status === "draft" ? h("span", { class: "badge" }, t("draft")) : null,
        score,
      ),
      dots,
      INCLUDE_DRAFTS ? h("p", { class: "round-id" }, `id: ${round.id}`) : "",
      h("section", { class: "card prompt" }, h("h2", {}, lt(round.prompt)), round.prompt_note ? h("p", { class: "prompt-note" }, lt(round.prompt_note)) : null),
      body,
    );
    const outcome = await play(round, body);
    results.push(outcome.result);
    total += outcome.result.points;
    score.textContent = `${total} pts`;

    // Each round adds its share of the ladder, so zoom only ever moves inwards during a session.
    cumulative += outcome.result.fraction;
    const zoom = zoomStrip(levels, levelIdx);
    const newIdx = ladderIndex(cumulative / rounds.length, levels.length);

    const next = h("button", { class: "btn primary big", type: "button" }, i === rounds.length - 1 ? t("reveal.finish") : t("reveal.next"));
    const reveal = h(
      "section",
      { class: "card reveal" },
      h("div", { class: `points ${outcome.result.busted ? "bust" : ""}` }, `${resultTile(outcome.result)} ${t("reveal.points", { points: outcome.result.points })}`),
      zoom.el,
      outcome.details,
      revealView(round.reveal, mode, outcome.mood),
      sourcesEl(round),
      next,
    );
    root.append(reveal);
    await wait(400);
    reveal.scrollIntoView({ behavior: "smooth", block: "nearest" });
    void zoom.goTo(newIdx);
    levelIdx = newIdx;
    await clicked(next);
  }
  if (kind === "daily") {
    const fraction = sessionFraction(results);
    saveDaily({ key: dateKey(), mode, results, fraction, levelId: levels[ladderIndex(fraction, levels.length)].id });
  }
  await showSummary(results, kind, true);
}

function shareText(results: RoundResult[], kind: Kind): string {
  const level = ladder.levels[ladderIndex(sessionFraction(results), ladder.levels.length)];
  const header =
    kind === "daily"
      ? t("share.header", { n: dailyNumber(dateKey()), mode: t(`mode.${mode}`) })
      : `👽 ${t("title")} · ${t("play.quick")} · ${t(`mode.${mode}`)}`;
  return [header, t("share.observed", { name: lt(level.name), size: level.size_label }), results.map(resultTile).join("")].join("\n");
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = h("textarea", {}, text);
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

async function showSummary(results: RoundResult[], kind: Kind, animate: boolean): Promise<void> {
  const root = app();
  clear(root);
  window.scrollTo(0, 0);
  const levels = ladder.levels;
  const idx = ladderIndex(sessionFraction(results), levels.length);
  const level = levels[idx];
  const heading = h("h2", { class: "summary-title" }, t("summary.zooming"));
  const scope = h("div", { class: "scope" });
  const caption = h("p", { class: "scope-caption" });
  const rungs = levels.map((lv) => h("span", { class: "rung", title: `${lt(lv.name)} (${lv.size_label})` }));
  root.append(heading, scope, caption, h("div", { class: "ladder" }, ...rungs));

  const show = (i: number) => {
    scope.replaceChildren(sprite(levels[i].sprite ?? "", 7, "zoom-in"));
    caption.textContent = `${capitalize(lt(levels[i].name))} · ${levels[i].size_label}`;
    rungs.forEach((r, j) => r.classList.toggle("on", j <= i));
  };
  if (animate) {
    for (let i = 0; i <= idx; i++) {
      show(i);
      await wait(i === idx ? 200 : 220);
    }
  } else show(idx);

  heading.textContent = t("summary.observed", { name: lt(level.name) });
  const shareBtn = h("button", { class: "btn primary", type: "button" }, t("summary.share"));
  shareBtn.addEventListener("click", async () => {
    if (await copy(shareText(results, kind))) shareBtn.textContent = t("summary.copied");
  });
  root.append(
    mode === "education" ? say("noly", lt(level.fact), idx >= levels.length / 2 ? "wow" : "happy") : note(lt(level.fact)),
    h(
      "section",
      { class: "card result" },
      h("p", { class: "tiles" }, results.map(resultTile).join(" ")),
      h("p", { class: "legend-line muted" }, t("summary.legend")),
      h("p", { class: "total" }, `${results.reduce((s, r) => s + r.points, 0)} pts`),
      h("pre", { class: "share-preview" }, shareText(results, kind)),
      shareBtn,
      kind === "daily" ? h("p", { class: "muted" }, t("summary.dailyDone")) : null,
    ),
    h(
      "div",
      { class: "actions" },
      kind === "quick" ? h("button", { class: "btn big", type: "button", onclick: () => runSession("quick") }, t("summary.again")) : null,
      h("button", { class: "btn big secondary", type: "button", onclick: showTitle }, t("summary.home")),
    ),
  );
}
