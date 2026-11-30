/* What the mouth does for each sound, as a timeline of articulation states.
   The model itself (src/) knows nothing about this: `toParams` turns a state into model parameters. */
import type { Place, VocalTractParams } from "vocal-tract-viz";
import { SOUND, type Manner, type VowelPos } from "./data";

/** One articulation state: everything the sound can change. */
export interface State {
  f: number;     // tongue frontness
  h: number;     // tongue height
  tip: number;   // tip lift
  round: number; // lip rounding
  open: number;  // jaw opening
  vel: number;   // soft palate lowered
  clos: number;  // closure
  fric: number;  // friction
  burst: number; // release
  nasal: number; // airflow through the nose
  fv: number;
  th: number;    // tip forward onto the teeth
  tv: number;
}

export interface Key {
  t: number;
  s: State;
  c: string;
}

export interface Frame extends State {
  cap: string;
}

export const REST: Readonly<State> = {
  f: 0.45, h: 0.4, tip: 0.05, round: 0, open: 0.3, vel: 0,
  clos: 0, fric: 0, burst: 0, nasal: 0, fv: 0, th: 0, tv: 0.15,
};
const STATE_KEYS = Object.keys(REST) as (keyof State)[];
const stateWith = (o: Partial<State>): State => ({ ...REST, ...o });

function vowelState(v: VowelPos, rhotic: boolean): State {
  const open = Math.max(0.1, 1 - v.h);
  return stateWith({ f: v.f, h: v.h, tip: rhotic ? 0.5 : 0.05, round: v.r, open, tv: open * 0.8 });
}

const PLACE_TONGUE: Record<Place, { f: number; h: number; tip: number }> = {
  bilabial: { f: 0.4, h: 0.35, tip: 0 }, labiodental: { f: 0.4, h: 0.35, tip: 0 },
  dental: { f: 0.9, h: 0.55, tip: 0.15 }, alveolar: { f: 0.85, h: 0.6, tip: 1 },
  postalveolar: { f: 0.78, h: 0.7, tip: 0.6 }, palatal: { f: 0.95, h: 0.9, tip: 0.15 },
  velar: { f: 0.03, h: 0.97, tip: 0 }, glottal: { f: 0.4, h: 0.4, tip: 0 },
  labialvelar: { f: 0.05, h: 0.9, tip: 0 },
};
const CONS_FRONT: Record<Place, Partial<State>> = {
  bilabial: { open: 0, round: 0.15, tv: 0 },
  labiodental: { open: 0.04, round: 0, fv: 1, tv: 0 },
  dental: { open: 0.26, round: 0, th: 1, tv: 1 },
  alveolar: { open: 0.26, round: 0.1, tv: 0.9 },
  postalveolar: { open: 0.28, round: 0.5, tv: 0.55 },
  palatal: { open: 0.24, round: 0, tv: 0.5 },
  velar: { open: 0.34, round: 0.05, tv: 0.2 },
  glottal: { open: 0.5, round: 0.05, tv: 0.4 },
  labialvelar: { open: 0.16, round: 1, tv: 0.1 },
};
const PLACE_SHORT: Record<Place, string> = {
  bilabial: "双唇", labiodental: "下唇和上齿", dental: "上齿",
  alveolar: "上齿后的齿龈", postalveolar: "齿龈后面一点",
  palatal: "硬腭", velar: "软腭", glottal: "喉咙", labialvelar: "双唇",
};

function consState(p: Place, m: Manner): State {
  const t = PLACE_TONGUE[p];
  const nasal = m === "nasal";
  return stateWith({
    f: t.f, h: t.h, tip: t.tip,
    vel: nasal ? 1 : 0,
    nasal: nasal ? 1 : 0,
    ...CONS_FRONT[p],
    ...(nasal ? { open: 0, tv: 0 } : {}),
  });
}

/** The timeline of one sound. Getting into position and back out takes the time it takes, but the part
 *  that makes the sound lasts exactly as long as the recording (`speechMs`), so mouth and audio move together.
 *  The key where the sound begins is given by `soundKey`. */
/** How long the sound part of a timeline lasts: the recording's speech, at least 120 ms. */
export const speechSpan = (speechMs: number): number => Math.max(120, speechMs);

export function timeline(sym: string, speechMs = 300): Key[] {
  const a = SOUND[sym].a;
  const d = speechSpan(speechMs);
  const K: Key[] = [];
  const at = (t: number, s: State, c: string): void => void K.push({ t, s, c });

  if (a.t === "v") {
    const A = vowelState(a.v, !a.g && !!a.rhotic);
    const t0 = 440; // the mouth is in place and the sound begins
    if (a.g) {
      // glide: at the first vowel when the sound begins, at the second as it ends
      const B = vowelState(a.g, !!a.rhotic);
      at(0, REST, "嘴巴放松");
      at(t0, A, "舌头和嘴唇就位，第一个元音");
      at(t0 + d * 0.25, A, "第一个元音");
      at(t0 + d, B, a.rhotic ? "快速卷起舌头，滑到 r" : "快速滑向第二个元音");
      at(t0 + d + 420, B, a.rhotic ? "保持 r" : "第二个元音");
      at(t0 + d + 860, REST, "回到放松位置");
      at(t0 + d + 1340, REST, "嘴巴放松");
    } else {
      at(0, REST, "嘴巴放松");
      at(t0, A, "舌头和嘴唇就位");
      at(t0 + d, A, "发声：保持这个元音");
      at(t0 + d + 420, REST, "回到放松位置");
      at(t0 + d + 900, REST, "嘴巴放松");
    }
    return K;
  }

  const C = consState(a.p, a.m);
  const mix = (o: Partial<State>): State => ({ ...C, ...o });
  const where = PLACE_SHORT[a.p];
  const bilab = a.p === "bilabial";
  switch (a.m) {
    case "plosive": {
      const tb = 980; // release: the sound begins
      at(0, REST, "嘴巴放松");
      at(340, mix({ clos: 1 }), `在${where}把气流堵住`);
      at(tb - 80, mix({ clos: 1 }), "保持——气流出不去");
      at(tb, mix({ burst: 1, open: bilab ? 0.3 : 0.42 }), "放开——气流爆出");
      at(tb + d, mix({ open: bilab ? 0.22 : 0.36 }), "气流恢复流动");
      at(tb + d + 420, REST, "回到放松位置");
      at(tb + d + 900, REST, "嘴巴放松");
      break;
    }
    case "affricate": {
      const tb = 930; // slow release into friction: the sound begins
      at(0, REST, "嘴巴放松");
      at(330, mix({ clos: 1 }), `在${where}把气流堵住`);
      at(tb - 110, mix({ clos: 1 }), "保持堵住");
      at(tb, mix({ fric: 1 }), "慢慢放开,变成摩擦声");
      at(tb + d, mix({ fric: 1 }), "摩擦发声");
      at(tb + d + 410, REST, "回到放松位置");
      at(tb + d + 860, REST, "嘴巴放松");
      break;
    }
    case "fricative": {
      const t0 = 380;
      at(0, REST, "嘴巴放松");
      at(t0, mix({ fric: 1 }), `在${where}留一条窄缝`);
      at(t0 + d, mix({ fric: 1 }), "气流从缝里挤出,发出摩擦声");
      at(t0 + d + 400, REST, "回到放松位置");
      at(t0 + d + 840, REST, "嘴巴放松");
      break;
    }
    case "nasal": {
      const t0 = 400;
      at(0, REST, "嘴巴放松");
      at(t0, mix({ clos: 1 }), "闭上嘴,软腭下垂");
      at(t0 + d, mix({ clos: 1 }), "气流从鼻子出去");
      at(t0 + d + 420, REST, "回到放松位置");
      at(t0 + d + 870, REST, "嘴巴放松");
      break;
    }
    case "flap": {
      const tt = 700; // the tap: the sound begins
      const near = mix({ open: 0.4, tip: 0.4, tv: 0.5 });
      at(0, REST, "嘴巴放松");
      at(380, near, "前后都是元音，嘴微张，舌尖靠近上齿龈");
      at(tt - 100, near, "准备轻轻一弹");
      at(tt, mix({ clos: 1, open: 0.32 }), `舌尖在${where}快速一碰`);
      at(tt + d * 0.4, near, "立刻弹开——不堵住、不送气");
      at(tt + d, near, "接着读后面的元音");
      at(tt + d + 420, REST, "回到放松位置");
      at(tt + d + 900, REST, "嘴巴放松");
      break;
    }
    default: { // lateral, approximant
      const t0 = 420;
      at(0, REST, "嘴巴放松");
      at(t0, C, `在${where}靠近,但不要太近`);
      at(t0 + d, C, "气流自由通过——没有摩擦声");
      at(t0 + d + 420, REST, "回到放松位置");
      at(t0 + d + 870, REST, "嘴巴放松");
    }
  }
  return K;
}

/** Index of the key where the sound itself begins: when the mouth arrives, or the release for stops/affricates, the tap for a flap. */
export function soundKey(sym: string): number {
  const a = SOUND[sym].a;
  if (a.t === "c" && (a.m === "plosive" || a.m === "affricate" || a.m === "flap")) return 3;
  return 1;
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** The state at time `t` (ms), eased between keys; loops past the end. */
export function sampleTimeline(K: readonly Key[], t: number): Frame {
  const end = K[K.length - 1].t;
  const x = ((t % end) + end) % end;
  let i = 0;
  while (i < K.length - 2 && K[i + 1].t <= x) i++;
  const a = K[i];
  const b = K[i + 1];
  const k = b.t === a.t ? 0 : (x - a.t) / (b.t - a.t);
  const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const out = { cap: b.c || a.c || "" } as Frame;
  for (const key of STATE_KEYS) out[key] = lerp(a.s[key], b.s[key], e);
  return out;
}

/** How far each place of articulation lifts the tongue to meet its target when it seals or narrows. */
const SEAL: Partial<Record<Place, number>> = { alveolar: 0.5, dental: 0.3, postalveolar: 1, palatal: 1, velar: 1 };

/** What stays fixed while one sound plays. */
export interface Context {
  /** Whether a sound is playing at all (the resting view has no airflow). */
  sounding: boolean;
  voiced: boolean;
  contact: readonly [number, number];
  seal: number;
  bilabial: boolean;
}

export const RESTING: Context = { sounding: false, voiced: false, contact: [0, 0], seal: 0, bilabial: false };

export function contextFor(sym: string, contactOf: (p: Place) => readonly [number, number]): Context {
  const a = SOUND[sym].a;
  const consonant = a.t === "c";
  return {
    sounding: true,
    voiced: a.t === "v" ? true : a.vd === 1,
    contact: consonant ? contactOf(a.p) : [0, 0],
    seal: consonant ? SEAL[a.p] ?? 0 : 0,
    bilabial: consonant && a.p === "bilabial",
  };
}

/** Articulation state → model parameters. */
export function toParams(s: State, ctx: Context): VocalTractParams {
  const seal = ctx.seal * Math.max(s.clos, s.fric * 0.75);
  return {
    tongueFront: s.f, tongueHeight: s.h, tipLift: s.tip, tipForward: s.th, tongueSqueeze: seal,
    jawOpen: s.open, lipRound: s.round, lipClose: ctx.bilabial ? s.clos : 0, lipTuck: s.fv, velumLower: s.vel,
    voicing: ctx.voiced ? 1 : 0,
    flowOral: ctx.sounding ? (1 - s.nasal) * (1 - s.clos * 0.8) : 0,
    flowNasal: ctx.sounding ? s.nasal : 0,
    closure: s.clos, friction: s.fric, burst: s.burst,
    contact: [ctx.contact[0], ctx.contact[1]],
  };
}
