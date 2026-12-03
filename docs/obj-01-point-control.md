# Veilwards OBJ-01 — Point Control Foundations (Experimental Candidate)

**Milestone:** OBJ-01A through OBJ-01D  
**Branch:** `feature/objective-mechanics`  
**Authoritative baseline:** `dev/optimization-foundations` @ `8cfd0788d02904d46d4880b810a8efffb1d9e84a` (v4.49 official release `1a921831b31d97bab57a8a6459e53b3774729487`)  
**Status:** Isolated experimental candidate for Independent Technical Verification and Integration Management review. **Not merged into production; not an official numbered Veilwards release.**

---

## 1. Objective Scenario Guide

### Accessing Experimental Point Control

1. Open the Solo HTML (`Veilwards_v4.49_Solo.html`) or served Multiplayer bundle (`index.html`).
2. On the Main Menu, click **⚑ Point Control (Exp)** (`#startPointControl`).
3. Choose a scenario:
   - **Territorial Assault (`exp-pc-territorial-assault`)**: `41 × 21` elongated battlefield (861 tiles), Recovery Crystal at `(3, 10)`, Optional Points **A** `(15, 4)` and **B** `(15, 16)` (10s @ 1×, 3.33s @ 3×), Mandatory Point **C** `(35, 10)` (30s @ 1×, 10s @ 3×), capture radius 3 tiles, 8 initial enemies (2 defenders per point + 1 dedicated recapture enemy per optional point). Capturing **C** immediately wins the stage.
   - **Site Clearance (`exp-pc-site-clearance`)**: `55 × 25` elongated battlefield (1,375 tiles), Recovery Crystal at `(3, 12)`, 5 required encounter sites (**S1–S5**, staggered with pairwise distance `≥ 17.49 > 2 × 8.5` so zero `8.5`-tile detection rings overlap, capture radius 3 tiles, 5s @ 1× / 1.67s @ 3×, defender pursuit limit 12 tiles, safe dormancy delay 2 seconds, 2 assigned defenders per site rendered in 3D while archived). Every site requires **both** friendly ownership and elimination of its assigned defenders to permanently clear. Clearing all 5 sites in any order wins the stage.
4. Recruit up to **4 slots** (or use quick presets: *4 Regiments*, *Lone Hero + 2 Warbands*, *Mixed 4-Slot*).
5. Optionally check **Record Point Control diagnostics (JSON export)** to capture a bounded `veilwards-point-control-observation/1.0` report (also toggleable mid-match from the `● Rec` / `■ Stop` / `↓ JSON` controls in the Objective Tracker).
6. Click **Begin scenario**.

### Controls & Objective Tracker (`PC-21`)

- Clicking/tapping any objective card in the top-right **⚑ OBJECTIVES / ⚑ SITES** tracker smoothly centers the camera on that objective without deselecting your army, changing control groups or armed tactical mode, or issuing any movement/attack command.
- Standard RTS selection, control groups, tactical modes (`Z/X/C`), formations (`Shift+Z/X/C`), Hero Focus (`F`), and mobile landscape enforcement operate normally.
- Clicking **↻ Menu** returns to the Main Menu and cleanly restores Outpost 07 (`19 × 15`) with zero residual objective state.

---

## 2. Isolated Module Structure & Shared-File Modification Justifications

All core Point Control capture math, map descriptors, Territorial Assault AI, Site Clearance encounter lifecycle, battlefield presentation helpers, objective tracker UI, setup modal, and opt-in diagnostic recorder live inside one isolated module:

- **`src/engine/07a_point_control_objectives.part`** *(new)*

### Minimal Shared-File Modifications

| File | Why necessary | Affected contract | Why stage-local is insufficient | Preservation of unrelated behavior | Regression checks establishing preservation |
|---|---|---|---|---|---|
| `build.py` | Register `07a_point_control_objectives.part` in `ENGINE_ORDER`. | Build determinism & part ordering. | `build.py` strictly validates `ENGINE_ORDER == set(src/engine/*.part)`. | Existing 17 engine parts remain in identical order. | `python3 build.py`, `python3 verify.py`. |
| `src/engine/02_terrain_state_draft_and_shop.part` | Make `W`, `H`, `MAP_CENTER`, `CRYSTAL_TILE`, `obstacles`, `heights` switchable (`let`) while preserving exact `OUTPOST_07_*` defaults; add `pointControl: null` to `makeState()`; call `cleanupPointControl()` in `reset()` and `startDraft()`. | Map geometry, state initialization, mode reset isolation. | Pathfinding (`pf`), terrain queries (`blocked`, `terrain`), camera bounds, and rendering read lexical `W`, `H`, `MAP_CENTER`, `CRYSTAL_TILE`, `obstacles`, `heights`. | Default values equal Outpost 07 (`19×15`, identical obstacle/height tables); `reset()` and `startDraft()` always restore Outpost 07. | All existing `regression.test.mjs` + `OBJ-01B AC-04` + `OBJ-01 Browser` mode-switch checks. |
| `src/engine/03_pathfinding_ai_and_combat.part` | Guarded delegation in `updateCombatInterval()` to `pointControlEnemyStep(e, dt)` and `updatePointControl(dt)`, plus custom `end(win)` summary copy when `state.pointControl` is active. | Simulation tick order, enemy AI, victory termination. | Point Control must advance on the authoritative simulation clock (`dt = recoveryStep * state.speed`) right after combat/deaths/lifecycle and prevent Point Control enemies from marching toward the non-critical recovery crystal. | All hooks are gated by `if (state.pointControl ...)`; Crystal Defense, Training Ground, combat math, and recovery precedence are completely untouched. | Full `regression.test.mjs` (including `CF Batch1`, `CF2A–2F`, `RES-01`) + exact `compare_batch1.mjs`. |
| `src/engine/04_world_camera_and_rendering.part` | Key `terrainRenderLayouts` by `${activeMapId}:${training?1:0}`; add viewer-local `centerCameraOnTile(x, z)`; guarded calls to `syncPointControlSunShadow()` in `updateCameraPose()`, `drawPointControlMeshes()` in `drawTerrain()`, `drawPointControlDormantEnemies(state.time)` in `render()`, and `drawPointControlOverlay(scale)` in `renderVectorFX()`. | OPT-04B terrain batching, directional shadows, camera ownership, production rendering. | Variable-size battlefields (>35 tiles) need camera-anchored directional shadows and per-map batched terrain layouts; dormant defenders and objective rings/pylons must render in the shared production scene/FX pass; tracker needs viewer-local camera centering. | Outpost 07 (`19×15`, `≤ 35`) keeps its exact cached batched layout and fixed `(9,15,-10) -> (0,0,0)` sun; mesh/overlay/dormant hooks are no-ops when `!state.pointControl`; zero Part 01 or renderer changes. | `tests/terrain-batching.browser.mjs` (1/1), `tests/point-control.browser.mjs` (3/3), `tests/visual-integration.browser.mjs` (6/7; Test 1 portrait 390×844 is blocked by v4.49 `#rotateDevice` identically on baseline), `tests/silhouette-instancing.browser.mjs` (Test 2/2 synthetic buffer lifecycle passes; Test 1 fails identically on baseline `8cfd0788`). |
| `src/engine/05_ui_input_and_screen_flow.part` | Guarded `syncPointControlHUD()` branch in `syncBattlefieldHUD()`, guarded `renderPointControlFlow()` call in `renderFlow()`, and `#pointControlSetup` visibility check for `#mainMenu`. | Responsive HUD and screen-flow state machine. | Point Control replaces Beacon/Wave HUD strings with objective status and toggles the `#pointControlSetup` / `#objectiveTracker` views cleanly. | Crystal Defense, Training Ground, Showcase, and Guest Room HUD paths are untouched; `#objectiveTracker` stays `hidden` outside Point Control. | `tests/responsive-ui.browser.mjs`, `main menu` regression check, `tests/point-control.browser.mjs`. |
| `src/engine/06_multiplayer_transport_and_sync.part` | Additive optional `pointControl` read-only snapshot field in `packState()` emitted **only** when `state.pointControl` is active; guarded `syncPointControlGuestMap(state)` in `useGuestState()`. | Wire compatibility (`PROTOCOL=438`, `wireVersion=10`, 44 squad wire keys) and Host authority. | Guests need read-only objective/map presentation state when viewing a host-authoritative Point Control session without simulating capture or mutating authority. | Zero extra keys emitted on Outpost 07 snapshots; `PROTOCOL`, `wireVersion`, `SQUAD_WIRE_KEYS`, and `ENEMY_WIRE_KEYS` remain 100% unchanged; host-only `dormantEnemies` are never transmitted. | Full `regression.test.mjs` network tests + `OBJ-01C AC-06`. |
| `src/engine/07_run_controller_and_encounters.part` | Register non-failure-critical `point-control-assault` and `point-control-clearance` handlers in `ENCOUNTER_OBJECTIVES`, experimental entries in `ENCOUNTER_REGISTRY`, and `syncActiveStageMap(state)` in `restoreRunCheckpoint()`. | Run Controller dispatch and CF2D checkpoint schema (`RUN_SCHEMA_VERSION=2`). | `activeObjective(s)` dispatches from `ENCOUNTER_OBJECTIVES`; restoring a live battlefield checkpoint on a custom map must restore the matching map layout. | `DEFAULT_RUN_ITINERARY` (`['outpost-07', 'outpost-07-return']`), `defend-beacon`, `PERSISTENT_SQUAD_FIELDS`, and `RUN_SCHEMA_VERSION=2` remain untouched. | `CF2D`, `CF2E`, `F-01`, and `OBJ-01C AC-06` tests. |
| `src/index.template.html` & `src/styles.css` | Add `#startPointControl` button, hidden `#objectiveTracker` inside `.hudPanels`, hidden `#pointControlSetup` modal, and strictly scoped CSS rules. | Responsive HUD layout & main menu preservation. | Tracker must live inside `.hudPanels` to obey container-query non-overlap across desktop and mobile landscape. | Existing DOM structure and CSS rules are untouched; Point Control elements are hidden outside Point Control. | `main menu` test, `tests/responsive-ui.browser.mjs`, `tests/point-control.browser.mjs`. |

---

## 3. Multiplayer ZIP & Authority Status

- **Solo HTML:** Fully supports experimental Territorial Assault and Site Clearance scenarios, 4-slot recruitment setup, interactive objective tracker, Hero Focus, and opt-in diagnostic JSON export.
- **Multiplayer ZIP:** Compiles cleanly from the identical `src/engine/` parts and preserves all v4.49 Outpost 07 multiplayer contracts (`PROTOCOL=438`, `wireVersion=10`, 44 squad wire keys, `RUN_SCHEMA_VERSION=2`). Host-authoritative additive `pointControl` snapshot presentation and multi-owner capture stacking (`3×` cap across player counts) are verified in software simulation (`OBJ-01C AC-06`). **Online multiplayer lobby stage-selection UI and live WebRTC multi-peer Point Control playtesting are intentionally NOT enabled pending Integration Management authorization.**

---

## 4. Capture the Flag (CTF) Architectural Readiness (Boundary Respected)

Per Section 12 of the OBJ-01 assignment, **zero speculative CTF flag-carrier, drop, pickup, delivery, or scoring mechanics were implemented.** The new architecture cleanly supports future approved CTF contracts through:

- Switchable stage map descriptors (`registerPointControlMap`, `applyStageMap`, `restoreDefaultStageMap`) and per-map batched terrain layout caching.
- Shared objective dispatch (`ENCOUNTER_OBJECTIVES`) and non-failure-critical objective integration with CF2D/CF2E recovery precedence.
- Isolated objective HUD presentation inside `.hudPanels` and viewer-local camera centering (`centerCameraOnTile`).
- Opt-in bounded diagnostic observation recording separate from Training Ground's `veilwards-combat-report/1.0`.
