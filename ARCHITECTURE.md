# Current architecture — approved v4.45.1, Batch 1 and registered candidates

Authority: this root document, [CURRENT_STATE.md](CURRENT_STATE.md), and [RELEASE_INDEX.json](RELEASE_INDEX.json). This is the source map for the two frozen profiles and same-layout registered descendants, not a v4.41 description or a version delta. Paths below are relative to `versions/<profile>/`.

## Build and runtime boundaries

The game is vanilla JavaScript/Three.js, without an engine migration or bundler. Exactly **ten** `src/engine/*.part` files are concatenated into one lexical module scope in the order below. They are not ten independent ES modules; splitting/importing them would change their shared-state assumptions. Root `build.py --source <profile>` reads only the 13 allowlisted source inputs. M1.1 also supports explicit `--all` for the registered set. It injects `src/styles.css` into `src/index.template.html`, joins the engine, and copies `src/p2p_transport.mjs`.

The multiplayer ZIP has exactly three root entries: `index.html`, `game3d.mjs`, `p2p_transport.mjs`. Solo inlines CSS and the engine and sets `VEILWARDS_BUILD_MODE='solo'`; **it does not embed the transport module**. Solo still imports Three.js 0.180.0 from a CDN, so it is not a fully offline asset bundle. Online transport is the existing Trystero 0.26.0 bridge. M1 changes no imports or dependency versions.

## Exact source navigation

| Ordered engine input | Responsibility and useful stable symbols |
|---|---|
| `01_scene_assets_and_unit_meshes.part` | Three.js setup, scene assets, unit mesh construction and visual objects. |
| `02_terrain_state_draft_and_shop.part` | Terrain/configuration, `net`, `makeState`, `reset`, recruitment, draft/shop; `TACTICAL_CONFIG`; `MAX_CONTROL_GROUPS`; viewer selection/group reconciliation; `recruit`, `processShop`. Batch 1 adds `COMBAT_ATK_PROFILE` and preserves existing non-offensive rules. |
| `03_pathfinding_ai_and_combat.part` | Navigation, acceleration/turning, AI, skills and authoritative `update`; `applyAction`, `applyPlayerAction`, `sendGuestCommand`; `applyManualTarget`, `applyTacticalDestination`, `updateAssignedTacticalOrder`, `updateManualTargetOrder`. Batch 1 power evaluation and `captureOffense` live here. |
| `03a_combat_effects_and_upgrade_registry.part` | Action/event ledger and upgrade registry; `beginCombatAction`, damage/healing resolution and secondary effects. Batch 1 attaches and consumes frozen offensive snapshots here. |
| `04_world_camera_and_rendering.part` | Camera, terrain/unit rendering, route/selection/defensive-area presentation and battlefield overlays. |
| `05_ui_input_and_screen_flow.part` | HUD, PC/pointer/touch input, `setSelected`, `commandAt`, `issueArmedBattlefieldOrder`, `updateTacticalDock`; reward data and formatting. Batch 1 updates affected numeric previews, not input dispatch. |
| `06_multiplayer_transport_and_sync.part` | Room/peer callbacks, authoritative command acceptance and acknowledgment, snapshots, reconnect and `updateGuestPresentation`; `sendSnapshot`. |
| `07_run_controller_and_encounters.part` | Encounter/run progression, phase transitions, checkpoint capture/restoration and recovery allowlists. |
| `07b_training_ground.part` | Training setup, spawn/reset/log controls; Batch 1 offensive tier precision. Reset Combat behavior is preserved. |
| `08_game_loop_and_boot.part` | Frame loop, resize/boot integration, build identity labels. |

Other inputs: `src/index.template.html` (markup/explicit build label), `src/styles.css` (shared UI), `src/p2p_transport.mjs` (online bridge). The literal ten-part allowlist is independently enforced in `tools/m1_core.py` and the release index; a same-count filename substitution fails.

## State and authority

Solo and multiplayer host resolve movement, combat, skills, ownership validation, shop/reward actions and phase progression. `update` returns immediately for guests. Guest input sends commands and predicts presentation; snapshots/acknowledgments remain authoritative. Viewer selection, eight custom control groups, their custom numbers, armed HUD intent, and presentation predictions are local. Existing ordinary colored circles for other players remain unchanged.

The existing controls include manual targets, Neutral/Attack-Move/Defensive Position, multi-selection and eight persistent viewer-local groups. Deployment capacity remains four slots. Plain Z/X/C arm tactical commands; Shift+Z/X/C select formations. Current Q/E routing, input behavior and defensive radii are frozen. Changing these is outside M1.

Network protocol **438**, wire version **10**, checkpoint schema **2**, and existing app identity are unchanged. Tactical configuration/order fields already present in those versions retain their format. M1 adds no runtime state, packet fields or checkpoint fields.

## Batch 1 distinction

The approved profile retains its original calculations. The candidate contains the already completed bounded Combat Foundations Batch 1 math: shared precise combined ATK, Warband 60/10 contributions, linear Regiment casualties, optional effective modifier inputs, committed offensive snapshots, affected Backup/previews and fractional offensive promotion/Training values. These were prior candidate changes; M1 neither introduces nor alters them.

Candidate data flow is authoritative release → frozen numeric offense → action ledger/effects → committed nominal attack amount → existing target validation and impact-time defenses → HP mutation and sequential effects. Same-actor child attacks reuse committed offense; independently acting participants capture their own. Healing, later lifecycle/HP work and broader progression are not silently converted. Read the original contracts in `archive/cf-batch1/docs/AI_HANDOFF_BATCH1.md` and its reconciliation/design documents before any future authorized combat work. Batch 2 remains stopped.

## Integrity toolchain — M1.1

`tools/m1_core.py` retains the ordered source allowlist, deterministic generation, immutable-origin checks, exact test inventory, full callback tests and receipt-bound packaging. `tools/registration.py` adds parent archive validation, actual diffs, explicit authorization and test-accounting checks, staged output identities, immutable profile manifests and constrained registry events. `tools/candidate.py` is the operator interface. No gameplay module or original distributed artifact changes.

`registry/profiles/<id>.json` is each immutable profile manifest. `registry/events/<revision>.json` preserves every full index snapshot and links the predecessor hash. The root RELEASE_INDEX is the current view. Transitions emit a new workspace and update only the controlled index, append-only manifests/events and approved new candidate files. They never rewrite parent source or historical manifests. A new payload seal derives from validated existing entries plus explicitly approved additions; there is no generic recursive rehash command.

`candidate.py prepare` stages exact output hashes without writing game distributions or test receipts. `register` rechecks the reviewed proposal hash and all parent/draft inputs, then produces a separately sealed workspace. Registration leaves the active pointer unchanged and invalidates inherited receipts. `activate` changes only the development pointer; `adopt` changes only maintenance adoption metadata. Neither operation accepts a game candidate or promotes an official release. Both also produce a separate workspace and invalidate affected receipts.

The packager includes all registered source snapshots and requires a current receipt for every included profile. The selected child controls its unique package root; historical Recovery ZIPs remain external. Source copies therefore grow linearly with registrations, rather than recursively embedding old kits. The external archive store includes original releases, M1 rollback and registered parent-package references.

See CANDIDATE_WORKFLOW.md for exact commands, authorization schema, immutable parent constraints and limitations. The initial M1.1 delivery is pending separate adoption review and contains only the two original profiles; RELEASE_INDEX governs current state after authorized transitions.
