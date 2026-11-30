# vocal-tract-viz

[Live demo](https://kenjiginjo.github.io/vocal-tract-viz/) — IPA chart, click a sound to see the side-view animation.

A mid-sagittal (side-view) model of the speech organs, drawn as SVG. It knows nothing about sounds or the IPA: give it a number for each moving part and it draws the head. TypeScript, zero runtime dependencies.

```ts
import { VocalTract } from "vocal-tract-viz";

const vt = new VocalTract(document.querySelector("#diagram")!);
vt.set({ tongueFront: 0.9, tongueHeight: 0.6, tipLift: 1, jawOpen: 0.26 }); // an alveolar position
vt.reset(); // back to the relaxed mouth
```

## API

| | |
| --- | --- |
| `new VocalTract(host)` / `VocalTract.create(host)` / `create(host)` | draw into `host` |
| `vt.set(patch, ms?)` | apply parameters; omitted ones keep their value. `ms` is a running clock (ms) for the small jitters |
| `vt.reset()` | every parameter back to `DEFAULTS` |
| `vt.get()` | a copy of the current parameters |
| `vt.element` | the `<svg>` |
| `DEFAULTS`, `CONTACT` | the relaxed mouth; `contact` coordinates per place of articulation |

## Parameters (`VocalTractParams`, all 0..1 unless noted)

| | |
| --- | --- |
| `tongueFront` | hump of the tongue: 0 pulled back, 1 pushed forward |
| `tongueHeight` | 0 flat, 1 close to the palate |
| `tipLift` | the front lifts, the tip points to the ridge behind the teeth |
| `tipForward` | the tip pushes forward: onto the back of the upper teeth, and out between the teeth at 1 (/θ ð/) |
| `tongueSqueeze` | extra hump lift, to seal or narrow the airway |
| `jawOpen` | 0 closed, 1 wide (0.3 relaxed) |
| `lipRound` | lips pushed forward and together (/u/) |
| `lipClose` | lips pressed together (/p b m/) |
| `lipTuck` | lower lip drawn up against the upper teeth (/f v/) |
| `velumLower` | soft palate: 0 raised, 1 lowered (nose open) |
| `voicing` | vocal folds vibrating (> 0.5) |
| `flowOral`, `flowNasal` | visibility of the airflow arrows |
| `closure`, `friction`, `burst` | marks at `contact`: touching, hissing, released |
| `contact: [x, y]` | where those marks are drawn; see `CONTACT` |

## Develop

```sh
npm install
npm run dev         # the demo: an IPA chart and a step-through player
npm run typecheck
npm run build       # dist/: ESM, UMD (global `VocalTract`) and .d.ts
npm run build:demo  # demo-dist/
```

## Layout

```
src/   params.ts (types, defaults)  geometry.ts (pure path math)  markup.ts (SVG)  model.ts (VocalTract)
demo/  the page: chart, per-sound timelines, player
```
