# Roster selection and deployment capacity (v4.23)

## Two separate concepts

- **Deployment capacity:** Up to four per player; Lone Hero costs two initially, three after Champion promotion, four after Legend promotion. Normal Hero+Army and paired Regiments cost one; the second regiment half (`cost=0`) is not a second deployment.
- **Keyboard roster positions:** One number per controlled deployment, **regardless** of capacity cost. Use 1–4, the HUD cards, or double-tap/double-press for camera center. Regiment Q/E (Alpha/Bravo) share their roster number and maintain distinct squad IDs; Shift+number remains a shortcut for Bravo.

## Display ordering

`deploymentRoster(owner)` in engine section 02 constructs a deterministic, viewer-independent projection. All `hero` and `lone` archetypes are first, newest recruited hero first (descending stable ID), with regiment deployments afterward in recruitment order (ascending ID). On recruiting a hero, it becomes keyboard 1 and every existing unit shifts to the next available number. **Never reorder or re-index `state.squads`: id is used in all battle commands, groupId relationships, checkpoints, replay/event references and network packets.**

`slotAssignments()` now returns compact selectable deployments, followed by ONE empty card per genuinely free **capacity point** (up to four). It never creates phantom `reserved` keyboard entries. `deploymentCapacityRange(s)` calculates a separate 1-based physical capacity interval. `deploymentSlotIndex(s)` and `fieldSlotLabel(s)` return the keyboard number; the field label is never `1–3` for a three-capacity hero.

Example: recruit Regiment A and Regiment B (1 capacity each); recruit Lone Hero (2 capacity). The HUD shows `1` Hero (CAP 1–2), `2Q`/`2E` Regiment A (CAP 3), `3Q`/`3E` Regiment B (CAP 4). Keys 1,2,3 work; key 4 is unassigned. IDs remain unchanged. Another case: Lone Hero costs 3 after promotion and a regiment costs 1; the hero is key 1 (CAP 1–3), regiment key 2 (CAP 4).

## Upgrade/rank design seam

Current shop Upgrade (+level/stats/mutation) and Promote (+Lone Hero skill, +capacity) remain unchanged. The roster policy belongs in `deploymentRoster`, independent from draft/shop logic. A future manual reorder feature should set/serialize an explicit sort order, then update the multiplayer wire schema and run checkpoint persistence; do not reuse cost slots as hotkeys. More roguelite upgrade branches, node rewards or extra deployment-capacity systems should call `usedSlots` and `freeSlots` for rules and `deploymentRoster` only for display.

## Regression/compatibility

`tools/regression.test.mjs` tests recruitment after regiments, 2->3 capacity promotion, keyboard Q/E, field badges, capacity intervals, snapshot identity and inter-encounter checkpoint stability. Same P2P PROTOCOL 414 / wire v6 because ordering derives solely from already-synced `id`, `archetype`, and `cost`. It is deliberately not a gameplay state mutation; older v4.22.1 clients use different UI numbering, so coordinate version during multiplayer playtests even though packets remain valid.

## Remaining checks

Live Android landscape/portrait HUD legibility, double-tap after recruitment, double-key camera center, and two-device multiplayer tests still need to be performed. Solo output must remain a direct HTML link; multiplayer is a separate itch.io ZIP; recovery is its own ZIP.
