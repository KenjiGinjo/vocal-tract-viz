import { describe, expect, it } from "vitest";
import { REST, sampleTimeline, SOUND, soundClip, soundKey, timeline } from "vocal-tract-viz/en-us";

describe("timeline", () => {
  it("every sound starts and ends at rest", () => {
    for (const sym of Object.keys(SOUND)) {
      const K = timeline(sym, 300);
      expect(sampleTimeline(K, 0).open).toBeCloseTo(REST.open);
      expect(sampleTimeline(K, K[K.length - 1].t - 0.001).open).toBeCloseTo(REST.open);
    }
  });
  it("keys are in time order and the sound key exists", () => {
    for (const sym of Object.keys(SOUND)) {
      const K = timeline(sym, 300);
      expect(K.every((k, i) => i === 0 || k.t >= K[i - 1].t)).toBe(true);
      expect(soundKey(sym)).toBeLessThan(K.length);
    }
  });
  it("soundClip exposes one segment covering the sound itself", () => {
    const c = soundClip("æ", { src: "phonetics/sounds/ae", speech: { on: 210, off: 420 } });
    expect(c.segments).toEqual([{ sym: "æ", a: expect.any(Number), b: expect.any(Number) }]);
    expect(c.segments[0].b).toBeGreaterThan(c.segments[0].a);
    expect(c.snd).toBeGreaterThanOrEqual(0);
    expect(c.snd).toBeLessThan(c.end);
  });
});
