import { VocalTract } from "vocal-tract-viz";
import "./style.css";
import { $ } from "./dom";
import { Mouth } from "./mouth";
import { Player } from "./player";
import { WORDS, type WordEntry } from "./wordData";
import { wordClip } from "vocal-tract-viz/en-us";

const player = new Player({
  vt: new VocalTract($("#diagram"), { labels: false }),
  mouth: new Mouth($("#front")),
});

/* When speech really starts / ends inside each word's mp3 (ms), measured by scripts/audio_timing.py. */
const timing: Promise<Record<string, { on: number; off: number }>> = fetch("words/timing.json")
  .then(r => r.json())
  .catch(() => ({}));

const list = $("#words");
let token = 0;

async function open(w: WordEntry, btn: HTMLElement): Promise<void> {
  const mine = ++token;
  list.querySelectorAll(".on").forEach(b => b.classList.remove("on"));
  btn.classList.add("on");
  $("#sym").textContent = w.text;
  $("#ipa").textContent = w.ipa;
  $("#how").textContent = w.note;
  const sp = (await timing)[w.id] ?? { on: 150, off: 450 };
  if (mine !== token) return;
  player.start(wordClip(`words/${w.id}`, w.phones, sp));
}

for (const w of WORDS) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "word";
  b.innerHTML = `<span class="w"></span><span class="p"></span>`;
  b.children[0].textContent = w.text;
  b.children[1].textContent = w.ipa;
  b.addEventListener("click", () => void open(w, b));
  list.append(b);
}
void open(WORDS[0], list.children[0] as HTMLElement);
