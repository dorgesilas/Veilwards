# P-VIS-03 / P04-C05 — Combat footwork refinement

For GPT2 in the existing Silas implementation room. Execute on the owner's instruction in isolated Training Solo. Produce a playable review candidate. Follow AGENTS.md, DEV-EFF-01 and applicable P-VIS and ANIM contracts.

## Owner review and goal

C04 partially works. Melee figures rarely reposition. Bowmen sometimes move so far and fast that they look like they are running away. Show small, deliberate steps to find a fighting angle, with weapons ready and room for nearby members of the same unit to give way. A crowded guard can still hold position. Judge this at normal speed and ordinary RTS zoom.

The [C04 receipt](https://github.com/dorgesilas/Veilwards/blob/77ec882588dbc585dc80ccce93c7410f789b4d19/evidence/P-VIS-03-P04-C04/README.md) reports 5 starts in 148 eligible Warband sword actions, 5 in 138 spear and 37 in 218 bow. Of 68 successful sword rolls, 55 were rejected as claims. Of 58 successful spear rolls, 40 were rejected as claims. These are matched replay counts, not a forecast for all battles. Solve the obstruction as well as testing a higher attempt rate.

## Pinned source

Use dorgesilas/Veilwards. Create experiment/p-vis-03-p04-c05 at the C04 playable below. This scroll and the evidence commit supply instructions and reference data only. Preserve prior builders, artifacts and outstanding owner review. Resume verified work if interrupted.

| C04 checkpoint | Commit | Tree |
|---|---|---|
| Executable | 7462fbf37c0253c4014c66b2201855d08a8b9e2f | dab410bc09a7a6662ff388ef8909265e82950f80 |
| Playable | 6b756a76f62f3fa6c0b26268a5b09f71d932afb0 | f036f417e8242d8a2975ed00294c426ab8d4318c |

Read the [C04 contract](https://github.com/dorgesilas/Veilwards/tree/e688790c1616b65ca155d0dcc06853b054f4477a/scrolls/P-VIS-03/P04-C04). CF-01 through CF-12 carry forward except where revised below. Verify ancestry and trees. Use the receipt's clean archive procedure outside Git, source stamp, Three preparation and tools/build_footwork.py. Compare the rebuild byte for byte to artifacts/P-VIS-03-P04-C04/Veilwards_P-VIS-03-P04-C04_Cinematic_Footwork_Solo.html at the playable commit. Expect 2,711,272 bytes and SHA-256 5d84a0e2c5ad36e7e06c82f57fe6037f862644d14deae1a81cdcd58f9f99e8cb. Resolve identity discrepancies before editing.

## CF-13 through CF-24

| Decision | Owner contract |
|---|---|
| CF-13 D | At most three distinct figures total per chain, including the initiator and up to two yielding neighbors. Only members of the exact same detachment or Warband may yield. Never push another controlled unit, even one of the same type, owner, regiment or selection. |
| CF-14 B | Ordinary combat repositioning travels at 35% of each figure's visual walking speed. Keep fighting posture. |
| CF-15 B | Request 0.15–0.25 tile for an initiating step. Passive adjustments can be smaller. |
| CF-16 B | Relative to the opponent, melee chooses 70% lateral, 20% forward, 10% back. Bow chooses 90% lateral, 10% back and never initiates forward. Split lateral probability equally left and right for the trial. |
| CF-17 B | Idle combat and genuine recovery permit passive yielding. Preparation and execution are planted, including bow draw through release and both jabs of Kael's one attack string. |
| CF-18 B | Retain each figure's valid displaced station, including passive participants. No spring back or automatic follow-up search. |
| CF-19 B | After completing a passive yield, that figure cannot be pushed again for 0.5 seconds of advancing combat time. This affects passive yielding only. |
| CF-20 C | 100% chance per eligible individual completion for this stress test. Keep the chance configurable. One opportunity, one direction and one distance. No reroll, damage-tick trigger or frame retry. |
| CF-21 B | Permit simultaneous independent chains when participants and swept spaces are disjoint. Resolve conflicts predictably without overlapping claims. |
| CF-22 B | Adapt existing procedural gait for shorter strides, less lift, natural cadence and ready weapons during both initiating and passive steps. Preserve normal march and attack animation. |
| CF-23 C | Add live probability, speed, minimum distance and maximum distance controls to this Training Solo viewer, with numeric values, units and reset to the approved defaults. |
| CF-24 A | Keep every participant inside their existing individual occupation limits and the unit envelope throughout. No extra slack, recentering the limits or cumulative drift. |

### Eligibility and timing

Preserve C04 eligibility for friendly melee and bow infantry, their captains and ordinary eligible followers. Retain existing exclusions for healers including Mira, enemy units, mounted figures, lone heroes, backups and banners. Excluded figures cannot be recruited as passive links. Keep other units as obstacles. Never write their stations, timers, poses or movement to accommodate a chain.

Keep combatFootwork's individual action accounting. One real completed eligible attack can initiate once after recovery. A cancelled wind-up, unlaunched shot, scan, idle frame, redraw or passive yield creates no opportunity. Kael's double jab is one string. A member may yield during recovery without losing its real cue or generating an extra completion. If already participating when a separate opportunity would conflict, account for the conflict once and discard it. No deferred queue. Passive cooldown must not suppress voluntary steps, preparation or commands.

Map preparation, execution and recovery to actual follower response and swing, captain beat and bow shot phases. Check the rendered movement and release events. C04's preparation predicate alone does not describe every recovery boundary. Preserve recipient-facing through visible recovery even when the feet yield. Retain adaptive awareness between actions. Use each member's own target and displayed origin for reach and visual aim. Maintain personal bow range, release point, valid attack timing and readiness. Do not rotate an active destination when a scan changes.

### Local yielding and movement ownership

Start with src/experiments/miniature/footwork/station.part, tools/build_footwork.py and tests/miniature/footwork/matched.js. Trace chooseFoot, footSpace, clearPost, walkCombatAnchor, combatFootwork and the existing gait path. C04 can return claim before testing bodies, then later rechecks travel against current neighbors. Adding a push only to the body branch can leave the main rejection untouched. Inspect what each claim protects. Preserve unrelated claims and the canonical occupation inputs.

1. Sample once with the existing viewer-local key and action sequence. Determine the intended world path from the current displayed station. Keep the direct clear path cheap. Use existing local membership and grid data. No new navigation, whole-field search or simulation RNG.
2. For a potentially movable same-unit obstruction, identify the blocking member and test the smallest useful displacement along the requested movement. Propagate only the remaining clearance need to one further neighbor. Prefer diminishing movement. The earlier 100/65/30 diagram was illustrative. Do not force fixed percentage pushes. Do not branch into an unbounded search, revisit a member, push a fourth figure or allow a yield to spawn another request.
3. Plan all participant paths against one consistent snapshot before moving anyone. Evaluate participant claims at their planned positions and check relative separation over travel, including differing speeds, early arrivals, stationary peers and reservations. Check the existing individual sector, terrain, ridge, engagement range, body, captain radius, melee lunge, bow and external-unit limits for every participant. Never globally disable clearPost or ignore a peer just because they are in a chain. Keep the existing individual boundary anchored to the original reference. A foe or another unit can block the move but can never join it.
4. If full travel is impossible, allow one safe shorter displacement along the same candidate or abandon the step. No direction change or retry. Distinguish shortened travel from the requested slider range. Avoid imperceptible repeated nudges. A failed plan must leave no partial push, cooldown or stale reservation. Do not count a stationary attempt as a successful step.
5. Reserve the accepted participants and paths together. Resolve same-update competitors via a stable, documented order. Check for systematic starvation in a long fight. Permit disjoint chains in the same unit. A figure cannot participate twice. Do not serialize all chains behind one unit-wide busy flag. Validate and apply coordinated travel without double advancement, sequential self-blocking or one frame of overlap.
6. Keep one visual movement controller. Reuse existing offsets, advanceFormationOffset, terrain and displacement-driven gait. Passive travel should feel gentle and respect the selected speed. Maintain fixed valid stations after movement. Allow real chase, regroup, target loss and changed orders to reclaim them naturally. Avoid oscillation between canonical and displayed positions. Clear state and reservations on completion, cancellation, death, reset, replacement, slot reuse and formation changes. No leaking cooldown to a new member.
7. Recheck safety while moving. A participant entering individual attack preparation plants immediately, even during a fast finish. Stop dependent motion at the last safe positions if the remaining space closes. No forced completion, reverse snap or delay to attack. Keep safe progress already made. Apply passive cooldown when an actual passive displacement ends, including a partial yield that moved. Record this interruption convention for review. No cooldown for a refused or zero-travel plan.

### Orders, controls and presentation

Preserve CF-12. Accepted movement, retreat and new Attack orders take effect immediately in simulation. Finish only an already active safe remainder at accelerated speed, then hand off continuously. Preserve C04's provisional fast finish at 2× ordinary walking speed for the remaining distance. Keep it separate from the slower combat setting so a new command cannot trap a figure in a slow slide. Do not stack multipliers. Measure the resulting response. Preparation wins on a shared update. Preserve immediate motion from rest, genuine Stop/Hold, rejected and still-queued orders, latest operative order, chase and smooth return to the circle.

Use a compact Training-only panel on the existing screen. Proposed testing limits below are provisional conveniences. Use readable labels and live numeric feedback.

| Control | Reset value | Trial limits |
|---|---|---|
| Attempt probability | 100% | 0–100% |
| Speed relative to walking | 35% | 10–100% |
| Minimum step | 0.15 tile | 0.05–0.40 tile |
| Maximum step | 0.25 tile | 0.05–0.50 tile |

Allow equal distances. Keep minimum at or below maximum in both directions with synchronized values. Slider input and reset must never issue battlefield commands, orbit, pan or zoom. Preserve touch selection, camera, existing previews and readable field space on narrow screens. Apply edits live to subsequent opportunities without rebooting the fight. Keep accepted paths stable during edits. At 0% no new initiations or passive chains start. Existing safe steps may finish. Reset the four values without resetting the battle. No production or networking settings.

## Verification and owner evidence

**Show the effect separately from the increased attempt probability.** Use matched rosters, commands, keys and clocks. Compare pinned C04, C05 with the new defaults but yielding disabled in the harness, and C05 with yielding enabled. Include a 0% control and a matched 40% run. Keep diagnostic switches and forced keys out of the shipped viewer. Preserve original tests and explain intentional display differences separately.

- Repeat the C04 crowded Warband sword and spear cases, open bow, ordinary regiment harness, mixed neighboring units, edge of range, uneven ground and sustained multi-target combat. Tabulate by role and roster all completions, eligibility, attempts, direct starts, starts rescued by yielding, shortened moves, blocked reasons, chain sizes, full finishes, interruptions, actual distances and travel times. Count initiators separately from passive participants. Report starts per eligible action and per attempt. Show a natural melee improvement attributable to yielding or state clearly that it remains unproven. Never force a quota by weakening constraints.
- Prove one-, two- and three-figure motion, a blocked fourth, strict individual edge rejection, a contested participant, intersecting paths with separate endpoints and two simultaneous disjoint chains. Test adjacent sword and spear units and two separate identical friendly units. Demonstrate zero cross-unit displacement attributable to yielding. Exercise blocked terrain, denied claims, active lunge, cooldown just before and at expiry, attack during yield, recovery eligibility, simultaneous order and preparation, rapid reorders, cancellation and slot reuse. Show no residual push after rejection or stale state.
- Check 20 Hz, 40 Hz, irregular time steps and same-time redraws. Verify direction weights before validation over sufficient stable keys, no forward bow choices and no extra opportunities. Compare root, commands, paths, gameplay RNG, targeting, readiness, attacks, projectile launches, healing and damage with C04. Track minimum displayed clearance throughout motion and verify no new attack lost, delayed or gained. Measure median, p95 and worst handoff and visible command onset, including the slowest and longest slider settings.
- Supply normal-speed C04/C05 footage at ordinary RTS zoom and close range. Include a crowded melee yielding naturally, a bowman finding a small angle, a protected attack, simultaneous chains and an interrupted step. Identify the member and timestamp. Separate directed demonstrations from normal play. Compare direction reversals and jitter by phase against C04. Preserve the open captain twitch and Wren silhouette issues as known limitations. Correct new regressions within scope. No arm fitter edits or smoothing.
- Exercise the actual offline Training Solo file on desktop, portrait and landscape with mouse and touch. Test all sliders, extrema, equality, reset, 0% and 100% in ongoing combat, ordinary controls and static mounted preview isolation. Distinguish browser, harness, emulation and physical testing. Run relevant C04 regression checks, including individual animation, movement, Batch 1, Training containment, scoped gameplay and benchmarks. Report inherited RES-01 failures, readiness, Kael contact timing and ridge limitations separately. No silent test weakening.
- Repeat matched 200-infantry idle, firing and packed combat runs with zero and six static mounted pairs. Measure viewer CPU median/p95, allocations, calls, triangles, pools, drops, path requests and bounded work per proposal. Include default 100% and congested worst cases. C04 software firing cost increased without riders and wrists reached 80/80. Report meaningful deltas and hardware limits. Reuse buffers and existing rendering batches.

## Delivery

Scope stays viewer-local. No authoritative collision, gameplay pushing, simulation, balance, networking, enemy animation, mounted animation, CORE, production changes, merge or release. Preserve the existing C04 candidate and evidence. Save incremental progress and recovery commands.

Publish a uniquely stamped P-VIS-03-P04-C05 candidate on the isolated experiment branch.

- artifacts/P-VIS-03-P04-C05/Veilwards_P-VIS-03-P04-C05_Combat_Footwork_Refinement_Solo.html
- evidence/P-VIS-03-P04-C05/README.md with the owner test route, exact settings, clips, counts, performance, known issues, test commands and reproduction steps.

Record executable and playable commit/tree pairs, receipt commit, source stamp, byte count and SHA-256. Verify the tested file, stamped clean rebuild and independently fetched remote artifact agree byte for byte. Return pinned playable and report links. State any missing coverage or unresolved behavior. Stop for owner review. The 100% default is a stress setting. Final tuning, acceptance and integration remain open.
