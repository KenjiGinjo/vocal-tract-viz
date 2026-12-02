import { VocalTract } from "vocal-tract-viz";
import "./style.css";
import { SOUND } from "vocal-tract-viz/en-us";
import { HINT } from "./data";
import { soundClip } from "./clip";
import { clearSelection, paintChart } from "./chart";
import { $ } from "./dom";
import { paintLessons } from "./lessons";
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

function openSound(symbol: string, btn: HTMLElement, openSheet = true): void {
  if (!SOUND[symbol]) return;
  const hint = HINT[symbol];
  clearSelection();
  btn.classList.add("on");
  show();
  sym.textContent = `/${symbol}/`;
  nameEl.textContent = hint?.n ?? "";
  how.textContent = hint?.how ?? "";
  how.hidden = false;
  paintLessons($("#lessons"), symbol);
  $("#player").hidden = false;
  player.start(soundClip(symbol));
  if (openSheet) sheet.set("open");
  else sheet.sync();
}

loadTiming();
paintChart($("#chart"), openSound);
const first = $("#chart .cell[data-sym]");
openSound(first.dataset.sym!, first, false);
