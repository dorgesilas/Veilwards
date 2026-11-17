> **Current release: v4.41.** Start at [START_HERE_v441.md](START_HERE_v441.md) and [AI_HANDOFF_v441.md](AI_HANDOFF_v441.md). The following is retained history. F4 reward descriptions are corrected; 226 tests (212 existing + 14 new). Protocol 438 / wire 10 remain unchanged. v440 movement correction still requires real WebRTC and Android verification.

> **Current release: v4.40.** Read [START_HERE_v440.md](START_HERE_v440.md) and [AI_HANDOFF_v440.md](AI_HANDOFF_v440.md). The following material is retained history. F3 is now fixed; F4 remains open. Current tests: 212 (202 existing + 10 new). Protocol 438, wire 10 and app ID v438 are unchanged.

> **Current release: v4.39 controlled maintenance (2026-11-09).** Start at [START_HERE_v439.md](START_HERE_v439.md). The text below is retained historical reference and may describe obsolete build names, counts, protocols, controls, or archive paths. Current source is `src/`; build with `python build.py`, verify with `python tools/verify.py`. There are 202 tests (200 existing + 2 new); protocol 438 / wire 10 / app ID v438 are deliberately unchanged. Only audit F1/F2 are fixed; F3/F4 remain open.

## v4.19 architectural boundary: sandbox vs run

Training Ground is `state.training===true` and phase `combat`, but it never creates a Run Controller checkpoint or enters wave/shop/end logic. It uses the current combat and Three.js view under a flat-terrain override, spawning normal squad models and invulnerable enemy dummies through a separate validated local palette (`07b_training_ground.part`). Multiplayer transport must not serialize or initiate training actions; net.mode must be `solo`. The build now contains 9 **build-time sections in one lexical closure**. See `docs/TRAINING_GROUND.md`; future roguelite encounters and objectives still belong to `07_run_controller_and_encounters.part`, never the sandbox.

## v4.16 — Viewer-local one-shot camera movement

Camera centering is presentation-only and does NOT change run state, combat orders, or multiplayer messages. Unit position is copied into a camera target at double-activation; no persistent target following. The existing camera presentation update performs the interpolation, and manual camera input cancels it. See `docs/CAMERA_RECENTER.md`.

## v4.15 Viewer-Local Camera Follow

A camera presentation controller in `04` owns `cameraFollow` (active, saved pre-follow pose, restore target, desired close span). The frame loop in `08` ticks it after sim/guest presentation to avoid chasing stale locations. Units remain gameplay world x/z, and the follow camera targets mapped world coordinates. `05` routes keyboard F and touch camera button to the same local controller; Shift+F preserves Lone Hero 4th skill. Manual pan cancels follow, and F off interpolates to the saved view. No network serialization or run-state mutation. The screen-space selection mask is unchanged and reprojects with camera. See `CAMERA_FOLLOW.md`.

## CURRENT v4.14 OVERRIDE — Run/Encounter Separation

The lifecycle now has `state.run` and an `intermission` phase. The original 3-wave loop is *one encounter* in a two-encounter run, and the existing world is **19×15**, not the original 13×10 noted in historical sections below. The eight concatenated build-time source parts now include `07_run_controller_and_encounters.part` followed by `08_game_loop_and_boot.part`. `ENCOUNTER_REGISTRY`, `ENCOUNTER_OBJECTIVES` and `captureRunCheckpoint` are the future extension seams. Live combat state is still host-authoritative; `run.checkpoint` is held only at intermission. Guest packets expose metadata but never the checkpoint. Read `RUN_CONTROLLER.md` for field contracts, the precise state machine and limitations. This is *not* a true ES module conversion.

# Engine Architecture (v4.4 source-grounded)

## Runtime at a glance

- **Platform:** browser ES modules + Three.js r180, WebGL (3D scene), HTML/CSS HUD, 2D canvas effects.
- **Rendering:** `THREE.Scene`, orthographic camera, directional shadows, custom low-poly ceramic figurines, meshes and geometry/material caches. Scene rendering happens in `render()`; short-lived effects also draw through `fxLayer`.
- **Simulation:** mutable in-memory `state` built by `makeState()`; real-time `update(dt)` handles movement, attacks, heals, enemy pursuit, wave progression, and victory/loss. No persistent save game in this build.
- **World:** fixed **13×10** tile grid, predetermined obstacle coordinates and deterministic terrain heights (`W`, `H`, `obstacles`, `heights`, `blocked`, `terrain`). This is relief geometry, **not procedural level generation**.
- **Transport:** optional Trystero v0.26.0 over WebRTC, dynamically loaded from `p2p_transport.mjs` only in multiplayer. Room code is six hexadecimal characters. Host (room creator) owns authoritative simulation.
- **Release modes:** the solo HTML sets `window.VEILWARDS_BUILD_MODE='solo'`; itch.io index defaults to online. They share game code, including single-player support on the itch edition.

## Data and authority flow

```
Pointer / keyboard / HUD
          |
          v
 action(squadId, command) / playerAction(draft/shop)
          |
  +-------+----------+
  | solo or host      | guest
  v                   v
 applyAction          sendGuestCommand -> P2P `cmd` -> host validation
 applyPlayerAction    |                            |
  |                   |                          applyAction /
  |                   |                          applyPlayerAction
  v                   |                            |
 mutable state        | <--- compact host `state` snapshots --+
  |                   v
  +-----> render(); syncHUD(); renderFlow()
```

Guest movement orders get **presentation-only local prediction** in `predictGuestOrder()` and command acknowledgments; the host still resolves damage, paths and combat state. Host sends compact snapshots around every 260 ms while the match is active and there are peers (`frame()` and `sendSnapshot()`). Guests correct/interpolate received positions via `useGuestState()` and `updateGuestPresentation()`. This reduces perceived order lag but is not client-authoritative simulation.

## Important globals and data shapes

`state` contains `phase`, `time`, `wave`, `beacon`, `maxBeacon`, `paused`, `speed`, `ended`, `win`, `squads`, `enemies`, `queue`, `players`, `drafts`, `ready`, `wallet`, `offers`, `shopVersion`, `wavePlan`, `effects`, `strikes`, and AI-owner fields. The `phase` lifecycle is generally `menu` -> `draft` -> `combat` -> `shop` -> repeat -> `ended` (or game-over during combat). `makeState()` and `startDraft()` are key entry points.

A `squad` object includes an `owner` player slot, `archetype` (hero/lone/regiment), `type` (vanguard/lancer/archer/healer/knight where applicable), `id`, `cost` deployment slots, world `x/z`, `hp/maxHp`, damage/range/rate/speed, `formation`, `route`, ability/cooldown fields, and lifetime flags such as `alive`/`retired`. Regiment halves share `groupId`; only the primary half consumes a deployment slot. Owners are 0–3. IDs are array-index dependent in many call sites; treat migration to stable identity with care.

An `enemy` includes kind (wisp/brute/swift), position, HP, speed, attack timer and visual animation fields. `net` contains host/guest/solo mode, slots, room/peer references, snapshot and ping counters, pending move acknowledgments and guest interpolation caches. Keep `state` (simulation) and `net` (session/transport) conceptually separate.

## Source boundaries (generated single runtime scope)

| Ordered source part | Original v4.4 lines | Responsibility |
| --- | ---: | --- |
| `01_scene_assets_and_unit_meshes.part` | 1–333 | Three.js setup, geometry, materials, unit drawing primitives and caches |
| `02_terrain_state_draft_and_shop.part` | 334–433 | Grid, roles/formations/wave scaling, shared state, recruitment, draft, shop |
| `03_pathfinding_ai_and_combat.part` | 434–583 | Pathfinding, solo bots, commands, attacks, skills, enemy updates, win/loss |
| `04_world_camera_and_rendering.part` | 584–968 | Camera, projection, terrain and shadows, squad/enemy drawings, effects, render |
| `05_ui_input_and_screen_flow.part` | 969–1140 | HUD cards, formation picker, mouse/touch, keyboard, draft/shop screens |
| `06_multiplayer_transport_and_sync.part` | 1141–1497 | Peer connection, wire packing, snapshots, guest correction, rooms and lifecycle |
| `07_game_loop_and_boot.part` | 1498–1550 | Animation loop, frame scheduling, networking intervals, dev hooks and boot |

These files are **build-time concatenated parts of one closure**, not independent `import`able modules; their order matters. Intentional first step: easier navigation and ownership without splitting shared state prematurely. Target true modules only as an explicitly tested next refactor.

## High-leverage functions

- **World/pathing:** `blocked`, `terrain`, `pf`, `move`, `travel`, `pickTile`.
- **Roster/economy:** `makeState`, `recruit`, `draftPick`, `processShop`, `waveDifficulty`, `beginWave`, `enterShop`, `end`.
- **AI/combat:** `startSoloWithAI`, `aiShop`, `aiTacticalThink`, `skill`, `hurt`, `healTarget`, `applyAction`, `update`.
- **Rendering:** `paintedBlockMaterials`, `materialFor`, `draw`, `drawTerrain`, `drawSquad`, `drawEnemy`, `render`, `project`.
- **Controls/UI:** `commandAt`, `setupHold`, `syncHUD`, `renderFlow`, `makeCards`, `setSelected`.
- **Multiplayer:** `room`, `loadP2P`, `configureActions`, `registerHostPeer`, `packState`, `useGuestState`, `updateGuestPresentation`, `sendSnapshot`, `leaveLocal`.

## Runtime dependencies (pinned)

- `https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js` — loads even in solo.
- `https://esm.sh/trystero@0.26.0` — through `p2p_transport.mjs`; dynamically loaded only for multiplayer.
- Public WebRTC/signaling network and browser networking capabilities for co-op; NAT/firewall issues can prevent peers from connecting without TURN.

**Durability caveat:** the source ZIP is recoverable offline, but the current playable build is not fully offline/self-contained because it imports CDN libraries. Vendor dependencies only as a separate, carefully tested change.

## v4.5 local movement intent and field marker pipeline

The player issues an order through `action(squadId, {type:'move', x, z})`. Ownership is checked before any local intent is stored. The original authoritative `pf`, `move`, `applyAction` and snapshot protocol remain intact. A short `localMoveTargets` map is **local-only**; it preserves guest route endpoints when compact network state supplies only the first two waypoints. On rejection/expiration, Hold, reset or new draft, the map is cleared.

After the 3D render, `renderVectorFX` now calls `drawOwnedPaths`, which checks `shouldDrawOwnedPath(s, net.slot)` before drawing each 26%-opacity class-colored dotted line. It also calls `drawFieldSlotLabels` after other visual FX so badge text stays legible. `fieldSlotLabel` determines a squad's primary deployment slot using `slotAssignments(s.owner)`; regiments share their one slot and get A/B suffixes. Other players' *labels* are shown with P-number qualification, but their *paths* are never drawn.

In the keyboard handler, Q/E are context-sensitive only if the selected squad's archetype is `regiment`; selecting the leading or second half uses `regimentHalfForKey`. For every other archetype the pre-existing Q/E skill pathway is untouched. Existing touch detachment buttons are still used.

Run `node --test tools/regression.test.mjs` to verify ownership visibility, label layout mapping and key selection against the actual concatenation-source rules. The tests mock the FX drawing context; they do not render Three.js or simulate real WebRTC.

## v4.7 movement and projectile architecture

- `MARCH_PROFILES`, `marchProfile`, `marchMaxSpeed` (part 02) govern unit pace, acceleration, braking, and turning time. Classic `s.speed` and formation speed multipliers remain intact; knight regiments have an extra mounted multiplier.
- `beginMarchTurn`, `stepSquadMovement`, `angleDelta`, `faceSquadDuringCombat`, `reactToHit` (part 03) run on the authoritative host. Movement is still tile-path waypoint interpolation, **not** true physics. Major direction changes stop translation while the turn progresses; `moveVelocity` eases up and down. `heading` is rank orientation, `bodyHeading` is the model's individual-facing orientation and reacts rapidly to combat. Attack resolution uses original distance/rate formula.
- `formationLayout`, `formationMemberOffset`, `turnHopHeight` (part 04) are cheap procedural drawing functions. Shieldwall puts hero at negative local Z (rear), soldiers at positive local Z (front); Spearhead inverses this. Interpolate each member between `turnFrom` and `turnTo` station positions, with offset lanes during hard reversal. The formation's center remains the gameplay hitbox; **not** independent soldier collision or pathfinding.
- `bowArcPoint(f,t)` (part 04) provides x/y/z along a parabolic arc in tile coordinates. The visible projectile follows this path but the host still immediately deals hit damage when `strike()` is created. No projectile simulation authority change.
- Network packet (`part 06`) is **wire v3** and uses **PROTOCOL=47** with a new Trystero app ID; older builds must not mix. Compact squad wire columns include `bodyHeading`, `turnFrom`, `turnTo`, `turnProgress`, `turnDuration`, `moveVelocity`. Locally predicted guest commands step through `stepSquadMovement`, not the old instant-speed visual route. Other players' command paths remain owner-only.
- Runtime is STILL a single closure compiled from seven `.part` files. No new libraries.

## v4.13 camera/world additions

- `02_terrain_state_draft_and_shop.part` owns `W=19`, `H=15`, `MAP_CENTER`, `CRYSTAL_TILE`, obstacle rows and friendly deployment anchors.
- `03_pathfinding_ai_and_combat.part` uses the shared center for attack targets and allied AI rally.
- `04_world_camera_and_rendering.part` owns local `cameraRig`, cursor-anchored `zoomCameraAt`, `cameraScreenGround`, pan/orbit/reset, resize and world projections. `05_ui_input_and_screen_flow.part` maps mouse/touch/keyboard/buttons to those camera functions while preserving unit tap and right-click orders.
- The expanded grid and APP_ID/PROTOCOL 413 must be updated together for any future stage topology change unless a versioned map descriptor is synchronized explicitly.
