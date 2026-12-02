# Source map

Veilwards runs as vanilla JavaScript with Three.js. [The build](../build.py) concatenates the engine parts in the listed order into one lexical scope. Use [the template](../src/index.template.html) for markup, [the stylesheet](../src/styles.css) for layout, and [the peer bridge](../src/p2p_transport.mjs) for online transport.

## Engine parts in build order

| Part | Entry points and ownership |
|---|---|
| [01 · Scene and unit meshes](../src/engine/01_scene_assets_and_unit_meshes.part) | WebGL scene, assets, unit meshes and render pools |
| [02 · Terrain, state, draft and shop](../src/engine/02_terrain_state_draft_and_shop.part) | `makeState`, `startDraft`, `beginWave`, `recruit`, `marchMaxSpeed` and `deploymentRoster` |
| [03 · Pathfinding, AI and combat](../src/engine/03_pathfinding_ai_and_combat.part) | `findPath`, `stepMarchRoute`, `applyTacticalDestination`, `updateOrdinarySquadAction`, `currentCombinedATK`, `captureOffense`, `phase2UpdateBackupArcher` and `wideSlashSweepCells` |
| [03a · Effects, upgrades and lifecycle](../src/engine/03a_combat_effects_and_upgrade_registry.part) | `beginCombatAction`, `dispatchCombatEffects`, `resolveCombatEnemyHit`, `damageDefenseAtImpact`, `recoverAllyHP`, `registerUpgradeDefinition`, `completeArmyRecovery`, `updatePartyWipe` and `advanceLastStand` |
| [03b · Hero Focus](../src/engine/03b_hero_focus.part) | `beginHeroFocus`, `applyPCFocusAttack`, `acquireFocusTarget`, `acquireFocusSlash`, `stepFocusMovement`, `receiveHostFocus` and `acceptGuestFocusSnapshot` |
| [04 · Camera and rendering](../src/engine/04_world_camera_and_rendering.part) | `resize`, `stepHeroFocusCamera`, `drawHeroFocusAim`, `drawSquad` and `render` |
| [04a · Appearance rendering](../src/engine/04a_appearance_rendering.part) | `makeColorPalette`, `updateSwordFacings` and `drawAppearanceBanner` |
| [04b · Appearance definitions](../src/engine/04b_appearance_definitions.part) | `parseShowcaseAppearance`, `loadGameplayAppearance` and `presentGameplayAppearance` |
| [05 · UI, input and screen flow](../src/engine/05_ui_input_and_screen_flow.part) | `syncHUD`, `updateCards`, `syncMobileOrientation`, `cancelViewportGestures`, `activateHeroFocus` and `REWARD_INFO` |
| [06 · Multiplayer synchronization](../src/engine/06_multiplayer_transport_and_sync.part) | `configureActions`, `packState`, `useGuestState`, `updateGuestPresentation`, `registerHostPeer` and `publishSnapshot` |
| [07 · Run controller and encounters](../src/engine/07_run_controller_and_encounters.part) | `activeObjective`, `finishRunEncounter`, `beginNextRunEncounter`, `captureRunCheckpoint` and `restoreRunCheckpoint` |
| [07b · Training Ground](../src/engine/07b_training_ground.part) | `startTrainingGround`, `applyTrainingDamage`, `PHASE2_TRAINING_LABELS` and `resetTrainingCombatTest` |
| [07c · Benchmark capture](../src/engine/07c_benchmark_capture.part) | Opt-in telemetry, counters and export statistics, starting at `benchmarkPercentiles` and `benchmarkTransportStats` |
| [07d · Performance Lab](../src/engine/07d_benchmark_scenarios.part) | `benchmarkPrepare`, `benchmarkStart`, `benchmarkTick` and `benchmarkDownload` |
| [07e · Visual Showcase](../src/engine/07e_visual_showcase.part) | Independent level, local movement and mode lifecycle |
| [07f · Showcase editors](../src/engine/07f_showcase_editors.part) | Showcase-only editing, presets and exchange |
| [08 · Game loop and boot](../src/engine/08_game_loop_and_boot.part) | `frame`, `drawFrame`, `presentFrameHUD`, `onRendererContextLost` and `exitFrameFailure` |

## Follow a cross-part change

- **Archer Backup.** Start at `phase2UpdateBackupArcher`. Follow `beginCombatAction` to `captureOffense` and `currentCombinedATK` for casualty, formation and support-aura inputs. `resolveCombatEnemyHit` handles impact defense. Find tests with `CF Batch1 Backup|Archer Backup|Backup arrow descriptions`. [Combat contracts](contracts/README.md#current-rules)
- **General Upgrade.** Follow an existing upgrade ID through `registerUpgradeDefinition`, its `upgradeLevel` consumer or `registeredCombatEffect` hook, `REWARD_INFO` and `PHASE2_TRAINING_LABELS`. Verify the live offer and claim path with `openEncounterUpgradeRewards` and `claimEncounterReward`. Check rank ownership, eligibility, late recruits, persistence and wire coverage where relevant.
- **Hero Focus targeting.** Start at `acquireFocusTarget` for basics and `acquireFocusSlash` for Wide Slash, then follow `wideSlashSweepCells` and `skill` into combat. `drawHeroFocusAim` handles the preview. Part 05 handles gestures and forwards intent. [Hero Focus controls](hero-focus-controls.md)
- **Responsive HUD.** Start at `.hudLayout` and `.hudRoster` in the template and stylesheet. Inspect `updateCards` for card behavior, `syncMobileOrientation` and `cancelViewportGestures` for orientation, and `resize` for canvas projection. Run affected cases in [the responsive browser suite](../tests/responsive-ui.browser.mjs). [v4.49 behavior](v4.49-release.md#implemented-and-software-verified)
- **Progression and recovery.** Start at `activeObjective` and the encounter transitions for objectives and rewards. Follow `checkCriticalObjectiveFailure` and `updatePartyWipe` for precedence over recovery, and `captureRunCheckpoint` / `restoreRunCheckpoint` for persistence. Release recovery uses the [Recovery Kit workflow](release-and-recovery.md).

Find definition lines and callers directly from the checkout, for example:

```sh
rg -n '^(async )?function (acquireFocusTarget|acquireFocusSlash|wideSlashSweepCells)\(' src/engine
rg -n 'regiment-veterancy-training' src/engine
```

The first query can use `-o` to return only names and line locations when a definition has a long body on the same line. See the [contract map](contracts/README.md) and [test discovery guide](development.md#find-and-run-checks) before opening large files.

## Authority and builds

Solo and the multiplayer host resolve gameplay. Guests send intent and predict presentation while host snapshots and acknowledgments remain authoritative. Viewer selection and persistent control groups are local. Compatibility is protocol **438**, wire version **10**, run checkpoint schema **2** with legacy restore coverage, and negotiated Hero Focus capability **3**. Checkpoints and reconnect snapshots have distinct lifecycles. Live reconnect covers same-tab, same-peer re-entry.

Solo inlines the engine and CSS and sets the Solo build flag before boot. Multiplayer uses `index.html`, `game3d.mjs` and `p2p_transport.mjs` at the ZIP root. Both use the pinned Three.js 0.180.0 module. The online build dynamically loads Trystero 0.26.0 when needed.
