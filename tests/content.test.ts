import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { listYaml, readContentFile } from "../src/content/node-load";
import type { RoundT, ScaleLadderT } from "../src/content/schema";
import { normalizeAnswer } from "../src/game/match";
import { dailyPick, dateKey } from "../src/game/daily";
import { traitsOf } from "../src/game/variety";
import { singleColumn } from "../src/rounds/layout";

const root = join(__dirname, "..", "content");
const roundFiles = listYaml(join(root, "rounds"));

describe("content files", () => {
  it("has rounds in both modes", () => {
    expect(roundFiles.some((f) => f.includes("/education/"))).toBe(true);
    expect(roundFiles.some((f) => f.includes("/expert/"))).toBe(true);
  });

  for (const file of roundFiles) {
    it(`validates ${file.slice(root.length + 1)}`, () => {
      const round = readContentFile(file) as RoundT;
      if (round.type === "name") {
        // Every accepted spelling must map to exactly one answer, and never collide with a known wrong answer.
        const seen = new Map<string, string>();
        const all = [
          ...round.answers.map((a) => ({ who: a.canonical, forms: [a.canonical, ...a.aliases] })),
          ...round.wrong.map((w) => ({ who: `wrong:${w.text}`, forms: [w.text, ...w.aliases] })),
        ];
        for (const { who, forms } of all) {
          for (const f of forms) {
            const n = normalizeAnswer(f);
            const prev = seen.get(n);
            expect(prev === undefined || prev === who, `'${f}' is ambiguous between ${prev} and ${who}`).toBe(true);
            seen.set(n, who);
          }
        }
      }
    });
  }

  it("gives every 2-column pick grid an even number of candidates", () => {
    // Same column choice as src/rounds/pick.ts: image rounds and short-label text rounds use 2 columns.
    const odd: string[] = [];
    for (const file of roundFiles) {
      let round: RoundT;
      try {
        round = readContentFile(file) as RoundT;
      } catch {
        continue; // an invalid file already fails its own "validates" test
      }
      if (round.type !== "pick") continue;
      // Same rule as the game (src/rounds/layout.ts): the longest label in any language decides the layout.
      if (!singleColumn(round.candidates) && round.candidates.length % 2 === 1) {
        odd.push(`${file.slice(root.length + 1)} (${round.candidates.length})`);
      }
    }
    expect(odd, `odd number of candidates in a 2-column grid: ${odd.join(", ")}`).toEqual([]);
  });

  it("never lets a note depend on the order of the options, which is random", () => {
    const order = {
      en: /^(another|also|again)\b|\b(again|too):/i,
      fr: /^(encore|un autre|une autre)\b|\baussi[ \u00a0\u202f]?:/i,
      de: /^(wieder|auch|noch ein|ein weitere[rs]?|eine weitere)\b/i,
    };
    const bad: string[] = [];
    for (const file of roundFiles) {
      const round = readContentFile(file) as RoundT;
      if (round.type !== "pick") continue;
      for (const c of round.candidates)
        for (const [lang, pattern] of Object.entries(order)) if (pattern.test(c.note?.[lang] ?? "")) bad.push(`${round.id}/${c.id} (${lang})`);
    }
    expect(bad).toEqual([]);
  });

  it("keeps questions short enough for a phone", () => {
    const long = roundFiles
      .map((f) => readContentFile(f) as RoundT)
      .flatMap((r) => [
        ...(r.prompt.en.length > 130 ? [`${r.id}: prompt ${r.prompt.en.length}`] : []),
        ...((r.context?.en.length ?? 0) > 190 ? [`${r.id}: context ${r.context!.en.length}`] : []),
      ]);
    expect(long, "move background to `context`, help to `hint`, and terms to the reveal").toEqual([]);
  });

  it("builds varied Dailies from the real pool", () => {
    const all = roundFiles.map((f) => readContentFile(f) as RoundT);
    for (const mode of ["education", "expert"] as const) {
      const pool = all.filter((r) => r.mode === mode);
      for (let d = 0; d < 200; d++) {
        const key = dateKey(new Date(2026, 11, 22 + d));
        const kinds = dailyPick(pool, key, mode, traitsOf).map((r) => traitsOf(r).interaction);
        const image = (k: string) => k === "spot" || k === "pick-image";
        const why = `${mode} ${key}: ${kinds.join(", ")}`;
        expect(kinds, why).toHaveLength(7);
        expect(kinds.slice(0, 2).some(image), why).toBe(true);
        expect(kinds.filter(image).length, why).toBeGreaterThanOrEqual(2);
        expect(kinds, why).toContain("spot");
        expect(kinds[0], why).not.toBe("name");
        for (let i = 2; i < 7; i++) expect(new Set(kinds.slice(i - 2, i + 1)).size, why).toBeGreaterThan(1);
      }
    }
  });

  it("validates the scale ladder", () => {
    const ladder = readContentFile(join(root, "scale-ladder.yaml")) as ScaleLadderT;
    expect(ladder.levels.length).toBeGreaterThanOrEqual(8);
    // The stamp album on the home page has rows of five.
    expect(ladder.levels.length % 5).toBe(0);
  });
});
