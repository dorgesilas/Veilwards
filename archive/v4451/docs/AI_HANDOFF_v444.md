# AI handoff — v4.44 Tactical Control & Movement Refinement

Read START_HERE_v444.md and DESIGN_REQUEST_v444.md first, then TEST_RESULTS_v444.md and PATROL_SCOUT_ROOT_CAUSE_v444.md. Historical design documents remain intact; their persistent armed-command instructions are superseded. **Stop here for review; no Phase 3, multi-selection/groups or Q/E changes.**

## State, input, lifetime

Assigned `s.tacticalMode` / `s.tacticalOrder` remain authoritative. Viewer-local `armedTacticalMode` now starts Neutral and is consumed after a valid local command or successfully queued guest command; it is never serialized. `action` returns success, validates local/guest target identity and consumes only the issuing viewer's input. Authenticated remote `applyAction` never consumes host viewer arming. Failed synchronous guest send clears only matching prediction/intent and restores raw host route; async failures use the existing timeout. Existing F3 sequence-safe late-reject cleanup remains.

`disarmTacticalCommand` only clears arming/preview, never squad orders. `issueArmedBattlefieldOrder` also disarms a completed invalid destination/expired enemy click. Camera drags, pinch, pointercancel and blocked/out-of-map clicks issue nothing and cancel arming. Escape first cancels a non-Neutral arm; a second Neutral Escape keeps old pause behavior; repeat suppressed. Selecting/reselecting a squad, slot selection, automatic recruit/encounter/guest selection fallback, phase suspension/reset, Training Clear All/Reset Combat cancel arming. Clicking an icon only arms. H/explicit replacement orders use ordinary lifecycle; formation/skill commands do not consume a battlefield arm.

`TACTICAL_KEYBINDS` in part02 centralizes Z/X/C. `FORMATION_KEY_MODIFIER='shiftKey'` is the designer's explicit choice. Buttons/touch formation popup and Q/E routing retained. Keyboard checks input/textarea/select/contentEditable/IME/lobby/phase/ended/repeat/browser modifiers. Bright armed highlight returns to yellow; selected host-assigned counts/outline continue reflecting red/blue. `selectedCommandableSquads` still returns at most ONE owned squad.

## Navigation / pursuit

`pf(from,target,allowed=null,diagonal=...)` is deterministic weighted eight-way A*: octile cost/heuristic, √2 diagonal, both cardinal side tiles passable including optional defensive predicate. Open list is bounded by the existing 19×15 grid. No new formation collision/reservation rules: passability remains the game's existing blocked tile checks. Normalized vector movement preserves directional speed and pre-march turns. Existing profile values are unchanged.

`manualTargetRoute`, `pursueTacticalTarget`, `travelToTacticalDestination`: reachable attack tile; 0.12 inward movement settle margin, strict real-range exit; 0.25s target-tile replanning cadence on a valid route. `rollingGoal` host-private transient flag bypasses final-goal braking only while pursuing a moving target. It clears for fixed destinations. No serialized field, no combat-range/timer/stat changes. See root-cause report before modifying this logic. Neutral/manual loss stops; Attack-Move/manual loss resumes fixed destination; Defense/manual loss resumes fixed anchor; automatic Defense bounds target, squad and route and returns. Attack-Move remains assigned on arrival. These rules remain regression-covered.

## Rendering / configuration

`WALK_VISUAL_CACHES` has friendly/enemy maps by stable ID, uses actual displayed distance and existing speed threshold, survives guest entity replacement. `walkVisualFrame` marks draws and prunes removed/dead entries; reset/draft/Training Clear All clear caches. `soldier` accepts a final visual phase parameter; no entity stats mutated. Moving bob .018 / idle breathing .004; cached objects, no new geometry/material per frame. Formation offsets/lunges/turn hops unchanged.

`TACTICAL_CONFIG={defensiveDetectionRadius:3,defensivePursuitRadius:4.5}` in part02 remains provisional. `defensiveConfig()` uses host config for guests. Selected defense outer boundary/faint fill uses pursuit; inner dashed line uses min(detection,pursuit), skipped if equal. Both fixed anchor and same cached circle samples; preview is the outer pursuit circle only. No extra in-game radius controls. CSS only adds small ZXC hints and enough Training-panel clearance.

## Network compatibility

PROTOCOL 438, wireVersion10, appId io.itch.veilwards.p2p.v438, checkpoint schema2 unchanged. Positional squad/enemy wire records, tactical command/ack formats, owner validation and host-only combat remain. Optional **navigationVersion:2** in welcome/snapshots advertises eight-way host routing. New guest defaults to1 until advertised; under old hosts it predicts/reconstructs cardinal routes. Old guests ignore the added metadata and already interpolate vector waypoints, including diagonals; their local previews may remain cardinal. Full mixed-version parity is not claimed. Existing manualTargetVersion/tacticalVersion gates remain. No new protocol or matchmaking split.

Checkpoint allowlists were not extended; only existing checkpoint semantics apply. Squad tactical lifecycle/reconnect limitations from v443 persist. General snapshot epochs, host migration, durable saves and reconnect identity remain deferred. Live WebRTC/physical Android, including inherited v440 correction, still require verification.

## Source navigation

Use names after future line drift. Parts are concatenated in build.py into shared lexical scope.

| Source | Key functions / changes |
| --- | --- |
| 02 | `TACTICAL_KEYBINDS`, `FORMATION_KEY_MODIFIER`, `disarmTacticalCommand`, net.navigationVersion, reset/recruit/startDraft cleanup |
| 03 | `pf`:5, `navigationCost`:4, `stepSquadMovement`:51, `stepMarchRoute`:54, `manualTargetRoute`:665, `pursueTacticalTarget`:681, `travelToTacticalDestination`:701, `action`:767, `sendGuestCommand`:814; phase cleanup |
| 04 | `soldier`:363, `walkingVisual`:558, `clearWalkingVisuals`:557, `defensiveAreaIndicator`:664, `drawDefensiveCircle`:670, `drawDefensiveAreas`:683; render cache lifecycle |
| 05 | `setSelected`:71, `updateTacticalDock`:210, `armTacticalMode`:223, `issueArmedBattlefieldOrder`:249, `commandAt`:255; actual pointer/key callbacks |
| 06 | `p2pSend`, `packState`, `useGuestState`, `configureActions`, `leaveLocal`: optional navigation capability and selection cleanup |
| 07 / 07b / 08 | Encounter/recruit/reset visual/input cleanup; Training ResetCombat preserved; current release label |
| index.template.html / styles.css | Shortcut hint markup/clearance/footer/title only |

01 meshes/assets, 03a effects/upgrade registry and p2p_transport.mjs are byte-identical to v443. Combat calculation block in 03 and movement-profile/stat definitions in02 are unchanged. `docs/SOURCE_DIFF_v444.patch` records the exact focused source/build diff. Release scripts versioned; verifier compares registered callbacks to original v443 (290 existing, 10 adapted, 36 new) instead of the obsolete text-prefix assumption. Test harness DOM gained the real dock refresh methods; adapted fixtures use actual living enemies. No old test counted as new.

Current artifacts/manifest, reproduction commands, rollback SHA and all limits are in START_HERE and TEST_RESULTS. Keep v443 archived untouched. Screenshots under reference/v444 are actual Training rendering with software shadows disabled, not visual mockups.
