import { CONTACT, VocalTract } from "vocal-tract-viz";
import "./style.css";
import { CHART, SOUND, VOICELESS, type Cell } from "./data";
import { contextFor, RESTING, sampleTimeline, soundKey, speechSpan, timeline, toParams, type Context, type Key } from "./articulation";
import { Mouth, slugOf } from "./mouth";
import { icon } from "./icons";

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

const vt = VocalTract.create($("#diagram"));
const scrub = $<HTMLInputElement>("#scrub");
const dotsEl = $("#dots");
const capEl = $("#cap");
const capN = $("#capN");
const capC = $("#capC");
const miniPlay = $<HTMLButtonElement>("#miniPlay");
const miniProg = $("#miniProg");

/* ---- <860px: the panel is a bottom sheet (open) that collapses to a mini bar ---- */
type Sheet = "closed" | "mini" | "open";
const setSheet = (s: Sheet): void => {
  document.body.dataset.sheet = s;
  syncMini();
};
function syncMini(): void {
  $("#miniSym").textContent = $("#sym").textContent;
  $("#miniName").textContent = [$("#name").textContent, $("#vtag").hidden ? "" : $("#vtag").textContent].filter(Boolean).join(" · ");
  $("#miniCap").textContent = anim.sym ? `${capN.textContent} ${capEl.textContent}` : capEl.textContent;
  miniPlay.hidden = !anim.sym;
}
const pauseBtn = $<HTMLButtonElement>("#pause");
const frontWrap = $("#frontWrap");
const mouth = new Mouth($("#front"));

/* When speech really starts / ends inside each mp3 (ms), measured by scripts/audio_timing.py. */
let timing: Record<string, { on: number; off: number }> = {};
fetch("phonetics/timing.json").then(r => r.json()).then(t => (timing = t)).catch(() => {});
const speechOf = (sym: string): { on: number; off: number } => timing[slugOf(sym)] ?? { on: 150, off: 450 };

/* ---- player: the timeline can be played, scrubbed and stepped through ----
   anim.t is the position in the sound's timeline (ms); anim.clock only drives the
   small jitters (airflow dashes, vocal-fold buzz) and keeps running at normal speed. */
const anim = {
  raf: 0,
  sym: null as string | null,
  playing: false,
  keys: [] as Key[],
  ctx: RESTING as Context,
  t: 0,
  end: 1,
  dup: false,
  snd: 0, // timeline position (ms) where the audio starts
  voiceFrom: 0, // the sound part: where the vocal folds buzz, if the sound is voiced
  voiceTo: 0,
  clock: 0,
  last: 0,
  speed: 1,
  stepIdx: -1,
};

// The bar is cut into equal segments, one per move between two keyframes, so a step that lasts
// 80 ms is still as easy to hit as one that lasts a second. Dot i sits at the start of segment i.
function posOf(t: number): number {
  const K = anim.keys;
  let i = 0;
  while (i < K.length - 2 && K[i + 1].t <= t) i++;
  return (i + (t - K[i].t) / (K[i + 1].t - K[i].t)) / (K.length - 1);
}
function timeOf(p: number): number {
  const K = anim.keys;
  const D = K.length - 1;
  const x = clamp(p, 0, 1) * D;
  const i = Math.min(Math.floor(x), D - 1);
  return K[i].t + (x - i) * (K[i + 1].t - K[i].t);
}
// The step in view at time t: the keyframe being moved toward (or held at).
function curStep(): number {
  const K = anim.keys;
  let j = 0;
  while (j < K.length - 1 && K[j].t < anim.t) j++;
  return j;
}

/* ---- waveform above the bar: same horizontal axis as the bar, so the playhead matches the scrubber ----
   The bar is not linear in time (one equal segment per step), so each column asks timeOf() which
   stretch of the audio it covers and shows the loudest sample there. */
const waveEl = $<HTMLCanvasElement>("#wave");
const waveCtx = waveEl.getContext("2d")!;
let waveBuf: AudioBuffer | null = null;
let wavePeaks: Float32Array | null = null;
let waveP = 0;
const BAR_W = 2;
const BAR_GAP = 1;

function computePeaks(): void {
  const w = waveEl.clientWidth;
  const n = Math.floor((w + BAR_GAP) / (BAR_W + BAR_GAP));
  if (!waveBuf || n < 1 || anim.keys.length < 2) {
    wavePeaks = null;
    return;
  }
  const data = waveBuf.getChannelData(0);
  const sr = waveBuf.sampleRate;
  const peaks = new Float32Array(n);
  let max = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.floor(((timeOf(i / n) - anim.snd) / 1000) * sr);
    const b = Math.ceil(((timeOf((i + 1) / n) - anim.snd) / 1000) * sr);
    let m = 0;
    for (let s = Math.max(0, a); s < Math.min(data.length, b); s++) {
      const v = Math.abs(data[s]);
      if (v > m) m = v;
    }
    peaks[i] = m;
    if (m > max) max = m;
  }
  if (max > 0) for (let i = 0; i < n; i++) peaks[i] = Math.sqrt(peaks[i] / max); // sqrt: quiet parts stay visible
  wavePeaks = peaks;
}

function paintWave(p: number): void {
  waveP = p;
  const w = waveEl.clientWidth;
  const h = waveEl.clientHeight;
  if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1;
  if (waveEl.width !== Math.round(w * dpr) || waveEl.height !== Math.round(h * dpr)) {
    waveEl.width = Math.round(w * dpr);
    waveEl.height = Math.round(h * dpr);
    computePeaks();
  }
  waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  waveCtx.clearRect(0, 0, w, h);
  const css = getComputedStyle(waveEl);
  const accent = css.getPropertyValue("--accent").trim() || "#2563eb";
  const line = css.getPropertyValue("--line").trim() || "#cbd5e1";
  const mid = h / 2;
  const n = wavePeaks?.length ?? Math.floor((w + BAR_GAP) / (BAR_W + BAR_GAP));
  for (let i = 0; i < n; i++) {
    const x = i * (BAR_W + BAR_GAP);
    const amp = Math.max(1, (wavePeaks?.[i] ?? 0) * (h - 4));
    waveCtx.fillStyle = (x + BAR_W / 2) / w <= p ? accent : line;
    waveCtx.fillRect(x, mid - amp / 2, BAR_W, amp);
  }
  const px = Math.round(p * w);
  waveCtx.fillStyle = accent;
  waveCtx.fillRect(clamp(px, 0, w - 1), 0, 1, h);
}
new ResizeObserver(() => {
  computePeaks();
  paintWave(waveP);
}).observe(waveEl);

let waveDrag = false;
const waveSeek = (e: PointerEvent): void => {
  const r = waveEl.getBoundingClientRect();
  pauseAnim();
  seek(timeOf((e.clientX - r.left) / r.width));
};
waveEl.addEventListener("pointerdown", e => {
  if (!anim.sym) return;
  waveDrag = true;
  waveEl.setPointerCapture(e.pointerId);
  waveSeek(e);
});
waveEl.addEventListener("pointermove", e => waveDrag && waveSeek(e));
waveEl.addEventListener("pointerup", () => (waveDrag = false));
waveEl.addEventListener("pointercancel", () => (waveDrag = false));

function render(): void {
  const K = anim.keys;
  const j = curStep();
  const params = toParams(sampleTimeline(K, anim.t), anim.ctx);
  // the folds buzz only while the sound itself is being made, not while the mouth gets into place
  if (anim.ctx.voiced) params.voicing = anim.t >= anim.voiceFrom && anim.t <= anim.voiceTo ? 1 : 0;
  vt.set(params, anim.clock);
  capEl.textContent = K[j].c;
  const D = K.length - 1;
  capN.textContent = String(j === D && anim.dup ? 1 : j + 1);
  capC.textContent = `${j === D && anim.dup ? 1 : j + 1} / ${anim.dup ? D : K.length}`;
  capN.hidden = capC.hidden = false;
  mouth.seek((anim.t - anim.snd) / 1000); // front mouth at the same moment (while scrubbing / paused)
  const p = posOf(anim.t);
  scrub.value = String(Math.round(p * 1000));
  scrub.style.setProperty("--p", `calc(8px + (100% - 16px) * ${p.toFixed(4)})`);
  paintWave(p);
  miniProg.style.width = `${(p * 100).toFixed(1)}%`;
  syncMini();
  if (j !== anim.stepIdx) {
    anim.stepIdx = j;
    Array.from(dotsEl.children).forEach((d, i) => {
      d.classList.toggle("on", i === j);
      d.classList.toggle("past", i < j);
    });
  }
}
function seek(t: number): void {
  anim.t = clamp(t, 0, anim.end - 0.5);
  render();
}
function frame(now: number): void {
  if (!anim.playing) return;
  const dt = Math.min(now - anim.last, 100);
  anim.last = now;
  anim.clock += dt;
  const prev = anim.t;
  const next = prev + dt * anim.speed;
  if (prev < anim.snd && anim.snd <= next) mouth.play();
  if (next >= anim.end) {
    // played once to the end: stop there (no loop); the play button starts it again
    stopAnim();
    seek(anim.end);
    setPlayLabel(false);
    return;
  }
  anim.t = next;
  render();
  anim.raf = requestAnimationFrame(frame);
}
function stopAnim(): void {
  anim.playing = false;
  if (anim.raf) cancelAnimationFrame(anim.raf);
  anim.raf = 0;
}
let loadToken = 0;
function setLoading(on: boolean): void {
  for (const b of [pauseBtn, miniPlay]) {
    b.classList.toggle("loading", on);
    b.disabled = on;
    b.setAttribute("aria-busy", String(on));
  }
  pauseBtn.title = on ? "音频加载中…" : "";
}
const setPlayLabel = (playing: boolean): void => {
  pauseBtn.innerHTML = `${icon(playing ? "pause" : "play")}<span>${playing ? "暂停" : "播放"}</span>`;
  pauseBtn.setAttribute("aria-label", playing ? "暂停" : "播放");
  miniPlay.innerHTML = icon(playing ? "pause" : "play");
};
function pauseAnim(): void {
  stopAnim();
  mouth.pause(); // the front mouth stays at the moment the side view stopped at
  setPlayLabel(false);
}
function resumeAnim(): void {
  if (anim.playing || !anim.sym) return;
  if (anim.t >= anim.end - 1) {
    mouth.stop();
    seek(0); // finished: play again from the start
  }
  anim.playing = true;
  // paused in the middle of the sound: pick the audio up where it was
  if (anim.t > anim.snd) mouth.play((anim.t - anim.snd) / 1000);
  anim.last = performance.now();
  anim.raf = requestAnimationFrame(frame);
  setPlayLabel(true);
}
function buildDots(): void {
  dotsEl.innerHTML = "";
  const K = anim.keys;
  const D = K.length - 1;
  K.forEach((k, i) => {
    const b = document.createElement("button");
    // the closing rest is the opening rest again, so it carries the same number
    const n = i === D && anim.dup ? 1 : i + 1;
    b.type = "button";
    b.className = "dot";
    b.dataset.i = String(i);
    b.textContent = String(n);
    b.style.left = `${(i / D) * 100}%`;
    b.title = `${n} · ${k.c}`;
    b.setAttribute("aria-label", `第 ${n} 步：${k.c}`);
    dotsEl.appendChild(b);
  });
}
function startAnim(sym: string): void {
  stopAnim();
  const sp = speechOf(sym);
  const K = timeline(sym, sp.off - sp.on);
  anim.sym = sym;
  anim.keys = K;
  anim.end = K[K.length - 1].t;
  anim.dup = K[K.length - 1].c === K[0].c;
  anim.t = 0;
  anim.clock = 0;
  anim.stepIdx = -1;
  anim.ctx = contextFor(sym, p => CONTACT[p]);
  // start the audio early enough that its speech lands on that key
  anim.snd = Math.max(0, K[soundKey(sym)].t - sp.on);
  anim.voiceFrom = K[soundKey(sym)].t;
  anim.voiceTo = anim.voiceFrom + speechSpan(sp.off - sp.on);
  frontWrap.hidden = true;
  // the animation can only start once the audio is buffered, or sound and mouth drift apart
  const token = ++loadToken;
  setLoading(true);
  void mouth
    .load(sym, sp.on)
    .then(async ok => {
      if (token !== loadToken) return;
      frontWrap.hidden = !ok;
      if (ok) await mouth.audioReady(); // on error / timeout we still unlock: the animation works without sound
    })
    .finally(() => {
      if (token === loadToken) setLoading(false);
    });
  buildDots();
  waveBuf = null;
  computePeaks();
  void mouth.wave(sym).then(buf => {
    if (token !== loadToken) return;
    waveBuf = buf;
    computePeaks();
    paintWave(waveP);
  });
  // pick a sound and it waits at the start; press play to run it once
  render();
  setPlayLabel(false);
}

pauseBtn.addEventListener("click", () => (anim.playing ? pauseAnim() : resumeAnim()));
scrub.addEventListener("input", () => {
  pauseAnim();
  seek(timeOf(Number(scrub.value) / 1000));
});
$("#prev").addEventListener("click", () => {
  pauseAnim();
  let k = -1;
  anim.keys.forEach((key, i) => {
    if (key.t < anim.t - 1) k = i;
  });
  seek(k < 0 ? 0 : anim.keys[k].t);
});
$("#next").addEventListener("click", () => {
  pauseAnim();
  const K = anim.keys;
  const k = K.findIndex(key => key.t > anim.t + 1);
  seek(k < 0 || (k === K.length - 1 && anim.dup) ? 0 : K[k].t);
});
$("#slow").addEventListener("click", e => {
  const b = e.currentTarget as HTMLElement;
  anim.speed = anim.speed === 1 ? 0.5 : 1;
  mouth.rate = anim.speed; // audio slows with the animation, so they stay together
  b.classList.toggle("on", anim.speed !== 1);
  b.setAttribute("aria-pressed", String(anim.speed !== 1));
});
$("#sound").addEventListener("click", e => {
  const b = e.currentTarget as HTMLElement;
  mouth.muted = !mouth.muted;
  b.classList.toggle("on", !mouth.muted);
  b.setAttribute("aria-pressed", String(!mouth.muted));
  b.innerHTML = icon(mouth.muted ? "mute" : "volume");
  b.title = b.ariaLabel = mouth.muted ? "声音（已关）" : "声音";
});
$("#prev").innerHTML = icon("prev");
$("#next").innerHTML = icon("next");
$("#slow").innerHTML = icon("slow");
$("#sound").innerHTML = icon("volume");
$("#collapse").innerHTML = icon("down");
$("#miniOpen").innerHTML = icon("up");
setPlayLabel(false);
miniPlay.addEventListener("click", () => pauseBtn.click());
$("#collapse").addEventListener("click", () => setSheet("mini"));
$("#scrim").addEventListener("click", () => setSheet("mini"));
$("#miniOpen").addEventListener("click", () => setSheet("open"));
$("#miniInfo").addEventListener("click", () => setSheet("open"));
dotsEl.addEventListener("click", e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>(".dot");
  if (!b) return;
  pauseAnim();
  seek(anim.keys[Number(b.dataset.i)].t);
});

/* ---- chart ---- */
type Kind = "vowel" | "cons";

function makeCell(it: Cell, kind: Kind): HTMLElement {
  if (!it) {
    const e = document.createElement("div");
    e.className = "cell empty";
    return e;
  }
  const [symbol, example] = it;
  const voiceless = VOICELESS.includes(symbol);
  const b = document.createElement("button");
  b.type = "button";
  b.className = "cell" + (kind === "cons" ? (voiceless ? " voiceless" : " voiced") : "");
  b.dataset.sym = symbol;
  if (kind === "cons") {
    const v = document.createElement("span");
    v.className = "v";
    v.textContent = voiceless ? "vl" : "vd";
    b.appendChild(v);
  }
  const sym = document.createElement("span");
  sym.className = "sym";
  sym.textContent = `/${symbol}/`;
  const w = document.createElement("span");
  w.className = "ex";
  w.textContent = example;
  b.append(sym, w);
  b.addEventListener("click", () => openSide(symbol, b));
  return b;
}
function section(title: string, count: string, cls: string, items: readonly Cell[], kind: Kind): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "group";
  const h = document.createElement("h3");
  h.textContent = title;
  const c = document.createElement("span");
  c.className = "count";
  c.textContent = count;
  h.appendChild(c);
  const cells = document.createElement("div");
  cells.className = `cells ${cls}`;
  items.forEach(it => cells.appendChild(makeCell(it, kind)));
  wrap.append(h, cells);
  return wrap;
}
function paintChart(): void {
  const host = $("#chart");
  const c = CHART;
  const n = (cells: readonly Cell[]): string => `${cells.filter(Boolean).length} sounds`;
  host.appendChild(section("Vowels", n(c.vowels), "vgrid", c.vowels, "vowel"));
  host.appendChild(section("Weak & r-coloured", n(c.weak), "wgrid", c.weak, "vowel"));
  host.appendChild(section("Diphthongs", n(c.diph), "dgrid", c.diph, "vowel"));
  host.appendChild(section("Vowel + r", n(c.rvowels), "dgrid", c.rvowels, "vowel"));
  host.appendChild(section("Consonants", n(c.cons), "cgrid", c.cons, "cons"));
  host.appendChild(section("Flap", n(c.flap), "wgrid", c.flap, "cons"));
}
function clearSelection(): void {
  document.querySelectorAll(".cell.on").forEach(el => el.classList.remove("on"));
}
function openSide(sym: string, btn: HTMLElement): void {
  const s = SOUND[sym];
  if (!s) return;
  clearSelection();
  btn.classList.add("on");
  $("#empty").hidden = true;
  $("#stage").hidden = false;
  $("#sym").textContent = `/${sym}/`;
  $("#name").textContent = s.n;
  const how = $("#how");
  how.textContent = s.how;
  how.hidden = false;
  $("#player").hidden = false;
  $("#restBtn").classList.remove("on");
  startAnim(sym);
  // a property of the sound, not of the animation frame: shown statically
  const vtag = $("#vtag");
  vtag.textContent = anim.ctx.voiced ? "声带振动" : "声带不振";
  vtag.classList.toggle("on", anim.ctx.voiced);
  vtag.hidden = false;
  setSheet("open");
}
// The default position on its own: no sound, no animation, just where everything starts from.
function showRest(): void {
  stopAnim();
  loadToken++;
  setLoading(false);
  mouth.clear();
  frontWrap.hidden = true;
  anim.sym = null;
  anim.ctx = RESTING;
  $("#vtag").hidden = true;
  clearSelection();
  $("#restBtn").classList.add("on");
  $("#empty").hidden = true;
  $("#stage").hidden = false;
  $("#sym").textContent = "默认";
  $("#name").textContent = "默认位置 · 嘴巴自然放松";
  $("#how").hidden = true;
  $("#player").hidden = true;
  vt.reset();
  capEl.textContent = "还没发任何音，所有动画都从这个位置出发。";
  capN.hidden = capC.hidden = true;
  miniProg.style.width = "0";
  syncMini();
}
$("#restBtn").addEventListener("click", () => {
  showRest();
  setSheet("open");
});
paintChart();
showRest(); // on small screens the sheet stays closed until the first tap
