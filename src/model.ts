import { buildMarkup, PART_NAMES, type PartName } from "./markup";
import { chinPaths, clamp, JAW_DEG, lipBridge, lowerLip, tonguePath, upperLip, VEL_DEG, VEL_PIVOT } from "./geometry";
import { DEFAULTS, type VocalTractParams } from "./params";

let counter = 0;

/** Pixels of extra hump height at `tongueSqueeze = 1`. */
const SQUEEZE_PX = 55;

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
  /** Create a model inside `host`. Same as `new VocalTract(host)`. */
  static create(host: HTMLElement): VocalTract {
    return new VocalTract(host);
  }

  readonly element: SVGSVGElement;
  private readonly parts: Record<PartName, SVGElement>;
  private params: VocalTractParams = { ...DEFAULTS };
  private clock = 0;
  private voiced: boolean | null = null;

  constructor(host: HTMLElement) {
    host.innerHTML = buildMarkup(`vt${++counter}`);
    const svg = host.querySelector("svg");
    if (!svg) throw new Error("vocal-tract-viz: could not create the SVG");
    this.element = svg;
    const parts = {} as Record<PartName, SVGElement>;
    for (const name of PART_NAMES) {
      const el = svg.querySelector<SVGElement>(`[data-part="${name}"]`);
      if (!el) throw new Error(`vocal-tract-viz: missing part "${name}"`);
      parts[name] = el;
    }
    this.parts = parts;
    this.reset();
  }

  /**
   * Apply parameters; anything you leave out keeps its last value.
   * `ms` is a running clock (milliseconds) that drives the small jitters:
   * airflow dashes, the vocal-fold buzz, the hiss marks.
   */
  set(patch: Partial<VocalTractParams>, ms?: number): this {
    this.params = { ...this.params, ...patch };
    if (ms !== undefined) this.clock = ms;
    this.draw();
    return this;
  }

  /** Every parameter back to {@link DEFAULTS}: the relaxed mouth. */
  reset(): this {
    this.params = { ...DEFAULTS };
    this.clock = 0;
    this.draw();
    return this;
  }

  /** A copy of the current parameters. */
  get(): VocalTractParams {
    return { ...this.params };
  }

  private attr(part: PartName, name: string, value: string | number): void {
    this.parts[part].setAttribute(name, String(value));
  }

  private draw(): void {
    const s = this.params;
    const clock = this.clock;

    // jaw: opening swings the front down about the hinge; the chin skin follows
    const jawDeg = -(s.jawOpen - DEFAULTS.jawOpen) * JAW_DEG;
    this.attr("jaw", "transform", `rotate(${round1(jawDeg)},740,470)`);
    const chin = chinPaths(jawDeg);
    this.attr("chinLine", "d", chin.line);
    this.attr("chinSkin", "d", chin.skin);

    // tongue and soft palate
    this.attr("tongue", "d", tonguePath(s.tongueFront, s.tongueHeight, s.tipLift, s.tipForward, SQUEEZE_PX * s.tongueSqueeze));
    this.attr("velum", "transform", `rotate(${round1(s.velumLower * VEL_DEG)},${VEL_PIVOT[0]},${VEL_PIVOT[1]})`);

    // lips: pressed together for p b m; drawn forward and together when rounded
    const close = clamp(s.lipClose, 0, 1);
    const bridge = lipBridge(jawDeg);
    this.attr("bridgeFill", "d", bridge.fill);
    this.attr("bridgeLine", "d", bridge.line);
    this.attr("bridge", "opacity", close.toFixed(2));
    const round = clamp(s.lipRound, 0, 1) * (1 - close);
    const tuck = clamp(s.lipTuck, 0, 1) * (1 - close);
    const rounding = round > 0.004 ? 1 : 0;
    const tucking = tuck > 0.004 ? 1 : 0;
    this.attr("upLip", "opacity", rounding);
    this.attr("lowLip", "opacity", rounding || tucking);
    if (rounding) {
      const up = upperLip(round);
      this.attr("upLipFill", "d", up.fill);
      this.attr("upLipLine", "d", up.line);
    }
    if (rounding || tucking) {
      const low = lowerLip(round, tuck);
      this.attr("lowLipFill", "d", low.fill);
      this.attr("lowLipLine", "d", low.line);
    }

    // closure, friction, release
    const [cx, cy] = s.contact;
    this.attr("closure", "cx", cx);
    this.attr("closure", "cy", cy);
    this.attr("burst", "cx", cx);
    this.attr("burst", "cy", cy);
    this.attr("closure", "opacity", clamp(s.closure, 0, 1).toFixed(2));
    this.attr("burst", "opacity", clamp(s.burst, 0, 1).toFixed(2));
    this.attr("burst", "r", round1(12 + s.burst * 42));
    this.attr("friction", "opacity", clamp(s.friction, 0, 1).toFixed(2));
    const hissShake = s.friction > 0.05 ? Math.sin(clock / 70) * 5 : 0;
    this.attr("friction", "transform", `translate(${round1(cx + 8 + hissShake)},${cy + 8}) scale(3)`);

    // airflow
    this.attr("airNasal", "opacity", clamp(s.flowNasal, 0, 1).toFixed(2));
    this.attr("airOral", "opacity", clamp(s.flowOral, 0, 1).toFixed(2));
    const dash = (-((clock / 17) % 32)).toFixed(1);
    this.attr("airOral", "stroke-dashoffset", dash);
    this.attr("airNasal", "stroke-dashoffset", dash);

    // vocal folds
    const voiced = s.voicing > 0.5;
    if (voiced) {
      this.attr("larynx", "transform", `translate(0,${(Math.sin(clock / 45) * 3.5).toFixed(2)})`);
      this.attr("folds", "fill", "#d8453a");
      this.attr("buzz", "opacity", (0.55 + Math.sin(clock / 45) * 0.35).toFixed(2));
    } else {
      this.attr("larynx", "transform", "translate(0,0)");
      this.attr("folds", "fill", "#c97b72");
      this.attr("buzz", "opacity", "0");
    }
    if (voiced !== this.voiced) {
      this.parts.voice.textContent = voiced ? "声带振动" : "声带不振";
      this.voiced = voiced;
    }
  }
}

const round1 = (v: number): number => Math.round(v * 10) / 10;
