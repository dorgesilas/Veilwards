# Veilwards v4.41 — F4 reward description correction

Date: 2026-11-09. Baseline: verified v4.40 Complete Recovery Kit.

## Changes and source scope

Only `src/engine/05_ui_input_and_screen_flow.part` changes: reward numeric data, its formatting, and the reward-card/acquired-ledger call sites. UI/input code before that section and all screen/command handlers after it are unchanged. Every other src file is byte-identical to v440, including combat, upgrade effects, movement/F3 correction, networking, renderer, input, CSS/template and dependency bridge.

- `rewardNumericData` supplies typed quantities with values, explicit units, displayed/current ranks, per-unit entries and conditional notes. Formatted prose is no longer parsed for numbers; unlike quantities are never added into a combined damage total.
- Offers use the card's actual offered rank; the ledger uses the currently owned rank. Previewing one offer never changes live state or another offer's assumed multipliers.
- Mira healing uses HP/target separately from target counts. Primary and additional heals remain distinct and nominal healing is explicitly capped by missing HP/availability.
- Lone Damage Training descriptions show the correct multiplier and read-only basic/Wide Slash/Whirlwind examples, reproducing existing two-stage rounding and current aura/stance. Extra Whirlwind and Kael Lone follow-ups include the currently owned Damage Training multiplier once.
- Wren, Inspired, Veterancy and Backup retain their actual formula distinctions. No combat formula was normalized to match UI. Quantities are per target/arrow, not promises about enemy counts, future hits or total HP loss.
- Movement, regeneration and control descriptions keep speed/HP/timing/target units; owned movement is not multiplied again. Existing Bran lock count and regeneration current/max HP information are retained as typed values.
- Unknown upgrades/ranks, no eligible roster and nonfinite inputs do not produce invented damage figures; unavailable quantities are labeled explicitly. Existing cards, collapsed detail and ledger containers remain; no CSS/layout/control redesign.

Additional changed development files: `tools/regression.test.mjs` appends 14 tests; `build.py` and manifest/verify/package tools use v441 names/counts and v440 rollback; README/technical entry-point headers point to new START_HERE_v441, AI_HANDOFF_v441 and this changelog. Historical design documents and v438 audit/handoff are retained.

Protocol **438**, wire **10**, app ID **io.itch.veilwards.p2p.v438**, checkpoint schema **2** remain unchanged. No gameplay effects, damage/healing, targeting, ranks, roster, balance, selection or packet changes.

## Tests

**226 passed, 0 failed, 0 skipped, 0 cancelled** with Node v24.22.1 / Python 3.12.14. v440's existing 212 cases remain verbatim; exactly 14 F4 tests are appended. See TEST_RESULTS_v441.md for coverage.

The new tests execute actual numeric-data/summary functions and actual card/ledger rendering in a small DOM harness. Lone and Kael examples are compared with real combat resolution, not just strings. A state-equality test proves description generation does not change ranks, units, HP, counters or run state.

## Release verification

Both formats build from the same ten-part source. `python tools/verify.py` verifies all tests, source/tool/doc hashes, release hashes, ZIP parity, JS syntax, disposable exact rebuild equality and original v440 rollback integrity. The Complete Recovery Kit is extracted fresh and verified before delivery; staged versus packaged bytes are compared.

The original v440 kit remains byte-for-byte under `rollback/v4.40/`, with direct Solo/multiplayer and manifest. Original SHA-256: 1a974311eeab23f4e23448f0b06956fbe218c96356967bff01aaf7cf5b889e1b. Earlier history remains inside that unchanged ZIP.

## Browser verification and limits

Headless Chromium 156.0.8078.79: both Solo HTML and multiplayer index boot/render Three.js r180, enter Training, place a squad, reset to menu, and draft/enter solo combat without page errors. Controlled UI fixtures exercise mixed Mira/Damage Training/supply cards and the real acquired ledger in paused combat. Offered/owned rank labels, multipliers, units and absence of NaN/combined estimated damage are asserted. Card horizontal overflow checks pass at desktop 1280×800, landscape 844×390 and portrait 390×844 viewports. These are controlled presentation checks, not an organic run. An additional multiplayer-index run in mobile emulation (`isMobile`, `hasTouch`) passed Training placement by tap and the same reward/ledger and responsive-width assertions. Mobile emulation is not physical Android verification.

Browser Three.js requests use exact pinned module text fetched with TLS-validating curl because cloud Chromium does not trust the proxy certificate. Software-rendering support is enabled. These results do not certify ordinary CDN delivery, physical GPU performance or Android hardware.

Separate finding, left unchanged: the existing shop overlay intercepts direct pointer clicks on the Upgrades button. Initial smoke encountered this; acquired-ledger rendering is verified from paused combat instead. CSS and the button/overlay handlers are unchanged from v440. Shop access should be handled as a separate UI issue, not silently redesigned in F4.

## Outstanding verification

**v4.40's multiplayer movement correction still requires real live WebRTC and physical Android verification. v4.41 does NOT resolve that gap.** No live peer or mixed-version session, NAT/TURN, itch.io iframe deployment, physical Android touch/performance, PC GPU benchmark, exhaustive upgrade combinations or complete organic six-wave playthrough was performed. Mocked callbacks, DOM fixtures and responsive browser checks are not substitutes.
