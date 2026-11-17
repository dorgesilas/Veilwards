# User design reference — received 2026-11-09

Preserved request for provenance. Phase 1 implementation status is in AI_HANDOFF_v442.md; remaining work requires fresh authorization.

# VEILWARDS — ADVANCED TACTICAL CONTROLS DEVELOPMENT

You are continuing development from the latest verified Veilwards Recovery Kit, currently v4.41 unless a newer verified baseline exists.

Read the latest AI handoff, technical audit, and relevant source files before implementing anything.

We have finalized the broad design for a new tactical-order and multi-selection system. This document is the design reference for the next four development phases.

**IMPORTANT: Implement PHASE 1 ONLY in this task. Do not implement the entire system at once.**

## Overall Design

### A. Tactical command modes

Three compact icons will eventually appear in the designated right-side HUD area:

- Red sword — Attack-Move.
- Blue shield — Defensive Position.
- Yellow circle — Neutral/Normal.

The icons represent the player's persistent armed command choice, while each selected unit retains its individually assigned tactical behavior.

The UI has two visual states:
- Strong colored outline: one or more selected squads currently have that behavior.
- Brighter highlight: this is the command currently armed for the next battlefield order.

For mixed selections, display the number of selected commandable squads assigned to each mode.

Do not replace the existing formation system.

### B. Manual targeting

Tapping an enemy with friendly units selected issues an explicit attack order.

Rules:
- Prioritize the manually targeted enemy.
- Pursue without an artificial distance limit.
- If the target dies or becomes permanently unreachable, continue toward the destination captured when the command was issued.
- While traveling to that destination, engage enemies according to the assigned tactical behavior.
- After arrival, maintain that behavior.
- Manual targeting does not permanently replace Attack-Move, Defensive Position, or Neutral behavior.
- The destination must not drift as the enemy moves.

### C. Attack-Move

- Move toward the commanded destination.
- Acquire and engage enemies encountered along the route.
- Resume traveling after engagements.
- Maintain the assigned Attack-Move behavior upon arrival.

### D. Defensive Position

- Travel toward the designated defensive anchor, engaging enemies encountered en route.
- On arrival, automatically engage enemies entering the defensive area.
- Pursue automatically acquired targets only within the defensive boundary.
- Return to the fixed anchor afterward.
- Direct manual targets override automatic pursuit restrictions.
- An explicit new command can relocate the defensive anchor.

The exact detection and pursuit radii are not finalized. Treat them as designer-configurable parameters, not final balance values.

### E. Multi-selection

PC:
- Shift + Click adds/removes units from the current selection.
- Ctrl + A selects all owned, deployed units.
- Keys 1–4 select customizable control groups.
- Ctrl + 1–4 replaces a numbered group with the current selection.
- Shift + 1–4 adds the current selection to a group.
- Units removed from their previous numbered assignment become unassigned (`?`) unless assigned elsewhere.
- Each commandable unit belongs to at most one numbered group.
- All units in the same group display that group's number above their heads.

Regiments:
- Alpha and Bravo are individually selectable and assignable.
- Selecting the whole regiment card selects both detachments.
- A regiment-only group can use Q/E to select its Alpha/Bravo detachments.
- Multiple regiments grouped under one number can select all corresponding Alpha or Bravo detachments together.
- Regiment Q/E selection must not hijack hero skills in mixed-archetype groups.

Mobile:
- Add compact multi-select boxes beside the existing card selection controls and individual regiment icons.
- Tapping a box adds/removes that unit from the selection.
- Tapping the normal selection area replaces the selection with that single unit for emergency focus.
- Preserve camera gestures, bottom deployment-card layout, and existing formation controls.
- Reserve long-press card interactions for future card reordering rather than multi-selection.

Do not equate display-card positions, assigned hotkeys, internal squad IDs, and recruitment capacity.

### F. Q/E priority

In mixed groups:
1. Eligible Lone Hero skill takes priority.
2. Otherwise, eligible Warband skills follow left-to-right deployment-card order.
3. Abilities on cooldown are skipped.
4. Regiment Alpha/Bravo Q/E selection applies only to eligible regiment-only groups.

A subtle glowing indicator must identify which ability the next Q or E press would attempt.

Do not modify skill cooldowns, damage, or eligibility rules.

## IMPLEMENTATION AUTHORIZATION — PHASE 1 ONLY

Implement manual enemy targeting and the minimum shared order-state foundation necessary for subsequent tactical controls.

Required:
- Identify and preserve existing selection, movement, AI and combat behavior.
- Introduce host-authoritative manual target orders.
- Validate unit ownership and enemy target identity.
- Preserve the target's original destination.
- Handle target death, removal, unreachable targets, command replacement, Hold, and phase transitions.
- Ensure Training Ground continues using the proper combat logic.
- Add meaningful behavioral regression tests.
- Ensure guests cannot authoritatively resolve combat.
- Keep the existing UI and movement controls intact except for the necessary enemy-click targeting behavior.

Do not implement the three tactical icons, Attack-Move, Defensive Position, multi-selection, control groups, or new Q/E routing yet.

Where future behavior depends on unresolved design details, document the required decision rather than inventing one.

## Verification and Delivery

Run all existing and new regression tests.

Verify that Solo and Multiplayer builds are generated from the same source.

Preserve current combat calculations, unit formations, movement speeds, upgrades, and network compatibility.

Perform browser checks where possible, and distinguish them from live WebRTC and physical-device testing.

Create the next versioned release with:
- Standalone Solo HTML.
- Multiplayer itch.io ZIP.
- Complete Recovery Kit ZIP.
- Updated changelog and AI handoff.
- A document recording the remaining advanced-controls implementation phases and unresolved decisions.

Preserve the previous release as an untouched rollback.

Upload all three builds to a new versioned folder inside our established shared Google Drive directory.

**Do not continue automatically to Phase 2. Stop after Phase 1, report findings and test results, and leave the project ready for review.**
