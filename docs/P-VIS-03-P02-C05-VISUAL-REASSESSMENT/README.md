# C05 Visual Reassessment and C06 Recommendation

**Keep C05 Mid-Weight Momentum as the preferred experimental checkpoint.** I recommend one isolated A/B test of a staggered turning step for free soldiers during sharp reversals. Preserve the full cost. The strongest opportunity is to show the player that the order has registered while the squad is still braking. Leave ordinary corners, combat choreography and formation recovery alone for this comparison.

[Research brief](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/0bbf4449c9e500a0d598f6de65f61b206a6e5d58/scrolls/P-VIS-03/P02-C05-VISUAL-REASSESSMENT/README.md) · [C05 playable](../../artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html) · [C05 verification and fixed-camera comparisons](../../evidence/P-VIS-03-P02-C05/REPORT.md) · [Earlier assessment](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/a35a1c098ba7396a2204485f17aa634bd1c2501d/evidence/P-VIS-03-P02-C04/MOVEMENT-ASSESSMENT.md)

## What reads at playing distance

I revisited sampled frames of the supplied 49.23 s Bad North MP4. The clearest principle is **overlap in time**. A few silhouettes change purpose while the rest still explain what the group was doing.

| Reference observation | Closest C05 comparison |
|---|---|
| 4.0–5.5 s, the right-hand pikes lower while the group stays compact. At 10.8–11.8 s the line closes quickly. | Spearman edge and attack-move below. Weapon direction carries more information than tiny steps. A held spear can already communicate readiness. |
| 35.3–37.0 s, front soldiers engage along the shore while others close. At 37.0–38.75 s stragglers and the flag remain behind the pursuit near the waterfall. | C05 staggers strikes and allows local separation on withdrawal. Open travel keeps a much more fixed footprint. The difference is clearest in pursuit. |
| 39.0–40.25 s, figures turn back toward the yellow flag successively. A compact shape emerges as the last figures arrive. | C05 diagonal stop and ridge loss. Survivors stay readable, but diagonal realignment can look like a second command after arrival. |

The return follows kills. It cannot establish player reversal timing, retreat under fire, exact foot contact or underlying steering, collision or soldier simulation. Cuts, camera motion and occlusion preclude matching speeds. These are functional comparisons.

![C05 normal-scale crops. Each row runs left to right. Labels give replay and sample number.](C05.jpg)

Fresh Chromium captures of the pinned C05 HTML at 640 × 480, span 16.6, yaw 0.15, cropped at native scale and recentered on the squad. Use the [fixed view](../../evidence/P-VIS-03-P02-C05/vanguard-reverse-RTS.jpg) for world motion. Columns sample unequal intervals. Seed 51, 40 ms per tick, [trial schedules](../../tests/miniature/momentum/trial.py). All 35 sampled root arrays from the seven stock rows matched the archived C05 traces. The extra attackMove row orders Vanguard from reset toward (7,11) with a vulnerable dummy at (7,8). [Samples](samples.json) contain tick, root array, member tuples (ID, facing target, active, committed) and tactical stage. Lancer is Spearman.

## Where the wait comes from

[Measured turns](turns.csv) use C05 rows from the [40 ms](../../evidence/P-VIS-03-P02-C05/40.jsonl.xz), [20 ms](../../evidence/P-VIS-03-P02-C05/20.jsonl.xz) and [irregular](../../evidence/P-VIS-03-P02-C05/mixed.jsonl.xz) packs. Time and straight-line displacement start at the last pre-order sample. Yaw is rendered member facing. Offset change is relative to the squad.

| Moving Vanguard reversal, 40 ms | Root travel in tiles | Squad heading | Five figures |
|---|---:|---:|---|
| 0.24 s | 0 | 62° | All still face forward |
| 0.28 s | 0.00058 | 72° | Unchanged |
| 0.40 s | 0.00924 | 103° | Unchanged |
| 0.44 s | 0.01574 | 113° | Two start turning in opposite directions |
| 0.80 s | 0.22427 | 180° | All reversed |

All five relative offsets stayed fixed through this interval. Across the three clocks and both roles, first reverse displacement was at 0.24–0.32 s, first changed member yaw at 0.42–0.44 s. From rest Vanguard moves at 0.16 s on the 40 ms clock yet still waits until 0.44 s to show a turn. **The visibly inactive interval outlasts the physical stop.**

The [marcher](../../src/experiments/miniature/momentum/turn.part) brakes a moving reversal through zero. The [viewer](../../src/experiments/miniature/fluid/motion.part) normally waits for root displacement and individual speed above 0.14 tile/s before applying a phase-dependent facing delay of up to 90 ms. The stagger works once active. Accelerating the subsequent spin would leave the quiet interval intact.

## Disposition

| Idea or concern | Judgment and evidence |
|---|---|
| Free-member preparation, staggered departure, grounding | **Test together.** Start one weight transfer earlier, then carry its facing and support foot into travel. Separate timers for preparation and gait risk a second hesitation or two steps for one movement. |
| Ordinary bends and sliding | **Keep.** Moving 46° redirects all five by 0.16 s. The sharper right row fans visibly. Prior right-angle lag above 45° spans up to 0.085 tile versus 0.062 in C04. Briefly apparent with spears, insufficient evidence of foot slip. Measure planted foot world motion separately. |
| Leading and trailing | **Defer.** Rigid spacing is measurable on the open reversal. Continuous extra drift would compete with contact holds and shrink clearance for little visible gain. Judge whether stagger alone breaks the uniformity. |
| Recover formation during steady travel | **Second priority.** Existing drift corrects toward current homes beyond a 0.10 tile tolerance after release. Rest rematching waits for 0.60 s quiet. In rest45 the root is at destination by tick 105, offsets unchanged at 110, then one shifts 0.408 tile from its original offset by 160. Later test gradual correction toward safe compatible slots on long straight legs only. Avoid repeated rematching. |
| Successive combat arrivals | **Partly achieved.** Contact still bunches, but organicContact already schedules two genuine cue responses at +0.04/+0.20 s. Attack-move shows engagement at 45, stationary facing at 60 and resumed advance at 95. Keep arrivals and hit timing intact. |
| Withdrawal and mixed commitments | **Protect individually.** In lancer-edge, IDs 3 and 4 retain facing from 68 through 86. At 82 only 4 is committed while 0 and 2 have turned over 120°. Checking commitment alone would release 3 too early. |
| Reissues and apparent indecision | **Guard now.** Rapid reversals after ticks 35, 44, 50 and 60 can change before a turn reads. Replaying a fresh shuffle on each input would exaggerate oscillation. |
| Jog, weapon margins, casualties | **Monitor.** The reported single rear ID 1 depth reversal (0.183 tile cumulative depth travel) is hard to isolate at normal scale. Neither it nor the ridge loss at 181 warrants a new correction. The 0.15008 tile lowered-spear minimum to peer axes is a real constraint even when no obvious clipping reads. Sampled distances cannot certify swept clearance. |

## Smallest useful C06, subject to approval

A is unchanged C05. B would change only the Training Solo Vanguard and Spearman viewer. Begin with clear, near-opposite moving orders. Use standing reversals as a comparison control. Extend to them only if the same cue proves useful. No general anticipation for bends, idle, congestion or pursuit.

1. **Detect actual intent.** Read the current accepted next nonzero route leg, recent real travel and advancing turn while nearly stationary. Use the C05 sharp reversal threshold as a starting filter. Never aim at the final click through a corner. A stale turn field, blocked route, pending order or combat turn alone is insufficient. Skip ambiguous cases. No new authority signal.
2. **Reserve fighters first.** After existing contact selection, exclude target-facing, queued, striking, finishing, held and releasing figures, including supporting lowered spears. Keep the existing cue owner, eligibility, direction and finite release. The nearest-member selection uses offsets, so feeding a cosmetic step back into selection could silently change the next striker. Keep preparation separate from those scoring coordinates. Recheck every update, even when stationary.
3. **One grounded step.** Use stable member phase and the open side for a short stagger. Trial target for an unobstructed group is a readable first response within 80–120 ms. Pivot around a supported foot with a small lateral placement, initially capped at 0.04 tile within the existing 1.35 tile leash. Balance opposing placements to avoid group drift. Keep the flag fixed to its existing anchor. Prefer a smaller step or skip if balance, terrain, peer paths, weapon sweep or envelope checks fail. No rank swaps, crossing or looping gait.
4. **Hand off continuously.** At real travel let displacement drive gait immediately, even mid-step. Carry current yaw and foot phase through the handoff. Count travel once. Avoid treating the cosmetic offset as march speed or restarting the stride delay. Revalidate on every order, target change, route loss, Hold, casualty or reset. Drop obsolete aim immediately, settle residual pose safely, remove dead members, and never delay combat or movement for a blend.

A facing-only cue is cheaper but risks spinning on planted feet. Use it as a diagnostic if the small step is invisible. If the full cue reads as early departure or requires unsafe clearance, keep C05. Wider travel variation and regrouping deserve a separate comparison because they change spacing throughout the approach.

## Acceptance gates and owner review

- **Exact gameplay parity is required and remains untested for B.** Replay identical inputs, seeds and clocks within each pair, including irregular substeps, repeated draws, skipped renders and pause. Compare canonical authoritative state and event streams exactly after every step, including RNG, orders, routes, positions, headings, velocities, collisions, group caps, target eligibility, action IDs, cooldowns, hits, damage, deaths and outcomes. Reject the first mismatch. Require unchanged cue identity and timing separately. Preserve all original suites.
- Exercise both roles in moving/rest reversals, bends, rapid and rejected commands, cancellation mid-step, blocked turns, attack-move, stationary combat, mixed withdrawal, retarget, loss, ridge casualties, regrouping, near-pass and choke. Keep shared-destination overlap as a documented baseline exception. Check swept feet, peer and weapon gaps, phase continuity, banner, leash and return home. No invented late strike.
- Reuse viewer transforms, batches and bounded local checks. No added geometry, per-frame allocations, global scans, simulation RNG or pathfinding. Compare calls, triangles, allocations and median/p95 viewer and frame time under identical busy and idle loads. Reject repeatable regressions. Physical mobile and multiplayer verification remain open. C05 already changed some combat opportunities versus C04, including five versus six pursuit hits. C05 is the parity baseline.
- **Owner review at normal speed and zoom.** Can you see intent before the flag moves? Does the reversal still feel heavy? Can you identify who is still fighting? Do rapid changes settle without twitching, skating, a second pause or extra strikes? Would you choose B blind for both roles?

Central Management would need to authorize only a separate visual experiment and verification for this proposal. If intent cannot be inferred safely, suppress the cue. Exposing marcher state, changing reversal cost, speed, combat, navigation, collision, destination handling, estimators, coordination or network prediction would require a separate mandate. No new per-soldier gameplay state. No implementation, integration or release in this assessment.
