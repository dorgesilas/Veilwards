## v4.21 — Skill 1 semantics corrected / cross-first ring, public cue held longer

`Sweeping Cut` (lone skill slot 1) actually damages enemies in a **Euclidean radius** all around the hero. It was mistakenly calling the directional `sweep` impact; v4.21 now uses `radial`, as does Vanguard `Roundhouse`. Their **visual** 13-cell footprint expands by Manhattan ring: center 1, four north/east/south/west cardinal neighbors as ring 2, then eight outer cells as ring 3. This is independent of hero facing, and it does not change gameplay damage radius.

The ground indicator that shows the **real** damaged tiles now has a prominent exterior-only outline. It starts at .43s and remains fully visible through cast age 1.21s; then disappears smoothly by 1.66s. Previous v4.18-era notes below documenting `Sweeping Cut` as left-to-right are historical and no longer describe this ability. `sweep` remains supported for future skills that truly attack in a facing-dependent direction. Build and regression tests preserve the difference between real AoE size and decorative compression area.

## v4.20 update (read before v4.18 values below)

Ground deformation lasts longer and travels more deliberately: `TERRAIN_PRESS_TIME=.155`, `TERRAIN_RELEASE_TIME=.87`, `TERRAIN_IMPACT_DURATION=2.10`; sweep spread maximum .42s, ring step .205s. Flash/.3s slash/.43s ripple start unchanged; damage immediate. A **separate**, brief `skillAreas` range overlay shows the actual Euclidean AoE damage tiles or single target tile, not the 13-cell compression diamond. Source/QA notes in `docs/BATTLEFIELD_CUES.md`. All v4.18 numbers below are historical, not current.

# Terrain compression and staged skill VFX — v4.18 (2026-11-04)

## Current contract
Successful AoE abilities are **gameplay-immediate, presentation-staged**:
1. **0.000–0.105 s:** narrow upward flash at the skill center.
2. **0.105–0.405 s:** a **0.300 s** luminous slash traveling caster LEFT → RIGHT, or a short expanding luminous circle for non-slash skills.
3. **From 0.430 s:** ground visually **depresses** and recoils, with per-tile start delays, rather than rising above its baseline.

Damage, attack cooldowns, knockback rules and enemy targeting still happen when `skill()` succeeds, at t=0. The *visual* timing does not delay damage, and normal basic attacks retain their existing strike VFX. A skill that whiffs, is cooling down, or lacks a target adds no impact. Flash/slash ground VFX are created only for attacks already using `queueTerrainImpact`, not all skills and not autoattacks.

## Requested area and directions
- **Sweeping Cut / Roundhouse:** the actual ability range is used to decide eligible cells. Determine left and right from `bodyHeading` (fallback `heading`) at cast time. The wave passes caster LEFT → RIGHT regardless of camera rotation. Visual slash stroke uses the same orientation.
- **Champion Whirl / Legendfall:** the user's pictured **diamond of thirteen tiles**, grouped by grid Manhattan distance, rather than a simultaneous 3x3 blast: `1` center; `2` four adjacent cardinal cells; `3` four diagonals plus four outer cardinal cells. The eight outer cells are exactly the 2nd Manhattan ring. Effects only press unblocked battlefield tiles; ability damage still uses its existing circular range, independent of these cosmetic rings.
- **Falling Blade:** a smaller center-first impact around its actual target, limited to the center and one cardinal ring (5 visual tiles).
- **`square9` extension point:** remains an exact future 3×3 helper (center, four cardinals, four diagonals). Its visual map intentionally differs from the 13-cell pictured diamond. There is still no new actual 3×3 skill.
- A future larger centered AoE can use `queueTerrainImpact(caster,'radial',radius,center)` to reuse the diamond look without implementing individual keyframes.

## Animation constants / tuning
All in `src/engine/03_pathfinding_ai_and_combat.part`:
`SKILL_FLASH_DURATION=.105`, `SKILL_SLASH_DURATION=.30`, `SKILL_RIPPLE_START=.43`, `TERRAIN_PRESS_TIME=.052`, `TERRAIN_RELEASE_TIME=.32`, `TERRAIN_IMPACT_DURATION=1.04`.

The visual compression strength is `min(.315,.245+radius*.023)` units per skill, with each tile weighted by ring. Compression is a firm downward eased press (`1-(1-t)^3`) then a stronger early recoil with gentle final return (`(1-t)^2.45`). Combined concurrent impacts are capped at **.42 map units**, and only **16 events** are kept. Start delays are `0, .105, .210` seconds for diamond rings and up to `.19` seconds across a directional sweep. Debris is not physically simulated. No camera shake is added, and large effects should eventually respect a user reduced-motion setting.

`src/engine/04_world_camera_and_rendering.part` draws the flash and 0.30s slash on the projected vector FX canvas using event timestamps. `drawTerrain()` lowers only the top of a rendered tile column, preserving its bottom at -1.2. Characters visually dip with the ground. **Nothing modifies** the `heights` array, `terrain()`, pathfinding, unit world positions, collision, HP, or run progression. No per-tile keyframe data or physics engine is required.

## Multiplayer, life cycle and integration
The host places `{x,z,heading,kind,radius,at,duration,depth}` in `state.terrainImpacts`; the existing compact host snapshot broadcasts it. Guests render the visual from `state.time` and the shared effect list, not from new authoritative simulation. First reception of a new impact locally retimes its *cosmetic* start to the guest presentation clock, preserving that local start across subsequent packets; this avoids a 0.105s flash being skipped because regular snapshots arrive about 260ms apart. Leaving a room clears these local start markers. Host timestamps, damage and authoritative state remain unchanged. `PROTOCOL=414` / `wireVersion=6` are unchanged. Very old clients ignore cosmetic events; effects could visually appear one snapshot late. Intermission/new encounters clear effects; stale events are removed by simulation update. Refer to `docs/RUN_CONTROLLER.md` before changing persistent state.

## QA
Automated: 83 source-level Node tests, including 13-cell footprint, phased VFX, facing-relative sweep, immediate damage, exact recovery, mobile cap, no terrain mutation, and no effect on failed skills.

Manual checks still needed: live browser GPU shader/occlusion interactions, Android FPS, legible 0.3s slash at normal camera zoom, paused/slowed game behavior, field edges and tall blocking columns, 4-player simultaneous casts, visual packet latency and reconnects. The visual is a cosmetic effect and can be made less intense via future user setting; don't conflate it with permanent terrain deformation.
