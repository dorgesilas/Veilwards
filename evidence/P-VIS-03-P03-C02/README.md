# P03-C02 · Organic Archer movement and bow correction

**Isolated Training Solo candidate for owner playtest.** [Download HTML](../../artifacts/P-VIS-03-P03-C02/Veilwards_P-VIS-03-P03-C02_Archer_Solo.html) · [Turns](turns.mp4) · [Stations and firing](stations.mp4) · [Bow comparison](bow.png) · [Stress data](stress.jsonl)

Open the saved HTML offline and press **3**. Redirect east and then west, stop, and issue a new move. Try the pair and trio targets and interrupt a draw. The clips show C01 left and C02 right at span 16.6, fixed camera, 40 ms steps sampled every 120 ms at 1×. Time jumps skip intervening travel. Friendly stress places the existing Spearman squad one tile east at reset. Flank and close drills reposition existing dummies. These are controlled viewer tests, with no new orders or spawns in the playable.

## What changed

* C01 routed moving Archers through loose march station reassignment and a common heading step. All five matched root yaw at the redirect. The apparent spin came from synchronized facing and station changes. The composed viewer had no single rigid transform rotating the group. At rest C01 suppressed target displacement and had no ranged spacing alternative.
* Only Archer Alpha now uses Vanguard fluid steps, yield and separation with world-oriented stations, individual lag and personal turns. No melee pursuit, momentum, contact or root changes. One tuning pass varied lag and bounded the friendly search. A staggered local cell check can retain a better station for crowding or lateral overlap after a bearing change. A shot takes priority. Banner, hit rings, arrow lines, cue handling and gameplay remain inherited.
* [Measured rest span](bow.png) between outer instance endpoints fell from 0.500772149 to 0.375579109 world units, 75.00%. Only link lengths and nock excursion changed. The same grip, sections, three joints, hood and body remain. Maximum sampled wood, string and hand seam error was below 0.00001 through the draw cycle.

## Evidence

[Root and five personal trajectories](redirect.csv) use map X/Z and yaw in radians. At 1.80 s the stationary root turned to 0.029. C01 matched it five times. C02 headings were 0.284, 0.192, 0.330, 0.238 and 0.360. At 3.84 s the eastward march reversed. Across the 40 ms drill the maximum change from initial root-relative position was 0.126 tiles in C01, 0.101 in C02 and 0.099 for Vanguard. C02 maximum displayed step was 0.0534, nearest pair 0.481 and maximum radius 0.614 rounded up. No drift over the last 30 steps. Ridge ground ranged from 0 to 0.34. No blocked Archer samples.

[Before](pre.log) and [after](post.log) columns give maximum relative change, step, minimum spacing, radius, final 30-step drift, blocked samples and orders. Two Archers widened by 0.13 on the flank and settled by 1.32 s. Neither moved during pending draws. Two changed footing by up to 0.169 in friendly stress and settled by 0.76 s. Both C01 tests showed zero adjustment. [Closest friendly distance](spacing.log) increased from 0.18 to 0.36 tiles and held steady (C01 first).

* All 45 drill pairs and [39 cue cases](archer.jsonl) matched serialized gameplay including roots, state, events, HP, strikes, target and order results, path calls, RNG and ownership slot at 40 ms, 20 ms and irregular intervals. [12 melee traces](checkC02.log) plus [24 additional traces](compare.log) matched A10, C01 and C02 byte for byte including poses.
* [Release comparison](rhythm.log) matched C01 slot, target, timestamp and quick flag on all 39 cases. The separate flank, crowd and close drills also matched with 15, 0 and 20 releases.
* 189 cues, 921 eligible members, 849 releases and zero duplicates. All 831 members on 171 uninterrupted cues released with staggered timing including rear ranks. The remaining 72 cancellations comprised early Move 15, late Move 6, pair/trio movement 30, switch 15 and casualty 6. Tests include no cue, repeated zero-time draw, fatal snapshot, reset and target change. Move lowered at 0.499 and accelerated at [exactly 0.500](exact.log) and 0.501 on all clocks.
* [Verification](verification.txt) passed 1,145/1,147. Only inherited RES-01 cases 1095 and 1096 failed. A10 Spearman readiness remains 570 ms against 450 ms. [147 individual checks](individual.log), [infantry Archer](infantry.log), [32 benchmarks](bench.log) and [exact Batch 1](batch.json) passed. Chromium 156 loaded the unmodified HTML offline with no external requests. Instrumented controls covered keys 1/2/3, six targets per role, casualty, ridge, reset, camera drag, wheel and simulated pinch with zero pinch orders.

## 200 displayed Archers

Chromium 156 SwiftShader at 800×600 and span 16.6. The harness drives 40 five-member squads with 40 ms viewer clocks, direction reversals, paired crowding with shifting threats, repeated strike callbacks and a half-moving, half-firing mix. No battle AI runs in this test. A is C01 and B is C02. Each cell reports median/p95 milliseconds after 45 warm-up ticks, with 150 CPU samples and nine synchronous render/readback samples per run. Frame tails are sample maxima. Draw and triangle counts include surroundings.

| Scene | Order | C01 CPU | C02 CPU | C01 frame | C02 frame | Calls | Triangles | Peak streaks |
|---|---|---|---|---|---|---|---|---|
| idle | AB | 0.6/1.2 | 0.7/1.6 | 195.8/352.2 | 213.4/247.3 | 95 | 187460 | 0 |
| motion | AB | 0.8/2.0 | 0.8/1.9 | 244.8/335.3 | 199.2/214.8 | 95 | 187460 | 0 |
| crowd | AB | 0.8/1.9 | 0.9/1.8 | 214.1/359.2 | 260.9/311.7 | 129 | 203720 | 0 |
| fire | AB | 0.7/1.4 | 0.8/1.7 | 197.6/219.3 | 216.9/321.2 | 95 | 187460 | 193 |
| mixed | AB | 0.8/1.6 | 0.9/2.1 | 249.6/291.7 | 242.7/252.6 | 95 | 187460 | 97 |
| idle | BA | 0.7/1.5 | 0.8/1.7 | 199.9/261.9 | 212.3/257.9 | 95 | 187460 | 0 |
| motion | BA | 0.8/1.6 | 0.8/2.5 | 222.8/262.1 | 199.3/232.4 | 95 | 187460 | 0 |
| crowd | BA | 0.7/1.4 | 1.0/1.6 | 216.5/258.7 | 251.8/367.9 | 129 | 203720 | 0 |
| fire | BA | 0.8/1.4 | 1.1/1.7 | 184.2/252.4 | 242.4/285.2 | 95 | 187460 | 193 |
| mixed | BA | 0.7/1.4 | 0.9/1.8 | 182.7/242.2 | 228.8/274.7 | 95 | 187460 | 97 |

Each run drew 200 bodies, 800 wood and 400 cord instances with identical batch counts, geometry counts and zero path requests. Firing reached 200 draws, 1,600 releases and 193 active streaks of the existing 400 limit. C02 heap samples fluctuated between 17.8 and 27.5 MB. The new code reuses member fields and existing spatial buckets with nine local cells per scheduled check. No per-frame all-squad pair loop, extra mesh, material or simulation entity. Heap samples cannot rule out transient allocation costs.

Initial crowd and firing frame regressions warranted a [longer repeat](repeat.jsonl) with 25 warmed readbacks per scene per run. Firing medians fell from 218.4 to 197.2 ms and 207.1 to 189.5 ms. Crowding changed from 223.7 to 207.0 ms and 217.7 to 230.8 ms. Extra crowd CPU cost persisted at about 0.1 ms median in both repeats. No consistent material frame regression emerged. Software rendering remains slow. Physical GPU, mobile FPS and touch hardware qualification remain open. Managed Chromium blocked file:// navigation before load. The offline test uses the complete unmodified HTML via set_content with networking disabled.

## Reproduction and identity

Branch `experiment/p-vis-03-p03-c02-archer` in Khun’s Lab only. Verified before editing.

| Revision | Commit | Tree |
|---|---|---|
| C01 delivery | 6bcccc74639a034caf502afd145f417bf8fa5bfe | 01faa34ca753ad40b08ec178812b9ccf5d16e22d |
| C01 source parent | bf0656d29462cd0ef2c224501a7fa15376a87218 | f5c9e8df97db90b02847852ccb07abba9c234db5 |
| C02 source | 5af11280fe192b14aa381c612bd178c86722a34e | 51ff9bebddb44accbf097b1eafe6af32af6a078a |

C02 src subtree `7b2696240c4da2ce59b1b0ec0f294149212ca346`. Clean build from the source commit and separate rebuild from the fetched source both produced 2,642,678 bytes with SHA-256 `6f02333030b23f36097654b1aed49e707330e29b7097adf83ebf2a36899fd782`.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_miniature_archer2.py dist/three
sha256sum dist/*P03-C02_Archer*html
python3 verify.py
node tests/individual-animation.mjs
node tools/infantry_archer.cjs
node --test-reporter=tap tests/benchmark.test.mjs
node tests/compare_batch1.mjs tests/fixtures/v4451
```

For browser evidence use the delivery checkout with Python Playwright, Chromium, ffmpeg and Pillow. Stage A10, C01 and C02 HTML in dist plus M01 and A08 as in [C01](../P-VIS-03-P03-C01/README.md). Run tests sequentially and keep timing runs isolated.

```sh
N=evidence/P-VIS-03-P03-C02
python3 -B "$N/check.py" tests summary half probes switch melee controls
python3 -B "$N/drill.py" pre
for t in drill compare exact spacing rhythm offline movie stress repeat; do python3 -B "$N/$t.py"; done
```
