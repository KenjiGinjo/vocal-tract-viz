import { CHART, VOICELESS, type Cell } from "vocal-tract-viz/en-us";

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
  return b;
}

function section(title: string, cls: string, items: readonly Cell[], kind: Kind): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "group";
  const h = document.createElement("h3");
  h.textContent = title;
  const c = document.createElement("span");
  c.className = "count";
  c.textContent = `${items.filter(Boolean).length} sounds`;
  h.appendChild(c);
  const cells = document.createElement("div");
  cells.className = `cells ${cls}`;
  cells.append(...items.map(it => makeCell(it, kind)));
  wrap.append(h, cells);
  return wrap;
}

/** Draw the IPA chart into `host`; `onPick` fires when a sound is clicked (one listener for the whole chart). */
export function paintChart(host: HTMLElement, onPick: (symbol: string, button: HTMLElement) => void): void {
  const c = CHART;
  host.append(
    section("Vowels", "vgrid", c.vowels, "vowel"),
    section("Weak & r-coloured", "wgrid", c.weak, "vowel"),
    section("Diphthongs", "dgrid", c.diph, "vowel"),
    section("Vowel + r", "dgrid", c.rvowels, "vowel"),
    section("Consonants", "cgrid", c.cons, "cons"),
    section("Allophones", "wgrid", c.flap, "cons"),
  );
  host.addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(".cell[data-sym]");
    if (b?.dataset.sym) onPick(b.dataset.sym, b);
  });
}

export function clearSelection(): void {
  document.querySelectorAll(".cell.on").forEach(el => el.classList.remove("on"));
}
