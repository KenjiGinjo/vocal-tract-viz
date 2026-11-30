/* Front view of the mouth + audio, from VocalAce's static assets (demo/public/phonetics/sounds/<slug>/):
   mouth.svg (SMIL animation), mouth.mp3, mouth.json (visemes). The SVG's own clock is driven by the audio's. */

interface Viseme {
  offsetMs: number;
  visemeId: number;
}
interface Meta {
  visemes: Viseme[];
  audioDurationMs: number;
}
interface Entry {
  svg: string;
  meta: Meta;
  audio: HTMLAudioElement;
}

/* ---- IPA → asset folder (same rules as VocalAce's `ipaToSlug`) ---- */
const SEQUENCES: [string, string][] = [
  ["ɑːr", "ar-open-long"], ["ɔːr", "or-round-long"], ["ɝː", "er-stressed-long"], ["ɑː", "a-open-long"],
  ["iː", "i-long"], ["uː", "u-long"], ["eɪ", "ay"], ["aɪ", "a-eye"], ["ɔɪ", "oi"], ["aʊ", "a-ow"], ["oʊ", "o-oh"],
  ["ɪr", "i-short-r"], ["ʊr", "u-shortr"], ["tʃ", "ch"], ["dʒ", "j-consonant"], ["t̬", "t-flap"],
];
const CHARS: Record<string, string> = {
  ɪ: "i-short", æ: "ae", ʊ: "u-short", ʌ: "uh", ə: "schwa", ɝ: "er-stressed", ɚ: "er-unstressed",
  ɑ: "a-open", ɔ: "aw", ʃ: "sh", ʒ: "zh", θ: "th-voiceless", ð: "th-voiced", ŋ: "ng", ɡ: "g",
};

export function slugOf(sym: string): string {
  let s = sym;
  for (const [from, to] of SEQUENCES) s = s.split(from).join(to);
  let out = "";
  for (const ch of s) out += CHARS[ch] ?? (/[a-z0-9-]/i.test(ch) ? ch.toLowerCase() : "-");
  return out.replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase();
}

/** Folder of a chart sound's assets. */
export const soundBase = (sym: string): string => `phonetics/sounds/${slugOf(sym)}`;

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
  private raf = 0;
  private gen = 0;
  /** True while the audio clock drives the front mouth (seek() then stays out of the way). */
  private driving = false;
  private loadId = 0;
  private readonly cache = new Map<string, Promise<Entry>>();
  /** Sound on/off (the front view still animates without it only while playing). */
  muted = false;
  /** Audio speed (follows the 0.5× button); the pitch is kept. */
  get rate(): number {
    return this._rate;
  }
  set rate(v: number) {
    this._rate = v;
    if (this.entry) this.entry.audio.playbackRate = v; // also mid-playback, so sound and animation stay together
  }
  private _rate = 1;

  constructor(private readonly host: HTMLElement) {}

  private readonly waves = new Map<string, Promise<AudioBuffer | null>>();

  /** The decoded mp3 in asset folder `src` (for drawing its waveform); null if it can't be fetched or decoded. */
  wave(src: string): Promise<AudioBuffer | null> {
    let p = this.waves.get(src);
    if (!p) {
      p = (async () => {
        try {
          const r = await fetch(`${src}/mouth.mp3`);
          if (!r.ok) return null;
          const ctx = new OfflineAudioContext(1, 1, 44100); // only used to decode: no sound, no autoplay rules
          return await ctx.decodeAudioData(await r.arrayBuffer());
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
        const audio = new Audio(`${src}/mouth.mp3`);
        audio.preload = "auto";
        return { svg, meta: json, audio };
      })();
      p.catch(() => this.cache.delete(src));
      this.cache.set(src, p);
    }
    return p;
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

  /** Play the sound from `fromSec`, with the front mouth following the audio clock. */
  play(fromSec = 0): void {
    const e = this.entry;
    if (!e || !this.svg) return;
    this.stopLoop();
    const id = ++this.gen;
    const { audio } = e;
    audio.pause();
    audio.currentTime = fromSec;
    this.driving = true;
    audio.muted = this.muted;
    audio.playbackRate = this.rate;
    const tick = (): void => {
      if (id !== this.gen) return;
      try { this.svg?.setCurrentTime(audio.currentTime); } catch { /* ignore */ }
      if (audio.ended) { this.driving = false; return; } // keep the last frame; seek() takes over
      this.raf = requestAnimationFrame(tick);
    };
    audio.play().then(() => {
      if (id !== this.gen) return audio.pause();
      this.raf = requestAnimationFrame(tick);
    }).catch(() => { this.driving = false; });
  }

  /** Show the mouth at `sec` of the sound (the SVG's own clock), unless the audio is driving it. */
  seek(sec: number): void {
    if (this.driving || !this.svg) return;
    try { this.svg.setCurrentTime(Math.max(0, sec)); } catch { /* ignore */ }
  }

  /** Stop the sound but keep the mouth where it is. */
  pause(): void {
    this.stopLoop();
    this.gen++;
    this.entry?.audio.pause();
  }

  /** True when the current sound can start right away (enough audio is buffered). */
  isAudioReady(): boolean {
    return !!this.entry && this.entry.audio.readyState >= 3;
  }

  /** Resolves true once the current sound's audio is buffered; false on error / timeout / no assets. */
  audioReady(timeoutMs = 10000): Promise<boolean> {
    const e = this.entry;
    if (!e) return Promise.resolve(false);
    const { audio } = e;
    if (audio.readyState >= 3) return Promise.resolve(true);
    return new Promise(resolve => {
      const done = (ok: boolean): void => {
        clearTimeout(timer);
        audio.removeEventListener("canplay", onOk);
        audio.removeEventListener("canplaythrough", onOk);
        audio.removeEventListener("error", onErr);
        resolve(ok);
      };
      const onOk = (): void => done(true);
      const onErr = (): void => done(false);
      const timer = setTimeout(() => done(false), timeoutMs);
      audio.addEventListener("canplay", onOk);
      audio.addEventListener("canplaythrough", onOk);
      audio.addEventListener("error", onErr);
      if (audio.readyState === 0 && audio.networkState !== 2) audio.load(); // 2 = already loading
    });
  }

  private stopLoop(): void {
    this.driving = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Stop the sound and put the mouth back at its first frame. */
  stop(): void {
    this.stopLoop();
    this.gen++;
    this.entry?.audio.pause();
    this.freeze();
  }

  clear(): void {
    this.loadId++;
    this.stop();
    this.entry = null;
    this.svg = null;
    this.host.replaceChildren();
  }
}
