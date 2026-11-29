# Veilwards REL-04C corrective delivery

REL-04C is a direct child of the rejected REL-04B candidate. The implementation is ready for focused REL-04C-V review.

| Identity | Revision |
|---|---|
| Accepted development | `7919d4a94d85a65264abd13466d9fb321de2f0f9` |
| Accepted runtime tree | `3864025fe38bccdc5b73a8375aa208c9c479d50a` |
| REL-04B parent | `c1562e1c5f5a8305ef83e243d465277c1ce917f4` |
| REL-04B runtime tree | `9eddb972f45ea5df6626bf972dc09ef6f310b2c5` |
| REL-04B full tree | `3cde1d5a15e545c56c06c47180cc56ad54db8b28` |
| REL-04C candidate | `80070418aa2a63b24654a836c84ba94ded78ba6f` |
| REL-04C runtime tree | `4b23bda1dd0f189068366d78a494d0d84d7dffd1` |
| REL-04C full tree | `ac7c75dcb8ed01c4446d2c07a0731d8e6facd4d5` |
| Official `v4.46` target | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

[Source comparison](https://github.com/dorgesilas/Veilwards/compare/c1562e1c5f5a8305ef83e243d465277c1ce917f4...80070418aa2a63b24654a836c84ba94ded78ba6f) · [Prior REL-04B delivery](https://github.com/dorgesilas/Veilwards/tree/d4f2734ebbdf054b3d403f9fa5da693bea25e705/rel04b)

## V04 — Battlefield diagnostics

The warning and statistics now follow the existing control rows in the layout. The diagnostics stay within the central battlefield area, with room on the sides for camera and tactical controls. The battlefield warning is compact and the lobby retains the longer recovery guidance. The diagnostics let pointer events pass through.

Chromium verified healthy, stale, and recovered guest combat with a squad selected and deselected, plus the initial-authority message, lobby access during combat, and the Upgrades panel. The 390×844 case also changed to landscape and back in the same stale session. Geometry checks cover both diagnostic panels and visible main, camera, tactical, and squad-selection controls.

| Viewport | REL-04B healthy | REL-04B stale | REL-04C healthy | REL-04C stale |
|---|---|---|---|---|
| 320×568 coarse portrait | [Before](evidence/before/320x568-healthy.png) | [Before](evidence/before/320x568-stale.png) | [After](evidence/after/320x568-healthy.png) | [After](evidence/after/320x568-stale.png) |
| 360×640 coarse portrait | [Before](evidence/before/360x640-healthy.png) | [Before](evidence/before/360x640-stale.png) | [After](evidence/after/360x640-healthy.png) | [After](evidence/after/360x640-stale.png) |
| 390×844 coarse portrait | [Before](evidence/before/390x844-healthy.png) | [Before](evidence/before/390x844-stale.png) | [After](evidence/after/390x844-healthy.png) | [After](evidence/after/390x844-stale.png) |
| 844×390 coarse landscape | [Before](evidence/before/844x390-healthy.png) | [Before](evidence/before/844x390-stale.png) | [After](evidence/after/844x390-healthy.png) | [After](evidence/after/844x390-stale.png) |
| 1280×800 desktop | [Before](evidence/before/1280x800-healthy.png) | [Before](evidence/before/1280x800-stale.png) | [After](evidence/after/1280x800-healthy.png) | [After](evidence/after/1280x800-stale.png) |

Additional images cover awaiting authority, the lobby during combat, and recovery. At 320×568, the predecessor warning and statistics began at 101 px and 140.19 px. The candidate keeps the main controls above the warning and stats, which begin at 169 px and 197.84 px. The diagnostic panels intersected essential controls on the predecessor. The candidate reported zero diagnostic-to-control intersections in the tested healthy, stale, recovered, or resized layouts. [Measured rectangles](evidence/layout.json) · [Screenshot evidence](evidence)

## V05 — Invitation feedback

On REL-04B a valid snapshot 20 ms after a failed clipboard operation replaced the manual copy address with “Host updates resumed.” REL-04C displays the address in its own selectable lobby region. The address stays available across repeated freshness transitions and subsequent snapshots. Connection diagnostics still report recovery. Departing clears the invitation feedback, and a retired clipboard callback cannot populate the replacement room. The existing suite also exercises native share and clipboard success. [Invitation trace](evidence/invite-persistence.json) · [Before tests](evidence/predecessor.tap) · [After tests](evidence/focused.tap)

## Verification and retained evidence

The production diff covers HUD markup and styles, shortened battlefield status text, and ownership of invite output. Room retirement, transfer ownership, transport, authority, command sequencing and validation, acknowledgements, and the WebRTC wire format are unchanged. The REL-04B-V native WebRTC command-recovery, slow-peer isolation, and WebGL restoration evidence applies to those paths. The REL-04C runs used controlled Chromium fixtures. All 14 Host and Guest scheduler comparisons matched across 30, 60, 75, 90, 120, 144, and 165 Hz. [Matched scheduler replay](evidence/scheduler.json)

The clean candidate passed 1,028 gameplay tests, 31 benchmark tests, the Batch 1 numerical comparison, and 103 Chromium cases for **1,162 total automated checks**. The 103 Chromium cases include the 97 previous cases and six new focused cases. The gameplay, benchmark, and browser suites had zero failures, skips, or cancellations. Predecessor reproduction and scheduler replays are reported separately. [Gameplay and benchmark logs](evidence/verify.tap) · [Full Chromium log](evidence/browser.tap)

The pinned playables matched independent builds byte for byte and embed the candidate with `dirty:false`. The multiplayer archive passed integrity checks and has `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at its root. [SHA-256 manifest](SHA256SUMS.txt)

## Focused reviewer instructions

Build clean worktrees of the two revisions in the comparison. Use Chromium, Node with `playwright-core`, Three.js 0.180.0, and Python with the repository dependencies. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` for non-default locations. To save screenshots, create separate directories and set `REL04C_SCREENSHOTS` for each run.

```sh
python3 build.py
REL04C_PREVIOUS_DIST=/path/to/rel04b/dist node --test --test-name-pattern='REL04-V0[45]' tests/network-lifecycle.browser.mjs
node --test --test-name-pattern='REL04-V0[45]' tests/network-lifecycle.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
```

The predecessor-mode assertions expect both defects. Inspect the screenshots and compare the diagnostic rectangles to the Room and Upgrades controls. For the invite check, select the fallback address after the first fresh snapshot and verify it stays available after more updates and disappears on departure.
