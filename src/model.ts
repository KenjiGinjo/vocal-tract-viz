import { buildMarkup, DEFAULT_LABELS, PART_NAMES, type Labels, type PartName } from "./markup";
import { chinPaths, clamp, JAW_DEG, JAW_HINGE, lipBridge, lowerLip, tonguePath, upperLip, VEL_DEG, VEL_PIVOT } from "./geometry";
import { DEFAULTS, type Point, type VocalTractParams } from "./params";

export interface VocalTractOptions {
  /** Captions on the diagram. Omitted ones keep their default; `false` (or an empty string) hides them. */
  labels?: Partial<Labels> | false;
}

/** Pixels of extra hump height at `tongueSqueeze = 1`. */
const SQUEEZE_PX = 55;
/** Below this much rounding / tucking the lip outlines are not drawn at all. */
const LIP_EPSILON = 0.004;
const FOLDS_VOICED = "#d8453a";
const FOLDS_RELAXED = "#c97b72";

let instances = 0;

const round1 = (v: number): number => Math.round(v * 10) / 10;
const same = (a: Point, b: Point): boolean => a[0] === b[0] && a[1] === b[1];

/** Remembers the last result; calls with the same arguments cost nothing. */
function memo<A extends readonly unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  let last: { args: A; result: R } | undefined;
  return (...args: A): R => {
    if (last && last.args.every((a, i) => a === args[i])) return last.result;
    const result = fn(...args);
    last = { args, result };
    return result;
  };
}

/**
 * A mid-sagittal head (facing left). Give it a number for each moving part and it draws.
 *
 * ```ts
 * const vt = new VocalTract(document.querySelector("#diagram")!);
 * vt.set({ tongueFront: 0.9, tongueHeight: 0.6, tipLift: 1, jawOpen: 0.26 });
 * vt.reset();
 * ```
 */
export class VocalTract {
  readonly element: SVGSVGElement;
  private readonly parts: Record<PartName, SVGElement>;
  /** What was last written to each attribute: a repeated value never touches the DOM. */
  private readonly written: Record<PartName, Record<string, string>>;
  private params: VocalTractParams = cloneParams(DEFAULTS);
  private clock = 0;
  private destroyed = false;

  // geometry that depends on few inputs is rebuilt only when they change
  private readonly chin = memo(chinPaths);
  private readonly bridge = memo(lipBridge);
  private readonly tongue = memo(tonguePath);
  private readonly upper = memo(upperLip);
  private readonly lower = memo(lowerLip);

  constructor(host: HTMLElement, options: VocalTractOptions = {}) {
    const labels: Labels = options.labels === false
      ? { tongue: "", velum: "", nasalCavity: "", vocalFolds: "" }
      : { ...DEFAULT_LABELS, ...options.labels };
    host.innerHTML = buildMarkup(`vt${++instances}`, labels);
    const svg = host.querySelector("svg");
    if (!svg) throw new Error("vocal-tract-viz: could not create the SVG");
    this.element = svg;
    const parts = {} as Record<PartName, SVGElement>;
    const written = {} as Record<PartName, Record<string, string>>;
    for (const name of PART_NAMES) {
      const el = svg.querySelector<SVGElement>(`[data-part="${name}"]`);
      if (!el) throw new Error(`vocal-tract-viz: missing part "${name}"`);
      parts[name] = el;
      written[name] = {};
    }
    this.parts = parts;
    this.written = written;
    this.reset();
  }

  /**
   * Apply parameters; anything you leave out keeps its last value.
   * `ms` is a running clock (milliseconds) that drives the small jitters:
   * airflow dashes, the vocal-fold buzz, the hiss marks.
   */
  set(patch: Partial<VocalTractParams>, ms?: number): this {
    if (this.destroyed) return this;
    const posed = this.apply(patch);
    if (ms !== undefined) this.clock = ms;
    if (posed) this.drawPose();
    this.drawMotion();
    return this;
  }

  /** Every parameter back to {@link DEFAULTS}: the relaxed mouth. */
  reset(): this {
    if (this.destroyed) return this;
    this.params = cloneParams(DEFAULTS);
    this.clock = 0;
    this.drawPose();
    this.drawMotion();
    return this;
  }

  /** A copy of the current parameters. */
  get(): VocalTractParams {
    return cloneParams(this.params);
  }

  /** Remove the diagram from its host. The instance is unusable afterwards. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.element.remove();
  }

  /** Merge `patch` into the current parameters; true if anything that affects the pose changed. */
  private apply(patch: Partial<VocalTractParams>): boolean {
    const cur = this.params;
    let changed = false;
    for (const key of Object.keys(patch) as (keyof VocalTractParams)[]) {
      const value = patch[key];
      if (value === undefined) continue;
      if (key === "contact") {
        const c = value as Point;
        if (!same(cur.contact, c)) {
          cur.contact = [c[0], c[1]];
          changed = true;
        }
      } else if (cur[key] !== value) {
        (cur as unknown as Record<string, number>)[key] = value as number;
        changed = true;
      }
    }
    return changed;
  }

  private attr(part: PartName, name: string, value: string | number): void {
    const v = String(value);
    const cache = this.written[part];
    if (cache[name] === v) return;
    cache[name] = v;
    this.parts[part].setAttribute(name, v);
  }

  /** Everything that follows from the parameters alone. */
  private drawPose(): void {
    const s = this.params;
    const jawDeg = -(s.jawOpen - DEFAULTS.jawOpen) * JAW_DEG;
    this.drawJaw(jawDeg);
    this.drawTongue(s);
    this.drawLips(s, jawDeg);
    this.drawMarks(s);
    this.attr("airNasal", "opacity", clamp(s.flowNasal, 0, 1).toFixed(2));
    this.attr("airOral", "opacity", clamp(s.flowOral, 0, 1).toFixed(2));
  }

  /** The small jitters: they change with the clock even while the pose holds still. */
  private drawMotion(): void {
    const s = this.params;
    const clock = this.clock;

    // hiss marks shake sideways while there is friction
    const [cx, cy] = s.contact;
    const hissShake = s.friction > 0.05 ? Math.sin(clock / 70) * 5 : 0;
    this.attr("friction", "transform", `translate(${round1(cx + 8 + hissShake)},${cy + 8}) scale(3)`);

    // airflow dashes crawl along the centre-lines
    const dash = (-((clock / 17) % 32)).toFixed(1);
    this.attr("airOral", "stroke-dashoffset", dash);
    this.attr("airNasal", "stroke-dashoffset", dash);

    // vocal folds
    if (s.voicing > 0.5) {
      const wave = Math.sin(clock / 45);
      this.attr("larynx", "transform", `translate(0,${(wave * 3.5).toFixed(2)})`);
      this.attr("folds", "fill", FOLDS_VOICED);
      this.attr("buzz", "opacity", (0.55 + wave * 0.35).toFixed(2));
    } else {
      this.attr("larynx", "transform", "translate(0,0)");
      this.attr("folds", "fill", FOLDS_RELAXED);
      this.attr("buzz", "opacity", "0");
    }
  }

  /** Opening swings the front of the jaw down about the hinge; the chin skin follows. */
  private drawJaw(jawDeg: number): void {
    this.attr("jaw", "transform", `rotate(${round1(jawDeg)},${JAW_HINGE[0]},${JAW_HINGE[1]})`);
    const chin = this.chin(jawDeg);
    this.attr("chinLine", "d", chin.line);
    this.attr("chinSkin", "d", chin.skin);
  }

  private drawTongue(s: VocalTractParams): void {
    this.attr("tongue", "d", this.tongue(s.tongueFront, s.tongueHeight, s.tipLift, s.tipForward, SQUEEZE_PX * s.tongueSqueeze));
    this.attr("velum", "transform", `rotate(${round1(s.velumLower * VEL_DEG)},${VEL_PIVOT[0]},${VEL_PIVOT[1]})`);
    this.attr("velumTop", "opacity", clamp(s.velumLower * 3, 0, 1).toFixed(2));
  }

  /** Lips pressed together for p b m; drawn forward and together when rounded; the lower one tucked for f v. */
  private drawLips(s: VocalTractParams, jawDeg: number): void {
    const close = clamp(s.lipClose, 0, 1);
    const bridge = this.bridge(jawDeg);
    this.attr("bridgeFill", "d", bridge.fill);
    this.attr("bridgeLine", "d", bridge.line);
    this.attr("bridge", "opacity", close.toFixed(2));

    const round = clamp(s.lipRound, 0, 1) * (1 - close);
    const tuck = clamp(s.lipTuck, 0, 1) * (1 - close);
    const rounding = round > LIP_EPSILON;
    const tucking = tuck > LIP_EPSILON;
    this.attr("upLip", "opacity", rounding ? 1 : 0);
    this.attr("lowLip", "opacity", rounding || tucking ? 1 : 0);
    if (rounding) {
      const up = this.upper(round);
      this.attr("upLipFill", "d", up.fill);
      this.attr("upLipLine", "d", up.line);
    }
    if (rounding || tucking) {
      const low = this.lower(round, tuck);
      this.attr("lowLipFill", "d", low.fill);
      this.attr("lowLipLine", "d", low.line);
    }
  }

  /** Closure (touching), friction (hissing), burst (released) at the contact point. */
  private drawMarks(s: VocalTractParams): void {
    const [cx, cy] = s.contact;
    this.attr("closure", "cx", cx);
    this.attr("closure", "cy", cy);
    this.attr("burst", "cx", cx);
    this.attr("burst", "cy", cy);
    this.attr("closure", "opacity", clamp(s.closure, 0, 1).toFixed(2));
    this.attr("burst", "opacity", clamp(s.burst, 0, 1).toFixed(2));
    this.attr("burst", "r", round1(12 + s.burst * 42));
    this.attr("friction", "opacity", clamp(s.friction, 0, 1).toFixed(2));
  }
}

function cloneParams(p: Readonly<VocalTractParams>): VocalTractParams {
  return { ...p, contact: [p.contact[0], p.contact[1]] };
}
