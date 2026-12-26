// Translations (EN/FR/DE): interface strings, content completeness, local answer names and release stripping.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../src/i18n/en.json";
import fr from "../src/i18n/fr.json";
import de from "../src/i18n/de.json";
import { noBreaks, typeset } from "../src/i18n";
import { listYaml, readContentFile } from "../src/content/node-load";
import { TRANSLATED, type RoundT, type ScaleLadderT, type TranslationsT } from "../src/content/schema";
import { stripLanguages, unreviewedLanguages } from "../src/content/strip";
import { matchAnswer, normalizeAnswer } from "../src/game/match";

const root = join(__dirname, "..", "content");
const rounds = listYaml(join(root, "rounds")).map((f) => readContentFile(f) as RoundT);
const shared = readContentFile(join(root, "translations.yaml")) as TranslationsT;
const ladder = readContentFile(join(root, "scale-ladder.yaml")) as ScaleLadderT;

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Every localized text ({ en: ... }) inside a document, with its path. */
function texts(v: unknown, path = ""): { path: string; text: Record<string, string> }[] {
  if (Array.isArray(v)) return v.flatMap((x, i) => texts(x, `${path}[${i}]`));
  if (!v || typeof v !== "object") return [];
  const obj = v as Record<string, unknown>;
  if (typeof obj.en === "string") return [{ path, text: obj as Record<string, string> }];
  return Object.entries(obj).flatMap(([k, x]) => texts(x, path ? `${path}.${k}` : k));
}

describe("line breaks", () => {
  it("keeps cell types and units on one line, and changes nothing else", () => {
    expect(noBreaks("28% T cells in 500 µm")).toBe("28% T\u00a0cells in 500\u00a0µm");
    expect(noBreaks("28 % T-Zellen, T-Zell-Anteil")).toBe("28\u00a0% T-\u2060Zellen, T-\u2060Zell-Anteil");
    expect(noBreaks("les lymphocytes T et la zone B")).toBe("les lymphocytes\u00a0T et la zone\u00a0B");
    expect(noBreaks("snRNA-seq (p. ex. Visium), z. B. Xenium")).toBe("snRNA-\u2060seq (p.\u00a0ex.\u00a0Visium), z.\u00a0B.\u00a0Xenium");
    expect(noBreaks("200 cells, 5 minutes, les cellules tumorales")).toBe("200 cells, 5 minutes, les cellules tumorales");
  });
});

describe("quote marks", () => {
  it("shows curly apostrophes in every language, however they were typed", () => {
    expect(typeset("don't, CXCR5's, the cells' own", "en")).toBe("don’t, CXCR5’s, the cells’ own");
    expect(typeset("l'os et l’ARN d'une cellule", "fr")).toBe("l’os et l’ARN d’une cellule");
  });
  it("gives English quotes one style and leaves primes and other languages' quotes alone", () => {
    expect(typeset(`These 'hot' tumours ("in place"): 'don't eat me'`, "en")).toBe("These “hot” tumours (“in place”): “don’t eat me”");
    expect(typeset("the 5' and 3' ends", "en")).toBe("the 5' and 3' ends");
    expect(typeset("„in situ“", "de")).toBe("„in situ“");
  });
});

describe("interface strings", () => {
  for (const [lang, table] of [["fr", fr], ["de", de]] as const) {
    it(`${lang}.json has every key of en.json, with the same placeholders`, () => {
      const t = table as Record<string, string>;
      expect(Object.keys(t).sort()).toEqual(Object.keys(en).sort());
      for (const [k, s] of Object.entries(en)) expect(placeholders(t[k] ?? ""), `${lang}: ${k}`).toEqual(placeholders(s));
    });
  }
  it("keeps the game and host names", () => {
    for (const t of [fr, de] as Record<string, string>[]) {
      expect(t["char.lumma"]).toBe("Lumma");
      expect(t["char.noly"]).toBe("Noly");
    }
  });
});

describe("content translations", () => {
  for (const lang of TRANSLATED) {
    it(`scale ladder is fully translated to ${lang} once the shared translation exists`, () => {
      if (!shared[lang]) return;
      for (const { path, text } of texts(ladder)) expect(text[lang], `scale-ladder ${path}`).toBeTruthy();
    });
  }
  for (const r of rounds) {
    it(`${r.id}: every text has each language listed in translations, and no other`, () => {
      const listed = Object.keys(r.translations ?? {});
      for (const { path, text } of texts(r)) {
        for (const lang of TRANSLATED) {
          if (listed.includes(lang)) expect(text[lang], `${r.id} ${path}: missing ${lang}`).toBeTruthy();
          else expect(text[lang], `${r.id} ${path}: ${lang} text without a translations.${lang} entry`).toBeUndefined();
        }
      }
    });
    if (r.type === "name") {
      it(`${r.id}: local answer names never collide with another answer`, () => {
        const seen = new Map<string, string>();
        const forms = [
          ...r.answers.map((a) => ({ who: a.canonical, forms: [a.canonical, ...a.aliases, ...Object.values(a.names ?? {}).flat()] })),
          ...r.wrong.map((w) => ({ who: `wrong:${w.text}`, forms: [w.text, ...w.aliases, ...Object.values(w.names ?? {}).flat()] })),
        ];
        for (const { who, forms: fs } of forms)
          for (const f of fs as string[]) {
            const n = normalizeAnswer(f);
            const prev = seen.get(n);
            expect(prev === undefined || prev === who, `'${f}' is ambiguous between ${prev} and ${who}`).toBe(true);
            seen.set(n, who);
          }
      });
    }
  }
});

describe("local answer names", () => {
  const round = {
    answers: [{ canonical: "Liver", aliases: [], tier: 1 as const, names: { fr: ["Foie"], de: ["Leber"] } }],
    wrong: [{ text: "Blood", aliases: [], note: { en: "a tissue" }, names: { de: ["Blut"] } }],
  };
  it("accepts every language from every player", () => {
    expect(matchAnswer(round, "foie")).toMatchObject({ kind: "answer", index: 0 });
    expect(matchAnswer(round, "LEBER")).toMatchObject({ kind: "answer", index: 0 });
    expect(matchAnswer(round, "blut")).toEqual({ kind: "wrong", index: 0 });
  });
});

describe("release builds", () => {
  it("drop unreviewed translations, including local answer names", () => {
    const doc = { prompt: { en: "Hi", fr: "Salut", de: "Hallo" }, answers: [{ canonical: "Liver", names: { fr: ["Foie"], de: ["Leber"] } }], id: "x" };
    expect(stripLanguages(doc, ["de"])).toEqual({ prompt: { en: "Hi", fr: "Salut" }, answers: [{ canonical: "Liver", names: { fr: ["Foie"] } }], id: "x" });
    expect(unreviewedLanguages({ fr: { status: "reviewed" }, de: { status: "draft" } }, TRANSLATED)).toEqual(["de"]);
    expect(unreviewedLanguages(undefined, TRANSLATED)).toEqual(["fr", "de"]);
  });
});
