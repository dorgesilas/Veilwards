# Veilwards REL-04B technical delivery

29 November 2026 · Candidate for focused independent verification

| Revision | Identity |
|---|---|
| Accepted development branch `dev/optimization-foundations` | `7919d4a94d85a65264abd13466d9fb321de2f0f9` |
| Accepted runtime tree | `3864025fe38bccdc5b73a8375aa208c9c479d50a` |
| Rejected REL-04 candidate and direct parent | `24ad46333d673e8b0eb41b0e870d441a3266dba8` |
| Rejected runtime tree | `e90f6ea61b2c51e69aff65c03fe11cb847534c29` |
| Rejected full tree | `e339f34cadfcea96cd3fbf5337279456f6e11073` |
| REL-04B candidate on `dev/rel-04-network-lifecycle` | `c1562e1c5f5a8305ef83e243d465277c1ce917f4` |
| REL-04B runtime tree | `9eddb972f45ea5df6626bf972dc09ef6f310b2c5` |
| REL-04B full tree | `3cde1d5a15e545c56c06c47180cc56ad54db8b28` |

[Exact corrective diff](https://github.com/dorgesilas/Veilwards/compare/24ad46333d673e8b0eb41b0e870d441a3266dba8...c1562e1c5f5a8305ef83e243d465277c1ce917f4) · [Previous REL-04 delivery and lifecycle evidence](https://github.com/dorgesilas/Veilwards/tree/2b8b13bb99641244c35c65e3ca30e01d350d4599/rel04)

## Reproductions and corrections

| Finding | Rejected REL-04 | REL-04B |
|---|---|---|
| REL04-V01, invite overwrites stale authority | The stale warning wrote to `netStatus` once. Clipboard success and failure subsequently replaced it while authority stayed stale. | Separate lobby and battlefield status regions show persistent authority health. Clipboard results keep their own feedback, and current or retired invite operations leave authority health alone. |
| REL04-V02, combat warning lags | Internal staleness changed at 3.001 seconds. The HUD still displayed its ordinary statistics at 3.999 seconds, then added a warning at 4.000 seconds. The stale text also stayed on screen after a valid snapshot until the next HUD sample. | The separate battlefield indicator appears in the 3.001-second callback and clears in the current snapshot handler. Both transitions leave the statistics text unchanged until the ordinary sample. |
| REL04-V03, reconnect resets allocator | Native WebRTC delivered three accepted Holds with sequences 1–3. The same peer recovered its seat, then sent 1–3 again. The Host retained sequence 3 and rejected all three. Sequence 4 eventually succeeded. | The returning Guest initializes its allocation floor from its own squads' accepted sequence history in the current snapshot. The first new Hold is sequence 4 and the Host accepts it immediately. |

[Controlled predecessor reproductions](evidence/predecessor.tap) · [Native commands and recovery](evidence/live-webrtc.json)

## Authority presentation contract

The current Guest initially shows that it is waiting for its first Host update. The existing three-second freshness check marks authority stale until a valid snapshot arrives from the current Host. The state transition draws the relevant status immediately in the animation callback or snapshot handler. The lobby status remains visible when the invite or connection diagnostics change. Combat statistics retain their existing one-second sampling cadence and wording. Host departure, goodbye, session detach and fatal containment retire the indicators. No new timer or render loop is involved.

## Command sequence ownership

The Host owns squad authority, reserved seats and each squad's last accepted sequenced order. The continuing Host authenticates returning peers through Trystero peer identity, and only the existing reserved-seat path admits the same peer to its old combat slot. Guest detach clears its allocator, predictions and pending targets. The current authenticated Guest snapshot may advance the room's single allocator to the highest safe integer accepted sequence across its own squads. Foreign squad sequences are excluded. The next command uses a new value above that floor and all locally allocated orders. Older snapshots cannot rewind the floor, including while a prediction or tactical acknowledgement is pending.

Stage restoration may reset the Host's per-squad order history. The continuing Guest admission keeps its monotonic allocator to avoid matching new predictions with acknowledgements from earlier combat. Its existing phase, wave, run and encounter checks still retire the relevant pending movement and tactical state. New or recruited squads share the allocator. A new room starts with a fresh allocator and imports only the current seat's snapshot data. Existing Host checks for duplicate sequences, ownership, valid targets and current command eligibility remain in force. No commands are replayed. If all safe integers were exhausted, the Guest declines another sequenced send.

The existing version 10 snapshot already carries `lastMoveSeq` in each squad record. The wire format, Host validation, and acknowledgement payload are preserved. A positive acknowledgement still reports timing for movement, while the authoritative echo retires the matching prediction. Tactical target acknowledgement clears only its matching pending target.

## Native WebRTC and admission boundary

Both builds admitted the test Guest to slot 2 and accepted Holds 1–3 before disconnect. The rejected build restored the same peer and seat, rejected Holds 1–3 after rejoin, then accepted 4. REL-04B accepted Holds 4 and 5 immediately after the current combat snapshot. Each accepted order was observed in authoritative state, the corresponding acknowledgement reached the Guest, and the snapshot retired its prediction.

In the second candidate recovery, the Host had applied Hold 6 and its acknowledgement was waiting for its channel to drain. Guest Hold 7 was waiting in the other direction. After the channel closed, both sends failed with `data channel stopped draining` and the Host's last accepted sequence remained 6. The same peer regained slot 2 and issued fresh Holds 7 and 8 successfully. Move 9, Attack 10, and Tactical 11 also succeeded. The Host rejected a duplicate and earlier sequence and left an unauthorized squad unchanged.

An earlier harness rerun timed out at repeated entry. The final harness waits for same-code retirement to complete and checks Guest admission separately from receipt of a combat snapshot. It uses the next normal Host publication opportunity if the Guest is still in the lobby. The clean candidate completed that procedure without a production change. [Native harness](evidence/rel04b-live.mjs) · [Native WebRTC results](evidence/live-webrtc.json)

The pinned Trystero core uses reliable ordered channels for compact command and acknowledgement messages. The room accepts frames only from its current peer binding, and its action wire rechecks that binding after a buffer wait. Peer cleanup removes the old active binding and clears transfer state. Same-connection room reuse retains ordered delivery and the room handshake gates normal data. The test exercised voluntary seat rejoin and a separate native channel failure with sends pending in both directions. The observed old sends settled as transport failures. These source checks and native results support retaining the existing wire contract for the pinned transport. Physical networks, a changed transport, and broader protocol guarantees are outside this evidence.

The REL-04 room-generation boundary and per-peer snapshot transfer tokens are preserved. The six-tick forced backpressure window delivered all six updates to the healthy Guest while one slow transfer stayed in flight. The local run also checks ordinary publication and Guest WebGL restoration. REL-04's independently matched scheduler replays remain applicable. [Previous scheduler and publication study](https://github.com/dorgesilas/Veilwards/blob/2b8b13bb99641244c35c65e3ca30e01d350d4599/rel04/README.md)

## Verification and artifacts

- The exact clean candidate passed 1,028 gameplay tests, 31 benchmark tests, and Batch 1 numerical comparison. [Node verification](evidence/verify.tap)
- Chromium passed all 97 cases, including the 91 established cases and six REL-04B cases, with zero failures, skips, or cancellations. The six new cases cover clipboard success and failure, both combat freshness transitions, native-share and retirement handling, first Hold after recovery, and allocator ownership across squads, acknowledgements, stage transitions, recruitment and a new room. [Full browser verification](evidence/browser.tap)
- The scheduler replay compared the rejected REL-04 revision with the clean REL-04B source. All 14 Host and Guest replays from 30 through 165 Hz matched simulation progression, render counts, callback requests, snapshot opportunities and ping cadence. The VM boundary medians were 2.30 and 2.82 µs per callback in this run. These software samples are separate from hardware performance. [Scheduler results](evidence/scheduler.json)
- The local native WebRTC runs are separate from automated regression totals. In both runs the healthy Guest received six of six updates under forced peer buffering, the slow Guest received zero while blocked, and Host simulation advanced 0.36 s. Each run completed the pending slow transfer after release.

Both playables embed the candidate identity and `dirty:false`. A second clean checkout reproduced them byte for byte. ZIP integrity passed and the root contains `index.html`, `game3d.mjs`, and `p2p_transport.mjs`. Tests and instrumented transport adapters stay in reviewer fixtures.

[Solo HTML](Veilwards-REL-04B-c1562e1c-Solo.html) · [Multiplayer ZIP](Veilwards-REL-04B-c1562e1c-Multiplayer.zip) · [SHA-256 manifest](SHA256SUMS.txt)

## Independent review

1. Build exact clean checkouts of rejected REL-04 and REL-04B using `python3 build.py`. Verify both source trees and both pinned artifacts with `sha256sum -c SHA256SUMS.txt`.
2. Run the controlled browser file from the candidate in predecessor mode, then normally. Use Chromium, Node with `playwright-core`, Three.js 0.180.0 and Python with `jsonschema`. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` as needed.
3. Extract `@trystero-p2p/core@0.26.0` to get its `dist` directory. Run the native harness against both builds. The local signaling adapter uses BroadcastChannel only for signaling. The managed Chromium run used an isolated loopback TURN relay over TCP. Setup is in the previous REL-04 report.

```sh
REL04B_PREVIOUS_DIST=/path/to/rejected/dist node --test tests/network-lifecycle.browser.mjs
node --test tests/network-lifecycle.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
TRYSTERO_CORE_DIR=/path/to/core/dist REL04_TURN_URL='turn:127.0.0.1:34789?transport=tcp' \
  node /path/to/evidence/rel04b-live.mjs /path/to/rejected /path/to/candidate
```

Public signaling, physical Android and four-player acceptance, and sustained hardware performance remain open.
