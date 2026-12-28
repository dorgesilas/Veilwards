# A09 · Melee polish and Training controls

**Failed friendly blade clearance. Diagnostic build only.** Two 40 ms Vanguard turns fell below the .07-tile limit between submitted poses. In the row drill at 5.10 s, slot 4 passed .03702 from slot 0. In the switch drill at 3.54 s, slot 3 passed .05582 from slot 4. The respective frame endpoints measured .12687/.12930 and .12609/.15031. The guard retracts against peers at each frame but the blade still sweeps across a peer between frames. These are chord samples from the inherited test. One implementation pass and one clearance tuning round are complete. A08 remains the owner-playtested comparison. [First pass](first9.log) · [Final checks](check9.log) · [Turn reproducer](turns.py)

For the Central Management handoff, the owner authorized this isolated amendment to the A08 Training Solo viewer, including local clearance experiments, controls and fixture changes. The scope is Vanguard and Spearman Alpha, including casualties. Integration and release remain pending separate review. Campaign, crowds, physical desktop/mobile and multiplayer qualification are deferred. [Assignment](https://github.com/dorgesilas/Veilwards/blob/cecde790e7872e170e3009633e58eb3c4e99141b/scrolls/P-VIS-03/P02-C09-A09/README.md) · [A08 playable](https://github.com/dorgesilas/Veilwards/blob/3c3e7bc05d03dcfb05709d8f903ac52e582d1a59/artifacts/P-VIS-03-P02-C09-A08/Veilwards_P-VIS-03-P02-C09-A08_Simplified_Melee_Solo.html)

## Controls and stations

On A08, pressing 2 selected engine ID 1 while the panel retained Vanguard. A09 routes unmodified 1/2 through the existing guarded keyboard handler and keeps the chosen unit selected after orders. The battlefield panel tracks touch pointers, discards the pending tap on a second touch and applies the distance ratio through the existing zoom clamp. [A08 reproduction](repro.log) · [Chromium input proof](input9.log)

The flat 19 × 15 map uses the existing stationary Training wisps. Coordinates below are (x,z), with enemies ahead along increasing z. The nearest center starts over six tiles from either role. Targets cycles through the three groups from left to right. Attack chooses the closest member of the selected group. Reset restores all six and selects station 1. Reset + ridge preserves the obstacle drill with an empty field.

```text
               Station 1        Station 2           Station 3
z 12                                              (14,12) (16,12)
z 11                          (8,11) (10,11)
z 10            (3,10)                               (15,10)

z  5                         V (7,5) S (10,5)
```

## Presentation and local clearance

The sword rests at .76 radians from vertical and draws forward to 1.24 before a genuine negative swing brings it back. The forward beat returns to guard when the threat remains. Spearman keeps the 1.45-radian thrust stance. The A08 predictive checks now request a .045-tile additional axial tuck after 80 ms of sustained obstruction, ramping at .25 tiles/s. The current shaft probe uses .158 tiles, tries to free the butt by sliding the grip forward, then folds in .125 draw increments when necessary. This immediate fallback can still be visible. Guard entry and exit measured 450/350 ms, with the inherited cue override, 3/3.9 awareness and 2/2.3 or 3/3.3 weapon thresholds. [Pose check](pose9.log)

A lane rejection tries two bearings at ±.18 radians from the original cue bearing. Playback uses the selected offset against the same enemy. Reach remains 2/3 tiles measured from displayed member to actual target. The 40–200 ms lead and 420 ms sequence remain intact.

**Lateral movement disabled.** The composed fluid step has a 1.35-tile leash and a .035 settling tolerance. Before coding I chose .08 tiles each way, giving .045 of usable correction after that tolerance. The feasibility probe sampled .02/.045/.06/.08 with a conservative 1.25 radius, ground, target exclusion, .28 peer spacing, anchored peer checks and lane tests at the effective offsets. After angle alternatives, three settled blocked Vanguard and 25 settled blocked Spearman cases yielded zero qualifying sides. A candidate had to clear a lane by .045 and keep one through .08. The probe used copies and issued no motion. Extra displacement, speed, direction changes and station drift were zero. Slope traversal, casualty release and withdrawal with a live lateral step remain unqualified. [Probe](side.py) · [Results](side9.log)

## Paired evidence

In 38 matched drills and 7,620 updates per build, A08, A09 and M01 matched exactly on serialized authority including RNG, ownership, events, hits and damage, roots, backstep state, 72 path requests and member base positions. The legacy reset isolates the controlled drills from the new six-target layout. Coverage includes 40 ms, 20 ms and irregular substeps, loss, target switch/death, reissue, lock, withdrawal, hold and neutral march. The neutral Vanguard comparison allows the revised weapon matrix only. Ground errors and committed plant drift were zero. Body, boots and lowered shaft minima were .25985/.17720/.15811 against .19/.05/.15. The full safety assertion fails on the two blade cases above. [Summary](summary.csv) · [Reducer](reduce.py)

| Sampled responses | A08 | A09 |
|---|---:|---:|
| Genuine hits with at least one start | 74/74 | 74/74 |
| Vanguard starts / measured swings | 176 / 161 | 176 / 160 |
| Spearman starts / measured thrusts | 110 / 99 | 134 / 122 |
| Compact spear bashes | 2 | 2 |
| Spear draw drops exceeding .7 in one update | 31 | 7 |

These are fixture counts. The classifier requires a positive swing above .4 and uses submitted weapon matrices. Sword pitch cosine must fall below .25 with grip forward over .11. Spear absolute pitch cosine must fall below .25 with grip forward over .065. A positive beat above .4 with draw below .5 and no measured thrust counts as a bash. Two cues had only partial responses, Vanguard switch at 1.56 s and Spearman cancellation at 3.12 s. The 40 ms direct Spearman drill started 5/4/4/4 actors, versus 5/3/3/3 after Move. Vanguard started five each time. Twenty-four Spearman starts used diagonal aim. The front spear motion is more visible on approach, though the bars obscure the close exchange and individual rear strikes can read short. The 1× clip pairs A08 left and A09 right at span 16.6, cropped from 640×480, one frame per 80 ms. [Per-cue counts and exceptions](actions.csv) · [Comparison](trial2.mp4)

Both roles hit each of the six selected dummies in separate fresh drills. Chromium touch dispatch changed span 16.6 → 9.96 → 24.9 with zero release orders. The input run checked panel, mouse and touch recipients, role switching, focus, drag, wheel, reset, casualty and ridge. Debian 13 Chromium 156 SwiftShader gave 77 calls per rendered sample, 128 neighbor grids and 1,580 observability checks for each build in the 120-step smoke. Heap deltas were about 1.07/3.64 MB under concurrent load. This includes transient browser allocations. Pose work stays within the live detachment. The timing sample cannot establish device performance. [Cost](cost9.log)

## Source and reproduction

| Revision | Commit | Full tree | src |
|---|---|---|---|
| A08 | f9ddd5695cff601585859fa1b894496b939cdca6 | f7d1c23220b584c1cfe77628210e31cdcc6fd6b4 | e7f54b4769a2b9242580bf7f61efc5ee8dd5fa10 |
| A09 | 97159a1e5f8e25317f68ee3e9fe2f23c08ecbcaf | b51aa826bca6036bdc642806d7929c317bfac389 | afa040439c312244ff802d04f0a0697925233b48 |

At the A09 implementation commit stage Three.js through the LICENSE write in tests/miniature/recovery/prepare.py and run `python3 -B tools/build_miniature_polish.py dist/three`. Two independent clean worktrees produced identical HTML. At the evidence revision place the pinned A08, A09 and M01 HTMLs in dist. From repository root run this directory's check.py A09 redirecting stdout to dist/check9.log, then reduce.py and turns.py. The final assertion in reduce.py deliberately reports the failed safety gate. Other scripts take no arguments except cost.py A09 and film.py A09 2. The evidence harness inherits A08 with legacy fixture setup, A08 as reference and extra display diagnostics. [M01 reference](https://github.com/dorgesilas/Veilwards/blob/54252f1715188278785e08860c76366df0ff9d88/artifacts/P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html)

Delivery commit `508b5fce43744485ef11f3d567ddae4fda4fcdb2` has full tree `75461883195a5991684d69f047d1ffa6e0bf2a0e` and runtime tree `afa040439c312244ff802d04f0a0697925233b48`. The GitHub download and independent rebuild matched SHA-256 `ab4918175ac139a155bb685beecc48b4f22c2cab0b896c301e91ff270c14788c`. The downloaded clip also matched the local capture. [Failed A09 diagnostic HTML](https://github.com/dorgesilas/Veilwards/blob/508b5fce43744485ef11f3d567ddae4fda4fcdb2/artifacts/P-VIS-03-P02-C09-A09/Veilwards_P-VIS-03-P02-C09-A09_Melee_Polish_Solo.html) · [Pinned clip](https://github.com/dorgesilas/Veilwards/blob/508b5fce43744485ef11f3d567ddae4fda4fcdb2/evidence/P-VIS-03-P02-C09-A09/trial2.mp4)
