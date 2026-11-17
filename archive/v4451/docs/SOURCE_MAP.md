> **Current release: v4.41.** Start at [START_HERE_v441.md](START_HERE_v441.md) and [AI_HANDOFF_v441.md](AI_HANDOFF_v441.md). The following is retained history. F4 reward descriptions are corrected; 226 tests (212 existing + 14 new). Protocol 438 / wire 10 remain unchanged. v440 movement correction still requires real WebRTC and Android verification.

> **Current release: v4.40.** Read [START_HERE_v440.md](START_HERE_v440.md) and [AI_HANDOFF_v440.md](AI_HANDOFF_v440.md). The following material is retained history. F3 is now fixed; F4 remains open. Current tests: 212 (202 existing + 10 new). Protocol 438, wire 10 and app ID v438 are unchanged.

> **Current release: v4.39 controlled maintenance (2026-11-09).** Start at [START_HERE_v439.md](START_HERE_v439.md). The text below is retained historical reference and may describe obsolete build names, counts, protocols, controls, or archive paths. Current source is `src/`; build with `python build.py`, verify with `python tools/verify.py`. There are 202 tests (200 existing + 2 new); protocol 438 / wire 10 / app ID v438 are deliberately unchanged. Only audit F1/F2 are fixed; F3/F4 remain open.

## v4.22 additions
- `src/index.template.html` / `src/styles.css`: `#mainMenu .menuMinimal` title and subtitle.
- `03_pathfinding_ai_and_combat.part`: cast-position capture in `queueTerrainImpact` and `queueSkillArea`, shared `impactOrigin` helper, consumption in `impactTileTime` and `skillAreaTiles`.
- `04_world_camera_and_rendering.part`: the pre-impact flash / slash projection uses `impactOrigin` instead of event mutable x/z.
- `tools/regression.test.mjs`: menu retention and move-after-cast placement tests.

## v4.19 source map (read this first)

Source now has **nine** ordered `src/engine/*.part` slices; build.py concatenates into one `game3d.mjs`, **not separate runtime modules**. Added `07b_training_ground.part` after `07_run_controller_and_encounters.part`, before `08_game_loop_and_boot.part`. This isolates local training lifecycle, unit spawner and passive/invulnerable dummy controls. Flat map overrides in 02, combat guard in 03, terrain rendering in 04, HUD/placement interaction in 05, panel markup/styles in `src/index.template.html`/`src/styles.css`. `docs/TRAINING_GROUND.md` provides the rules and extension points; all normal P2P state stays unchanged.

## v4.18 staged skill impact map

- `03_pathfinding_ai_and_combat.part`: cast-confirmed `queueTerrainImpact`, constants defining flash/slash/press, `impactTileTime` giving 13-cell Manhattan rings or left→right delays, `tileCompressionAt` bounded firm downward press + soft return. `strikeEnemies` records a skill pose without showing the old immediate slash streak. Damage remains at cast time.
- `04_world_camera_and_rendering.part`: `renderSkillTimelineFx` draws upward streaks and a 0.30s projected slash or circular line before terrain presses; `drawTerrain` applies only visual compression.
- `02` transient event state, `06` existing peer `terrainImpacts` snapshot array, `07` encounter clean-up unchanged. `tools/regression.test.mjs` tests all three beats and 13-cell diamond.
- `docs/TERRAIN_COMPRESSION.md` is the authoritative effect contract.

## v4.17 terrain compression addition

- `src/engine/03_pathfinding_ai_and_combat.part`: `queueTerrainImpact()` data registration from successful skill casts; `impactTileTime()` calculates cast-time directional LEFT→RIGHT / radial per-cell delays; `tileCompressionAt()` returns bounded cosmetic downward displacement. Skill damage unchanged.
- `src/engine/04_world_camera_and_rendering.part`: `drawTerrain()` uses temporary visual column height; squad/enemy meshes visually dip, without changing physics.
- `src/engine/06_multiplayer_transport_and_sync.part`: cosmetic `terrainImpacts` snapshot array; no protocol bump.
- `src/engine/07_run_controller_and_encounters.part`: clear effects between encounters.
- `docs/TERRAIN_COMPRESSION.md`: full extension/QA specification.

## v4.16 one-shot camera center

- `04_world_camera_and_rendering.part`: `cameraCenter`, `centerCameraOnSquad`, `cancelCameraCenter`, integrated `stepCameraFollow`; manual operations cancel in-flight camera centering.
- `05_ui_input_and_screen_flow.part`: `activateUnitSelection`, per-source double activation, card + regiment-half wiring and key shortcuts; hero faces select only.
- `08_game_loop_and_boot.part`: existing camera presentation loop plus dev introspection, no wire changes.
- See `docs/CAMERA_RECENTER.md`.

## v4.15 Camera Follow Source Map

- `04_world_camera_and_rendering.part`: `cameraFollow`, `cameraFollowTarget`, `toggleCameraFollow`, `stopCameraFollow`, `stepCameraFollow`; presentation-only smoothing, snapshot/restore, camera target, cancel-on-pan. `zoomCameraAt` allows refining close zoom; `resetCameraView` disables follow.
- `05_ui_input_and_screen_flow.part`: F/Shift+F keyboard conflict resolution, follow camera dock button, fourth skill labels.
- `08_game_loop_and_boot.part`: call `stepCameraFollow(dt)` after guest/host simulation and before render, so guests track interpolated unit positions.
- `src/index.template.html` and `src/styles.css`: follow button, footer shortcut hint and active state.
- `tools/regression.test.mjs`: actual camera state smoothing, automatic movement tracking, exact view restore, owner/death guards, F/Shift+F, no network state.
- **No changes** to `03` movement combat, `06` protocol/wire packets, or `07` run persistence.

## v4.14 Source Map — New Build-Time Part

`src/engine/07_run_controller_and_encounters.part`: `RUN_SCHEMA_VERSION`, encounter registry, objective handlers, run itinerary, persistent squad allowlist, checkpoint capture/restore, intermission and continue/finish lifecycle. Boot loop moved to `src/engine/08_game_loop_and_boot.part`; `build.py` requires **eight** sorted parts. Both releases still share one lexical runtime scope. `02` creates run on draft, advances after final shop; `03` uses objective hooks; `05` displays intermission and ready; `06` sends guest-safe metadata with PROTOCOL **414** and wireVersion **6**; `04` fixes 5 distinct regiment models. See `RUN_CONTROLLER.md`. Earlier sections below are historical.

# Source map and code-navigation index

**Important:** Original v4.4 engine uses one IIFE; `.part` files are *non-independent source slices*. `build.py` concatenates in file order to reproduce `game3d.mjs` byte-for-byte. The line ranges below match the archived `game3d.mjs` and rebuilt `dist/game3d.mjs` for the v4.5 source rebuild; the v4.6 source now has shifted line ranges. Recalculate after further edits.

| Part | v4.4 lines | Important code symbols |
| --- | ---: | --- |
| `01_scene_assets_and_unit_meshes.part` | 1–333 | `THREE` import, `scene`, `renderer`, `camera`, `materialFor`, `paintedBlockMaterials`, `mesh`, `lathe`, `plumbobMesh`, `draw`, `dynamicPools` |
| `02_terrain_state_draft_and_shop.part` | 334–455 | `W`, `H`, `obstacles`, `heights`, `blocked`, `fieldSlotLabel`, `regimentHalfForKey`, `shouldDrawOwnedPath`, `form`, `specs`, `MAX_WAVES`, `net`, `state`, `makeState`, `recruit`, `startDraft`, `beginWave`, `enterShop`, `draftPick`, `processShop` |
| `03_pathfinding_ai_and_combat.part` | 456–617 | `pf`, `move`, `action`, `startSoloWithAI`, `aiShop`, `aiTacticalThink`, `skill`, `action`, `sendGuestCommand`, `applyAction`, `update`, `end` |
| `04_world_camera_and_rendering.part` | 618–1053 | `resize`, `project`, `pickTile`, `drawTerrain`, `soldier`, `drawSquad`, `drawEnemy`, `drawOwnedPaths`, `drawFieldSlotLabels`, `renderVectorFX`, `render` |
| `05_ui_input_and_screen_flow.part` | 1054–1229 | `makeCards`, `setSelected`, `syncHUD`, `setupHold`, `commandAt`, `renderFlow`, UI button handlers and keyboard/pointer handlers |
| `06_multiplayer_transport_and_sync.part` | 1230–1589 | `APP_ID`, `PROTOCOL`, `loadP2P`, `configureActions`, `packState`, `useGuestState`, `updateGuestPresentation`, `room`, `leaveLocal`, `sendSnapshot` |
| `07_game_loop_and_boot.part` | 1590–1642 | `frame`, `window.__VEILWARDS_DEV__`, initialization, solo mode guard |

## Mutation and feature safety map

**Adding a hero:** update `specs`, draft/recruit options, `skill()`, regular `update()` attacks, `drawSquad()/soldier()` if appearance changes, `makeCards()/renderFlow()` UI. Consider multiplayer serialization keys `SQUAD_WIRE_KEYS`, AI, and balance. Add regression tests in `QA_CHECKLIST.md`.

**Adding a stage or height variation:** update `W/H`, heights and `obstacles`, `blocked`, `pf`, `spawnPoint`, `spawn`/beacon coordinates, `pickTile`, geometry terrain, shadows, HUD camera bounds, network state representation. Avoid changing just the renderer: AI, routing and enemy targeting assume stable coordinates.

**Adding upgrades:** update `processShop()`, `recruit()` defaults and `update()`/`skill()` consumers, `renderFlow()` shop UI, snapshot serialization of new unit fields, and bot spending rules.

**Multiplayer:** authoritative validation in `configureActions` with user owner mapping; compact wire state in `packState` and hydration in `useGuestState`; interpolation in `updateGuestPresentation`; peer lifecycle in `room`/`leaveLocal`. Change both host and guest versioning together. Do not assume Trystero signaling always yields a direct P2P connection.

**New UI/HUD controls:** HTML IDs live in `src/index.template.html`, CSS lives in `src/styles.css`, event handling in UI part. After adding an element referenced by `$('id')`, verify IDs exist and touch actions still work. The static verifier checks most literal `$('id')` references.

## Dev-only browser inspection

The original code exposes `window.__VEILWARDS_DEV__` with `read()`, `project`, `select(id)`, `draft(choice)`, `purchase(purchase)`, `command(id, action)`, `difficulty(wave, players)`, `p2p()`, `viewerPalette()`, and renderer metadata. Use only for local debugging, not as a stable public API or a save file format.

## Source organization next step

Replace concatenated slices with small **proper ES modules** only once state/renderer/network dependencies have well-defined injected interfaces. First extract a pure rules module (wave scaling and constants) with automated tests; then pathfinding/terrain, then AI, then combat/update, then renderer and UI; leave net wire compatibility covered by integration tests. See `ROADMAP.md`.

## v4.6 additional features to preserve

- `inCrystalHealZone`, `healFromCrystal` (part 02) gate the host combat update (part 03). Never heal in guest interpolation to prevent drift. The crystal's position/radius must change together in renderer and gameplay if map generation alters them.
- `drawCrystalHealingZone`, `tintGroundTile`, `drawOwnedPaths` (part 04) share the FX layer. Tinted destinations and routes must always consult `shouldDrawOwnedPath` to preserve privacy.
- The post-wave shop's second offer is a guaranteed `healer` hero + squad. Do not put a zero-damage healer into a one-unit opening draft unless a companion combat unit is also guaranteed.

## v4.5 viewer-only UI rules

- `localMoveTargets` lives in part 02 but **must not** be serialized or exposed through P2P. Only local command issuing populates it; local hold, reset, draft restart or guest rejection clears relevant entries.
- `drawOwnedPaths` in part 04 always consults `shouldDrawOwnedPath`, which validates `owner === net.slot`. Do not remove this permission filter when modifying FX.
- `fieldSlotLabel` derives stable slot positions from `slotAssignments(s.owner)`; both regiment halves share a single deployment slot.
- `regimentHalfForKey` maps contextual Q/E to existing Alpha/Bravo; heroes retain skill keys through UI branching.
- Run `node --test tools/regression.test.mjs` and `python tools/verify.py` after any of these changes.

## v4.7 changes by part

- **02:** `MARCH_PROFILES`, `marchMaxSpeed`; squad creation includes motion/facing fields.
- **03:** turning, acceleration, braking, fast combat facing, and archer strike lifetime.
- **04:** independent formation station interpolation, rear/front corrections, turn hop, parabolic bow FX.
- **06:** v47 network identity and v3 wire schema, guest march prediction and interpolation.
- **07 / HTML template:** v4.7 labels.
- **tools/regression.test.mjs:** movement, combat reactions, formation reversals, projectile arc and wire schema tests.

## v4.8 enemy march and overlays

- `02_terrain_state_draft_and_shop.part`: `ENEMY_MARCH_PROFILES`, `enemyMarchProfile`, `enemyMarchMaxSpeed`.
- `03_pathfinding_ai_and_combat.part`: shared `stepMarchRoute` used by `stepSquadMovement` and `travel`; enemy target update, turn, accelerated travel, and rapid combat facing.
- `04_world_camera_and_rendering.part`: `drawEnemyPaths` public faint route preview, enemy walking animation based on velocity.
- `06_multiplayer_transport_and_sync.part`: enemy momentum/turn fields in compact snapshots and guest interpolation, P2P wire v4/protocol 48.
- `tools/regression.test.mjs`: enemy pace, visible route clutter/visibility, and enemy wire tests.

## v4.9 changes by source section

- **02**: squad `stanceFrom`, `stanceStart`, `stanceProgress`, and `stanceDuration` fields initialized in `recruit`.
- **03**: `change` begins new stance animation from current interpolated member offsets, `stepStanceTransition` advances it host-side (stats still apply instantly).
- **04**: `stanceMemberProgress`, `stanceLocalOffset`, revised `formationMemberOffset`, and per-member `turnHopHeight` animate staggered exchange. `enemyPreviewRoute` predicts up to six public waypoint tiles; `drawEnemyPaths` becomes more readable. `drawSquad` removes always-on regiment disk; `drawOwnedPaths` tints only selected destination.
- **06**: stanza animation fields synchronized through wire v5, PROTOCOL 49 with guest-side progression and separate room app ID.
- **tools**: six new regression cases, 28 total; `verify.py` checks v4.8 archived checksum and v4.9 release.

## v4.10 changes by source section

- `02_terrain_state_draft_and_shop.part`: `fieldSlotLabel()` shows Q/E suffixes for regiment halves.
- `05_ui_input_and_screen_flow.part`: projected soldier and hero silhouette picking (`squadHitScore`, `findSquad`) and badge hit areas; pointerdown-captured selection prevents movement misfires. `commandAt` preserves forced ground move.
- `06_multiplayer_transport_and_sync.part`: room app ID / protocol bumped to v4.10; wire schema unchanged.
- `tools/regression.test.mjs`: 5 added selection and input tests (33 total); `tools/verify.py` checks v4.9 backup and current release checksums.

## v4.11 source changes

- `05_ui_input_and_screen_flow.part`: `bodyPickEllipse`, `squadHitScore` now use animated, projected torso ellipses rather than full-figure capsules / slot-badge hit targets. Pointerdown unit locking and movement logic remain unchanged.
- `tools/regression.test.mjs`: three additional regression tests for overlapping spear-tip projection, elevated weapon exclusion, and mouse/touch tolerance.
- `06_multiplayer_transport_and_sync.part`: **no change** (same protocol 410, wire version 5).

## v4.12.2 outline implementation

- `01_scene_assets_and_unit_meshes.part`: selected mask materials, reusable mask mesh pool, offscreen target, edge-only shader, and compositor. No enlarging selected body meshes.
- `04_world_camera_and_rendering.part`: collect selected squad's body/head/helmet parts (only if owned) and composite following the main Three.js render. Enemy outline suppressed.
- `tools/regression.test.mjs`: tests for unchanged mask mesh scale and edge-only/owner-only compositing. Actual browser capture pending.

## v4.13 camera/world additions

- `02_terrain_state_draft_and_shop.part` owns `W=19`, `H=15`, `MAP_CENTER`, `CRYSTAL_TILE`, obstacle rows and friendly deployment anchors.
- `03_pathfinding_ai_and_combat.part` uses the shared center for attack targets and allied AI rally.
- `04_world_camera_and_rendering.part` owns local `cameraRig`, cursor-anchored `zoomCameraAt`, `cameraScreenGround`, pan/orbit/reset, resize and world projections. `05_ui_input_and_screen_flow.part` maps mouse/touch/keyboard/buttons to those camera functions while preserving unit tap and right-click orders.
- The expanded grid and APP_ID/PROTOCOL 413 must be updated together for any future stage topology change unless a versioned map descriptor is synchronized explicitly.
