# Current architecture notes — v4.45.1

Use alongside historical ARCHITECTURE.md and v445 handoff. These notes override only changed organization/presentation rules. No runtime module migration: build.py concatenates10 engine parts into one lexical scope.

| Source | Current integration points |
|---|---|
| 02_terrain_state_draft_and_shop.part | MAX_CONTROL_GROUPS, controlGroups, rosterOrder, clearViewerControls, reconcileViewerControls, assignControlGroup, rosterGroupReference, insertRosterDeployment, deploymentRoster, slotAssignments, deploymentCapacityRange. Existing recruit hook invokes reconcile; gameplay recruitment tail unchanged. |
| 05_ui_input_and_screen_flow.part | rosterCardsStamp, makeCards/ensureCards, useControlGroupButton, updateSelectionTools, positionSelectionTools, one-time group/picker creation and onchange/click bindings, Digit1–8 keyboard dispatch. |
| 08_game_loop_and_boot.part | Existing read-only __VEILWARDS_DEV__.selection() now exposes a copied roster ID list for diagnostics/tests. |
| index.template.html / styles.css | Hidden-number picker/Apply and dynamic group container; compact wrapped row with ResizeObserver height repositioning; version/help text. |
| build.py / tools | v4451 names, deterministic builds, exact v445 rollback/inventory/preservation/rebuild checks. |

Three separate identities: stable simulation squad ID; viewer's numbered Set 1–8; viewer's left-to-right deployment ID list. A regiment family ID is a fourth existing simulation relation, not one of those numbered groups. Multiplayer commands use actual squad IDs. The local list is not sent, serialized or used to calculate combat authority.

Flow: existing recruit or guest snapshot -> reconcile unseen squad IDs -> lowest raw empty Sets for each new identity -> insert only new deployment IDs -> card stamp -> card DOM order. Manual membership/selection -> update labels/visibility -> **no re-sort**. Same-run encounter state reconstruction -> reconcile IDs -> preserve both local containers. New run/owner/reset -> clear both. Death -> commandability filter while retaining membership/card identity. Retirement/removal -> prune only affected IDs.

Insertion reference = minimum assigned half number; unassigned newcomers append. Ordered roster gets normal numeric gap insertion. In unusual order, choose minimum numeric inversions at insertion, earliest tie; established relative order always wins. Algorithm and lifecycle detail: AI_HANDOFF_v4451. Future manual swapping can mutate the explicit ID list without a comparator fighting it; implementation remains deferred.

Host simulation remains authoritative. Protocol 438/wire 10/appIDv438/checkpoint 2, packet fields and actual simulation arrays are unchanged. Existing selection, tactical dispatch, route prediction, acceleration, pursuit, manual targets, Hold and skills use exactly the v445 code except shared viewer organization lookups. Combat/movement/formation/upgrade source preservation is checked by verifier.
