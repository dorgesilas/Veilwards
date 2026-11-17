# Patrol Scout / walking investigation — v4.44

## Reproduction and evidence

Run `node tools/patrol_probe_v444.mjs /path/to/extracted-kit`. It loads the kit's actual Training/movement/combat functions through the existing regression harness, without running tests or replacing the patrol. Each run creates default Bran or one active swords detachment, invulnerable Scout at (8,7), native six-tile east/west patrol, explicit manual target; 1,200 steps of 0.05s. Ten scenarios = five starting positions per archetype. Companion detachment is retired only in the regiment fixture to isolate its pursuit. No upgrades/range/speed overrides. JSON in this docs folder contains before, eight-way-only intermediate, and final results. This deterministic simulation is not a physical frame-rate/performance measurement.

Strong reproduction: attacker (10,10), Scout (8,7)→(14,7).

| Source | Bran first hit / hits in 60s | Swords first hit / hits in 60s |
| --- | --- | --- |
| Original v443 | none / 0 | none / 0 |
| Eight-way pathing alone (intermediate) | 6.10s / 28 | 6.50s / 28 |
| Final v444 | 6.55s / 19 | 6.90s / 19 |

Baseline closest center distance stayed 3 tiles: it did **not** reach legitimate melee range. Cardinal BFS's deterministic lateral-first route to the changing enemy-center tile repeatedly postponed cross-lane progress. This was navigation failure in the reproduced case, not a broken damage/cooldown gate. Eight-way movement eliminated that zero-hit trap, but was not treated as the whole investigation. Final behavior deliberately seeks an attack position rather than maximizing hits in this one patrol fixture. Do not interpret these counts as a DPS/balance guarantee or claim the final pursuit is faster than the intermediate stage.

Bran range 1.5, max speed 1.3; swords range 1.45, max speed 1.16; Scout march maximum 1.247, unchanged across builds. Both final archetypes hit in all five scenarios (see raw JSON). A faster enemy can still escape on an open route, covered separately by regression tests.

## Fix and safeguards

`03` / `manualTargetRoute` enumerates reachable unblocked firing tiles inside actual range, nearest approach first with deterministic ties. Prefer a 0.12-tile inner margin; fall back to legal edge tiles where terrain requires. `pursueTacticalTarget` retains a settled position until actual range is lost, avoiding repeated move/stop churn from small motion. The combat loop's strict distance/timer gates are unchanged; movement tolerance never permits out-of-range hits. Tests instrument actual damage callbacks and assert legal hit distance.

An existing valid route is not replaced more often than 0.25s when the target changes tile; same-tile goals keep it. Empty or newly invalid bound routes may replan immediately. A moving enemy's transient attack-position goal sets host-private `rollingGoal`, suppressing only the marcher's final-waypoint stopping cap. Acceleration, turn preparation, maximum speed, turn exceptions and braking rates remain unchanged. Returning to fixed destination/anchor clears rollingGoal and keeps normal final braking. Defensive automatic routes continue checking every waypoint/target/squad center against the fixed boundary; direct manual targets retain their approved exception.

The enemy center is measured in the same XZ tile coordinates as before. Existing combat facing, attack wind-up and cooldown code were inspected; no failure there was needed to reproduce the zero-hit case, so they were not changed. Neutral stops on target loss; Attack-Move/Defense resume their captured destination/anchor. The actual patrol remains enabled and unchanged.

## Directional animation root cause

Old soldier bob used `sin(t*11 + x*17 + z*11)` while walking. World-position terms change with travel direction, cancelling part of temporal phase in some directions and accelerating it in others. Orthographic camera projection made this visible as upper-direction gliding. It was unrelated to a directional speed statistic.

Viewer-local `walkingVisual` now accumulates actual displayed XZ distance ×8 radians/tile; soldier bob keeps the existing 0.018 amplitude with fixed member phase offsets. It does not advance while stationary/turning and ignores large snapshot corrections. Idle 0.004 breathing remains distinct from walking. Existing silhouettes, member offsets, lunge and turn-hop rendering remain. Actual soldier mesh tests measure consistent vertical amplitude across all eight directions for Bran and swords; other archetypes are checked for finite poses. Browser screenshots show real rendering, not proof of physical Android cadence.

## Limits

No universal moving-target interception guarantee is made. Large battles/performance, physical Android animation and live WebRTC interpolation need playtesting. Existing formation member offsets and dynamic unit overlap rules are preserved; this update does not add individual-agent collision avoidance.
