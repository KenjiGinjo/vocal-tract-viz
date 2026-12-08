/** VocalAce course pages that mention a chart sound. Labels match course.vocalace.com. */

export const COURSE_ORIGIN = "https://course.vocalace.com";

export interface Lesson {
  label: string;
  slug: string;
  /** Chart symbols this lesson is about, when the label has no IPA (or uses a different spelling). */
  extra?: readonly string[];
}

/** Phonetics, plus later pages whose sidebar label names a sound. */
export const LESSONS: readonly Lesson[] = [
  { label: "/iː/ vs /ɪ/", slug: "1-phonetics/1-1/i-vs-ih" },
  { label: "/æ/ vs /e/", slug: "1-phonetics/1-1/ae-vs-e" },
  { label: "/æ/ vs /ɑː/", slug: "1-phonetics/1-1/ae-vs-aa" },
  { label: "/ʌ/", slug: "1-phonetics/1-1/uh" },
  { label: "/ʊ/ vs /uː/", slug: "1-phonetics/1-1/u-vs-uu" },
  { label: "/ɑː/", slug: "1-phonetics/1-1/aa" },
  { label: "/ə/", slug: "1-phonetics/1-2/schwa" },
  { label: "/ɝː/", slug: "1-phonetics/1-2/er" },
  { label: "/ɚ/", slug: "1-phonetics/1-2/er-weak" },
  { label: "/ʌ/ vs /ə/", slug: "1-phonetics/1-2/uh-vs-schwa" },
  { label: "/eɪ/", slug: "1-phonetics/1-3/ey" },
  { label: "/aɪ/", slug: "1-phonetics/1-3/ay" },
  { label: "/ɔɪ/", slug: "1-phonetics/1-3/oy" },
  { label: "/aʊ/", slug: "1-phonetics/1-3/aw" },
  { label: "/oʊ/", slug: "1-phonetics/1-3/ow" },
  { label: "/ɑːr/", slug: "1-phonetics/1-4/ar" },
  { label: "/ɔːr/", slug: "1-phonetics/1-4/or" },
  { label: "/ɪr/", slug: "1-phonetics/1-4/ir" },
  { label: "/eɪr/", slug: "1-phonetics/1-4/air", extra: ["er"] },
  { label: "/ʊr/", slug: "1-phonetics/1-4/ur" },
  { label: "/θ/ vs /s/", slug: "1-phonetics/1-5/th-s" },
  { label: "/ð/ vs /d/", slug: "1-phonetics/1-5/th-d" },
  { label: "/v/ vs /w/", slug: "1-phonetics/1-5/v-w" },
  { label: "/l/ vs /r/", slug: "1-phonetics/1-5/l-r" },
  { label: "/n/ vs /ŋ/", slug: "1-phonetics/1-5/n-ng" },
  { label: "/ʃ/ vs /s/", slug: "1-phonetics/1-5/sh-s" },
  { label: "/tʃ/ vs /dʒ/", slug: "1-phonetics/1-5/ch-j" },
  { label: "词首送气", slug: "1-phonetics/1-5/ptk", extra: ["p", "t", "k"] },
  { label: "明 L / 暗 L", slug: "1-phonetics/1-5/dark-l", extra: ["l", "ɫ"] },
  { label: "/θr/", slug: "1-phonetics/1-5/th-r" },
  { label: "/z/ vs /s/", slug: "1-phonetics/1-5/s-z" },
  { label: "T 闪音", slug: "1-phonetics/1-7/flap", extra: ["t̬"] },
  { label: "/æ/ 高频词", slug: "2-phonics/2-2/ae" },
  { label: "th 高频词", slug: "2-phonics/2-2/th", extra: ["θ", "ð"] },
  { label: "/r/ 高频词", slug: "2-phonics/2-2/r" },
  { label: "闪音高频词", slug: "2-phonics/2-2/flap", extra: ["t̬"] },
  { label: "/ɝː/ 高频词", slug: "2-phonics/2-2/er" },
  { label: "自查 /æ/", slug: "10-fluency/10-2/ae" },
  { label: "自查 th", slug: "10-fluency/10-2/th", extra: ["θ", "ð"] },
  { label: "自查 /r/", slug: "10-fluency/10-2/r" },
  { label: "自查 /v/", slug: "10-fluency/10-2/vw", extra: ["w"] },
  { label: "自查闪音", slug: "10-fluency/10-2/flap", extra: ["t̬"] },
  { label: "自查 /ɝː/", slug: "10-fluency/10-2/er" },
];

const IPA = /\/([^/]+)\//g;

function symbolsOf(lesson: Lesson): string[] {
  const out = [...(lesson.extra ?? [])];
  for (const m of lesson.label.matchAll(IPA)) out.push(m[1]);
  return out;
}

export function lessonUrl(slug: string): string {
  return `${COURSE_ORIGIN}/${slug}/`;
}

export function lessonsFor(symbol: string): Lesson[] {
  return LESSONS.filter(l => symbolsOf(l).includes(symbol));
}

export function paintLessons(host: HTMLElement, symbol: string): void {
  const items = lessonsFor(symbol);
  host.hidden = items.length === 0;
  const ul = host.querySelector("ul");
  if (!ul) return;
  ul.replaceChildren(
    ...items.map(l => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = lessonUrl(l.slug);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = l.label;
      li.append(a);
      return li;
    }),
  );
}
