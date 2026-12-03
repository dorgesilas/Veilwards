# VEILWARDS — OBJ-01 Integration, Sun-Shadow & Stage-Pacer Handoff Guide

**Branch:** `feature/objective-mechanics` (Draft PR #18 → `dev/optimization-foundations`)  
**Authoritative Baseline:** `dev/optimization-foundations` @ `8cfd0788d02904d46d4880b810a8efffb1d9e84a` (v4.49 official release `1a921831b31d97bab57a8a6459e53b3774729487`)  
**Frozen Runtime Source Tree (`:src`):** `87bde0a4b3d9333a143c5d773731877844c0c3fe`  
**Audience:** Integration & Release Management II, Enemy Generation / Stage Pacer team, and future Capture the Flag (CTF) implementers.

---

## 1. Runtime Freeze Guarantee

Runtime code under `src/` is **frozen** for OBJ-01A–01D review:
- **Zero enemy-stat, enemy-generation, or stage-pacer rewrites** (`spawn()` stats and OBJ-01 enemy counts remain intact: `8` enemies in Territorial Assault, `2` assigned defenders per site = `10` total in Site Clearance).
- **Zero protocol, wire, or checkpoint schema migrations:** `PROTOCOL = 438`, `wireVersion = 10`, `SQUAD_WIRE_KEYS` (44 keys), `ENEMY_WIRE_KEYS`, `RUN_SCHEMA_VERSION = 2`, `DEFAULT_RUN_ITINERARY`, and `BUILD_ID = "v4.49"` are unchanged.
- **Zero changes to Part 01 (`01_scene_assets_and_unit_meshes.part`), Part 03a, Part 03b, Part 04a–04b, Part 07b–07f, or Part 08.**
- **Zero speculative CTF mechanics** (Section 12 boundary preserved).

---

## 2. Shared-File Merge & Conflict Checklist

Every Point Control subsystem lives in one isolated module (`src/engine/07a_point_control_objectives.part`). Merging `feature/objective-mechanics` into `dev/optimization-foundations` touches only **10 small guarded hooks** across shared files:

| Shared File | Hook / Change | Conflict Risk | Outpost 07 (`19×15`) Impact |
|---|---|---|---|
| `build.py` | Adds `"07a_point_control_objectives.part"` to `ENGINE_ORDER` between `07` and `07b`. | Very Low | None; existing 17 parts keep exact order. |
| `src/engine/02_terrain_state_draft_and_shop.part` | Preserves `OUTPOST_07_*` defaults; switches `activeMapId`, `W`, `H`, `MAP_CENTER`, `CRYSTAL_TILE`, `obstacles`, `heights` to `let`; adds `pointControl: null` in `makeState()`; calls `cleanupPointControl()` in `reset()` and `startDraft()`. | Low | Zero; default values and reset paths equal Outpost 07. |
| `src/engine/03_pathfinding_ai_and_combat.part` | Guarded `if (state.pointControl ...)` hooks in `updateCombatInterval()` (`pointControlEnemyStep`, `updatePointControl`) and `end(win)` (`pointControlEndCopy`). | Very Low | Zero; never executed when `state.pointControl` is `null`. |
| `src/engine/04_world_camera_and_rendering.part` | 1) `syncPointControlSunShadow()` at end of `updateCameraPose()`; 2) viewer-local `centerCameraOnTile(x, z)`; 3) `terrainRenderLayouts` keyed by `${activeMapId}:${training?1:0}`; 4) guarded `drawPointControlMeshes()` in `drawTerrain()`; 5) guarded `drawPointControlOverlay(scale)` in `renderVectorFX()`; 6) guarded `drawPointControlDormantEnemies(state.time)` in `render()`. | Low | Zero; all hooks no-op on Outpost 07 (`≤ 35×35` & `!state.pointControl`). |
| `src/engine/05_ui_input_and_screen_flow.part` | Guarded `syncPointControlHUD()` in `syncBattlefieldHUD()`, guarded `renderPointControlFlow()` in `renderFlow()`, and `#pointControlSetup` visibility check on `start.hidden`. | Very Low | Zero; `#objectiveTracker` & `#pointControlSetup` stay hidden. |
| `src/engine/06_multiplayer_transport_and_sync.part` | Additive `pointControl` snapshot key emitted in `packState()` **only** when `state.pointControl` is truthy; guarded `syncPointControlGuestMap(state)` in `useGuestState()`. | Very Low | Zero; Outpost 07 snapshots emit identical keys. |
| `src/engine/07_run_controller_and_encounters.part` | Registers `exp-pc-territorial-assault` (`ta-41x21`) and `exp-pc-site-clearance` (`sc-55x25`) in `ENCOUNTER_REGISTRY`, non-failure-critical handlers in `ENCOUNTER_OBJECTIVES`, and `syncActiveStageMap(state)` in `restoreRunCheckpoint()`. | Very Low | Zero; `DEFAULT_RUN_ITINERARY` and `defend-beacon` untouched. |
| `src/index.template.html` & `src/styles.css` | Adds `#startPointControl`, hidden `#objectiveTracker` inside `.hudPanels`, hidden `#pointControlSetup` modal, and strictly scoped `.objectiveTracker` / `.pc*` CSS. | Low | Zero; existing DOM/CSS untouched. |

---

## 3. Sun-Shadow Camera Follow (`syncPointControlSunShadow`) — Merge Safety Notes

Because `sun.shadow.camera` in `01_scene_assets_and_unit_meshes.part` is a fixed `[-17.5, +17.5]` orthographic box (`35`-tile span) centered on `sun.target.position`:

1. **Why this hook exists:** On maps longer than `35` tiles (`ta-41x21` at `41×21` and `sc-55x25` at `55×25`), units near the far edges (`x > 35`) fall outside `±17.5` and lose cast shadows if `sun.target` stays fixed at `(0, 0, 0)`.
2. **Exact behavior (`src/engine/07a_point_control_objectives.part`):**
   - **When `W <= 35 && H <= 35`:** Does nothing (or resets `sun.target` back to `(0, 0, 0)` and `sun.position` to `(9, 15, -10)` if returning from a larger map). Every existing mode—Outpost 07 (`19×15`), Training Ground, Visual Showcase, Performance Lab, and legacy `27×21` / `35×23` maps—keeps the **exact v4.49 sun geometry and shadow texels**.
   - **When `W > 35 || H > 35`:** Anchors `sun.target.position` to `(cameraRig.x, 0, cameraRig.z)` snapped to `0.5`-tile increments (preventing shadow-texel crawl during smooth panning) and keeps `sun.position = target + (9, 15, -10)`.
   - **Zero Part 01 edits required:** If a future graphics pass changes `sun`'s default offset in Part 01, simply update `PC_DEFAULT_SUN_OFFSET` in `07a_point_control_objectives.part` to match.
   - **Verified in live WebGL (`tests/point-control.browser.mjs`):** Confirmed `sun.target.position.x > 15` when centering on `S5` `(50, 5)` on `sc-55x25` and exact restoration to `{target: [0, 0], pos: [9, 15, -10]}` on `#resetBtn` back to Outpost 07.

---

## 4. Dormant 3D Enemy Rendering — Merge Safety Notes

- `drawPointControlDormantEnemies(time)` in `07a_point_control_objectives.part` iterates `site.dormantEnemies` for dormant, uncleared Site Clearance sites and invokes the existing production `drawEnemy(d, time)` helper during `render()`.
- **Simulation isolation (`PC-15.1`):** Archived defenders are **never** pushed back into `state.enemies` until an eligible allied army enters `activationRadius` (`8.5` tiles). Targetability, AI, combat, capture contesting, and guest snapshots (`dormantEnemies` omitted from `packPointControlSnapshot`) are completely unaffected.
- **Note for future silhouette/enemy visual updates:** Because `drawPointControlDormantEnemies` calls `drawEnemy(d, time)` directly (no custom shaders or geometry), any future enemy model, appearance, or instancing upgrade automatically applies to dormant defenders as well.

---

## 5. Future Enemy Generator & Stage Pacer Extension Seam

When the Stage Pacer / Enemy Generator system is ready, it can replace the placeholder OBJ-01 rosters **without modifying capture math, dormancy rules, or rendering**:

1. **Map registration:** Call `registerPointControlMap({ id, width, height, crystalTile, obstacles, flatZones })` in `07a` (or from a future stage-data module loaded after `07a`).
   - **Non-overlap rule for Site Clearance:** Ensure every pair of sites satisfies `hypot(a.x - b.x, a.z - b.z) > a.activationRadius + b.activationRadius` (currently `≥ 17.49 > 17.0` on `sc-55x25`).
2. **Dynamic garrison injection:** `startPointControlScenario(scenarioId, options)` builds enemies through the standard `spawn({ kind, position })` pipeline. To plug in pacer-generated garrisons or enemy-stat scaling:
   - Extend `POINT_CONTROL_SCENARIOS[id].sites[].defenders` / `.enemies`, or accept `options.sites` / `options.enemies` overrides from the Stage Pacer when calling `startPointControlScenario`.
   - Site Clearance casualty & clearance tracking (`syncSiteClearanceCasualties`, `assignedEnemyIds`, `defeatedEnemyIds`) operates on **arbitrary defender counts per site** (`N` defenders, not hardcoded to `2`).
   - Dormancy archiving (`archiveDormantEnemy`) spreads `{ ...e }` so any future enemy stats/modifiers added by the Enemy Generator survive dormancy and reactivation automatically.
3. **Optional performance note for maps `> 55` tiles on low-end mobile:**
   - `pickTile(p)` in `04_world_camera_and_rendering.part` currently scans `W × H` tiles (`1,375` on `55×25`). If future maps exceed ~`2,000` tiles, bounding `pickTile` around `cameraScreenGround(p)` keeps hover/tap picking O(1) without changing click coordinates.

---

## 6. Post-Merge Verification Commands

After merging `feature/objective-mechanics` into an integration branch, run:

```bash
# 1. Deterministic build + full regression (1,122 tests) + benchmark (31 tests) + Batch 1 exact check
python3 verify.py

# 2. Live Chromium WebGL Point Control suite (3 tests: Territorial Assault, Site Clearance, Mobile/Hero Focus/Cleanup)
node --test tests/point-control.browser.mjs

# 3. OPT-04B terrain batching preservation
node --test tests/terrain-batching.browser.mjs

# 4. RES-01 Assist marker preservation
node --test --test-name-pattern="desktop battlefield marker|landscape touch taps|desktop drag" tests/rescue-assistance.browser.mjs
```
