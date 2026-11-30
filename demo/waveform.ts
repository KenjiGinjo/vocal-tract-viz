/* The waveform is the scrubber: click or drag to seek, arrow keys to nudge.
   Each column asks the track which stretch of the audio it covers and shows the loudest sample there. */
import { clamp } from "./dom";

const BAR_W = 3;
const BAR_GAP = 2;
const KNOB_R = 7;

export interface WaveTrack {
  /** Bar position (0..1) → time (ms) in the sound's timeline. */
  timeOf(p: number): number;
  /** Timeline position (ms) where the audio starts. */
  offsetMs: number;
}

export class Waveform {
  private readonly g: CanvasRenderingContext2D;
  private track: WaveTrack | null = null;
  private buf: AudioBuffer | null = null;
  private peaks: Float32Array | null = null;
  private p = 0;
  private accent = "#2563eb";
  private line = "#cbd5e1";
  private surface = "#ffffff";

  /** `onSeek(p)` fires while the user drags over the wave; `canSeek` gates it. */
  constructor(
    private readonly el: HTMLCanvasElement,
    private readonly canSeek: () => boolean,
    private readonly onSeek: (p: number) => void,
  ) {
    const g = el.getContext("2d");
    if (!g) throw new Error("canvas 2d unavailable");
    this.g = g;
    this.refreshColors();
    new ResizeObserver(() => {
      this.refreshColors();
      this.computePeaks();
      this.paint(this.p);
    }).observe(el);
    // the palette follows the system theme: re-read the colours when it flips
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      this.refreshColors();
      this.paint(this.p);
    });
    this.bindPointer();
  }

  /** A new sound: its time map, and no audio yet (bars stay flat until `setBuffer`). */
  setTrack(track: WaveTrack | null): void {
    this.track = track;
    this.buf = null;
    this.computePeaks();
  }

  setBuffer(buf: AudioBuffer | null): void {
    this.buf = buf;
    this.computePeaks();
    this.paint(this.p);
  }

  /** Draw with the playhead at `p` (0..1). */
  paint(p: number): void {
    this.p = p;
    const { el, g } = this;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      this.computePeaks();
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const mid = h / 2;
    const n = this.peaks?.length ?? this.columns(w);
    for (let i = 0; i < n; i++) {
      const x = i * (BAR_W + BAR_GAP);
      const amp = Math.max(BAR_W, (this.peaks?.[i] ?? 0) * (h - 6));
      g.fillStyle = (x + BAR_W / 2) / w <= p ? this.accent : this.line;
      g.beginPath();
      g.roundRect(x, mid - amp / 2, BAR_W, amp, BAR_W / 2);
      g.fill();
    }
    if (this.canSeek()) {
      // the playhead: a thin line with a round knob, kept inside the canvas at both ends
      const x = clamp(Math.round(p * w), KNOB_R + 1, w - KNOB_R - 1);
      g.fillStyle = this.accent;
      g.fillRect(x - 1, 0, 2, h);
      g.beginPath();
      g.arc(x, mid, KNOB_R, 0, Math.PI * 2);
      g.fillStyle = this.surface;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = this.accent;
      g.stroke();
    }
    const now = String(Math.round(p * 100));
    if (el.getAttribute("aria-valuenow") !== now) el.setAttribute("aria-valuenow", now);
  }

  private columns(width: number): number {
    return Math.floor((width + BAR_GAP) / (BAR_W + BAR_GAP));
  }

  private refreshColors(): void {
    const css = getComputedStyle(this.el);
    this.accent = css.getPropertyValue("--accent").trim() || "#2563eb";
    this.line = css.getPropertyValue("--line").trim() || "#cbd5e1";
    this.surface = css.getPropertyValue("--surface").trim() || "#ffffff";
  }

  private computePeaks(): void {
    const n = this.columns(this.el.clientWidth);
    const { buf, track } = this;
    if (!buf || !track || n < 1) {
      this.peaks = null;
      return;
    }
    const data = buf.getChannelData(0);
    const sr = buf.sampleRate;
    const peaks = new Float32Array(n);
    let max = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.floor(((track.timeOf(i / n) - track.offsetMs) / 1000) * sr);
      const b = Math.ceil(((track.timeOf((i + 1) / n) - track.offsetMs) / 1000) * sr);
      let m = 0;
      for (let s = Math.max(0, a); s < Math.min(data.length, b); s++) {
        const v = Math.abs(data[s]);
        if (v > m) m = v;
      }
      peaks[i] = m;
      if (m > max) max = m;
    }
    if (max > 0) for (let i = 0; i < n; i++) peaks[i] = Math.sqrt(peaks[i] / max); // sqrt: quiet parts stay visible
    this.peaks = peaks;
  }

  private bindPointer(): void {
    const { el } = this;
    let drag = false;
    const seek = (e: PointerEvent): void => {
      const r = el.getBoundingClientRect();
      this.onSeek((e.clientX - r.left) / r.width);
    };
    el.addEventListener("pointerdown", e => {
      if (!this.canSeek()) return;
      drag = true;
      el.setPointerCapture(e.pointerId);
      seek(e);
    });
    el.addEventListener("pointermove", e => drag && seek(e));
    el.addEventListener("keydown", e => {
      const step = e.key === "ArrowRight" ? 0.02 : e.key === "ArrowLeft" ? -0.02 : 0;
      if (!step || !this.canSeek()) return;
      e.preventDefault();
      this.onSeek(clamp(this.p + step, 0, 1));
    });
    el.addEventListener("pointerup", () => (drag = false));
    el.addEventListener("pointercancel", () => (drag = false));
  }
}
