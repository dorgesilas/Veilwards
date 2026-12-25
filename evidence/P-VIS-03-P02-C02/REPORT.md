# P-VIS-03-P02-C02 · Animation parity review

[Download standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/f69a0a86d5faac41a9990ba4175d9e2769e9f091/artifacts/P-VIS-03-P02-C02/Veilwards_P-VIS-03-P02-C02_Animation_Parity_Solo.html) · [Source](https://github.com/dorgesilas/Veilwards/tree/9de01bd778b37d90b8e4e429b7e8312cf29828d4/src/experiments/miniature/parity) · [Assignment and owner images](https://github.com/dorgesilas/Veilwards/tree/f413ca9ca20aff99fadd1abd882a0e0c3819eaab/scrolls/P-VIS-03/P02-C02) · [Evidence](https://github.com/dorgesilas/Veilwards/tree/b54f1161afe29bc903640d8d6ba72006a0c55d2d/evidence/P-VIS-03-P02-C02) · [Hashes](SHA256SUMS)

**Ready for owner review.** Vanguard and Spearman now turn with the individual planner, finish already-started strokes independently and reform at their assigned stations. The Regiment pole keeps its own opening offset. The sword sweeps edge first. Thin rounded legs replace the boxes. The approved experimental body, flat cloth, helmet, weapon geometry and ten-member fixture remain in place. No production integration or acceptance.

**Try it.** Choose Vanguard, press Attack, then Break away during a swing. Repeat with Spearman. Use March then Reverse to watch the pivot. Tap ground or a target to order only the selected role. Drag to pan, orbit with the arrows or right drag, zoom with the wheel or +/− and restore gameplay distance with RTS. Reset + ridge starts an uphill march.

## What changed on screen

For each strip, **C01 is above and C02 below**. Read left to right. These are crops of actual offline frames, with matched controls, camera and simulation times. [C01 originals](slim) · [C02 originals](parity) · [RTS view with both groups](after/idle.png)

**Disengagement.** Order after 2.00 s, then +80, +200, +400 and +720 ms. Follow the right-hand sword and the first departing soldier.

![Vanguard departure and individual recovery](retreat.png)

**Travel reversal.** March for 1.52 s then inspect +160, +400, +680 and +1000 ms. The weapons show the change of heading even while the squad root is still.

![Turn before translation](reversal.png)

**Banner.** Fixed camera at departure and +80, +160, +320, +560 ms. Track the gold cap against the grid. [Final approach, arrival and settle](arrival.png) uses a following camera at ticks 140, 143 and 149.

![Regiment pole at combat exit](flag.png)

**Sword.** Windup, sweep, contact and return at ticks 46, 48, 50, 54 and 61. [Second angle](edge.png).

![Sword sweep from the side](slash.png)

**Spear.** Order after 1.60 s and the same intervals as the Vanguard strip. The lowered weapons return at different times.

![Spear grip through exit](spear.png)

## Diagnosis and checks

I verified all four owner image hashes and inspected the full contact sheets. The videos were sampled at 1 Hz. The numerical findings below come from 40 ms browser traces. I first traced the unmodified accepted infantry build and delivered slim build. Only the fixture, clock and test instrumentation were substituted. The extended run adds longer settling windows, duplicate-time checks and the Training Ground choke map. [Accepted](accepted.json.gz) · [Slim](slim.json.gz) · [Parity](parity.json.gz) · [Measurements](motion.log) · [Walking](gait.log) · [Clearance](clearance.log)

All three ran warband-anchoring, continuous motion, unified recovery, movement continuity, equipped infantry, stable sword carry, lane planning, formation spears and .7 sequencing. Training initialization still calls lockCaptainLab in the delivered slim HTML at line 18467. The miniature bootstrap bypasses the captain drill, while the planner and spear checks still run. The original rendering substitution is in [build_miniature.py](../../tools/build_miniature.py). [C02 assembly](../../tools/build_miniature_parity.py) uses checked single replacements. Line references below are in the unchanged [engine part 04](../../src/engine/04_world_camera_and_rendering.part) or the [slim adapter](../../src/experiments/miniature/slim/motion.part).

| Issue | Reproduction and cause | Correction and observed endpoint |
|---|---|---|
| AN-R01 · Cutoff | Both baselines reproduced it. Engine 1566–1585 holds offsets using gesture amplitude. Line 1966 in the travelling loop passes a null cue, so the held stroke decays. | Keep the sampled cue only after 2% of its finite stroke, through its own computed end. Reuse sequenceOccupation while carrying the station in world space. On exit at tick 51, member 1 goes from load to .88 swing at tick 55 while member 3 is already free. No extra hits. [Sequence](retreat.png) |
| AN-R02 · Turn | C01 regression. Slim lines 13–20 inferred aim from displacement and retained stale yaw in a stationary pivot. At tick 50 of reversal, accepted yaw was 2.398 rad and slim was zero. | Consume the planner's shortest-arc heading. C02 measured 2.398 rad at the same tick. No extra spin. [Pivot](reversal.png) |
| AN-R03 · March together | Partly reproduced. Delays existed in both planners. The turn pause in stepMarchRoute, loss of visible swing and displacement-only facing obscured the stagger. No shared cosmetic departure timer was found. | First measured Vanguard station motion by ID occurred at ticks 54, 59, 55, 51, 57. Spearman moved at 44, 50, 46, 43, 49. Repeated strike, early exit, reissue and side orders also split. All twelve final poses settled with zero stride. [Spear exit](spear.png) |
| AN-R04 · Center orbit | The allocator was active and already exchanged 01234 → 04321. Large-kit inset at slim HTML 10566 and a second inset at slim adapter 29–31 shifted displayed positions. A universal center-parent rotation was not reproduced. A real crossing occurred at 4.28 s during retargeting. | Remove both draw insets, include the previous local reach in the existing minimum-cost assignment, rematch at combat exit and allow a bounded local yield during travel. All 63 logged matches including initialization passed exhaustive permutation checks. Slots 2/4 measured .018594 → .426437 tiles at 4.28 s. The new minimum in that sequence is .215783 at 4.12 s. [Turn](reversal.png) · [Retarget](after/switch.png) |
| AN-R05 · Flag | Both baselines. Engine 1761–1795 chases changing centroid and clearance goals. The accepted arrival patch requires a Warband anchor. During the stationary Vanguard pivot the flag's relative Z went from −.258 to +.094 in four ticks. A separate large final-step teleport was not reproduced. | Retain the independent opening clearance offset, carry root translation once and limit height changes at the pole to 2 tiles/s. Relative Z stays −.260. Final steps of both flat arrivals match root travel of .018872 tiles. Peak sampled XZ step .05104, ridge Y step .580 → .080. [Flag](flag.png) |
| AN-R06 · Broadside | Confirmed. Slim line 77 rotates the long +Y axis without axial roll. Accepted stable carry in [pose.part](../../src/experiments/infantry/c02/pose.part) lines 146–155 passes a null stroke to the carry pose and uses a separate lean/palm cue. Its generic roll keys alone cannot supply the requested slash. | Keep the gesture clock, change local blade pitch from −.21 on load toward 1.88 on extension, and roll −π/2 about local Y. The thin edge leads in the pitch plane. [Side](slash.png) · [Front](edge.png) |

### Additional measurements and limits

- At ticks 47–49 the lead blade's absolute X-axis alignment with the tip tangent perpendicular to the shaft was .159/.125/.079 in C01 and .998/.994/.925 in C02. An initial .98 world-space threshold failed on the last sample. World travel includes translation of the grip. I recorded both measures, requiring .90 in world space and .98 relative to the grip. The local arc scored 1.000 in all three samples. The test checks these specific frames. It does not imply every point on every swing moves perfectly edge-first.
- [Probe](after/trace.json) recorded 13,360 samples and 13,280 phase checks. Maximum grip and elbow mismatches were below .00000045 tiles. Blade centerline to sword forearm centerline was at least .061 tiles. The inherited torso clearance check passed. Three spears stayed ready and two stayed upright through ticks 35–55. The original compact clearance and actual uncompressed layout are both checked. Sampled rear standby shafts stayed at least .190 tiles from peer axes in the interrupted lane. A retracting front tip came closer at .110. Point samples do not guarantee clearance for all possible orders.
- Legs measure .030488 wide, .040651 deep and .114 high, about 78.2% of both C01 horizontal dimensions. Six octagonal rings share the boot batch. Centers stay at ±.031 with the sole .057 below each center. The gait retains 10 rad/tile, .14 threshold, 2.5 cap, .054 stride, .017 lift and .009 bounce. [Idle](parity/idle.png) · [March](parity/march.png) · [Ridge](after/ridge.png).
- The fixture calls the existing order handlers, damage tools and movement controller. Simulation samples matched across the three builds for 3,206 steps each, including root, heading, turn, route length, speed, target, hit count, action count, attack timer and HP. All sampled planner offsets stayed inside 1.45 tiles on open ground. Gait matched 10,274 moving and 5,596 low-speed or stationary transitions. There were 62 duplicate-time checks per build. The banner, health, nav, casualty and input checks also ran in the historical [40-checkpoint comparison](review.log).
- The new world hold ends early if terrain or leash safety requires it. The health indicator remains separate. A fixed pole can line up with a figure in projection. Thin feet and grips are easiest to inspect zoomed in. No claim of universal collision prevention or hardware smoothness. Helmets, armor, other classes and aesthetic acceptance remain deferred.

## Rendering cost

Chromium 156.0.8078.79, SwiftShader, 640 × 360, DPR 1, span 16.6. [Raw results](performance.json) include update, render and synchronous pixel readback. Each action has 16 samples following 8, 2 or 76 warmup ticks. Positions and hits matched. The inherited [log](bench.log) and workload PNGs call the first version P02 and the second Slim. The JSON uses C01 and C02 respectively. The five-member benchmark temporarily removes the second role in the test page only.

| Members | Action | Median ms C01 → C02 | Scene calls both | Scene triangles C01 → C02 |
|---|---|---|---|---|
| 5 | March | 94.7 → 104.4 | 16 | 13,850 → 14,650 |
| 5 | Reverse | 97.6 → 64.8 | 16 | 13,850 → 14,650 |
| 5 | Attack | 73.2 → 130.5 | 37–41 | 20,378–20,442 → 21,178–21,242 |
| 10 | March | 144.2 → 84.8 | 20 | 17,380 → 18,980 |
| 10 | Reverse | 134.9 → 73.0 | 20 | 17,380 → 18,980 |
| 10 | Attack | 71.9 → 84.2 | 41–45 | 23,908–23,972 → 25,508–25,572 |

Five or seven active miniature draws in both versions. Each leg rose from 12 to 92 triangles. Including the shadow, Vanguard rose from 662 to 822 triangles and Spearman from 650 to 810. Both attack medians increased in this run. Software timings depend on host load and cannot establish mobile FPS or a causal performance change.

## Provenance

Branch experiment/p-vis-03-p02-c02-animation-parity started clean at 1cd94bb0453ec658a1b791ca85584e6766dbcc35. Its src tree and C01 implementation c6ca8cee4ee62f8b3256bb61312b6ef2bab0b8de both resolve to 2647c05e1a6c39ad549b5bf9167c85ebcbbedf70.

- Accepted infantry 599dfb95df4176e5a1529eaa05e3831b18d1af09, src 8d3e413cd1d8fa447cb97eb1c0f528b2cb68d543. Offline reference SHA-256 b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403.
- [Original P02](https://raw.githubusercontent.com/dorgesilas/Veilwards/3e1cdeae6e5dd32786fbee79af73b62666c64bc3/artifacts/P-VIS-03-P02/Veilwards_P-VIS-03-P02_Miniature_Anatomy_Solo.html) · [Slim C01](https://raw.githubusercontent.com/dorgesilas/Veilwards/d1952cf6d7234f5ced3962cd7a07ec452ba190c6/artifacts/P-VIS-03-P02-C01/Veilwards_P-VIS-03-P02-C01_Slim_Miniatures_Solo.html) · C01 SHA-256 dfc6356cd6b7c7d911ae4077895d12b50ffd3e3b09be9f2ac02b95e39d481c23.
- Source 9de01bd778b37d90b8e4e429b7e8312cf29828d4, src 11b77a88741dfc154fb6fd73daf023d4edb9f1e1. Artifact f69a0a86d5faac41a9990ba4175d9e2769e9f091, 2,589,840 bytes. SHA-256 **cba62826a5524d6bbcde46cc9f18e0ffc436e34a79f3e03460c96d63be760eee**. Detached clean build, working build, committed artifact and GitHub download compared byte for byte.
- Engine 637ba67b4e661681a80891a4956c9a92c4e7f53a and frozen infantry 4c5b19ca58414ba68aa473d036081b85669ccad7 unchanged. Protocol 438, Wire v10. All seven [ordinary outputs](normal.log) matched the starting worktree after unpacking ZIP entries and normalizing only BENCHMARK_BUILD. Mounted work, prior labs and default builds are untouched.

## Runs and limitations

The [trace probe](../../tests/miniature/parity/trace.js) records the selected role each tick. Positions use tile coordinates. Matrix arrays are column-major with map origin restored. The miniature weapon matrix gives the grip and axes. Accepted infantry records the submitted torso and the equivalent arm socket, yaw, roll, tilt, heading and scale. The committed field denotes the new explicit finishing hold. For the baselines inspect cue, swing and depart together. The earlier planner stored a delay without retaining a finishing state.

[28 targeted regressions](targeted.log), [147 ANIM-01 fixture checks](individual.json) and [seven Training containment tests](training.log) passed. Browser checks covered reset, ridge, survivors, both down, role counts, mouse and [emulated touch](portrait.png). Uninstrumented real-time browser frames cover [March](live0.png), [Reverse](live1.png), [Reset](live2.png), [Attack](live3.png), [Break away](live4.png) and [Stop](live5.png). Software rendering was slow, so the precise attack and arrival analysis uses fixed ticks. The [download smoke](smoke.log) used Playwright set_content offline. Physical phones, direct file navigation and network sessions were outside the run. The existing production Showcase portrait overlay finding remains open.

All final commands below exited 0. A preliminary trace exited 1 because the harness lacked its training damage helper. It was added before baseline capture. The first analysis threshold and its revision are described above. Contact sheets were regenerated after both flag series finished. Rebuild at the exact source commit with Three.js 0.180.0, Chromium, Python Playwright and playwright-core. Stage the two hash-verified prior HTML files in dist as in the [slim report](../P-VIS-03-P02-C01/REPORT.md). Run supplemental scripts from the evidence checkout with the same dist files.

```sh
B=/workspace/node_modules/three/build
python3 build.py
python3 tools/build_miniature_parity.py "$B"
(cd /workspace/par && python3 ../Veilwards/evidence/P-VIS-03-P02-C01/normal.py)
python3 verify.py --test-name-pattern='Training Ground|formation|individual animation|occupancy|march speed|attack cadence|manual target|movement continuity|ordinary attack|regiment.*movement|lancer'
node tests/individual-animation.mjs
THREE_BUILD_DIR="$B" node --test tests/training-damage-containment.browser.mjs
python3 tests/miniature/parity/trace.py accepted slim
python3 tests/miniature/parity/trace.py parity
python3 tests/miniature/parity/review.py compare controls live
python3 tests/miniature/parity/review.py parity slim
python3 tests/miniature/parity/review.py performance
python3 evidence/P-VIS-03-P02-C02/flag.py
(cd evidence/P-VIS-03-P02-C02 && python3 verify_motion.py && python3 gait.py && python3 clearance.py && bash sheets.sh)
curl -fsSL https://raw.githubusercontent.com/dorgesilas/Veilwards/f69a0a86d5faac41a9990ba4175d9e2769e9f091/artifacts/P-VIS-03-P02-C02/Veilwards_P-VIS-03-P02-C02_Animation_Parity_Solo.html -o /workspace/par/download.html
cmp dist/*Animation_Parity* /workspace/par/download.html
python3 tests/miniature/smoke.py /workspace/par/download.html
```

Stopped for owner review.
