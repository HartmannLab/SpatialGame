// All UI strings live in per-language JSON files; content text uses { en: ..., de: ... } maps.
import en from "./en.json";
import type { LocalText } from "../content/schema";

type Key = keyof typeof en;
const tables: Record<string, Record<string, string>> = { en };
let lang = "en";

export function setLanguage(l: string): void {
  if (tables[l]) lang = l;
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const s = tables[lang]?.[key] ?? en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, v) => String(vars[v] ?? `{${v}}`));
}

/** Pick the current language from a content text, falling back to English. */
export function lt(text: LocalText | undefined): string {
  if (!text) return "";
  return text[lang] ?? text.en;
}
