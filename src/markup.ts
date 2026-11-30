/* The SVG: static artwork plus empty slots (`data-part`) that the model fills in each frame. */
import {
  AIR_NASAL, AIR_ORAL, CHIN_A, TONGUE_BOTTOM, VELUM_SHAPE, WALL_FRONT,
} from "./geometry";

const COL = {
  cav: "#e9f1f5",
  tis: "#f3dfd0",
  tis2: "#e6c4ae",
  lip: "#dc8f84",
  vel: "#efc5b6",
  uvu: "#e3a89a",
  ton: "#e0645c",
  tonLine: "#a93a33",
  tee: "#fffdf8",
  ink: "#4a382c",
  note: "#6b5a4d",
} as const;

/** Every slot the model draws into. */
export const PART_NAMES = [
  "jaw", "tongue", "velum", "velumTop", "chinLine", "chinSkin",
  "airOral", "airNasal", "closure", "friction", "burst",
  "folds", "larynx", "buzz",
  "bridge", "bridgeFill", "bridgeLine",
  "upLip", "upLipFill", "upLipLine", "lowLip", "lowLipFill", "lowLipLine",
] as const;
export type PartName = (typeof PART_NAMES)[number];

/** The four captions drawn on the diagram. An empty string leaves that caption out. */
export interface Labels {
  tongue: string;
  velum: string;
  nasalCavity: string;
  vocalFolds: string;
}

export const DEFAULT_LABELS: Readonly<Labels> = Object.freeze({
  tongue: "舌头",
  velum: "软腭",
  nasalCavity: "鼻腔",
  vocalFolds: "声带",
});

const UID = "@@uid@@";
let staticArt: string | undefined;

const escapeXml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function labelMarkup(l: Labels): string {
  const out: string[] = [];
  if (l.tongue) out.push(`<text x="560" y="568" text-anchor="middle" font-size="32" font-weight="700" fill="#ffffff">${escapeXml(l.tongue)}</text>`);
  if (l.velum) out.push(`<text x="690" y="236" text-anchor="middle" font-size="28" fill="${COL.note}">${escapeXml(l.velum)}</text>`);
  if (l.nasalCavity) out.push(`<text x="420" y="150" text-anchor="middle" font-size="28" fill="${COL.note}">${escapeXml(l.nasalCavity)}</text>`);
  if (l.vocalFolds) {
    out.push(`<text x="596" y="950" text-anchor="end" font-size="28" fill="${COL.note}">${escapeXml(l.vocalFolds)}</text>`);
    out.push(`<path d="M 604,944 L 640,938" stroke="${COL.note}" stroke-width="2" opacity="0.7"/>`);
  }
  return out.join("");
}

/** The SVG for one instance. The artwork is built once; only the ids and the captions differ per call. */
export function buildMarkup(uid: string, labels: Labels = DEFAULT_LABELS): string {
  staticArt ??= buildArt();
  return staticArt.split(UID).join(uid) + labelMarkup(labels) + "</svg>";
}

function buildArt(): string {
  const uid = UID;
  const line = `stroke="${COL.ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"`;
  const dots = `fill="none" stroke="${COL.ink}" stroke-opacity=".55" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0.1 8"`;
  const arrow = `${uid}-arrow`;
  const gradUp = `${uid}-lipU`;
  const gradLow = `${uid}-lipL`;
  let waves = "";
  for (let i = 0; i < 3; i++) {
    waves += `<path d="M ${i * 7},-6 q 4,5 0,10" fill="none" stroke="#d8453a" stroke-width="1.8"/>`;
  }

  return [
    `<svg class="vt" viewBox="0 0 836 1060" role="img" aria-label="Animated mid-sagittal view of the mouth">`,
    `<defs>`,
    `<marker id="${arrow}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0,0 L 10,5 L 0,10 z" fill="#0b6e6a"/></marker>`,
    `<linearGradient id="${gradUp}" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="350"><stop offset="0" stop-color="${COL.tis}"/><stop offset="1" stop-color="${COL.lip}"/></linearGradient>`,
    `<linearGradient id="${gradLow}" gradientUnits="userSpaceOnUse" x1="0" y1="578" x2="0" y2="540"><stop offset="0" stop-color="${COL.tis}"/><stop offset="1" stop-color="${COL.lip}"/></linearGradient>`,
    `</defs>`,
    `<rect x="0" y="0" width="836" height="1060" rx="40" fill="#ffffff"/>`,

    // cavities
    `<path fill="${COL.cav}" d="M160,0 C100,52 74,92 80,128 C86,160 106,184 100,195 L130,235 L335,230 C345,240 400,248 500,250 C580,252 630,258 665,262 L675,262 C740,262 782,285 797,340 C792,310 786,298 780,290 C740,200 680,90 640,0 Z"/>`,
    `<path fill="${COL.cav}" d="${VELUM_SHAPE}"/>`,
    `<path fill="${COL.cav}" d="M228,438 L244,414 C270,392 300,362 350,332 C395,310 430,300 470,298 C520,296 560,300 590,303 C640,310 700,316 730,332 C750,347 758,385 772,412 L788,404 L798,420 L800,700 L802,1060 L650,1060 ${WALL_FRONT} L715,745 ${TONGUE_BOTTOM} L312,538 L273,486 L262,478 Z"/>`,

    // throat tissue, and the skin under the chin (redrawn every frame)
    `<path fill="${COL.tis}" d="M450,852 C490,868 506,900 510,930 C516,980 522,1020 530,1060 L650,1060 ${WALL_FRONT} L715,746 L600,640 L440,690 Z"/>`,
    `<path data-part="chinSkin" fill="${COL.tis}" d=""/>`,

    // upper face, palate, ridge
    `<path fill="${COL.tis}" d="M130,235 C142,268 132,305 112,336 C98,360 100,388 124,402 C152,412 188,404 212,388 L226,368 C250,340 300,270 335,230 Z"/>`,
    `<path fill="${COL.tis}" d="M226,368 C250,340 300,270 335,230 C345,240 400,248 500,250 C580,252 630,258 665,262 L585,298 L590,303 C560,300 520,296 470,298 C430,300 395,310 350,332 C300,362 270,392 244,414 Z"/>`,
    `<path fill="${COL.lip}" d="M112,336 C98,360 100,388 124,402 C152,412 188,404 212,388 L226,368 C196,352 148,336 112,336 Z"/>`,
    `<path fill="${COL.tis2}" d="M246,412 C262,398 282,382 300,364 C282,356 258,366 240,380 Z"/>`,

    // fixed outlines
    `<g fill="none" ${line}>`,
    `<path d="M130,235 C142,268 132,305 112,336 C98,360 100,388 124,402 C152,412 188,404 212,388"/>`,
    `<path d="M244,414 C270,392 300,362 350,332 C395,310 430,300 470,298 C520,296 560,300 590,303"/>`,
    `<path d="M640,0 C680,90 740,200 780,290 C800,340 800,420 800,520 L800,700 L802,1060"/>`,
    `<path d="M450,852 C490,868 506,900 510,930 C516,980 522,1020 530,1060"/>`,
    `<path d="M752,772 C745,788 728,806 706,832 C672,872 638,915 628,955 C622,985 636,1020 650,1060"/>`,
    `<path fill="${COL.tis}" d="M115,0 C60,40 10,95 18,150 C24,190 80,215 100,195 C106,184 86,160 80,128 C74,92 100,52 160,0 Z"/>`,
    `</g>`,
    `<path ${dots} d="M226,368 C250,340 300,270 335,230 C345,240 400,248 500,250 C580,252 630,258 665,262 L585,298"/>`,

    // soft palate: swings about the back of the hard palate
    `<g data-part="velum">`,
    `<path fill="${COL.vel}" d="${VELUM_SHAPE}"/>`,
    `<path fill="${COL.uvu}" d="M748,345 C758,385 762,402 772,412 C782,418 792,410 797,398 L797,345 C780,325 758,330 748,345 Z"/>`,
    // top edge: only outlined once the palate swings away from the hard-palate tail
    `<path data-part="velumTop" opacity="0" fill="none" ${line} d="M590,303 L585,298 L665,262 L675,262"/>`,
    `<path fill="none" ${line} d="M675,262 C740,262 782,285 797,340 M590,303 C640,310 700,316 730,332 C750,347 758,385 772,412 C782,418 792,410 797,398"/>`,
    `</g>`,

    // jaw: lower lip, chin, lower tooth and the tongue ride together
    `<g data-part="jaw">`,
    `<path fill="${COL.tis}" d="${CHIN_A} L420,700 L380,600 L355,548 L312,538 L273,486 C263,476 248,479 245,492 Z"/>`,
    `<path fill="${COL.lip}" d="M245,492 C230,486 192,484 174,500 C160,516 164,544 184,566 C214,548 240,540 262,538 C252,520 245,505 245,492 Z"/>`,
    `<path fill="none" ${line} d="${CHIN_A}"/>`,
    `<path ${dots} d="M262,538 C290,560 296,600 290,650 C284,700 270,740 270,740 C300,775 330,785 352,790 C362,740 368,690 366,640 C364,600 340,560 312,540"/>`,
    `<path data-part="tongue" fill="${COL.ton}" stroke="${COL.tonLine}" stroke-width="3.2" stroke-linejoin="round" d=""/>`,
    // the lower lip, rebuilt while the lips round; behind the lower tooth
    `<g data-part="lowLip" opacity="0"><path data-part="lowLipFill" fill="url(#${gradLow})" d=""/><path data-part="lowLipLine" fill="none" ${line} d=""/></g>`,
    `<path fill="${COL.tee}" stroke="${COL.ink}" stroke-width="3.2" stroke-linejoin="round" d="M243,492 C248,479 263,475 273,486 C288,501 300,520 312,538 C300,548 272,548 262,538 C252,520 245,505 243,492 Z"/>`,
    `</g>`,
    `<path data-part="chinLine" fill="none" ${line} d=""/>`,

    // the upper lip, behind the upper tooth
    `<g data-part="upLip" opacity="0"><path data-part="upLipFill" fill="url(#${gradUp})" d=""/><path data-part="upLipLine" fill="none" ${line} d=""/></g>`,
    // upper incisor
    `<path fill="${COL.tee}" stroke="${COL.ink}" stroke-width="3.2" stroke-linejoin="round" d="M214,372 C208,386 203,398 204,414 C205,430 214,438 224,434 C236,428 244,418 246,410 L227,372 Z"/>`,

    // larynx
    `<g stroke="${COL.ink}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">`,
    `<path fill="none" stroke-width="2.4" stroke-opacity=".5" d="M631,990 L651,992 M634,1015 L654,1017 M641,1040 L661,1042"/>`,
    `<path fill="${COL.tis2}" d="M752,858 C746,880 748,920 750,960 L752,1060 L800,1060 L800,900 C800,870 790,850 775,848 C765,846 756,850 752,858 Z"/>`,
    `<path fill="${COL.tis2}" d="M722,792 C716,770 735,742 758,728 C772,724 777,742 769,760 C761,779 741,798 722,792 Z"/>`,
    `<g data-part="larynx">`,
    `<path data-part="buzz" d="M 706,926 q 14,12 0,24 M 728,918 q 20,20 0,40" fill="none" stroke="#c0392b" stroke-width="3" opacity="0"/>`,
    `<path data-part="folds" fill="#c97b72" stroke-width="2.6" d="M641,926 L690,935 Q700,939 690,944 L633,951 Z"/>`,
    `</g></g>`,

    // lips pressed together (p b m)
    `<g data-part="bridge" opacity="0"><path data-part="bridgeFill" fill="${COL.lip}" d=""/><path data-part="bridgeLine" fill="none" ${line} d=""/></g>`,

    // airflow follows the same centre-lines
    `<path data-part="airOral" fill="none" stroke="#0b6e6a" stroke-width="7" stroke-dasharray="16 16" marker-end="url(#${arrow})" opacity="0" d="${AIR_ORAL}"/>`,
    `<path data-part="airNasal" fill="none" stroke="#0b6e6a" stroke-width="7" stroke-dasharray="16 16" marker-end="url(#${arrow})" opacity="0" d="${AIR_NASAL}"/>`,

    // closure, friction, release
    `<circle data-part="burst" cx="0" cy="0" r="12" fill="none" stroke="#d8453a" stroke-width="7" opacity="0"/>`,
    `<circle data-part="closure" cx="0" cy="0" r="21" fill="#d8453a" opacity="0"/>`,
    `<g data-part="friction" transform="translate(8,8) scale(3)" opacity="0">${waves}</g>`,

  ].join("");
}
