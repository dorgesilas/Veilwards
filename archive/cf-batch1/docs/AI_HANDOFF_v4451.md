# AI handoff — v4.45.1

Read START_HERE_v4451 and ARCHITECTURE_v4451 first. User request DESIGN_REQUEST_v4451 supersedes v445's hero-first display, paired default group, four-group limit and dead-only reuse rules. Historical design/handoffs remain unchanged. **Stop here; no v4.46, advanced multi-squad Q/E routing, manual card switching or drag reordering.**

## Identity, lifetime and authority

Part02 `MAX_CONTROL_GROUPS=8` is separate from MAX_SLOTS=4. `controlGroups` is an array of eight Sets of squad IDs. New `rosterOrder` is an explicit array of deployment IDs. Both are viewer-local, outside simulation `state`, and reconciled by run ID and owner. Preserve state.squads index/ID contracts; never reorder the simulation array. `s.groupId` remains the regiment simulation family, not a numbered group. Bravo cost 0 stays on Alpha's single card. Regiment cost 1; Lone cost 2 remain unchanged.

`clearViewerControls` also clears rosterOrder. Existing reset/leave/new-run/Training Clear All paths use it. `reconcileViewerControls` prunes absent/retired identities only; temporary death removes commandability/active selection but **does not free membership or reorder cards**. Explicit Set may replace a dead member. Heal/ResetCombat can revive an unreplaced member with its original number. Missing IDs represent actual removal under existing v445 rules; no new durable restore system was invented.

Unseen owned nonretired squads, sorted by stable ID, are recorded in `knownControlSquads` and each assigned once to the first Set with size0. A newly recruited regiment therefore consumes two available numbers, possibly nonconsecutive. One free number means one half unassigned; no free numbers means `?`. Existing manually configured groups are never stolen automatically, and known unassigned squads are not renumbered on later HUD refresh. Assignment still filters commandable owned IDs and enforces at most one group per squad.

Same-run reconstructed objects and guest snapshots retain matching-ID groups and rosterOrder because the local containers survive state replacement. Existing actual snapshot/encounter callback tests exercise this. No order/group fields enter host simulation packets or checkpoints. A browser reload/rejoin that loses JS memory is outside this persistence contract. No database/localStorage/network metadata was added. Other players' labels remain the existing team-colored circles.

## Roster insertion algorithm

`rosterGroupReference(s)` returns the smallest currently assigned number among a deployment and its nonretired regiment partner. Assigned dead members count. One assigned half suffices; neither means Infinity/unassigned.

`reconcileViewerControls` removes permanently absent deployment IDs from rosterOrder without moving survivors, then calls `insertRosterDeployment(s)` only for IDs not already present. Recruitment's existing reconcile hook is unchanged. `insertRosterDeployment` appends fully unassigned newcomers. For numbered newcomers it examines all insertion slots and minimizes **higher-numbered existing cards to the left + lower-numbered existing cards to the right**, with earliest slot winning ties. This gives exact numerical insertion in an ordered roster, but never sorts existing cards in an unusual/manual future order. Complexity O(number of cards) per new card. Existing refs are read at recruitment time, reflecting current manual memberships; they never trigger a continuous sort.

`deploymentRoster(localOwner)` maps rosterOrder back to stable IDs. For another owner it returns ownDeployments without leaking private ordering. `slotAssignments` and `deploymentCapacityRange` continue to use the presentation list and the same costs; no extra capacity was created. `rosterCardsStamp` in part05 detects explicit list edits and deployment identity/name/cost/retired/family changes. Group/selection changes refresh labels without rebuilding card HTML or moving cards. A future authorized reorder UI can edit rosterOrder directly without changing identities; there is no such UI in this patch.

## Input and compact group UI

Part05 generates buttons/options once via MAX_CONTROL_GROUPS. `updateSelectionTools` hides only raw Set.size 0; unavailable groups stay visible subdued, with commandable/assigned count and accessible label. Number order is always ascending DOM order. Existing Select/Set/Add remains. Set/Add reveals one 1–8 number picker and ✓, so hidden groups are creatable. `useControlGroupButton` handles the same action for visible buttons or picker, returns to Select, and validates bounds.

Physical Digit keys are bounded by MAX; Ctrl still precedes Shift, making existing Ctrl+Shift an explicit documented Set alternative. No changes to modifier/typing/IME/repeat/phase guards, Ctrl+A, Shift-click, card checkboxes, regiment headers/halves, Q/E, skill focus or camera controls. See BROWSER_SHORTCUT_COMPATIBILITY; page.preventDefault cannot be promised across browsers. Original bindings and on-screen actions remain.

selectionTools/groupButtons wrap if needed. Existing pointer-transparent gaps and coarse-landscape camera clearance remain. ResizeObserver now also observes the tools so wrapped or newly visible picker/button height repositions above the roster without per-frame layout work.

## Preservation and tests

Only engine02 (organization/insertion),05 (group UI/key bounds/card stamp),08 (read-only diagnostic roster) change. Template/style/build version/supporting tools/docs also change. Entire engine01/03/03a/04/06/07/07b and transport are byte-identical to445; stat/formation/movement definitions and makeState-through-recruit/economy tail of02 remain byte-identical. No combat, movement physics, tactical dispatcher/pursuit, skills, upgrades, camera, renderer, training simulation, protocol or checkpoint changes.

403 cases pass:372 retained (17 adapted, exact inventory recorded),31 new. New cases cover all eight Set/Add/recall paths, hidden picker, dead reservation, lowest gaps, all 8 full, nonconsecutive/one-free regiment halves, four regiments/four capacity/eight groups, Lone 7 cost 2, all six Section6 insertion examples, unassigned reference, explicit-list future compatibility, full actual encounter flow, actual multiplayer snapshot callbacks, retirement/new-run cleanup. Adapted old cases are not counted as new; see UPDATED_EXISTING_TESTS_v4451.json.

Real browser smoke/limitations and screenshots: TEST_RESULTS_v4451. Physical Android and live WebRTC, including v440 F3 correction, remain unverified. Source identity and mock callback testing do not replace network/device testing. Release verifier also checks exact disposable rebuild and original v445 archive SHA. Current tools operate on4451; rollback separately with the original v445 kit, never overwrite it.
