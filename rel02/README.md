# Veilwards REL-02 independent review

**Accepted baseline** `6d954627a201494a76abf6cb593e1f6776a1b571` · **Candidate** `435e20a4ee75a6885cc8f82f25d4e489f86a9d69`

The source branch is `dev/rel-02-frame-failure-containment`. This delivery branch carries the playable files and verification evidence. Both playables were built from a clean candidate checkout. The accepted development branch and the official release tag remain on their verified commits. [Source candidate](https://github.com/dorgesilas/Veilwards/commit/435e20a4ee75a6885cc8f82f25d4e489f86a9d69) · [Implementation and recovery policy](https://github.com/dorgesilas/Veilwards/blob/435e20a4ee75a6885cc8f82f25d4e489f86a9d69/docs/rel-02-frame-failure.md)

## Playable files

- [Solo HTML](Veilwards-REL-02-435e20a4-Solo.html)
- [Multiplayer ZIP](Veilwards-REL-02-435e20a4-Multiplayer.zip)
- [SHA-256 checksums](SHA256SUMS.txt)

Download the Solo HTML and open it in a WebGL 2 browser with access to the pinned Three.js module. For Multiplayer, extract the ZIP and serve its root via HTTP or HTTPS. Keep `index.html`, `game3d.mjs`, and `p2p_transport.mjs` together. For a same-machine review, serve the directory at localhost and open two tabs. Successful live joining depends on Trystero signaling and the network. Test evidence uses local transport for deterministic room and command behavior.

## Independent verification

1. Check both playable files with `sha256sum -c SHA256SUMS.txt`. Confirm candidate build metadata reports the commit above and `dirty:false`. The Multiplayer ZIP passed archive CRC validation and contains the three expected root files.
2. From the candidate checkout, run `python3 verify.py` and `node --test --test-concurrency=1 tests/*.browser.mjs`. The latter uses Chromium, `playwright-core`, Three.js 0.180.0, and the Python `jsonschema` package. Use `CHROMIUM_PATH` and `THREE_BUILD_DIR` as needed.
3. Review the presentation fault matrix, reset fallback, command and snapshot guards, and Performance Lab interruption. In a separate local checkout, run `node tools/rel-02-compare.mjs /path/to/built-accepted-checkout /path/to/built-candidate-checkout` from the candidate. Build both clean revisions with `python3 build.py` first.
4. In an ordinary Solo tab, `window.__VEILWARDS_DEV__.runtimeFailure()` provides the last phase, classification and attempt. The new tests inject failures into local browser fixtures. The pinned playables omit those test hooks.

## Integration boundaries

REL-03 still owns WebGL resource recreation, permanent context loss, and physical Android checks. REL-04 still owns guest-facing stale authority and outage handling, send lifetime across rooms, and real reconnect behavior. After a fatal host update, snapshots and commands stop. Guests can still see a connected but stale room until the host exits or transport disconnects. The build remains an implementation candidate for independent review.

## Regression and comparison evidence

- The Node suites passed 1,028 gameplay and 31 benchmark tests, plus the Batch 1 numerical comparison. [Verification TAP](evidence/verify.tap)
- The controlled callback replay matched accepted and candidate simulation progression, draw counts, and networking activity in host and guest modes at 30, 60, 75, 90, 120, 144, and 165 callbacks per second. The isolated synthetic callback measured medians of 2.559 µs on the baseline and 2.644 µs on the candidate. The 0.085 µs difference is within the run-to-run spread. [Callback replay and CPU sampling](evidence/callback-replay-and-cost.json)
- The full Chromium suite passed all 29 cases on runtime source tree `82e4c3f241e910706fd56245ba8027b9e825ed18`. The final candidate keeps that source tree and adds test-only changes. Three focused reruns passed on the final candidate, including the added enemy-spawn check. Together these runs cover 30 distinct browser cases. The host and guest cases use local transport. [Full browser TAP](evidence/browser.tap) · [Final-candidate focused TAP](evidence/browser-final-focused.tap)

The final-candidate comparison used a 480 × 270 viewport, default graphics, deterministic random seeds, fixed 60 Hz callback timestamps, 12 warmup callbacks and three interleaved blocks of 10 callbacks per revision and workload. The ordinary combat and Training checkpoints matched serialized state, full-canvas pixel hashes, draw calls and triangles, with zero sampled GL errors.

| Software Chromium workload | Baseline median CPU ms per callback | Candidate median CPU ms per callback | Matched draws and triangles |
|---|---:|---:|---|
| Ordinary combat, hero and six enemies | 757.51 | 807.72 | 1,412 draws, 54,960 triangles |
| Training 100 Active | 1,956.42 | 1,436.03 | 759 draws, 336,542 triangles |

These elapsed samples include SwiftShader work and concurrent test load on the shared runner. The block ranges were wide, and the medians moved in opposite directions. Use the isolated callback benchmark to assess the failure boundary. Two pinned-source runs showed median differences of 0.085 µs and 0.533 µs per callback. The measurements establish no browser throughput or physical Android performance result. [Matched Chromium blocks and second CPU trial](evidence/matched-chromium.json)
