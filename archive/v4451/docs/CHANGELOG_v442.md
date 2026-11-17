# Veilwards v4.42 — Phase 1 manual enemy targeting

- Tap/click an enemy with one owned squad selected to prioritize its basic attacks and pursue using existing navigation. The captured tile stays fixed; dead, removed or unreachable targets fall back to it. Existing Normal behavior continues during fallback and after arrival.
- Move/Hold cancels the override. Skill/formation behavior, combat math, ranges/cooldowns, upgrades, movement parameters, roster and legacy input remain. Enemy press locking avoids wrong-target/ground orders after movement/removal; camera gestures and Training placement retain priority.
- Added minimal transient host order state, confirmed target/fallback ring, cleanup at lifecycle boundaries, and authenticated/validated guest commands. Guests do not predict target acquisition/pursuit or resolve combat.
- Preserved protocol 438 / wire 10 / app ID v438 / checkpoint schema 2 and positional snapshot columns. Optional manual-target capability/projection permits legacy controls across versions; the new command is explicitly unavailable under an old host. Positive sequenced navigation orders reject stale replacements. This is tested with mocked callbacks, not certified live interoperability.
- 255 regression tests passed: retained 226 plus 29 new Phase 1 behavior cases. Both release formats rebuild exactly from the same source; original v441 rollback is retained.
- Not implemented: tactical icons/armed modes, Attack-Move, Defensive Position, multi-selection, numbered groups or new Q/E routing. See remaining-phases document for the agreed future design and unresolved decisions.

Browser evidence and limits are in TEST_RESULTS_v442.md. Real WebRTC and physical Android remain unverified, including the inherited v440 movement correction. This release does not resolve that verification gap.
