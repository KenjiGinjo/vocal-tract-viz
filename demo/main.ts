import { VocalTract } from "vocal-tract-viz";
import "./style.css";
import { SOUND } from "./data";
import { clearSelection, paintChart } from "./chart";
import { $ } from "./dom";
import { Mouth } from "./mouth";
import { Player } from "./player";
import { createSheet } from "./sheet";
import { loadTiming } from "./timing";

const diagram = $("#diagram");
const player = new Player({
  vt: new VocalTract(diagram, { labels: false }),
  mouth: new Mouth($("#front")),
});
const sheet = createSheet(() => player.loaded);

const sym = $("#sym");
const nameEl = $("#name");
const how = $("#how");

function show(): void {
  $("#empty").hidden = true;
  $("#stage").hidden = false;
}

function openSound(symbol: string, btn: HTMLElement): void {
  const s = SOUND[symbol];
  if (!s) return;
  clearSelection();
  btn.classList.add("on");
  show();
  sym.textContent = `/${symbol}/`;
  nameEl.textContent = s.n;
  how.textContent = s.how;
  how.hidden = false;
  $("#player").hidden = false;
  player.start(symbol);
  sheet.set("open");
}

function showRest(): void {
  player.rest();
  clearSelection();
  show();
  sym.textContent = "默认";
  nameEl.textContent = "默认位置 · 嘴巴自然放松";
  how.hidden = true;
  $("#player").hidden = true;
  sheet.sync();
}

loadTiming();
paintChart($("#chart"), openSound);
showRest(); // on small screens the sheet stays closed until the first tap
