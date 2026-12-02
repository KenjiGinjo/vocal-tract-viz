/* A clip is what the player plays: a mouth timeline, the audio that goes with it, and how to read parameters off it.
   A chart sound and a word are both clips. The library does not fetch: pass `src` and `speech` in. */
import { CONTACT, type VocalTractParams } from "../params";
import { contextFor, sampleTimeline, soundKey, speechSpan, timeline, toParams } from "./articulation";

export interface SpeechSpan {
  on: number;
  off: number;
}

export interface ClipSegment {
  /** Chart symbol. */
  sym: string;
  /** Timeline start (ms). */
  a: number;
  /** Timeline end (ms). */
  b: number;
}

export interface Clip {
  /** Length of the timeline (ms). */
  end: number;
  /** Timeline position (ms) where the audio starts. */
  snd: number;
  /** Asset id the host uses to load mouth.svg / mouth.json / mouth.mp3. */
  src: string;
  /** Where speech really starts inside the mp3 (ms). */
  onsetMs: number;
  /** Each sound's span on the timeline. */
  segments: readonly ClipSegment[];
  /** Model parameters at timeline position `t` (ms). */
  params(t: number): VocalTractParams;
}

/** One chart sound. */
export function soundClip(sym: string, opts: { src: string; speech: SpeechSpan }): Clip {
  const sp = opts.speech;
  const K = timeline(sym, sp.off - sp.on);
  const ctx = contextFor(sym, p => CONTACT[p]);
  const from = K[soundKey(sym)].t;
  const to = from + speechSpan(sp.off - sp.on);
  return {
    end: K[K.length - 1].t,
    snd: Math.max(0, from - sp.on),
    src: opts.src,
    onsetMs: sp.on,
    segments: [{ sym, a: from, b: to }],
    params(t) {
      const p = toParams(sampleTimeline(K, t), ctx);
      if (ctx.voiced) p.voicing = t >= from && t <= to ? 1 : 0;
      return p;
    },
  };
}
