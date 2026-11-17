# Start here — Veilwards v4.42, Phase 1 manual targeting

Current source is `src/`; generated files are in `dist/`. Read AI_HANDOFF_v442.md, CHANGELOG_v442.md, TEST_RESULTS_v442.md, then ADVANCED_CONTROLS_REMAINING_PHASES.md. The original user design is preserved in ADVANCED_CONTROLS_DESIGN_REFERENCE.md. The older ADVANCED_CONTROLS_IMPLEMENTATION_PLAN.md is source investigation, superseded by that design where rules differ. Read CODEX_AUDIT_v438.md for architecture risks; its defects/counts/line numbers are historical. v439 fixed F1/F2, v440 fixed F3, v441 fixed F4.

Only Phase 1 is implemented. Do not automatically continue to Phase 2. No Attack-Move, Defensive Position, tactical mode icons, multi-selection, groups, or new Q/E priority exists yet.

## Validation / release commands

Python 3 standard library and Node.js (checked with Python 3.12.14 / Node 24.22.1). No npm dependencies for regression tests. From this kit root:

```
python build.py
node --test --test-reporter=tap tools/regression.test.mjs
python tools/verify.py
```

Expected **255 passed, 0 failed/skipped/cancelled**: all 226 v441 tests retained verbatim, 29 new Phase 1 tests appended. Verify checks source/release hashes, exact disposable rebuild, ZIP parity, syntax, tests and untouched immediate rollback. Optional browser harness: serve `dist/` on localhost:8772 and run `node tools/browser_smoke_v442.cjs` with Playwright/Chromium installed. See its comments and TEST_RESULTS for CDN/software-rendering limitations.

For a later AUTHORIZED candidate release, review source/test changes, deliberately update versioned tools/docs, build, run tests, then `python tools/create_manifest.py`, `python tools/verify.py`, `python tools/package_release.py`. Never update checksums merely to hide an unexplained mismatch. Current tools emit v442 files, not a future release.

## Recovery and compatibility

`rollback/v4.41/` contains the original v441 full kit, Solo, Multiplayer ZIP and manifest byte-for-byte. Full-kit SHA-256: fe23f863d8c6792d5a30ab87c5d665c963034978ce30c372e2af0e7d29fbb3b8. Earlier recovery history remains inside that ZIP. Extract rollback to a fresh directory; do not mix source parts from different releases. Browser runs are not durable saves.

Protocol 438, wire 10, app ID io.itch.veilwards.p2p.v438, checkpoint schema 2 remain. Manual targeting uses an optional advertised capability and metadata; old hosts keep legacy controls and explicitly disable the unsupported new order. Mixed-version interoperability is callback/packet-tested, not live WebRTC-certified.

**v440's movement correction still requires real WebRTC and physical Android verification. v442 does not close that gap.** Historical documents and inherited UI version labels are not current build identifiers. Use this entry point, filenames and manifest.
