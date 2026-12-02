import { slugOf } from "vocal-tract-viz/en-us";

export interface Span {
  on: number;
  off: number;
}

/* When speech really starts / ends inside each mp3 (ms), measured by scripts/audio_timing.py. */
let timing: Record<string, Span> = {};

export function loadTiming(): void {
  fetch("phonetics/timing.json").then(r => r.json()).then(t => (timing = t)).catch(() => {});
}

export const speechOf = (sym: string): Span => timing[slugOf(sym)] ?? { on: 150, off: 450 };
