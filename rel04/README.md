# Veilwards REL-04 technical delivery

29 November 2026 · Candidate for independent verification

| Revision | Identity |
|---|---|
| Accepted development on `dev/optimization-foundations` | `7919d4a94d85a65264abd13466d9fb321de2f0f9` |
| Accepted runtime tree | `3864025fe38bccdc5b73a8375aa208c9c479d50a` |
| Accepted full tree | `c1a8c82f27de013040ae4ad02c1590e446ebe325` |
| Candidate on `dev/rel-04-network-lifecycle` | `24ad46333d673e8b0eb41b0e870d441a3266dba8` |
| Candidate runtime tree | `e90f6ea61b2c51e69aff65c03fe11cb847534c29` |
| Candidate full tree | `e339f34cadfcea96cd3fbf5337279456f6e11073` |
| Official `v4.46` target | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

[Accepted PR #12](https://github.com/dorgesilas/Veilwards/pull/12) · [Exact source diff](https://github.com/dorgesilas/Veilwards/compare/7919d4a94d85a65264abd13466d9fb321de2f0f9...24ad46333d673e8b0eb41b0e870d441a3266dba8) · [REL-02 containment evidence](https://github.com/dorgesilas/Veilwards/blob/7919d4a94d85a65264abd13466d9fb321de2f0f9/docs/rel-02-frame-failure.md) · [REL-02D delivery](https://github.com/dorgesilas/Veilwards/tree/5eb89c5a8d355385a72f3e5c5d3f57611ce8215f/rel02d) · [REL-03B delivery](https://github.com/dorgesilas/Veilwards/tree/eed26c62924ab9439161dc3a3beab0465e154c53/rel03b)

## Reproductions and corrections

| Finding | Accepted baseline | Candidate |
|---|---|---|
| Retired send completion | When room A settled during a pending room B send, the shared flag became false and the next publication started a second send for B. The same result followed rejection, which also logged a retired error. | An operation can release only its own peer slot, within the session and action set that started it. Retirement aborts the operation and clears its owner. Old settlement or rejection leaves the current slot and diagnostics alone. |
| V09 explicit same-room overlap | The real Join handler called the transport for the same code while close was pending. An adapter retaining its cache until close completion handed the old object back to the live session. The pinned Trystero implementation released its occupied-room entry synchronously and a separate probe obtained a distinct room while close was pending. | Same-code Join and Host are blocked before calling the transport while the prior close is pending. A rejected or synchronous failed close quarantines the code, leaves other room codes available, and exposes another close attempt and reload. A successful close allows entry. A defensive channel identity check rejects previously retired objects. |
| Slow peer gates healthy publication | The pinned core submits a broadcast to each target under a single `Promise.all`. A healthy peer can receive the first snapshot while the shared application flag stays set until a slow peer drains. Six attempts delivered only one update to the healthy peer in the controlled app reproduction. | A separate targeted send owns each admitted peer slot. A busy peer is skipped for the current tick. The next eligible tick prepares current state. No application backlog accumulates. The healthy peer saw all six updates while the slow transfer was pending. |
| Guest visible authority freshness | The last handshake status could say connected indefinitely while authoritative snapshots stopped and transport still appeared present. | After three seconds without authority, the Guest shows delayed updates in the lobby or combat HUD. A valid current snapshot clears that indication. Transport departure or Host goodbye returns the Guest to the lobby with the appropriate reason. Existing presentation and command paths remain in use. |

The earlier REL-01A stale-send record and REL-02 V09 notes were recovered. The accepted REL-02D and REL-03B coverage was carried forward. The OPT-R01 and EXT-R01 topics supplied in the brief were checked against the exact baseline and pinned transport. Full copies of those two reports were unavailable in the repository and supplied materials. [REL-01A trace](evidence/rel01a-sends.jsonl) · [Baseline browser reproductions](evidence/baseline.tap) · [Pinned transport wire experiment](evidence/rel04-core-wire.json)

## Network ownership contract

One existing `net.session` invalidates application continuations on room entry, detach, and fatal containment. Inbound handlers also require their original action set. An active action can mutate only the current room, and its normal role, peer and command checks still apply. The detached-record registry owns close work by room code. Snapshot operation tokens are local to peers in the current session. No second room generation counter was added.

| Entry or operation | Ownership, reads and valid effects |
|---|---|
| Host creation, Guest entry, room configuration | The form supplies the code and name. A current, nonfatal entry owns the awaited module result, synchronous join, and action registration. A retired import completion cannot join or set diagnostics. A different room may open while an old code is closing. |
| Discovery, handshake, seat assignment | Join error and action callbacks capture entry identity. Discovery queues hello for the current Guest attempt. Hello uses the Host's authenticated transport peer and its existing seat rules. Welcome in a connecting Guest requires the declared Host in slot zero. Existing reservation rules govern a returning same-peer identity. |
| Peer membership and departure | Current callbacks update the roster, pending discovery and the battle's existing owner reservations. A departed peer's active snapshot is detached and aborted. Guest loss of its current Host returns to the lobby. |
| Periodic and targeted snapshots | The Host's established tick or targeted re-admission uses the committed authoritative state. Both share one transfer slot per admitted peer. Completion requires the generation, action set and exact current transfer token. Detach, peer departure and fatal containment retire the token. |
| Commands, acknowledgments and Guest snapshots | Transport and action ownership, role and peer guards precede existing game validation. Retired callbacks, delayed old welcome or reject, stale snapshots and obsolete commands have no effect in a replacement. Commands and acknowledgments keep their existing reliable send path. |
| Ping and latency | The active Guest pings its Host on the existing 2.1 s cadence. Only matching Host and sequence samples update the current RTT. Room detach clears pending ping and move latency state. Retired non-snapshot send errors are ignored. |
| Retry Join, explicit leave, return to menu | Leave invalidates the old session before starting close. An intentional Retry waits for its close and re-enters only while its detached generation still owns the continuation. An explicit entry for a different code may take ownership sooner. Same-code retries share pending close and require successful retirement before attaching a new channel. |
| Fatal containment and intentional recovery | Stops game mutation and publication through REL-02. Active snapshots are aborted. Recovery retains the same menu workflow and waits for the detached channel to close. Failed close preserves the stop and recovery controls. |
| Invitation and clipboard | The invite uses the active room code. After native sharing fails, fallback clipboard starts only if the original session is still active. Clipboard settlement updates the label only for that session. |

## Transport and publication evidence

The production adapter remains `trystero@0.26.0` with the same Nostr strategy and version 438 game messages. The examined `@trystero-p2p/core` npm tarball SHA-256 is `e74c5cbcd83c63bbfb08418a986fe08b98cb19a3e0002248586a91438c9c47d5`. The core caches by app ID and room code. Its normal leave releases the occupied cache before the 99 ms asynchronous drain and a rejoin can force old namespace cleanup. The application now sequences both expected and failed close paths explicitly.

In the pinned action wire, each peer waits when its reliable ordered channel's buffered amount exceeds its low threshold. The transport can also await an acceptance exchange for a large packet. A broadcast resolves as a group. Abort is supported by targeted action options. A disconnected peer or failed send releases only its current application slot. Keeping one transfer per peer also bounds submission during slow draining. Ordinary snapshots remain complete and replaceable, and no gameplay commands use coalescing. Existing Performance Lab counters continue to report publication ticks and JSON code units. A tick with a remaining eligible peer can submit even when another peer is busy. Peer failure warnings identify the affected target.

The local browser runs used the pinned Trystero core for real `RTCPeerConnection` and ordered `RTCDataChannel` traffic. BroadcastChannel carried only the local signaling messages. Managed Chromium blocks direct non-proxied UDP. Direct ICE exchanged offers and answers without gathering usable candidates. A loopback coturn relay over TCP established the connections without public relays or a browser policy change. The pinned room cache experiment reported a distinct replacement during close and confirmed that the new cache entry survived the original close.

The baseline and candidate each passed a one-Host, one-Guest handshake, initial snapshot and ping round trip. Each then admitted a second Guest, reached combat, and delivered four consecutive healthy periodic updates to each Guest. The same peer identity recovered its reserved seat after leave and rejoin during combat. A Guest accepted current snapshots during a real WebGL loss and restored with zero GL error.

| Six-tick stalled-peer window | Baseline | Candidate |
|---|---:|---:|
| Host publication opportunities | 6 | 6 |
| Whole-tick in-flight skips | 5 | 0 |
| Transport invocations | 1 broadcast | 7 targeted |
| Healthy Guest receives while blocked | 1 | 6 |
| Slow Guest receives while blocked | 0 | 0 |
| Active sends at the end of the window | 1 global | 1 for the slow peer |
| Host simulation advance | 0.36 s | 0.36 s |
| Healthy Guest's last snapshot behind the Host in simulation time | 0.30 s | 0 s |
| Slow Guest's last snapshot behind the Host in simulation time | 0.36 s | 0.36 s |

The harness raised one real channel's observed buffered amount to 65,536 bytes against the core's 65,535-byte low threshold. Its natural buffered amount at injection was zero. On release, the pending slow send finished in both runs. The baseline broadcast settled after 4,217.0 ms and the candidate's six separate healthy sends settled in 0.1–6.6 ms. These observation windows included browser rendering and tooling delays. Reported packet arrival times and host ticks were instrumented, and ping used the fixture clock to verify dispatch and reply ownership. [Native WebRTC harness](evidence/rel04-live.mjs) · [Raw local WebRTC measurements](evidence/live-webrtc.json)

The deterministic Host and Guest scheduler comparison matched all 14 replays at 30, 60, 75, 90, 120, 144 and 165 Hz, including simulation progression, render counts, callback requests, snapshot call cadence and ping cadence. The measured VM scheduler boundary medians were 1.138 and 1.149 µs per callback. The scheduler replay measures JavaScript with fake presentation and transport. [Replay script](evidence/rel04-scheduler.mjs) · [Replay results](evidence/rel04-scheduler.json)

## Serialization

The Host and Guest game paths measure JSON string length for the development diagnostics, and the Lab records the same values explicitly as JSON code units. These are UTF-16 code units. The core serializes object messages independently, UTF-8 encodes them, and adds transport framing. A pinned-wire probe sent a packet with 31 code units, 34 UTF-8 bytes and a 70-byte inline action frame. WebRTC on-wire overhead is additional. The Lab's transport-statistics path continues to report its separate byte observations.

Across 80 measurements per build, Host snapshot preparation p95 was 0.1 ms on both. Extra Host JSON length estimation p95 was also 0.1 ms on both. Its maximum was 3.4 ms on the baseline and 0.5 ms on the candidate. In the actual Guest application path, the JSON size measurement p95 and maximum were 0.2 ms on both. The sampled three-player snapshots in those final states used 2,969 and 2,990 code units respectively. Both samples used ASCII names and had the same number of UTF-8 payload bytes as code units. The separate Unicode wire probe demonstrates where those units diverge.

| Instrumented local wall time | Baseline p50 / p95 / max | Candidate p50 / p95 / max |
|---|---:|---:|
| Snapshot send invocation | 0.35 / 4.60 / 4.60 ms | 0.20 / 1.40 / 6.40 ms |
| Send completion, including stalled transfer | 0.60 / 4,217.00 / 4,217.00 ms | 0.30 / 6.60 / 2,561.10 ms |
| Healthy Guest application | 0.40 / 1.50 / 1.50 ms | 0.20 / 1.30 / 1.30 ms |
| Healthy Guest receive interval across the whole run | 259.75 / 7,631.80 / 7,631.80 ms | 95.60 / 17,754.70 / 17,754.70 ms |

The invocation probe includes an extra JSON length sample, and full-run intervals include phase transitions and the scripted stall. The script reports raw samples for interpreting results. This is a small software-browser experiment with artificial buffering. The timing distributions give no hardware throughput or production-capacity estimate.

Targeting each peer can make the transport serialize the same packet up to three times when three peers are eligible. The game still packs state once and measures code units once per periodic tick. Eliminating re-encoding through a string, binary, or transport-internal shortcut would require a separate compatibility and observability review. The object payload and both diagnostics remain intact.

## Full regression and pinned artifacts

- 1,028 gameplay tests, 31 benchmark tests and the Batch 1 numerical comparison passed on the exact clean candidate. [Node verification TAP](evidence/verify.tap)
- All 91 Chromium cases passed, with zero failures, cancellations or skips. The suite includes the 79 accepted cases and 12 new REL-04 controlled transport cases covering overlap, failed close, retries, retired callbacks, snapshot lifetime, peer isolation and fatal recovery. [Full browser TAP](evidence/browser.tap)
- Separate local pinned-core checks passed for one Guest and two Guests, forced backpressure, same-peer seat recovery, and WebGL restoration while receiving current snapshots. [Native WebRTC evidence](evidence/live-webrtc.json)

Two clean builds reproduced both playables byte for byte. Both embed the candidate commit and `dirty:false`. The Multiplayer ZIP passed integrity validation and contains `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at its root. All fault injection, local signaling, and timing probes live in reviewer tests or evidence.

[Solo HTML](Veilwards-REL-04-24ad4633-Solo.html) · [Multiplayer ZIP](Veilwards-REL-04-24ad4633-Multiplayer.zip) · [SHA-256 manifest](SHA256SUMS.txt)

## Independent review

1. Check out and build the baseline and candidate with `python3 build.py`. Verify each `src` tree and both candidate artifacts against the pinned manifest.
2. From the candidate checkout, run the controlled browser file in predecessor mode, then normally. Run the complete suites on a clean candidate. Use Chromium, Node with `playwright-core`, Three.js 0.180.0 and Python with `jsonschema`. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` for non-default paths.
3. Extract npm's pinned `@trystero-p2p/core` 0.26.0 tarball. Point `TRYSTERO_CORE_DIR` at its `dist` directory for the pinned-core experiments. Run the local signaling harness for native data-channel verification. Where Chromium disallows direct UDP, start coturn on loopback with TCP listener port 34789 and a loopback relay address. The isolated fixture uses username `veilwards`, password `local-fixture`, and relay-only ICE when `REL04_TURN_URL` is set.

```sh
REL04_PREVIOUS_DIST=/path/to/baseline/dist node --test tests/network-lifecycle.browser.mjs
node --test tests/network-lifecycle.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
TRYSTERO_CORE_DIR=/path/to/core/dist node /path/to/evidence/rel04-core-wire.mjs
node /path/to/evidence/rel04-scheduler.mjs /path/to/baseline /path/to/candidate
TRYSTERO_CORE_DIR=/path/to/core/dist REL04_TURN_URL='turn:127.0.0.1:34789?transport=tcp' \
  node /path/to/evidence/rel04-live.mjs /path/to/baseline /path/to/candidate
sha256sum -c SHA256SUMS.txt
```

For the TCP TURN variant, the test relay can run with this local configuration. The relay binds only to loopback.

```sh
turnserver -n --no-cli --no-udp --no-tls --no-dtls \
  --listening-ip=127.0.0.1 --relay-ip=127.0.0.1 --listening-port=34789 \
  --min-port=49180 --max-port=49220 --lt-cred-mech --user=veilwards:local-fixture \
  --realm=veilwards.test --allow-loopback-peers --no-multicast-peers
```

## Remaining acceptance

Public Nostr signaling and physical network recovery remain outside the local TURN verification. The Host tab retains authority. An admitted peer with the same transport identity may recover its reserved seat if the Host and run remain active. A closed or replaced Host cannot provide the old game state. Host migration, automatic match restoration, and guarantees across browser reload, unstable public relay paths, or devices are product decisions. Physical four-player operation, Android reliability, sustained performance and MP-CAP-01 remain owner-operated follow-up.
