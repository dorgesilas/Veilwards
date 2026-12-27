# P-VIS-03-P02-C05 · Mid-Weight Momentum

**Private Training Solo experiment for owner A/B review.** My recommendation is to playtest B alongside A. Keep A as the checkpoint. Ordinary corners feel more responsive and retain a useful difference between a moving squad and a standing start. The main tradeoffs are changed combat opportunities, a brief lag between travel and some soldiers’ facing, and less accurate route estimates. This is not clearance for integration.

[Download A · C04](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/raw/069d77e3151d540d9a7bcfc0d0cc7e320316eedc/artifacts/P-VIS-03-P02-C04/Veilwards_P-VIS-03-P02-C04_Fluid_Formation_Solo.html) · [Download B · C05](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/raw/113ac81bc08732d2c976f3a430304a48ff0ea20a/artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html) · [B file page](../../artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html)

## Owner checklist

1. Reset, choose Vanguard, press March and redirect diagonally while moving. Compare with starting diagonally from rest. Watch the back feet and flag at normal zoom.
2. Try a right angle, then Reverse at cruising speed. Does the first keep enough weight and the second still look planted? Repeat with Spearman.
3. Alternate March and Reverse rapidly and then commit to one destination. Judge response after the last input. A nearby order that rounds to the current tile can still clear the route.
4. Place Targets, Attack, then Break away during a stroke. Probe back across the range edge. Watch for a held spear, sliding or an implausibly easy escape. Repeat on the ridge.

## Design and boundaries

The [assignment](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/185397fe4bf650e7a5467bd7dd654b25bf8eaa03/scrolls/P-VIS-03/P02-C05/IMPLEMENTATION.md) authorizes an isolated movement trial. C04’s [assessment](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/a35a1c098ba7396a2204485f17aa634bd1c2501d/evidence/P-VIS-03-P02-C04/MOVEMENT-ASSESSMENT.md) explains why the former pivot lock was perceptible.

Only two implementation files were added.

- [turn.part](../../src/experiments/miniature/momentum/turn.part) holds the Solo eligibility test, bounded facing and a weakly keyed history of usable speed, last travel bearing and reversal commitment.
- [build_miniature_momentum.py](../../tools/build_miniature_momentum.py) wraps the C04 builder. Checked single replacements label B and opt eligible calls from stepSquadMovement into the default-off stepMarchRoute path. Enemy calls retain the original default. No normal build imports the fragment.

The gate requires active Training combat, Solo slot zero, no Campaign, a regiment and Vanguard or Lancer type. There is no additional soldier authority, saved field, network state or alternate pathfinder. C04’s viewer, profiles, ordinary straight acceleration and braking, final cap, occupancy clamp, waypoint handling, collision resolver, combat facing, action rules and UI remain in place. The existing no-route, close-waypoint and blocked-step paths still apply.

**Policy.** Each step uses the greater of the remaining facing error and the angle from the last actual travel direction when moving. A constant angular budget of π divided by (1.35 × profile turn duration) gives about 256.4°/s for these regiments. A new intent does not restart an easing timer. The availability factor is one minus smoothstep of the angle divided by 154.8°, clamped to the unit interval. The cubic gives about 95% at 20°, 80% at 45°, 38% at 90°, 4.5% at 135° and zero at 180°. It approximates the brief while preserving a smooth decrease.

A moving turn at or above 149.4° latches a plant through zero stored speed even if the command changes. This prevents alternating directions from reusing the previous speed. The latch introduces a deliberate threshold for very sharp turns. Heading keeps advancing. Usable travel is bounded by the aligned share of the current group and occupancy maximum, the profile-controlled scalar and recovery from the previous usable speed at at most 2.6 tiles/s² times availability. The scalar still brakes at 5 tiles/s² except for existing physical clamps. A turn can immediately reduce the usable component more than that scalar brake. This is a projection onto the legal next leg, not a continuous inertial arc. The route direction can change abruptly but the full incoming speed cannot simply be redirected around a hard corner.

## Measured response

Matched command boundaries on the 40 ms trace. Values are simulation seconds from the order to first position change / 0.1 tile from that position. The two roles agree except where marked V and L. First movement can be tiny, particularly at 135°. The second number is more useful for judging response.

| Maneuver | A | B |
|---|---:|---:|
| Straight departure | .04 / .28 | .04 / .28 |
| Rest 45° | .40 / .64 | .04 / .28 |
| Moving near 45° | .40 / .64 | .04 / .12 |
| Rest 90° | .52 / .76 | .04 / .36 |
| Moving near 90° | .52 / .76 | .04 / .20 |
| Rest 135° | .60 / .84 | .04 / .48 |
| Moving near 135° | V .60 / .84, L .64 / .88 | .04 / .44 |
| Rest 180° | .72 / .96 | .16 / .68 |
| Moving 180° | .72 / .96 | V .28, L .32 / .68 |
| Rapid from first reversal | 1.64 / 1.88 | V .28, L .32 / 1.52 |
| Rapid from final order, 1 s later | .64 / .88 | .12 / .48 |

A separate stress case issued 24 alternating orders at 80 ms intervals before settling. A reached .1 tile after .28 s from the first order while still oscillating. B took 1.56/1.60 s (V/L). From the final order A needed .96 s and B .68 s. Suppressing contradictory motion is intentional. No increase in straight peak speed was observed. Straight and rejected fractional-order A/B traces matched exactly. Vanguard’s jog returned empty routes at boundaries 80, 104 and 157 in A and 80 and 104 in B. Different positions change which orders round to the same tile. Quantization was untouched.

### Vanguard moving speed curves

Actual displacement divided by elapsed time in tiles/s. Incoming speed 1.16. The diagonal first leg is 46.36° because the order was issued between tiles.

| Time after input | Diagonal | 90° | 135° | Reverse |
|---:|---:|---:|---:|---:|
| .04 | .910 | .440 | .052 | 0 |
| .12 | 1.074 | .549 | .080 | 0 |
| .24 | 1.160 | .786 | .187 | 0 |
| .40 | 1.160 | 1.160 | .470 | .111 |
| .60 | 1.160 | 1.160 | .970 | .468 |
| .80 | 1.160 | 1.160 | 1.160 | .976 |

At .04 s stored speed was .96 in all four cases. The 90° step moved −.017585 tile in x, zero in z, while heading reached −10.26°. On reversal the scalar reached zero at .24 s before any reverse progress. Spearman starts at 1.276 and takes one more 40 ms braking sample. A’s shallow-route second stop occurs without a new command. Vanguard arrived at 7.68 s in A and 6.56 s in B. The unchanged route estimator for the separate (7,5) to (4,11) test predicts 7.44 s for both. Actual times were 7.72 and 6.80 s. It now overprices this bent route by about .64 s. Reassess detour ranking before broader use.

## Navigation, orders and combat

The [additional scenarios](../../tests/miniature/momentum/extra.js) use the Training simulator. Extra mixed rosters are test fixtures, outside the two-detachment display. Each runs 16 simulation seconds with matched seeds and event boundaries. [40 ms](40-orders.json) · [20 ms](20-orders.json) · [irregular](mixed-orders.json)

- The four-detachment group includes two excluded Knights. At 40 ms maximum longitudinal spread changed from 3.47 to 3.05 tiles. The eight-detachment convergence with two hostile fixtures changed from 5.61 to 4.90. The last active route cleared at 12.76 vs 9.88 s in that crowd. Slowed unit-samples fell from 616 to 311 and leader samples from 230 to 194. The opposing allied passage kept 27 slowed and 29 leader samples in both. These are scenario outcomes, not a general congestion guarantee.
- The occupied final tile blocked both builds. Minimum center distance was .7601 tile. On a replacement order both reached (4,10), with 18 vs 20 slides. The two-leg queued continuation reached (4,4). Attack-Move engaged and resumed, defense pursued and returned within .025 tile of (7,6), and explicit pursuit resolved its target. Checks include group speed while a coordinated Vanguard is active, final routes, terrain and hostile gaps. No path costs or yielding rules were tuned.
- In the active pursuit drill the enemy remains invulnerable and attacks normally. At 3.56 s the Vanguard-to-enemy distance at the allied action check was 1.423 in A and 1.704 in B against a 1.451 limit. A landed action 4. B had already withdrawn, then reengaged at 6.64 s. B landed five hits versus six in A on each clock. Both ended at 96 HP on fixed clocks. On the irregular clock B ended at 103 versus 96 in A, one fewer incoming hit. That temporary escape advantage warrants balance review against unchanged enemies.
- At 40 ms the main replay lost four hits. Vanguard edge exited at 10.44 s before the next swing. Vanguard repeat was 1.479 away at 9.56 s versus A’s 1.398. Vanguard and Spearman feints left range at 6.56 and 8.36 s before the old 7.56 and 9.12 hits. Other changed timestamps include earlier reentry and delayed opportunities. Each contrast file pairs changed hits with position, remaining attack timer, legal target IDs, distances and damage. Invulnerable targets record hit power without losing HP. No compensating attacks or new cancellation windows were added.

- On the two subdivided clocks Vanguard inside gained one hit. B reentered range at 7.00 s, distance 1.447, and had legal opportunities at 13 and 15 s (about 1.387 and 1.299). A’s late hits occurred around 14.7 and 16.7 s instead. Compare within clocks. Numerical integration changes exposure near the range boundary.

## Visual review and verification

Read left to right within each strip, A above B. Same simulation tick, 40 ms steps. Normal views hold the camera fixed. Combat and same-tile close-ups follow the subject. All intervening simulation ticks ran and the capture harness matched sampled body matrices and centers to the traces.

| Watch | Normal RTS | Detail |
|---|---|---|
| Vanguard diagonal | [RTS](vanguard-march45-RTS.jpg) | [Feet and departure](vanguard-march45-detail.jpg) |
| Spearman right angle | [RTS](lancer-march90-RTS.jpg) | [Staggered facing](lancer-march90-detail.jpg) |
| Vanguard reversal | [RTS](vanguard-reverse-RTS.jpg) | [Plant and restart](vanguard-reverse-detail.jpg) |
| Spearman combat | [RTS](lancer-combat-RTS.jpg) | [Withdrawal](lancer-combat-detail.jpg) |
| Explicitly shared destination | [RTS](lancer-rest90-RTS.jpg) | [Overlap](lancer-rest90-detail.jpg) |

The clearest improvement is the diagonal. By tick 34 B has changed bearing and advanced while A is still in place. The reversal still reads as a stop. The first tiny increments can precede a readable stride. Some figures face across travel briefly, particularly with spears. On the 40 ms right angle, B covered up to .085 tile while at least one member differed from travel by over 45° versus .062 in A. This is a lag indicator, not a direct foot-slip measurement. It includes deliberate combat facing in combat cases. The shared footprint remains orderly. No viewer corrections were made.

| Clock | Paired samples | Genuine hits A → B | Strong strokes / surviving actions A → B | Strong while moving A → B |
|---|---:|---:|---:|---:|
| [40 ms](40-analysis.json) | 18,835 | 97 → 93 | 93/95 → 91/91 | 60/62 → 80/80 |
| [20 ms](20-analysis.json) | 37,604 | 97 → 94 | 94/95 → 92/92 | 61/62 → 80/80 |
| [Irregular](mixed-analysis.json) | 37,604 | 97 → 94 | 94/95 → 92/92 | 61/62 → 80/80 |

The inherited per-frame inspector recorded zero assertion failures. It checks cue identity, eligibility at start, unique starts, committed holds, no tracking after loss, gait phase, blocked ground, heading, reach and banner displacement. The historical cross-build equality gate belongs to C03/C04. Here the paths intentionally diverge. The old boundary misses cannot be counted as strokes recovered on identical actions.

Across B samples, minimum within-group center gap was .2359, maximum leash 1.274, maximum displayed step .138 and maximum pole height step .080 tile. Minimum height-clipped blade, spear and lowered-spear distances to peer axes were .0738, .0848 and .15008 tile. The latter remains tight. Ridge, casualty and center-choke schedules are included. The jog shows one substantial depth reversal for Vanguard rear ID 1 in B versus the prior zero, with .183 tile cumulative relative depth travel at 40 ms. Every final measured home error was below .025. Sampling cannot certify continuous mesh clearance or exact planted feet.

**Shared destination exception.** The extra Spearman rest-90 command ends on the stationary Vanguard at (7,5). Both builds show coincident displayed centers, so a global inter-group clearance claim would fail. The inherited near-pass cases stayed at or above .250. Friendly occupancy slows movement without prohibiting a shared destination. At sample 52 in B the existing 40% cap drops stored speed from 1.276 to .5104. An initial open-space brake assertion caught this. The candidate check now verifies that special clamp explicitly and keeps the finite brake bound elsewhere. The original suites are unchanged.

## Cost and test scope

[Frame samples](profile.json) · [Timing](timing.log) · [Order workload](orders.log) · [Offline controls](offline.log)

Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, 480×320, 12 samples per build per job after warmup, two detachments / ten displayed soldiers. Median milliseconds are update / render submission / total including synchronous pixel readback. Timings include instrumentation, parallel workloads and substantial software-renderer noise.

| Job | A | B | Median calls / triangles, both |
|---|---|---|---|
| Moving diagonal | .30 / 3.80 / 291.35 | .45 / 4.25 / 298.95 | 20 / 18,980 |
| Advancing fight | .35 / 10.50 / 214.40 | .40 / 4.55 / 381.25 | 43 / 25,540 |
| Converging traffic | .35 / 3.20 / 174.85 | .40 / 2.60 / 179.10 | 35 / 22,244 |

The turn window went from 6 to 24 physical steps, hostile checks and spatial updates as travel resumed sooner. Fight and traffic both recorded 24 of each per build. No controlled repath fired in these short samples. Geometry and texture counts were stable within jobs. The 40 ms eight-detachment simulation had 1,735 → 1,561 spatial updates, 1,700 → 1,524 hostile point checks, zero controlled repaths and 4.20 → 1.04 aggregate seconds with an active route and no displacement. Mean instrumented update time went from 1.11 to 1.40 ms in that run. This does not establish a device-level speedup or exercise every repath branch.

[Normal build](regression.log) passed 1,147 gameplay tests, 32 benchmarks and exact Batch 1. [ANIM-01](animation.log) passed 147 checks. [Training containment](containment.log) passed seven. These protect the unchanged shared build. Candidate-specific tests ran against the two HTML files. Each clock matched 1,100 isolated excluded samples covering hero, lone, archer, Knight and enemy turns. Mode-guard probes checked host, guest, Campaign and Training flags without connecting peers. Offline Chromium loaded the freshly downloaded HTML through set_content and exercised both role controls and repeated mouse orders with no HTTP requests. [Vanguard](Vanguard-file.png) · [Spearman](Spearman-file.png). Direct file navigation, physical phone, human playtest, co-op and network acceptance remain unverified.

During harness setup an ambiguous verifier import selected a historical provenance module with an unavailable revision. The final runner explicitly imports the fluid inspector. The first supplementary order run used unequal clock horizons. It was replaced by equal 16-second runs. No historical suite was edited.

## Provenance and replay

Branch **experiment/p-vis-03-p02-c05-mid-weight-momentum** in khunphaengaming001-debug/VEILWARDS-MERC-2-Lab. [Identity and HTML differences](provenance.log) · [Replay log](replay.log) · [Checksums](SHA256SUMS)

| Identity | Value |
|---|---|
| C04 review | 8b54fe21f86834b1655090ca82bbe713039f64aa |
| C04 implementation and C05 parent | 5525ad1a73d0375b47d0ee70cceb6608d78fabaa |
| C04 tree / src | 2595ae1a11042d6bf9f523652d37c14c341e534b / 21c21b90d8db060f0f5d270887a15f96b8de151c |
| C04 artifact | 069d77e3151d540d9a7bcfc0d0cc7e320316eedc |
| C04 bytes / SHA-256 | 2,598,962 / 45f3504225061234f4500344c806da5cdb6a71c54d0ce4b0bc4644fd501876eb |
| C05 implementation | e88f03cbe05199eb09282ac14ea72283eb34e203 |
| C05 tree / src | a099508ebfb406d32cdb2edcb22e2706cc95e2ad / ea42c4dd1b33310e5a68d0218cfad1854fc10780 |
| C05 artifact | 113ac81bc08732d2c976f3a430304a48ff0ea20a |
| C05 bytes / SHA-256 | 2,601,325 / eaef9e38baa07349eb61c91d4d7935c5dbe0206cee49478ced25be86e6fd585c |
| Test harness and raw pairs | dcfa23358f5408adc03281b081fd2cd6c56ce096 |

The C04 review is four commits ahead, zero behind, with 72 paths confined to RETURN, artifacts and evidence. The clean C04 rebuild matched the pinned blob before editing. B rebuilt identically in a second clean detached checkout and matched a fresh GitHub clone. Engine and fluid viewer trees match A exactly. HTML differences are restricted to title, build metadata and the marcher region. All 81,077 historical C04 root arrays matched across the inherited 54 schedules. Twelve added cases make 66 paired schedules per clock, seed 51 for each run. Irregular substeps cycle 9/31, 27/13, 16/24 and 33/7 ms. The ten supplementary order scenarios per clock are separate.

**Evidence format.** [40](40.jsonl.xz), [20](20.jsonl.xz) and [irregular](mixed.jsonl.xz) packs contain one tab-separated filename and JSON array per line after xz decompression. The -old suffix marks A. Each frame includes root, route, members, transforms, eligible IDs, hit records, target positions and range. Analysis curves contain elapsed time, dx, dz, physical speed, stored speed, scalar acceleration, heading and desired angle in degrees. Changed-hit records are in [40](40-contrast.json), [20](20-contrast.json) and [irregular](mixed-contrast.json). Each clock-scenario gzip file contains the supplementary A/B records in that order. See [extra.js](../../tests/miniature/momentum/extra.js) for row layout.

Rebuild at each exact implementation revision in a clean checkout using Python 3.12 and the pinned handoff-context/three/build with tools/build_miniature_fluid.py for A or tools/build_miniature_momentum.py for B. For test replay use a disposable review checkout with Chromium, Python Playwright, Pillow and DejaVu Sans. Fetch the C04 review commit if absent. The following regenerates evidence, including machine-dependent timings.

```bash
mkdir -p dist
cp artifacts/*/*.html dist/
git show 069d77e3151d540d9a7bcfc0d0cc7e320316eedc:artifacts/P-VIS-03-P02-C04/Veilwards_P-VIS-03-P02-C04_Fluid_Formation_Solo.html > dist/C04_Fluid_Formation.html
Q=tests/miniature/momentum
python3 "$Q/trial.py"
python3 "$Q/check.py"
python3 "$Q/contrast.py"
python3 "$Q/extra.py"
python3 "$Q/summary.py"
python3 "$Q/views.py"
python3 "$Q/views.py" offline dist/*C05*html
python3 "$Q/profile.py"
python3 verify.py
node tests/individual-animation.mjs
```

For the historical comparison, run the pinned C04 review’s evidence/P-VIS-03-P02-C04/bundle.py unpack in its own checkout and pass that expanded evidence directory to provenance.py. For Training containment run node --test tests/training-damage-containment.browser.mjs with playwright-core and THREE_BUILD_DIR pointing to a temporary directory providing three.module.js and three.core.min.js from the pinned renderer.

**Stop for owner and Management review.** Broader adoption would require class and enemy parity, navigation cost and congestion review, Campaign and terrain, Props, queue and mounted interaction, CORE and upgrade calibration, multiplayer prediction and reconciliation, authority compatibility, physical lower-end Android and desktop checks and real co-op. Visual refinements remain separate. No tracker, integration or release changes.
