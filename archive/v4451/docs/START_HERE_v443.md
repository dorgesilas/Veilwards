# Start here — Veilwards v4.43, Advanced Controls Phase 2

Current source is `src/`. Read AI_HANDOFF_v443.md, CHANGELOG_v443.md, TEST_RESULTS_v443.md and ADVANCED_CONTROLS_PHASE2_v443.md. The original ADVANCED_CONTROLS_IMPLEMENTATION_PLAN.md and prior design/handoff files are preserved historical records. The v443 Neutral target-loss rule supersedes v442's unconditional fallback. Phase 2 includes all three modes and the defensive indicator; multi-selection, groups and Q/E rerouting remain unimplemented and require another authorized task.

## Commands

Python standard library and Node.js. Checked runtimes: Python 3.12.14 / Node 24.22.1. From this kit root:

```
python build.py
node --test --test-reporter=tap tools/regression.test.mjs
python tools/verify.py
```

Expected **290 passed, zero failed/skipped/cancelled**: 255 existing cases (five adapted to explicitly changed mode semantics) and 35 new cases. All original v441 226 cases/harness prefix remain verbatim. No npm dependency is needed for this suite. Browser smoke is optional and uses Playwright plus Chromium: serve `dist/` at localhost:8773, then `node tools/browser_smoke_v443.cjs`; read TEST_RESULTS for fixture/CDN/software-rendering limits.

For a future authorized candidate: preserve this release, deliberately version tools/docs, review the diff, build/test, then run `python tools/create_manifest.py`, `python tools/verify.py`, `python tools/package_release.py`. Current tools emit v443, not a future version. Do not regenerate hashes to conceal an unexplained mismatch. The verifier checks supplied hashes, all test counts, retained/updated test accounting, archive parity, exact disposable rebuild, syntax and rollback.

## Rollback and compatibility

`rollback/v4.42/` contains the original v442 full kit, direct Solo/Multiplayer releases and manifest. Archive SHA-256: `14a418a3940df16c5e97d7c85b1b1c1718604137f249e815942feca12861e56c`. Extract to a new directory; never mix engine parts or manifests. Earlier history remains inside that archive. No durable browser-run save or host migration is provided.

Protocol 438, wire 10, app ID io.itch.veilwards.p2p.v438 and checkpoint schema 2 remain. Optional `tacticalVersion:1` enables the new modes; old hosts retain legacy controls and display a target-loss warning. See handoff for the exact extension. **Live WebRTC, live mixed-version play and physical Android are not certified. The inherited v440 movement correction still needs real WebRTC and physical Android verification.**
