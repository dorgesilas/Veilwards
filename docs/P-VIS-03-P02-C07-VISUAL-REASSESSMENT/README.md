# Veilwards · P-VIS-03-P02-C07 visual reassessment

**Keep C06 for visual comparison and C05 as the technical checkpoint. C07 failed owner acceptance.** Retain it for diagnosis. The best next question is whether a safe, already contained group needs to change its resting orientation at all. Test that question on C06 before doing more work on easing.

The strongest reproduction is the spear withdrawal. The flag arrives, the group pauses on its left, then all five move again. One travels another **0.61 tile**. Both builds show it. C07 also introduces a different fault. When an idle group receives another order straight ahead, removing the old display offset can send the bodies backwards while the flag moves forward. This is small at play scale. I cannot attribute the owner's entire responsiveness judgment to it.

[Research mandate](https://github.com/dorgesilas/Veilwards/blob/ef6929324456c377b87b3452a7581a62d2328f9c/scrolls/P-VIS-03/P02-C07-VISUAL-REASSESSMENT/README.md) · [Earlier implementation brief](https://github.com/dorgesilas/Veilwards/blob/e62c7af5969de717a6fb2f838c82de2ccb92fbe7/scrolls/P-VIS-03/P02-C07/README.md) · Research only. No candidate, source, builder, tests, tracker, release or policy changes.

## Watch first

A is returned C06 on the left, B is delivered C07 on the right. Spearman is called Lancer in the traces. These silent recordings contain only Veilwards Training Solo. Download the MP4s if the repository viewer shows a file page.

| Evidence | What to watch at 1× |
|---|---|
| [Spear withdrawal, 6.20 s](withdrawal.mp4) | Follow the flag past the dummy. It stops at 2.48 s. Look at the empty space on the right until 3.12 s, then the two long outward journeys. Same result on both sides. |
| [Vanguard, 11.28 s](matched.mp4) | Diagonal arrival at 1.04 s, second start at 1.64 s. Forward reissue at 4.56 s, open reversal at 6.48 s, target lane change at 9.40 s. At this scale I would pick the second start over the last fraction of a step as the conspicuous event. The forward recoil is hard to call by eye. |
| [Separate browser play, 13.47 s](browser.mp4) | Real mouse, speed 1, ordinary animation callbacks. Compare movement within each pane. The runs have different frame gaps, finish at different times and are aligned only at the first input. |
| [Enlarged comparison](detail.png) · [plots](motion.png) · [tick data](samples.csv.gz) · [response times](onset.csv) · [mouse](mouse.csv) · [pacing](pacing.csv) | Inspect why the same flags and turn timings can coexist with visibly different foot motion. |

The first two films use 25 rendered frames per simulation second, one per 40 ms update, without interpolation. They isolate the animation. The browser pass preserves wall time and includes capture cost. I reviewed time-ordered imagery and measurements. The available video interface exposes timestamped frames, including consecutive frames at the native rate, without continuous human playback. The owner's normal-speed judgment remains decisive. No blind owner retest has taken place.

## What the supplied recordings actually show

Both requested MP4s were accessible. I used the supplied media at its recorded 1× time base. The earlier repeated reference upload added no second viewpoint. The owner confirmed **build and settings unknown**. The crop does not establish zoom, device, game speed, exact tile coordinates or which build. Cursor travel, banner movement and selection color are visible at times. Neither clip provides reliable timestamps for accepted inputs. Times below are approximate video seconds. A stationary flag means stationary relative to nearby ground. Still bases can coexist with moving weapons or cloth.

**Reference** · `vidssave.com Bad North is the best mobile strategy game 720P.mp4` · 49.233 s, 720 × 1280, 30 fps. Edited portrait footage. An on-screen ×1 appears in parts. Selection, cuts, camera movement and overlap limit comparisons. I used movement principles only.

| Seconds | Visible sequence | Limit on interpretation |
|---|---|---|
| 0–9.5 | Several groups around buildings. By 5 the spear line at the shoreline points toward approaching boats. At 9.5 the highlighted group is still compact beside the landing. | Separate shots. No trustworthy uninterrupted hold duration across them. |
| 9.5–13.17 | Pink selection and ground highlights persist through about 10.5. By 10.83 the tint clears. Spears extend toward the landing, bodies advance left relative to the house and boat, then bunch near other flags by 12.2. Little group travel through 13.17 despite local weapon changes. | Selection gives no exact order time. Individual feet are obscured. |
| 15–20 | Incoming-wave view, different groups covering separate approaches, then highlighted ground beside another landing. | Sparse samples. Cannot track one soldier continuously. |
| 24.6–28.1 | Yellow-banner shields wait in a tight group for roughly 1.5 s as a boat closes. Tint at 26.6. Leading shields close down-left at 27.1–27.43, red contact feedback by 27.47. Rear bodies are still offset around the boat. | A readable transition from waiting to engagement. No basis for a fixed delay per soldier. |
| 28.6–34 | Changed view. Bodies move around the foot of the cliff, fan across the grass, then compress. Most translation is over by about 29.35. Through 29.98 the flag continues to change shape over nearly stationary shields. Still grouped at 30.1 and when boats reach them at 34. | No large second move in the closely sampled stop. Sparse middle interval cannot exclude corrections. |
| 34–40 | Selection returns at 34.5–35. At 35.30–35.67 one part remains near the boats as others turn along the bank. By 36.5–38 leaders are several body widths ahead. At 39–39.5 one is high on the bend while others remain near the banner. | Camera pans. Local separations and impact cues survive the pan. No claim about pathfinding or reservations. |
| 44.2–49.23 | Selected cluster on a ledge above another landing. Blur by 44.87 and end card. | No usable completion of that order. |

**Owner** · `20261227-0855-42.4035943.mp4` · 37.333 s, 994 × 754, 30 fps. Two small groups and two red targets. I used the targets and floor as camera references.

| Seconds | Visible sequence | Interpretation boundary |
|---|---|---|
| 0–2.67 | Red holds above. Teal holds below for about a second, begins to change facing and travels up-right by 1.33–1.5. The front closes on the right target and the rest compress behind it. | Start visible. No button-down marker or certain initial station. |
| 2.67–5.67 | Pan, then close overlap at the target. Little net movement for at least 4–5.67. | Crowding obscures foot plants and who is attacking. |
| 5.67–9.33 | Flag and rightmost figure separate to the right by about 6.0. Others trail. The flag slows near 7.1. A spear extends back to the left by 7.32. The group holds near the target through 9.33. | Weapon direction and translation diverge. A held combat pose is plausible. |
| 9.5–13.79 | Flag advances up-right while some shafts still point back at 10.0. Spears rise at different times around 10.34–11.03. Flag stops near 11.1. Bodies bunch to its left and barely translate through about 11.7. Through 12.1–13.45 the formation opens toward the right under the same flag. Pan by 13.79. | Strongest stop–wait–regroup example. Looks like several small steps or glides. No single large teleport resolved. |
| 14.5–21.5 | Red moves down and then left. At 16.07–16.88 the spacing is wide. Sword angles change around 17.05, the left figure moves inward and the center crowds by 17.72. Relatively still bases for roughly three seconds with a weapon movement around 19 and a pan around 20–21. | The adjustment coincides with facing a target. It may be engagement rather than empty-ground rest. |
| 21.5–25.67 | Red moves up-left, passes around the left target and collects beside it by 23.5–24. Little translation until 25.67, with independent sword motion. | Contact and local movement overlap. No verified attack or damage time. |
| 25.67–30.19 | Bodies begin separating below the target around 25.8–26.0. Flag bends down-left while a rear weapon remains near the target at 26.5–27. Broad spacing returns near 28. Small adjustments during the pause. Facing changes again near 29.9–30.1. | A clear withdrawal and restart. Residual motion smaller than a body width is hard to assign to a specific cause. |
| 30.19–37.33 | Up-right past the target, clustered near it by 31.33, little translation around 32.17–33.83. Down-left again by 34.67, spaced below by 35.5, minor settling through 37.17. | Cannot distinguish a new command from rule-driven retargeting at every bend. |

Coverage combined timeline samples with closer runs, including 9.5–13.45, 24.6–30.5, 34–40 and 44.2–48.15 in the reference and roughly half-second sampling through 28 in the owner clip. Additional runs used 3–8 samples/s around bends and stops and consecutive 30 fps windows around 27.1 and 35.3 in the reference and 11.1, 12.03–12.8, 25.67 and 29.8 in the owner clip. This is sampled motion analysis. Neither recording is republished.

**Priorities from the pictures.** First, free bodies should register the new bearing while weight and committed actions remain credible. Second, let a safe group come to rest once, even if uneven. Third, retain local differences in departure, catching up and fighting without exchanging places for decoration. Match the visible size of a step to the distance actually traveled. The reference supplies no timing constants for Veilwards.

## Findings and confidence

![Measured displacement, lift, reissue, local paths and facing](motion.png)

### 1 · High confidence across both builds — the wait and second start dominate distance

**Closest match to the owner clip.** In `lancer-peel` at 40 ms, the last move is issued at 17.24 s from (11,8) to (12,7). At +80 ms the flag's root and all five submitted bases have displaced over .01 tile. Facing changes by over .01 rad at +80–160 ms. Target 2 remains until the sample at 18.32 s. At tick 472 (18.88 s), the flag stops. Group arrival is latched in B but all five offsets are .235–.426 from their previous homes, outside the .10 admission test. **Zero members settle through C07.**

At tick 488 (19.52 s) the quiet edge rotates the basis and maps IDs 0–4 to stations 0, 2, 4, 1, 3. All restart on that sample. Their measured paths are .252, .075, .338, .609 and .578 tile. Last displacements occur +1.76, +.96, +2.04, +3.04 and +2.84 s after arrival. B's last body/boot difference in the whole drill was back at tick 232, before closing with the target. The ending is identical. The owner sequence at 11–13.45 s is consistent with this mechanism. The video cannot identify the actual route or prove the match.

The Vanguard analogue has mixed coverage. On arrival at (7,10), tick 348, none qualify. At tick 364 the second start occurs and the move at tick 385 interrupts it. On the later short exit to (8,10), tick 533, only IDs 1 and 4 enter B's settle. At 549 all five adjust, including two with about .28 and .31 tile to go. A single group latch therefore tells little about what an individual shows.

| Drill | Clock (ms) | Delay to reassignment (s) | Largest new distance to home before first step (tile) | Last moving base after arrival (s) |
|---|---|---:|---:|---:|
| Vanguard diagonal | 40 / 20 / irregular | .60 / .64 / .64 | .408 throughout | 2.36 / 2.40 / 2.40 |
| Spearman diagonal | 40 / 20 / irregular | .64 / .66 / .631 | .408 throughout | 2.40 / 2.42 / 2.431 |
| Spearman withdrawal | 40 / 20 / irregular | .64 / .64 / .64 | .609 / .625 / .625 | 3.04 / 3.08 / 3.04 |

Times are measured from route exhaustion. New-home distances use the preceding offset against the new home. Final movement uses consecutive submitted positions over .000001 tile. An animation can outlast a base stop. On the clean diagonal the formation is already contained at arrival, within about .533 tile of its root. It does not need 2.4 seconds to become safe. Even the displaced withdrawal group is inside the 1.35 leash at arrival. That alone does not certify lanes, pair clearance or comfortable spacing.

**Two separate stops.** [Training C06](../../artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html) lines 3516 and 10528, the [fluid builder](../../tools/build_miniature_fluid.py) and [motion fragment](../../src/experiments/miniature/fluid/motion.part) explain the sequence.

1. The route consumes a final waypoint within .025 tile. In Vanguard `rest45` the last flag/root step is .01810 at tick 104 (4.16 s). Heading is −π/4, turn complete, legs 1 → 0, scalar velocity .288 → .088 → 0 over ticks 104–106 with no more root travel. Spearman ends at tick 97 (3.88 s), last step .02042. All five A bases stop together. B starts its extra displacement only after this boundary. Neither changes the flag stop.
2. During travel the resting basis stays fixed. Movement, contact or a nonzero root delta renews `quietAt = t + .60`. Residual speed and sampling can extend the wait. On the first quiet edge, `fluidRest` requests a single reassignment at the new heading. Even an unchanged index can now refer to a different point. In the Vanguard diagonal, ID 1 goes from home (−.410, −.340) to (−.0495, −.5303). The offset takes a bounded first step. It does not teleport to that home.
3. `fluidStep` changes allowable travel error from .10 to zero at rest. Four corners restart together at tick 119 in both builds. At .22 + .01 × slot tiles/s, their last moving ticks are 163, 161, 159 and 158. The center has no geometric work. The synchronized restart, near-constant drift and closely grouped endings survive. The .14 local movement threshold allows a gait cycle during that slow correction. Free travel can correct old home error after release, but cannot anticipate a basis assigned only after stopping.

### 2 · High confidence in the motion, moderate confidence in its perceptual cost — C07 adds two conflicts

[Recovery source](../../src/experiments/miniature/recovery/settle.part) · [hook locations](../../tools/build_miniature_recovery.py) · [C07 measurements](../../evidence/P-VIS-03-P02-C07/REPORT.md)

**The gait says less than the path.** The carry lasts .12–.26 s by formula, up to .28 s sampled at 40 ms. Eligible figures move .0156–.0338 forward as gait fades, leaving roughly .32 s of still bases before the Vanguard diagonal restarts. A waits the entire .60 s. During the shuffle B removes the carry and eases the last two radii, leaving a static .028–.056 error for full-length outer corrections. It scales stride, lift and bounce by at most .36 during those corrections. At tick 128 ID 1 has gait near 1 and lift .00336 versus about .00933 in A. The underlying beat and facing agree. Ground travel with a much smaller foot cue can read as sliding. This is a plausible visual explanation, without proof of a specific foot slipping on the owner's device.

**Which step improved?** The largest terminal corner step falls from .00766 to .000262 Vanguard and .000524 Spearman on the diagonal. The largest *post-arrival* step rises from .01040 to .01159 and .01170 respectively. In Vanguard `rest90` it rises to .01801 despite only .099 new error. On an empty straight A has zero later travel, B adds up to .0096 in a tick. The long idle control holds an offset without continuous creeping. A smaller final increment leaves the second start, the first hard stop and nearly the entire correction intact.

**The next order can initially read backwards.** Both roles march one tile to z=6, arrive at 1.32 s, then receive z=10 at 4.40 s. A new route clears the group latch immediately. A free figure still consumes its residual at .36 tile/s. For Vanguard ID 3 the residual goes .0338 → .0194 → .005 → inactive. First root travel is +.00416, so the displayed change is **−.01024**. By 80 ms the root has advanced .01248 while this body is .01632 behind its own starting point. The flag, acceleration and stride response match A. An unsigned displacement test would call B *faster*.

| First forward displacement over .01 tile, both roles | A, all members | B, range | Worst backward change from idle in B |
|---|---:|---:|---:|
| 40 ms | 80 ms | 160–200 ms | −.01632 |
| 20 ms | 80 ms | 140–180 ms | −.01840 |
| Irregular | 80 ms | 147–176 ms | −.01908 |

**Reissues and handoff, Vanguard at 40 ms.** In `carryOrder` the .00960 difference vanishes in one tick. In `during` the center loses .0144 while the root remains planted, with agreement again by 80 ms. In `after` a .056 difference takes 160 ms to clear. All five move over .01 in 40 ms, while A first does so at 400 ms. That early movement is repayment of the previous correction. Facing onset still matches, and the subsequent moving reversal still prepares normally. Hold also consumes residuals. In `fightTail` the protected pose is restored immediately. Peak member step on the transition is .02288 → .02821 for Vanguard and .01775 → .02226 for Spearman. Exact handoff matrices can coexist with a larger incoming step. Cached shift values when settling is false have no effect.

### 3 · Strong counterevidence to a general command or turn regression

The matched mouse dispatches all reached the specified move through `miniatureOrder` and `applyAction` at the same simulation time. These hooks cannot measure operating-system input lag. On the deterministic runs the accepted routes, physical steps, flag and authoritative movement agree. Normal travel before arrival shows no new general drag. [Onset table](onset.csv) reports changes relative to the pre-order sample. They do not measure turn completion. Moving units can cross a threshold by continuing existing motion.

| Moving order at 40 ms | Root displacement >.01 | First body yaw changes >.01 rad across the five, A and B |
|---|---:|---|
| 45° / 90° | 40 ms | All at 40 ms in these schedules |
| 135° | 160 ms | Vanguard 200–280 ms, Spearman 240–320 ms |
| Reversal at 1.52 and again at 3.76 s | 440 ms | Vanguard 80, 160, 120, 160, 120 ms. Spearman 120, 160, 120, 80, 160 ms. Same on both orders. |
| Mixed withdrawal | Vanguard 240 ms, Spearman 440 ms | Vanguard 40–360 ms, Spearman 40–480 ms. Some are already tracking a target. |

First nonzero root travel on the open reversal is earlier than crossing .01, at 280/320 ms respectively. C05 first changes individual yaw at 440–520 ms. C06 and C07 first change at 80/80/73 ms on 40/20/irregular clocks, with the stagger preserved on repetition. At 40 ms the first .01 body displacements span 160–240 ms. The opening step is distinct from gait phase still decaying after prior travel.

[Preparation](../../src/experiments/miniature/preparation/pivot.part) requires a real plant, recent travel, advancing turn toward a clear leg, ≥.83π reversal, room and cooldown. Free members start on a .052 + .021 × order schedule. Standing orders, many bends and immediate reissues have no such promise. In `rapid`, the 1.40 s reversal is interrupted at 1.76 before the root crosses .01. In `rounded`, the replacement at 1.68 cancels travel, with return toward the underlying pose. Neither warrants playing another anticipatory step. In Spearman `mixed` at tick 46, 0–2 have pivot records and 3–4 retain ready, facing and rank. At tick 82 in `edge` only 4 is committed but both 3 and 4 retain facing. A commitment-only check would free a reserved spear. Target guards preserve that distinction.

**Unresolved.** I cannot reproduce universally slower acceptance, lost C06 preparation, or identify the owner's build from the picture. The large delayed regroup is inherited. Reduced gait, occasional backward motion and discontinuities are additional B-specific risks. The footage cannot apportion perceived lag among those risks, normal heading cost, combat, browser pacing and expectations.

## Decision for owner review

| Option | Visible benefit | Risk / effort | Call |
|---|---|---|---|
| C06 with a narrow test at quiet reassignment | Direct test of the largest unnecessary motion. Keeps C06 departure. | Low effort to diagnose, material handoff risk for a playable. | **First.** Drop B's carry and curve from this comparison. |
| Keep B's terminal ease only | Smaller geometric last step. | Medium. Requires removing carry, matching foot travel and proving residual release. Misses the large withdrawal entirely. | Defer unless a terminal hitch remains after fixing the second start. |
| Broader viewer separation of displayed formation and scoring | Could let safely uneven groups stay put and recover displaced fighters selectively. | High. A hidden station and visible fighter can diverge. More room, weapon, identity and CPU checks. | Consider only if the narrow trial demonstrates a clear visual win and cannot pass handoff tests. |

**Smallest proposed experiment, subject to approval.** Start from returned C06. At the existing `fluidRest` edge compare the current picture against retaining the last comfortable local placement for a safe, empty, unreserved group. First use a diagnostic replay with the C06 logical stream frozen as the reference. Keep heading, stance, gait decay and the flag live. Test whether suppressing only the quiet basis change and zero-error chase removes the visible second start. Include straight and 90° negative controls, the .408 diagonal and the spear exit. On an unsafe or crowded exit keep the existing recovery and record why it was necessary. No extra forward carry, new idle timer, per-click animation or perpetual correction. This test isolates the visual effect. Handoff safety remains unproven.

**Why begin with a replay.** [Contact selection](../../src/experiments/miniature/organic/occupation.part) ranks distance using `m.off`, with a .12 existing-contact preference. The top two receive fresh cues at .04/.20 and a third can support. A simple deletion of rematching changes future scoring inputs. Leaving logical completion exact and independently freezing the picture can instead accumulate .408–.625 tile of disagreement. Immediate exact protection could then produce a much worse jump. A visible experiment must compare against the unchanged scoring stream and log that disagreement every tick. Inject an order, target, Hold and loss at multiple offsets through the wait, recovery and long idle. **Reject** a branch that needs an invisible debt to be paid in a jump, changes who fights or delays a protected cue. Do not hide an unsafe result behind a longer blend.

Only if that trial is preferred and the conflict is demonstrated, test reuse of the existing bounded local step, ground tests, step phase and room checks for one viewer placement distinct from the unchanged C06 scoring coordinates. Limit corrections to necessary containment or compatible travel already underway. Prove a continuous return under surprise contact before any playable proposal. A strict guarantee of indefinite arbitrary divergence plus instantaneous identical C06 protected transforms is infeasible in general. If exact protection cannot coexist with the preferred picture, keep C06. A separate **Management decision** would be needed to reconsider station-dependent ranking or protected pose equivalence. Authoritative turn costs, waypoint consumption, movement, navigation, occupancy, leash, combat eligibility, multiplayer, integration and production are outside this approval.

### Selection criteria

1. **Owner first.** Compare counterbalanced, unlabeled runs live at normal RTS zoom and speed on the same device. Include the two-target route, ordinary march, quick redirections, forward restart and two reversals. Ask which responds sooner, whether anything starts moving again after an apparent stop, and whether the feet carry the weight. Prefer C06 on a tie or a perceived loss. A smaller final increment cannot override the verdict.
2. **Rest.** For comfortable empty cases aim for zero quiet-only group restarts and no sustained drift after the first natural gait fade. Inspect through at least the observed .60–.66 s gap and 2.36–3.08 s recovery window, then the existing long idle. Use A's zero extra straight travel and existing .10 travel tolerance as comparisons, not new gameplay limits. Measure number restarting per tick, path lengths, world boot motion, first/last travel and peak discontinuity. In crowded cases allow real corrections, require a demonstrated spacing, ground or combat reason, and avoid artificial synchronization or crossing.
3. **Response.** Match A's signed forward .01 crossing at 80 ms in these drills without initial recoil. Keep first open turn response at the measured 73–80 ms, its member spread, exact authoritative braking and cancellation. Test earlier and later inputs as well as irregular updates. These paired controls are specific to the drills.
4. **Safety and cost.** Require exact C05 authority and C06 route, flag, events, action, assignment, ranking, readiness, reservation, protected matrices and cue timing. Keep the 1.35 local leash, 1.29 finite holds, grounded boots, peer and weapon margins, swept checks and support stability. Reject new order or contact discontinuities against A, including after long idle. Preserve all previous harnesses, order probes, pause/reset, damage, obstruction and draw-frequency checks. Require matched busy and idle CPU, p95, allocation/GC, calls, triangles and device checks before adoption. No additional runtime work is authorized here.

**Priority after this decision.** The [C04 assessment](../../evidence/P-VIS-03-P02-C04/MOVEMENT-ASSESSMENT.md) and [C05 reassessment](../P-VIS-03-P02-C05-VISUAL-REASSESSMENT/README.md) still identify useful tests. Reversal preparation delivered a measured gain. Keep it. Rank quiet recovery first (high impact, narrow diagnosis), mixed withdrawal and necessary catch-up second (high impact, higher cue risk, depends on the first test), then foot planting on ordinary bends and rapid cancellations (moderate impact, measure before editing). Defer continuous lead/lag, new combat choreography and cosmetic jog fixes (uncertain benefit, competing space and cost). Performance is a gate across all of these. Shared-destination overlap and cliff-edge boots are inherited open issues.

## Verification and reproduction

### Chain of custody

Isolated research branch `research/p-vis-03-p02-c07-visual-reassessment` from [C07 delivery c385f979de547078fe2631c808744ab555fb3d85](https://github.com/dorgesilas/Veilwards/commit/c385f979de547078fe2631c808744ab555fb3d85). The [implementation](https://github.com/dorgesilas/Veilwards/commit/5bb8714f0961e9c9a2714e294af32cec565739de) has parent `5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a`. Diff limited to `src/experiments/miniature/recovery/settle.part` and `tools/build_miniature_recovery.py`. The [generated comparison](../../evidence/P-VIS-03-P02-C07/build.log) shows title, metadata, observation, fragment and post-pose call. C06 preparation and movement code remain intact.

I compared the files used by the harness byte for byte with the working artifacts and `git show` at [cd34d2055a17726497be3511726ba4e0cdf072a2](https://github.com/dorgesilas/Veilwards/tree/cd34d2055a17726497be3511726ba4e0cdf072a2/artifacts). Training Solo only.

| File | Source tree | Bytes | SHA-256 |
|---|---|---:|---|
| [C05](../../artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html) | `ea42c4dd1b33310e5a68d0218cfad1854fc10780` | 2,601,325 | `87ec610cbb97d57d34e0eb91690fba415df879e159581b18a7b1320ab26268ec` |
| [C06](../../artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html) | `32d0e48e3ee3af4aec69f187ac02b1f20beed071` | 2,606,065 | `40813cf2fa6d7e990a885e2f718ad6b2f6476d81f803de901fe9680a12eb9ba2` |
| [C07](../../artifacts/P-VIS-03-P02-C07/Veilwards_P-VIS-03-P02-C07_Soft_Formation_Recovery_Solo.html) | `54676416fababd51fbf85ceac1cfac87937633bf` | 2,609,500 | `9400a86c06c1fb5470c068b5d4a59f505d4321359ed67379e755b9e5c6f182fe` |

No original owner C06 HTML was supplied. Replacing the sole returned C06 stamp `5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a` with `b54575f6c6822c97be064a220763ccceb95a2bd0` reproduced the historical 2,606,065 bytes and SHA-256 `df3a6f556733305da66753efcba4780d098e82c65458752ba1aca644ac43ecef`. I ran that reconstruction alongside A. Full instrumented rows, including poses, and dispatch logs agreed throughout the fresh three-way schedules below. This gives no evidence of a transfer or room regression. It does not identify the executable in the owner's capture.

### Method and checks run

- Python 3, Playwright Chromium 156.0.8078.79, ANGLE SwiftShader offline, Pillow, Matplotlib, ffmpeg/ffprobe, gzip and zstd. Disposable in-memory observation at the Training boot seam. No playable saved. See [recovery guide](../../tests/miniature/recovery/README.md), [observer](../../tests/miniature/recovery/observe.py), [preparation inspector](../../tests/miniature/prep/record.js), [momentum trials](../../tests/miniature/momentum/trial.py) and [comparison](../../tests/miniature/recovery/compare.py). These historical tools use other letter conventions. Here A/B always mean returned C06/delivered C07.
- I verified 904 decompressed records against all six published C07 trace bundles and reran the comparator on those records. This was a fresh comparison of archived captures. 31,189 / 58,270 / 58,270 pairs at 40 / 20 / irregular ms passed, **147,729 total**. Body or boot submissions changed on 10,269 / 17,150 / 17,202 rows. Canonical state, movement history, collision, events, logical members and protected submissions passed the existing assertions. Sweeps ran on 4,972 / 9,745 / 9,805 intervals. Passing these checks cannot establish feel.
- Separately I captured **26,691 fresh three-way rows per build** (5,345 / 10,673 / 10,673). Both roles ran forward, targets, reverse, repeat180, mixed, rest45, rounded and peel, plus the alternate spear exit. Same seed 51, page history, two Alphas, five displayed soldiers each, matched target workload. The historical reconstruction and A were equal, A/B passed the same state and protected checks after excluding the extra diagnostic latch fields. These runs overlap some archived scenarios. A fresh C05/A authority control on rest45, repeat180, mixed, peel and forward at 40 ms passed 3,184 pairs. An initial cross-session comparison had different RNG state at reset. Equalizing page and scenario history restored exact agreement. Resetting the seed alone is insufficient for that comparison.
- For real dispatch, use a 640 × 480 page, span 16.6, yaw .48, camera x −.5, z −.6. Reset, place both targets, render and mouse-click the projected tile center at terrain +.025. Advance 115, 76, 108 and 116 ticks at 40 ms between renders for the four orders. [All 24 mouse results](mouse.csv) matched the scripted destinations and returned true. Scripted traces submit each update and repeat selected same-time draws. Camera fixed per comparison. Films use a central 320 × 240 crop without rescaling, yaw .15 for Vanguard and .48 for Spearman, span 16.6, with frame-by-frame submitted body checks against logs.
- To replay the schedules below use [runSteps](../../tests/miniature/parity/trace.js), [clock wrapper](../../tests/miniature/fluid/replay.py), [preparation cases](../../tests/miniature/prep/capture.py) and [interrupt cases](../../tests/miniature/recovery/more.py). Reset on row 0. Each count is a 40 ms interval. For 20 use two 20 ms steps. For irregular use successive pairs from 9,31,27,13,16,24,33,7 ms. Record each substep. Dispatch immediately before the first step of the next block. I chose these analogues from visible maneuvers. Actual owner inputs are unknown.

| Drill | Ordered destinations and interval counts |
|---|---|
| forward | Own lane x=7 or 10, z=6 ×110 then z=10 ×144 |
| targets | With Targets, Vanguard (7,7), (8,7), (8,10), (6,8). Spearman (10,9), (11,9), (11,7), (9,8). Counts as in mouse test. |
| lancer-peel | (9,10) ×205, place Targets ×25, (10,9) ×115, (11,8) ×86, (12,7) ×133. Alternate exit ends at (11,6). |
| vanguard-peel | With Targets, (8,7) ×170, (6,8) ×110, (7,10) ×104, (8,9) ×110, (8,10) ×112 |
| rest45 / repeat180 | Own lane x minus 3, z=8 ×173 / own lane z=11 ×38, z=2 ×56, z=11 ×230 |

[Tick extracts](samples.csv.gz) contain 10,260 member rows at 40 ms. Distances are tiles, angles radians, times seconds. `velocity` is the scalar marcher field, `vx/vz` are local, `speed` is submitted x/z displacement divided by dt. `face` is target reservation, `yaw` comes from the submitted matrix. A command on a row was applied just before that update. `quietAt` is a deadline. Read arrival time only with latch and shift/weight only with settling. Blank fields were unavailable or inactive. [Onsets](onset.csv) are ms from the order until the first absolute change over .010 tile or .010 rad, .005 for absolute change in signed stride, censored at the next command or end. Member lists follow trace order. Positive Z is a signed direction test for forward drills only. Blank or dash means no crossing. A stride change can be deceleration.

### Browser performance remains open

[Measured callback samples](pacing.csv), 640 × 480, span 16.6, yaw .15, Vanguard diagonal after 10 warm callbacks, ordinary requestAnimationFrame, speed 1. Wall is between callback starts. Update and render are CPU wrapper timings, excluding GPU completion. Scene coordinates in this file are renderer-relative. Nearest upper sample for p95. Separate 480 × 360 browser film uses mouse orders (4,8) then (7,5) after seven simulation seconds. Screen capture timestamps are preserved to 30 fps with held frames. It is excluded from this timing table.

| Pass | Samples | Wall median / p95 ms | Update median / p95 ms | Render median / p95 ms |
|---|---:|---:|---:|---:|
| A | 122 | 116.1 / 213.3 | .4 / 1.8 | 2.4 / 6.5 |
| B | 121 | 116.1 / 225.9 | .5 / 1.9 | 3.6 / 7.9 |
| B | 123 | 151.7 / 315.1 | .5 / 2.4 | 3.6 / 9.7 |
| A | 121 | 164.0 / 346.6 | .4 / 1.5 | 2.4 / 9.6 |

The shared software-rendered host was slow and load varied, especially during the later pair. Both builds frequently hit the 60 ms update cap. Normal wall-clock play can therefore stretch the pause. B's render wrapper median was higher here, while wall-time ordering varied. No reliable owner-device slowdown attribution follows.

[Existing cost study](../../evidence/P-VIS-03-P02-C07/PERFORMANCE.md) · [GC log](../../evidence/P-VIS-03-P02-C07/gc.log). C06 reversal preparation sampled about 491/468 kB. The old CPU-only median rise did not repeat. C07 arrival sampled 629/625 kB directly, with viewer CPU median .10 ms on both, p95 .305 → .620 then .500 → .400 ms. Full-render readback median .20 → .45 ms had only 16 samples. Arrival GC counts were 1/1/1 across C05/6/7. These are sampled allocations and workload observations. They cannot establish retention, a particular stall or a mobile result. I did not rerun heap profiling or optimize.

[Prior C06](../../evidence/P-VIS-03-P02-C06/REPORT.md) · [C05](../../evidence/P-VIS-03-P02-C05/REPORT.md). No access to historical lab files assumed. No production build, release suite, physical Android, live co-op or owner acceptance run. No change to either experimental reference. **Stop for owner review.**
