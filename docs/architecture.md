# Source map

Veilwards runs as vanilla JavaScript with Three.js. The build concatenates these engine parts in order into a single lexical scope. Use `src/index.template.html` for markup, `src/styles.css` for styles, and `src/p2p_transport.mjs` for the online transport bridge.

| Order | File under `src/engine/` | Responsibility |
|---|---|---|
| 1 | `01_scene_assets_and_unit_meshes.part` | WebGL scene, assets, unit meshes |
| 2 | `02_terrain_state_draft_and_shop.part` | Terrain, state, squads, tactical configuration, draft and shop |
| 3 | `03_pathfinding_ai_and_combat.part` | Movement, AI, authoritative combat, recovery events, commands |
| 4 | `03a_combat_effects_and_upgrade_registry.part` | Effects, action ledger, upgrade definitions, diagnostic recorder |
| 5 | `04_world_camera_and_rendering.part` | Camera, scene rendering, battlefield overlays |
| 5a | `04a_appearance_rendering.part` | Stable appearance materials, equipment geometry and standards |
| 5b | `04b_appearance_definitions.part` | Versioned appearance parsing, gameplay selection and renderer ownership |
| 6 | `05_ui_input_and_screen_flow.part` | HUD, touch and pointer input, commands, menus |
| 7 | `06_multiplayer_transport_and_sync.part` | Room and peer events, command acknowledgments, snapshots, reconnect |
| 8 | `07_run_controller_and_encounters.part` | Expedition and stage transitions, checkpoint persistence and restoration |
| 9 | `07b_training_ground.part` | Training scenarios, controls and reset |
| 10 | `07c_benchmark_capture.part` | Opt-in performance capture and counters |
| 11 | `07d_benchmark_scenarios.part` | Benchmark scenarios, presets and developer controls |
| 11a | `07e_visual_showcase.part` | Independent level, local movement and mode lifecycle |
| 11b | `07f_showcase_editors.part` | Showcase-only editing, presets and exchange |
| 12 | `08_game_loop_and_boot.part` | Frame loop, HUD refresh, boot and diagnostics |

Solo inlines the engine and CSS and sets the Solo build flag before boot. Multiplayer uses `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at the ZIP root. Both use the pinned Three.js 0.180.0 module. The online build dynamically loads Trystero 0.26.0 when needed.

Solo and the multiplayer host resolve gameplay. Guests send input and predict presentation while host snapshots and acknowledgments remain authoritative. Viewer selection and persistent control groups are local. Compatibility is protocol **438**, wire version **10**, and run checkpoint schema **2**, with legacy checkpoint restore coverage.

The current suite runs actual engine functions in a simulated browser host and verifies selected generated output. [Lifecycle timing](contracts/lifecycle-timing.md) specifies update boundaries, simultaneous events, grace, and Last Stand. Use [gameplay decisions](contracts/README.md) for numerical and historical rules.
