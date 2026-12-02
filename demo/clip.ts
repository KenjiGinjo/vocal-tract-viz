import { soundClip as make, type Clip } from "vocal-tract-viz/en-us";
import { soundBase } from "./mouth";
import { speechOf } from "./timing";

export type { Clip };

/** One chart sound, using the demo's asset folder and measured speech span. */
export function soundClip(sym: string): Clip {
  return make(sym, { src: soundBase(sym), speech: speechOf(sym) });
}
