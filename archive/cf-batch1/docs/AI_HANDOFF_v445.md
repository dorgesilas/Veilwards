# AI handoff — v4.45

Read START_HERE_v445, DESIGN_REQUEST_v445, TEST_RESULTS_v445 and SOURCE_DIFF_v445.patch. The designer approved multi-selection/groups and explicitly confirmed that **OTHER PLAYERS retain their existing small team-colored circles**; no remote custom group-number sharing was added. Stop after this release. Advanced Q/E filtering/priority/routing and card reordering remain deferred.

## Local identity and lifetime — critical

Part02 owns `selectedSquadIds:Set<id>`, primary `selected`, four `controlGroups:Set<id>`, `knownControlSquads`, `controlRunId` and `controlOwner`. These live outside simulation state. Never derive membership from deploymentRoster, card order, formation, cost or array sorting. Existing gameplay IDs/index lookup contract is preserved; do not reorder state.squads. `s.groupId` still means the regiment's simulation family, **not** a numbered control group.

`reconcileViewerControls` detects a new run ID/owner, clears unrelated-run local state, then reconciles stable IDs. It preserves the local Sets across every same-run state/squad reconstruction, including guest hydration and next encounter. It assigns unseen owned recruits once, grouped by regiment family, to the lowest group with no living active members. Known squads explicitly unassigned by the player remain unassigned. It never renumbers or displaces an occupied living group. No free number means `?`. Both detachments are independent members after the default pair assignment.

Groups retain dead membership for explicit revival, but dead units are never selected or commanded. Dead-only groups are available for reuse: replacement/default reuse clears old dead membership, so later revival cannot steal the number back. Retirement/removal prunes only those IDs permanently. Retired IDs are not recycled; recruit uses the existing append-only squad ID mechanism. Training Heal/ResetCombat may revive same identities and recover unreused membership; active selection is not automatically rebuilt from dead members. New run/reset/leave and Training Clear All clear Sets before recycled IDs can appear. No localStorage/cloud/account save; browser reload/reconnect identity restoration is not provided.

`replaceViewerSelection` deduplicates/filters living owned nonretired IDs, retains a valid focus or chooses a stable fallback, and disarms tactical input without changing orders. Empty selection is allowed. `initialSelectionPending` gives the first new-run deployment an initial focus once; it does not undo an intentional empty selection. Group membership is independent of selection and phases. `beginNextRunEncounter` now reconciles the existing selection instead of forcibly selecting the first roster unit. Checkpoint field allowlist/schema remains byte-identical: IDs already survive restoration, and viewer-local Sets do not need to enter host checkpoint/wire data.

## Input / cards / focus

Part05: real `setSelected(id,toggle)`, `selectRegiment`, `selectAllSquads`, `activateControlGroup`, `assignControlGroup` bindings. Shift is captured at pointerdown so press-lock selection remains stable through pointerup; pan/pinch/twist cancellation remains. Existing body hit picking is unchanged. No drag box selection or long-press group gesture.

Card checkboxes are actual input/change callbacks; Warband checkbox beside formation controls, Alpha/Bravo checkboxes outside their buttons, Lone checkbox in its details. Normal portrait/half button selects one; regiment header selects both. Shift header toggles the pair as a set (remove if both selected, otherwise add both). Long-press formation picker remains; no card long-press is consumed for groups/reordering.

Ctrl+1–4 replaces, Shift+1–4 adds, bare1–4 recalls. Ctrl takes precedence over Shift if both held. Auto-repeat/browser modifiers and typing/IME/lobby/noncombat contexts are guarded. A focused checkbox still permits group keys; native Space toggles it and does not pause. Touch menu Select/Set/Add controls the next numbered button, returning to Select after Set/Add. Empty recall selects none. Double-press group centers on its focus; card and group activation sources remain separate.

Skills/formation buttons focus only their specific squad, preserving a multi-selection if that squad was already included. Keyboard skills use primary selected only; Shift ZXC affects that focused Warband only. Q/E with regiment focus replaces the selection with its single Alpha/Bravo, matching the old single-regiment shortcut; it does not scan/filter the rest of a control group. H broadcasts Hold through the dispatcher. F camera follow / Shift+F Lone skill retained. No automatic multi-cast, skill-priority search or glowing routing UI.

`selectionTools` is a compact roster-adjacent row, placed by a ResizeObserver on roster/stage size changes. No per-frame layout positioning. The row background is pointer-transparent; only its actual buttons/menu receive input, so unused width cannot block battlefield taps. Coarse landscape leaves76px at the left for the existing camera dock; browser layout checks include every camera button. Group badges/card checkboxes/counts update through existing throttled HUD refresh without rebuilding card HTML for selection or membership changes. Primary focus is identified by the summary name and focused-card inset treatment; tactical assigned counts and brighter armed highlight remain distinct.

## Dispatch / semantics

`issueArmedBattlefieldOrder` snapshots unique selected commandable squads and the armed mode before dispatch, then calls existing `action(id,a)` separately. No batch/wire/service change. Individual acceptance is deliberately non-atomic; partial unavailable destinations/squads retain their prior orders and a local issued/total toast explains the result. Complete invalid clicks/cancelled gestures issue nothing and disarm. A successful first squad cannot change the captured mode for later squads. Never make Attack-Move sticky again.

`spacedSquadDestinations` enumerates the fixed passable map once per multi-unit command, sorted by distance to click with deterministic Z/X ties. Focus gets first preference, then stable IDs. It reserves valid anchors/endpoints/current positions of unselected living allies and prior selected allocations. Candidate paths use the unchanged eight-way pf. Minimum chosen-center gap is **GROUP_DESTINATION_GAP=1.25** tiles (part02); it affects destinations, not formation offsets/stats. Searches expand nearest-first when terrain/reservations prevent nearby placement; no legal reachable slot means partial failure. This is destination spacing, not per-frame collision/reservation simulation or a group formation solver. Crossing routes/intermediate overlap and later unrelated commands can still overlap, as before. All actual motion, speed, acceleration, turning and pursuit refinements remain unchanged.

For an ordinary enemy click with Neutral armed, dispatcher omits optional action.mode and preserves each unit's known base coordinate for legacy-host compatibility. Current host `applyManualTarget` uses its own canonical previous destination/anchor when mode is omitted; stale client coordinates cannot drift a current base order. Neutral still stops on target loss; Attack-Move resumes its fixed destination; Defense resumes its fixed anchor. Explicitly armed Attack-Move/Defense sends mode and new spaced coordinates, preserving that existing v443/v444 operation. All selectees target the same enemy ID. Old clients/hosts remain wire-compatible; full mixed-version behavior is unverified, and older clients explicitly sending mode Neutral retain their prior semantics.

## Rendering / invariants

All selected owned living figures contribute to the existing pooled silhouette mask with one compositing pass, rather than one target/pass per squad. No new meshes/materials are created per frame beyond the existing pool growth. The mask uses focused squad color for the combined outline; individual rings/labels retain class colors. Local banners show group1–4 or `?` for each detachment; capacity remains separately labeled CAP on cards. Other owners' reduced colored-dot renderer is untouched.

Defense shows only the focused squad's selected area to prevent clutter. Fixed anchor, centralized detection3/pursuit4.5, inner dashes, outer boundary, placement preview and actual AI bounds are unchanged. No radii or movement/stat tweaks. Focused manual-target marker/camera remain focused-only; movement routes retain existing owned-path visibility.

Source01,03a and p2p_transport are byte-identical to v444. All of03 except `applyManualTarget` is byte-identical, covering pathfinding, chase hysteresis/repath cadence, march profiles, attack/skill calculations and update loop. Part02 stats/formation/movement definitions before net, protocol438/wire10/appIDv438, positional wire keys and checkpoint allowlist are unchanged. Verifier enforces these constraints against the original rollback ZIP.

## Navigation (current line numbers; names survive drift)

| Part | Functions / seams |
| --- | --- |
| 02 | clearViewerControls102; replaceViewerSelection111; reconcileViewerControls119; assignControlGroup146; selectedCommandableSquads153; fieldSlotLabel197; recruit/new-run/retirement hooks |
| 03 | applyManualTarget649 only; no navigation/combat edits |
| 04 | isSquadSelected in drawSquad/drawOwnedPaths; drawSelectedUnitCircle; focused defensiveAreaIndicator; original fieldIndicator team dots |
| 05 | makeCards30; refreshSelectionUI82; setSelected83; focusSquad91; selectRegiment96; selectAllSquads106; activateControlGroup109; useControlGroupButton118; updateSelectionTools125; positionSelectionTools139; spacedSquadDestinations333; issueArmedBattlefieldOrder351; commandAt377; actual key/pointer callbacks |
| 06 / 07 | useGuestState117 and beginNextRunEncounter120 reconcile local controls across same-run object replacement; no extra packets/checkpoint fields |
| 07b / 08 | ClearAll control cleanup/revive reconciliation; version/read-only selection diagnostic |

Full modified-source list and exact diff are in MODIFIED_SOURCE_v445.json / SOURCE_DIFF_v445.patch. Build/recovery tools emit v445. Test callback inventory confirms326 retained, 13 adapted for approved numbering/shortcut/callback changes and46 separately new cases. Tests and actual transition/network callback evidence are in TEST_RESULTS; original v444 archived untouched. **Physical Android/live WebRTC including inherited F3 remain unverified; no v446 work was performed.**
