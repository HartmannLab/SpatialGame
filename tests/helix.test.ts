import { describe, expect, it } from "vitest";
import { BASES, PARTNER, strandAt, type Base } from "../src/art/helix";

describe("the DNA helix", () => {
  it("is right-handed: the strand facing us climbs to the right", () => {
    for (const strand of [0, 1] as const)
      for (let turn = 0; turn < 6.3; turn += 0.7)
        for (let y = 0; y < 80; y++) {
          const here = strandAt(strand, y, turn);
          const above = strandAt(strand, y - 1, turn);
          if (here.depth > 0.2) expect(above.x).toBeGreaterThan(here.x);
          if (here.depth < -0.2) expect(above.x).toBeLessThan(here.x);
        }
  });

  it("winds the second strand around the first, with a minor and a major groove", () => {
    // Going down one turn (42 rows), each strand is in front once, and the gaps between the two fronts differ.
    const front = (strand: 0 | 1) => [...Array(42).keys()].reduce((a, b) => (strandAt(strand, b, 0).depth > strandAt(strand, a, 0).depth ? b : a));
    const gap = Math.abs(front(0) - front(1));
    const [minor, major] = [Math.min(gap, 42 - gap), Math.max(gap, 42 - gap)];
    // 34 Å per turn: 12 Å and 22 Å in B-DNA.
    expect((minor / 42) * 34).toBeGreaterThan(11);
    expect((minor / 42) * 34).toBeLessThan(14);
    expect((major / 42) * 34).toBeGreaterThan(20);
  });

  it("pairs A with T and G with C", () => {
    expect(PARTNER).toEqual({ A: "T", T: "A", G: "C", C: "G" });
    expect(Object.keys(BASES).sort()).toEqual((Object.keys(PARTNER) as Base[]).sort());
  });
});
