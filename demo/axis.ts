/* The progress bar is not linear in time: it is cut into equal segments, one per move between two
   keyframes, so a step that lasts 80 ms is as easy to hit as one that lasts a second.
   Dot i sits at the start of segment i. Pure functions, no DOM. */
import type { Key } from "./articulation";
import { clamp } from "./dom";

/** Time (ms) → bar position (0..1). */
export function posOf(K: readonly Key[], t: number): number {
  let i = 0;
  while (i < K.length - 2 && K[i + 1].t <= t) i++;
  return (i + (t - K[i].t) / (K[i + 1].t - K[i].t)) / (K.length - 1);
}

/** Bar position (0..1) → time (ms). */
export function timeOf(K: readonly Key[], p: number): number {
  const D = K.length - 1;
  const x = clamp(p, 0, 1) * D;
  const i = Math.min(Math.floor(x), D - 1);
  return K[i].t + (x - i) * (K[i + 1].t - K[i].t);
}

/** The step in view at time `t`: the keyframe being moved toward (or held at). */
export function stepAt(K: readonly Key[], t: number): number {
  let j = 0;
  while (j < K.length - 1 && K[j].t < t) j++;
  return j;
}
