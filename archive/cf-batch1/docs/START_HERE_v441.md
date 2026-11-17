# Start here — Veilwards v4.41

Read AI_HANDOFF_v441.md and CHANGELOG_v441.md, then preserved CODEX_AUDIT_v438.md / AI_HANDOFF_v438.md for architecture/design background. F1/F2 were repaired in v439, F3 in v440, F4 reward descriptions in v441. Historical documents are preserved and are not current version/test-count instructions. Current source is `src/`, not generated releases.

## Commands and release procedure

Python 3 standard library + Node.js; no npm dependencies for regression tests. Environment checked: Python 3.12.14 / Node 24.22.1.

```
node --test tools/regression.test.mjs
python build.py
python tools/verify.py
```

Expected 226 pass, zero fail/skip/cancel: original v440 212 cases remain verbatim and 14 F4 behavior cases are appended. Verifier explicitly requests TAP, checks source/tool/doc hashes, release hashes, ZIP parity, syntax, all tests, a disposable exact rebuild and untouched immediate rollback.

For a future authorized release, retain this released manifest and review changes before deliberately updating versioned tooling/manifest. Current staging sequence AFTER source review:

```
python build.py
node --test tools/regression.test.mjs
python tools/create_manifest.py
python tools/verify.py
python tools/package_release.py
```

Hash regeneration is not a substitute for reviewing a failed check. Outputs use v441 filenames; multiplayer ZIP root contains index.html, game3d.mjs and p2p_transport.mjs. Complete Recovery Kit includes source, tests, all docs, tools, current releases and original rollback; it excludes itself.

## Scope and invariants

Only engine section 05 reward numeric model, formatting and offer/ledger context changed. See AI_HANDOFF for the typed data contract. All other src files—including v440's movement repair, combat, upgrade effects, input, CSS/template, rendering, transport—remain byte-identical to v440. Protocol 438, wire 10, app ID io.itch.veilwards.p2p.v438 and checkpoint schema 2 are unchanged.

Keep the fixed 1.0 roster, stable squad IDs, per-owner ranks, Main/Secondary semantics, host authority, Training separation and release formats. No targeting, multiselection, balance work or speculative Grand Expedition. Some inherited UI build labels remain historical: identify current builds with filenames and manifest. CDN Three.js/Trystero dependencies remain; Solo is not fully offline.

## Recovery and validation limits

`rollback/v4.40/` contains the original v440 Complete Recovery Kit byte for byte (SHA-256 1a974311eeab23f4e23448f0b06956fbe218c96356967bff01aaf7cf5b889e1b), direct releases and manifest. Earlier history remains inside that ZIP. Preserve a clean copy or baseline commit before changes. On failure retain the diff and revert only the failed change or extract cleanly into another directory, then test/build/verify. Do not mix fragments/protocols. Code rollback cannot recover a browser run after refresh.

**v440 movement correction still requires real WebRTC and physical Android verification; v441 does not close that gap.** Headless browser checks and mocked callback tests are not physical-device/live-peer certification. See CHANGELOG for actual test results and browser limits.
