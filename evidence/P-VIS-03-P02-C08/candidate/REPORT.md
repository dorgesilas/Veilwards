# C08 · Comfortable imperfect arrival

**Isolated Training Solo candidate for owner review.** C05 remains the technical checkpoint and C06 the visual reference. This review covers Vanguard and Spearman (Lancer) only. Production, release, trackers, C07 and other branches are unchanged. The [earlier diagnostic](../README.md) describes the rejected first experiment.

[Unchanged A](https://github.com/dorgesilas/Veilwards/blob/cd34d2055a17726497be3511726ba4e0cdf072a2/artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html?raw=1) · [C08 B](https://github.com/dorgesilas/Veilwards/blob/e1c510d9839dc1ebebc8f4fd7f808b28e587b00d/artifacts/P-VIS-03-P02-C08/Veilwards_P-VIS-03-P02-C08_Comfortable_Imperfect_Arrival_Solo.html?raw=1) · [1× comparison](arrival.mp4) · [Performance](PERFORMANCE.md) · [Build proof and generated diff](build.txt) · [Reproduction](RUN.md)

**Review result.** B kept every comfortable rest still across 246,611 main paired ticks. A moved on 23,581 of the same retained-rest ticks. Canonical state and cue comparisons matched, including all 1,395 strong-swing samples at the C06 world positions. At 20 ms the largest body step rose from .06453 to .06657 tile during the spear approach. Open reversal support stayed within .003 tile, and unchanged-yaw idle boots had no measurable drift. See the [verification log](verification.log) and [clearance limitations](#movement-combat-and-input).

**Performance remains open.** Median CPU time for the viewer at arrival was 0.10 ms in both builds. C08 sampled about 7% more allocated bytes during arrival and 2.6% more in the warmed idle probe. Software-rendered idle frame intervals were more variable, with p95 rising from 97.52 to 203.49 ms. The measured response match is in simulation time. See [timing and allocation details](PERFORMANCE.md).

## What changed

C06 waits about 0.60–0.64 s after stopping, reassigns stations, then walks the corners home. Its contact planner also ranks fighters using those stations. Changing the offsets sent to that planner could change who attacks.

The [viewer code](../../../src/experiments/miniature/arrival/stand.part) records already quiet, supported positions once, immediately before C06 revises the stations. A moving member, active reservation, pivot, queued route, congestion, nearby allied root, excessive offset, close pair or unsafe ground prevents admission. The .85 catch-up threshold, .28 separation check and four terrain probes around each station are viewer checks. Navigation and the 1.35 local envelope remain unchanged. C06 still plans, turns, advances its stride clock, assigns fighters and plays gestures. The viewer places the figure at the retained point and removes the foot motion of a hidden return home. Quiet anchors do no further planning. There is no timeout that reinstates symmetry.

- During ordinary travel each retained point follows root travel. After .10 tile of travel it can close toward its logical station by up to .54 times the additional root displacement. Stopping also stops this adjustment. No waiting period is added to the command.
- Contact uses the current world point as the start and moves the visual origin toward the live station by at most .096 tile per update, with rates of 2.4 tiles/s for Vanguard and 3.2 for Spearmen before applying C06 reach. A stroke begins on its original tick. The yaw, beat, grip, reach, lifts and relative transforms continue to come from C06. When the two positions meet, the original render path resumes.
- A failed prototype froze the step as soon as a withdrawal committed. A sword then passed within .010 tile of a teammate. B lets a step already in progress finish during the wind-up. A logical commitment can therefore precede the visual plant. In the 40 ms withdrawal drill, the last translated frame for Vanguard slot 4 was tick 198. It joined C06 at 199 and extended at 200. The smallest weapon clearance in this drill was .07411 tile. No attack delay, snap or new combat rule was used.
- Existing members own the anchors. Removing soldiers leaves survivors in place. A reset discards the group. Ground height is cached at rest and sampled at the drawn position during travel. No per-member pathfinder, new mesh, per-frame container or C07 recovery layer is added.

## Watching the comparison

Silent, 25 frames per simulation second, 1×, yaw .15, span 16.6, fixed camera within each shot. These are crops of real 640 × 480 renders. The two panes share the same commands and simulation clock. The capture checks time and all surviving submitted body matrices against the corresponding replay at every frame. The time below each shot is relative to the marked event.

| Film time | Watch for |
|---|---|
| 0–7.20 s | Vanguard stops at 1.00 s. A restarts its corners after the quiet period. B holds the diagonal until the next order. |
| 7.20–11.04 s | Spearmen step away from contact and arrive at (10, 9). Compare the space either side of the flag. |
| 11.04–14.28 s | A target appears after the group has stood still. Watch the step into the first stroke. |
| 14.28–16.88 s | A new order arrives 120 ms after contact. Check the active pair and the soldiers leaving. |
| 16.88–20.04 s | A Spearman loss after rest. Watch surviving feet. |

The normal-zoom figures are small. At contact a health bar can obscure some blade pixels in both panes. The [detailed submissions](poses-40.csv.gz) and tip and clearance tests below supplement the film. The film uses vulnerable targets, matching the main sequence after its attack-move exercise. The first attempt to film the peel from a fresh page used the default invincible dummies. The matrix assertion caught the different fight in both panes. That take was discarded. Additional paired runs use the default setting. The capture initially expected five bodies after damage. It now reads the actual survivor count and checks every remaining figure.

## Provenance

The [final implementation](https://github.com/dorgesilas/Veilwards/commit/eb21cfadd58975c264e77ac881ccb6e02a9af9ab) and [its parent](https://github.com/dorgesilas/Veilwards/commit/8e96726daf20ad07c0f61e516ceea42caf60c3a6) together add only the viewer file above and [the opt-in builder](../../../tools/build_miniature_arrival.py). These two commits continue the existing experimental branch from diagnostic checkpoint `4308dab07fcc57e5c503bdad33a20b7a2bcd1c4f`. The runtime input is the pinned C06 preparation builder. The clean comparison shows all generated differences, including metadata and the three insertion points. The engine, preparation and momentum subtrees are identical. Neither production nor A calls the C08 builder.

| Identity | A | B |
|---|---|---|
| Clean build commit | `5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a` | `eb21cfadd58975c264e77ac881ccb6e02a9af9ab` |
| Parent | `929b142555c6cf528c5d5d0d38e3112df55eb2f9` | `8e96726daf20ad07c0f61e516ceea42caf60c3a6` |
| Tree | `4cbc0c74d1173f8cd06560e401ebaaad9c564cb9` | `1a878b40570e65eb0958a5a46d87e4762270843a` |
| Source tree | `32d0e48e3ee3af4aec69f187ac02b1f20beed071` | `3a4bb149d9234d9757e875295d022a09fa43144b` |
| HTML bytes | 2,606,065 | 2,609,770 |
| SHA-256 | `40813cf2fa6d7e990a885e2f718ad6b2f6476d81f803de901fe9680a12eb9ba2` | `b7b125a94ede717465e515c5296c7df0513013cbd43b205498ae132570167c44` |

C06 implementation `13c2133026cbd5525c1902affdc42523e37ad567` and its returned checkpoint share the same source tree. A matches [the published snapshot](https://github.com/dorgesilas/Veilwards/tree/cd34d2055a17726497be3511726ba4e0cdf072a2/artifacts/P-VIS-03-P02-C06). Each build was clean before and after two byte-identical builds at its own commit. The review changes add the B artifact, tests under `tests/miniature/comfort` and evidence in this directory separately.

## Movement, combat and input

Chromium 156.0.8078.79 on Debian 13, Playwright 1.62, ANGLE SwiftShader, seed 51. Each of the three clocks has 162 main pairs. These include the original 92 schedules, both original early and Hold variants, the diagnostic drills, ambush angles, losses during a stroke, movement and combat after loss, and rapid contradictory orders. Cases overlap by design. We reused recorded C06 controls for the final rerun and captured B again from the final clean HTML. The [test method](RUN.md) explains inputs, clocks and records.

**Authority and cue parity.** The comparator requires exact canonical state including RNG, events, collision outcomes, route, momentum, hit records and eligibility. It also checks banner, logical occupation, assignments, remap times, selection, headings, turn preparation, beat, cue owner, sequence, swing, departure and readiness. During protected motion it requires the same pose, axes and relative weapon and boot movement up to 0.000002 tile matrix rounding. Outside retained anchors it requires the same submitted body, boots and weapon. The second squad’s drawn positions are measured separately for allied spacing. All selected drills use identical time steps and inputs within each pair.

**Response.** [36 paired orders](response.csv) gave identical times for all 180 individual observations. First movement along the forward command exceeded .01 tile at 80 ms. The first open 180° pivot exceeded .01 rad at 80 / 80 / 73 ms for 40 / 20 / irregular clocks. The first Vanguard 40 ms turn sequence was 80, 160, 120, 160, 120 ms in both builds. Directional movement after idle includes C06 turning time. A reverse diagonal at 7.76 s first advanced at 400 ms with both builds on the 40 ms clock.

**Real mouse input.** [Projected ground clicks and Targets](mouse.json) reached (9, 7) with Vanguard and (8, 7) with Spearmen. The diagnostic’s immediate return to an absolute combat pose produced a jump of roughly .42 tile. B moved at most .096 on that first 40 ms tick, A .01248. The same attack was already underway. B’s approach is visibly brisker than C06. In the scripted post-idle loss, survivors did not move on the casualty tick.

**Interrupted contact.** Both roles, eight neighboring cells and orders directly away at 40–240 ms give 96 windows per clock. The test includes the contact lead-in and 22 further 40 ms intervals after reissue. Strong-swing tip gaps match A exactly in every window, including windows without a strong stroke. No zero-gait committed anchor remained displaced. The 40 ms C06 control already has 8 windows below .19 peer spacing and 13 below .07 weapon spacing in these extra stress tests. The B minima in these tight windows were no worse. The same diagonal departure can put a teammate close to the retracting weapon in either build. These remain limitations.

The first implementation used 2.4 tiles/s for both roles. In the 20 ms northwest Spearman test the shaft moved toward slot 3 on the first change of heading. The weapon-to-peer distance fell to .05959 when withdrawing at 80 ms. With withdrawal at 120 ms the fully lowered minimum was .12420. Giving Spearmen more travel on short updates restored .13179 and .18720 respectively, preserving the same 40 ms cap. See the [dedicated full replays](crossing.csv) and [per-tick distances](crossing.log). This adjustment affects the origin only.

**Draw schedules.** [81 pairs](draws.csv) contain 29,060 inherited order, exclusion and draw rows plus 12,480 retained-position stress rows. Inputs cover normal, repeated, every-third and absent submissions, pause, Hold, losses, lethal damage, reset, traffic and ten order scenarios. Hero, Lone, Archer, Knight and enemy movement account for 1,100 exclusion rows per clock. C06 and C08 have identical full records within each matched schedule. Comparing different schedules to each other also exposed a C06 dependency. On the first cold 40 ms Vanguard run a first draw consumes seeded random numbers before enemy creation. Later target attack and motion initialization therefore differ from the later warmed runs. This occurred identically in both builds. The [cross-schedule log](draws.log) records it. No gameplay or RNG policy was changed.

**Extra clearance findings.** The [default-dummy reruns](defaults.log) found one below-threshold blade sample on each of the two finer clocks in Vanguard peel. At 20 ms tick 446 the distance was .06946, and at irregular tick 445 it was .06542, against a .07 screen. Both the complete weapon matrix for member 2 and body matrix for member 0 matched C06 exactly on each affected frame. See [paired defaults](defaults.log). The test reports these inherited shortfalls and checks their paired matrices. In the extra withdrawal sweep three irregular Vanguard windows retained at most .02189 tile of offset at the start of positive extension. Strong-swing positions and relative animation still matched. Sampled clearance does not certify every possible input, camera or frame rate.

## Inherited checks and limits

[Suite results](suites.txt) · [Historical runner status](history.log) · [Offline controls](embedded.log)

- The clean default-off build passed all 1,147 gameplay tests, 32 benchmarks and the Batch 1 numerical comparison. Individual animation passed 147 checks. Training damage containment passed all seven browser tests. These ran at the first implementation commit. The subsequent change touches only the opt-in viewer fragment, which these default builds never read. The final candidate-specific comparisons use the amended HTML.
- In a separate checkout, the unchanged momentum trial, check and extras passed for C04/C05. The inherited motion inspector recorded 94,043 paired samples across clocks. The preparation capture, check, extras and review passed for C05/C06, with 124,441 paired samples across 92 cases per clock. Historical scripts retain their original expectations, including the symmetric end state. No failed trial was substituted for the historical control.
- Cloud Chromium rejected direct `file://` navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. The offline browser loaded the exact standalone HTML bytes via `set_content`, without modifying the page script or allowing network requests. Both role buttons, 16 ground clicks, targets, Attack, Break away, March, Reverse, Stop, ridge and Reset worked. This leaves local-file navigation itself unverified here.
- A shared destination can still put different squads on top of each other. Both retain C06 terrain-edge limitations, including boots near the ridge. A zero error count for changed feet covers the sampled translated positions only. The grounding test checks the rendered station and both boot tiles, using .00398–.0261 tile for sole height above the local surface. No new placement logic runs for excluded roles. Physical Android, live co-op, Campaign and production integration were outside this review.

## Results by clock

Main schedules. Protected and translated are member samples, strong counts swings at or above .8 magnitude, and A and B motion count ticks with movement during the same fully retained rest windows. Small movements under 0.000001 tile are ignored.

| Clock | Paired ticks | Hits | Protected | Translated | Strong | A motion | B motion | Sweeps |
|---|---|---|---|---|---|---|---|---|
| 40 | 49,387 | 168 | 30,550 | 499 | 504 | 4,717 | 0 | 14,331 |
| 20 | 98,612 | 169 | 61,872 | 949 | 255 | 9,409 | 0 | 28,517 |
| mixed | 98,612 | 169 | 61,909 | 958 | 636 | 9,455 | 0 | 28,645 |

Maximum single-tick body steps in A and B, maximum step during a translation or transition, maximum step at an interrupted command, maximum root distance and minimum same-unit clearances in tiles.

| Clock | A | B | Changed | Order | Leash | Peer | Weapon | Lowered | Swept peer | Swept boot |
|---|---|---|---|---|---|---|---|---|---|---|
| 40 | 0.13792 | 0.13792 | 0.12202 | 0.09600 | 1.22912 | 0.22748 | 0.07383 | 0.15078 | 0.26636 | 0.17284 |
| 20 | 0.06453 | 0.06657 | 0.06657 | 0.06400 | 1.26689 | 0.24502 | 0.07396 | 0.15008 | 0.27014 | 0.17215 |
| mixed | 0.11039 | 0.11039 | 0.09682 | 0.09600 | 1.27358 | 0.23525 | 0.07384 | 0.15062 | 0.27229 | 0.17526 |

Support counts and distances. A step into commitment is counted even when it ends on the same tick. Late means a moving committed station with a positive swing or zero gait. Open compares the supported sole in the open reversal test. All includes constrained turns. Station excludes C06 lunge and pivot offsets. Still pairs compare two stationary anchor submissions with the same yaw and no cue.

| Clock | Support | Open | Committed | Step in | Late | Still pairs | Open drift | All drift | Station step | Idle boot drift |
|---|---|---|---|---|---|---|---|---|---|---|
| 40 | 725 | 52 | 827 | 4 | 0 | 72,092 | 0.00206 | 0.00933 | 0.10000 | 0 |
| 20 | 1,422 | 104 | 1,782 | 5 | 0 | 144,816 | 0.00300 | 0.00893 | 0.06400 | 0 |
| mixed | 1,378 | 106 | 1,763 | 5 | 0 | 145,657 | 0.00297 | 0.01008 | 0.09600 | 0 |

Additional default-invincibility pairs. These overlap the main scenarios. Below-threshold Vanguard measurements here are reported separately.

| Clock | Paired ticks | A motion | B motion | Peer | Weapon | Lowered | Strong gap | Idle drift | Foot flags |
|---|---|---|---|---|---|---|---|---|---|
| 40 | 6,657 | 798 | 0 | 0.21619 | 0.07251 | 0.15164 | 0 | 0 | 0 |
| 20 | 13,298 | 1,604 | 0 | 0.22306 | 0.06946 | 0.15195 | 0 | 0 | 0 |
| mixed | 13,298 | 1,613 | 0 | 0.23453 | 0.06542 | 0.15073 | 0 | 0 | 0 |

### Evidence index

- 40 · [Summary](40-summary.csv) · [Timeline](40-timeline.csv.gz) · [Poses](poses-40.csv.gz) · [Support](support-40.csv) · [Default dummies](invincible-40.csv) · [Withdrawal A](interrupt400.csv) · [Withdrawal B](interrupt401.csv)
- 20 · [Summary](20-summary.csv) · [Timeline](20-timeline.csv.gz) · [Poses](poses-20.csv.gz) · [Support](support-20.csv) · [Default dummies](invincible-20.csv) · [Withdrawal A](interrupt200.csv) · [Withdrawal B](interrupt201.csv)
- mixed · [Summary](mixed-summary.csv) · [Timeline](mixed-timeline.csv.gz) · [Poses](poses-mixed.csv.gz) · [Support](support-mixed.csv) · [Default dummies](invincible-mixed.csv) · [Withdrawal A](interruptmixed0.csv) · [Withdrawal B](interruptmixed1.csv)

Film SHA-256 `7095425e09fea9a76b83eda2e02337674c0b188c525d6d0c2ce4e138e8c920d8`

## Owner A/B checklist

1. Download both files. Open each separately at default speed and zoom. Check the C06 or C08 title. Start with Reset and no targets.
2. Send Vanguard from (7, 5) to (4, 8), then Spearman from (10, 5) to (7, 8). Watch the corners for at least four seconds after each stop. In B, check that the uneven corners look comfortable and the feet stay quiet.
3. Repeat with one-tile orders, a bend, a reversal, an immediate reissue and a reissue after several seconds. Compare the first head turn, foot release and group response. Try Stop while turning.
4. Reset, send Vanguard to (9, 7) or Spearman to (8, 7), wait for rest and click Targets. Watch the approach, the first weapon arc, spacing and the start of withdrawal. Repeat with Attack and Break away in quick succession.
5. Repeat with partial loss, then move again. Try both squads in traffic and reset on the ridge. Note role, destination, timing, dummy setting and build if a planted figure drifts, a blade cuts through a peer or a second shuffle appears.

Owner visual acceptance is pending. No merge, release, broader combat policy or C09 work is included.
