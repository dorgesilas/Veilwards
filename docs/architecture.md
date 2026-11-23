# Source map

Veilwards runs as vanilla JavaScript with Three.js. The build concatenates these thirteen engine parts in order into a single lexical scope. Use `src/index.template.html` for markup, `src/styles.css` for styles, and `src/p2p_transport.mjs` for the online transport bridge.

| Order | File under `src/engine/` | Responsibility |
|---|---|---|
| 1 | `01_scene_assets_and_unit_meshes.part` | WebGL scene, assets, unit meshes |
| 2 | `02_terrain_state_draft_and_shop.part` | Terrain, state, squads, tactical configuration, draft and shop |
| 3 | `03_pathfinding_ai_and_combat.part` | Movement, AI, authoritative combat, recovery events, commands |
| 4 | `03a_combat_effects_and_upgrade_registry.part` | Effects, action ledger, upgrade definitions, diagnostic recorder |
| 5 | `03b_hero_focus.part` | Directional input, transient Focus sessions, target and aim intent |
| 6 | `04_world_camera_and_rendering.part` | Camera, scene rendering, battlefield overlays |
| 7 | `05_ui_input_and_screen_flow.part` | HUD, touch and pointer input, commands, menus |
| 8 | `06_multiplayer_transport_and_sync.part` | Room and peer events, command acknowledgments, snapshots, reconnect |
| 9 | `07_run_controller_and_encounters.part` | Expedition and stage transitions, checkpoint persistence and restoration |
| 10 | `07b_training_ground.part` | Training scenarios, controls and reset |
| 11 | `07c_benchmark_capture.part` | Opt-in performance capture and counters |
| 12 | `07d_benchmark_scenarios.part` | Benchmark scenarios, presets and developer controls |
| 13 | `08_game_loop_and_boot.part` | Frame loop, HUD refresh, boot and diagnostics |

Solo inlines the engine and CSS and sets the Solo build flag before boot. Multiplayer uses `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at the ZIP root. Both use the pinned Three.js 0.180.0 module. The online build dynamically loads Trystero 0.26.0 when needed.

Solo and the multiplayer host resolve gameplay. Guests send input and predict presentation while host snapshots and acknowledgments remain authoritative. Viewer selection and persistent control groups are local. Compatibility is protocol **438**, wire version **10**, and run checkpoint schema **2**, with legacy checkpoint restore coverage.

The current suite runs actual engine functions in a simulated browser host and verifies selected generated output. [Lifecycle timing](contracts/lifecycle-timing.md) specifies update boundaries, simultaneous events, grace, and Last Stand. Use [gameplay decisions](contracts/README.md) for numerical and historical rules.
