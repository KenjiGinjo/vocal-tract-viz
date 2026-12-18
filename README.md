# vocal-tract-viz

[Live demo](https://kenjiginjo.github.io/vocal-tract-viz/) — IPA chart, click a sound to see the side-view animation.

A mid-sagittal (side-view) model of the speech organs, drawn as SVG. It knows nothing about sounds or the IPA: give it a number for each moving part and it draws the head. TypeScript, zero runtime dependencies.

Built for [Vocalace](https://www.vocalace.com/) mouth and phoneme animation. The same side view is on the [mouth page](https://www.vocalace.com/phonetics/mouth/).

```ts
import { VocalTract } from "vocal-tract-viz";
import { soundClip, wordClip } from "vocal-tract-viz/en-us";

const vt = new VocalTract(document.querySelector("#diagram")!);
vt.set({ tongueFront: 0.9, tongueHeight: 0.6, tipLift: 1, jawOpen: 0.26 }); // an alveolar position
vt.reset(); // back to the relaxed mouth

const clip = soundClip("æ", { src: "phonetics/sounds/ae", speech: { on: 210, off: 420 } });
vt.set(clip.params(0));
```

## API

| | |
| --- | --- |
| `new VocalTract(host, options?)` | draw into `host`. `options.labels`: override the captions (`{ tongue, velum, nasalCavity, vocalFolds }`, default Chinese) or `false` to hide them |
| `vt.set(patch, ms?)` | apply parameters; omitted ones keep their value. `ms` is a running clock (ms) for the small jitters. Only what changed touches the DOM |
| `vt.reset()` | every parameter back to `DEFAULTS` |
| `vt.get()` | a copy of the current parameters |
| `vt.destroy()` | remove the diagram; the instance is inert afterwards |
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
npm test            # golden-master SVG snapshot + model + demo timeline tests
npm run build       # dist/: ESM, UMD (global `VocalTract`) and .d.ts
npm run build:demo  # demo-dist/
```

## Layout

```
src/        params.ts  geometry.ts  markup.ts  model.ts (VocalTract; knows nothing about IPA)
src/en-us/  SOUND, soundClip, wordClip, slugOf — US English chart → mouth timeline
demo/       player, front mouth, IPA chart UI, words.html
test/       golden.test.ts pins the exact SVG output; `UPDATE_GOLDEN=1 npm test` re-records it
```

## `vocal-tract-viz/en-us`

Give `soundClip` / `wordClip` a sound (or a list of phones) plus where speech sits in the mp3. They return a `Clip`: `params(t)` for the model, `snd` where audio starts on the timeline, `segments` for each sound's span. The library does not fetch. The chart includes dark /ɫ/ and the weak /u/ of *actual*.

## Breaking changes in 0.2

- `VocalTract.create(host)` and `create(host)` are gone: use `new VocalTract(host)`.
- `set()` ignores `undefined` values instead of writing `NaN`.
- New: `destroy()`, `options.labels`.
