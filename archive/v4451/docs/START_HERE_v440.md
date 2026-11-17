# Start here — Veilwards v4.40

Read [AI_HANDOFF_v440.md](AI_HANDOFF_v440.md), [CHANGELOG_v440.md](CHANGELOG_v440.md), and the preserved v438 audit/handoff for architecture and design invariants. v439 fixed F1/F2; v440 fixes F3. F4 remains open. Earlier documents/headers are historical, not current build names or test counts.

## Build and verify

Requirements: Python 3 standard library and Node.js. Audited environment Python 3.12.14, Node 24.22.1. No npm install for regressions.

```
node --test tools/regression.test.mjs
python build.py
python tools/verify.py
```

Expected 212 pass, zero fail/skip/cancel: original v439's 202 cases are retained verbatim; 10 newly appended F3 behavioral tests use actual callbacks, snapshot hydration and guest presentation with fake transport/time. Verifier explicitly requests TAP and compares a clean disposable rebuild against all five staged artifacts. It verifies source hashes, releases, ZIP parity, JS syntax, and original v439 rollback. No retries or failure suppression.

For an authorized new candidate, preserve the released manifest, stage/review changes, test/build, then deliberately version the manifest and tooling. Current release preparation sequence after review:

```
python build.py
node --test tools/regression.test.mjs
python tools/create_manifest.py
python tools/verify.py
python tools/package_release.py
```

Regenerating a manifest is not a substitute for reviewing changed source. `create_manifest.py`, `build.py`, and packaging filenames are version-specific. Current multiplayer ZIP root is exactly index.html, game3d.mjs, p2p_transport.mjs. The Complete Recovery Kit excludes itself but includes current artifacts, source, tests, docs, tools and the original rollback.

## Scope and compatibility

No movement speed, acceleration, turning, pathfinding, formation, combat, selection, touch/PC input, balancing or packet-format changes. Protocol 438, wire 10, app ID io.itch.veilwards.p2p.v438, checkpoint schema 2 are unchanged. Shared host authority and single-source build remain. Compatibility is established by unchanged wire/command schema, not a live mixed-version WebRTC test.

CDN dependencies and historical UI version labels remain unchanged. Use release filenames/manifest to identify v440. Solo still requires Three.js internet delivery; multiplayer additionally loads pinned Trystero.

## Recovery

The original v439 Complete Recovery Kit is preserved byte-for-byte under rollback/v4.39 with direct Solo/multiplayer artifacts and its manifest. Its SHA-256 is 083bc4db081073e1cc80f044f02fd902a724ccc14c0b6346e7b6a53fe040b00e. Earlier v438 history remains inside it. Do not overlay fragments across versions. Revert a failed working change or extract a clean kit into a new directory, test/build/verify and keep peers on matching builds. Source recovery cannot restore a run after reload.

1.0 roster remains fixed; Grand Expedition, manual targeting and multiselection remain outside this patch. Physical Android and live WebRTC remain unverified; consult the changelog for actual smoke results.
