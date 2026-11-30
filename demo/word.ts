/* A word is its sounds strung together: each sound brings its own steady mouth (articulation.ts),
   and the mouth glides from one to the next instead of resting in between. */
import { CONTACT } from "vocal-tract-viz";
import { contextFor, REST, sampleTimeline, targetsOf, toParams, type State } from "./articulation";
import type { Clip } from "./clip";
import { SOUND } from "./data";

export interface Phone {
  sym: string;
  /** Share of the word's speech this sound takes. */
  w: number;
}

/** What the model needs besides `State`: where the contact marks go, and how hard the tongue seals / the lips meet. */
interface WState extends State {
  seal: number;
  cx: number;
  cy: number;
  bil: number;
}
interface WKey {
  t: number;
  s: WState;
}
interface Seg {
  a: number;
  b: number;
  voiced: boolean;
}

const LEAD = 600; // timeline ms before the audio starts: the mouth gets into place meanwhile
const REST_W: WState = { ...REST, seal: 0, cx: 0, cy: 0, bil: 0 };
const pull = (D: number, a: number, f: number): number => a + D * f;

/** The mouth for `phones`: speech begins at timeline `ts` and lasts `speechMs`. Returns keys, per-sound segments and the speech span. */
function build(phones: readonly Phone[], ts: number, speechMs: number): { K: WKey[]; segs: Seg[]; te: number } {
  const te = ts + speechMs;
  const total = phones.reduce((n, p) => n + p.w, 0);
  const raw: WKey[] = [];
  const segs: Seg[] = [];
  let at = ts;
  let carry = { seal: 0, cx: 0, cy: 0, bil: 0 }; // vowels keep the marks of the consonant before them
  phones.forEach((ph, i) => {
    const a = at;
    const b = i === phones.length - 1 ? te : a + (speechMs * ph.w) / total;
    at = b;
    const D = b - a;
    const sound = SOUND[ph.sym].a;
    const ctx = contextFor(ph.sym, p => CONTACT[p]);
    if (sound.t === "c") carry = { seal: ctx.seal, cx: ctx.contact[0], cy: ctx.contact[1], bil: ctx.bilabial ? 1 : 0 };
    segs.push({ a, b, voiced: ctx.voiced });
    const { a: A, b: B } = targetsOf(ph.sym);
    const key = (t: number, s: Partial<State>, base: State = A): void => void raw.push({ t, s: { ...base, ...s, ...carry } });
    const out = b - D * 0.1; // leave the sound a little before it ends: the next one is already pulling

    if (sound.t === "v") {
      if (B) {
        key(pull(D, a, 0.2), {});
        key(pull(D, a, 0.35), {});
        key(out, {}, B);
      } else {
        key(pull(D, a, 0.25), {});
        key(out, {});
      }
      return;
    }
    switch (sound.m) {
      case "plosive": {
        const bilab = sound.p === "bilabial";
        const first = i === 0;
        // the first sound has nothing before it: the closure is made ahead of the audio
        if (first) {
          key(a - 340, { clos: 1 });
          key(a - 80, { clos: 1 });
        } else {
          key(pull(D, a, 0.12), { clos: 1 });
          key(pull(D, a, 0.55), { clos: 1 });
        }
        key(first ? pull(D, a, 0.1) : pull(D, a, 0.62), { burst: 1, open: bilab ? 0.3 : 0.42 });
        key(Math.max(b - D * 0.05, a + 1), { burst: 0, open: bilab ? 0.22 : 0.36 });
        break;
      }
      case "affricate":
        key(pull(D, a, 0.1), { clos: 1 });
        key(pull(D, a, 0.45), { clos: 1 });
        key(pull(D, a, 0.6), { fric: 1 });
        key(out, { fric: 1 });
        break;
      case "fricative":
        key(pull(D, a, 0.25), { fric: 1 });
        key(out, { fric: 1 });
        break;
      case "nasal":
        key(pull(D, a, 0.25), { clos: 1 });
        key(out, { clos: 1 });
        break;
      case "flap": {
        const near = { open: 0.4, tip: 0.4, tv: 0.5 };
        key(pull(D, a, 0.1), near);
        key(pull(D, a, 0.5), { clos: 1, open: 0.32 });
        key(out, near);
        break;
      }
      default: // lateral, approximant
        key(pull(D, a, 0.25), {});
        key(out, {});
    }
  });

  // never let the keys run backwards (a closure made ahead of the audio may not reach back before the start)
  const K: WKey[] = [];
  const first = raw[0].t;
  K.push({ t: 0, s: REST_W });
  if (first - 400 > 1) K.push({ t: first - 400, s: REST_W });
  for (const k of raw) K.push({ t: Math.max(k.t, K[K.length - 1].t), s: k.s });
  K.push({ t: te + 420, s: REST_W }, { t: te + 900, s: REST_W });
  return { K, segs, te };
}

/** A word as a clip. `speech` is where speech starts and ends inside its mp3 (ms). */
export function wordClip(src: string, phones: readonly Phone[], speech: { on: number; off: number }): Clip {
  const span = Math.max(240, speech.off - speech.on);
  const ts = speech.on + LEAD; // the audio starts at LEAD, so its first sound lands on `ts`
  const { K, segs, te } = build(phones, ts, span);
  return {
    end: K[K.length - 1].t,
    snd: LEAD,
    src,
    onsetMs: speech.on,
    params(t) {
      const s = sampleTimeline(K, t);
      const sounding = t >= ts && t <= te;
      const voiced = sounding && !!segs.find(g => t >= g.a && t < g.b)?.voiced;
      const p = toParams(s, { sounding, voiced, contact: [s.cx, s.cy], seal: s.seal, bilabial: false });
      p.lipClose = s.clos * s.bil;
      return p;
    },
  };
}
