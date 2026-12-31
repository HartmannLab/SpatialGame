// Title screen, session flow (rounds + reveals with zoom progress) and the zoom-in summary.
import { sprite } from "../art/sprites";
import { allRounds, ladder, roundsFor } from "../content";
import type { RoundT, ScaleLevelT } from "../content/schema";
import { dailyNumber, dailyPick, dateKey, loadDaily, quickPick, recordDailyRun, saveDaily, type DailyRecord, type Mode } from "../game/daily";
import { collect, loadAlbum, saveAlbum } from "../game/album";
import { fractionForLevel, ladderIndex, MULTI_ROUND_POINTS, pointsToNext, resultTile, ROUND_POINTS, SESSION_ROUNDS, sessionFraction, sessionProgress, spotReachable, type RoundResult } from "../game/scoring";
import { traitsOf } from "../game/variety";
import { LANGUAGES, LANGUAGE_NAMES, answerName, language, localNumber, lt, setLanguage, t } from "../i18n";
import type { RoundOutcome } from "../rounds/common";
import type { Mood } from "../story/characters";
import { playName } from "../rounds/name";
import { estimateValue, playEstimate } from "../rounds/estimate";
import { playPick } from "../rounds/pick";
import { playSpot } from "../rounds/spot";
import { note, revealSummary, revealView, say } from "./dialogue";
import { clear, clicked, h, wait } from "./dom";
import { showCredits } from "./credits";
import { burstOfPairs, turningHelix } from "./deepest";
import { globe } from "./globe";
import { hostSprite } from "./host";
import { showIntro } from "./intro";
import { askLeave, releaseBack, trapBack } from "./leave";
import { levelLabel, postage, showPostage } from "./postage";
import { promptCard } from "./prompt";
import { getReady } from "./ready";
import { isReviewer, onTripleTap, toggleReviewer } from "./reviewer";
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

/** Where the game lives online; the shared result links to it. */
const GAME_URL = "https://hartmannlab.github.io/SpatialGame/";

/** The scale ladder in the wording of the current mode. */
const levelsFor = (m: Mode): ScaleLevelT[] => ladder.levels.map((l) => (m === "education" && l.education ? { ...l, ...l.education } : l));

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

/** A short message that fades out by itself. */
function toast(text: string): void {
  const el = h("div", { class: "toast", role: "status" }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), 2200);
}

export function showTitle(): void {
  releaseBack();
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
  const ufo = h("div", { class: "ufo-wrap" }, sprite("ufo", 5, "ufo"), h("div", { class: "beam" }));
  onTripleTap(ufo, () => {
    const on = toggleReviewer();
    showTitle();
    toast(t(on ? "reviewer.on" : "reviewer.off"));
  });
  const scene = h("div", { class: "title-scene", "aria-hidden": "true" }, ufo, globe("earth"), h("div", { class: "poster-host left" }, hostSprite("lumma", "happy", 4).el), h("div", { class: "poster-host right" }, hostSprite("noly", "happy", 4).el));
  const reviewed = allRounds.filter((r) => r.status === "reviewed").length;
  // Language: the current flag; tapping it opens the offered languages (release builds only offer reviewed translations).
  const flags = LANGUAGES.length > 1 ? languageMenu() : null;
  const link = (key: "play.intro" | "play.credits", go: () => void) => h("a", { href: "#", onclick: (e: Event) => (e.preventDefault(), go()) }, t(key));
  root.append(
    h("div", { class: "title-meta" }, h("span", { class: "working" }, t("version", { version: __APP_VERSION__ })), flags),
    h("header", { class: "postcard poster" }, h("div", { class: "poster-art burst-night" }, h("p", { class: "poster-greeting" }, t("title.greeting")), h("h1", {}, t("title")), scene)),
    h("p", { class: "tagline" }, t("tagline")),
    h(
      "section",
      { class: "card menu" },
      h("div", { class: "segmented", role: "group" }, modeBtn("education"), modeBtn("expert")),
      h("p", { class: "mode-desc" }, t(`mode.${mode}.desc`)),
      h("button", { class: "btn primary big", type: "button", onclick: () => runSession("daily") }, daily ? t("play.dailyAgain") : t("play.daily")),
      daily ? dailyBest(daily) : null,
      h("button", { class: "btn big", type: "button", onclick: () => runSession("quick") }, t("play.quick")),
    ),
    albumEl(),
    h(
      "footer",
      { class: "footer" },
      link("play.intro", () => showIntro(showTitle)),
      " · ",
      link("play.credits", () => showCredits(showTitle)),
      ...(isReviewer()
        ? [h("br", {}), t("footer.reviewer", { count: allRounds.length, reviewed }), " · ", h("a", { href: "#review" }, t("footer.review"))]
        : []),
    ),
  );
  startAbductions(scene);
}

/** The stamps collected so far in this mode; a tap shows one up close. */
function albumEl(): HTMLElement {
  const levels = levelsFor(mode);
  const album = loadAlbum(mode);
  const have = levels.filter((l) => album[l.id]).length;
  // What a usual session is worth: seven rounds, one of them "name as many".
  const usual = (SESSION_ROUNDS - 1) * ROUND_POINTS + MULTI_ROUND_POINTS;
  return h(
    "section",
    { class: "album" },
    h("h2", {}, h("span", {}, t("album.title")), " ", h("span", { class: "album-count" }, t("album.count", { n: have, total: levels.length }))),
    h(
      "div",
      { class: "album-page" },
      ...levels.map((l, i) =>
        h(
          "button",
          { class: "album-slot", type: "button", "aria-label": album[l.id] ? levelLabel(l) : t("album.empty"), onclick: () => showPostage(l, i, album[l.id], Math.ceil((fractionForLevel(i, levels.length) * usual) / 10) * 10) },
          postage(l, i, 48, Boolean(album[l.id])),
        ),
      ),
    ),
  );
}

function play(round: RoundT, mount: HTMLElement): Promise<RoundOutcome> {
  if (round.type === "pick") return playPick(round, mount);
  if (round.type === "name") return playName(round, mount);
  if (round.type === "estimate") return playEstimate(round, mount);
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

const pts = (points: number) => t("score.pts", { points });

function languageMenu(): HTMLElement {
  const current = language();
  const menu = h(
    "div",
    { class: "lang-menu", role: "menu", "aria-label": t("lang.choose"), hidden: true },
    ...LANGUAGES.map((l) =>
      h(
        "button",
        { class: `lang-option ${l === current ? "on" : ""}`, type: "button", role: "menuitemradio", "aria-checked": String(l === current), onclick: () => (setLanguage(l), showTitle()) },
        sprite(`flag-${l}`, 2),
        h("span", {}, LANGUAGE_NAMES[l]),
      ),
    ),
  );
  const toggle = h(
    "button",
    { class: "flag on", type: "button", "aria-haspopup": "menu", "aria-expanded": "false", title: t("lang.current", { name: LANGUAGE_NAMES[current] }), "aria-label": t("lang.current", { name: LANGUAGE_NAMES[current] }) },
    sprite(`flag-${current}`, 2),
    h("span", { class: "caret", "aria-hidden": "true" }, "▾"),
  );
  const wrap = h("div", { class: "langs" }, toggle, menu);
  const close = (e: Event) => {
    if (!wrap.contains(e.target as Node)) setOpen(false);
  };
  const setOpen = (open: boolean) => {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) document.addEventListener("pointerdown", close);
    else document.removeEventListener("pointerdown", close);
  };
  toggle.addEventListener("click", () => setOpen(Boolean(menu.hidden)));
  return wrap;
}

/** Today's best Daily in this mode, with the number of attempts when there was more than one. */
function dailyBest(daily: DailyRecord): HTMLElement {
  const level = levelsFor(daily.mode).find((l) => l.id === daily.levelId);
  const points = daily.results.reduce((sum, r) => sum + r.points, 0);
  const attempts = daily.attempts ?? 1;
  return h(
    "p",
    { class: "daily-best" },
    t("daily.best", { points: pts(points), level: level ? lt(level.name) : "" }),
    attempts > 1 ? " " : "",
    attempts > 1 ? h("span", { class: "nowrap" }, `(${t("daily.attempts", { n: attempts })})`) : "",
    h("br", {}),
    h("a", { href: "#", onclick: (e: Event) => (e.preventDefault(), showSummary(daily.results, "daily", false, daily.bestAttempt ?? 1, daily.key)) }, t("daily.see")),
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
  // Fixed at the start, so a Daily played across midnight still counts for the day it was picked for.
  const key = dateKey();
  const rounds = kind === "daily" ? dailyPick(pool, key, mode, traitsOf) : quickPick(pool, traitsOf);
  const levels = levelsFor(mode);
  const results: RoundResult[] = [];
  let total = 0;
  let levelIdx = 0;
  // Home and the back button: once there is a finished round to lose, ask first.
  const leave = async () => {
    if (!results.length || (await askLeave())) showTitle();
    else trapBack(leave); // the back button used up its history entry
  };
  trapBack(leave);
  for (let i = 0; i < rounds.length; i++) {
    const round = rounds[i];
    clear(root);
    window.scrollTo(0, 0);
    const dots = h("div", { class: "progress" }, ...rounds.map((_, j) => h("span", { class: j < i ? "done" : j === i ? "now" : "" })));
    const score = h("span", { class: "score" }, pts(total));
    const body = h("div", { class: "round-body" });
    const question = promptCard(round);
    // A timed round first says so; its question appears together with the running clock.
    const ready = round.type === "name" ? getReady(round) : null;
    root.append(
      h(
        "div",
        { class: "round-header" },
        h("button", { class: "home", type: "button", onclick: leave, "aria-label": t("summary.home") }, "⌂"),
        h("span", { class: "counter" }, t("round.counter", { i: i + 1, n: rounds.length })),
        isReviewer() && round.status === "draft" ? h("span", { class: "badge" }, t("draft")) : null,
        score,
      ),
      dots,
      isReviewer() ? h("p", { class: "round-id" }, `id: ${round.id}`) : "",
      ready?.el ?? question,
      body,
    );
    if (ready) {
      await ready.started;
      if (!ready.el.isConnected) return;
      ready.el.replaceWith(question);
      window.scrollTo(0, 0);
    }
    const outcome = await play(round, body);
    if (!body.isConnected) return; // the player left for the title screen (or a new session): drop this one
    results.push(outcome.result);
    total += outcome.result.points;
    score.textContent = pts(total);

    // Each round adds its share of the ladder, so zoom only ever moves inwards during a session.
    const zoom = zoomStrip(levels, levelIdx);
    const newIdx = ladderIndex(sessionProgress(results, rounds), levels.length);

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
  let attempt = 1;
  if (kind === "daily") {
    const fraction = sessionFraction(results);
    const record = recordDailyRun(loadDaily(key, mode), { key, mode, results, fraction, levelId: levels[ladderIndex(fraction, levels.length)].id });
    saveDaily(record);
    attempt = record.attempts ?? 1;
  }
  await showSummary(results, kind, true, attempt, key);
}

function shareText(results: RoundResult[], kind: Kind, attempt = 1, key = dateKey()): string {
  const levels = levelsFor(mode);
  const level = levels[ladderIndex(sessionFraction(results), levels.length)];
  // A replayed Daily says which attempt it was, so it is never passed off as a first try.
  const header =
    kind === "daily"
      ? `${t("share.header", { n: dailyNumber(key), mode: t(`mode.${mode}`) })}${attempt > 1 ? ` · ${t("share.attempt", { n: attempt })}` : ""}`
      : `👽 ${t("title")} · ${t("play.quick")} · ${t(`mode.${mode}`)}`;
  return [header, t("share.observed", { name: lt(level.name), size: localNumber(level.size_label) }), results.map(resultTile).join(""), GAME_URL].join("\n");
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

async function showSummary(results: RoundResult[], kind: Kind, animate: boolean, attempt = 1, key = dateKey()): Promise<void> {
  const root = app();
  clear(root);
  window.scrollTo(0, 0);
  trapBack(showTitle);
  const levels = levelsFor(mode);
  const idx = ladderIndex(sessionFraction(results), levels.length);
  const level = levels[idx];
  // The front of a postcard from wherever the score got us; it zooms in place by place.
  const art = h("div", { class: "poster-art burst-day" });
  const card = h("section", { class: "postcard poster summary-poster" }, art);
  const place = h("p", { class: "summary-place" }, t("summary.zooming"));
  root.append(card, place);
  const show = (i: number) => {
    const deepest = i === levels.length - 1;
    const picture = deepest ? turningHelix(animate) : sprite(levels[i].sprite ?? "", 7, "zoom-in poster-place");
    art.classList.toggle("deepest", deepest);
    art.replaceChildren(
      h("p", { class: "poster-greeting" }, t("summary.greeting")),
      // "Greetings from a kidney" is one phrase; "Bons baisers !" stands alone, so the place starts with a capital.
      h("h2", {}, t("summary.greeting").endsWith("!") ? capitalize(lt(levels[i].name)) : lt(levels[i].name)),
      picture,
      h("span", { class: "poster-size" }, localNumber(levels[i].size_label)),
      h("div", { class: "poster-host left" }, hosts[0]),
      h("div", { class: "poster-host right" }, hosts[1]),
    );
    if (deepest && animate) burstOfPairs(picture);
  };
  const happy: Mood = idx >= levels.length / 2 ? "wow" : "happy";
  const hosts = [hostSprite("lumma", happy, 3).el, hostSprite("noly", happy, 3).el];
  if (animate) {
    for (let i = 0; i <= idx; i++) {
      show(i);
      await wait(i === idx ? 200 : 220);
    }
  } else show(idx);

  // What the score did, in points: where it got us, and what is missing to the next place.
  const max = results.reduce((s, r) => s + r.maxPoints, 0);
  const missing = pointsToNext(results, levels.length);
  place.replaceChildren(
    h("strong", {}, t("summary.observed", { name: lt(level.name) })),
    h("br", {}),
    missing === null ? t("summary.deepest") : t(missing === 1 ? "summary.nextOne" : "summary.next", { points: missing, name: lt(levels[idx + 1].name), size: localNumber(levels[idx + 1].size_label) }),
  );
  // New stamps for every place passed on the way in (only for a session just played).
  if (animate) {
    const { album, fresh } = collect(loadAlbum(mode), levels.map((l) => l.id), idx, key);
    saveAlbum(mode, album);
    if (fresh.length) {
      const shown = fresh.slice(-NEW_STAMPS_SHOWN);
      root.append(
        h(
          "section",
          { class: "new-stamps" },
          h("h3", {}, fresh.length === 1 ? t("album.new") : t("album.newMany", { n: fresh.length })),
          h("div", { class: "album-page" }, ...shown.map((id) => levels.findIndex((l) => l.id === id)).map((i) => h("span", { role: "img", "aria-label": levelLabel(levels[i]) }, postage(levels[i], i, 46)))),
        ),
      );
    }
  }
  const shareBtn = h("button", { class: "btn primary", type: "button" }, t("summary.share"));
  shareBtn.addEventListener("click", async () => {
    if (await copy(shareText(results, kind, attempt, key))) shareBtn.textContent = t("summary.copied");
  });
  root.append(
    mode === "education" ? say("noly", lt(level.fact), idx >= levels.length / 2 ? "wow" : "happy") : note(lt(level.fact)),
    h(
      "section",
      { class: "card result" },
      h("p", { class: "tiles" }, results.map(resultTile).join(" ")),
      h("p", { class: "legend-line muted" }, t("summary.legend")),
      h("p", { class: "total" }, t("score.of", { points: results.reduce((s, r) => s + r.points, 0), max })),
      h("pre", { class: "share-preview" }, shareText(results, kind, attempt, key)),
      shareBtn,
      kind === "daily" ? h("p", { class: "muted" }, t("summary.dailyDone")) : null,
    ),
    h(
      "div",
      { class: "actions" },
      h("button", { class: "btn big", type: "button", onclick: () => runSession(kind) }, kind === "daily" ? t("play.dailyAgain") : t("summary.again")),
      h("button", { class: "btn big secondary", type: "button", onclick: showTitle }, t("summary.home")),
    ),
    recap(results) ?? "",
  );
}

/** The end screen shows the deepest new stamps; the album on the home page has them all. */
const NEW_STAMPS_SHOWN = 5;

/** How many accepted answers the recap lists before "+N more". */
const RECAP_LIST = 6;
// Dots, not commas: many answers are whole sentences with commas of their own.
const list = (items: string[]) => (items.length > RECAP_LIST ? `${items.slice(0, RECAP_LIST).join(" · ")} ${t("name.more", { n: items.length - RECAP_LIST })}` : items.join(" · "));
const line = (cls: string, label: string, items: string[]) =>
  items.length ? h("p", { class: `recap-line ${cls}` }, h("strong", {}, `${label}${t("punct.colon")}`), list(items)) : null;

/** What the player found and missed in one round (empty for results saved before v0.6). */
function recapLines(round: RoundT, r: RoundResult): (HTMLElement | null)[] {
  if (round.type === "spot") return r.hits === undefined ? [] : [h("p", { class: "recap-line" }, t("spot.found", { hits: r.hits, total: spotReachable(round.taps, round.targets?.length ?? round.taps) }))];
  if (round.type === "estimate") return r.guess === undefined ? [] : [h("p", { class: "recap-line" }, t("estimate.recap", { guess: estimateValue(round, r.guess), answer: estimateValue(round, round.answer) }))];
  if (!r.picks) return [];
  if (round.type === "pick") {
    const valid = round.candidates.filter((c) => c.valid);
    const label = (ids: string[]) => ids.map((id) => round.candidates.find((c) => c.id === id)?.label).filter((l) => l !== undefined).map(lt);
    const found = valid.filter((c) => r.picks!.includes(c.id)).map((c) => c.id);
    const missed = valid.filter((c) => !r.picks!.includes(c.id)).map((c) => c.id);
    const bust = r.busted ? r.picks.filter((id) => !valid.some((c) => c.id === id)) : [];
    if (valid.some((c) => !c.label)) return [h("p", { class: "recap-line" }, t("recap.images", { found: found.length, total: valid.length })), line("bad", t("recap.bust"), label(bust))];
    return [line("good", t("recap.found"), label(found)), line("missed", t("recap.missed"), label(missed)), line("bad", t("recap.bust"), label(bust))];
  }
  const mine = new Set(r.picks);
  const named = round.answers.filter((a) => mine.has(a.canonical)).map(answerName);
  const others = round.answers
    .filter((a) => !mine.has(a.canonical))
    .sort((a, b) => a.tier - b.tier)
    .map(answerName);
  if (round.multi) return [line("good", t("name.youNamed", { n: mine.size }), named), line("missed", t("recap.others"), others)];
  return [named.length ? line("good", t("name.yourAnswer"), named) : h("p", { class: "recap-line bad" }, t("name.none")), line("missed", t("recap.others"), others)];
}

/** End-of-game recap: every round's question, score, what was found or missed, and the take-home message. */
function recap(results: RoundResult[]): HTMLElement | null {
  const items = results.flatMap((r) => {
    const round = allRounds.find((x) => x.id === r.roundId);
    if (!round) return [];
    return [
      h(
        "li",
        { class: "recap-item" },
        // Folded by default: the question and score show; a tap opens what was found or missed and the take-home message.
        h(
          "details",
          {},
          h("summary", { class: "recap-head" }, h("span", { class: "recap-tile" }, resultTile(r)), h("strong", {}, lt(round.prompt)), h("span", { class: "recap-pts" }, `${r.points} / ${r.maxPoints}`)),
          ...recapLines(round, r),
          h("p", { class: "recap-note" }, revealSummary(round.reveal)),
          sourcesEl(round),
        ),
      ),
    ];
  });
  return items.length ? h("section", { class: "card recap" }, h("h3", {}, t("recap.title")), h("ol", { class: "recap-list" }, ...items)) : null;
}
