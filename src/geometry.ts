/* Pure geometry: every function here turns numbers into SVG path strings.
   Nothing touches the DOM. */
import type { Point } from "./params";

export const JAW_HINGE: Point = [740, 470];
/** Degrees of jaw swing per unit of `jawOpen`. */
export const JAW_DEG = 10;
export const VEL_PIVOT: Point = [590, 300];
/** Soft-palate swing, in degrees, when fully lowered. */
export const VEL_DEG = 36;

export const CHIN_J: Point = [330, 834];
export const CHIN_C1: Point = [380, 836];
export const CHIN_T: Point = [420, 700];
export const CHIN_T2: Point = [360, 760];
export const CHIN_A =
  "M245,492 C230,486 192,484 174,500 C160,516 166,548 176,575 C190,612 196,660 200,700 C204,760 212,792 224,812 C236,826 270,830 330,834";
export const TONGUE_BOTTOM =
  "C650,731 590,716 540,712 C480,712 430,726 380,745 C377,725 376,700 372,680 C368,650 366,625 360,595 C357,575 356,560 355,548";
export const WALL_FRONT =
  "C636,1020 622,985 628,955 C638,915 672,872 706,832 C728,806 745,788 752,772";
export const VELUM_SHAPE =
  "M585,298 L665,262 L675,262 C740,262 782,285 797,340 L797,400 C790,412 778,416 772,412 C758,385 750,347 730,332 C700,316 640,310 590,303 Z";

/** Airflow centre-lines: up from the larynx, then out of the mouth or through the nose. */
const AIR_COMMON =
  "M 700,1045 C 698,990 690,930 705,880 C 722,835 782,815 786,745 C 790,650 792,560 780,480";
export const AIR_ORAL =
  AIR_COMMON +
  " C 765,400 700,350 620,342 C 520,335 400,345 320,385 C 285,405 250,445 200,452 L 105,452";
export const AIR_NASAL =
  AIR_COMMON +
  " C 782,440 790,400 788,360 C 786,320 770,285 735,262 C 690,240 600,205 480,205 C 330,205 200,215 118,212";

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const n1 = (v: number): number => Math.round(v * 10) / 10;
export const pt = (p: Point): string => `${n1(p[0])},${n1(p[1])}`;
const smoothstep = (x: number): number => {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};

/** Rotate a point about the jaw hinge. */
export function rotJaw(p: Point, deg: number): Point {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  const x = p[0] - JAW_HINGE[0];
  const y = p[1] - JAW_HINGE[1];
  return [JAW_HINGE[0] + x * c - y * s, JAW_HINGE[1] + x * s + y * c];
}

type Bezier = readonly [Point, Point, Point, Point];

function bez(s: Bezier, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0],
    a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1],
  ];
}

/** Catmull-Rom through every point, written as cubic Béziers: smooth, never overshooting. */
export function smooth(P: readonly Point[]): string {
  let d = "";
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(i - 1, 0)];
    const p1 = P[i];
    const p2 = P[i + 1];
    const p3 = P[Math.min(i + 2, P.length - 1)];
    d +=
      " C " +
      pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) +
      " " +
      pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) +
      " " +
      pt(p2);
  }
  return d;
}

/* ---- tongue, in the jaw's own frame ----
   The bottom and the front face stay put; the top line moves:
     hump (front..back, low..high) rises toward the palate
     tipLift     the front lifts and the tip points up toward the ridge behind the teeth
     tipForward  the tip is pushed forward onto the back of the upper teeth
     squeeze     added hump height when the tongue seals or narrows the airway */
const TONGUE_TIP: Point = [318, 468];
const TONGUE_END: Point = [715, 745];
const TONGUE_TOP: readonly Point[] = [
  [352, 437], [420, 409], [480, 402], [560, 410], [640, 431],
  [700, 470], [740, 520], [758, 590], [757, 660], [740, 715],
];
const TIP_WEIGHT = [0.55, 0.2, 0.05, 0, 0, 0, 0, 0, 0, 0] as const;

export function tonguePath(
  front: number,
  height: number,
  tipLift: number,
  tipForward: number,
  squeeze: number,
): string {
  const cx = lerp(640, 400, front);
  const rise = 110 * (height - 0.4) + squeeze;
  const lift = 76 * tipLift - 10 * tipForward;
  const fwd = 28 * tipLift + 112 * tipForward; // at 1 the tip reaches out between the teeth
  const back = clamp((0.45 - front) * 50, -12, 30) * (1 - tipLift); // back vowels draw the tip back
  const tip: Point = [TONGUE_TIP[0] - fwd + back, TONGUE_TIP[1] - lift];
  const P: Point[] = [tip];
  TONGUE_TOP.forEach((p, i) => {
    const g = Math.exp(-Math.pow((p[0] - cx) / 120, 2));
    const nearTip = clamp((p[0] - 318) / 140, 0, 1);
    const nearBase = clamp(1 - (p[1] - 540) / 180, 0, 1);
    P.push([p[0] - fwd * TIP_WEIGHT[i], p[1] - lift * TIP_WEIGHT[i] - rise * g * nearTip * nearBase]);
  });
  P.push(TONGUE_END);
  return `M ${pt(tip)}${smooth(P)} ${TONGUE_BOTTOM} C 354,534 ${pt([tip[0] + 17, tip[1] + 32])} ${pt(tip)} Z`;
}

/* ---- lips ----
   Each lip is its own outline, sampled from the drawn curve and rebuilt every frame.
   Rounding draws the front of the lip forward (the end by the teeth stays put) and brings
   the two lips together, so the lip stretches out like a spout and keeps its thickness. */
const UP_CURVE: readonly Bezier[] = [
  [[130, 235], [142, 268], [132, 305], [112, 336]],
  [[112, 336], [98, 360], [100, 388], [124, 402]],
  [[124, 402], [152, 412], [188, 404], [212, 388]],
];
const UP_SAMPLES: readonly Point[] = (
  [[0, 0.65], [0, 1], [1, 0.35], [1, 0.7], [1, 1], [2, 0.35], [2, 0.7], [2, 1]] as const
).map(([seg, t]) => bez(UP_CURVE[seg], t));

/** Pixels the lower lip rises at `lipTuck = 1`. */
const TUCK_PX = 26;

const LOW_CURVE: readonly Bezier[] = [
  [[176, 575], [166, 548], [160, 516], [174, 500]],
  [[174, 500], [192, 484], [230, 486], [245, 492]],
];
const LOW_SAMPLES: readonly Point[] = (
  [[0, 0], [0, 0.35], [0, 0.7], [0, 1], [1, 0.4], [1, 0.75], [1, 1]] as const
).map(([seg, t]) => bez(LOW_CURVE[seg], t));

export interface LipShape {
  /** Open outline, for the stroke. */
  line: string;
  /** Closed shape, for the fill. */
  fill: string;
}

export function upperLip(round: number): LipShape {
  const P = UP_SAMPLES.map((p, i): Point => {
    // the start joins the face and stays put; the front moves most; the end by the teeth stays put
    const w = i === 0 ? 0 : i <= 4 ? smoothstep((p[1] - 300) / 90) : clamp((212 - p[0]) / 88, 0, 1);
    const down = smoothstep((p[1] - 350) / 50);
    return [p[0] - 40 * round * w, p[1] + 12 * round * w * down];
  });
  const line = `M ${pt(P[0])}${smooth(P)}`;
  return { line, fill: `${line} L 226,368 C 196,352 150,332 ${pt(P[0])} Z` };
}

/** `tuck` draws the whole top edge of the lip up (and a little back) so it rests against the upper teeth. */
export function lowerLip(round: number, tuck = 0): LipShape {
  const P = LOW_SAMPLES.map((p, i): Point => {
    const w = i === 0 ? 0 : i <= 3 ? smoothstep((575 - p[1]) / 45) : clamp((245 - p[0]) / 71, 0, 1);
    const t = i === 0 ? 0 : i <= 3 ? smoothstep((575 - p[1]) / 70) : 1;
    return [p[0] - 36 * round * w + 8 * tuck * t, p[1] - 14 * round * w - TUCK_PX * tuck * t];
  });
  const line = `M ${pt(P[0])}${smooth(P)}`;
  return { line, fill: `${line} C 245,505 252,520 262,538 C 240,540 214,548 184,566 Z` };
}

/** Lips pressed together (p b m): fills the gap between the two lips. */
export function lipBridge(jawDeg: number): { fill: string; line: string } {
  const lowFront = rotJaw([174, 500], jawDeg);
  const lowBack = rotJaw([245, 492], jawDeg);
  const front = `M124,402 C112,430 118,470 ${pt(lowFront)}`;
  return {
    fill: `${front} L ${pt(lowBack)} L212,388 C188,404 152,412 124,402 Z`,
    line: front,
  };
}

/** The line and the skin under the chin, redrawn each frame so they stay joined to the neck. */
export function chinPaths(jawDeg: number): { line: string; skin: string } {
  const J = rotJaw(CHIN_J, jawDeg);
  const C1 = rotJaw(CHIN_C1, jawDeg);
  const T = rotJaw(CHIN_T, jawDeg);
  const T2 = rotJaw(CHIN_T2, jawDeg);
  const under = `C ${pt(C1)} 420,840 450,852`;
  return {
    line: `M ${pt(J)} ${under}`,
    skin: `M ${pt(J)} ${under} L 600,640 L ${pt(T)} L ${pt(T2)} Z`,
  };
}
