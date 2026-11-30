import { VocalTract } from "vocal-tract-viz";
import "./style.css";
import { SOUND } from "./data";
import { clearSelection, paintChart } from "./chart";
import { $ } from "./dom";
import { Mouth } from "./mouth";
import { Player } from "./player";
import { createSheet } from "./sheet";
import { loadTiming } from "./timing";

const sheet = createSheet(() => player.loaded);
const player = new Player({
  vt: new VocalTract($("#diagram")),
  mouth: new Mouth($("#front")),
  onStep: () => sheet.sync(),
});

const sym = $("#sym");
const nameEl = $("#name");
const how = $("#how");
const vtag = $("#vtag");
const restBtn = $("#restBtn");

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
  restBtn.classList.remove("on");
  player.start(symbol);
  // a property of the sound, not of the animation frame: shown statically
  vtag.textContent = player.ctx.voiced ? "声带振动" : "声带不振";
  vtag.classList.toggle("on", player.ctx.voiced);
  vtag.hidden = false;
  sheet.set("open");
}

function showRest(): void {
  player.rest();
  vtag.hidden = true;
  clearSelection();
  restBtn.classList.add("on");
  show();
  sym.textContent = "默认";
  nameEl.textContent = "默认位置 · 嘴巴自然放松";
  how.hidden = true;
  $("#player").hidden = true;
  sheet.sync();
}

restBtn.addEventListener("click", () => {
  showRest();
  sheet.set("open");
});

loadTiming();
paintChart($("#chart"), openSound);
showRest(); // on small screens the sheet stays closed until the first tap
