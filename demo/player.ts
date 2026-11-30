/* The player: a sound's timeline can be played once, scrubbed and stepped through.
   `t` is the position in the sound's timeline (ms); `clock` only drives the small jitters
   (airflow dashes, vocal-fold buzz) and keeps running at normal speed. */
import { CONTACT, type VocalTract } from "vocal-tract-viz";
import {
  contextFor, RESTING, sampleTimeline, soundKey, speechSpan, timeline, toParams,
  type Context, type Key,
} from "./articulation";
import { posOf, stepAt, timeOf } from "./axis";
import { $, clamp, setText } from "./dom";
import { icon } from "./icons";
import type { Mouth } from "./mouth";
import { speechOf } from "./timing";
import { Waveform } from "./waveform";

export interface PlayerOptions {
  vt: VocalTract;
  mouth: Mouth;
  /** Called when the step in view (and so the caption) changes. */
  onStep: () => void;
}

export class Player {
  /** The sound being shown; null at the default position. */
  sym: string | null = null;
  ctx: Context = RESTING;

  private readonly vt: VocalTract;
  private readonly mouth: Mouth;
  private readonly onStep: () => void;

  private raf = 0;
  private playing = false;
  private keys: Key[] = [];
  private t = 0;
  private end = 1;
  /** The closing rest is the opening rest again, so it carries the same number. */
  private dup = false;
  /** Timeline position (ms) where the audio starts. */
  private snd = 0;
  /** The sound part: where the vocal folds buzz, if the sound is voiced. */
  private voiceFrom = 0;
  private voiceTo = 0;
  private clock = 0;
  private last = 0;
  private speed = 1;
  private stepIdx = -1;
  private loadToken = 0;

  private readonly scrub = $<HTMLInputElement>("#scrub");
  private readonly dotsEl = $("#dots");
  private readonly capEl = $("#cap");
  private readonly capN = $("#capN");
  private readonly capC = $("#capC");
  private readonly miniPlay = $<HTMLButtonElement>("#miniPlay");
  private readonly miniProg = $("#miniProg");
  private readonly pauseBtn = $<HTMLButtonElement>("#pause");
  private readonly frontWrap = $("#frontWrap");
  private readonly wave: Waveform;

  constructor({ vt, mouth, onStep }: PlayerOptions) {
    this.vt = vt;
    this.mouth = mouth;
    this.onStep = onStep;
    this.wave = new Waveform(
      $<HTMLCanvasElement>("#wave"),
      () => this.sym !== null,
      p => this.scrubTo(p),
    );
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
    this.dup = K[K.length - 1].c === K[0].c;
    this.t = 0;
    this.clock = 0;
    this.stepIdx = -1;
    this.ctx = contextFor(sym, p => CONTACT[p]);
    // start the audio early enough that its speech lands on that key
    this.snd = Math.max(0, K[soundKey(sym)].t - sp.on);
    this.voiceFrom = K[soundKey(sym)].t;
    this.voiceTo = this.voiceFrom + speechSpan(sp.off - sp.on);
    this.frontWrap.hidden = true;

    // the animation can only start once the audio is buffered, or sound and mouth drift apart
    const token = ++this.loadToken;
    this.setLoading(true);
    void this.mouth
      .load(sym, sp.on)
      .then(async ok => {
        if (token !== this.loadToken) return;
        this.frontWrap.hidden = !ok;
        if (ok) await this.mouth.audioReady(); // on error / timeout we still unlock: the animation works without sound
      })
      .finally(() => {
        if (token === this.loadToken) this.setLoading(false);
      });

    this.buildDots();
    this.wave.setTrack({ timeOf: p => timeOf(this.keys, p), offsetMs: this.snd });
    void this.mouth.wave(sym).then(buf => {
      if (token === this.loadToken) this.wave.setBuffer(buf);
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
    this.frontWrap.hidden = true;
    this.sym = null;
    this.ctx = RESTING;
    this.vt.reset();
    setText(this.capEl, "还没发任何音，所有动画都从这个位置出发。");
    this.capN.hidden = this.capC.hidden = true;
    this.miniProg.style.width = "0";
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

  /** Jump to bar position `p` (0..1), pausing first. */
  private scrubTo(p: number): void {
    this.pause();
    this.seek(timeOf(this.keys, p));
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
    const K = this.keys;
    const params = toParams(sampleTimeline(K, this.t), this.ctx);
    // the folds buzz only while the sound itself is being made, not while the mouth gets into place
    if (this.ctx.voiced) params.voicing = this.t >= this.voiceFrom && this.t <= this.voiceTo ? 1 : 0;
    this.vt.set(params, this.clock);
    this.mouth.seek((this.t - this.snd) / 1000); // front mouth at the same moment (while scrubbing / paused)

    const p = posOf(K, this.t);
    const pos = String(Math.round(p * 1000));
    if (this.scrub.value !== pos) this.scrub.value = pos;
    this.scrub.style.setProperty("--p", `calc(8px + (100% - 16px) * ${p.toFixed(4)})`);
    this.wave.paint(p);
    this.miniProg.style.width = `${(p * 100).toFixed(1)}%`;

    const j = stepAt(K, this.t);
    if (j !== this.stepIdx) {
      this.stepIdx = j;
      this.showStep(j);
    }
  }

  /** Caption, step numbers and dots: they only change when the step does. */
  private showStep(j: number): void {
    const K = this.keys;
    const D = K.length - 1;
    const n = j === D && this.dup ? 1 : j + 1;
    setText(this.capEl, K[j].c);
    setText(this.capN, String(n));
    setText(this.capC, `${n} / ${this.dup ? D : K.length}`);
    this.capN.hidden = this.capC.hidden = false;
    Array.from(this.dotsEl.children).forEach((d, i) => {
      d.classList.toggle("on", i === j);
      d.classList.toggle("past", i < j);
    });
    this.onStep();
  }

  private buildDots(): void {
    const K = this.keys;
    const D = K.length - 1;
    this.dotsEl.replaceChildren(
      ...K.map((k, i) => {
        const b = document.createElement("button");
        const n = i === D && this.dup ? 1 : i + 1;
        b.type = "button";
        b.className = "dot";
        b.dataset.i = String(i);
        b.textContent = String(n);
        b.style.left = `${(i / D) * 100}%`;
        b.title = `${n} · ${k.c}`;
        b.setAttribute("aria-label", `第 ${n} 步：${k.c}`);
        return b;
      }),
    );
  }

  private setLoading(on: boolean): void {
    for (const b of [this.pauseBtn, this.miniPlay]) {
      b.classList.toggle("loading", on);
      b.disabled = on;
      b.setAttribute("aria-busy", String(on));
    }
    this.pauseBtn.title = on ? "音频加载中…" : "";
  }

  private setPlayLabel(playing: boolean): void {
    this.pauseBtn.innerHTML = `${icon(playing ? "pause" : "play")}<span>${playing ? "暂停" : "播放"}</span>`;
    this.pauseBtn.setAttribute("aria-label", playing ? "暂停" : "播放");
    this.miniPlay.innerHTML = icon(playing ? "pause" : "play");
  }

  private bind(): void {
    const { mouth } = this;
    $("#prev").innerHTML = icon("prev");
    $("#next").innerHTML = icon("next");
    $("#slow").innerHTML = icon("slow");
    $("#sound").innerHTML = icon("volume");
    this.setPlayLabel(false);

    this.pauseBtn.addEventListener("click", () => (this.playing ? this.pause() : this.resume()));
    this.miniPlay.addEventListener("click", () => this.pauseBtn.click());
    this.scrub.addEventListener("input", () => this.scrubTo(Number(this.scrub.value) / 1000));
    this.dotsEl.addEventListener("click", e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>(".dot");
      if (!b) return;
      this.pause();
      this.seek(this.keys[Number(b.dataset.i)].t);
    });
    $("#prev").addEventListener("click", () => {
      this.pause();
      let k = -1;
      this.keys.forEach((key, i) => {
        if (key.t < this.t - 1) k = i;
      });
      this.seek(k < 0 ? 0 : this.keys[k].t);
    });
    $("#next").addEventListener("click", () => {
      this.pause();
      const K = this.keys;
      const k = K.findIndex(key => key.t > this.t + 1);
      this.seek(k < 0 || (k === K.length - 1 && this.dup) ? 0 : K[k].t);
    });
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
      b.innerHTML = icon(mouth.muted ? "mute" : "volume");
      b.title = b.ariaLabel = mouth.muted ? "声音（已关）" : "声音";
    });
  }
}
