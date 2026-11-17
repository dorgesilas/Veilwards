# Combat Foundations — Batch 1 Development Candidate

**Unnumbered development candidate, based on immutable v4.45.1. Not v4.46 or a public release.** Candidate date 2026-11-12. Start here, then AI_HANDOFF_BATCH1.md, BATCH1_DOCUMENT_RECONCILIATION.md, ARCHITECTURE_BATCH1.md, CHANGELOG_BATCH1.md, TEST_RESULTS_BATCH1.md and KNOWN_LIMITATIONS_BATCH1.md. The supplied original handoff, v0.3, current authorization and completed Integration Audit are included in docs. Reconciliation completed before production edits; no material Batch1 conflict found. Current authorization follows the historical read-only audit checkpoint.

## Reproduce

From this extracted root, use Python standard library and Node.js:

```sh
python build.py
node --test --test-reporter=tap tools/regression.test.mjs
python tools/verify.py
```

Expected 447/447, zero failed/skipped/cancelled:403 retained, including 13 mathematically adapted, plus 44 new. The verifier checks the exact callback inventory, approved preservation boundaries, numerical comparison by running both actual source versions, all recorded hashes, an exact disposable rebuild of five output files and ZIP byte parity. It also verifies the original v4.45.1 rollback archive. Manifest regeneration alone is not verification.

Build outputs:

- dist/Veilwards_Combat_Foundations_Batch1_Solo.html
- dist/Veilwards_Combat_Foundations_Batch1_Itch_Multiplayer.zip
- dist/index.html, game3d.mjs and p2p_transport.mjs

For an authorized candidate update: build/tests, update evidence/docs, python tools/create_manifest.py, python tools/verify.py, python tools/package_release.py. Complete-kit packaging excludes itself. All ten engine parts still concatenate into one scope; do not turn them into runtime modules. Solo embeds game/CSS/transport but requires the existing pinned Three.js CDN.

## Browser checks

Optional test-only dependencies: Playwright plus Chromium. Serve dist separately at localhost:8777, then:

```sh
VEILWARDS_SMOKE_SHOTS=reference/batch1 node tools/browser_smoke_batch1.cjs
```

CHROMIUM_PATH and VEILWARDS_SMOKE_URL override runtime/server; VEILWARDS_SMOKE_INPUT=desktop|touch and VEILWARDS_SMOKE_FILE choose cases. Full actual candidate results and fixture limits: TEST_RESULTS_BATCH1. Historical browser scripts are retained as history, not current candidate commands. No physical Android/live WebRTC certification is implied.

## Protected behavior and scope

Eight local groups, hidden-number Set/Add, one-time smart roster insertion, four capacity, stable squad IDs, Alpha/Bravo, selection, tactical orders, PC/touch input and network authority remain intact. Current stat values, attack rates, fixed skill coefficients, target rules and upgrade ranks are retained. HP/model transitions still use v4.45.1's old rules: the new 60/10 **ATK** shares do not implement the later 60/40 HP reserve. No recovery/healing conversion, diminishing returns/DR overhaul, DBNO, resurrection, respawn, LAST STAND, enemy formations, advanced Q/E or card switching.

**Stop after this candidate. Batch2 requires separate user authorization.**

## Rollback

rollback/v4.45.1 contains the exact official Complete Recovery Kit, Solo HTML, Multiplayer ZIP and manifest. Archive SHA25649c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3. Extract separately and use its own tools. Never mix old helpers with new snapshot consumers. All older history remains inside that original archive. The official release and original source were not overwritten.
