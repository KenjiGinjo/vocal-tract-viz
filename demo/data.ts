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
  /** Short label next to the symbol (VocalAce hint). */
  n: string;
  /** How to produce it (VocalAce how). */
  how: string;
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
const vowel = (n: string, how: string, v: VowelPos, g?: VowelPos, rhotic?: boolean): Sound => ({
  n,
  how,
  a: { t: "v", v, ...(g ? { g } : {}), ...(rhotic ? { rhotic } : {}) },
});
const cons = (n: string, how: string, p: Place, m: Manner, vd: 0 | 1): Sound => ({ n, how, a: { t: "c", p, m, vd } });

export const SOUND: Record<string, Sound> = {
  // monophthongs
  "iː": vowel("紧的长「衣」", "嘴角拉开，舌位高，肌肉绷紧。", V(1, 1, 0)),
  "ɪ": vowel("松的短「衣」", "同样偏前，嘴放松，收得短。sheep /ʃiːp/ 和 ship /ʃɪp/ 的差别主要在松紧，不只是拖不拖长。", V(0.8, 0.78, 0)),
  "e": vowel("类似「埃」", "嘴再张开一档。这不是双元音 /eɪ/。", V(0.82, 0.52, 0)),
  "æ": vowel("开口较大的前元音", "嘴张得比 /e/ 更大，舌尖抵下齿。不要读成拼音「爱」。", V(0.85, 0.18, 0)),
  "ʌ": vowel("短促的「啊」", "重读的中元音，短促，唇不圆。和 /ə/ 口型接近，差别主要在重读还是轻读。", V(0.38, 0.3, 0)),
  "ɑː": vowel("张大嘴的「啊」，唇不圆", "嘴张大，唇不圆。本站词库按 cot–caught 合流，把 father、saw、law、thought、caught 标成 /ɑː/（thought /θɑːt/，caught 与 cot 都是 /kɑːt/）。部分美式口音仍区分 /ɑː/ 与 /ɔː/。", V(0.1, 0.1, 0)),
  "ʊ": vowel("短「乌」", "唇稍圆，肌肉松。", V(0.26, 0.76, 0.7)),
  "uː": vowel("长「乌」", "双唇收圆，肌肉紧。", V(0.1, 0.96, 1)),
  "ə": vowel("轻读的「厄」", "非重读、没有 r。又轻又短，唇形随前后音走。", V(0.46, 0.45, 0)),
  "ɚ": vowel("轻读、卷舌的「厄」", "同一个卷舌元音，用在非重读音节。teacher /ˈtiː.tʃɚ/ 的第二个音节也是它，不是单独的 /ə/。", V(0.5, 0.5, 0.2), undefined, true),
  "ɝː": vowel("重读、卷舌的「厄」", "重读的卷舌元音，和 /r/ 同一类舌位，舌尖不抵上齿龈，但仍然是一个元音。turn 是 /tɝːn/。", V(0.5, 0.55, 0.2), undefined, true),
  "i": vowel("词尾轻读的「衣」", "比 /iː/ 松，不要拉长。city、very、happy 词尾是这个音，不是 /ɪ/，也不是 /ə/。", V(0.95, 0.9, 0)),
  // diphthongs
  "eɪ": vowel("「埃—衣」", "从比 /e/ 更高、更紧的口型滑向 /ɪ/。滑不到位，就会听成单元音。", V(0.82, 0.5, 0), V(0.85, 0.8, 0)),
  "aɪ": vowel("「啊—衣」", "从张口滑向 /ɪ/。", V(0.6, 0.1, 0), V(0.85, 0.8, 0)),
  "ɔɪ": vowel("「哦—衣」", "从圆唇滑向 /ɪ/。", V(0.08, 0.5, 1), V(0.85, 0.8, 0)),
  "oʊ": vowel("「欧—乌」", "从圆唇中元音滑向 /ʊ/。", V(0.2, 0.6, 0.8), V(0.2, 0.85, 0.9)),
  "aʊ": vowel("「啊—乌」", "从张口滑向 /ʊ/。", V(0.6, 0.1, 0), V(0.25, 0.8, 0.8)),
  // vowel + r (US): glide from the vowel to the r-coloured position
  "ɑːr": vowel("「啊」后面有 r", "/ɑː/ 后面接 /r/。读成「卡」就丢了 r。", V(0.1, 0.1, 0), RHO, true),
  "ɔːr": vowel("圆唇「哦」加 r", "圆唇，后面接 /r/。不是 mar /mɑːr/。horse 是 /hɔːrs/，north 是 /nɔːrθ/。", V(0.06, 0.55, 1), RHO, true),
  "ɪr": vowel("「衣」接 r", "一个音节里的 /ɪ/ 接 /r/。不是先读完再另起一个音。", V(0.8, 0.78, 0), RHO, true),
  "er": vowel("「埃」接 r", "/e/ 接 /r/。care 是 /ker/。", V(0.82, 0.52, 0), RHO, true),
  "ʊr": vowel("「乌」接 r", "一个音节里的 /ʊ/ 接 /r/。sure 是 /ʃʊr/。", V(0.26, 0.76, 0.7), RHO, true),
  // consonants
  "p": cons("双唇清音", "清音，声带不振。词首要送气。", "bilabial", "plosive", 0),
  "b": cons("双唇浊音", "浊音，声带振。", "bilabial", "plosive", 1),
  "t": cons("舌尖清音", "词首要送气。两个元音之间、后面不重读时，常常变成闪音，不是这个音。", "alveolar", "plosive", 0),
  "d": cons("舌尖浊音", "浊音，声带振。", "alveolar", "plosive", 1),
  "tʃ": cons("「吃」", "先堵住再挤出，声带不振。", "postalveolar", "affricate", 0),
  "dʒ": cons("「句」的开头", "同一口型，声带振。字母 j 多半是这个音，不是 /j/。", "postalveolar", "affricate", 1),
  "k": cons("舌根清音", "词首要送气。s 后面（sky /skaɪ/）送气弱，接近浊音，但仍然是清音。", "velar", "plosive", 0),
  "ɡ": cons("舌根浊音", "浊音，声带振。go 是 /ɡoʊ/。", "velar", "plosive", 1),
  "f": cons("齿唇清音", "上齿轻碰下唇，气流从齿间挤出，声带不振。", "labiodental", "fricative", 0),
  "v": cons("齿唇浊音", "同一口型，声带振。", "labiodental", "fricative", 1),
  "θ": cons("咬舌清音", "舌尖轻放在上下齿之间。不是 /s/。", "dental", "fricative", 0),
  "ð": cons("咬舌浊音", "同一口型，声带振。不是 /d/。", "dental", "fricative", 1),
  "s": cons("嘶音，清", "舌尖靠近上齿龈，留一条缝，声带不振。", "alveolar", "fricative", 0),
  "z": cons("嘶音，浊", "同一口型，声带振。", "alveolar", "fricative", 1),
  "ʃ": cons("「师」，清音", "舌面抬向硬腭，嘴唇稍圆，声带不振。", "postalveolar", "fricative", 0),
  "ʒ": cons("舌面摩擦，浊音", "同一口型，声带振。", "postalveolar", "fricative", 1),
  "h": cons("一口气", "开口前送一口气，声带不振。", "glottal", "fricative", 0),
  "m": cons("双唇鼻音", "双唇闭上，气从鼻腔出。", "bilabial", "nasal", 1),
  "n": cons("舌尖鼻音", "舌尖抵上齿龈，气从鼻腔出。", "alveolar", "nasal", 1),
  "ŋ": cons("后鼻音", "舌根抵软腭，气从鼻腔出。词尾不要加 /ɡ/。", "velar", "nasal", 1),
  "l": cons("舌尖抵住", "舌尖抵上齿龈，气从舌头两侧出。词尾（feel、ball）舌根再抬高。", "alveolar", "lateral", 1),
  "r": cons("舌头不碰上齿龈", "舌尖不抵上齿龈。舌尖上翘，或舌面拱起、舌尖放下，都是这个音。不要用拼音 r 代替。", "postalveolar", "approximant", 1),
  "w": cons("双唇收圆", "双唇收圆，很快滑开。牙齿不碰唇。", "labialvelar", "approximant", 1),
  "j": cons("像「耶」的开头", "舌面抬向硬腭。yes 是 /jes/。字母 j 在 just /dʒʌst/ 里是 /dʒ/。", "palatal", "approximant", 1),
  "t̬": cons("轻轻弹一下", "拼写是 t，两个元音之间、后面不重读。不是词首的 /t/。", "alveolar", "flap", 1),
};
