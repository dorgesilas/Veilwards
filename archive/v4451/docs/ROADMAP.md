## CURRENT PHASE 2 — v4.35 follow-up

- v4.34 shipped Lone Hero Damage Training, Wren Piercing Strike and Regiment Inspired Strike; v4.35 repairs Training Ground log UI and records the playtest findings.
- Expand **non-Ascension** progression/upgrades in small batches from the existing datapool.
- Advanced RTS controls (manual attack targeting, attack-move, cross-card multi-select and paired Regiment commands) recorded for later Phase 2 design: `docs/DEFERRED_ADVANCED_RTS_CONTROLS.md`.
- Numeric Piercing Strike damage review awaits gameplay data; current user playtest reports effect works.
- **Do not** move to performance/shadow overhaul until non-Ascension systems are completed, barring blocking failures. Ascension starts after the performance phase.

- **Future progression:** Keep Upgrade (incremental stats/mutations) distinct from Promote/Uprank (new skills at increased capacity). Add upgrade/reward variety after testing compact hotkey policy; consider manual roster order later only with explicit persisted and synchronized order field.

## v4.19 milestone

Training Ground mode is now a local-only lab for iterative unit and visual design. Potential future lab additions (NOT yet built): scenario save/load, damage meters, editable AI behaviors and cooldown reset, hitbox overlays, pause/step-frame, recorded combat replays. None are required to extend the current Run Controller or node-map plans. See `docs/TRAINING_GROUND.md`.

## v4.14 milestone — Run Controller foundation shipped

The in-memory two-encounter lifecycle, stable squad checkpoint, guest-safe run metadata and objective/encounter extension seams now exist. **Not completed:** durable save/load, map switching, nodes, voting, escorts or sieges. Recommended next small increments: (1) real-device verification of transition and 5-model regiments, (2) stage/map descriptor factory decoupling global terrain, (3) persistent upgrade/relic schema tests, (4) node-map + owner-authoritative voting, (5) additional encounter objectives. Avoid implementing all of these as one release. See `docs/RUN_CONTROLLER.md`.

# Recommended modernization roadmap

**Goal:** turn v4.8 into a growing, recoverable, maintainable browser game without breaking the released solo/co-op formats.

## Stage 0 — complete (this recovery kit)

- Recover authentic v4.4 shared-source files, both releases and the preview.
- Preserve original bytes, document design/data flows/risks.
- Divide the original long engine into seven *build-time* source sections and separate CSS/template while retaining original runtime JS.
- Verify that outputs match original baseline at byte/content level. No gameplay change.

## Stage 1 — tests and source governance (in progress: 22 tests shipped through v4.8)

- Create a Git repository with tagged `v4.4-original` and tagged `v4.4-documented` states; commit source, docs and build scripts, not only generated releases.
- **Done in v4.5:** initial nine actual-source tests for pathfinding, owner checks, unit badges, key selection, wave formula, slots and wire packing. **Also done through v4.7:** +13 additional regressions (22 total) for healer, crystal zone, movement feel, formation maneuvers, combat turn and projectile arcs. **Next:** deeper wave-end and four-peer behavior, true browser smoke tests for DOM/input and solo wave transitions.
- Add `VERSION`, `protocolVersion`, and compatibility policies instead of manual labels embedded in multiple places.
- Introduce CI to build both editions and attach preview provenance to releases.

## Stage 2 — actual runtime module refactor (incremental)

| Order | Proposed module | Boundary/contract |
| --- | --- | --- |
| 1 | `rules.mjs` | constants, archetypes, formations, wave count formula, pure validation |
| 2 | `world.mjs` | world size, tile contents, pathfinding, blocking, maps/spawns as data |
| 3 | `state.mjs` and `progression.mjs` | state factory, draft/shop/recruit/upgrade, explicit mutation API |
| 4 | `combat.mjs` and `ai.mjs` | combat tick, effects as events; AI commands through validated same action interface |
| 5 | `renderer.mjs` | Three.js meshes, transforms and FX, no simulation authority |
| 6 | `input.mjs` and `ui.mjs` | input commands and reactive HUD, no direct scene ownership |
| 7 | `network.mjs` | typed/well-documented wire schema, host/guest sync, prediction |

Remove cross-dependencies one module at a time. Keep a shared orchestrator and build script to retain the **single solo HTML + multiplayer ZIP** requirement. After each extraction, compare behavior on both releases; module separation alone is not a feature.

## Stage 3 — new gameplay content

- Move heroes, enemies, regiments, abilities and upgrades to data definitions/registries.
- Add more stages and upgraded/different waves through a stage descriptor: tile map, spawn points, beacon coordinates, enemy schedule, rewards, lighting/visual theme.
- Keep AI and multiplayer serializable state aligned with the new content registry.
- Add seed-based reproducibility, run log and optional save/resume after state shape stabilizes.

## Stage 4 — terrain experimentation

1. **First**: data-driven grid variants and deterministic obstacles (current renderer/simulation model).
2. **Then**: procedural map generation with connectivity/spawn validation and camera/light updates; host broadcasts map seed or authoritative map.
3. **Later**: moderate height variation and safe slopes; ensure passability and movement visual match.
4. **Last/optional**: full dynamic displacement/deformable terrain (considerable additional renderer, terrain rebuild, collision/pathfinding, net replication and mobile cost).

Do not combine procedural generation with a deep netcode/renderer rewrite in one release. Keep one verified change domain per build.

## v4.13 completed: first larger authored arena and camera controller

- 19×15 map, centered crystal and authored obstacles, clamped local pan/zoom/orbit with keyboard and touch support.
- Next: browser/mobile benchmark and larger-map wave pacing; then data-driven stage descriptions. Procedural generation and save/load are separate future tasks.
