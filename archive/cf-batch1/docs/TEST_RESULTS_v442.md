# Test results — v4.42 Phase 1

Date: 2026-11-09. Node 24.22.1, Python 3.12.14. Source baseline: verified v441 kit (archive SHA-256 fe23f863d8c6792d5a30ab87c5d665c963034978ce30c372e2af0e7d29fbb3b8).

## Automated behavior results

- Original v441 baseline: **226 passed; 0 failed/skipped/cancelled**.
- v442: **255 passed; 0 failed/skipped/cancelled** = 226 original cases retained byte-for-byte plus **29 new Phase 1 cases**. Command: `node --test --test-reporter=tap tools/regression.test.mjs`. The original cases are not counted as new.
- New tests execute actual order logic, grid pathfinding/marcher, combat, pointer handlers, authoritative multiplayer callbacks, guest hydration/presentation and marker drawing. The complete mocked guest-to-host-to-guest path is covered. They do not establish live WebRTC delivery or physical-device performance.

## New test cases (29)

1. manual pursuit captures a fixed destination while tracking a moving enemy.
2. explicit basic target priority preserves range, cooldown and Main semantics.
3. explicit target overrides Kael basic preference without changing coordination math.
4. target death resumes the captured tile instead of its latest position.
5. target removal falls back, and a new enemy is never silently substituted.
6. static unreachable target falls back only after firing-tile reachability fails.
7. disconnected enemy tile still permits a reachable ranged firing position.
8. fallback arrival and unreachable fallback finish without altering formation or timers.
9. valid move and Hold replace pursuit; invalid move preserves it.
10. invalid manual mutator calls cannot replace a valid order or bypass authority.
11. formation and manual skills keep their established rules and do not replace the order.
12. Lone cast pause and movement resumption survive a new manual order.
13. Mira keeps healing rather than receiving a new damaging basic attack.
14. phase cleanup stops only tactical routes and checkpoint restore excludes orders.
15. death and retirement clear tactical orders without transferring identity.
16. real Training reset and Clear All purge orders, preserve upgrades and prevent recycled-ID intent.
17. actual enemy pointer callbacks lock identity and original tile through movement.
18. removed pressed enemy consumes tap; enemy drag/pinch/cancel never issue an attack.
19. right-click remains forced move and friendly selection still precedes enemy targeting.
20. actual host callback validates target identity, owner, phase and malformed fields.
21. stale attack/move/Hold callbacks cannot replace newer accepted squad orders.
22. pack/hydrate projects confirmed orders without changing wire columns or checkpoint schema.
23. old host disables only new targeting while legacy moves remain usable.
24. welcome handles both legacy and capability-advertising host packet shapes.
25. targeting supersedes old visual move; late target rejection cannot clear newer move.
26. target acknowledgment and timeout clean only matching pending requests.
27. confirmed marker follows target, fallback marks fixed destination, new move hides stale target.
28. complete mocked guest command to host callback, ack, snapshot and visual roundtrip.
29. target requests and confirmed markers are pruned on host phase/death/removal snapshots.

## Release / preservation checks

`python tools/verify.py` checks all source/tool/doc and artifact hashes, syntax, 255 tests with zero skips/cancellations/failures, the untouched v441 archive/direct releases/manifest, all original regression bytes plus exactly 29 appended cases, multiplayer ZIP parity, and an exact disposable same-source rebuild of both editions. A fresh extraction of the final Complete Recovery Kit is independently verified before delivery.

All 93 original v441 baseline files remain unchanged. Six source parts changed: 02, 03, 04, 05, 06 and 07b. The combat-effect/upgrade registry (03a), run/checkpoint controller (07), boot (08), template, CSS and transport module remain byte-identical. Gameplay formulas, cooldown constants, march/pathfinding functions, formation definitions and skill targeting are preserved. Explicit basic target priority is the authorized behavior change.

## Browser evidence

**4/4 passed, zero page errors:** Solo HTML and Multiplayer index at desktop 1280×800 and touch/mobile-emulated 844×390. Browser: Chromium 156.0.8078.79 built on Debian GNU/Linux 13 (trixie).

See BROWSER_SMOKE_v442.log and `tools/browser_smoke_v442.cjs` for the completed bounded checks. The script boots the Solo HTML and multiplayer index, places a real squad through Training UI, supplies a controlled passive-enemy fixture, issues a real canvas mouse/touch tap, checks the captured destination, removes/moves that target via fixture, verifies fallback, cancels with Hold, and enters a normal solo draft. Desktop Hold uses H; mobile fixture Hold uses the actual command entry point. These are controlled smoke scenarios, not organic complete runs.

Pinned Three.js 0.180.0 module requests are fulfilled using TLS-verified curl bytes because Chromium's separate cloud trust store previously rejected the proxy CA. Software-rendered Chromium is not PC GPU/device performance evidence or proof of ordinary end-user CDN delivery. Touch emulation is not physical Android validation.

## Not verified

- Real host/guest WebRTC, mixed-version live peers, NAT/TURN and itch.io iframe delivery. Optional capability/legacy packet compatibility is covered by callback/packet tests only.
- Physical Android, real PC hardware performance, full six-wave organic playthrough and exhaustive upgrade combinations.
- Secure reconnect, host migration, durable saves or general application snapshot ordering; those capabilities were not added.
- **v440's movement correction still requires real WebRTC and physical Android verification. v441/v442 do not resolve that gap.**

No Phase 2 feature, tactical mode icon, Attack-Move, Defensive Position, multi-selection, control group or new Q/E routing is implemented.
