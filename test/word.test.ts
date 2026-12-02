import { describe, expect, it } from "vitest";
import { SOUND, wordClip } from "vocal-tract-viz/en-us";
import { WORDS } from "../demo/wordData";

describe("word clips", () => {
  for (const w of WORDS) {
    it(`${w.text}: known sounds, starts and ends at rest, audio starts inside the timeline`, () => {
      expect(w.phones.every(p => SOUND[p.sym])).toBe(true);
      const c = wordClip(`words/${w.id}`, w.phones, { on: 250, off: 600 });
      expect(c.snd).toBeGreaterThanOrEqual(0);
      expect(c.snd).toBeLessThan(c.end);
      expect(c.segments.map(s => s.sym)).toEqual(w.phones.map(p => p.sym));
      expect(c.segments.every(s => s.b > s.a)).toBe(true);
      const first = c.params(0);
      const last = c.params(c.end - 0.001);
      expect(last.jawOpen).toBeCloseTo(first.jawOpen);
      expect(last.voicing).toBe(0);
      for (let t = 0; t < c.end; t += 20) {
        for (const v of Object.values(c.params(t))) {
          if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
        }
      }
    });
  }
});
