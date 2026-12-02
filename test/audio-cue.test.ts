import { describe, expect, it } from "vitest";
import { audioCue } from "../demo/mouth";

describe("audioCue", () => {
  it("schedules the buffer after the clip lead-in", () => {
    expect(audioCue(0, 150, 1, 10)).toEqual({ when: 10.15, offset: 0 });
    expect(audioCue(0, 150, 0.5, 10)).toEqual({ when: 10.3, offset: 0 });
  });
  it("seeks into the buffer once past snd", () => {
    expect(audioCue(200, 150, 1, 10)).toEqual({ when: 10, offset: 0.05 });
  });
});
