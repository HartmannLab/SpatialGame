import { describe, expect, it } from "vitest";
import { PALETTE, TEXT_SPRITES } from "../src/art/sprites";
import { dailyPick, dateKey } from "../src/game/daily";
import { matchAnswer, normalizeAnswer } from "../src/game/match";
import { ladderIndex, resultTile, scoreName, scoreNameMulti, scorePick, scoreSpot, sessionFraction } from "../src/game/scoring";
import { hitTarget, pointInPolygon } from "../src/images/geometry";

const nameRound = {
  answers: [
    { canonical: "CD68", aliases: ["macrosialin"], tier: 1 as const },
    { canonical: "MRC1", aliases: ["CD206", "mannose receptor"], tier: 2 as const },
    { canonical: "CD4", aliases: [], tier: 3 as const },
  ],
  wrong: [{ text: "CD3E", aliases: ["CD3"], note: { en: "T cells" } }],
};

describe("answer matching", () => {
  it("normalises case, punctuation and Greek letters", () => {
    expect(normalizeAnswer(" CD-68 ")).toBe("cd68");
    expect(normalizeAnswer("mt-Co1")).toBe(normalizeAnswer("MT-CO1"));
    expect(normalizeAnswer("TNF-α")).toBe("tnfalpha");
  });
  it("accepts canonical names and aliases", () => {
    expect(matchAnswer(nameRound, "cd 206")).toEqual({ kind: "answer", index: 1, fuzzy: false });
    expect(matchAnswer(nameRound, "Macrosialin")).toEqual({ kind: "answer", index: 0, fuzzy: false });
  });
  it("forgives one typo only in long answers", () => {
    expect(matchAnswer(nameRound, "manose receptor")).toEqual({ kind: "answer", index: 1, fuzzy: true });
    expect(matchAnswer(nameRound, "CD8").kind).toBe("none"); // never fuzzy-matched to CD4 or CD68
  });
  it("explains known wrong answers", () => {
    expect(matchAnswer(nameRound, "cd3")).toEqual({ kind: "wrong", index: 0 });
  });
});

describe("scoring", () => {
  const pick = {
    id: "p",
    candidates: [
      { id: "a", valid: true, tier: 1 as const },
      { id: "b", valid: true, tier: 3 as const },
      { id: "x", valid: false },
    ],
  };
  it("pick: full marks for all valid answers", () => {
    expect(scorePick(pick, ["a", "b"], false).fraction).toBe(1);
  });
  it("pick: a bust halves the round's points", () => {
    const r = scorePick(pick, ["a", "b", "x"], true);
    expect(r.points).toBe(30);
    expect(r.busted).toBe(true);
  });
  it("name: rare answers are worth more", () => {
    expect(scoreName({ id: "n", answers: nameRound.answers }, 0).fraction).toBeCloseTo(0.2);
    expect(scoreName({ id: "n", answers: nameRound.answers }, 2).fraction).toBe(1);
    expect(scoreName({ id: "n", answers: nameRound.answers }, null).points).toBe(0);
  });
  it("name (multi): distinct answers add up towards par", () => {
    const round = { id: "m", answers: nameRound.answers, par_points: 100 };
    expect(scoreNameMulti(round, [0, 1, 1]).points).toBe(35); // duplicates count once
    expect(scoreNameMulti(round, [0, 1, 2]).fraction).toBe(0.85);
    expect(scoreNameMulti({ ...round, par_points: 50 }, [0, 1, 2]).fraction).toBe(1); // capped
  });
  it("spot: score is capped by taps and targets", () => {
    expect(scoreSpot("s", 2, 3, 4).fraction).toBeCloseTo(2 / 3);
    expect(scoreSpot("s", 1, 1, 1).fraction).toBe(1);
  });
  it("gives themed emojis per round", () => {
    const r = (fraction: number, busted = false) => ({ roundId: "x", type: "pick" as const, points: 0, maxPoints: 1, fraction, busted });
    expect([r(1), r(0.5), r(0.1), r(0), r(0.3, true)].map(resultTile).join("")).toBe("🧬🔬🫁🌍💥");
  });
  it("maps session score onto the ladder", () => {
    expect(ladderIndex(0, 15)).toBe(0);
    expect(ladderIndex(1, 15)).toBe(14);
    expect(ladderIndex(0.43, 15)).toBe(6);
    expect(sessionFraction([])).toBe(0);
  });
});

describe("daily selection", () => {
  const pool = ["a", "b", "c", "d", "e", "f", "g"].map((id) => ({ id }));
  it("is deterministic and independent of pool order", () => {
    const one = dailyPick(pool, "2026-12-04", "expert").map((r) => r.id);
    const two = dailyPick(pool.slice().reverse(), "2026-12-04", "expert").map((r) => r.id);
    expect(one).toEqual(two);
    expect(one).toHaveLength(5);
  });
  it("changes with the date or the mode", () => {
    const base = dailyPick(pool, "2026-12-04", "expert").map((r) => r.id).join();
    const days = ["2026-12-05", "2026-12-06", "2026-12-07"].map((d) => dailyPick(pool, d, "expert").map((r) => r.id).join());
    expect(days.some((d) => d !== base)).toBe(true);
  });
  it("formats local dates", () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("geometry", () => {
  it("hit tests circles and polygons", () => {
    expect(hitTarget(0.5, 0.5, { shape: "circle", cx: 0.5, cy: 0.5, r: 0.1 })).toBe(true);
    expect(hitTarget(0.7, 0.5, { shape: "circle", cx: 0.5, cy: 0.5, r: 0.1 })).toBe(false);
    expect(pointInPolygon(0.5, 0.5, [[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(true);
    expect(pointInPolygon(1.5, 0.5, [[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(false);
  });
});

describe("sprites", () => {
  for (const [id, rows] of Object.entries(TEXT_SPRITES)) {
    it(`${id} has equal-width rows and known colours`, () => {
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      for (const ch of rows.join("")) expect(ch === "." || ch in PALETTE, `unknown colour '${ch}'`).toBe(true);
    });
  }
});
