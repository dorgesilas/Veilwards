# Veilwards v4.40 — F3 multiplayer guest presentation correction

Date: 2026-11-09. Baseline: original v4.39 Complete Recovery Kit.

## Implementation

Only two engine files changed: 03 command/prediction presentation and 06 guest snapshot/callback/presentation logic. The host move/apply/update algorithms, speeds, acceleration, turn rules, pathfinding, formations, combat/skills/upgrades, selection, PC/Android input handlers, renderer and CSS/HTML are unchanged.

- Guest destination intents now carry the existing local command sequence. This field is never serialized.
- A viewer-local cache retains the latest raw host movement fields and route before guest interpolation mutates them. Cached routes are copied rather than shared with consumed/extrapolated paths.
- Matching negative orderAck clears only that order's pending prediction and intent, restores the latest host route/fields, and rejoins existing position smoothing/large-correction snapping. Idle host state draws no false destination/route. A genuine nonempty host route remains visible.
- Late results for superseded commands do nothing. Accepted ack preserves prediction until the host snapshot echoes the command sequence; accepted endpoint reconstruction remains unchanged.
- Two-second wall-clock timeout now cleans prediction/intent even without further snapshots, including while paused. Snapshot-time expiry uses the same sequence-scoped intent cleanup. Existing timeout notification text is retained.
- Hold supersedes a move and clears intent; rejected Hold restores the host route. Dead/removed/retired squads and phase/wave/run/encounter changes purge obsolete local data. Same-battle matching includes run identity/encounter index. Leaving a session clears the cache.

Protocol **438**, wire schema **10**, app ID **io.itch.veilwards.p2p.v438** and checkpoint schema **2** remain unchanged. Packet fields, column layouts and command formats are unchanged. No compatibility migration is required; real mixed-version sessions were not tested. The guest must use v440 to receive its presentation fix.

F1/F2 fixes are retained. F4 remains open. No manual targeting, multiselection, balancing, new mechanics or architectural conversion.

## Regression verification

**212 passed, 0 failed, 0 skipped, 0 cancelled.** Python 3.12.14 / Node 24.22.1. Existing v439 test file is retained verbatim as the prefix; exactly 10 newly appended F3 tests. The initial nine-case probe against unmodified v439 produced eight failures and one pass (accepted-order preservation); the paused/snapshot expiry case was then added as additional coverage.

The new tests execute actual configureActions callbacks, useGuestState hydration and updateGuestPresentation with a mocked room and controlled local clock. They assert:

1. Matching rejection clears pending/intent and restores the newest host route received while prediction was pending.
2. Idle host state leaves zero false route lines/destinations.
3. Late rejection/acceptance cannot erase a newer rapid order.
4. Accepted ack/host echo preserves normal prediction and endpoint behavior.
5. Expiry without another snapshot restores host presentation; late rejection cannot erase a subsequent order.
6. Hold supersedes the move; rejecting Hold restores the host route.
7. Death, removal and retirement clear prediction and intent.
8. Shop and same-wave encounter transitions clear old prediction, including same-run encounter index changes.
9. Non-host acknowledgments are ignored; visual route consumption cannot consume cached authority; repeated restoration and existing large-correction snap remain correct.
10. Snapshot expiry and paused wall-clock expiry clear stale intent.

## Release validation

- Both release formats build from the same ten-part source.
- python tools/verify.py checks source/tool/doc/release hashes, ZIP parity, syntax, all 212 tests, a disposable exact rebuild comparison and the untouched v439 rollback.
- Complete Recovery Kit is extracted into a fresh directory and verified before delivery; packaged entries are compared to staged files.
- Limited headless Chromium 156.0.8078.79 smoke at 1280x800 passed for Solo HTML and multiplayer index: Three.js r180 boot/render, Training Ground placement, menu reset, solo draft/combat, no page errors. This is not a live multiplayer session.
- Browser dependency requests used exact TLS-verified curl-fetched pinned Three.js text to accommodate the cloud Chromium proxy CA trust mismatch. Software-rendering support was enabled. These checks do not certify native CDN delivery or physical GPU performance.

## Unverified and unchanged limitations

No actual live WebRTC session, real mixed-version connectivity, physical Android touch/performance, physical PC GPU benchmark, NAT/TURN, itch.io iframe deployment or complete organic six-wave run was tested. Callback tests are not a transport test. Application-wide epoch/replay ordering, reconnect and host migration remain unchanged; the correction uses latest received host snapshots and existing sequences rather than inventing new protocol guarantees.

The untouched v439 Recovery Kit, direct releases and manifest are under rollback/v4.39. Earlier history is retained inside the original ZIP. Read START_HERE_v440.md and AI_HANDOFF_v440.md before continuing development; prior design/audit documents remain historical records.
