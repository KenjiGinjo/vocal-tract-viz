import { describe, expect, it } from "vitest";
import { CHART, SOUND, slugOf, targetsOf } from "vocal-tract-viz/en-us";

describe("weak /u/", () => {
  it("is a chart vowel with its own asset folder", () => {
    expect(SOUND["u"]).toMatchObject({ t: "v" });
    expect(CHART.vowels.some(c => c?.[0] === "u")).toBe(true);
    expect(slugOf("u")).toBe("u");
  });

  it("sits between /ʊ/ and /uː/: rounded and high, but looser than /uː/", () => {
    const long = targetsOf("uː").a;
    const weak = targetsOf("u").a;
    expect(weak.round).toBeLessThan(long.round);
    expect(weak.round).toBeGreaterThan(targetsOf("ʊ").a.round);
    expect(weak.h).toBeGreaterThan(targetsOf("ʊ").a.h);
  });
});
