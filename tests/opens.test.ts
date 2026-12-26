import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { countOpen, countsAsOpen, OPENS_FILE } from "../src/opens";

const at = (url: string) => new URL(url) as unknown as Location;

describe("open counter", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("counts the public website only", () => {
    expect(countsAsOpen(at("https://hartmannlab.github.io/SpatialGame/"))).toBe(true);
    for (const url of [
      "https://hartmannlab.github.io/SpatialGame/#review",
      "http://localhost:5173/",
      "https://localhost/", // the Android app
      "file:///Users/me/spatial-visitors.html",
      "https://someone.github.io/SpatialGame/", // a fork
    ]) expect(countsAsOpen(at(url)), url).toBe(false);
  });

  it("sends one request without cookies or referrer, and survives being offline", async () => {
    const fetch = vi.fn(() => Promise.reject(new TypeError("offline")));
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("location", at("https://hartmannlab.github.io/SpatialGame/"));
    expect(() => countOpen()).not.toThrow();
    await Promise.resolve();
    expect(fetch).toHaveBeenCalledExactlyOnceWith(OPENS_FILE, expect.objectContaining({ mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer" }));
  });

  it("sends nothing anywhere else", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("location", at("https://localhost/"));
    countOpen();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is the file behind the README badge", () => {
    const [, tag, file] = OPENS_FILE.match(/download\/([^/]+)\/([^/]+)$/)!;
    expect(readFileSync("README.md", "utf8")).toContain(`img.shields.io/github/downloads/HartmannLab/SpatialGame/${tag}/${file}`);
  });
});
