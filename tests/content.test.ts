import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { listYaml, readContentFile } from "../src/content/node-load";
import type { RoundT, ScaleLadderT } from "../src/content/schema";
import { normalizeAnswer } from "../src/game/match";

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

  it("validates the scale ladder", () => {
    const ladder = readContentFile(join(root, "scale-ladder.yaml")) as ScaleLadderT;
    expect(ladder.levels.length).toBeGreaterThanOrEqual(8);
  });
});
