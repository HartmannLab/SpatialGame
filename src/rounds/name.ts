// Name it. Single mode: type one answer before the timer ends (retries allowed until time is up).
// Multi mode: name as many as you can before time runs out; distinct answers add up towards par.
import type { NameRoundT, TierT } from "../content/schema";
import { looksLikeList, matchAnswer, suggestAnswer } from "../game/match";
import { MULTI_ROUND_POINTS, multiAnswerPoints, multiPointsSoFar, nameAnswerPoints, scoreName, scoreNameMulti } from "../game/scoring";
import { answerName, lt, t } from "../i18n";
import { h } from "../ui/dom";
import { moodFor, replay, type RoundOutcome } from "./common";

const SHOWN_PER_TIER = 10;

/** Every accepted answer by tier; the player's answers come first and are highlighted. */
function answerList(round: NameRoundT, found: number[]): HTMLElement {
  const el = h("div", { class: "answer-list" });
  const mine = new Set(found);
  if (!round.multi && found.length) {
    const a = round.answers[found[0]];
    el.append(h("p", { class: "your-answer" }, h("strong", {}, `${t("name.yourAnswer")}${t("punct.colon")}${answerName(a)}`), a.note ? ` · ${lt(a.note)}` : ""));
  } else if (round.multi) {
    el.append(h("p", { class: "your-answer" }, h("strong", {}, t("name.youNamed", { n: mine.size }))));
  }
  for (const tier of [3, 2, 1] as TierT[]) {
    const idx = round.answers.map((a, i) => (a.tier === tier ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) continue;
    idx.sort((a, b) => Number(mine.has(b)) - Number(mine.has(a)));
    const shown = idx.slice(0, Math.max(SHOWN_PER_TIER, idx.filter((i) => mine.has(i)).length));
    const line = h("p", { class: `tier-line tier-${tier}` }, h("span", { class: "tier-tag" }, round.multi ? t(`tier.${tier}`) : `${t(`tier.${tier}`)} · ${nameAnswerPoints(tier)}`), " ");
    shown.forEach((i, k) => line.append(k ? ", " : "", mine.has(i) ? h("strong", { class: "found" }, answerName(round.answers[i])) : answerName(round.answers[i])));
    if (idx.length > shown.length) line.append(` ${t("name.more", { n: idx.length - shown.length })}`);
    el.append(line);
  }
  return el;
}

export function playName(round: NameRoundT, mount: HTMLElement): Promise<RoundOutcome> {
  const input = h("input", {
    type: "text",
    class: "name-input",
    placeholder: t("name.placeholder"),
    autocomplete: "off",
    autocorrect: "off",
    autocapitalize: "off",
    spellcheck: "false",
    enterkeyhint: round.multi ? "next" : "go",
    "aria-label": t("name.placeholder"),
  });
  const go = h("button", { class: "btn primary", type: "submit" }, t("name.submit"));
  const form = h("form", { class: "name-form" }, input, go);
  const fill = h("div", { class: "timer-fill" });
  const feedback = h("p", { class: "status" }, round.multi ? t("name.multiHint") : t("name.hint"));
  const chips = h("div", { class: "found-chips" });
  const tally = h("p", { class: "status tally" });
  const doneBtn = h("button", { class: "btn secondary", type: "button" }, t("name.done"));
  // Shown for the whole round (the feedback line below gets replaced as the player types).
  const rarity = round.multi
    ? t("name.multiRarity")
    : t("name.rarity", { t1: nameAnswerPoints(1), t2: nameAnswerPoints(2), t3: nameAnswerPoints(3) });
  const clock = h("span", { class: "timer-left" }, t("name.seconds", { n: round.time_limit_s }));
  mount.append(h("div", { class: "timer-row", role: "timer" }, h("div", { class: "timer" }, fill), clock), h("p", { class: "status rarity" }, rarity), form, feedback);
  if (round.multi) mount.append(tally, chips, h("div", { class: "actions" }, doneBtn));
  // At once, still within the tap that started the clock: phones only open the keyboard then.
  input.focus();

  return new Promise((resolve) => {
    const total = round.time_limit_s * 1000;
    const start = performance.now();
    const found: number[] = [];
    let points = 0;
    let done = false;
    let raf = 0;

    const updateTally = () => (tally.textContent = t("name.tally", { n: found.length, points }));
    if (round.multi) updateTally();

    const end = (message: string, good: boolean) => {
      done = true;
      cancelAnimationFrame(raf);
      input.disabled = true;
      go.disabled = true;
      doneBtn.remove();
      feedback.textContent = message;
      feedback.classList.add(good ? "good-text" : "bad-text");
      const result = round.multi ? scoreNameMulti(round, found) : scoreName(round, found.length ? found[0] : null);
      resolve({ result, details: answerList(round, found), mood: moodFor(result) });
    };

    const tick = () => {
      if (done || !fill.isConnected) return; // finished, or the player left the round
      const left = total - (performance.now() - start);
      fill.style.width = `${Math.max(0, left / total) * 100}%`;
      fill.classList.toggle("hurry", left < 5000);
      clock.textContent = t("name.seconds", { n: Math.max(0, Math.ceil(left / 1000)) });
      if (left <= 0) end(t("name.timeUp"), found.length > 0);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const reject = (message: string) => {
      feedback.textContent = message;
      replay(input, "shake");
      input.select();
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (done || !input.value.trim()) return;
      const m = matchAnswer(round, input.value);
      if (m.kind === "wrong") return reject(lt(round.wrong[m.index].note));
      const suggestion = m.kind === "none" && round.suggest_typos && !looksLikeList(round, input.value) ? suggestAnswer(round, input.value) : null;
      if (suggestion) {
        // Written into the box, not accepted: submitting again confirms that this is what the player meant.
        input.value = suggestion;
        feedback.textContent = t("name.didYouMean", { answer: suggestion });
        return input.focus();
      }
      if (m.kind === "none") return reject(t(looksLikeList(round, input.value) ? "name.oneAtATime" : "name.notFound"));
      const a = round.answers[m.index];
      const gain = round.multi ? multiAnswerPoints(round, a.tier) : nameAnswerPoints(a.tier);
      const msg = t("name.accepted", { answer: answerName(a), tier: t(`tier.${a.tier}`), points: gain });
      if (!round.multi) {
        found.push(m.index);
        end(msg, true);
        return;
      }
      if (found.includes(m.index)) return reject(t("name.already"));
      found.push(m.index);
      const maxed = points >= MULTI_ROUND_POINTS;
      points = multiPointsSoFar(round, found);
      // The answer's note teaches something (or explains how it was credited), so show it with the points.
      const said = maxed ? t("name.maxed", { answer: answerName(a), tier: t(`tier.${a.tier}`), points }) : msg;
      feedback.textContent = a.note ? `${said} · ${lt(a.note)}` : said;
      const chip = h("span", { class: `chip tier-${a.tier}` }, answerName(a));
      chips.prepend(chip);
      replay(chip, "pop");
      updateTally();
      input.value = "";
      input.focus();
      if (found.length === round.answers.length) end(t("pick.perfect"), true);
    });
    doneBtn.addEventListener("click", () => !done && end(t("name.tally", { n: found.length, points }), found.length > 0));
  });
}
