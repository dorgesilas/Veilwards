# Veilwards REL-03B technical delivery

29 November 2026 · Candidate for focused independent verification

| Revision | Identity |
|---|---|
| Accepted baseline on `dev/optimization-foundations` | `26d8eb40aeee5a34526d53d34d95f01572d83997` |
| Accepted runtime source tree | `d94dbe0642690a0503c0ed73aa7762cec333c21b` |
| Rejected REL-03 candidate and direct parent | `21a94fba441fa936711be772095b5e080ed4c1d9` |
| Rejected runtime source tree | `fc2d4b67c530d077ceb27ee45dc61c9cbece1f61` |
| Corrected candidate on `dev/rel-03-resource-lifecycle` | `edc61712a9d7bf2d09d3b043f46c21006baffbb7` |
| Corrected runtime source tree | `3864025fe38bccdc5b73a8375aa208c9c479d50a` |
| Official `v4.46` commit | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

[Exact corrective diff](https://github.com/dorgesilas/Veilwards/compare/21a94fba441fa936711be772095b5e080ed4c1d9...edc61712a9d7bf2d09d3b043f46c21006baffbb7) · [Previous REL-03 delivery](https://github.com/dorgesilas/Veilwards/tree/31e7fbab9761c7926b58c2291265e3cc5381aae4/rel03)

## REL03-V01 root cause and fix

The original timeout subtracted the capped interval since the preceding game callback whenever the current callback saw a visible document. A callback immediately after foregrounding could therefore charge background time. A loss beginning between callbacks could also charge time before that loss.

The only production change is in `src/engine/08_game_loop_and_boot.part`. Each real WebGL loss starts with the existing ten-second allowance and owns its visibility bookkeeping. The loss event opens a visible span if the document is visible. A visibility transition ends the current span and opens the next one when appropriate. The next frame charges the combined visible duration for that interval, capped at 250 ms. It clears the charged spans so a subsequent callback cannot debit them again. This preserves visible time before a transition even if the next callback executes while hidden. Foregrounding neither charges the hidden interval nor resets the remaining budget.

The loss event, visibility listener, and callback use the same monotonic clock for recovery. Simulation, render deadlines, authority publication, and scheduling use their existing paths. The visibility listener captures its own loss state. It is installed only while a nonfatal loss needs accounting and is removed on restoration or fatal containment. A new loss starts fresh even when the previous context restored while hidden and no intervening frame ran. Timeout and first-restored-frame failure continue to use the REL-02 diagnostic, menu, and reload paths.

## Before and after

Both reproductions use trusted native Chromium WebGL loss and restoration events where applicable, with controlled callback time and modeled visibility transitions.

| REL03-V01 sequence | Rejected candidate | Corrected candidate |
|---|---|---|
| A · 250 ms remaining, then three hidden seconds and 1 ms visible | Debited 250 ms and entered fatal containment. Native restoration left the fatal stop latched. | Debited 1 ms, leaving 249 ms. Native restoration resumed drawing with one queued callback and no visibility listener. |
| B · Forty repetitions of 300 ms hidden and 1 ms visible | Debited the entire 10,000 ms and entered fatal containment. | Debited 40 ms, leaving approximately 9,960 ms. Further eligible time reduced the budget to 1 ms. The next 2 ms callback entered fatal containment. |

[Rejected candidate reproduction TAP](evidence/predecessor.tap) · [Corrected browser TAP](evidence/browser.tap)

## Targeted regressions

The nine new Chromium cases exercise both reported sequences, loss beginning while hidden, loss just before a callback, multiple visibility transitions in one callback interval, the original 250 ms cap, ordinary uninterrupted timeout, and context restoration followed immediately by a new loss. They also restore after foregrounding and verify that an injected first-restored-frame exception keeps its original diagnostic, stops the scheduler, and allows intentional menu recovery. The listener assertions cover active loss, restoration while hidden, a replacement loss, and fatal containment.

The previously verified REL-03 resource lifecycle and session cleanup are exercised by the original seven lifecycle cases in the same browser suite. REL-03-V evidence remains applicable to the ordinary rendering comparisons, resource retention, and Host and Guest scheduling. The focused tests use desktop Chromium with ANGLE SwiftShader and a controlled visibility timeline. Physical Android reliability and sustained hardware acceptance remain open. REL-04 network lifecycle work and V09 remain deferred.

## Clean verification and artifacts

- 1,028 gameplay tests, 31 benchmark tests, and the Batch 1 numerical comparison passed. [Node verification TAP](evidence/verify.tap)
- All 79 Chromium cases passed, including 70 carried forward and nine new timeout cases. Zero failed, skipped, or cancelled. [Full Chromium TAP](evidence/browser.tap)

Both playables embed the exact candidate and `dirty:false`. A separate clean checkout reproduced both files byte for byte. The Multiplayer archive passed ZIP integrity verification and contains `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at its root. Timeout controls and fault injection live only in the browser fixtures.

[Solo HTML](Veilwards-REL-03B-edc61712-Solo.html) · [Multiplayer ZIP](Veilwards-REL-03B-edc61712-Multiplayer.zip) · [SHA-256 manifest](SHA256SUMS.txt)

## Independent review

1. Build exact clean checkouts of the rejected candidate and the corrected candidate using `python3 build.py`. Verify the listed runtime trees with `git rev-parse HEAD:src`.
2. From the corrected checkout, run the timeout file in predecessor mode to reproduce both false stops. Run it again without that variable to verify the corrected accounting and real restoration. Then run the existing lifecycle case file and full suites.
3. Download the pinned playables and manifest. Run `sha256sum -c SHA256SUMS.txt` and compare both downloads byte for byte with the corrected checkout's `dist/` outputs. Confirm the embedded source commit and clean flag.

Use Chromium, Node with `playwright-core`, Three.js 0.180.0, and Python with `jsonschema`. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` if needed.

```sh
REL03B_PREVIOUS_DIST=/path/to/rejected/dist node --test tests/webgl-timeout.browser.mjs
node --test tests/webgl-timeout.browser.mjs tests/resource-lifecycle.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
```
