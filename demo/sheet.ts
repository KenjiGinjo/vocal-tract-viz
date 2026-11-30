/* <860px: the panel is a bottom sheet (open) that collapses to a mini bar. */
import { $, setText } from "./dom";
import { icon } from "./icons";

export type SheetState = "closed" | "mini" | "open";

export interface Sheet {
  set(state: SheetState): void;
  /** Copy the panel's symbol, name and caption into the mini bar. */
  sync(): void;
}

/** `playable` says whether a sound is loaded (the mini bar then shows the step number and a play button). */
export function createSheet(playable: () => boolean): Sheet {
  const miniSym = $("#miniSym");
  const miniName = $("#miniName");
  const miniCap = $("#miniCap");
  const miniPlay = $<HTMLButtonElement>("#miniPlay");
  const sym = $("#sym");
  const name = $("#name");
  const vtag = $("#vtag");
  const cap = $("#cap");
  const capN = $("#capN");

  const sheet: Sheet = {
    set(state) {
      document.body.dataset.sheet = state;
      sheet.sync();
    },
    sync() {
      setText(miniSym, sym.textContent ?? "");
      setText(miniName, [name.textContent, vtag.hidden ? "" : vtag.textContent].filter(Boolean).join(" · "));
      const ok = playable();
      setText(miniCap, ok ? `${capN.textContent} ${cap.textContent}` : (cap.textContent ?? ""));
      miniPlay.hidden = !ok;
    },
  };

  $("#collapse").innerHTML = icon("down");
  $("#miniOpen").innerHTML = icon("up");
  $("#collapse").addEventListener("click", () => sheet.set("mini"));
  $("#scrim").addEventListener("click", () => sheet.set("mini"));
  $("#miniOpen").addEventListener("click", () => sheet.set("open"));
  $("#miniInfo").addEventListener("click", () => sheet.set("open"));
  return sheet;
}
