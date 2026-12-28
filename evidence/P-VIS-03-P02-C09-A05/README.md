# A05 • Why the same two soldiers fight

**The viewer gives each genuine hit to at most two soldiers.** In eight M01 Training drills, all five members entered the ranking on all 28 cues. Slots 3 and 4 delivered all 54 strong strokes. Slot 0 started twice against a flank enemy but never finished. Slots 1 and 2 were never armed. The pair can swap lead or change with the target. There is no participation rotation. This reproduces the symptom without establishing the owner's exact inputs.

**Decision requested** — authorize one viewer-only test of rotation among credible candidates within the existing two-stroke limit. Keep the M01 movement candidate intact. No gameplay or presentation change was made here.

![Default RTS views of the five slots on each role’s second hit](slots.png)

## What ran

Offline Chromium, default RTS span 16.6, flat Training Solo, balanced full-strength Alphas, 40 ms updates, 8.4 s per drill. Crops above are enlarged for reading. The harness calls real placement and order handlers. Times are simulation seconds. Each cell lists consecutive action times in ID order starting at 1. Every main action logged **one hit, 31.48148 damage and one matching viewer cue** on the same update. Invincible wisps retained 55 HP. Several visual strokes do not multiply damage.

| Order | Vanguard, squad 0 | Spearman, squad 1 | Target and visual result |
|---|---|---|---|
| Direct Attack | 1.56, 3.56, 5.56, 7.56 | 1.12, 3.12, 5.12, 7.12 | Wisp 1. Both 3 and 4 finished each time. |
| Three wisps, center marked | 1.04, 3.04, 5.04, 7.04 | 0.56, 2.56, 4.56, 6.56 | Opening hit on 2 armed 3 then 0. Only 3 finished. Next three hits on 1 used 4 then 3. |
| Occupied Move, Attack at 3.40 | 1.56, 3.56, 5.56, 7.56 | 1.12, 3.12, 5.12, 7.12 | Wisp 1. M01 stepped at 3.44. Same pair throughout, including automatic hits before reissue. |
| Attack, withdraw at 1.84, reattack at 4.80 | 1.56, 7.56 | 1.12, 7.12 | Wisp 1. No intervening hits. Same pair on return. |

[All 28 cues](cues.csv) · [140 member observations](members.csv) · [Measurement definitions and reproduction](METHOD.md)

In the three-wisp case the flanks were one tile left and right and one tile nearer. All three were within root range once settled. Only the genuine hit target fed the cue. When center 1 came into range the viewer changed contact, ending slot 0 early at 1.56 / 1.12. Vanguard blade clearance reduced its swing on three updates, leaving a peak of 0.168. Spearman's slot 0 reached 0.862 swing with zero readiness, an upright response. Neither qualifies as a strong strike.

## Allocation and space both matter

- [Combat](../../src/engine/03_pathfinding_ai_and_combat.part#L2275) schedules a detachment action and resolves damage. Strike records the target through [rememberIndividualAttack](../../src/engine/04_world_camera_and_rendering.part#L1228). The cue carries time, kind and target. The recorder joined these to the action ID by squad, update and hit target.
- [organicContact and organicStroke](../../src/experiments/miniature/organic/occupation.part#L3) rank all members by offset distance minus 0.12 for existing contact. A matching unconsumed cue at most 0.25 s old arms only first and second. [The fluid builder](../../tools/build_miniature_fluid.py#L35) narrows even stationary contact to selected or still-cued members, substitutes fluidStep and cancels on a different live target. [M01](../../tools/build_miniature_engagement.py) retains those rules. In the shipped HTML see lines 10275–10321 and 10674–10682. Third place can confer spear readiness without a stroke.
- Every armed slot passed the 0.48 rad facing gate. Nominal 40/200 ms delays yielded first positive sequence progress at 80/240 ms under strict greater-than sampling. The 0.42 s window ends on expiry, death, retirement, lost pending contact or retarget as applicable. Ranking itself has no individual reach test. Stance, front/rear goals, terrain, claimed space and [local movement](../../src/experiments/miniature/fluid/motion.part#L13) affect positions. Blade reduction and shaft clearance affect visible extension downstream.
- **A plausible excluded third.** At 3.12 in close Spearman, slot 0 was 0.604 tiles away. Slots 3 and 4 were 0.623 and 0.624 away but scored 0.503 and 0.504. Slot 0 ranked third, reached full readiness and never struck. Its projected full spear key passed 0.031 from the target center and 0.235 from the nearest peer center in plan. This supports testing it, subject to a real swept clearance check.
- **Distance alone misleads.** At 3.56 in direct Vanguard, slot 0 was closer than either fighter (0.510 vs 0.526) but its projected blade axis still missed the center by 0.148. After the close Spearman step, even slots 3 and 4 had minimum observed axis gaps of 0.277 and 0.275 on hit 3, versus 0.083 each on direct hit 2. The wisp torso's widest radius is about 0.104. Strong animation can therefore read as short. These planar measurements cannot certify mesh contact. The rear slots also had substantially longer lines to the marked enemy.

## One proposed experiment, pending approval

Change **assignment policy** only. On each fresh cue, prefer a less recently used member among comparably reachable, facing-ready, clear candidates for that same target. Keep the incumbent through its committed action. Recheck a waiting member on loss or retarget and let it recover through the existing blend. Keep the two staggered windows, allow fewer if unsafe and never force a turn or advance to satisfy a quota. Use a bounded scan of the five local slots per cue with existing ground, separation, blade and lowered-shaft checks. Preserve planted feet, readiness, withdrawal and all clearance thresholds. Compare distinct strong participants over consecutive hits, visible gaps and interruptions against these traces with identical authority.

This needs explicit approval to change protected actor assignment even with two strokes. Rotation may still leave rear ranks idle where positions offer no credible reach. A third staggered visual could show broader participation on a genuinely open frontage, but would **also change the protected per-cue actor count and pose expectations**, raise overlap and false-hit risk, and require separate authorization. No simultaneous volley, synthetic damage, extra targets, soldier paths or fighting-spot planner. Revisit spatial limits separately only if evidence warrants it.

Research only. Stopped for owner decision.
