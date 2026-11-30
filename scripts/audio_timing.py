#!/usr/bin/env python3
"""Measure when speech really starts and ends inside each demo/public/phonetics/sounds/<slug>/mouth.mp3
(the viseme times in mouth.json run ~100 ms early). Writes demo/public/phonetics/timing.json: {slug: {on, off}} in ms.
Needs ffmpeg."""
import array, json, os, subprocess, sys

root = os.path.join(os.path.dirname(__file__), "..", "demo", "public", "phonetics")
sounds = os.path.join(root, "sounds")
out = {}
for slug in sorted(os.listdir(sounds)):
    pcm = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", os.path.join(sounds, slug, "mouth.mp3"), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
        capture_output=True, check=True).stdout
    a = array.array("h"); a.frombytes(pcm)
    w = 80  # 10 ms windows
    env = [max(abs(x) for x in a[i:i + w]) for i in range(0, len(a), w)]
    thr = max(env) * 0.06
    idx = [i for i, e in enumerate(env) if e > thr]
    out[slug] = {"on": idx[0] * 10, "off": idx[-1] * 10 + 10}
json.dump(out, open(os.path.join(root, "timing.json"), "w"), indent=1)
print(len(out), "sounds", file=sys.stderr)
