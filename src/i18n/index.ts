// All UI strings live in per-language JSON files; content text uses { en: ..., fr: ..., de: ... } maps.
import en from "./en.json";
import fr from "./fr.json";
import de from "./de.json";
import translationStatus from "../../content/translations.yaml";
import type { LangT, LocalText, TranslationsT } from "../content/schema";

type Key = keyof typeof en;
const tables: Record<LangT, Partial<Record<Key, string>>> = { en, fr, de };

/** Each language's own name, shown on its flag button. */
export const LANGUAGE_NAMES: Record<LangT, string> = { en: "English", fr: "Français", de: "Deutsch" };

const status = translationStatus as TranslationsT;
/** Playtest builds offer every language; release builds only those whose interface translation is reviewed. */
export const LANGUAGES: LangT[] = (["en", "fr", "de"] as const).filter(
  (l) => l === "en" || import.meta.env.MODE !== "release" || status[l]?.status === "reviewed",
);

const KEY = "labgame:lang";

function initialLanguage(): LangT {
  try {
    const saved = localStorage.getItem(KEY) as LangT | null;
    if (saved && LANGUAGES.includes(saved)) return saved;
  } catch {
    /* ignore */
  }
  for (const pref of navigator.languages ?? [navigator.language]) {
    const l = pref?.slice(0, 2).toLowerCase() as LangT;
    if (LANGUAGES.includes(l)) return l;
  }
  return "en";
}

let lang: LangT = initialLanguage();
if (typeof document !== "undefined") document.documentElement.lang = lang;

export function language(): LangT {
  return lang;
}

export function setLanguage(l: LangT): void {
  if (!LANGUAGES.includes(l)) return;
  lang = l;
  document.documentElement.lang = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const s = tables[lang][key] ?? en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, v) => String(vars[v] ?? `{${v}}`));
}

/** Pick the current language from a content text, falling back to English. */
export function lt(text: LocalText | undefined): string {
  if (!text) return "";
  return text[lang] ?? text.en;
}

/** How an accepted "Name it" answer is shown: its name in the player's language if it has one. */
export function answerName(a: { canonical: string; names?: Partial<Record<string, string[]>> }): string {
  return (lang !== "en" && a.names?.[lang]?.[0]) || a.canonical;
}

/** Numbers in labels such as "12,742 km" or "7.5 µm", written the local way (French "12 742 km", German "12.742 km"; both "7,5 µm"). */
export function localNumber(s: string): string {
  if (lang === "en") return s;
  const thousands = lang === "de" ? "." : "\u202f";
  // Mark thousands separators first, so a decimal point turned into a comma is never mistaken for one.
  return s
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1\u0000")
    .replace(/(\d)\.(\d)/g, "$1,$2")
    .replaceAll("\u0000", thousands);
}
