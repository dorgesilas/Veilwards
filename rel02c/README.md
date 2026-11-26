# Veilwards REL-02C independent review

| Identity | Value |
|---|---|
| Candidate | `6811537d9f7790116a097a8b857375e18ef38fcb` |
| Runtime source tree | `07aa819dd300b1e1ea44de8f9e38b519a5fe111e` |
| Implementation branch | `dev/rel-02-frame-failure-containment` |
| Direct predecessor | `311f8b6692d800984729f6a54e1b8982d6134396` |
| Accepted development baseline | `6d954627a201494a76abf6cb593e1f6776a1b571` |
| Official release | `v4.46`, tag target `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

The continuation recovered a clean checkout with the implementation already committed and pushed. It also recovered both clean candidate builds, the predecessor reproduction, final Node results, the complete Chromium run, focused pinned results and matched comparison evidence. The continuation reviewed the recovered source, repeated the early Chromium files on the exact clean build, measured isolated local-dispatch cost, verified package identities and delivered the review bundle. [Candidate diff](https://github.com/dorgesilas/Veilwards/compare/311f8b6692d800984729f6a54e1b8982d6134396...6811537d9f7790116a097a8b857375e18ef38fcb)

## V08 containment and inventory

`runLocalMutation()` owns each outer synchronous operation. Nested actions unwind to that owner, which uses the REL-02B fatal latch and recovery interface. The group stops at the throw. Both host snapshot paths fence unresolved local mutation before packing, and the fatal latch keeps them blocked after failure. Healthy draft start publishes its immediate snapshot after the local operation completes. Validation rejections and legitimate partial moves preserve their existing return behavior. Guest prediction uses the same boundary with guest-local failure classification. [Source and complete local mutation entry-point inventory](https://github.com/dorgesilas/Veilwards/blob/6811537d9f7790116a097a8b857375e18ef38fcb/docs/rel-02c-local-mutations.md)

The reproduced V08 case used real Chromium H-key input on two moving squads. The rebuilt predecessor matched the published REL-02B artifact SHA-256 values. The first route cleared before the second action threw on both host and Solo. Both kept advancing by 60 ms at the next 300 ms callback. The host published route lengths `[1,1]` and then `[0,1]`. In the corrected build, both roles stopped with `authoritative-failure` at `local-group-order`, time stayed at zero, and the host published only the earlier `[1,1]` snapshot. Later input left `[0,1]` intact. Returning to the menu and restarting restored one callback and enabled a new Hold to clear both routes. [Predecessor H-key evidence](evidence/predecessor-h-key.tap) · [Corrected Chromium evidence](evidence/browser.tap)

Ten new Chromium cases cover host and Solo Hold failures, nested group failure, immediate scheduled and targeted snapshot fencing, mouse and touch Training placement, local host shop readiness, ordinary invalid commands and a legal partial move, guest prediction, healthy immediate host draft publication and automatic Performance Lab setup. Existing cases cover V01–V07, scheduler, healthy host/guest, rendering, graphics defaults and cleanup.

## Verification and successful-path comparison

- **Node:** 1,028 gameplay tests, 31 benchmark tests and the Batch 1 numerical comparison passed. [TAP](evidence/verify.tap)
- **Chromium:** 56 passed, including all 46 existing cases and all 10 new cases. The recovered full run began before the clean pin was built. Its first two files were rerun with the clean candidate metadata. [Full run](evidence/browser.tap) · [Early files, clean pin](evidence/pinned-rerun.tap) · [Focused clean build](evidence/pinned-focused.tap)
- **Baseline equivalence:** Four-second host and guest replays at 30, 60, 75, 90, 120, 144 and 165 Hz matched scheduler, simulation and network counters. Two paired software Chromium blocks of six callbacks after three warmups at 480 × 270 matched serialized state, full-frame pixels and render counters in ordinary combat and Training. Ordinary combat matched 1,412 draws and 54,960 triangles. Training matched 759 draws and 336,542 triangles. Sampled GL errors were zero. [Comparison](evidence/accepted-vs-corrected.json) · [Exact comparison fixture](evidence/compare.mjs)
- **Timing:** The isolated frame medians against the accepted development baseline were 3.146 µs and 3.886 µs per callback, within overlapping block ranges. A separate Node probe measured 0.00223 µs for direct dispatch and 0.00260 µs for the guarded synthetic operation. The dispatch measure uses a trivial operation and may be JIT-inlined. Whole SwiftShader elapsed samples varied from tens of milliseconds to seconds under shared test load. The software measurements give no reliable throughput or physical-device estimate. [Dispatch data](evidence/rel02c-local-cost.json) · [Dispatch fixture](evidence/rel02c-local-cost.mjs)

## Remaining scope

Local containment unwinds synchronous actions and leaves partially mutated state available for diagnosis behind the stopped-session latch. Reload remains available if room teardown or renderer recovery cannot complete. An already-dispatched guest command remains subject to host processing. Live WebRTC fault recovery and physical Android behavior were outside these runs.

**V09 goes to REL-04.** An explicit same-room join can still occur before an earlier Retry Join channel close settles. The stale automatic continuation remains invalidated. REL-04 owns active/closing room identity, explicit join eligibility, and transport send lifetime. REL-03 owns WebGL resource and device recovery. [V09 handoff](https://github.com/dorgesilas/Veilwards/blob/6811537d9f7790116a097a8b857375e18ef38fcb/docs/rel-02c-local-mutations.md#remaining-transport-work)

## Pinned artifacts and reviewer steps

- [Solo HTML](Veilwards-REL-02C-6811537d-Solo.html)
- [Multiplayer ZIP](Veilwards-REL-02C-6811537d-Multiplayer.zip)
- [SHA-256 checksums](SHA256SUMS.txt)

1. Verify downloads with `sha256sum -c SHA256SUMS.txt`. Both embed the candidate commit and `dirty:false`. The ZIP passed CRC validation and contains `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at its root. Open the downloaded HTML in a WebGL 2 browser or extract and serve the Multiplayer ZIP over HTTP(S).
2. Build clean accepted, predecessor and candidate checkouts with `python3 build.py`. From the candidate, run `python3 verify.py` and `node --test --test-concurrency=1 tests/*.browser.mjs`. Use Chromium, `playwright-core`, Three.js 0.180.0 and Python `jsonschema`. Set `CHROMIUM_PATH` or `THREE_BUILD_DIR` as needed.
3. Reproduce the predecessor with `REL02C_PREVIOUS_DIST=/path/to/predecessor/dist node --test --test-name-pattern='real H key' tests/local-mutation.browser.mjs`. Run the same fixture without the variable for all corrected cases. The host uses the game’s normal state and snapshot path over local test actions.
4. Run `node tools/rel-02-compare.mjs /path/to/accepted /path/to/candidate` for the full comparison. The evidence directory includes the exact shorter matched comparison and the isolated dispatch fixture. In a fault case, `window.__VEILWARDS_DEV__.runtimeFailure()` reports phase and cause.
