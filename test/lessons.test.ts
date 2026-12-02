import { describe, expect, it } from "vitest";
import { SOUND } from "vocal-tract-viz/en-us";
import { lessonsFor, lessonUrl } from "../demo/lessons";

describe("lessonsFor", () => {
  it("links /iː/ to the tense–lax pair", () => {
    expect(lessonsFor("iː").map(l => l.slug)).toEqual(["1-phonetics/1-1/i-vs-ih"]);
  });

  it("lists every page that names /æ/", () => {
    expect(lessonsFor("æ").map(l => l.slug)).toEqual([
      "1-phonetics/1-1/ae-vs-e",
      "1-phonetics/1-1/ae-vs-aa",
      "2-phonics/2-2/ae",
      "10-fluency/10-2/ae",
    ]);
  });

  it("maps chart /er/ to the course /eɪr/ page", () => {
    expect(lessonsFor("er").map(l => l.slug)).toEqual(["1-phonetics/1-4/air"]);
  });

  it("does not treat /e/ as /eɪ/, or /ɑː/ as /ɑːr/", () => {
    expect(lessonsFor("e").map(l => l.slug)).toEqual(["1-phonetics/1-1/ae-vs-e"]);
    expect(lessonsFor("ɑː").map(l => l.slug)).toEqual([
      "1-phonetics/1-1/ae-vs-aa",
      "1-phonetics/1-1/aa",
    ]);
  });

  it("leaves sounds with no course page empty", () => {
    expect(lessonsFor("i")).toEqual([]);
    expect(lessonsFor("f")).toEqual([]);
    expect(lessonsFor("h")).toEqual([]);
  });

  it("attaches unlabeled pages via extra symbols", () => {
    expect(lessonsFor("p").map(l => l.label)).toEqual(["词首送气"]);
    expect(lessonsFor("t̬").map(l => l.slug)).toEqual([
      "1-phonetics/1-7/flap",
      "2-phonics/2-2/flap",
      "10-fluency/10-2/flap",
    ]);
  });

  it("covers every chart sound without throwing", () => {
    for (const sym of Object.keys(SOUND)) lessonsFor(sym);
  });
});

describe("lessonUrl", () => {
  it("points at the live course site", () => {
    expect(lessonUrl("1-phonetics/1-1/i-vs-ih")).toBe(
      "https://course.vocalace.com/1-phonetics/1-1/i-vs-ih/",
    );
  });
});
