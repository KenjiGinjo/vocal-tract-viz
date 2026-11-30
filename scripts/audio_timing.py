#!/usr/bin/env python3
"""Measure when speech really starts and ends inside each <slug>/mouth.mp3 of demo/public/phonetics/sounds
and demo/public/words (the viseme times in mouth.json run ~100 ms early).
Writes timing.json next to each: {slug: {on, off}} in ms. Needs ffmpeg."""
import array, json, os, subprocess, sys

pub = os.path.join(os.path.dirname(__file__), "..", "demo", "public")
targets = [(os.path.join(pub, "phonetics", "sounds"), os.path.join(pub, "phonetics", "timing.json")),
           (os.path.join(pub, "words"), os.path.join(pub, "words", "timing.json"))]
for folder, dest in targets:
    out = {}
    for slug in sorted(os.listdir(folder)):
        mp3 = os.path.join(folder, slug, "mouth.mp3")
        if not os.path.isfile(mp3):
            continue
        pcm = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", mp3, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
            capture_output=True, check=True).stdout
        a = array.array("h"); a.frombytes(pcm)
        w = 80  # 10 ms windows
        env = [max(abs(x) for x in a[i:i + w]) for i in range(0, len(a), w)]
        thr = max(env) * 0.06
        idx = [i for i, e in enumerate(env) if e > thr]
        out[slug] = {"on": idx[0] * 10, "off": idx[-1] * 10 + 10}
    json.dump(out, open(dest, "w"), indent=1)
    print(len(out), "in", folder, file=sys.stderr)
