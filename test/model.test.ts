// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { DEFAULTS, VocalTract } from "../src";

const make = (opts?: ConstructorParameters<typeof VocalTract>[1]) => new VocalTract(document.createElement("div"), opts);

describe("VocalTract", () => {
  it("does not touch the DOM when nothing changed", () => {
    const vt = make();
    const spy = vi.spyOn(Element.prototype, "setAttribute");
    vt.set({ tongueFront: 0.9 }, 100);
    expect(spy.mock.calls.length).toBeGreaterThan(0);
    spy.mockClear();
    vt.set({ tongueFront: 0.9 }, 100);
    expect(spy).not.toHaveBeenCalled();
    spy.mockClear();
    vt.set({}, 117); // only the clock moved: just the airflow dashes shift
    expect(spy.mock.calls.length).toBeLessThanOrEqual(2);
    spy.mockRestore();
  });

  it("get() returns a copy; reset() restores DEFAULTS", () => {
    const vt = make();
    vt.set({ jawOpen: 1, contact: [1, 2] });
    const got = vt.get();
    got.jawOpen = 0;
    (got.contact as unknown as number[])[0] = 99;
    expect(vt.get().jawOpen).toBe(1);
    expect(vt.get().contact).toEqual([1, 2]);
    expect(vt.reset().get()).toEqual(DEFAULTS);
  });

  it("ignores undefined values in a patch", () => {
    const vt = make();
    vt.set({ jawOpen: undefined });
    expect(vt.get().jawOpen).toBe(DEFAULTS.jawOpen);
  });

  it("labels: defaults, overrides, hidden", () => {
    expect(make().element.textContent).toContain("舌头");
    expect(make({ labels: { tongue: "Tongue" } }).element.textContent).toContain("Tongue");
    expect(make({ labels: false }).element.querySelectorAll("text").length).toBe(0);
  });

  it("gives every instance its own ids", () => {
    const ids = (v: VocalTract): string[] => [...v.element.querySelectorAll("[id]")].map(e => e.id);
    const a = ids(make());
    const b = ids(make());
    expect(a.some(id => b.includes(id))).toBe(false);
  });

  it("destroy() removes the svg and makes the instance inert", () => {
    const host = document.createElement("div");
    const vt = new VocalTract(host);
    vt.destroy();
    expect(host.querySelector("svg")).toBeNull();
    expect(() => vt.set({ jawOpen: 1 })).not.toThrow();
  });
});
