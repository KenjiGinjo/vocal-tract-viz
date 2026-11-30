/** Tiny DOM helpers shared by the demo modules. */

export const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Write text only when it differs: per-frame callers cost nothing while the text holds still. */
export function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}
