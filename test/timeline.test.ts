import { describe, expect, it } from "vitest";
import { REST, sampleTimeline, soundKey, timeline } from "../demo/articulation";
import { SOUND } from "../demo/data";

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
});
