/* The player: a sound's timeline can be played once and scrubbed.
   `t` is the position in the sound's timeline (ms); `clock` only drives the small jitters
   (airflow dashes, vocal-fold buzz) and keeps running at normal speed. */
import { CONTACT, type VocalTract } from "vocal-tract-viz";
import {
  contextFor, RESTING, sampleTimeline, soundKey, speechSpan, timeline, toParams,
  type Context, type Key,
} from "./articulation";
import { $, clamp } from "./dom";
import { icon } from "./icons";
import type { Mouth } from "./mouth";
import { speechOf } from "./timing";
import { Waveform } from "./waveform";

export interface PlayerOptions {
  vt: VocalTract;
  mouth: Mouth;
}

export class Player {
  /** The sound being shown; null at the default position. */
  sym: string | null = null;
  ctx: Context = RESTING;

  private readonly vt: VocalTract;
  private readonly mouth: Mouth;

  private raf = 0;
  private playing = false;
  private keys: Key[] = [];
  private t = 0;
  private end = 1;
  /** Timeline position (ms) where the audio starts. */
  private snd = 0;
  /** The sound part: where the vocal folds buzz, if the sound is voiced. */
  private voiceFrom = 0;
  private voiceTo = 0;
  private clock = 0;
  private last = 0;
  private speed = 1;
  private loadToken = 0;

  private readonly miniPlay = $<HTMLButtonElement>("#miniPlay");
  private readonly player = $("#player");
  private readonly timeEl = $("#time");
  private readonly miniTime = $("#miniTime");
  private readonly pauseBtn = $<HTMLButtonElement>("#pause");
  private readonly frontWrap = $("#frontWrap");
  private readonly wave: Waveform;
  private readonly miniWave: Waveform;

  constructor({ vt, mouth }: PlayerOptions) {
    this.vt = vt;
    this.mouth = mouth;
    const canSeek = (): boolean => this.sym !== null;
    const scrub = (p: number): void => this.scrubTo(p);
    this.wave = new Waveform($<HTMLCanvasElement>("#wave"), canSeek, scrub);
    this.miniWave = new Waveform($<HTMLCanvasElement>("#miniWave"), canSeek, scrub); // the phone's mini bar keeps its own copy
    this.bind();
  }

  /** Whether a sound is loaded (and so can be played). */
  get loaded(): boolean {
    return this.sym !== null;
  }

  /** Load `sym`: it waits at the start; press play to run it once. */
  start(sym: string): void {
    this.stopLoop();
    const sp = speechOf(sym);
    const K = timeline(sym, sp.off - sp.on);
    this.sym = sym;
    this.keys = K;
    this.end = K[K.length - 1].t;
    this.t = 0;
    this.clock = 0;
    this.ctx = contextFor(sym, p => CONTACT[p]);
    // start the audio early enough that its speech lands on that key
    this.snd = Math.max(0, K[soundKey(sym)].t - sp.on);
    this.voiceFrom = K[soundKey(sym)].t;
    this.voiceTo = this.voiceFrom + speechSpan(sp.off - sp.on);
    this.setFront(false);

    // the animation can only start once the audio is buffered, or sound and mouth drift apart
    const token = ++this.loadToken;
    this.setLoading(true);
    void this.mouth
      .load(sym, sp.on)
      .then(async ok => {
        if (token !== this.loadToken) return;
        this.setFront(ok);
        if (ok) await this.mouth.audioReady(); // on error / timeout we still unlock: the animation works without sound
      })
      .finally(() => {
        if (token === this.loadToken) this.setLoading(false);
      });

    const track = { timeOf: (p: number) => p * this.end, offsetMs: this.snd };
    this.wave.setTrack(track);
    this.miniWave.setTrack(track);
    void this.mouth.wave(sym).then(buf => {
      if (token !== this.loadToken) return;
      this.wave.setBuffer(buf);
      this.miniWave.setBuffer(buf);
    });
    this.render();
    this.setPlayLabel(false);
  }

  /** The default position on its own: no sound, no animation, just where everything starts from. */
  rest(): void {
    this.stopLoop();
    this.loadToken++;
    this.setLoading(false);
    this.mouth.clear();
    this.setFront(false);
    this.sym = null;
    this.ctx = RESTING;
    this.vt.reset();
    this.showTime(0);
  }

  pause(): void {
    this.stopLoop();
    this.mouth.pause(); // the front mouth stays at the moment the side view stopped at
    this.setPlayLabel(false);
  }

  private resume(): void {
    if (this.playing || !this.sym) return;
    if (this.t >= this.end - 1) {
      this.mouth.stop();
      this.seek(0); // finished: play again from the start
    }
    this.playing = true;
    // paused in the middle of the sound: pick the audio up where it was
    if (this.t > this.snd) this.mouth.play((this.t - this.snd) / 1000);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.setPlayLabel(true);
  }

  private seek(t: number): void {
    this.t = clamp(t, 0, this.end - 0.5);
    this.render();
  }

  /** Jump to position `p` (0..1) of the sound, pausing first. */
  private scrubTo(p: number): void {
    this.pause();
    this.seek(p * this.end);
  }

  private readonly frame = (now: number): void => {
    if (!this.playing) return;
    const dt = Math.min(now - this.last, 100);
    this.last = now;
    this.clock += dt;
    const prev = this.t;
    const next = prev + dt * this.speed;
    if (prev < this.snd && this.snd <= next) this.mouth.play();
    if (next >= this.end) {
      // played once to the end: stop there (no loop); the play button starts it again
      this.stopLoop();
      this.seek(this.end);
      this.setPlayLabel(false);
      return;
    }
    this.t = next;
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };

  private stopLoop(): void {
    this.playing = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private render(): void {
    const params = toParams(sampleTimeline(this.keys, this.t), this.ctx);
    // the folds buzz only while the sound itself is being made, not while the mouth gets into place
    if (this.ctx.voiced) params.voicing = this.t >= this.voiceFrom && this.t <= this.voiceTo ? 1 : 0;
    this.vt.set(params, this.clock);
    this.mouth.seek((this.t - this.snd) / 1000); // front mouth at the same moment (while scrubbing / paused)

    const p = this.t / this.end;
    this.wave.paint(p);
    this.miniWave.paint(p);
    this.showTime(this.t);
  }

  /** The front pane keeps its place either way (so the layout doesn't jump); without assets it shows a placeholder. */
  private setFront(has: boolean): void {
    this.frontWrap.dataset.empty = String(!has);
  }

  private showTime(t: number): void {
    const sec = (ms: number): string => (ms / 1000).toFixed(2);
    this.timeEl.textContent = this.sym ? `${sec(t)} / ${sec(this.end)} s` : "0.00 / 0.00 s";
    this.miniTime.textContent = `${sec(t)}s`;
  }

  private setLoading(on: boolean): void {
    this.player.classList.toggle("loading", on);
    for (const b of [this.pauseBtn, this.miniPlay]) {
      b.classList.toggle("loading", on);
      b.disabled = on;
      b.setAttribute("aria-busy", String(on));
    }
    this.pauseBtn.title = on ? "音频加载中…" : "";
  }

  private setPlayLabel(playing: boolean): void {
    const label = playing ? "暂停" : "播放";
    for (const b of [this.pauseBtn, this.miniPlay]) {
      b.innerHTML = icon(playing ? "pause" : "play", 26);
      b.setAttribute("aria-label", label);
    }
  }

  private bind(): void {
    const { mouth } = this;
    $("#slow").innerHTML = `${icon("slow", 18)}<span>0.5×</span>`;
    $("#sound").innerHTML = icon("volume", 18);
    this.setPlayLabel(false);

    this.pauseBtn.addEventListener("click", () => (this.playing ? this.pause() : this.resume()));
    this.miniPlay.addEventListener("click", () => this.pauseBtn.click());
    $("#slow").addEventListener("click", e => {
      const b = e.currentTarget as HTMLElement;
      this.speed = this.speed === 1 ? 0.5 : 1;
      mouth.rate = this.speed; // audio slows with the animation, so they stay together
      b.classList.toggle("on", this.speed !== 1);
      b.setAttribute("aria-pressed", String(this.speed !== 1));
    });
    $("#sound").addEventListener("click", e => {
      const b = e.currentTarget as HTMLElement;
      mouth.muted = !mouth.muted;
      b.classList.toggle("on", !mouth.muted);
      b.setAttribute("aria-pressed", String(!mouth.muted));
      b.innerHTML = icon(mouth.muted ? "mute" : "volume", 18);
      b.title = b.ariaLabel = mouth.muted ? "声音（已关）" : "声音";
    });
  }
}
