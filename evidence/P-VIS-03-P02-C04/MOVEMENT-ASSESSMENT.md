# C04 independent movement assessment

**Recommendation for owner and Central Management review**  
Keep C04 as the animation baseline. Test whether squads can preserve momentum through ordinary turns while paying a meaningful speed penalty for sharp changes of direction. Keep reversals deliberate.

This is an investigation and proposal only. C05 is a provisional name. No implementation, integration or release has been authorized.

[Original Stage 2 report](REPORT.md) · [C04 checkpoint](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/tree/8b54fe21f86834b1655090ca82bbe713039f64aa) · [Diagonal turn](vanguard-march45-detail.jpg) · [Combat withdrawal](lancer-combat-detail.jpg) · [Regrouping](vanguard-rest45-detail.jpg)

The lower rows of the comparison sheets show C04. The assessment uses the supplied 49.23-second Bad North MP4, recorded C04 gameplay, simulation traces and the movement contracts. No new network or physical-phone playtest was conducted.

## What the footage shows

| Time | Visible behavior |
|---|---|
| 4.0–6.0 s | Spearmen adjust orientation and lower their weapons while remaining compact. |
| 10.8–11.8 s | The spear group advances into contact with little visible preparation. |
| 35.25–36.75 s | Infantry close along the shoreline. Leading figures engage while others approach. |
| 37.0–38.75 s | The group stretches toward enemies near the waterfall. Some soldiers pursue while the flag remains farther back. |
| 39.0–40.2 s | Soldiers turn back toward the flag in succession and gradually form a compact group. |

The strongest impression is that one action can begin while another is ending. A defensive stand looks purposeful. In pursuit the group can lose its ideal shape temporarily without losing its identity.

The return after defeating enemies is useful evidence of regrouping. It does not establish how a player-ordered retreat under attack works. Camera movement, editing, selection effects and obscured figures limit timing estimates. The footage cannot establish input latency, acceleration equations, steering, collision logic or whether soldiers are simulated independently.

## What remains visible in C04

| Quality | Assessment | Main source |
|---|---|---|
| Walking and facing | Individual gait and staggered facing are close to the intended direction. | Viewer |
| Open travel | Soldiers can appear carried together even as feet and headings differ. | Shared center and viewer offsets |
| Acceleration | A straight departure feels reasonable. Restarting that acceleration after an ordinary bend feels heavy. | Simulation |
| Turning and reissues | Repeated changes can leave the group visibly stationary. | Simulation, exposed by the viewer |
| Approach | Moving attacks read well. A turn before contact can interrupt the advance. | Both |
| Withdrawal | A committed stroke can finish convincingly while the squad itself delays departure. | Simulation for position, viewer for pose |
| Regrouping | Recovery is smooth but the wait and subsequent geometric realignment can be conspicuous. | Viewer |

In both 40 ms mid-march diagonal traces, all five relative position offsets stayed unchanged from redirection through arrival. Individual headings and gait still changed. In Vanguard, the center resumed movement at tick 38 and the first individual heading changes followed at ticks 39–41. C04 avoids rotating the entire formation around a stationary center. This also makes the stationary interval easier to notice.

The [viewer controller](../../src/experiments/miniature/fluid/motion.part) waits for about 0.60 s of quiet before restoring the resting arrangement and protects spacing after contact. Vanguard reached its stationary-diagonal destination at 4.52 s and began restoring the arrangement at 5.12 s. A later visual experiment could allow staggered recovery during stable travel while retaining clearance, identity and immediate interruption by orders.

## Measured response

Elapsed simulation time from the command boundary to the first sampled change in squad-center position and to 0.1 tile of displacement. Both roles gave the same values on the 40 ms clock. The 20 ms and irregular traces showed the same pattern. Sampling resolution affects the first detectable step.

| Recorded maneuver | First displacement | 0.1 tile |
|---|---:|---:|
| Straight departure | 0.04 s | 0.28 s |
| Stationary 45° | 0.40 s | 0.64 s |
| Moving approximately 45° | 0.40 s | 0.64 s |
| Moving 90° | 0.52 s | 0.76 s |
| Moving 180° | 0.72 s | 0.96 s |
| Rapid alternating orders, measured from first reversal | 1.64 s | 1.88 s |

The rapid sequence contains several conflicting orders. The last one came 1.00 s after the first reversal. The center remained unchanged for 1.60 s before the first changed sample at 1.64 s. This distinction explains the pause reported in Stage 2.

Three findings matter for play.

1. A marching diagonal loses the entire measured advantage of already moving over the first tenth of a tile.
2. The shallow route shows another stop at the diagonal-to-straight waypoint without another command. Changing input handling alone would leave this interruption.
3. During ticks 74–130 of the combat schedule, several short orders over 2.24 s produced at most 0.058 tile of displacement from the starting position. Some return orders resolved to the current rounded tile and cleared the route. Turn policy alone cannot explain every stationary interval.

## Why the pause exists

[Decisions D-017, D-018 and D-022](../../docs/contracts/DECISIONS.md#L85-L91) give movement tactical commitment, faster independent combat facing and comparable allied and enemy marching principles. The [movement design](../../docs/contracts/GAME_DESIGN.md#L69-L79) allows slowing or stopping on hard turns. Older hero formation choreography also uses the turn to exchange ranks. The [multi-unit requirements](../../docs/contracts/DESIGN_REQUEST_v445.md#L102-L120) preserve existing turning and momentum, and the [regression harness](../../tests/regression.test.mjs#L466-L493) explicitly checks stationary reversal for a hero.

In [beginMarchTurn and stepMarchRoute](../../src/engine/03_pathfinding_ai_and_combat.part#L920-L1008), a desired direction change above 0.34 radians triggers reassessment. A turn from current heading of at least 0.38 radians, about 22°, initiates a timed maneuver. Its duration is the profile turn time multiplied by 0.55 plus 0.8 times the fraction of a half-turn, with the entire sum acting as the multiplier. The regiment profile yields nominal durations of 390, 494 and 702 ms for 45°, 90° and 180°.

The controller eases heading, requests zero speed, brakes stored velocity and returns before applying displacement while turning. Position therefore stops immediately even if stored velocity is positive. A conflicting order can restart preparation from the partly completed heading.

Tactical weight, class identity and a cost for reversal remain worthwhile. A full translation lock on every ordinary bend is less compelling now that C04 can preserve individual positions through turns. Changing that policy requires a gameplay decision.

## Recommended experiment

Keep one authoritative center and the current legal waypoint route. Let heading converge while the squad progresses along its next segment. Reduce available speed with increasing misalignment and respect the existing acceleration, occupancy, group and arrival limits.

| Maneuver | Proposed behavior |
|---|---|
| Minor correction | Continue almost uninterrupted. |
| 45° | Retain substantial marching speed. |
| 90° | Slow visibly and begin translating during the turn. |
| 135° | Brake heavily before committing to the new direction. |
| 180° | Shed forward speed, plant briefly and accelerate once sufficiently aligned. |
| Reissue | Reevaluate current motion and heading. Avoid restarting a full delay on every correction. |
| Arrival | Preserve final braking and exact destination handling. |

These are hypotheses for comparison. Simply deleting the early return risks redirecting residual speed sideways. Watch for sliding and for rapid orders that could evade braking. Preserve a real reversal cost without extending the penalty after intent stabilizes.

### Alternatives

- **Shorten pivots.** Low technical risk and a useful comparison, though every qualifying corner still interrupts travel.
- **Viewer anticipation.** A weight shift can communicate acceptance sooner. It cannot alter physical withdrawal or range.
- **Continuous curved steering.** Could soften angular trajectories further. Curves can leave valid segments, clip terrain and overshoot narrow entrances. Defer until the simpler trial shows a need.
- **Independent authoritative soldiers.** Would substantially expand navigation, combat, synchronization and mobile workload. The footage gives no reason to require this architecture.

## Combat implications

C04 already represented 60 of 62 eligible translating actions with strong strokes in the 40 ms verification. Preserve genuine moving attacks, legal target selection, cadence and cancellation on lost eligibility.

In the Spearman edge trace a withdrawal was issued at 2.72 s, a genuine hit landed at 3.12 s and departure began at 3.44 s. The squad remained in range during the pivot. Faster departure could remove an outgoing hit or prevent incoming damage. Unchanged combat equations cannot guarantee identical outcomes when positions change.

Ordinary RTS movement occurs before the ordinary action check. Record range crossings, action IDs, targets, hits and damage on the affected ticks. Explain differences using actual state. Preserve skill locks, combat facing, pursuit boundaries, attack-move behavior and defensive return priority. Never add a late strike to compensate for a missed visual cue.

## Systems and authorization

Central Management would need to authorize an isolated exception to the frozen C04 turn policy, including partial momentum retention, concurrent translation, changed travel times and position-dependent combat outcomes. Permit experimental expectations alongside existing regression coverage. Keep the original checkpoint and production tests intact.

| Surface | Scope and risks |
|---|---|
| [March profiles](../../src/engine/02_terrain_state_draft_and_shop.part#L32-L62) | Keep MARCH_PROFILES, marchProfile and marchMaxSpeed unchanged initially. Separate any proposed agility tuning. |
| [Shared movement](../../src/engine/03_pathfinding_ai_and_combat.part#L920-L1008) | Scope the experimental change to beginMarchTurn, stepSquadMovement and stepMarchRoute for the two Training regiments. The shared marcher also serves enemies. |
| [Route choice](../../src/engine/03_pathfinding_ai_and_combat.part#L776-L890) | navEstimateRouteTime and findLocalOccupancyPath price turns. Compare estimated and actual detours in findOccupancyRoute before retuning them. |
| [Collision](../../src/engine/03_pathfinding_ai_and_combat.part#L683-L731) | Preserve navResolvePhysicalStep substeps, terrain legality, hostile blocking, tangential sliding, navSpatialUpdateEntity and navHandleHostileBlock. Check bottlenecks, stalled time and repaths. |
| [Coordinated marching](../../src/engine/03_pathfinding_ai_and_combat.part#L440-L515) | Check rebuildNavMarchGroups, effectiveMarchMaxSpeed and navAlliedSpeedMultiplier. Different corner speeds can stretch groups despite a shared cap. Preserve yielding and engagement suspension. |
| [Tactical orders](../../src/engine/03_pathfinding_ai_and_combat.part#L1849-L2020) and [combat](../../src/engine/03_pathfinding_ai_and_combat.part#L2223-L2336) | Verify advanceOrderQueue, pursueTacticalTarget, updateManualTargetOrder, updateAssignedTacticalOrder, faceSquadDuringCombat and updateOrdinarySquadAction. Keep enemy rules fixed in the trial. Review fairness before broader use. |
| [Multiplayer](../../src/engine/06_multiplayer_transport_and_sync.part#L330-L422) | Pending moves use the shared marcher, while advanceRouteVisual explicitly waits for turns. Later work must align predictGuestOrder, updateGuestPresentation, remote extrapolation, snapshot reconciliation and compatibility. Keep Solo and host authoritative. |
| [C04 viewer](../../src/experiments/miniature/fluid/motion.part) | Keep fluidStep, fluidRest, gait and attack presentation fixed for comparison. Recheck foot sliding, spacing, ground contact, banner motion and weapon clearance. |
| Mobile performance | Profile collision queries, spatial updates, repaths and frame times under congestion. Existing desktop timings cannot certify phone performance. |

These dependencies warrant verification. Changes outside the scoped Training marcher would require separate review.

## Smallest useful C05 trial

Use unchanged C04 as A and a separate Training Solo variant as B. Limit B to Vanguard and Spearman. Keep visuals, enemy movement, navigation, collision, straight-line acceleration, maximum speeds and combat rules fixed. Avoid adding network state.

1. Compare departures and moving turns at 45°, 90° and 180°, alternating orders and uncommanded waypoint bends.
2. Repeat short probes, withdrawal during a stroke, range exit, reengagement and target loss.
3. Exercise allied passing, mixed marching, slopes, narrow entrances and hostile blockers.
4. Measure first movement, time to 0.1 tile, retained speed, arrival accuracy, formation spread and recovery on all three clocks. Check clearance and action legitimacy against the original evidence.
5. Require continuous unobstructed progress on ordinary moving diagonals, earlier 90° departure, a readable reversal and no repeated preparation once direction settles. Reject shortcuts, illegal hits, new penetration or uncontrolled congestion.
6. Ask the owner to judge both variants at normal RTS zoom before considering wider adoption.

If the trial succeeds, investigate small individual differences in leading and trailing, progressive regrouping and successive combat arrivals. Evaluate class and enemy parity separately. Multiplayer and physical-device verification must precede any broader adoption proposal.

**Decision requested:** whether to commission this limited movement trial. C04 remains the experimental review checkpoint.
