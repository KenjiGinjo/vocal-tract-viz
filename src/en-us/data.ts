import type { Place } from "../params";

export type Manner = "plosive" | "affricate" | "fricative" | "nasal" | "lateral" | "approximant" | "flap";

/** Vowel target: f = frontness, h = tongue height, r = lip rounding (all 0..1). */
export interface VowelPos {
  f: number;
  h: number;
  r: number;
}

export type Articulation =
  | { t: "v"; v: VowelPos; g?: VowelPos; rhotic?: boolean }
  /** `back`: the back of the tongue is also raised toward the soft palate (velarized), as in dark /ɫ/. */
  | { t: "c"; p: Place; m: Manner; vd: 0 | 1; back?: true };

export type Cell = readonly [symbol: string, example: string] | null;

export const VOICELESS = ["p", "t", "tʃ", "k", "f", "θ", "s", "ʃ", "h"];

/** The US chart, grouped like VocalAce's phonetics page (Cambridge-style notation). */
export const CHART: {
  vowels: Cell[]; weak: Cell[]; diph: Cell[]; rvowels: Cell[]; cons: Cell[]; flap: Cell[];
} = {
  vowels: [
    ["iː", "see"], ["ɪ", "sit"], ["i", "city"], ["e", "bed"],
    ["æ", "cat"], ["ɑː", "hot"], ["ʊ", "book"], ["uː", "food"], ["u", "actual"], ["ʌ", "cup"],
  ],
  weak: [["ə", "about"], ["ɝː", "bird"], ["ɚ", "teacher"]],
  diph: [["eɪ", "day"], ["aɪ", "my"], ["ɔɪ", "boy"], ["aʊ", "now"], ["oʊ", "go"]],
  rvowels: [["ɑːr", "car"], ["ɔːr", "more"], ["ɪr", "here"], ["er", "hair"], ["ʊr", "sure"]],
  cons: [
    ["p", "pen"], ["b", "bag"], ["t", "tea"], ["d", "dog"], ["tʃ", "cheese"], ["dʒ", "jump"], ["k", "key"], ["ɡ", "girl"],
    ["f", "fish"], ["v", "van"], ["θ", "think"], ["ð", "this"], ["s", "sun"], ["z", "zoo"], ["ʃ", "shoe"], ["ʒ", "measure"],
    ["m", "man"], ["n", "nose"], ["ŋ", "sing"], ["h", "house"], ["l", "leg"], ["r", "red"], ["w", "wine"], ["j", "yes"],
  ],
  /** Allophones that get their own articulation: the flap t̬ and dark ɫ. */
  flap: [["t̬", "water"], ["ɫ", "ball"]],
};

const V = (f: number, h: number, r: number): VowelPos => ({ f, h, r });
/** The r-coloured target that vowel + r glides to. */
const RHO: VowelPos = V(0.5, 0.55, 0.2);
const vowel = (v: VowelPos, g?: VowelPos, rhotic?: boolean): Articulation => ({
  t: "v", v, ...(g ? { g } : {}), ...(rhotic ? { rhotic } : {}),
});
const cons = (p: Place, m: Manner, vd: 0 | 1, back?: true): Articulation => ({
  t: "c", p, m, vd, ...(back ? { back } : {}),
});

/** Articulation of each US chart sound. Captions live in the host app. */
export const SOUND: Record<string, Articulation> = {
  "iː": vowel(V(1, 1, 0)),
  "ɪ": vowel(V(0.8, 0.78, 0)),
  "e": vowel(V(0.82, 0.52, 0)),
  "æ": vowel(V(0.85, 0.18, 0)),
  "ʌ": vowel(V(0.38, 0.3, 0)),
  "ɑː": vowel(V(0.1, 0.1, 0)),
  "ʊ": vowel(V(0.26, 0.76, 0.7)),
  "uː": vowel(V(0.1, 0.96, 1)),
  /* Weak /u/ (actual, annual, usual): the /uː/ target, looser and a touch less rounded, like /i/ to /iː/. */
  "u": vowel(V(0.16, 0.88, 0.85)),
  "ə": vowel(V(0.46, 0.45, 0)),
  "ɚ": vowel(V(0.5, 0.5, 0.2), undefined, true),
  "ɝː": vowel(V(0.5, 0.55, 0.2), undefined, true),
  "i": vowel(V(0.95, 0.9, 0)),
  "eɪ": vowel(V(0.82, 0.5, 0), V(0.85, 0.8, 0)),
  "aɪ": vowel(V(0.6, 0.1, 0), V(0.85, 0.8, 0)),
  "ɔɪ": vowel(V(0.08, 0.5, 1), V(0.85, 0.8, 0)),
  "oʊ": vowel(V(0.2, 0.6, 0.8), V(0.2, 0.85, 0.9)),
  "aʊ": vowel(V(0.6, 0.1, 0), V(0.25, 0.8, 0.8)),
  "ɑːr": vowel(V(0.1, 0.1, 0), RHO, true),
  "ɔːr": vowel(V(0.06, 0.55, 1), RHO, true),
  "ɪr": vowel(V(0.8, 0.78, 0), RHO, true),
  "er": vowel(V(0.82, 0.52, 0), RHO, true),
  "ʊr": vowel(V(0.26, 0.76, 0.7), RHO, true),
  "p": cons("bilabial", "plosive", 0),
  "b": cons("bilabial", "plosive", 1),
  "t": cons("alveolar", "plosive", 0),
  "d": cons("alveolar", "plosive", 1),
  "tʃ": cons("postalveolar", "affricate", 0),
  "dʒ": cons("postalveolar", "affricate", 1),
  "k": cons("velar", "plosive", 0),
  "ɡ": cons("velar", "plosive", 1),
  "f": cons("labiodental", "fricative", 0),
  "v": cons("labiodental", "fricative", 1),
  "θ": cons("dental", "fricative", 0),
  "ð": cons("dental", "fricative", 1),
  "s": cons("alveolar", "fricative", 0),
  "z": cons("alveolar", "fricative", 1),
  "ʃ": cons("postalveolar", "fricative", 0),
  "ʒ": cons("postalveolar", "fricative", 1),
  "h": cons("glottal", "fricative", 0),
  "m": cons("bilabial", "nasal", 1),
  "n": cons("alveolar", "nasal", 1),
  "ŋ": cons("velar", "nasal", 1),
  "l": cons("alveolar", "lateral", 1),
  "ɫ": cons("alveolar", "lateral", 1, true),
  "r": cons("postalveolar", "approximant", 1),
  "w": cons("labialvelar", "approximant", 1),
  "j": cons("palatal", "approximant", 1),
  "t̬": cons("alveolar", "flap", 1),
};

export function hasSound(sym: string): boolean {
  return Object.prototype.hasOwnProperty.call(SOUND, sym);
}
