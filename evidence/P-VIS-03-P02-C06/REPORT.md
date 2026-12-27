# C06 Staggered Turning Preparation

**Owner A/B review · private Training Solo · Vanguard and Spearman only**

[A · unchanged C05](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/raw/113ac81bc08732d2c976f3a430304a48ff0ea20a/artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html) · [B · standalone C06](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/raw/eb07126dc348e9900caf9721bc22fa5a6e6f571f/artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html) · [B file page](../../artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html) · [Assignment](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/4b40a509d73c30ed35dbbf096feb93a0f7877a2f/scrolls/P-VIS-03/P02-C06/README.md)

**Performance gate open.** I recommend comparing B against A at normal speed. Keep C05 as the checkpoint pending that decision. At RTS scale the first few degrees are subtle. I can distinguish the change most easily at 0.24–0.32 s, when the outer weapon silhouettes fan outward while the banner still looks planted. The foot placement is easier to judge in the close-ups. No movement advantage is intended.

## Owner checklist

1. Reset, choose Vanguard, March until cruising and Reverse. Is the order legible before the flag shifts? Does the reversal still feel weighty? Repeat with Spearman.
2. Watch a second time for one individual transfer of weight per figure. Does departure flow without a second pause, skating, twitching or everyone turning together?
3. Change direction mid-turn, then try Stop. Check a standing about-face and a diagonal as controls.
4. Place Targets, march into range and break away during a stroke. Can you identify who stays engaged? Watch for a snap, clipped spear or extra strike. Compare both roles on the ridge.

## Fixed-camera comparison

Each column advances 80 ms of simulation. A is above B within each pair. The fixed 640 × 480 views use span 16.6, yaw 0.15, with native-size crops. Detail span is 5. Every image replays from reset to its timestamp and checks the root and rendered body matrices against the corresponding recorded sample.

![Vanguard · RTS](vanguard-reverse-RTS.jpg)
![Spearman · RTS](lancer-reverse-RTS.jpg)

[Vanguard feet](vanguard-reverse-detail.jpg) · [Spearman feet](lancer-reverse-detail.jpg) · [Mixed contact](lancer-mixed-detail.jpg)

## Moving reversal measurements

[Review measurements](review.log) · [40 ms checks](40-check.log) · [20 ms checks](20-check.log) · [Irregular checks](mixed-check.log)

All times below are milliseconds after the order. Response is the first rendered yaw change exceeding 0.01 radian. It is a measurement proxy. Visibility at normal speed needs owner judgment. Travel columns give the first root change over 10⁻⁷ tile and arrival at 0.1 tile, identical in A and B.

| Clock | Vanguard first A → B | Spearman first A → B | Vanguard travel | Spearman travel |
|---|---|---|---|---|
| 40 | 440 → 80 | 440 → 80 | 280 / 680 | 320 / 680 |
| 20 | 420 → 80 | 440 → 80 | 260 / 660 | 280 / 660 |
| Irregular | 440 → 73 | 440 → 73 | 240 / 656 | 307 / 680 |

At 40 ms the five Vanguard onsets by slot were 80, 160, 120, 160 and 120 ms. Spearman showed 120, 160, 120, 80 and 160 ms. Vanguard yaw magnitudes at 240 ms spanned 21–59° while A still showed zero. The five angles advanced monotonically through handoff in both open reversals on every clock. The flag matched A exactly. The stationary body centroid moved at most 0.00518 tile. Both turn sides triggered at 150.78° for Vanguard and 149.85° for Spearman on the 40 ms clock. The 148.88° and 147.63° controls stayed unchanged.

In the mixed Spearman strip, IDs 1 and 2 turn before their C05 counterparts while 3 and 4 maintain enemy facing. That strip illustrates facing between strikes. The separate Spearman inside-range drill recorded early yaw alongside a committed peer for 24, 23 and 47 samples respectively. The inherited schedules retained 93, 94 and 94 real hits and 176, 178 and 178 visual starts. No new hit or compensation.

**Bounds and limitations.** Across the three clocks 68, 67 and 67 preparation windows opened. Respectively 172, 166 and 172 member opportunities were skipped at entry, including moving, reserved and space-constrained figures. Peak cosmetic displacement was 0.03615 tile or less. The inherited viewer cases reached 1.274 tiles maximum leash and zero final home error to five decimals. The near pass stayed above 0.250 tile. The explicit shared tile retained zero separation in both builds.

- During full support through the first 1.2 radians the submitted boot center stayed within 0.003 tile of the pre-order world anchor on open reversals and 0.0101 across measured cases. The open sole matched the authored 0.004 lift above ground to within 10⁻⁶ tile. These bounds exclude roll-out, cancellation and walking. They do not establish perfect foot locking.
- Sampling the pivot interval at quarter fractions between successive transforms gave minimum peer-center, inter-member boot-center and weapon-to-peer-axis distances of 0.2781, 0.1830 and 0.0759 tile respectively. Minimum sampled lowered-spear clearance in the inherited cases remained tight at 0.15008. Interpolated chords can miss curved sweeps. These are sampled checks, not continuous mesh guarantees.

## What changed

- The [opt-in builder](../../tools/build_miniature_preparation.py) inserts the [viewer fragment](../../src/experiments/miniature/preparation/pivot.part) only in this comparison. The [generated diff and rebuild log](build.log) show the title, build stamp, an observation after occupation and contact, the fragment and a final pose call. No changes to normal builds, gameplay, shared engine, C05 march policy, historical tests or combat choreography.
- A cue requires actual incoming movement on an active route, a valid next leg at least 149.4° away from it, advancing heading, the existing C05 plant latch and no displacement, obstruction or occupancy slowdown. A final tile snap does not qualify. A pilot exposed an abrupt facing correction on re-entry after snapping to a destination. Requiring the prior route still to be active removed that false start. Standing and ordinary turns stay with C05.
- After C05 chooses its fighters, the display checks contact, queued and playing strokes, finite holds, release, readiness and spear support. It declines soldiers already moving locally at the plant. It checks flat unblocked ground under the boot patch, station leash, peer spacing and extended weapon lanes. The closed Training fixture has five slots per role. No new scene scan or path search.
- A stable slot delay of 52–136 ms leads into eased rotation. The first 1.2 radians pivot around one boot while the other lifts. The horizontal arc fits within 0.04 tile. Weight rolls out during departure and the existing beat continues from actual travel. Pose offsets never enter the station or striker score. Changed orders settle toward current facing. Combat immediately takes precedence. A short refractory interval prevents repeated decorative shuffles.
- Hold, order spam, rejected or rounded inputs, losses, retargeting and terrain were stress cases. The range-edge drill still protects facing even between swings. Existing shared-destination coincidence remains possible. C05's different combat opportunities versus C04, estimator bias and speed asymmetry with enemies remain open.

## Verification

**Exact on the matched schedules.** The [replay log](paired.log) covers 66 pinned C05 schedules plus 26 new cases per clock. That is 124,441 sample pairs including resets. The harness rejects any difference in serialized state, seeded random generator, ownership, orders, paths, speed caps, collision results, movement history, combat ledger or transient events. Logical headings, flags, actual gait beat, contact assignments, cue owner, activation, target, hold, hit and stroke data match separately. Protected body, weapon and boot matrices must match. Viewer-only yaw, offset and foot lift can differ. The existing viewer inspector checks the displayed heading against the body transform. See [scope and raw schema](../../tests/miniature/prep/README.md).

| Clock | Paired samples | Raw files | Additional tests |
|---|---:|---|---|
| [40 ms](40.json) | 24,925 | [Vanguard](40-vanguard.zip) · [Spearman](40-lancer.zip) | [Orders](40-orders.zip) |
| [20 ms](20.json) | 49,758 | [Vanguard](20-vanguard.zip) · [Spearman](20-lancer.zip) | [Orders](20-orders.zip) |
| [Irregular](mixed.json) | 49,758 | [Vanguard](mixed-vanguard.zip) · [Spearman](mixed-lancer.zip) | [Orders](mixed-orders.zip) |

The [additional tests](extra.log) compare ten 16-second scenarios, including attack-move, queue, hostile block, defense, active pursuit, crossing, group caps and mixed traffic with excluded Knights. Each clock also has 1,100 excluded probes and two roles × four rendering schedules (normal, repeated, skipped, absent) with pause/resume, Hold, death and reset. Simulation-only rosters stress congestion beyond the two visible Alphas. Comparisons are A/B within each schedule. These checks do not establish live peer behavior.

[Gameplay and benchmarks](gameplay.log) passed 1,147 gameplay tests, 32 benchmarks and exact Batch 1. [ANIM-01](anim.log) passed 147 checks. [Training containment](training.log) passed six initially. The 25% case exceeded the 30 s browser navigation timeout twice ([retry](training-retry.log)) and [passed](training-slow.log) with only the navigation budget increased. [Offline controls](offline.log) passed using embedded standalone bytes without HTTP requests ([Vanguard](Vanguard-file.png), [Spearman](Spearman-file.png)). Direct file navigation was not exercised. During harness setup the verifier first resolved a historical namesake. The final runner selects the fluid inspector explicitly. Repeated extra renders during capture changed a later C05 stride sample, so each final still is independently replayed to its timestamp and verified.

## Performance and unresolved gate

**Visual review only. I cannot certify zero per-frame allocation.** The new code reuses the rig, history records, batches and existing fixed slots. It creates no explicit objects or arrays in the per-frame functions. The browser still attributed heap activity to them. The steady test below also shows that reset alone cannot explain the observation. Keep C05 as the technical checkpoint.

[SwiftShader results](profile.json) · [Two passes in ABBA order](profile.log) · [CPU repetitions](cpu.json) · [Timing log](cpu.log)

Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, 320 × 240, seed 51, 40 ms simulation steps. Two runs of 16 frames per build per job. Viewer timing wraps preparation and squad drawing. Total frame time includes simulation, submission and a synchronous pixel read. Values are median / p95 milliseconds. Calls, triangles, geometry and texture counts matched frame by frame.

| Two Alpha workload | A viewer | B viewer | A frame | B frame | Median calls / triangles |
|---|---|---|---|---|---|
| Moving reversal | 0.50 / 1.65 | 0.85 / 3.38 | 221 / 379 | 209 / 456 | 20 / 18,980 |
| Idle | 0.40 / 8.31 | 0.30 / 3.08 | 323 / 2,764 | 289 / 1,283 | 20 / 18,980 |
| Fight | 0.80 / 50.94 | 0.50 / 4.32 | 494 / 1,967 | 345 / 630 | 41 / 25,508 |
| Congestion | 0.55 / 9.79 | 0.50 / 21.10 | 549 / 1,307 | 457 / 3,539 | 35 / 22,244 |

The reversal viewer median rose in both passes. Without GPU readback, 192 frames per job showed 0.10 → 0.30 ms median on reversal, with p95 2.20 → 1.88 ms. Other CPU medians matched. This is a small repeatable median cost. Frame tails are highly variable with concurrent tests and shared software rendering. No device-level performance conclusion follows.

[Allocation sampling](heap.log) used six repeated resets with 38 warm-in and 20 measured motion steps per reset after warmup. Estimated total sampled bytes went from 6.99 to 7.17 million on reversal, and 8.24 to 8.28 million on idle. Reversal samples attributed 101,148 bytes directly to the three new functions versus 784 on idle. [20,000 repeated evaluations of one active pose](hot.log) still produced samples under observation, distance math and pose evaluation. A [separate diagnostic](heap-control.log) replacing distance math in memory did not eliminate heap growth. GC, numeric boxing and compilation complicate attribution. These are sampled heap estimates, not retained memory or exact allocation counts. The standalone artifact contains no diagnostic substitutions.

## Provenance

Branch `experiment/p-vis-03-p02-c06-staggered-turning-preparation`. [Replay instructions and raw format](../../tests/miniature/prep/README.md). The implementation commit adds only the two linked runtime/build files. The playable, test harness and evidence follow in separate commits.

| Identity | A | B |
|---|---|---|
| Implementation | e88f03cbe05199eb09282ac14ea72283eb34e203 | b54575f6c6822c97be064a220763ccceb95a2bd0 |
| Full tree | a099508ebfb406d32cdb2edcb22e2706cc95e2ad | 7e29a59b377a0cf2f17ed7615c0a9a8c333c7543 |
| src | ea42c4dd1b33310e5a68d0218cfad1854fc10780 | 32d0e48e3ee3af4aec69f187ac02b1f20beed071 |
| Artifact | 113ac81bc08732d2c976f3a430304a48ff0ea20a | eb07126dc348e9900caf9721bc22fa5a6e6f571f |
| Bytes | 2,601,325 | 2,606,065 |
| SHA-256 | eaef9e38baa07349eb61c91d4d7935c5dbe0206cee49478ced25be86e6fd585c | df3a6f556733305da66753efcba4780d098e82c65458752ba1aca644ac43ecef |

B descends directly from A. Each artifact matches a fresh detached build at its own implementation revision. Building A inside B's checkout stamps B's revision and tree. The final provenance check uses separate checkouts and exact byte comparisons. The C05 schedules and extra fixtures come from dcfa23358f5408adc03281b081fd2cd6c56ce096.

**Stop for owner review.** No integration, production adoption, tracker change, C07 or release. Physical Android, co-op, live Campaign and broader roster acceptance remain unverified.
