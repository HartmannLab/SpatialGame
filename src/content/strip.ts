// Release builds ship reviewed translations only: this removes the given languages from a content document,
// so players of those languages see the English text instead. Pure, so tests and vite.config.ts can share it.

/** A localized text ({ en, fr, de }) or a map of local answer names ({ fr: [...], de: [...] }). */
const isLanguageMap = (key: string | null, v: Record<string, unknown>) => key === "names" || typeof v.en === "string";

export function stripLanguages<T>(data: T, langs: readonly string[]): T {
  if (!langs.length) return data;
  const walk = (v: unknown, key: string | null): unknown => {
    if (Array.isArray(v)) return v.map((x) => walk(x, null));
    if (!v || typeof v !== "object") return v;
    const obj = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    const drop = isLanguageMap(key, obj);
    for (const [k, x] of Object.entries(obj)) {
      if (drop && langs.includes(k)) continue;
      out[k] = walk(x, k);
    }
    return out;
  };
  return walk(data, null) as T;
}

/** Languages of a round whose translation is not reviewed yet (and must not ship in a release build). */
export function unreviewedLanguages(translations: Partial<Record<string, { status: string }>> | undefined, all: readonly string[]): string[] {
  return all.filter((l) => translations?.[l]?.status !== "reviewed");
}
