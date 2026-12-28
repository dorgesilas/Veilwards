# P-VIS-03 / P03-C01 · Archer

**Isolated Training Solo candidate for owner playtest.** [Download the playable](../../artifacts/P-VIS-03-P03-C01/Veilwards_P-VIS-03-P03-C01_Archer_Solo.html) · [15 s normal-speed play](archer.mp4) · [Bow detail](bow.png)

Press **3** or Archer. Tap the single dummy, then order a reverse during draw. Reset and use Targets to cycle the pair and trio. March, Stop, Break away and Reset + ridge keep their A10 meanings. The clip follows the unit at span 16.6, sampling every 80 ms. The close-range harness moves an existing dummy next to Alpha.

| Revision | Commit | Tree |
|---|---|---|
| Verified A10 | 9866e3d009be3a56b056e37799cd0d7fcffdccf9 | 30613160fbb7ab847b7e686c54abaa7fd9e2efae |
| Archer source | bf0656d29462cd0ef2c224501a7fa15376a87218 | f5c9e8df97db90b02847852ccb07abba9c234db5 |

Only the opt-in builder and two Archer parts change executable inputs. A10's 570 ms Spearman diagnostic stands. The [legacy infantry drill](old.log) showed the equipped model, independent banner, five soldiers, 3.4 range, a two-second main interval and 15 individual arrows across three cues. The initial [A10 fixture probe](legacy.log) measured the original occupation logic with unsupported Archer mesh submission skipped.

## What changed

Archer uses the slim body, amber hood and segmented sleeves. Four rigid limb spans share a grip, two elbows and two string tips. Only three limb joints articulate. A single normalized draw drives bend and nock displacement. Two fixed batches handle wood and string. A bounded 400-entry pool and one white stroke path carry the short flights. A weak set associates only genuine main Alpha bow records with local impact rings. Original strikes, hit effects and damage stay in simulation. Cancelled shots keep the ring.

The regular loose march and station planner handle movement. The tuning pass removed target-driven station displacement. Nearby enemies inform personal yaw using the local grid, .10 s cadence, 3.85 acquisition, 1.3× retention and .18 advantage. The main shot temporarily overrides facing. Five living soldiers participate, including rear members, with independent timing from slot, squad and cue time. No opening-only releases. The real cue snapshots its endpoint, so a fatal hit can finish visually.

## Results

* [39 paired runs](archer.jsonl) matched serialized gameplay state, routes, strikes, RNG, slot, accepted orders, path counts and combat event streams at 40 ms, 20 ms and irregular steps. The reference uses A10 with identical test spawns and controls, skipping only unsupported Archer miniature submission. No gameplay or network code changes. [12 melee pairs](melee.log) matched A10 byte for byte across 2,520 samples, including poses and attack responses.
* 189 main cues, 921 eligible member opportunities, 849 releases and zero duplicates. All 831 members across 171 uninterrupted cues fired. The 72 exceptions were immediate Move after acquisition in pair/trio (30), early Move (15), late Move (6), switch (15) and casualties (6). The raw missing column includes those interruptions. Zero-time redraw never emitted twice. The fast drill used the existing attack speed bonus and 0.5 s minimum interval. Fractional close-range test placements rejected direct tile clicks and fired automatically. [A separate accepted switch](switch.log) changed the real target from 1 to 2 and cancelled the stale draw. [Fatal hit, awareness, tie, reset and arrival](probes.log) include a vulnerable dummy at zero HP with five releases.
* The [boundary test](half.log) cancelled at .499 and accelerated at .501 on all three clocks. In the late drill three fired within 40 ms of Move, two lowered, and reissue produced no extra shot. A guard with no cue never fired. Sampled hand, string and segment endpoint discrepancy stayed below .000008 tiles. Peak offset was below .56 tiles. No negative ground or lift samples. The no-threat arrival held exactly still for the last 49 samples. Ridge was a movement smoke test.
* [Standard checks](standard.log) passed 1,145/1,147 gameplay tests with only the two documented RES-01 failures. All 32 benchmarks, exact Batch 1, individual animation and infantry Archer checks passed. [Chromium controls](inputC.log) covered 1/2/3, all six targets per role, casualty, reset, ridge, pan, wheel and simulated pinch with zero added orders. Offline smoke used unmodified embedded HTML with networking disabled. Physical devices remain untested.

## 200-soldier cost

Chromium 156 SwiftShader, 800×600, 40 displayed Alpha copies in a test grid. The harness drives identical viewer inputs, scripted translation or repeated strike callbacks, without changing production limits. This measures rendering, not full battle AI. The rigid control fixes bend at zero with the same transforms, sleeves, arrows and body. Times are median / p95 milliseconds after 45 warm-up samples, 150 CPU samples and 11 rendered readbacks per condition. [Initial measurements](cost.log) · [Reverse-order repeat](repeat.log)

| Scene | Rigid CPU | Bend CPU | Rigid frame | Bend frame |
|---|---:|---:|---:|---:|
| Fire | .8 / 1.7 | .9 / 4.5 | 252 / 388 | 499 / 1310 |
| Fire repeat | .7 / 1.3 | .7 / 1.3 | 210 / 256 | 224 / 320 |
| Moving | .7 / 2.6 | .9 / 1.9 | 238 / 341 | 266 / 325 |
| Idle | .7 / 1.3 | .7 / 1.3 | 246 / 289 | 248 / 292 |

The first firing slowdown was material. Its magnitude did not repeat, though frame p95 remained higher. All cases used 95 calls and 187,460 triangles including surroundings. Each firing run showed 200 bodies, 800 wood segments, 400 string spans, 200 simultaneous draws, 193 peak streaks, 1,600 releases and zero path requests. Repeated firing heap samples fluctuated around 18–26 MB. Shared geometry, materials and scratch vectors are reused. These samples cannot certify GC behavior or mobile performance. Hardware profiling before integration is recommended.

## Replay

Build in a clean checkout of the source commit using the embedded Three.js files.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_miniature_archer.py dist/three
sha256sum dist/*P03-C01_Archer*html
```

At delivery checkout, stage the A10 and Archer HTMLs in dist plus the pinned M01 and A08 inputs from the [A09 notes](../P-VIS-03-P02-C09-A09/README.md) for the inherited checks. Use Python Playwright, Chromium, Pillow, ffmpeg and Node. For legacy.py run tools/build_infantry.py with dist/three first.

```sh
N=evidence/P-VIS-03-P03-C01
: >dist/archer.jsonl
for t in legacy lab tests summary half switch probes melee controls movie stress; do python3 -B "$N/$t.py"; done
python3 -B "$N/stress.py" fire
python3 verify.py
node tests/individual-animation.mjs
node tools/infantry_archer.cjs
node --test-reporter=tap tests/benchmark.test.mjs
node tests/compare_batch1.mjs tests/fixtures/v4451
```
