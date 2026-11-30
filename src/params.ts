/** A point in the model's own coordinate space (an 836 × 1060 canvas, head facing left). */
export type Point = readonly [x: number, y: number];

/** Where on the mouth a closure, friction or release is drawn. */
export type Place =
  | "bilabial"
  | "labiodental"
  | "dental"
  | "alveolar"
  | "postalveolar"
  | "palatal"
  | "velar"
  | "glottal"
  | "labialvelar";

/**
 * One number per moving part. The model knows nothing about sounds: describe the
 * position of each organ and it draws the head.
 */
export interface VocalTractParams {
  /** Hump of the tongue. 0 = pulled back, 1 = pushed forward. */
  tongueFront: number;
  /** Hump height. 0 = flat on the floor of the mouth, 1 = close to the palate. */
  tongueHeight: number;
  /** The tongue front lifts and its tip points up to the ridge behind the teeth. 0..1 */
  tipLift: number;
  /** The tip pushes forward, from the back of the upper teeth (low) out between the teeth (1), as in /θ ð/. 0..1 */
  tipForward: number;
  /** Extra lift of the hump, to seal or narrow the airway at its place. 0..1 */
  tongueSqueeze: number;
  /** Jaw. 0 = closed, 1 = wide open; 0.3 is the relaxed default. */
  jawOpen: number;
  /** Lips pushed forward and drawn together, as in /u/. 0..1 */
  lipRound: number;
  /** Lips pressed together, as in /p b m/. 0..1 */
  lipClose: number;
  /** The lower lip is drawn up against the edge of the upper teeth, as in /f v/. 0..1 */
  lipTuck: number;
  /** Soft palate. 0 = raised, sealing the nose; 1 = lowered, nose open. */
  velumLower: number;
  /** Vocal folds vibrating (above 0.5 they shake and a buzz appears). 0..1 */
  voicing: number;
  /** Visibility of the airflow arrow out of the mouth. 0..1 */
  flowOral: number;
  /** Visibility of the airflow arrow out of the nose. 0..1 */
  flowNasal: number;
  /** A red dot at `contact`: the organs are touching. 0..1 */
  closure: number;
  /** Hiss marks at `contact`: air squeezes through a narrow gap. 0..1 */
  friction: number;
  /** A ring at `contact`: the release of a stop. 0..1 */
  burst: number;
  /** Where closure / friction / burst are drawn. See {@link CONTACT}. */
  contact: Point;
}

/** The relaxed mouth. */
export const DEFAULTS: Readonly<VocalTractParams> = Object.freeze({
  tongueFront: 0.45,
  tongueHeight: 0.4,
  tipLift: 0.05,
  tipForward: 0,
  tongueSqueeze: 0,
  jawOpen: 0.3,
  lipRound: 0,
  lipClose: 0,
  lipTuck: 0,
  velumLower: 0,
  voicing: 0,
  flowOral: 0,
  flowNasal: 0,
  closure: 0,
  friction: 0,
  burst: 0,
  contact: [0, 0] as Point,
});

/** Where each place of articulation touches, in the model's own coordinates. */
export const CONTACT: Readonly<Record<Place, Point>> = Object.freeze({
  bilabial: [160, 445],
  labiodental: [208, 446],
  dental: [226, 456],
  alveolar: [275, 398],
  postalveolar: [320, 368],
  palatal: [420, 330],
  velar: [620, 328],
  glottal: [665, 938],
  labialvelar: [160, 445],
});
