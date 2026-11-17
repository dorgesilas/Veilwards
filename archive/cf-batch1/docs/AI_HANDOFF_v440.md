# AI handoff — v4.40 F3 correction

Start at START_HERE_v440.md. Read the unchanged CODEX_AUDIT_v438.md and AI_HANDOFF_v438.md for source navigation/gameplay invariants, and AI_HANDOFF_v439.md for prior F1/F2 fixes. Those are historical records: F3 is now fixed and F4 remains open.

## Local presentation contract

- Authoritative movement/combat still runs only on the host. No wire fields or protocol numbers changed.
- `action` stores destinations immediately for solo/host. Guests store them after successful prediction validation in `predictGuestOrder`, tagged with the existing sequence number. Nothing extra is sent over the wire.
- `guestMoveAuthority` in 06 holds a bounded per-living-owned-squad copy of the most recently received raw host route and movement fields, captured BEFORE hydration interpolation/prediction mutates the entity. Routes are cloned; guest interpolation never consumes this cache.
- `discardGuestMove` acts only when pending sequence matches. It removes only that sequence's intent, copies the latest host route and movement presentation fields back, and reconnects to existing visual correction smoothing. An older acknowledgment cannot erase a newer pending order. Restoring a nonempty host route intentionally keeps its truthful route line; an idle host produces no false line/destination.
- An accepted ack keeps prediction until host snapshot echo; that echo removes pending prediction and retains the accepted endpoint for the pre-existing two-waypoint owner-route reconstruction.
- Two-second wall-clock expiry now runs in guest presentation even when no packet arrives or combat is paused. Snapshot-time expiry also clears only matching intent. Late snapshots remain authoritative and may legitimately show an accepted host route after local prediction timed out.
- Hold clears destination intent and supersedes the move. Rejecting Hold restores the latest host route. Death/removal/retirement and combat phase/wave/run/encounter transitions clear obsolete prediction/intent. Same-battle matching includes run identity and encounter index, not just wave number. Session leave clears the cache.

## Invariants and boundaries

Only 03 command/prediction presentation and 06 guest state/callback/presentation paths changed. Host marcher, movement constants, pathfinder, renderer, input controls, packets, combat and upgrade code are byte-identical to v439. Do not serialize the new cache or intent seq field. Never sort/reindex state.squads. Preserve ownership checks and host-only authority.

212 tests = unchanged v439 202 plus 10 new F3 cases. Test callbacks use mocked room transport; live WebRTC was NOT tested. Browser smoke is limited and does not certify Android performance. See CHANGELOG_v440 for evidence.

Future features: preserve baseline, trace state lifetimes/consumers, add meaningful behavior tests, change one domain, run full suite/build/verification, inspect diff and report limits. Do not silently repair F4 or redesign netcode under this handoff.

## Known limits, unchanged

No application-wide packet epoch/ordering protocol, secure reconnect, host migration or durable save. The patch uses existing sequence numbers and latest received snapshots; it does not introduce a new transport reliability guarantee. Extrapolated rendering is presentation, never authoritative simulation.
