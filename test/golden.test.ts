// @vitest-environment happy-dom
/* Golden master: the SVG the model produces for a grid of inputs must never change.
   Regenerate on purpose with `UPDATE_GOLDEN=1 npm test`. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTACT, VocalTract, type VocalTractParams } from "../src";

const GOLDEN = join(dirname(fileURLToPath(import.meta.url)), "golden.json");

const scenarios: Record<string, [Partial<VocalTractParams>, number?][]> = {
  rest: [[{}]],
  alveolar: [[{ tongueFront: 0.9, tongueHeight: 0.6, tipLift: 1, jawOpen: 0.26, closure: 1, contact: CONTACT.alveolar }, 120]],
  dental: [[{ tongueFront: 0.9, tongueHeight: 0.55, tipLift: 0.15, tipForward: 1, friction: 1, contact: CONTACT.dental, voicing: 1 }, 333]],
  bilabial: [
    [{ lipClose: 1, jawOpen: 0, closure: 1, contact: CONTACT.bilabial }, 10],
    [{ closure: 0, burst: 0.7 }, 90],
  ],
  labiodental: [[{ lipTuck: 1, jawOpen: 0.04, friction: 0.8, contact: CONTACT.labiodental, voicing: 1 }, 500]],
  roundU: [[{ lipRound: 1, tongueFront: 0.05, tongueHeight: 0.95, jawOpen: 0.1 }, 40]],
  roundTuck: [[{ lipRound: 0.4, lipTuck: 0.6, lipClose: 0.3 }, 77]],
  nasal: [[{ velumLower: 1, flowNasal: 1, voicing: 1, lipClose: 1, jawOpen: 0 }, 1234]],
  squeeze: [[{ tongueSqueeze: 1, tongueHeight: 1, tongueFront: 0.03, flowOral: 1 }, 987]],
  wide: [[{ jawOpen: 1, tongueHeight: 0, flowOral: 0.5 }, 4321]],
  outOfRange: [[{ lipClose: 2, lipRound: -1, closure: 5, burst: -3, friction: 9, flowOral: 3, flowNasal: -1 }, 55]],
};

function snapshot(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [name, steps] of Object.entries(scenarios)) {
    const host = document.createElement("div");
    const vt = new VocalTract(host);
    out[name] = steps.map(([patch, ms]) => {
      vt.set(patch, ms);
      return vt.element.outerHTML.replace(/vt\d+-/g, "vtN-");
    });
    vt.reset();
    out[name].push(vt.element.outerHTML.replace(/vt\d+-/g, "vtN-"));
  }
  return out;
}

describe("golden master", () => {
  it("matches the recorded SVG output", () => {
    const now = snapshot();
    if (process.env.UPDATE_GOLDEN || !existsSync(GOLDEN)) {
      writeFileSync(GOLDEN, JSON.stringify(now, null, 1));
      return;
    }
    expect(now).toEqual(JSON.parse(readFileSync(GOLDEN, "utf8")));
  });

  it("repeated and reordered calls end in the same picture as a fresh model", () => {
    const patch: Partial<VocalTractParams> = { tongueFront: 0.8, tipLift: 0.7, lipRound: 0.5, velumLower: 0.3, voicing: 1 };
    const a = new VocalTract(document.createElement("div"));
    a.set({ jawOpen: 0.9, lipClose: 1, burst: 1 }, 5).set(patch, 200);
    a.set({ lipClose: 0, burst: 0, jawOpen: 0.3 }, 200);
    const b = new VocalTract(document.createElement("div"));
    b.set({ ...patch, jawOpen: 0.3, lipClose: 0, burst: 0 }, 200);
    const norm = (v: VocalTract): string => v.element.outerHTML.replace(/vt\d+-/g, "vtN-");
    expect(norm(a)).toBe(norm(b));
  });
});
