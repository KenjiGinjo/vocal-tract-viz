/* A clip is what the player plays: a mouth timeline, the audio that goes with it, and how to read parameters off it.
   A chart sound and a word are both clips. */
import { CONTACT, type VocalTractParams } from "vocal-tract-viz";
import { contextFor, sampleTimeline, soundKey, speechSpan, timeline, toParams } from "./articulation";
import { soundBase } from "./mouth";
import { speechOf } from "./timing";

export interface Clip {
  /** Length of the timeline (ms). */
  end: number;
  /** Timeline position (ms) where the audio starts. */
  snd: number;
  /** Asset folder: mouth.svg / mouth.json / mouth.mp3. */
  src: string;
  /** Where speech really starts inside the mp3 (ms). */
  onsetMs: number;
  /** Model parameters at timeline position `t` (ms). */
  params(t: number): VocalTractParams;
}

/** One chart sound. */
export function soundClip(sym: string): Clip {
  const sp = speechOf(sym);
  const K = timeline(sym, sp.off - sp.on);
  const ctx = contextFor(sym, p => CONTACT[p]);
  const from = K[soundKey(sym)].t; // the sound itself begins here
  const to = from + speechSpan(sp.off - sp.on);
  return {
    end: K[K.length - 1].t,
    // start the audio early enough that its speech lands on that key
    snd: Math.max(0, from - sp.on),
    src: soundBase(sym),
    onsetMs: sp.on,
    params(t) {
      const p = toParams(sampleTimeline(K, t), ctx);
      // the folds buzz only while the sound itself is being made, not while the mouth gets into place
      if (ctx.voiced) p.voicing = t >= from && t <= to ? 1 : 0;
      return p;
    },
  };
}
