// Credits screen (from the title menu). Reviewers named in round files and third-party image credits
// are collected automatically, so the list stays in sync with the content.
import { allRounds } from "../content";
import creditsData from "../../content/credits.yaml";
import translationStatus from "../../content/translations.yaml";
import type { CreditsT, ImageRefT, RoundT, TranslationsT } from "../content/schema";
import { t } from "../i18n";
import { clear, h } from "./dom";

const credits = creditsData as CreditsT;

function imagesOf(r: RoundT): ImageRefT[] {
  if (r.type === "spot") return [r.image];
  if (r.type === "pick") return [r.image, ...r.candidates.map((c) => c.image)].filter((i) => i !== undefined);
  return [];
}

/** Each distinct credit line with the source pages of every image it covers. */
export function imageCredits(rounds: RoundT[] = allRounds): Map<string, string[]> {
  const byCredit = new Map<string, string[]>();
  for (const r of rounds)
    for (const img of imagesOf(r)) {
      if (!("src" in img)) continue;
      const key = `${img.credit} (${img.license}${img.modified ? `, ${t("credits.adapted")}` : ""})`;
      const urls = byCredit.get(key) ?? [];
      if (!urls.includes(img.source_url)) urls.push(img.source_url);
      byCredit.set(key, urls);
    }
  return new Map([...byCredit].sort(([a], [b]) => a.localeCompare(b)));
}

function imageSection(): HTMLElement | null {
  const credits = imageCredits();
  if (!credits.size) return null;
  return h(
    "section",
    { class: "credit-block" },
    h("h3", {}, t("credits.images")),
    ...[...credits].map(([credit, urls]) =>
      h("p", {}, credit, h("br", {}), h("span", { class: "muted" }, ...urls.flatMap((u, i) => [i ? " · " : "", h("a", { href: u, target: "_blank", rel: "noopener" }, t("credits.source", { n: i + 1 }))]))),
    ),
  );
}

export function reviewers(rounds: RoundT[] = allRounds): string[] {
  return [...new Set([...credits.reviewers, ...rounds.flatMap((r) => r.review.reviewed_by)])].sort((a, b) => a.localeCompare(b));
}

/** Translation reviewers, from content/translations.yaml and every round's translation status, plus credits.yaml. */
export function translators(rounds: RoundT[] = allRounds): string[] {
  const shared = Object.values(translationStatus as TranslationsT).flatMap((s) => s?.reviewed_by ?? []);
  const perRound = rounds.flatMap((r) => Object.values(r.translations ?? {}).flatMap((s) => s?.reviewed_by ?? []));
  return [...new Set([...credits.translation, ...shared, ...perRound])].sort((a, b) => a.localeCompare(b));
}

function section(title: string, items: string[], empty?: string): HTMLElement | null {
  if (!items.length && !empty) return null;
  return h("section", { class: "credit-block" }, h("h3", {}, title), ...(items.length ? items.map((i) => h("p", {}, i)) : [h("p", { class: "muted" }, empty!)]));
}

export function showCredits(back: () => void): void {
  const root = document.getElementById("app")!;
  clear(root);
  window.scrollTo(0, 0);
  root.append(
    h("header", { class: "title" }, h("h1", {}, t("credits.title"))),
    h(
      "div",
      { class: "card credits" },
      section(t("credits.design"), credits.design),
      section(t("credits.reviewers"), reviewers(), t("credits.none")),
      section(t("credits.translation"), translators()),
      section(t("credits.testers"), credits.citizen_testers, t("credits.testersInvite")),
      imageSection(),
      section(t("credits.fonts"), [t("credits.fontList")]),
      section(t("credits.inspired"), credits.inspired_by),
      section(t("credits.implemented"), [credits.implemented_with]),
      h("p", { class: "muted" }, t("credits.characters")),
      h("p", { class: "muted" }, t("credits.licence")),
      h("p", { class: "muted" }, t("credits.privacy")),
      credits.copyright ? h("p", { class: "muted" }, credits.copyright) : null,
    ),
    h("button", { class: "btn big secondary", type: "button", onclick: back }, t("summary.home")),
  );
}
