# Veilwards — deferred advanced RTS command system

Recorded from the v4.34 user playtest (2026-11-07). This is a **design backlog**, not an implemented v4.35 feature. Keep within Phase 2 non-Ascension roadmap, not tied to deferred performance work.

## User observations

- Regiment Inspired Strike appears to work. Current auto-targeting chooses the nearest enemy because there is no explicit manual attack targeting. This is acceptable during the present upgrade testing phase.
- Wren Piercing Strike appears to work, but numeric damage balancing/review is deliberately deferred until more gameplay data exists.

## Requested future controls

- **Manual enemy targeting** for one selected squad or detachment, with distinction between target attack and ground move.
- **Attack-move** RTS command that advances toward a destination while engaging valid enemies en route.
- **Multi-select** across multiple squad HUD/cards, including the four player slots, without breaking mobile touch usability or keyboard quick-select.
- **Paired Regiment selection** / issuing coordinated commands to both Alpha and Bravo detachments of the same regiment (currently Q/E are independent).
- Potential formation/group orders and a clearer command indication, to be interviewed separately before implementation.

## Design safeguards (not yet decisions)

- Keep independent regiment detachment micro viable and preserve existing solo/Android + PC/WebRTC cross-platform behavior.
- Do not silently add new controls or hotkey conflicts; review keyboard shortcuts, touch selection and the central squad hitbox first.
- Confirm user intent, ally ownership and host-authoritative order validation before writing commands; distinguish selecting multiple *cards* from selecting all soldiers within a unit.
- Assess command priority (move, hold, attack, attack-move), targeting when target dies, and how commands interact with AI companions in later interviews.

## Current development priority

Complete non-Ascension upgrades and other core systems first. Performance optimization follows non-Ascension work; Ascension follows performance. Detailed damage review and advanced-controls implementation are deferred, not abandoned.
