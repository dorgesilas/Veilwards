# AI handoff — v4.43 Advanced Controls Phase 2

Start at START_HERE_v443.md. Read ADVANCED_CONTROLS_PHASE2_v443.md for exact user-facing semantics, provisional configuration and remaining work. Historical audit/plan/handoffs are preserved; current v443 requirements supersede v442's Neutral fallback and earlier phase sequencing. Stop after Phase 2; do not add selection sets/groups/Q routing automatically.

## State and authority

- `02`: TACTICAL_MODES, mutable centralized TACTICAL_CONFIG (detection 3, pursuit 4.5 provisional tiles), `armedTacticalMode` viewer-local, `squadTacticalMode`, `defensiveConfig`, `selectedCommandableSquads`. The last helper currently returns ONE alive owned nonretired squad; it prepares counting/dispatch without implementing multi-selection. New squads start Neutral. Stable IDs, cost and regiment half/group identity are unchanged.
- `s.tacticalMode` is host-assigned, independent of `formation` and viewer arming. `s.tacticalOrder` is transient `{kind:'manualAttack'|'attackMove'|'defend', destination, anchor?, targetId?, engagementTargetId?, stage, arrived?, goalX?, goalZ?, unreachableTargets?}`. Fixed value copies, never live enemy references. `goalX/Z` and unreachable tile cache are host-only; no checkpoint fields added.
- `03`: validate at actual authenticated callback AND mutator; `applyTacticalDestination`, `applyManualTarget`, `assignedTacticalOrder`, `resumeAssignedTacticalOrder`, `suspendTacticalOrders` and update helpers share replacement/navigation/lifetime handling. Neutral is a legacy move or a manual override that stops on loss. Other modes retain a base order after arrival. New commands do not create combat events/reset attack clocks.
- `pf` has an OPTIONAL third allowed-tile predicate, used only for bounded defensive pursuit. Two-argument legacy behavior is unchanged. `stepMarchRoute`, movement profiles/speeds and full hit calculation block are byte-identical. Defense constrains target, squad center and every waypoint; this prevents an obstacle detour outside the visual boundary. A reduced radius forces automatic disengagement/return. Direct manual pursuit deliberately uses no predicate.
- Automatic acquisition leaves existing BASIC target preference intact (including Kael); only manual override promotes a basic target. Skills, Backup and combat-effect/upgrade code are unchanged. Mira automatically travels/heals without hostile pursuit; explicit manual navigation remains. Cast windups/queues still control motion exactly as before.
- Attack-Move acquires in the existing facing neighborhood, sticks to that engagement until invalid/unreachable, then resumes destination. Defense detects from the anchor after arrival, bounds automatic chase and returns first; outbound encounters outside the boundary may fire in existing range but not chase there. Static unreachable enemy tiles are cached until they move tile, avoiding repeated impossible pursuit. No dynamic terrain retry contract is promised.

## Input / presentation

`05`: persistent arming and actual button callbacks; counts/outlines reflect host-confirmed assignments, bright highlight reflects armed mode. Both ordinary ground clicks and forced right-click ground orders use the armed mode; right-click bypasses unit/enemy picking. Enemy press retains target ID and captured original tile. H cancels to Neutral while retaining the armed choice. Selection, formations, skill routing, 1–4 and camera gestures stay intact. No group state/selection set added.

`04`: defensiveAreaIndicator / defensivePlacementPreview expose the same numeric anchor/radius used in the actual projected 2D drawing. Selected-owned-living defenders only; hover/touch preview does not call action. Pointerup confirms; drag/multi-pointer/cancel suppress. Samples are allocated once. No new geometry/material pool or render-pass refactor. Training panel is shifted enough to leave the confirmed right-edge dock accessible; deployment cards are unchanged. Only minimal HUD/CSS additions and current release labels were made.

Training fix is a separate `drawEnemy` HP guard, not deletion of dead records. `resetTrainingCombatTest` remains unchanged and revives the same enemy records; rendering then resumes. See dedicated before/after tests. Existing reset/rank/log semantics remain.

## Network extension and compatibility

Protocol 438, wire 10, app ID v438 and checkpoint schema 2 unchanged; positional SQUAD_WIRE_KEYS/ENEMY_WIRE_KEYS and route slot are identical. Host welcome/snapshots add OPTIONAL `tacticalVersion:1`. Snapshots add `tacticalModesById` and `defensiveConfig`; existing `tacticalOrdersById` supports the three kinds, fixed anchor/destination and engagement ID/stage. Private replan/cache fields omitted. Guests render the host radius rather than assuming their local constant.

New `cmd` action is `{type:'tactical',mode,x,z}` with positive seq; manual attack may carry `mode`. Validate explicit enum, authenticated owner, alive/nonretired combat state, finite/integer unblocked/reachable ground destination, living enemy identity and stale seq. Existing lastMoveSeq/orderAck covers move/Hold/attack/tactical; stale commands and late rejection cannot replace newer accepted intent. Client-supplied tuning fields are ignored. No batch message.

Guests keep only confirmation bookkeeping in pendingTargets; no autonomous combat/target acquisition or tactical chase prediction. Existing F3 pendingMoves/raw host restoration stays for legacy move/Hold. Matching host acknowledgments, timeout, snapshot echo and lifecycle cleanup remove only the matching pending request. Hydration projects confirmed state by ID and validates host config. Manual overrides are not retained from out-of-combat snapshots; persistent base orders can remain during shop/reward suspension.

Old guests retain legacy controls under a new host; old hosts ignore optional fields and cannot execute new modes. New guests disable unsupported modes; manual targeting under an old capable host displays a legacy target-loss warning. Neutral's v443 stop rule requires a v443 host. Callback/packet interoperability is tested, not real live mixed-version delivery. General snapshot epochs, unsequenced legacy replay safety, reconnect identity, host migration and durable saving are still not provided.

## Lifetime and verification

Same-map shop/wave transitions suspend decisions and cancel manual overrides back into assigned behavior, keeping fixed anchors. Death/removal/retirement, Training Reset Combat, encounter restoration, reset/leave and ended run clear mode/order as appropriate. Checkpoint allowlists remain untouched. Whole-game reset clears arming; changing selected squad does not.

290 tests = 255 existing (five explicitly adapted for new mode-dependent fallback) +35 new. The original 226-test prefix is still verbatim. Detailed changed-case names, new case list, Training reproduction and browser limits are in TEST_RESULTS_v443.md. Both editions use the same source; verifier checks exact disposable rebuild and untouched original v442 rollback. Real WebRTC / physical Android, including v440's movement correction, remain unverified.

## Current function navigation (v443, 1-based lines)

Relative to src/engine/; use function names after further edits.

| Source part | Functions |
| --- | --- |
| `02_terrain_state_draft_and_shop.part` | `validTacticalMode`:87, `squadTacticalMode`:88, `defensiveConfig`:89, `selectedCommandableSquads`:90 |
| `03_pathfinding_ai_and_combat.part` | `validTacticalDestination`:573, `applyTacticalDestination`:620, `assignedTacticalOrder`:593, `suspendTacticalOrders`:603, `manualTargetRoute`:627, `pursueTacticalTarget`:640, `updateAssignedTacticalOrder`:659, `updateManualTargetOrder`:702, `action`:714, `applyAction`:773, `update`:801 |
| `04_world_camera_and_rendering.part` | `drawEnemy`:576, `defensiveAreaIndicator`:646, `drawDefensiveCircle`:651, `drawDefensiveAreas`:663 |
| `05_ui_input_and_screen_flow.part` | `tacticalBattlefieldAction`:199, `tacticalModeCounts`:204, `updateTacticalDock`:209, `armTacticalMode`:222, `defensivePlacementPreview`:228, `commandAt`:248 |
| `06_multiplayer_transport_and_sync.part` | `packState`:45, `useGuestState`:117, `configureActions`:320 |
