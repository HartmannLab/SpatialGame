// Content review page (#review): every round with its answers, decoys, notes, sources and review status,
// so group members can validate content in the browser without touching git or YAML.
import { allRounds, ladder } from "../content";
import { formatEstimate } from "../game/number";
import type { LangT, LocalText, RevealT, RoundT, TargetT } from "../content/schema";
import { estimateTolerance as tol, multiPar, nameAnswerPoints, pickCandidatePoints } from "../game/scoring";
import en from "../i18n/en.json";
import fr from "../i18n/fr.json";
import de from "../i18n/de.json";
import { LANGUAGES, LANGUAGE_NAMES, language, setLanguage, t } from "../i18n";
import translationStatus from "../../content/translations.yaml";
import type { TranslationsT } from "../content/schema";
import { cloneCanvas, renderImage } from "../images";
import { makeCanvas, pathPolygon } from "../images/geometry";
import { revealText } from "./dialogue";
import { clear, h } from "./dom";

/**
 * Text in the review language, with the English original underneath for translation reviewers.
 * Missing translations are flagged, so a reviewer can spot gaps at a glance.
 */
function bi(text: LocalText | undefined): (HTMLElement | string)[] {
  if (!text) return [];
  const l = language();
  if (l === "en") return [text.en];
  if (!text[l]) return [h("span", { class: "missing" }, `[${l}: missing] `), text.en];
  return [text[l]!, h("span", { class: "orig" }, text.en)];
}

function biReveal(reveal: RevealT): (HTMLElement | string)[] {
  if (language() === "en" || !Array.isArray(reveal)) return Array.isArray(reveal) ? [revealText(reveal)] : bi(reveal);
  return reveal.flatMap((l) => [h("span", { class: "speaker-tag" }, `${t(l.speaker === "lumma" ? "char.lumma" : "char.noly")}: `), ...bi(l.text), " "]);
}

function statusBadge(status: string | undefined, label: string): HTMLElement {
  return h("span", { class: status === "reviewed" ? "badge ok" : "badge" }, `${label}: ${status ?? "not translated"}`);
}

function withTargets(src: HTMLCanvasElement, targets: TargetT[]): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(src.width, src.height);
  ctx.drawImage(src, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffd75e";
  ctx.setLineDash([8, 5]);
  for (const tg of targets) {
    if (tg.shape === "circle") {
      ctx.beginPath();
      ctx.arc(tg.cx * src.width, tg.cy * src.height, tg.r * src.width, 0, Math.PI * 2);
    } else pathPolygon(ctx, tg.points, src.width);
    ctx.stroke();
  }
  return canvas;
}

/** Long lists are folded by default so the question itself stays easy to read. */
const FOLD_OVER = 12;
function collapsible(title: string, items: HTMLElement[]): HTMLElement {
  const list = h("ul", { class: "review-list" }, ...items);
  if (items.length <= FOLD_OVER) return h("div", {}, h("p", { class: "list-title" }, title), list);
  return h("details", { class: "review-fold" }, h("summary", {}, `${title}: tap to expand`), list);
}

function body(r: RoundT): HTMLElement {
  if (r.type === "pick") {
    const asked = h("div", { class: "review-spot" });
    if (r.image) void renderImage(r.image, 600).then((g) => asked.append(cloneCanvas(g.canvas)));
    return h("div", {}, r.image ? asked : null, h(
      "ul",
      { class: "review-list" },
      ...r.candidates.map((c) => {
        const li = h(
          "li",
          { class: c.valid ? "ok" : "no" },
          h("strong", {}, `${c.valid ? "✓" : "✗"} `, ...(c.label ? bi(c.label) : [c.id])),
          c.valid ? ` · tier ${c.tier} (+${pickCandidatePoints(r, c.tier!)} of 100)` : " · decoy",
          c.note ? h("div", { class: "muted" }, ...bi(c.note)) : null,
        );
        if (c.image) {
          const holder = h("div", { class: "review-thumb" });
          li.prepend(holder);
          void renderImage(c.image, 300).then((g) => holder.append(cloneCanvas(g.canvas)));
        }
        return li;
      }),
    ));
  }
  if (r.type === "name") {
    const l = language();
    const local = (names: Partial<Record<string, string[]>> | undefined) =>
      l === "en" ? null : names?.[l]?.length ? h("span", { class: "local-names" }, ` · ${l}: ${names[l]!.join(", ")}`) : h("span", { class: "missing" }, ` · ${l}: same as English`);
    const answers = r.answers.map((a) =>
      h(
        "li",
        { class: "ok" },
        h("strong", {}, a.canonical),
        ` · tier ${a.tier}`,
        local(a.names),
        a.aliases.length ? h("span", { class: "muted" }, ` · also: ${a.aliases.join(", ")}`) : null,
        a.note ? h("div", { class: "muted" }, ...bi(a.note)) : null,
      ),
    );
    const wrong = r.wrong.map((w) => h("li", { class: "no" }, h("strong", {}, `✗ ${w.text}`), local(w.names), h("div", { class: "muted" }, ...bi(w.note))));
    const tiers = ([1, 2, 3] as const).map((t) => `tier ${t}: ${r.answers.filter((a) => a.tier === t).length}`).join(", ");
    return h(
      "div",
      {},
      h("p", { class: "muted" }, `${r.multi ? "Name as many as you can (worth 120)" : `One answer (tier 1/2/3 = ${nameAnswerPoints(1)}/${nameAnswerPoints(2)}/${nameAnswerPoints(3)} of 100)`} · timer ${r.time_limit_s} s${r.multi ? ` · full score at about ${Math.round(multiPar(r))} answers (one every ${r.seconds_per_answer ?? 5} s); tier 2/3 answers count 1.5×/2×` : ""}`),
      collapsible(`${r.answers.length} accepted answers (${tiers})`, answers),
      wrong.length ? collapsible(`${wrong.length} known wrong answers`, wrong) : null,
    );
  }
  if (r.type === "estimate") {
    const unit = r.unit?.en ?? "";
    const v = (n: number) => `${formatEstimate(n)}${unit && /^\p{L}/u.test(unit) ? " " : ""}${unit}`;
    return h(
      "div",
      {},
      h(
        "p",
        {},
        h("strong", {}, `Answer: ${v(r.answer)}`),
        r.full_range ? ` · full points from ${v(r.full_range[0])} to ${v(r.full_range[1])}` : " · full points only for the exact answer",
        ` · half points at ${10 ** (tol(r) / 2) < 10 ? (10 ** (tol(r) / 2)).toFixed(1) : Math.round(10 ** (tol(r) / 2))}× off, none at ${Math.round(10 ** tol(r))}× off${r.dimensions > 1 ? ` (judged per length: a count per ${r.dimensions === 2 ? "area" : "volume"})` : ""}`,
      ),
      h("div", { class: "muted" }, ...bi(r.explain)),
    );
  }
  const holder = h("div", { class: "review-spot" });
  void renderImage(r.image, 600, r.targets ?? []).then((g) => holder.append(withTargets(g.canvas, r.targets?.length ? r.targets : g.targets)));
  return h("div", {}, h("p", { class: "muted" }, `${r.taps} tap(s); targets outlined in yellow`), holder);
}

export function showReview(): void {
  const root = document.getElementById("app")!;
  clear(root);
  const l = language();
  const langLinks = LANGUAGES.map((x, i) => [
    i ? " · " : "",
    x === l ? h("strong", {}, LANGUAGE_NAMES[x]) : h("a", { href: "#review", onclick: (e: Event) => (e.preventDefault(), setLanguage(x as LangT), showReview()) }, LANGUAGE_NAMES[x]),
  ]).flat();
  const shared = (translationStatus as TranslationsT)[l as Exclude<LangT, "en">];
  root.append(
    h("header", { class: "title" }, h("h1", {}, "Content review"), h("a", { href: "#" }, "← back to the game")),
    h("p", { class: "muted" }, `${allRounds.length} rounds. Check facts, decoys, tiers and wording; send corrections to the maintainer with the round id.`),
    h("p", { class: "review-langs" }, "Review language: ", ...langLinks),
    l === "en"
      ? ""
      : h(
          "p",
          { class: "muted" },
          `Translation review: each text is shown in ${LANGUAGE_NAMES[l]}, with the English original underneath. Interface, intro, ladder and credits: `,
          statusBadge(shared?.status, l),
          " (see the end of the page).",
        ),
  );
  for (const r of allRounds) {
    root.append(
      h(
        "section",
        { class: "card review", id: r.id },
        h(
          "p",
          { class: "muted" },
          `${r.id} · ${r.mode} · ${r.type} · `,
          h("span", { class: r.status === "draft" ? "badge" : "badge ok" }, r.status),
          l === "en" ? "" : statusBadge(r.translations?.[l]?.status, l),
        ),
        r.context ? h("p", { class: "prompt-context" }, ...bi(r.context)) : null,
        h("h2", {}, ...bi(r.prompt)),
        r.prompt_note ? h("p", { class: "prompt-note" }, ...bi(r.prompt_note)) : null,
        r.hint ? h("p", { class: "prompt-note" }, h("strong", {}, "Hint (optional): "), ...bi(r.hint)) : null,
        body(r),
        h("p", {}, h("strong", {}, "Reveal: "), ...biReveal(r.reveal)),
        h(
          "details",
          { class: "sources" },
          h("summary", {}, `Sources (${r.sources.length})`),
          h("ul", {}, ...r.sources.map((s) => h("li", {}, s.url ? h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.label) : s.label))),
        ),
        h(
          "p",
          { class: "muted" },
          `Drafted by ${r.review.drafted_by}; reviewed by ${r.review.reviewed_by.join(", ") || "nobody yet"}`,
          r.review.notes ? h("div", { class: "review-notes" }, `Notes: ${r.review.notes}`) : null,
        ),
      ),
    );
  }
  root.append(
    h(
      "section",
      { class: "card review" },
      h("h2", {}, "Scale ladder"),
      h("ul", { class: "review-list" }, ...ladder.levels.map((lv) => h("li", {}, h("strong", {}, ...bi(lv.name), ` · ${lv.size_label}`), h("div", { class: "muted" }, ...bi(lv.fact)), lv.education ? h("div", { class: "muted" }, "In Education: ", h("strong", {}, ...bi(lv.education.name), ` · ${lv.education.size_label}`), " · ", ...bi(lv.education.fact)) : null))),
    ),
  );
  if (l !== "en") {
    // Interface strings, including the intro dialogue: key, English, translation.
    const keys = Object.keys(en) as (keyof typeof en)[];
    const table: Partial<Record<string, string>> = l === "fr" ? fr : de;
    root.append(
      h(
        "section",
        { class: "card review" },
        h("h2", {}, `Interface text (${LANGUAGE_NAMES[l]})`),
        h(
          "ul",
          { class: "review-list" },
          ...keys.map((k) => h("li", {}, h("span", { class: "muted" }, `${k}: `), ...bi({ en: en[k], ...(table[k] ? { [l]: table[k] } : {}) }))),
        ),
      ),
    );
  }
}
