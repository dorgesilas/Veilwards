# Veilwards · P-VIS-03-P02-C04 · Fluid formation B

**Stage 2 ready for owner review.** [Download the standalone Solo](https://raw.githubusercontent.com/dorgesilas/Veilwards/ac84b696f474fecd2f8d737761a449d8abc4fea0/artifacts/P-VIS-03-P02-C04/Veilwards_P-VIS-03-P02-C04_Fluid_Formation_Solo.html) and save it as HTML. [Verification files](https://github.com/dorgesilas/Veilwards/tree/942faa4c47180b1dd661780bbc3ab0b4226124da/evidence/P-VIS-03-P02-C04) · [How to replay](../../tests/miniature/fluid/README.md) · [Checksums](SHA256SUMS)

**Try this first.** Select Vanguard, choose Targets and tap the ground just short of the near dummy. Alternate taps to its left and right before the soldiers finish moving. The two closest fighters should keep their ground through short pauses. On a fresh March, press Reverse before arrival. Watch the corners of the group, then the direction each weapon faces. Repeat with Spearman. The center still pauses during a hard turn. This is the original simulator rule. The visual change lets each soldier turn from the position already occupied.

## What changed on screen

![Depth, diagonal travel and signed facing changes by soldier](motion.png)

The plots use stable Vanguard IDs. Overlapping curves share the same measured value. The reversal plot unwraps angles, so +180° and −180° end facing the same way.

| Matched observation at 40 ms | C03, Vanguard / Lancer | C04, Vanguard / Lancer |
|---|---:|---:|
| Repeated probes, ID 1 depth travel in tiles, ticks 65–133 | 1.897 / 1.516 | .009 / .009 |
| Substantial reversals for ID 1, ticks 51–134 | 5 / 5 | 0 / 0 |
| Rest diagonal, RMS displacement about center before translation, 0–9 | .302 / .304 | 0 / 0 |
| March diagonal, same measure, 28–37 | .302 / .295 | .020 / .032 |
| March diagonal, best shared rotation of the offsets | +36.9° / +35.7° | +.76° / +.67° |
| Reverse, ticks when all five turn the same way | 4 / 4 | 0 / 0 |
| Combat pivot, RMS displacement about center, 74–86 | .385 / .253 | 0 / .034 |

**Probing.** From 2.60 to 5.32 seconds the center moved .02496 tile sideways and zero in depth. The three free soldiers stopped shuttling to the enemy and back. All three recorded zero substantial depth reversals in the wider window. The calculation removes root motion and weapon reach, ignores steps under .004 tile, groups consecutive same-sign steps and counts opposite legs of at least .10 tile separated by at most 12 ticks. The pocket test kept IDs 3 and 4 through all 298 samples per class. The edge test released on actual exits, three times for Vanguard and once for the longer-ranged Lancer in ticks 69–324. Neither switched to five contact positions on a short stop.

**Turns.** At tick 37 a common rotation explains 12.2% and 3.6% of the small remaining movement, down from 94.4% and 93.0%. The rest diagonal has no measurable positional sweep. In the reversal, the first visible yaw changes occur on ticks 51, 45, 47, 55 and 56 in ID order. The center first steps on 56. Some soldiers finish facing after movement resumes. In close views the weapons turn on different arcs while the feet stay near their previous positions. At normal zoom the still center and flag can still make the pause conspicuous. This is the main feel question for review.

**Retreat.** At the late hit plus eight ticks, IDs 3 and 4 were planted and finishing, while 0–2 were already moving away. The two previously missed last-in-range actions now start on Vanguard inside 418 and Lancer feint 228. Both lose eligibility one step later. The already started stroke peaks at 423–424 and 233–234 respectively. The second queued stroke cannot start outside range.

[Motion checks and peak ticks](motion.log) · [Per-tick fitted angles and submitted yaw](turns.csv) · [C03 audit](../P-VIS-03-P02-C04-I01/REPORT.md)

## Matched gameplay frames

Open [REVIEW.html](REVIEW.html) beside the JPEG files after extracting the evidence, or use the portable comparison supplied separately. [Viewer preview](comparison.png) · [Viewer checks](gallery.log)

The following sheets have corresponding times and camera settings. Each capture replays all preceding commands. Read left to right, then down. Labels show tick, simulation seconds and the most recent command tick and destination. The camera follows the center. There are 544 frames per version at 40 ms and 96 additional C04 frames at the other intervals. These are sampled sequences with larger time gaps during long returns.

| Scenario | C03 normal / close | C04 normal / close |
|---|---|---|
| Probing · vanguard | [RTS](C03-vanguard-jog-RTS.jpg) / [detail](C03-vanguard-jog-detail.jpg) | [RTS](C04-vanguard-jog-RTS.jpg) / [detail](C04-vanguard-jog-detail.jpg) |
| Probing · lancer | [RTS](C03-lancer-jog-RTS.jpg) / [detail](C03-lancer-jog-detail.jpg) | [RTS](C04-lancer-jog-RTS.jpg) / [detail](C04-lancer-jog-detail.jpg) |
| Diagonal · vanguard | [RTS](C03-vanguard-march45-RTS.jpg) / [detail](C03-vanguard-march45-detail.jpg) | [RTS](C04-vanguard-march45-RTS.jpg) / [detail](C04-vanguard-march45-detail.jpg) |
| Diagonal · lancer | [RTS](C03-lancer-march45-RTS.jpg) / [detail](C03-lancer-march45-detail.jpg) | [RTS](C04-lancer-march45-RTS.jpg) / [detail](C04-lancer-march45-detail.jpg) |
| Reversal · vanguard | [RTS](C03-vanguard-reverse-RTS.jpg) / [detail](C03-vanguard-reverse-detail.jpg) | [RTS](C04-vanguard-reverse-RTS.jpg) / [detail](C04-vanguard-reverse-detail.jpg) |
| Reversal · lancer | [RTS](C03-lancer-reverse-RTS.jpg) / [detail](C03-lancer-reverse-detail.jpg) | [RTS](C04-lancer-reverse-RTS.jpg) / [detail](C04-lancer-reverse-detail.jpg) |
| Sustained contact · vanguard | [RTS](C03-vanguard-pocket-RTS.jpg) / [detail](C03-vanguard-pocket-detail.jpg) | [RTS](C04-vanguard-pocket-RTS.jpg) / [detail](C04-vanguard-pocket-detail.jpg) |
| Sustained contact · lancer | [RTS](C03-lancer-pocket-RTS.jpg) / [detail](C03-lancer-pocket-detail.jpg) | [RTS](C04-lancer-pocket-RTS.jpg) / [detail](C04-lancer-pocket-detail.jpg) |
| Retreat · vanguard | [RTS](C03-vanguard-late-RTS.jpg) / [detail](C03-vanguard-late-detail.jpg) | [RTS](C04-vanguard-late-RTS.jpg) / [detail](C04-vanguard-late-detail.jpg) |
| Retreat · lancer | [RTS](C03-lancer-late-RTS.jpg) / [detail](C03-lancer-late-detail.jpg) | [RTS](C04-lancer-late-RTS.jpg) / [detail](C04-lancer-late-detail.jpg) |
| Last hit · vanguard | [RTS](C03-vanguard-inside-RTS.jpg) / [detail](C03-vanguard-inside-detail.jpg) | [RTS](C04-vanguard-inside-RTS.jpg) / [detail](C04-vanguard-inside-detail.jpg) |
| Last hit · lancer | [RTS](C03-lancer-feint-RTS.jpg) / [detail](C03-lancer-feint-detail.jpg) | [RTS](C04-lancer-feint-RTS.jpg) / [detail](C04-lancer-feint-detail.jpg) |

[40 ms capture log](frames.log) · [20 ms and alternating-clock checks](rates.log) · [20 ms Vanguard probe](C04-20-vanguard-jog-detail.jpg) · [Alternating Lancer diagonal](C04-variable-lancer-march45-detail.jpg) · [Portrait controls](portrait.png) · [Real-time attack](live3.png)

## Implementation and boundaries

The [isolated builder](../../tools/build_miniature_fluid.py) replaces C03 viewer code in memory. The new [fluidPlan](../../src/experiments/miniature/fluid/formation.part#L4) and [fluidStep](../../src/experiments/miniature/fluid/formation.part#L53) run under the existing Training melee guard for Vanguard and Lancer. The same scene has one Alpha of each class, five members each initially, two independent banners and no Bravo. The original model, weapon rigs, leg motion, selection, camera, health bars, colors, toggles and batching code remain in place.

- The last resting layout stays in world orientation during travel. Members carry the actual root step once. Signed local velocity changes under a bounded acceleration. The loose band is .10 tile. Optional correction begins at up to .22 tile/s and speeds up beyond .38 tile of error. A small front-to-back lag lets trailing members respond to a change of pace without forcing the whole layout to pivot. Facing uses individual travel, projected position and remaining turn time.
- First placement, roster or formation changes and a quiet arrival can elect nearest compatible homes. After .48 simulation seconds quiet outside combat, the viewer matches once and eases the remaining distance. B supersedes the visual turn-time rematch in AN-R09. A new command takes effect immediately. Attack reach remains separate from the base step.
- The two nearest candidates receive .20 tile preference for retaining contact. Contact refresh uses target identity or more than .34 tile of relative change after .32 seconds. A real hit can select representatives immediately. Holds require a valid started action, open ground and less than 1.29 tiles from the center. The ordinary correction bound is 1.35 tiles. The existing stroke sequencer, range check, ground, separation and shaft checks remain. Near the moving range boundary the lead can begin windup on the real cue sample if facing permits. A visual finish never grants another action.
- No new actors, path requests, authority, protocol, damage, range, speed or timing rules. No mounted, captain, class art, production, shared runtime or historical fixture edits. No integration or release.

## Verification

| Interval | Paired samples | Hits represented / surviving | With actual movement | Plans / assignments | Minimum own / peer gap | Maximum leash |
|---|---:|---:|---:|---:|---:|---:|
| [40 ms](40.log) | 16,237 | 95 / 95 | 62 | 245 / 119 | .258 / .241 | 1.199 |
| [20 ms](20.log) | 32,420 | 95 / 95 | 62 | 244 / 119 | .264 / .241 | 1.274 |
| [12 then 28 ms](variable.log) | 32,420 | 95 / 95 | 60 | 247 / 119 | .273 / .241 | 1.250 |

All 54 cases ran at each interval. Every paired sample matched C03 at the same clock on commands, root, recorded simulator fields including routes, orders, turns, HP and counts, hits, observed action, eligibility, target and flag. The 40 ms comparator used Stage 1 records. The other clocks reran the published C03. Different clocks can change whether an action lands on a translation tick. There were no blocked displayed centers and all final local offsets returned home. At 40 ms the prior closest allied pass, Lancer right, improved from .14097 to .24174 tile. The new minimum across cases was .24080 on Lancer march90.

- **Combat and pose at 40 ms.** 97 hits, 95 surviving and two lethal. C03 represented 93 of 95. C04 represented all 95, including all 62 with translation. The verifier checks action time and target, swing above .8 and spear readiness above .95. All 187 individual starts were unique per member and hit, with present eligibility. No invented or repeated starts or strong killing-blow replay. Closest sword / spear / fully lowered shaft clearances were .0828 / .1607 / .1607 tile by the inherited proxy. Grip-relative edge alignment exceeded .99 across ticks 94–96.
- **Continuity.** 80,775 gait transitions checked. Peak base step .09995, displayed step including reach .13822 or less. Maximum banner step .05104 horizontal and .08 vertical. Every observed assignment was minimum cost among compatible permutations. Repeated same-time renders checked phase and flag. [Interrupted reformation](interrupt.log) issued new commands three ticks after matching, then removed two members during movement. Both squads preserved all three survivor objects and reformed, with matching C03 gameplay.
- **Browser and regression.** [Pointer](manual.log) inputs matched the six opening probe commands for both roles with mouse and emulated touch. [40 historical checkpoints, controls and realtime checks](review.log) used the frozen infantry comparator with the existing fixture. [Pose record](after/trace.json) covers 13,360 samples with peak grip error below .000001. [28 targeted gameplay tests](targeted.log), [147 animation checks](animation.log) and [7 damage-containment browser tests](containment.log) passed.

## Cost and scope of measurement

C03 recorded 607 plans and 366 assignments across the same 40 ms schedules. The new counts of 245 and 119 include initial placement for the commanded squad. That is 60% fewer plans and 67% fewer assignments. This measures the frequency of work. Timing was measured separately.

The synthetic 40-group, 200-station preparation average was .181 ms/frame on C03 and .146 on C04 in three 600-frame rounds. Round totals varied from 87–136 ms on C03 and 56–143 ms on C04. This workload changes headings and routes without simulating a full battle.

Draw calls and triangles matched at every paired sample in five scenes each at five and ten figures, 12 samples per scene. SwiftShader timings were mixed. Median submission for five fighters rose from 5.15 to 5.65 ms and for ten fell from 4.4 to 3.8 ms. The ten-figure pivot rose from 2.15 to 2.40 ms submission and from 56 to 121 ms including synchronized readback. Five-figure idle readback went the other way, 263 to 59 ms. The short windows, workload order and software renderer limit these comparisons. Hardware performance remains open.

[Controller](controller.log) · [Five and ten soldiers](costs.log) · [Grid, plan and assignment counts](performance.log) · [Raw timing and draw samples](performance.json)

## Delivery record

| Item | Identity |
|---|---|
| Accepted investigation | [4ea2bca3ffb0e0ebd7f404a2dadba7d3a309d7ae](https://github.com/dorgesilas/Veilwards/commit/4ea2bca3ffb0e0ebd7f404a2dadba7d3a309d7ae) |
| C03 source tree at branch point | `92c9d78b777f73eb5e015424331eaf528b52601f` |
| Clean C04 source | [929fd25099f345e95c876b9600ace9f7073390e3](https://github.com/dorgesilas/Veilwards/commit/929fd25099f345e95c876b9600ace9f7073390e3) |
| C04 source tree | `50cd75e4636a33f0260a3cc9613a41e2c4af79ab` |
| Artifact only | [ac84b696f474fecd2f8d737761a449d8abc4fea0](https://github.com/dorgesilas/Veilwards/commit/ac84b696f474fecd2f8d737761a449d8abc4fea0) |
| Standalone size | 2,597,347 bytes |
| SHA-256 | `b601a5b58c3cea42695503dc59123a0358901aac5bd3e03c3a7eac893083cc0b` |
| Protected engine / infantry | `637ba67b4e661681a80891a4956c9a92c4e7f53a` / `4c5b19ca58414ba68aa473d036081b85669ccad7` |

[Identity checks](identity.log) match the protected trees at 599dfb95df4176e5a1529eaa05e3831b18d1af09. Protocol 438 and Wire v10 remain unchanged. The isolated branch is `experiment/p-vis-03-p02-c04-fluid-formation`. In the delivered HTML, fluid planning starts at 10136, stepping at 10185, the preserved stroke sequencer at 10257, occupation dispatch at 10293 and matching at 10565.

[Build comparison](build.log) used Three.js 0.180.0. Both clean outputs, the tracked Solo and the [freshly downloaded artifact](smoke.log) matched byte for byte. All seven ordinary products matched the baseline after excluding BENCHMARK_BUILD metadata and comparing ZIP contents by member.

**Verification limits.** Chromium 156 with Playwright and software WebGL. Browser policy blocked direct file navigation with ERR_BLOCKED_BY_ADMINISTRATOR. The [offline test](file.log) loaded the exact download through set_content and exercised both classes without HTTP requests or browser errors. Direct file launching remains unverified. No physical phone, hardware FPS, guest/network session or full production suite. The first interruption probe timed out because its helper name collided with the existing observer. Renaming that test helper fixed the run. A preliminary summary ran before the slower clock logs were complete and was rerun with all samples. Final reported checks exited 0 with the file-navigation limitation above.

**Owner review pending.** The authoritative turn pause, the time that trailing members take to face the new march direction and the return to regular spacing after contact remain visual judgment calls. No further stage or integration has started.
