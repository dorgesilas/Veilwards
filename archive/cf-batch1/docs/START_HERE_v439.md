# Start here — Veilwards v4.39

## Scope and source of truth

This kit is complete without prior chat history. Read this page, [AI_HANDOFF_v439.md](AI_HANDOFF_v439.md), [CODEX_AUDIT_v438.md](CODEX_AUDIT_v438.md), and [AI_HANDOFF_v438.md](AI_HANDOFF_v438.md). The last two are preserved baseline records: F1/F2 are now fixed; F3/F4 are NOT fixed. Current implementation is `src/`, not generated `dist/` or historical notes.

Only two gameplay-code defects changed:
1. Training Clear all cancels pending Secondary arrows before IDs are reused. Upgrade ranks and Clear log semantics remain unchanged.
2. Host command validation and `change` independently accept only `shield`, `balanced`, or `spear`. Valid formations and owner authorization remain intact.

There are exactly two new regression cases. All existing assertions are preserved; one old test has a deterministic RNG fixture correction. All 202 pass. Both new cases were observed failing against the original code before repair.

Protocol **438**, wire **10**, room app ID **io.itch.veilwards.p2p.v438**, checkpoint schema **2** remain unchanged. New validation rejects malformed traffic; normal messages/columns are unchanged. v438 and v439 are format-compatible by inspection; a live mixed-version session has NOT been tested. Prefer v439 on every peer so every host has the repair.

## Development workflow

Python 3 standard library + Node; no npm dependencies for tests. Validated with Python 3.12.14 / Node 24.22.1.

```
node --test tools/regression.test.mjs
python build.py
python tools/verify.py
```

`verify.py` explicitly requests TAP and verifies source checksums, all release hashes, untouched rollback hashes, ZIP parity, JS syntax, all 202 cases, and a disposable exact rebuild comparison of all five dist files. It does not overwrite releases. Old `--baseline` instructions are historical.

After a future authorized source/doc/tool change, old candidate hashes will correctly fail. Preserve the released manifest, test/build a new staged version, review changes, then use a correctly versioned manifest procedure. Current sequence AFTER review:

```
python build.py
node --test tools/regression.test.mjs
python tools/create_manifest.py
python tools/verify.py
python tools/package_release.py
```

The v439 tooling uses explicit versioned filenames/counts. Update it deliberately for another release; do not blindly regenerate hashes to conceal failures. The stale v437 manifest helper was replaced. Historical preview generators remain historical and are not release builders.

## Layout and navigation

Ten lexical sections in filename order; see AI_HANDOFF_v438 for navigation and invariants. Build-time concatenation remains unchanged. CSS/template and pinned dependencies remain unchanged. UI version labels inherited from v438 are intentionally not redesigned; use the manifest and filenames to identify this release.

Current `dist/` contains Solo HTML, multiplayer ZIP, index.html, game3d.mjs, p2p_transport.mjs. The generated Complete Recovery Kit ZIP excludes itself. Multiplayer ZIP has those three runtime files at its root. Solo needs CDN Three.js; multiplayer additionally loads pinned Trystero. Neither is fully offline.

No balance/roster/targeting/selection changes. Preserve per-owner ranks, stable squad IDs, Main/Secondary distinctions, damage/rounding, checkpoint allowlists, local-only Training, and host authority. 1.0 roster is fixed; Grand Expedition remains out of scope.

## Recovery

`rollback/v4.38/Veilwards_Recovery_Kit_v438.zip` is the original uploaded ZIP, byte for byte (SHA-256 08df1661d2c5e2b4017a178f879b2679e8ab6d66accc727b57757da13bcff500). Direct v438 Solo/multiplayer and manifest are also untouched. Earlier history is inside that original ZIP, not missing dependencies.

Before changes, make a baseline commit/tag or separate clean copy. On failure save the diff, revert only the failed change or extract cleanly into a new directory, rebuild/verify, and keep peers on a matching restored release. Do not mix fragments/wire schemas. Rollback does not restore an in-progress browser run.

## Validation and limitations

Read [MAINTENANCE_v439.md](MAINTENANCE_v439.md) for exact verified checks and limitations. Physical Android/PC GPU performance, live WebRTC/mixed-version connectivity, NAT/TURN, itch.io iframe deployment and complete organic run remain unverified. A limited headless-browser smoke is not certification of these areas.

## Pre-existing test fixture correction

The existing checkpoint test at tools/regression.test.mjs near line 2543 assumed its three random reward cards always included Additional Whirlwind Spin, although four Lone upgrades are eligible. A diagnostic run reproduced this old assertion failure (test 163). Its VM-local RNG is now fixed to zero for this one case, preserving every assertion and actual gameplay RNG. This is a correction to one of the original 200 tests, NOT a third new test or gameplay fix. The verifier prints captured test diagnostics on failure and never retries or ignores failures.
