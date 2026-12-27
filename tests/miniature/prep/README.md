# Reproduce the C06 comparison

Use a disposable checkout of the C06 evidence revision with full history and the pinned C04 and C05 objects. Run at repository root on Linux with Python 3.12, Playwright, Pillow, Chromium at /usr/bin/chromium, Node and playwright-core. The historical loaders expect the older standalone comparison files even when they are not executed. Only the test inputs below go into ignored dist. Keep all playables separate.

```bash
set -e
T=tests/miniature/prep
mkdir -p dist/pinned
cp artifacts/*/*.html dist/
git show 069d77e3151d540d9a7bcfc0d0cc7e320316eedc:artifacts/P-VIS-03-P02-C04/Veilwards_P-VIS-03-P02-C04_Fluid_Formation_Solo.html >dist/C04_Fluid_Formation.html
git show 113ac81bc08732d2c976f3a430304a48ff0ea20a:artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html >dist/C05_Mid_Weight_Momentum.html
git archive dcfa23358f5408adc03281b081fd2cd6c56ce096 tests/miniature/momentum | tar -x -C dist/pinned
python3 -B "$T/provenance.py"
python3 -B "$T/capture.py"
python3 -B "$T/check.py"
python3 -B "$T/extra.py"
python3 -B "$T/views.py"
python3 -B "$T/profile.py"
python3 -B "$T/offline.py" dist/*C06*html
python3 verify.py
node tests/individual-animation.mjs
mkdir -p dist/three
cp handoff-context/three/build/three.core.min.js dist/three/
cp handoff-context/three/build/three.module.min.js dist/three/three.module.js
THREE_BUILD_DIR="$PWD/dist/three" node --test tests/training-damage-containment.browser.mjs
```

On slow software Chromium the optional Node argument `--require ./tests/miniature/prep/navigation.cjs` extends the fixture navigation timeout only. Use it before --test. C05 and C06 embed the current commit and runtime tree. Rebuild each **from its own implementation checkout** with tools/build_miniature_momentum.py or tools/build_miniature_preparation.py and handoff-context/three/build as the argument. provenance.py does this and compares the entire output with the archived artifact and replay input.

## Reading the evidence

The clock-role ZIPs store both captures verbatim. Unzip into dist/sealed/40, dist/sealed/20 or dist/sealed/mixed to rerun check.py without another capture. Each gzip member holds one JSON array, tagged A for C05 or B for C06. The frame index follows simulation steps including the initial reset. Commands occur before the associated step. Fixed 20 ms runs split each 40 ms interval. Irregular runs cycle 9/31, 27/13, 16/24 and 33/7 ms.

- auth is the exact serialized tuple of seeded generator state, network mode and slot, simulation state including the combat ledger, transient combat events, physical resolutions, and each squad's momentum history and effective speed cap. record.js tags non-finite numbers, undefined, sets and maps. State is sampled after the viewer for rendered steps. Order fixtures also collect simulation-only samples. This checks observable data and uses source identity for unchanged internal machinery.
- root holds x, z, heading, requested heading, turn progress, route count, scalar velocity, hits, HP, attack timer, target ID and main action count. Members include logical heading, visible base x/z, display yaw, beat, stride, ready, swing, body and weapon matrices and two world-space boot centers. Pivot metadata gives scheduled start, support side, weight, cancellation and incoming heading. Feet use the existing geometry's 0.057 tile half-height and 0.004 ground bias.
- Orders ZIPs use the same A/B naming. The excluded entries are the pinned C05 control probes. Each renderer stress entry contains canonical tuples and selected combat cue data where drawn. The ten order entries use the pinned extra.js layouts with a canonical record prepended and machine-specific CPU measurement omitted. Frames and scenarios compare within a clock and draw schedule.
- check.py retains the historical inspector and feeds it the **submitted** heading after separately asserting exact A/B equality of logical heading. Movement phase uses actual station travel. The C03/C04 cross-candidate improvement assertions do not apply to a C05 parity test. The original test files are untouched.
- profile.json lists A then B. Each frame contains measured viewer time, total simulation-to-readback milliseconds, renderer calls, triangles, geometries and textures. Heap samples are separate Chromium allocation profiles. They can miss small or infrequent allocations.

Use cpu.py for repeated timings without readback, heap.py for reset-inclusive sampling after warmup, steady.py to stress a single already-active pose, and review.py for the centroid, threshold, overlap and profile summary. Run each with Python from the repository root as above. The hot pose test repeatedly evaluates the same instant in a disposable browser and does not represent a game frame. To replay the supplementary probe that substitutes squared distances in memory, use heap_control.py. That diagnostic never writes a playable.
