# Veilwards v4.45.1 — Eight Groups & Smart Roster Insertion

Current release: 2026-11-11. **Edit this kit's `src/`**, never an older rollback or extracted HTML. Read [AI_HANDOFF_v4451.md](AI_HANDOFF_v4451.md), [ARCHITECTURE_v4451.md](ARCHITECTURE_v4451.md), [CHANGELOG_v4451.md](CHANGELOG_v4451.md), [TEST_RESULTS_v4451.md](TEST_RESULTS_v4451.md) and [DESIGN_REQUEST_v4451.md](DESIGN_REQUEST_v4451.md). Historical documents remain intact; this current entry overrides obsolete four-group/hero-first/dead-group-reuse instructions. Stop at v4.45.1: no advanced Q/E routing or drag/card swapping is authorized.

## Reproduce from this extracted root

Python standard library + Node.js; regressions need no npm dependencies:

```sh
python build.py
node --test --test-reporter=tap tools/regression.test.mjs
python tools/verify.py
```

Expected **403 passed, zero failed/skipped/cancelled**: 372 retained cases (17 adapted), 31 new. The verifier checks exact callback inventory, source/document checksums, both artifacts against a disposable source rebuild, ZIP root and byte parity, unchanged gameplay systems and exact original v4.45 rollback. Do not regenerate the manifest to conceal unexplained differences.

Authorized candidate release workflow: build/test, update current documentation and verification evidence, `python tools/create_manifest.py`, `python tools/verify.py`, then `python tools/package_release.py`. These tools emit **v4451**. `dist/` includes Solo HTML, Multiplayer ZIP and unpacked multiplayer files; complete-kit packaging excludes itself. Ten engine parts concatenate into one lexical scope, not separate runtime modules. Solo embeds game/CSS/transport but still requires the pinned Three.js CDN: standalone is not fully offline.

## Controls

1–8 recalls; Ctrl+1–8 sets/replaces; Shift+1–8 adds; Ctrl+A selects commandable owned squads. **Ctrl+Shift+1–8 is an additional Set alternative**. Keep the originals. Read [browser compatibility findings](BROWSER_SHORTCUT_COMPATIBILITY_v4451.md); reserved shortcuts are not portable. On touch: choose Set/Add, choose ANY number in the revealed number picker and tap ✓, or tap an already visible group. The menu returns to Select. Truly empty buttons are hidden; dead-only assigned groups remain subdued/reserved, with commandable/assigned counts. Four deployment capacity is unchanged, independent of eight groups. Each new regiment half gets its own lowest empty number, but shares one card and one capacity.

Only new deployments insert cards, by their minimum assigned group reference. All existing relative card positions persist through selection, group changes, tactical commands and encounter reconstruction. Groups and card order are private viewer-local stable-ID state, not combat/wire/checkpoint fields. Reload/rejoin/new run can reset local organization; no cross-session storage was added.

Z/X/C, Shift+Z/X/C, Q/E focus, Hold, skills and prior tactical/multi-selection behavior remain unchanged. Other players retain team-colored circles, without custom group numbers.

## Optional browser checks

Playwright and Chromium are test-only dependencies. Serve dist at localhost:8776 separately:

```sh
VEILWARDS_SMOKE_SHOTS=reference/v4451 node tools/browser_smoke_v4451.cjs
```

CHROMIUM_PATH and VEILWARDS_SMOKE_URL override executable/server. VEILWARDS_SMOKE_INPUT=desktop|touch and VEILWARDS_SMOKE_FILE select a case. See TEST_RESULTS for native input, controlled Training fixtures and cloud/software-rendering limits. `tools/browser_shortcuts_v4451.cjs` is a separate **headed** nine-tab/XTest probe requiring DISPLAY and xdotool; it checks the native browser window title, not emulated page visibility, to identify the active tab. Neither script tests real WebRTC.

## Rollback

`rollback/v4.45/` contains the untouched original Complete Recovery Kit, Solo, Multiplayer ZIP and manifest. Original kit SHA256: `00fafc8e907afb81e0e51fecd0e23d106ab63ba4f6a5c85cb768984190b82d31`. Extract it separately and use its own tools. Earlier releases remain recursively archived. Do not mix versions' engine parts or manifests.

**Physical Android, real WebRTC and mixed-version networking remain unverified, including the inherited v4.40 F3 movement-correction gap. v4.45.1 does not close that gap.** Protocol 438/wire 10/appIDv438/checkpoint 2 and command formats remain unchanged.
