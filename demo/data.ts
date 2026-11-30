import type { Place } from "vocal-tract-viz";

export type Manner = "plosive" | "affricate" | "fricative" | "nasal" | "lateral" | "approximant" | "flap";

/** Vowel target: f = frontness, h = tongue height, r = lip rounding (all 0..1). */
export interface VowelPos {
  f: number;
  h: number;
  r: number;
}

export type Articulation =
  | { t: "v"; v: VowelPos; g?: VowelPos; rhotic?: boolean }
  | { t: "c"; p: Place; m: Manner; vd: 0 | 1 };

export interface Sound {
  /** Description shown under the symbol. */
  n: string;
  a: Articulation;
}

export type Cell = readonly [symbol: string, example: string] | null;

export const VOICELESS = ["p", "t", "tʃ", "k", "f", "θ", "s", "ʃ", "h"];

/** The US chart, grouped like VocalAce's phonetics page (Cambridge-style notation). */
export const CHART: {
  vowels: Cell[]; weak: Cell[]; diph: Cell[]; rvowels: Cell[]; cons: Cell[]; flap: Cell[];
} = {
  vowels: [
    ["iː", "see"], ["ɪ", "sit"], ["i", "city"], ["e", "bed"],
    ["æ", "cat"], ["ɑː", "hot"], ["ʊ", "book"], ["uː", "food"], ["ʌ", "cup"],
  ],
  weak: [["ə", "about"], ["ɝː", "bird"], ["ɚ", "teacher"]],
  diph: [["eɪ", "day"], ["aɪ", "my"], ["ɔɪ", "boy"], ["aʊ", "now"], ["oʊ", "go"]],
  rvowels: [["ɑːr", "car"], ["ɔːr", "more"], ["ɪr", "here"], ["er", "hair"], ["ʊr", "sure"]],
  cons: [
    ["p", "pen"], ["b", "bag"], ["t", "tea"], ["d", "dog"], ["tʃ", "cheese"], ["dʒ", "jump"], ["k", "key"], ["ɡ", "girl"],
    ["f", "fish"], ["v", "van"], ["θ", "think"], ["ð", "this"], ["s", "sun"], ["z", "zoo"], ["ʃ", "shoe"], ["ʒ", "measure"],
    ["m", "man"], ["n", "nose"], ["ŋ", "sing"], ["h", "house"], ["l", "leg"], ["r", "red"], ["w", "wine"], ["j", "yes"],
  ],
  flap: [["t̬", "water"]],
};

const V = (f: number, h: number, r: number): VowelPos => ({ f, h, r });
/** The r-coloured target that vowel + r glides to. */
const RHO: VowelPos = V(0.5, 0.55, 0.2);
const vowel = (n: string, v: VowelPos, g?: VowelPos, rhotic?: boolean): Sound => ({
  n,
  a: { t: "v", v, ...(g ? { g } : {}), ...(rhotic ? { rhotic } : {}) },
});
const cons = (n: string, p: Place, m: Manner, vd: 0 | 1): Sound => ({ n, a: { t: "c", p, m, vd } });

export const SOUND: Record<string, Sound> = {
  // monophthongs
  "iː": vowel("Close front unrounded, long", V(1, 1, 0)),
  "ɪ": vowel("Near-close near-front unrounded, short", V(0.8, 0.78, 0)),
  "e": vowel("Mid front unrounded", V(0.82, 0.52, 0)),
  "æ": vowel("Near-open front unrounded", V(0.85, 0.18, 0)),
  "ʌ": vowel("Open-mid back unrounded", V(0.38, 0.3, 0)),
  "ɑː": vowel("Open back unrounded, long", V(0.1, 0.1, 0)),
  "ʊ": vowel("Near-close near-back rounded", V(0.26, 0.76, 0.7)),
  "uː": vowel("Close back rounded, long", V(0.1, 0.96, 1)),
  "ə": vowel("Schwa — mid central, never stressed", V(0.46, 0.45, 0)),
  "ɚ": vowel("R-coloured schwa (US)", V(0.5, 0.5, 0.2), undefined, true),
  "ɝː": vowel("R-coloured mid central, long (US)", V(0.5, 0.55, 0.2), undefined, true),
  "i": vowel("Weak close front — the city / happy vowel", V(0.95, 0.9, 0)),
  // diphthongs
  "eɪ": vowel("Diphthong: glides from /e/ to /ɪ/", V(0.82, 0.5, 0), V(0.85, 0.8, 0)),
  "aɪ": vowel("Diphthong: glides from /a/ to /ɪ/", V(0.6, 0.1, 0), V(0.85, 0.8, 0)),
  "ɔɪ": vowel("Diphthong: glides from /ɔ/ to /ɪ/", V(0.08, 0.5, 1), V(0.85, 0.8, 0)),
  "oʊ": vowel("Diphthong: glides from /o/ to /ʊ/ (US)", V(0.2, 0.6, 0.8), V(0.2, 0.85, 0.9)),
  "aʊ": vowel("Diphthong: glides from /a/ to /ʊ/", V(0.6, 0.1, 0), V(0.25, 0.8, 0.8)),
  // vowel + r (US): glide from the vowel to the r-coloured position
  "ɑːr": vowel("Open back unrounded, then /r/", V(0.1, 0.1, 0), RHO, true),
  "ɔːr": vowel("Open-mid back rounded, then /r/", V(0.06, 0.55, 1), RHO, true),
  "ɪr": vowel("Near-close front, then /r/", V(0.8, 0.78, 0), RHO, true),
  "er": vowel("Mid front, then /r/", V(0.82, 0.52, 0), RHO, true),
  "ʊr": vowel("Near-close near-back rounded, then /r/", V(0.26, 0.76, 0.7), RHO, true),
  // consonants
  "p": cons("Voiceless bilabial plosive", "bilabial", "plosive", 0),
  "b": cons("Voiced bilabial plosive", "bilabial", "plosive", 1),
  "t": cons("Voiceless alveolar plosive", "alveolar", "plosive", 0),
  "d": cons("Voiced alveolar plosive", "alveolar", "plosive", 1),
  "tʃ": cons("Voiceless postalveolar affricate", "postalveolar", "affricate", 0),
  "dʒ": cons("Voiced postalveolar affricate", "postalveolar", "affricate", 1),
  "k": cons("Voiceless velar plosive", "velar", "plosive", 0),
  "ɡ": cons("Voiced velar plosive", "velar", "plosive", 1),
  "f": cons("Voiceless labiodental fricative", "labiodental", "fricative", 0),
  "v": cons("Voiced labiodental fricative", "labiodental", "fricative", 1),
  "θ": cons("Voiceless dental fricative", "dental", "fricative", 0),
  "ð": cons("Voiced dental fricative", "dental", "fricative", 1),
  "s": cons("Voiceless alveolar fricative", "alveolar", "fricative", 0),
  "z": cons("Voiced alveolar fricative", "alveolar", "fricative", 1),
  "ʃ": cons("Voiceless postalveolar fricative", "postalveolar", "fricative", 0),
  "ʒ": cons("Voiced postalveolar fricative", "postalveolar", "fricative", 1),
  "h": cons("Voiceless glottal fricative", "glottal", "fricative", 0),
  "m": cons("Bilabial nasal (always voiced)", "bilabial", "nasal", 1),
  "n": cons("Alveolar nasal (always voiced)", "alveolar", "nasal", 1),
  "ŋ": cons("Velar nasal (always voiced)", "velar", "nasal", 1),
  "l": cons("Alveolar lateral approximant", "alveolar", "lateral", 1),
  "r": cons("Postalveolar approximant", "postalveolar", "approximant", 1),
  "w": cons("Labial–velar approximant", "labialvelar", "approximant", 1),
  "j": cons("Palatal approximant", "palatal", "approximant", 1),
  "t̬": cons("Alveolar flap (US): a quick tap, as in water / city", "alveolar", "flap", 1),
};
