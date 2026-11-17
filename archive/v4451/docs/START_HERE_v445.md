# Veilwards v4.45 — Multi-Selection & Persistent Control Groups

Current release date: 2026-11-10 (client context). Editable source is **this kit's `src/`**. Start with [AI handoff](AI_HANDOFF_v445.md), [changelog](CHANGELOG_v445.md), [verification record](TEST_RESULTS_v445.md) and [approved request](DESIGN_REQUEST_v445.md). Historical architecture/advanced-controls plan, v444 handoff and changelog remain unchanged for context. This release authorizes multi-selection/groups and supersedes their stop-before-Phase3 instructions. **Stop after v445; advanced Q/E routing requires a new instruction.**

## Reproduce

Python standard library + Node.js; no npm package is needed for regressions. From this extracted root:

```sh
python build.py
node --test --test-reporter=tap tools/regression.test.mjs
python tools/verify.py
```

Expected **372 passed, zero fail/skip/cancel: 326 existing (13 adapted), 46 new**. Solo and Multiplayer share ten concatenated engine parts. Solo HTML embeds game/CSS/transport but still loads pinned Three.js from the CDN; standalone does not mean fully offline. Multiplayer ZIP has index.html/game3d.mjs/p2p_transport.mjs at its root.

Optional browser smoke: Playwright + Chromium (`/usr/bin/chromium`, or CHROMIUM_PATH). Serve dist at localhost:8775 in a separate terminal, then `VEILWARDS_SMOKE_SHOTS=reference/v445 node tools/browser_smoke_v445.cjs`. VEILWARDS_SMOKE_URL can override the server. Read TEST_RESULTS for controlled fixtures, CDN/cloud CA, software rendering and device/network limits.

The supplied verifier checks source/docs/tools/reference hashes, all372 tests and callback inventory, exact disposable rebuild, ZIP parity, unchanged combat/movement/stat sections, and exact original v444 rollback. Do not regenerate hashes to hide unexplained mismatches. For an authorized reviewed candidate: build/test, deliberately version tools/docs, `python tools/create_manifest.py`, `python tools/verify.py`, then `python tools/package_release.py`. Current tools emit **v445**; complete-kit packaging excludes itself.

## Controls

- Normal unit/card tap replaces selection; Shift-click toggles. Regiment header selects both; Alpha/Bravo buttons select one. Card checkboxes add/remove individual squads. Select all button / Ctrl+A includes owned living nonretired squads only.
- Ctrl+1–4 replaces a group; Shift+1–4 adds; 1–4 recalls. A squad belongs to at most one group. On touch, choose **Set** or **Add** in the compact group menu, then tap a numbered button; menu returns to Select. Group-button small counts are living squads, independent of capacity.
- New deployments use the lowest unused active group; regiment halves initially share it. Existing custom membership is never renumbered or displaced. When all four are occupied, recruits show `?` until assigned.
- Z/X/C remains one-use Attack-Move/Defense/Neutral. Shift+Z/X/C changes only the focused Warband's formation. H holds all selected squads. Skills target the focus only; Q/E with regiment focus selects only that regiment's Alpha/Bravo, as before. No group-wide ability scan/filter/routing.

## Persistence / rollback

Groups and active selection are viewer-local Sets of **stable squad IDs**. Same run ID means they survive waves, rewards, shops, intermission, object reconstruction and guest snapshots. They are not tied to card ordering, and do not alter squad.groupId (regiment family), cost or identity. Same-run death/retirement/revival details: AI_HANDOFF. New run, reset/leave and Training Clear All clear them. No cross-session storage or durable save was added.

`rollback/v4.44/` contains exact original v444 full kit, Solo/Multiplayer files and manifest. Original kit SHA-256: `52ca0908c72cb02da4b127909ae2ee302a5219d2f906608cbbd8343bcd950776`. Extract it to a separate directory and use its own tools; never mix parts/manifests. Earlier history remains recursively archived.

Protocol438/wire10/appIDv438/checkpoint2 and individual command formats are unchanged. **Physical Android, live WebRTC and mixed-version sessions remain unverified, including v440's inherited F3 correction. v445 does not close that gap.**
