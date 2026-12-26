import { describe, expect, it } from "vitest";
import { facing, groundAt } from "../src/art/planet";
import { PALETTE, TEXT_SPRITES } from "../src/art/sprites";
import { dailyPick, dateKey, recordDailyRun } from "../src/game/daily";
import { arrange, composeSession, type Interaction, type Traits } from "../src/game/variety";
import { looksLikeList, matchAnswer, normalizeAnswer, suggestAnswer } from "../src/game/match";
import { formatEstimate, parseNumber } from "../src/game/number";
import { collect } from "../src/game/album";
import { estimateOff, ladderIndex, multiPar, pointsToNext, resultTile, scoreEstimate, scoreName, scoreNameMulti, scorePick, scoreSpot, sessionFraction, sessionProgress, spotReachable } from "../src/game/scoring";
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
  it("proposes the closest answer for a small typo, and only when it is clear", () => {
    const round = {
      answers: ["Rabies", "Measles", "Mumps", "Rubella", "Rubeola"].map((canonical) => ({ canonical, aliases: [], tier: 1 as const })),
      wrong: [{ text: "rashes", aliases: [], note: { en: "x" } }],
    };
    expect(suggestAnswer(round, "rabbies")).toBe("Rabies");
    expect(suggestAnswer(round, "measels")).toBe("Measles"); // two letters swapped
    expect(suggestAnswer(round, "mizles")).toBeNull();
    expect(suggestAnswer(round, "rashies")).toBeNull(); // closer to a known wrong answer
    expect(suggestAnswer(round, "rab")).toBeNull();
  });
  it("spots several answers typed at once", () => {
    expect(looksLikeList(nameRound, "CD68, CD206")).toBe(true);
    expect(looksLikeList(nameRound, "CD68 et CD206")).toBe(true);
    expect(looksLikeList(nameRound, "CD68 CD206")).toBe(true);
    expect(looksLikeList(nameRound, "CD68 nonsense")).toBe(false);
    expect(looksLikeList(nameRound, "nonsense")).toBe(false);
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
  type R = { id: string } & Traits;
  const mk = (kinds: string): R[] =>
    [...kinds].map((k, i) => {
      const interaction = ({ t: "pick-text", i: "pick-image", s: "spot", n: "name", m: "name", e: "estimate" } as Record<string, Interaction>)[k];
      return { id: `${k}${i}`, interaction, multi: k === "m" };
    });
  const tr = (r: R): Traits => r;
  it("builds a session with a spot round, images and one or two 'name as many' rounds", () => {
    const got = composeSession(mk("tttttttttteeimsinm"), 7, tr);
    expect(got).toHaveLength(7);
    expect(got.filter((r) => r.interaction === "spot")).toHaveLength(1);
    expect(got.filter((r) => r.multi).length).toBeGreaterThanOrEqual(1);
    expect(got.filter((r) => ["spot", "pick-image"].includes(r.interaction)).length).toBeGreaterThanOrEqual(2);
    expect(composeSession(mk("mmmmmttttttsi"), 7, tr).filter((r) => r.multi)).toHaveLength(2);
    expect(composeSession(mk("eeettttttsim"), 7, tr).filter((r) => r.interaction === "estimate")).toHaveLength(1);
  });
  it("keeps the session full when the pool cannot meet the rules", () => {
    expect(composeSession(mk("mmmmmmmmm"), 7, tr)).toHaveLength(7);
    expect(composeSession(mk("ttt"), 7, tr)).toHaveLength(3);
  });
  it("orders rounds: no typing first, an image early, never three alike in a row", () => {
    const kinds = arrange(mk("mttttis"), tr).map((r) => r.interaction);
    expect(kinds[0]).not.toBe("name");
    expect(kinds.slice(0, 2).some((k) => k === "spot" || k === "pick-image")).toBe(true);
    for (let i = 2; i < kinds.length; i++) expect(new Set(kinds.slice(i - 2, i + 1)).size).toBeGreaterThan(1);
  });
  it("formats local dates", () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("the turning Earth", () => {
  it("knows land from sea", () => {
    const at = (lat: number, lon: number) => groundAt(lat, lon + 180);
    expect(at(49, 8.6)).toBe("l"); // Heidelberg
    expect(at(23, 10)).toBe("d"); // Sahara
    expect(at(30, -45)).toBe("o"); // Atlantic
    expect(at(-85, 0)).toBe("i"); // Antarctica
    expect(at(23, 10 + 720)).toBe("d");
    expect(at(23, 10 - 720)).toBe("d");
  });
  it("turns eastwards, so the continents pass from left to right", () => {
    expect(facing(195, 0, 45)).toBe(195);
    expect(facing(195, 45 / 4, 45)).toBe(105);
  });
});

describe("stamp album", () => {
  const ids = ["earth", "city", "human", "kidney"];
  it("collects every place passed on the way in, and keeps first dates", () => {
    const one = collect({}, ids, 1, "2026-12-22");
    expect(one.fresh).toEqual(["earth", "city"]);
    const two = collect(one.album, ids, 2, "2026-12-23");
    expect(two.fresh).toEqual(["human"]);
    expect(two.album).toEqual({ earth: "2026-12-22", city: "2026-12-22", human: "2026-12-23" });
    expect(collect(two.album, ids, 0, "2026-12-24").fresh).toEqual([]);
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

describe("guess the number", () => {
  it("reads numbers the way players type them", () => {
    expect(parseNumber("10000")).toBe(10000);
    expect(parseNumber(" 10 000 ")).toBe(10000);
    expect(parseNumber("10\u202f000")).toBe(10000);
    expect(parseNumber("10,000")).toBe(10000);
    expect(parseNumber("10.000")).toBe(10000);
    expect(parseNumber("10'000")).toBe(10000);
    expect(parseNumber("1.000.000")).toBe(1e6);
    expect(parseNumber("1,234.5")).toBe(1234.5);
    expect(parseNumber("1.234,5")).toBe(1234.5);
    expect(parseNumber("7,5")).toBe(7.5);
    expect(parseNumber("7.5")).toBe(7.5);
    expect(parseNumber("0,25")).toBe(0.25);
    expect(parseNumber("1e4")).toBe(10000);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("lots")).toBeNull();
    expect(parseNumber("-5")).toBeNull();
    expect(parseNumber("1,2,3")).toBeNull();
  });
  it("writes numbers for players", () => {
    expect(formatEstimate(10000)).toBe("10,000");
    expect(formatEstimate(7.5)).toBe("7.5");
    expect(formatEstimate(0.123456)).toBe("0.123");
    expect(formatEstimate(180)).toBe("180");
  });
  const round = { id: "e", answer: 1000, full_range: [500, 2000] as [number, number], tolerance: 2 };
  it("scores full points inside the range and less per power of ten off", () => {
    expect(scoreEstimate(round, 1000).points).toBe(100);
    expect(scoreEstimate(round, 600).points).toBe(100);
    expect(scoreEstimate(round, 20000).points).toBe(50); // 10x above the range: half
    expect(scoreEstimate(round, 50).points).toBe(50); // 10x below the range: half
    expect(scoreEstimate(round, 200000).points).toBe(0);
    expect(scoreEstimate(round, 1e9).points).toBe(0);
    expect(scoreEstimate(round, null).points).toBe(0);
    expect(scoreEstimate(round, 20000).guess).toBe(20000);
    expect(scoreEstimate({ id: "x", answer: 100, tolerance: 1 }, 100).fraction).toBe(1);
    expect(scoreEstimate({ id: "x", answer: 100, tolerance: 1 }, 1000).fraction).toBe(0);
  });
  it("counts found targets out of what the taps allow", () => {
    expect(spotReachable(2, 4)).toBe(2); // four veins, two taps: "2 of 2", not "2 of 4"
    expect(spotReachable(3, 2)).toBe(2);
    expect(scoreSpot("s", 2, 2, 4).fraction).toBe(1);
  });
  it("zooms by the same measure during the session and on the end screen", () => {
    const rounds = [{ type: "pick" as const }, { type: "name" as const, multi: true }, { type: "spot" as const }];
    const results = [0.4, 1, 0.7].map((fraction, i) => ({ roundId: String(i), type: rounds[i].type, points: 0, maxPoints: i === 1 ? 120 : 100, fraction }));
    expect(sessionProgress(results, rounds)).toBeCloseTo(sessionFraction(results), 10);
    expect(sessionProgress(results.slice(0, 1), rounds)).toBeCloseTo(40 / 320);
  });
  it("says exactly how many points were missing to the next place", () => {
    const at = (points: number, max = 720) => [{ roundId: "x", type: "pick" as const, points, maxPoints: max, fraction: points / max }];
    for (const max of [720, 740]) {
      for (let p = 0; p < max; p++) {
        const missing = pointsToNext(at(p, max), 15);
        const here = ladderIndex(p / max, 15);
        if (missing === null) expect(here).toBe(14);
        else {
          expect(ladderIndex((p + missing) / max, 15), `${p} of ${max}`).toBe(here + 1);
          if (missing > 1) expect(ladderIndex((p + missing - 1) / max, 15), `${p} of ${max}`).toBe(here);
        }
      }
    }
    expect(pointsToNext(at(720), 15)).toBeNull();
    expect(pointsToNext([], 15)).toBeNull();
  });
  it("judges counts per area or volume per length", () => {
    // 10x off in length is 100x off per area: half points with a per-length tolerance of 2.
    expect(scoreEstimate({ id: "a", answer: 100, tolerance: 2, dimensions: 2 }, 10000).fraction).toBeCloseTo(0.5);
    expect(scoreEstimate({ id: "v", answer: 100, tolerance: 1, dimensions: 3 }, 100000).fraction).toBe(0);
    expect(scoreEstimate({ id: "l", answer: 100, tolerance: 2, dimensions: 1 }, 10000).fraction).toBe(0);
  });
  it("says how far off a guess is", () => {
    expect(estimateOff(round, 700)).toEqual({ factor: 1, direction: "on" });
    expect(estimateOff(round, 100)).toEqual({ factor: 10, direction: "low" });
    expect(estimateOff(round, 5000)).toEqual({ factor: 5, direction: "high" });
  });
});
