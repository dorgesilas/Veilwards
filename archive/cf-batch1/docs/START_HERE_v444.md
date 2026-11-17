# Veilwards v4.44 — Tactical Control & Movement Refinement

Released 2026-11-10 (Asia/Jakarta). Current editable source is **this kit's `src/`**. Read [AI handoff](AI_HANDOFF_v444.md), [changelog](CHANGELOG_v444.md), [tests](TEST_RESULTS_v444.md), and [patrol investigation](PATROL_SCOUT_ROOT_CAUSE_v444.md). The original [audit](CODEX_AUDIT_v438.md), [architecture](ARCHITECTURE.md), [advanced controls plan](ADVANCED_CONTROLS_IMPLEMENTATION_PLAN.md), and [Phase 2 notes](ADVANCED_CONTROLS_PHASE2_v443.md) are historical context; v444's one-use input supersedes their persistent arming instructions. The designer explicitly chose **Shift+Z/X/C for formations**. No Phase 3/multi-selection work is authorized by this release.

## Reproduce / recover

Python standard library and Node.js suffice. From this extracted kit root:

```sh
python build.py
node --test --test-reporter=tap tools/regression.test.mjs
python tools/verify.py
```

Expected **326 pass, 0 fail/skip/cancel**: 290 existing (10 adapted), 36 new. Both editions build from the same ten engine parts. `dist/Veilwards_v444_Solo.html` embeds the engine/CSS/transport but still loads pinned Three.js from the CDN, as before; standalone does not mean fully offline. Multiplayer ZIP has `index.html`, `game3d.mjs`, `p2p_transport.mjs` at its root. Serve via HTTP for module/browser checks.

The supplied manifest verifies source/docs/tools/reference hashes, direct artifacts, exact disposable rebuild, ZIP parity, test inventory and immutable rollback. Do not regenerate hashes to conceal unexplained differences. Only after an authorized, reviewed candidate: build, test, deliberately update version/docs, `python tools/create_manifest.py`, `python tools/verify.py`, `python tools/package_release.py`. Current tools emit **v444**. The complete kit ZIP excludes itself.

Optional browser reproduction requires Playwright 1.62.1 and Chromium; no npm installation is needed for regression tests. Serve `dist/` at port 8774, then:

```sh
python -m http.server 8774 --bind 127.0.0.1 --directory dist
# In another terminal:
VEILWARDS_SMOKE_SHOTS=reference/v444 node tools/browser_smoke_v444.cjs
```

Browser script defaults to `/usr/bin/chromium`, configurable with CHROMIUM_PATH / VEILWARDS_SMOKE_URL. Its TLS-verified curl CDN routing addresses this cloud's CA trust; shadows are disabled using the existing diagnostic toggle for software rendering. Read test limits before interpreting results. Patrol probe: `node tools/patrol_probe_v444.mjs [kit-root]`; default current source, 10 controlled 60-s simulations.

## Rollback

`rollback/v4.43/` contains the original complete v443 kit, exact Solo/Multiplayer files and original manifest. Original kit SHA-256: `a8c3d1dc1da3400faa1412301f6544c9f1251a5243c1839304a2ca3818a19694`. Extract that ZIP into a separate directory and use its own tools/artifacts; never mix versions. Older history, including v438 audit lineage, remains recursively inside the original kits. No durable browser save or host migration is provided.

**Live WebRTC, live mixed-version play, itch.io deployment and physical Android are unverified. The inherited v440 movement correction still requires real WebRTC and physical Android verification; v444 does not close that gap.**
