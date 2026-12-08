import { describe, expect, it } from "vitest";
import { CHART, SOUND, slugOf, targetsOf } from "vocal-tract-viz/en-us";

describe("dark /ɫ/", () => {
  it("is a chart sound with its own asset folder", () => {
    expect(SOUND["ɫ"]).toMatchObject({ t: "c", p: "alveolar", m: "lateral", vd: 1, back: true });
    expect(CHART.flap.some(c => c?.[0] === "ɫ")).toBe(true);
    expect(slugOf("ɫ")).toBe("l-dark");
  });

  it("lowers the tip a little and pulls the body of the tongue back and up, unlike /l/", () => {
    const l = targetsOf("l").a;
    const dark = targetsOf("ɫ").a;
    expect(dark.tip).toBeLessThan(l.tip);
    expect(dark.tip).toBeGreaterThan(0.3);
    expect(dark.f).toBeLessThan(l.f);
    expect(dark.h).toBeGreaterThan(l.h);
  });
});
