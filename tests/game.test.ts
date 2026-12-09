import { describe, expect, it } from "vitest";
import { PALETTE, TEXT_SPRITES } from "../src/art/sprites";
import { composeSession, dailyPick, dateKey, quickPick, recordDailyRun } from "../src/game/daily";
import { matchAnswer, normalizeAnswer } from "../src/game/match";
import { ladderIndex, multiPar, resultTile, scoreName, scoreNameMulti, scorePick, scoreSpot, sessionFraction } from "../src/game/scoring";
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
  it("ignores a leading article and spells ß as ss", () => {
    expect(normalizeAnswer("le foie")).toBe("foie");
    expect(normalizeAnswer("L'œil")).toBe(normalizeAnswer("œil"));
    expect(normalizeAnswer("Die Leber")).toBe("leber");
    expect(normalizeAnswer("the liver")).toBe("liver");
    expect(normalizeAnswer("Fußpilz")).toBe("fusspilz");
    expect(normalizeAnswer("Cœur")).toBe(normalizeAnswer("coeur"));
    expect(normalizeAnswer("Cajal–Retzius")).toBe(normalizeAnswer("Cajal-Retzius"));
    expect(normalizeAnswer("Lassa fever")).toBe("lassafever"); // no space after "la": not an article
    expect(normalizeAnswer("A")).toBe("a"); // a lone letter stays
  });
  it("accepts canonical names and aliases", () => {
    expect(matchAnswer(nameRound, "cd 206")).toEqual({ kind: "answer", index: 1, fuzzy: false });
    expect(matchAnswer(nameRound, "Macrosialin")).toEqual({ kind: "answer", index: 0, fuzzy: false });
  });
  it("forgives one typo only in long answers", () => {
    expect(matchAnswer(nameRound, "manose receptor")).toEqual({ kind: "answer", index: 1, fuzzy: true });
    expect(matchAnswer(nameRound, "CD8").kind).toBe("none"); // never fuzzy-matched to CD4 or CD68
    const genes = { answers: [{ canonical: "PAFAH1B1", aliases: [], tier: 1 as const }], wrong: [] };
    expect(matchAnswer(genes, "PAFAH1B2").kind).toBe("none"); // never a typo across numbered gene names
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
  it("every round type is worth the same 100 points (open multi rounds 120)", () => {
    expect(scorePick(pick, ["a", "b"], false)).toMatchObject({ fraction: 1, points: 100, maxPoints: 100, picks: ["a", "b"] });
    expect(scoreName({ id: "n", answers: nameRound.answers }, 2)).toMatchObject({ points: 100, maxPoints: 100 });
    expect(scoreSpot("s", 1, 1, 1)).toMatchObject({ points: 100, maxPoints: 100 });
    expect(scoreNameMulti({ id: "m", answers: nameRound.answers, time_limit_s: 15 }, [0, 1, 2, 1])).toMatchObject({ points: 120, maxPoints: 120, picks: ["CD68", "MRC1", "CD4"] });
  });
  it("pick: rarer finds are worth more, and a bust halves the round", () => {
    expect(scorePick(pick, ["a"], false).points).toBe(17); // 10 of 60 rarity units
    expect(scorePick(pick, ["b"], false).points).toBe(83);
    const r = scorePick(pick, ["a", "b", "x"], true);
    expect(r.points).toBe(50);
    expect(r.busted).toBe(true);
  });
  it("name: obvious answers still score, rare ones score full", () => {
    expect(scoreName({ id: "n", answers: nameRound.answers }, 0).points).toBe(40);
    expect(scoreName({ id: "n", answers: nameRound.answers }, 1).points).toBe(70);
    expect(scoreName({ id: "n", answers: nameRound.answers }, null).points).toBe(0);
  });
  it("name (multi): full score = scoring non-stop at a reasonable pace, not finding every answer", () => {
    const round = { id: "m", answers: nameRound.answers, time_limit_s: 45 }; // par: 9 tier-1 answers (one every 5 s)
    expect(multiPar(round)).toBe(9);
    expect(scoreNameMulti(round, [0, 1, 1]).fraction).toBeCloseTo(2.5 / 9); // duplicates count once; tier 2 counts 1.5×
    expect(scoreNameMulti(round, [0, 1, 2]).fraction).toBeCloseTo(4.5 / 9); // tier 3 counts 2×
    expect(scoreNameMulti({ ...round, seconds_per_answer: 9 }, [0, 1, 2]).fraction).toBeCloseTo(4.5 / 5); // slower pace for long answers
  });
  it("spot: score is capped by taps and targets", () => {
    expect(scoreSpot("s", 2, 3, 4).fraction).toBeCloseTo(2 / 3);
  });
  it("gives themed emojis per round", () => {
    const r = (fraction: number, busted = false) => ({ roundId: "x", type: "pick" as const, points: 0, maxPoints: 100, fraction, busted });
    expect([r(1), r(0.5), r(0.1), r(0), r(0.3, true)].map(resultTile).join("")).toBe("🧬🔬🫁🌍💥");
  });
  it("session score is the share of all available points; the deepest zoom needs ~96%", () => {
    const r = (fraction: number, maxPoints = 100) => ({ roundId: "x", type: "pick" as const, points: 0, maxPoints, fraction });
    expect(sessionFraction([r(1), r(0, 120)])).toBeCloseTo(100 / 220);
    expect(sessionFraction([])).toBe(0);
    expect(ladderIndex(0, 15)).toBe(0);
    expect(ladderIndex(0.95, 15)).toBe(13);
    expect(ladderIndex(0.97, 15)).toBe(14);
  });
});

describe("daily selection", () => {
  const pool = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].map((id) => ({ id }));
  it("is deterministic and independent of pool order", () => {
    const one = dailyPick(pool, "2026-12-04", "expert").map((r) => r.id);
    const two = dailyPick(pool.slice().reverse(), "2026-12-04", "expert").map((r) => r.id);
    expect(one).toEqual(two);
    expect(one).toHaveLength(7);
  });
  it("changes with the date or the mode", () => {
    const base = dailyPick(pool, "2026-12-04", "expert").map((r) => r.id).join();
    const days = ["2026-12-05", "2026-12-06", "2026-12-07"].map((d) => dailyPick(pool, d, "expert").map((r) => r.id).join());
    expect(days.some((d) => d !== base)).toBe(true);
  });
  it("always holds one or two 'name as many' rounds when the pool has them", () => {
    const mixed = pool.map((r, i) => ({ ...r, multi: i === 9 }));
    for (const d of ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08"]) {
      const picked = dailyPick(mixed, d, "education", (r) => r.multi);
      expect(picked.filter((r) => r.multi)).toHaveLength(1);
      expect(new Set(picked.map((r) => r.id)).size).toBe(7);
    }
    const manyMulti = pool.map((r) => ({ ...r, multi: true }));
    expect(quickPick(manyMulti, (r) => r.multi)).toHaveLength(7); // not enough other rounds: keep the session full
    const order = pool.map((r, i) => ({ ...r, multi: i < 5 }));
    const capped = composeSession(order, 7, (r) => r.multi);
    expect(capped.filter((r) => r.multi)).toHaveLength(2);
    expect(capped.slice(0, 2).map((r) => r.id)).toEqual(["a", "b"]); // the first ones stay, in place
  });
  it("formats local dates", () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("daily replays", () => {
  const run = (fraction: number) => ({ key: "2026-12-09", mode: "expert" as const, results: [], fraction, levelId: `l${fraction}` });
  it("counts attempts and keeps the best one", () => {
    const first = recordDailyRun(null, run(0.4));
    expect(first).toMatchObject({ attempts: 1, bestAttempt: 1, fraction: 0.4 });
    const second = recordDailyRun(first, run(0.7));
    expect(second).toMatchObject({ attempts: 2, bestAttempt: 2, fraction: 0.7, levelId: "l0.7" });
    const third = recordDailyRun(second, run(0.5));
    expect(third).toMatchObject({ attempts: 3, bestAttempt: 2, fraction: 0.7 });
    expect(recordDailyRun(third, run(0.7))).toMatchObject({ attempts: 4, bestAttempt: 2 }); // a tie keeps the earlier attempt
  });
  it("reads records saved before replays as one attempt", () => {
    const old = { ...run(0.6) };
    expect(recordDailyRun(old, run(0.3))).toMatchObject({ attempts: 2, bestAttempt: 1, fraction: 0.6 });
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
