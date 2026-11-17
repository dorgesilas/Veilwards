# Test results — Veilwards v4.45.1

Verification date 2026-11-11. Baseline is the released v4.45 Complete Recovery Kit from the established shared Drive folder, SHA256 `00fafc8e907afb81e0e51fecd0e23d106ab63ba4f6a5c85cb768984190b82d31`. The original 165-file extracted baseline inventory is unchanged, and the full original archive is included under rollback/v4.45.

## Automated results

- Original baseline: **372/372 passed**, zero failures/skips/cancellations (REGRESSION_BASELINE_v445.tap).
- Current suite: **403/403 passed**, zero failures/skips/cancellations (REGRESSION_v4451.tap).
- **372 retained cases, 17 adapted; 31 new cases**. Adaptations adjust old four-group, shared-detachment default, hero-first order and related fixture/count expectations; they are not new coverage. Exact registration/callback comparison is enforced by verify.py, with names/indices in UPDATED_EXISTING_TESTS_v4451.json. All other retained callbacks match445.
- New cases exercise actual game callbacks: eight Set/Add/recall and Ctrl+Shift paths; at-most-one group; lowest genuinely empty numbers; manual preservation; nonconsecutive/one-free/full regiment allocation; dead membership reservation; hidden/ascending UI and hidden-number picker; retirement; four regiments/eight groups/four capacity; Lone 7 cost 2; all six requested insertion examples; stable identities and minimum-half reference; no continuous sorting; future explicit list compatibility; full real encounter update/reward/shop/intermission/checkpoint flow; real guest/host command and snapshot callbacks; new-run cleanup.
- Retained suite still covers movement, acceleration/turning, Attack-Move, Defense boundaries/return, manual target lifecycle, Hold, one-use arming, selection/touch callbacks, Regiment Alpha/Bravo, focused skills, F1–F4 fixes, ownership/command validation and authority. Actual callbacks in VM fixtures are not live network/device tests.

## Browser evidence

**Passed all four rendered-game cases** in Chromium156.0.8078.79: Solo desktop1280×800, Multiplayer desktop1280×800, Solo touch844×390 plus390×844, and Multiplayer touch844×390 plus390×844. Each case checked insertion [Kael1, Bran2], stable existing card order after assignment/recall, hidden Group8 creation and Add, empty/ascending visibility, dead membership/subdued state and revival, four regiment cards/four capacity/eight numbers, all-eight recall, and the retained Defense one-shot reset. All group/picker/camera/tactical targets were in bounds and unobstructed with Set mode open. **Zero uncaught page errors** in each case. Full log: BROWSER_SMOKE_v4451.log. Test-only dependencies: Playwright1.62.1 and system Chromium, Node24.22.1, Python3.12.14.

The focused browser test uses actual builds, a software WebGL renderer and native mouse/touch taps with elementFromPoint obstruction assertions. Training palette callbacks create fixtures; the existing read-only diagnostics inspect identities/roster. Deliberate paused/dead fixture changes are stated in the script. Menu options use Playwright selectOption, which fires the actual input/change callbacks; card/group/Apply/battlefield actions use native mouse/touch events. Physical native dropdown UX was not tested. SelectAll triggers HUD refresh after the paused death fixture; direct state mutation alone does not set the game's dirty flag. An initial test timed out for that fixture reason, then the test was corrected without changing gameplay source. Pinned Three.js files were fetched with TLS-verified curl and routed byte-for-byte to the browser to work around cloud browser certificate trust. Shadows are disabled using the pre-existing diagnostic switch for software rendering only. Shipped behavior remains unchanged. Native page errors are collected; no performance claim follows from SwiftShader.

Screenshots are actual rendered browser output in reference/v4451, not mockups. Captures include smart insertion and four regiment cards with eight independent group buttons, landscape and portrait touch layouts. The number picker and all group/camera/tactical controls are checked unobstructed while Set mode is open.

## Browser shortcuts

A separate headed Chromium 156.0.8078.79 experiment opened nine native tabs in one window under Xvfb and sent 32 native XTest combinations. Without prevention, Ctrl+1–8 switched to tabs 1–8. With prevention, all stayed in tab 9 in this build. Ctrl+Shift+1–8 remained in tab 9 with and without prevention. Native window title was the active-tab evidence; emulated document visibility was rejected as unsuitable. Full raw observations: BROWSER_SHORTCUT_PROBE_v4451.json. Published Chrome/Firefox shortcut references and compatibility limits: BROWSER_SHORTCUT_COMPATIBILITY_v4451.md. Original bindings retained plus Ctrl+Shift Set fallback and on-screen Set/Add. Actual Firefox was not tested.

## Release verification

**Release verifier passed:**403 cases; syntax; manifest hashes; disposable exact rebuild of all five output files; Multiplayer ZIP root/byte parity; unchanged gameplay parts and transport; unchanged stat/formation/movement profiles and recruitment/economy tail; boot differences limited to read-only roster diagnostic/version; untouched historical documents/screenshots; exact v445 rollback archive SHA and release artifact/manifest parity. The Complete Recovery Kit passed CRC validation and this same verifier from a fresh separate extraction. See RELEASE_VERIFICATION_v4451.log. Both releases are generated by the same build.py from this source.

## Not verified

**No physical Android, real live WebRTC peer session, mixed-version multiplayer, Windows/macOS/Firefox game session, extension conflict, real device GPU or sustained performance test was performed.** Touch emulation and actual multiplayer callback tests do not close these gaps. In particular, **v4.40's F3 multiplayer movement correction still needs real WebRTC and Android verification; v4.45.1 does not resolve it**. No protocol/schema changes were made:438/wire 10/appIDv438/checkpoint 2. No cross-session layout save or page reload/rejoin recovery was added.
