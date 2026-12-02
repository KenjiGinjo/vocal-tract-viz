import type { Phone } from "vocal-tract-viz/en-us";

export interface WordEntry {
  /** Folder under public/words/. */
  id: string;
  text: string;
  /** US pronunciation: what the sounds are, in order. */
  ipa: string;
  /** What to watch for. */
  note: string;
  phones: readonly Phone[];
}

const P = (sym: string, w = 1): Phone => ({ sym, w });

export const WORDS: readonly WordEntry[] = [
  {
    id: "who", text: "who", ipa: "/huː/",
    note: "/h/ 只是一口气，嘴已经摆成 /uː/ 的圆唇。唇和舌根一路收紧，到最后都不用换。",
    phones: [P("h", 0.8), P("uː", 1.4)],
  },
  {
    id: "through", text: "through", ipa: "/θruː/",
    note: "舌尖从上下齿之间撤回来，直接卷向 /r/，不碰上齿龈。然后唇收圆成 /uː/。",
    phones: [P("θ", 1), P("r", 0.8), P("uː", 1.4)],
  },
  {
    id: "better", text: "better", ipa: "/ˈbet̬ɚ/",
    note: "两个元音中间的 t 变成闪音：舌尖只在上齿龈轻弹一下。最后 /ɚ/ 舌尖上翘，唇不圆。",
    phones: [P("b", 0.5), P("e", 1.1), P("t̬", 0.6), P("ɚ", 1.3)],
  },
  {
    id: "schedule", text: "schedule", ipa: "/ˈskedʒuːl/",
    note: "s 后面的 k 不送气；dʒ 先堵后放，舌面抬向硬腭；最后 /uː/ 收圆，舌尖抵上齿龈发 /l/。",
    phones: [P("s", 0.8), P("k", 1), P("e", 0.9), P("dʒ", 1), P("uː", 1.2), P("l", 0.9)],
  },
];
