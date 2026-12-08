/* IPA → asset folder (same rules as VocalAce's `ipaToSlug` for chart sounds). */
const SEQUENCES: [string, string][] = [
  ["ɑːr", "ar-open-long"], ["ɔːr", "or-round-long"], ["ɝː", "er-stressed-long"], ["ɑː", "a-open-long"],
  ["iː", "i-long"], ["uː", "u-long"], ["eɪ", "ay"], ["aɪ", "a-eye"], ["ɔɪ", "oi"], ["aʊ", "a-ow"], ["oʊ", "o-oh"],
  ["ɪr", "i-short-r"], ["ʊr", "u-shortr"], ["tʃ", "ch"], ["dʒ", "j-consonant"], ["t̬", "t-flap"],
];
const CHARS: Record<string, string> = {
  ɪ: "i-short", æ: "ae", ʊ: "u-short", ʌ: "uh", ə: "schwa", ɝ: "er-stressed", ɚ: "er-unstressed",
  ɑ: "a-open", ɔ: "aw", ɫ: "l-dark", ʃ: "sh", ʒ: "zh", θ: "th-voiceless", ð: "th-voiced", ŋ: "ng", ɡ: "g",
};

export function slugOf(sym: string): string {
  let s = sym;
  for (const [from, to] of SEQUENCES) s = s.split(from).join(to);
  let out = "";
  for (const ch of s) out += CHARS[ch] ?? (/[a-z0-9-]/i.test(ch) ? ch.toLowerCase() : "-");
  return out.replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase();
}
