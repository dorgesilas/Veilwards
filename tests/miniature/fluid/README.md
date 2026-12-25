# C04 fluid formation verification

Use a disposable checkout for reruns. The scripts write to `evidence/P-VIS-03-P02-C04`. They read the tracked C03 artifact and Stage 1 observations. No network access is needed by the game.

## Recreate the standalone build

Run the builder at clean commit `929fd25099f345e95c876b9600ace9f7073390e3` with Three.js 0.180.0. The generated build metadata includes the source commit, dirty flag and runtime tree. Run in two clean checkouts and compare the HTML with cmp. The two outputs in build.log were built before adding the artifact. The ordinary build comparison used a separate clean baseline checkout at `4ea2bca3ffb0e0ebd7f404a2dadba7d3a309d7ae` and the [existing normalizer](../../../evidence/P-VIS-03-P02-C01/normal.py) with sibling folders base and clean.

```sh
B=/workspace/node_modules/three/build
python3 build.py
python3 tools/build_miniature_fluid.py "$B"
python3 verify.py --test-name-pattern='Training Ground|formation|individual animation|occupancy|march speed|attack cadence|manual target|movement continuity|ordinary attack|regiment.*movement|lancer'
node tests/individual-animation.mjs
THREE_BUILD_DIR="$B" node --test tests/training-damage-containment.browser.mjs
```

## Replay from the evidence checkout

Use Python 3.12, Playwright, Chromium at /usr/bin/chromium, ImageMagick montage with DejaVu Sans and Matplotlib. The shared browser module also needs the frozen P-VIS-02 infantry Solo built with `python3 tools/build_infantry.py "$B"` at 599dfb95. Copy its P03-C02 HTML to dist alongside the tracked C01 Slim and C04 Solo files. The module checks the infantry reference SHA-256 before instrumenting it with the Training fixture. The commands below use the published Solo. For download verification the original run also compared the raw commit-pinned download with the tracked file and used that download for both smoke checks.

```sh
Q=tests/miniature/fluid
E=evidence/P-VIS-03-P02-C04
mkdir -p dist
cp artifacts/P-VIS-03-P02-C01/*.html artifacts/P-VIS-03-P02-C04/*.html dist/
python3 "$Q/identity.py" > "$E/identity.log"
for clock in 40 20 variable
do
  python3 "$Q/check.py" "$clock" > "$E/$clock.log"
done
python3 "$Q/verify_motion.py" > "$E/motion.log"
python3 "$Q/plot.py"
python3 "$Q/interrupt.py" > "$E/interrupt.log"
python3 "$Q/regress.py" manual > "$E/manual.log"
python3 "$Q/regress.py" review compare controls live > "$E/review.log"
python3 "$Q/frames.py" > "$E/frames.log"
python3 "$Q/rates.py" > "$E/rates.log"
python3 tests/miniature/smoke.py dist/*C04_Fluid* > "$E/smoke.log"
python3 "$Q/file_smoke.py" dist/*C04_Fluid* > "$E/file.log"
python3 "$Q/regress.py" controller > "$E/controller.log"
python3 "$Q/regress.py" performance > "$E/performance.log"
python3 "$Q/costs.py" > "$E/costs.log"
```

## Read the evidence

- [Schedules](../audit/common.py) and [record definitions](../audit/README.md) are unchanged. At 40 ms there is one compressed JSON trace per case. Each contains both squads in sim, submitted poses including weapon matrices for the selected squad, peer centers, flags, command, combat and turn records. C04 adds plan count, formed state and signed local velocity before final separation. Use adjacent off values to measure actual net correction. See the [probe](../organic/observe.js) and [underlying fields](../parity/trace.js).
- The first row is time zero. New commands execute just before their labeled sample. Other clocks double the step count after reset, using 20 ms or alternating 12 and 28 ms. C03 runs at the same clock. The shorter intervals retain summaries and selected frames. The full 40 ms comparison reads the verified Stage 1 traces. No cross-rate equality is assumed.
- Hit representation requires a swing above .8 tied to the true target and action time. Lancers also need readiness above .95. Motion checks at 40 ms include eligibility on every stroke start, finite finish, gait, group and peer gaps, weapon shafts and sword-edge direction. The shaft calculation is the C03 height-clipped centerline proxy. It does not model every triangle. Minimum assignments are checked against every permutation.
- Assignment counts remove the other squad's one initial placement per case. Plan counts measure the commanded group. The separate performance harness counts both. Plans and assignments measure work frequency. They cannot measure heap or duration.
- The 40 ms sheets are native gameplay and FX canvas crops with a following camera at spans 16.6 and 4.3. Each labeled sample replays all intervening ticks and compares the root and submitted body matrices against its trace. Secondary clock sheets use the same views at common elapsed times. The live images are unmodified realtime pages. The pointer test uses actual browser input with the controlled clock and compares displayed states for six commands per role and input method.
- In performance.json, before means C03 and after means C04. Samples hold simulation time spent, render submission time spent, total through GPU readback in ms, draw calls, triangles, grid/plan/assignment counts, simulation clock and squad state. The 200-station controller is a separate synthetic workload without drawing. Run timings alone.

## Side-by-side review

The local REVIEW.html reads the adjacent JPEG sheets. Run `python3 "$Q/gallery.py"` after all 48 sheets are present. Supply an output path as an argument to embed the sheets in a single portable HTML. The optional viewer shows the matching cells of each existing sheet without generating any intermediate frames. The original run used the following commands.

```sh
python3 "$Q/gallery.py" /workspace/Veilwards_C04_Comparison.html
python3 "$Q/gallery_check.py" /workspace/Veilwards_C04_Comparison.html "$E/comparison.png" > "$E/gallery.log"
```
