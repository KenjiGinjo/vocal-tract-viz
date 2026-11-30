import { describe, expect, it } from "vitest";
import { posOf, stepAt, timeOf } from "../demo/axis";
import { REST, sampleTimeline, timeline, type Key } from "../demo/articulation";

const K: Key[] = [0, 100, 1000, 1100].map(t => ({ t, s: REST, c: `k${t}` }));

describe("progress axis", () => {
  it("gives every step an equal share of the bar", () => {
    expect(posOf(K, 0)).toBe(0);
    expect(posOf(K, 100)).toBeCloseTo(1 / 3);
    expect(posOf(K, 550)).toBeCloseTo(0.5);
    expect(posOf(K, 1100)).toBe(1);
  });
  it("timeOf inverts posOf", () => {
    for (const t of [0, 40, 100, 333, 999, 1050, 1100]) expect(timeOf(K, posOf(K, t))).toBeCloseTo(t);
  });
  it("stepAt is the key being moved toward", () => {
    expect(stepAt(K, 0)).toBe(0);
    expect(stepAt(K, 50)).toBe(1);
    expect(stepAt(K, 100)).toBe(1);
    expect(stepAt(K, 101)).toBe(2);
    expect(stepAt(K, 1100)).toBe(3);
  });
});

describe("timeline", () => {
  it("every sound starts and ends at rest", () => {
    const K2 = timeline("p", 300);
    expect(sampleTimeline(K2, 0).open).toBe(REST.open);
    expect(sampleTimeline(K2, K2[K2.length - 1].t - 0.001).open).toBeCloseTo(REST.open);
  });
});
