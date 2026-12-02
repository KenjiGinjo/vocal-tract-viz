/* Front view of the mouth + audio, from VocalAce's static assets (demo/public/phonetics/sounds/<slug>/):
   mouth.svg (SMIL animation), mouth.mp3, mouth.json (visemes). Playback is Web Audio: HTMLAudio on iOS
   takes over Now Playing and `play()` from rAF is not a user gesture. */
import { slugOf } from "vocal-tract-viz/en-us";

interface Viseme {
  offsetMs: number;
  visemeId: number;
}
interface Meta {
  visemes: Viseme[];
  audioDurationMs: number;
}
interface Entry {
  src: string;
  svg: string;
  meta: Meta;
}

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext };

/** Folder of a chart sound's assets. */
export const soundBase = (sym: string): string => `phonetics/sounds/${slugOf(sym)}`;

/** Clip time `t` (ms) → Web Audio start `when` (ctx seconds) and buffer `offset`. */
export function audioCue(t: number, snd: number, rate: number, now: number): { when: number; offset: number } {
  const safeRate = rate > 0 ? rate : 1;
  if (t >= snd) return { when: now, offset: Math.max(0, (t - snd) / 1000) };
  return { when: now + (snd - t) / 1000 / safeRate, offset: 0 };
}

/** Azure's SVG starts its SMIL at ~0.5 s: pull it forward to `target` seconds (when the lips should start moving). */
function alignSvg(svg: string, target: number): string {
  let lead = Infinity;
  for (const m of svg.matchAll(/\bbegin="(\d+(?:\.\d+)?|\.\d+)s"/g)) lead = Math.min(lead, Number(m[1]));
  if (!Number.isFinite(lead) || lead <= 0 || Math.abs(lead - target) < 0.02) return svg;
  return svg.split(`begin="${lead}s"`).join(`begin="${Number(target.toFixed(4))}s"`);
}

/** The front view's grey face is recoloured to the side view's skin tones (src/markup.ts: tis, tis2). */
const SKIN: Record<string, string> = { front_face: "#f3dfd0", front_chin: "#e6c4ae", front_north: "#e6c4ae" };

export class Mouth {
  private entry: Entry | null = null;
  private svg: SVGSVGElement | null = null;
  private buffer: AudioBuffer | null = null;
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gen = 0;
  private loadId = 0;
  private readonly cache = new Map<string, Promise<Entry>>();
  private readonly waves = new Map<string, Promise<AudioBuffer | null>>();
  private _muted = false;
  private _rate = 1;

  /** Sound on/off (the front view still animates without it only while playing). */
  get muted(): boolean {
    return this._muted;
  }
  set muted(v: boolean) {
    this._muted = v;
    if (this.gain) this.gain.gain.value = v ? 0 : 1;
  }

  /** Audio speed (follows the 0.5× button); the pitch is kept. */
  get rate(): number {
    return this._rate;
  }
  set rate(v: number) {
    this._rate = v;
    if (this.source) this.source.playbackRate.value = v;
  }

  constructor(private readonly host: HTMLElement) {}

  /** The decoded mp3 in asset folder `src` (for drawing its waveform); null if it can't be fetched or decoded. */
  wave(src: string): Promise<AudioBuffer | null> {
    let p = this.waves.get(src);
    if (!p) {
      p = (async () => {
        try {
          const r = await fetch(`${src}/mouth.mp3`);
          if (!r.ok) return null;
          const ctx = new OfflineAudioContext(1, 1, 44100); // only used to decode: no sound, no autoplay rules
          return await ctx.decodeAudioData((await r.arrayBuffer()).slice(0));
        } catch {
          return null;
        }
      })();
      this.waves.set(src, p);
    }
    return p;
  }

  private fetchEntry(src: string): Promise<Entry> {
    let p = this.cache.get(src);
    if (!p) {
      p = (async () => {
        const [svg, json] = await Promise.all([
          fetch(`${src}/mouth.svg`).then(r => { if (!r.ok) throw new Error(src); return r.text(); }),
          fetch(`${src}/mouth.json`).then(r => { if (!r.ok) throw new Error(src); return r.json() as Promise<Meta>; }),
        ]);
        return { src, svg, meta: json };
      })();
      p.catch(() => this.cache.delete(src));
      this.cache.set(src, p);
    }
    return p;
  }

  private context(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext;
      if (!Ctor) throw new Error("AudioContext unsupported");
      this.ctx = new Ctor();
      this.gain = this.ctx.createGain();
      this.gain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Call synchronously inside the tap. */
  arm(): void {
    try {
      const ctx = this.context();
      if (ctx.state === "suspended") void ctx.resume();
    } catch { /* unsupported */ }
  }

  private stopSource(): void {
    const node = this.source;
    this.source = null;
    if (!node) return;
    try { node.stop(); } catch { /* already stopped */ }
    node.disconnect();
  }

  private mount(svgXml: string): void {
    const doc = new DOMParser().parseFromString(svgXml, "image/svg+xml");
    const root = doc.documentElement;
    if (doc.querySelector("parsererror") || root.localName.toLowerCase() !== "svg") throw new Error("bad svg");
    root.querySelectorAll("script").forEach(s => s.remove());
    const svg = document.importNode(root, true) as unknown as SVGSVGElement;
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet"); // the whole face, centred in the pane
    svg.style.display = "block";
    for (const [id, fill] of Object.entries(SKIN)) svg.querySelector(`#${id}`)?.setAttribute("fill", fill);
    this.host.replaceChildren(svg);
    this.svg = svg;
    this.freeze();
  }

  private freeze(): void {
    try {
      this.svg?.pauseAnimations();
      this.svg?.setCurrentTime(0);
    } catch { /* SMIL unsupported */ }
  }

  /** Show the mouth of the assets in folder `src` at rest. `onsetMs` is when speech really starts in the mp3 (the lips lead it a little).
   *  Resolves when it is ready; false if the assets are missing. */
  async load(src: string, onsetMs = 100): Promise<boolean> {
    this.stop();
    const id = ++this.loadId;
    this.entry = null;
    this.buffer = null;
    try {
      const e = await this.fetchEntry(src);
      if (id !== this.loadId) return false;
      this.entry = e;
      this.mount(alignSvg(e.svg, Math.max(0, onsetMs - 60) / 1000));
      return true;
    } catch {
      if (id === this.loadId) this.host.replaceChildren();
      return false;
    }
  }

  /** True when the current sound's mp3 is decoded. */
  isAudioReady(): boolean {
    return this.buffer != null;
  }

  /** Resolves true once the current sound's mp3 is decoded; false if it can't be fetched. */
  async audioReady(): Promise<boolean> {
    const src = this.entry?.src;
    if (!src) return false;
    this.buffer = await this.wave(src);
    return this.buffer != null;
  }

  /** Schedule the buffer from clip time `t` (ms). Resolves after the start is queued. */
  async cue(t: number, snd: number): Promise<boolean> {
    this.stopSource();
    const buf = this.buffer;
    if (!buf) return false;
    const id = ++this.gen;
    try {
      const ctx = this.context();
      if (this.gain) this.gain.gain.value = this._muted ? 0 : 1;
      await ctx.resume();
      if (id !== this.gen) return false;
      const { when, offset } = audioCue(t, snd, this._rate, ctx.currentTime);
      if (offset >= buf.duration) return false;
      const node = ctx.createBufferSource();
      node.buffer = buf;
      node.playbackRate.value = this._rate;
      node.connect(this.gain!);
      node.start(Math.max(when, ctx.currentTime), Math.min(offset, buf.duration - 0.001));
      this.source = node;
      node.addEventListener("ended", () => { if (this.source === node) this.source = null; });
      return true;
    } catch {
      return false;
    }
  }

  /** Show the mouth at `sec` of the sound (the SVG's own clock). */
  seek(sec: number): void {
    if (!this.svg) return;
    try { this.svg.setCurrentTime(Math.max(0, sec)); } catch { /* ignore */ }
  }

  /** Stop the sound but keep the mouth where it is. */
  pause(): void {
    this.gen++;
    this.stopSource();
  }

  /** Stop the sound and put the mouth back at its first frame. */
  stop(): void {
    this.pause();
    this.freeze();
  }

  clear(): void {
    this.loadId++;
    this.stop();
    this.entry = null;
    this.buffer = null;
    this.svg = null;
    this.host.replaceChildren();
  }
}
