# P06-C01 Archer carry and compact volley review

[Playable and comparison views](../README.md) · [Build record](build.log) · [Integrity manifest](../SHA256SUMS)

## Provenance

| Object | Git identity |
|---|---|
| Authorized P06 source | `21fcee9339f64ad4badaed23992e64b680df6897` |
| P06 runtime tree | `39ce468dd17e06016812992487b1bbdd68c0c87c` |
| P06 artifact | `73e28654848427645f4f3b3d22c430f2ac50b8e9` |
| P06 evidence | `ae10aae2ad6843fc4af2cc20ea73bafae06fbbc6` |
| Bow checkpoint | `ba042dae7892495c2c7faf17df1b9bc72f877cd0` |
| Display footprint checkpoint | `ff238c14c11b70ea477f79fc80b30224934e1bc5` |
| Final implementation with draw reach calibration | `d9bbd829a64a0bc06074f635247300ec186382fc` |
| C01 runtime tree | `78d6443b1487653347e9bbe6873472d9655c3f9f` |
| Shared engine tree | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C01 artifact | `26b436c45a8ce6720a512ce20d1f4962ca01241b` |

The final evidence is the direct child of the artifact on `delivery/p-vis-02-p06-c01`. Its exact SHA accompanies the handoff. Source is on `experiment/p-vis-02-p06-c01`. Protocol 438 / Wire v10. The engine and tests trees match P06. Four experimental Infantry parts and the dedicated builder and checks carry the change. The established controller, formation stations, targets, projectiles, damage, recovery and serialized fields share the original implementation.

| File | Bytes | SHA-256 |
|---|---:|---|
| [HTML](../Veilwards_P-VIS-02-P06-C01_Solo.html) | 2,535,905 | `f4feb3cb8ffe2ac066bff3a5a5a8d5f170a36a15b66c6abf17570bb3e48255e6` |
| [ZIP](../Veilwards_P-VIS-02-P06-C01_Solo.zip) | 686,088 | `63e0cef72ab03fd10ed01d25b35f0e317ecefb719298f60706591da17e0859b6` |

Pinned P06 HTML SHA-256 was `97d305cde015566babc19ef8a32edad4c0601d6b12190e0bc3de2e8c2cbab6b9`. The paired probe reads the published P06 and clean C01 HTML. It instruments each in memory for measurements. The published HTML loads without instrumentation.

## Bow

At rest, the original bow’s curve pointed sideways across the Soldier’s heading. C01 rotates the upright bow so the curved edge faces the Soldier’s forward direction and the string faces aft. The arm is lowered and swings slightly with the existing gait. A smoothstep of the existing individual draw signal raises the arm and rotates the bow into the aiming pose. The left sleeve reaches toward the same computed nock within the reach of the rigid arm. The shared 0.85 factor applies to the limb, string and nocked arrow positions and sizes about the transformed mitt. The existing visual arrow cue suppresses the nocked prop during release. The actual projectile comes from the engine.

The measurement reads the submitted weapon mesh transforms and reconstructs the grip from the rendered arm instance. It checks the limb’s forward direction in the Soldier’s frame at zero draw, the final string and nock segment endpoints, and the limb’s lowest vertex. Both sides and overhead show how the mount follows turns. [Browser probes](check.cjs) · [Analytic transform check](archer-transform.json)

The left mitt can still appear short of the exact nock during the draw. The rigid sleeves provide a restrained approximation and leave some apparent weapon and cloth overlap when several figures stack in projection.

## Display footprint

The correction is gated to the new finish, equipped native Archer rank and file, and Compact enabled. A smooth limit in the detachment’s current heading frame compresses extensions beyond the settled width and depth. It uses the existing inset and a bounded contribution from the center member’s moving offset. The final displayed lunge participates in that bound. Existing travel velocity and turn progress blend back to the P06 march envelope. The same corrected position feeds the draw, terrain and occlusion samples. It feeds the figure and its attachments and outline through the usual submission path.

The limit uses fixed work per visible member and no neighbor lookup or pose reassignment. At close range, bodies and weapons can still overlap in projection. The actual center leader can travel beyond the ordinary ranks. The comparison captures show the rank outlines separating more clearly after target changes. The summary reports X-axis inner-edge spacing between body centers and minimum pairwise center separation independently. The clear space between meshes depends on silhouette, heading and camera. [Matched captures](../README.md#compare-the-same-pose-and-tick) · [Footprint and pose samples](measure.json) · [Summary](results.txt)

The retained P06 finish matched original displayed positions and weapon transforms in three sampled frames. [Historical comparison](history.json)

The targeted reruns covered the previous build and the one-line drawing-sleeve calibration. It advances the sleeve toward the nock earlier during the same draw ramp. The previous artifact remains recoverable at `0234e2c80c2bdc1c9377cf4268143d74c5c79c0c`. The final clean artifact is the download linked above.

## Playback, state and exclusions

The paired browser fixtures seed Training recruitment and target spawns identically. They record matching packed state and individual state at each sampled tick, including station, target, gesture, projectile origin and flight record. Fixture commands exercise idle, repeated volleys, recovery, casualty and restoration, march, a 180-degree return, vulnerable targets and disengagement. In the vulnerable-target check the first dummy went from 55 HP to zero. The second went from 55 HP to 21.9444 after the retarget. Both profiles matched. The 106%, 114% and 122% turn checks use integer grid orders and reached a full heading reversal without changing the local upright carry.

Selected controls compare final Vanguard sword and Mira staff instance/pool matrices against the P06 artifact, plus displayed geometry positions for leaders, melee classes and warband ordinary members. The sampled Archer Backup fixture matched P06. In the mixed melee capture the nearest adjacent-detachment center distances were 0.273 for Vanguard, 0.319 for Lancer and 0.257 for Knight. Those numbers describe one frame, and weapon silhouettes can cross in projection. [Control matrices and counters](control.json) · [Target HP](death.json) · [Turn samples](turn.json)

## Measured outcomes

The two builds matched at 312 state checkpoints across 2,566 advanced ticks. At zero draw, the bow’s curved edge pointed forward in every sampled local heading. The 2,476 final mounted bows had a maximum mitt error of 8.18e-08 world units and minimum limb clearance of 0.00878. The 98 verified nocks landed on the string within 2.29e-16 units. The nocked prop was absent on the 200 sampled release records. The largest drawing-mitt center separation among visible nocks was 0.06898 units. This is the distance between sample points and includes the mitt volume.

Across the stationary target-change frames, the closest adjacent body centers moved farther apart. Some ranks packed slightly closer within their own detachment. Values are world units. Width, depth, per-scale ranges and travel samples are in the summary.

| Target-change metric | P06 compact | C01 compact | C01 open |
|---|---:|---:|---:|
| Minimum X gap between inner body centers | 0.2049 | 0.2838 | 0.1180 |
| Minimum adjacent center distance | 0.2450 | 0.2969 | 0.1649 |
| Maximum excursion from current leader | 0.5485 | 0.4645 | 0.5485 |

## Render counters

Matched frames in Chromium with SwiftShader. The revised bow uses the same weapon pools. The straight resting string and hidden idle nocked prop account for fewer submissions. The measured geometry byte change also reflects painted facing buffers. The counters do not measure hardware FPS.

| Scene | Calls | Triangles | Visible geometry bytes | Materials | Figurine batches | Imported |
|---|---:|---:|---:|---:|---:|---:|
| Mixed idle | 211 → 171 | 91,278 → 90,670 | 338,307 → 336,579 | 34 | 20 | 32 |
| Mixed march | 251 → 211 | 107,598 → 106,990 | 466,179 → 464,451 | 40 | 20 | 32 |
| Active ranged volley | 150 → 125 | 40,894 → 40,514 | 347,160 → 366,168 | 22 | 5 | 8 |

[Sampled counters, clearances and footprint ranges](results.txt)


## Verification

- Discover names with `node tests/test_inventory.mjs --names "$pattern"` and run `python3 verify.py --test-name-pattern="$pattern"`. The exact filter found eight tests and all eight passed. `node tests/individual-animation.mjs` passed 147 checks. These repository suites ran at the footprint checkpoint. The subsequent commits touched the experimental draw pose and its analytic test. The shared engine and tests tree stayed identical. [Filter](test-pattern.txt) · [Names](test-names.txt) · [Gameplay](regression.log) · [Animation](animation.json)
- `node tools/infantry_archer.cjs` checked 1,001 aim samples and 1,124 bounded offset samples. `node tools/infantry_fit.cjs --round --refined --compact --p05` retained the existing fit sweep. [Analytic check](archer-transform.json) · [Fit](fit.json)
- `node tools/infantry_smoke.cjs ../p6c1lab/log` exercised 46 standalone UI events including the finish switch, compact switch and Bow drill. The browser loaded the extracted HTML with one local HTTP request and eight imported Archers. Browser policy blocked direct file navigation. [Browser smoke](standalone.json) · [Local launch](launch.jsonl)
- `python3 tools/build_infantry.py ../node_modules/three/build` with Three.js 0.180.0 produced identical HTML from two clean worktrees. The ZIP extracts the same payload. [Build](build.log) · [GitHub readback](correspondence.log)
- Historical portrait Showcase interception and mixed-geometry equality failures remain open. They are carried as prior evidence. Physical mobile, GPU timing, live multiplayer and exhaustive map or silhouette intersection coverage remain unmeasured. [Portrait failure](P05-portrait.log) · [Historical geometry assertion](C01-gallery.log)

For reproducibility, place the browser probe in sibling `p6c1lab` with `log` and `views` directories and the pinned P06 artifact in sibling `p6-delivery`. From source run `node ../p6c1lab/check.cjs measure`, then repeat with `turn`, `death`, `control` and `photos 24`. From the evidence folder run `python3 summary.py`. Check all delivery files with `sha256sum -c SHA256SUMS` at the delivery root.
