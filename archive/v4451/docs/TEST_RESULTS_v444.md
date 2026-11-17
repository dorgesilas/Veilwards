# Test / verification record — Veilwards v4.44

Date: 2026-11-10 (Asia/Jakarta). Linux cloud executor; Python 3.12.14, Node 24.22.1, Playwright 1.62.1, Chromium 156.0.8078.79 with SwiftShader software WebGL. No physical Android device or live multiplayer peer session.

## Exact automated accounting

Original released v443: **290 tests, 290 passed, 0 failed/skipped/cancelled**, rerun before editing; raw `REGRESSION_BASELINE_v443.tap`.

Current v444: **326 tests, 326 passed, 0 failed/skipped/cancelled**. **290 existing (10 adapted), plus 36 new tests**; adaptations are not counted as new. Raw `REGRESSION_v444.tap`. Tests execute actual source functions, real input callbacks, Training patrol/combat, and actual multiplayer host command/guest ack/snapshot callbacks in a simulated browser. Some inherited preservation assertions use source checks; new behavioral coverage is not based solely on text matching.

`tools/test_inventory.mjs` registers actual callbacks (including generated cases) without running tests. Verifier compares all 290 registrations against the original ZIP, permits only indices 45,227,251,252,255,258,263,268,272,275 to differ, and requires 36 uniquely named new registrations. Exact old/new names: UPDATED_EXISTING_TESTS_v444.json. Reasons: 45 accepts the new visual phase argument while retaining selection material checks; 227/263/268 assert reachable attack positions/repath cadence instead of enemy-center routes; 251/252/255 use living guest target fixtures to exercise real local validation (255 no longer sends a nonexistent target); 258/272 reflect approved one-shot/selection/Neutral semantics; 275 uses the refined alpha values. Harness DOM stubs gained setAttribute/classList.toggle for the actual immediate dock refresh. No old cases removed.

New tests cover input arm/consume/replace, assigned-mode persistence, new recruits/selection, invalid/cancelled mouse/touch/gesture handling, keyboard typing/IME/repeat/modifiers, Shift formations/Q/camera; eight directions, weighted cost, corner/caller-bound passability, normalized speed/acceleration and turning, deterministic finite map paths, defensive bound; actual Bran/swords patrol hits with strict hit-distance assertions, legitimate fast escape, legal-range hysteresis, restrained repath, target-loss semantics; actual soldier mesh gait in all eight directions, stationary/hydrated entities, other archetypes and configured circles; legacy/new navigation capability, guest rejection cleanup and host viewer arming isolation.

## Browser smoke — 4 of 4 passed

| Build | Inputs / viewports | Result |
| --- | --- | --- |
| Solo HTML | mouse/keyboard, 1280×800 | passed; 0 page errors |
| Multiplayer index/modules | mouse/keyboard, 1280×800 | passed; 0 page errors |
| Solo HTML | native emulated touch, 844×390 +390×844 layout | passed; 0 page errors |
| Multiplayer index/modules | native emulated touch, 844×390 +390×844 layout | passed; 0 page errors |

Real WebGL boot and Training placement; native HUD presses, keyboard ZXC and Shift ZXC on desktop; typing suppression in a temporary visible input; ground clicks/one-shot assignment persistence, subsequent Neutral replacement, counts and distinct armed highlight; touch-down preview issues nothing until release; controlled target death stops Neutral pursuit; dead enemy model suppressed then ResetCombat revives same record. Portrait/landscape confirm all icon centers receive hits and adjacent hints fit the viewport. Solo desktop additionally spawned the actual moving Patrol Scout through Training callbacks, issued Attack-Move/manual target and observed Main action count become1. Controlled positions/paused fixture setup and existing __VEILWARDS_DEV__ diagnostic API are used; this is smoke coverage, not an uninterrupted campaign or live network match.

Raw BROWSER_SMOKE_v444.log and reproducible tools/browser_smoke_v444.cjs. Initial script attempts exposed a fixture attempting to focus a hidden field; final script uses a visible input and all four runs pass. No game-source fix was needed for that fixture.

CDN Three.js 0.180.0 bytes fetched with TLS-verified curl and routed to Chromium to accommodate cloud CA trust. Existing diagnostic shadows toggle disabled cast shadows for software-renderer cost. No performance/fps certification. Screenshots are actual game renders (some paused to inspect UI/preview), not HTML mockups: `reference/v444/desktop-assigned.png`, `desktop-preview.png`, `desktop-patrol-gameplay.png`, `touch-assigned.png`, `touch-preview.png`, `touch-portrait.png`. UI captures reviewed visually; thin outer and subtler inner defense circles intentionally remain faint.

## Release integrity / rollback

Release verifier passes: source/document/tool/reference checksums; 10 engine parts; module syntax; exact five generated files from disposable same-source rebuild; multiplayer ZIP root and byte parity; all326 tests/accounting; original v443 rollback SHA and exact release/manifest parity. `RELEASE_VERIFICATION_v444.log` records the result. The packaged kit is extracted fresh and its verifier rerun before upload; no edits to gameplay source during packaging.

Original v443 workspace inventory of **118 files** checked byte-for-byte unchanged. Original complete recovery ZIP SHA: a8c3d1dc1da3400faa1412301f6544c9f1251a5243c1839304a2ca3818a19694. Source01 mesh assets, source03a effects/upgrade registry, and p2p_transport.mjs are unchanged; the entire source03 update(dt) combat/damage/healing loop through end() and source02 stat/formation/movement-profile definitions preceding net are byte-identical. Exact diff: SOURCE_DIFF_v444.patch; modified source/build list: MODIFIED_SOURCE_v444.json (8 engine parts +HTML +CSS, and build.py).

## Remaining verification / known limits

- **Real WebRTC, live mixed-version peers and physical Android are not tested. Inherited v440 F3 still requires real WebRTC and Android verification; this release does not resolve that gap.** Packet/callback tests do not certify transport connectivity, latency or devices.
- Optional navigationVersion:2, protocol438/wire10/appIdv438/checkpoint2 retained; older clients may display cardinal previews and path tie choices may differ. No live interoperability certification. No itch.io upload/deployment test.
- No long campaign, large-army/performance, durable save/host migration/reconnect identity certification. Existing dynamic overlap/formation spacing preserved, no unit reservation avoidance added. Faster enemies may legitimately escape; no universal interception or damage-rate promise.
- Browser/software and eight-direction mesh tests do not certify physical-device animation smoothness or touch ergonomics. Source-level circle geometry uses exact configured world radii; pixel projection/perceptual faintness still benefits from designer playtesting.
- No Phase3/multi-selection/groups/A-S-D/Q-E rerouting implemented. Stop for review.

## 36 new registered cases

1. v4.44 input: Z issues Attack-Move once, rearms Neutral, then an ordinary click retreats
2. v4.44 input: X issues Defense once; Neutral rearms without clearing the assigned anchor
3. v4.44 input: C only arms Neutral and cannot silently cancel an assigned order
4. v4.44 input: selecting/reselecting a squad cancels arming; newly recruited squads are Neutral
5. v4.44 input: mouse and touch release consume the same one-time command
6. v4.44 input: invalid clicks and cancelled camera gestures disarm without replacing the assignment
7. v4.44 input: Escape cancels arming before using its existing pause behavior
8. v4.44 keyboard: typing, IME, lobby and noncombat contexts suppress tactical shortcuts
9. v4.44 keyboard: repeat and browser modifiers do not fire tactical commands
10. v4.44 keyboard: Shift Z/X/C retains formations while plain keys arm tactics
11. v4.44 keyboard: Q abilities and camera controls retain their routing
12. v4.44 navigation: every cardinal and diagonal neighbor is one deterministic tile step
13. v4.44 navigation: diagonal costs are geometric and avoid the cardinal zigzag
14. v4.44 navigation: diagonals cannot cut either blocked corner
15. v4.44 navigation: caller-supplied impassable cells also prevent diagonal corner cutting
16. v4.44 navigation: direction never multiplies speed or acceleration
17. v4.44 navigation: new diagonal headings still turn before translating
18. v4.44 navigation: paths terminate deterministically on blocked and varied map goals
19. v4.44 navigation: eight-way defense routes still respect the exact circular bound
20. v4.44 pursuit: real Patrol Scout regression for hero
21. v4.44 pursuit: real Patrol Scout regression for regiment
22. v4.44 pursuit: faster patrols can legitimately escape without speed/range buffs
23. v4.44 pursuit: inner/outer movement hysteresis prevents repeated in-range replanning
24. v4.44 pursuit: movement hysteresis never authorizes an out-of-range attack
25. v4.44 pursuit: target tile jitter has a restrained repath cadence
26. v4.44 pursuit: all three manual target-loss behaviors retain their fixed semantics
27. v4.44 visual: gait phase is distance-driven and identical in all eight directions
28. v4.44 visual: actual hero swords meshes walk visibly in every direction
29. v4.44 visual: actual regiment swords meshes walk visibly in every direction
30. v4.44 visual: stopped/turning units do not accumulate a walking gait
31. v4.44 visual: gait survives guest entity replacement and ignores large position corrections
32. v4.44 visual: detection dashes and pursuit perimeter use the configured fixed anchor
33. v4.44 visual: other archetype meshes keep finite poses with no stat mutation
34. v4.44 network: navigation capability keeps legacy cardinal prediction and enables diagonal prediction
35. v4.44 network: queued/rejected guest orders never rearm aggressive input
36. v4.44 network: authenticated remote orders do not consume the host viewer arming state
