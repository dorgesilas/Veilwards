# Advanced controls — remaining phases after v4.42

The user authorized Phase 1 only, now implemented. Stop for review. Do not automatically implement the phases below. The exact user design is preserved in ADVANCED_CONTROLS_DESIGN_REFERENCE.md; it supersedes conflicting proposals in the older architecture plan.

## Phase 1 delivered / boundaries

One selected owned squad can receive an explicit enemy order. Host authority, fixed original grid destination, unlimited-distance manual pursuit, fallback, replacement/Hold and cleanup are implemented. New helper/state seams are documented in AI_HANDOFF_v442.md. All squads still have baseline Normal/Neutral behavior; no behavior assignment or persistent armed UI mode exists. Skills and autonomous support actions keep current targeting, including Mira's healing. Later phases must retain temporary manual targeting independently from persistent behavior.

## Recommended Phase 2 — persistent behavior and Attack-Move

Separate host-owned per-squad behavior from temporary manual target, original destination and engagement target/stage. Add only the approved compact command controls needed for the implemented modes; the eventual icons are red sword (Attack-Move), blue shield (Defensive Position), yellow circle (Normal). Armed choice persists viewer-locally for the NEXT battlefield order, while assigned squad behavior is host state. Strong colored outline indicates selected squads already assigned; brighter highlight indicates armed mode. Mixed-selection counts apply when Phase 4 exists. Do not replace shield/balanced/spear formations.

Attack-Move travels to a fixed commanded destination, acquires/engages along the route, resumes after engagements, and retains its assigned behavior on arrival. A manual target temporarily overrides acquisition; after death/unreachability, continue to its captured destination using assigned behavior, then maintain that behavior. Reuse 03 order helpers and marcher; 05 input, 04 feedback, 06 validated commands/confirmed state are integration points. Never overwrite the durable endpoint with pursuit waypoints. Keep skills, cooldowns and Main/Secondary math intact.

Acceptance: repeated engagements resume the original endpoint; arrival behavior persists; manual override and move/Hold interactions match approved priority; no client combat decisions; existing controls, formation/skill math and movement trajectories remain. Version/capability changes require explicit packet review, not an assumed blanket extension of manualTargetVersion.

## Recommended Phase 3 — Defensive Position

Add a fixed defensive anchor and host engagement/return stage. Travel to anchor while engaging enemies encountered; on arrival engage enemies entering the defensive area, automatically pursue only within the defined boundary, and return to anchor afterward. Direct manual targeting overrides automatic chase restrictions without an artificial manual leash. An explicit new command relocates the defensive anchor. Keep anchor separate from formation and temporary target position. Do not move formation-member offsets: they also affect Kael reach.

Detection and pursuit radii are NOT finalized: represent approved values as designer-configurable parameters with a defined distance metric; do not invent final balance numbers. Record real incoming attacker context only if retaliation requires it, without generating an extra attack action. Reuse existing pathfinding/acceleration/turning.

Acceptance: bounded automatic chase, fixed return anchor, invalid/dead target return, repeated incoming threats, manual override, ranged/support roles, unreachable-anchor handling, phase/death cleanup and honest guest feedback. No unlimited automatic defensive pursuit.

## Recommended Phase 4 — multi-selection, control groups and Q/E routing

Viewer-local selection set plus primary ID; host validates each dispatched squad order. Do not reorder state.squads or equate card position, group number, internal ID or capacity. Preserve individual Alpha/Bravo IDs, ownership and independent orders. Begin with per-squad commands and clear partial-acceptance feedback; no atomic batch is currently implemented.

PC design: Shift+click toggles membership; Ctrl+A selects all owned deployed units; 1–4 recall customizable groups; Ctrl+1–4 REPLACES a group; Shift+1–4 ADDS selection to a group. Each commandable unit belongs to at most one numbered group; units losing their previous assignment become `?` unless assigned elsewhere. All members show the group's number overhead. This intentionally supersedes current numbered-card selection/Shift+digit Bravo bindings only when this phase is authorized.

Regiments: Alpha and Bravo individually select/assign; whole regiment card selects both. Regiment-only groups use Q/E for corresponding Alpha/Bravo halves, including multiple regiments under one number. Mixed archetype groups must retain skill access rather than hijacking Q/E for regiments.

Mobile design: compact toggle boxes beside current card selectors and individual regiment icons; box toggles membership, ordinary selection area replaces selection for emergency focus. Preserve deployment-card layout, formation controls, camera drag/pinch/twist. Reserve long press for future reordering; do not use it for multi-select.

Q/E design in mixed groups: first eligible Lone skill; otherwise eligible Warband skill in left-to-right deployment-card order; skip cooldowns; regiment Q/E only in eligible regiment-only groups. A subtle glow identifies the next attempted ability. Preserve existing skill damage/cooldown/eligibility. Resolve ties/no-valid-target behavior before implementation; do not invent group skill spam.

Acceptance: ownership-filtered unique dispatch, mixed abilities/cooldowns, stable group identity and `?` labels after reassignment/death, both regiment halves/multiple regiments, PC modifiers, touch boxes, primary/camera focus, markers/counts, hydration/reset/encounter pruning. Group state is viewer-local unless a separately approved persistence/sharing requirement says otherwise.

## Designer decisions still required

1. Attack-Move acquisition distance/priority, stop-to-fight versus moving fire, pursuit/disengagement and destination-arrival behavior details. Broad travel/engage/resume behavior is approved; numerical detection policy is not.
2. Defense detection and chase radii, origin/metric and boundary semantics; retaliation priority, return delay/interruption and unreachable-anchor fallback; relationship with Hold and formation stances. Automatic chase is bounded; manual targeting remains unlimited.
3. Preserve or clear assigned behavior/anchors between waves/shops/encounters; manual overrides currently clear. Future anchors across map changes need an explicit persistence rule.
4. Group destination spacing and blocked-slot fallback; primary selection after toggle/removal; initial numbered assignments and group persistence; tie ordering for multiple eligible Lone Heroes and exact meaning of eligible for Q/E when no valid skill target exists.
5. Whether future manual targeting also aims manual skills or changes support/healer behavior. Current Phase 1 preserves their original rules. Approve fallback/retry semantics if dynamic terrain or temporary navigation blockers are added; current unreachable handling is static-grid reachability with no invented timer.
6. Capability/version strategy for later modes and richer group feedback. Existing optional manual-target extension is not proof those new semantics fit the same contract. Secure reconnect, host migration and departed-army policy remain separate work.

## Verification debt

Every later increment retains current tests and adds actual source/callback, pack/hydrate, replacement, lifecycle, rendering and input tests; release only after exact same-source dual-build verification. Real WebRTC and physical Android must still be tested. In particular, v440's movement correction retains that gap; v441, v442 and mocked or emulated tests do not close it.
