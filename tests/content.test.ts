import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { listYaml, readContentFile } from "../src/content/node-load";
import type { RoundT, ScaleLadderT } from "../src/content/schema";
import { normalizeAnswer } from "../src/game/match";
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

  it("validates the scale ladder", () => {
    const ladder = readContentFile(join(root, "scale-ladder.yaml")) as ScaleLadderT;
    expect(ladder.levels.length).toBeGreaterThanOrEqual(8);
  });
});
