# v4.39 controlled maintenance — changelog and validation

Date: 2026-11-09. Source baseline: original uploaded v4.38 Recovery Kit.

## Changes

- F1: Training Clear all now clears pending Secondary arrows before entity IDs are reused. Existing upgrade ranks and Clear log behavior are preserved.
- F2: both host command acceptance and the formation mutator accept only the three existing string keys. Invalid inherited-property names, arrays, objects and other malformed keys are rejected without corrupting combat numbers.
- Added exactly two behavioral regression tests after the original 200 cases. Original assertions are preserved; one existing test fixture now fixes RNG locally. Both new tests failed against the original implementation before the fixes, then passed with them.
- Integrated the unchanged v438 audit and handoff. Added START_HERE_v439 and AI_HANDOFF_v439; current-document headers clarify historical instructions without rewriting historical design decisions.
- Build filenames now identify v439. Corrected packaging/manifest tooling. Verification explicitly selects TAP, verifies source hashes and compares all five artifacts with a disposable rebuild.
- Untouched original v438 recovery ZIP, direct releases and manifest preserved under rollback/v4.38. Older rollback history remains inside the original ZIP.

No F3/F4 repairs, balance changes, gameplay additions, targeting/selection/input changes, visual redesign or optimizations. Source diff is restricted to three engine files: one guard replacement in 03, one guard addition in 06, one queue reset in 07b. All other src files are byte-identical to v438, including HTML/CSS, transport bridge, combat calculations and wire columns.

## Compatibility

Protocol 438, wireVersion 10, room app ID io.itch.veilwards.p2p.v438 and checkpoint schema 2 are unchanged. No new messages/fields or positional-column changes. Format compatibility with v438 is preserved by inspection; live mixed-version WebRTC is untested. Use v439 on all peers so the authoritative host always has validation repaired.

## Verified

- Python 3.12.14 / Node v24.22.1: all 202 tests pass, zero failures/skips/cancellations (200 existing + 2 new).
- F1 test uses an actual Kael Main hit to queue a Wren delayed follow-up, verifies Clear log preserves pending combat/action identity, Clear all preserves ranks but cancels pending damage, and a reused enemy ID receives no old damage/events.
- F2 test executes actual configureActions host callbacks with mocked room transport, checks rejection before applyAction, independently exercises change, checks all valid formations and owner authorization, then verifies ordinary damage remains finite.
- python build.py builds Solo and multiplayer from the same ten-part source.
- python tools/verify.py passes: current source/tool/doc hashes, released artifact hashes, ZIP content parity, syntax, all tests, exact fresh rebuild equality and untouched baseline integrity.
- Chromium 156.0.8078.79 at 1280x800: both Solo HTML and multiplayer index boot and render Three.js r180, open Training Ground, place a squad, reset to menu, draft and enter solo combat, with no page errors. This is NOT a connected multiplayer session.
- The cloud browser needed pinned Three.js CDN modules fulfilled with exact TLS-verified curl-fetched text because Chromium did not trust the proxy certificate. Game files were unchanged. Software-rendering support was enabled. This is not native CDN-delivery or physical GPU certification.
- The Complete Recovery Kit is extracted into a fresh temporary directory and its verifier is run successfully before delivery; all packaged entries are compared to the staged kit.

## Not tested

Physical Android touch/orientation/performance, physical PC GPU performance, live 2–4-peer or mixed-version WebRTC, NAT/TURN, itch.io iframe deployment, a complete organic six-wave run, sustained resource profiling, exhaustive upgrade combinations. These remain unverified, not assumed passing.

## Reproduce/release

See START_HERE_v439 for exact build, manifest, verification and packaging order. The original v438 audit is historical; only F1/F2 are resolved in this release. F3/F4 remain known open issues.

## Pre-existing test fixture correction

The existing checkpoint test at tools/regression.test.mjs near line 2543 assumed its three random reward cards always included Additional Whirlwind Spin, although four Lone upgrades are eligible. A diagnostic run reproduced this old assertion failure (test 163). Its VM-local RNG is now fixed to zero for this one case, preserving every assertion and actual gameplay RNG. This is a correction to one of the original 200 tests, NOT a third new test or gameplay fix. The verifier prints captured test diagnostics on failure and never retries or ignores failures.
