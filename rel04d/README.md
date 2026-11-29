# Veilwards REL-04D technical delivery

29 November 2026 · Candidate for focused independent verification

| Revision | Git identity |
|---|---|
| Accepted development branch `dev/optimization-foundations` | `7919d4a94d85a65264abd13466d9fb321de2f0f9` |
| Accepted runtime `src` tree | `3864025fe38bccdc5b73a8375aa208c9c479d50a` |
| Rejected REL-04C candidate and direct parent | `80070418aa2a63b24654a836c84ba94ded78ba6f` |
| REL-04C runtime tree | `4b23bda1dd0f189068366d78a494d0d84d7dffd1` |
| REL-04C full tree | `ac7c75dcb8ed01c4446d2c07a0731d8e6facd4d5` |
| REL-04D candidate on `dev/rel-04-network-lifecycle` | `b4fab1af5149baba5150b6f0e40a857578efa7a0` |
| REL-04D runtime tree | `6c4bb118d56aa998f9c54d5b75021331dca7e2ea` |
| REL-04D full tree | `266d65fe9bc4328d95c6be0e518621a0d34ce957` |
| Official `v4.46` target | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

[Exact corrective diff](https://github.com/dorgesilas/Veilwards/compare/80070418aa2a63b24654a836c84ba94ded78ba6f...b4fab1af5149baba5150b6f0e40a857578efa7a0) · [Previous REL-04C delivery](https://github.com/dorgesilas/Veilwards/tree/7e1f46ca168f5f761e8c8d29ed2a6e74edeb361f/rel04c)

## REL04-V06 root cause and correction

At 320×568 coarse-pointer portrait, the REL-04C controls wrapped across the horizontal space used by the camera dock. The camera dock was independently placed at 27% of the stage height. Menu intersected Zoom Out by 22.92×10.64 CSS pixels when authority was healthy, stale, and recovered. A trusted touch at (74, 158) hit Zoom Out and changed the camera span from 16.6 to 19.92 while the Guest stayed connected.

The CSS-only production change reserves a sideways lane during coarse portrait multiplayer combat. The main controls occupy a compact three-column grid between the 84 px left inset and the 53 px right inset. The lane applies before the first performance sample, and the diagnostic rows share its width as they appear or clear. Main buttons keep at least 35 px of height and the panel background passes pointer events through. The camera dock uses its existing starting position. Its Performance Lab button shares the last row with Follow, which clears the adjacent selection tools while retaining the Lab's 44 px minimum height.

The main buttons, camera dock, tactical dock, selection controls, skill dock, and visible card controls were compared by rendered rectangles. The fixture now clears selection with the production selection replacement path and asserts a focus of -1 with zero selected IDs. Rotation checks wait for the existing ResizeObserver to align the selection tools.

| 320×568 control, all three freshness states | REL-04C bounds | REL-04D bounds |
|---|---|---|
| Menu | (57.08, 135.00) to (120.94, 164.00) | (208.67, 105.92) to (267.00, 140.92) |
| Zoom Out | (45.00, 153.36) to (80.00, 188.36) | (45.00, 153.36) to (80.00, 188.36) |
| Touch-target intersection | 22.92×10.64 px | 0 px² |

Coordinates are CSS pixels from the viewport's upper-left corner. On the candidate, a trusted touch at (49, 158) activated Zoom Out, a trusted touch at (213, 110) activated the Menu leave handler in the Guest action fixture, and (105, 204) reached the canvas through the performance panel.

[Before, stale Guest](evidence/before/320x568-stale.png) · [After, stale Guest](evidence/after/320x568-stale.png) · [All measured rectangles and touch outcomes](evidence/geometry.json) · [Viewport screenshots](evidence/after)

## Interaction and layout coverage

The 320×568 test samples healthy, stale and recovered states, then uses Chromium trusted touch events at interior points away from button centers. It checks camera span and actual menu exit. The Guest's inherited Menu permission disables the button. The layout evidence uses the genuine Guest state. The test enables Menu locally for its action check, and a separate Host test confirms that the production-enabled Menu leaves the room and opens the main menu. A trusted tap inside the noninteractive diagnostics reaches the battlefield canvas.

Additional coverage includes adjacent widths 312 and 328 at 568 px height, 360×640 and 390×844 coarse portrait, 844×390 coarse landscape, 1280×800 desktop, and a portrait-to-landscape-to-portrait round trip. The cases check initial authority, selected and deselected controls, diagnostics appearing after a performance sample, stale and recovered authority, Upgrades, and opening the lobby during combat.

The 844×390 baseline and candidate both retain the existing Upgrades and Attack-Move edge overlap, measured at 31×2.02 px, and the Lab and Alpha detachment edge overlap, measured at 41.07×4.20 px. Both pairs retain clear centers. The focused Host scene retains its preexisting 38×23.73 px Ready and Neutral intersection, and both centers remain directly hittable. The original desktop hint observation remains outside the control fix. [Rejected layout and trusted-touch trace](evidence/predecessor.tap) · [Final Chromium evidence](evidence/browser.tap)

## Exact source preservation and verification

The corrective production diff consists of `src/styles.css`. The engine, transport adapter, HTML template, input handlers, authority transitions and scheduler are byte-identical to REL-04C. Previous native WebRTC and scheduler evidence therefore still applies. The browser suite repeats the authority freshness and invitation cases with their existing assertions. [Prior native and scheduler evidence](https://github.com/dorgesilas/Veilwards/blob/d4f2734ebbdf054b3d403f9fa5da693bea25e705/rel04b/README.md)

- `python3 verify.py` passed 1,028 gameplay tests, 31 benchmark tests and the Batch 1 numerical comparison on the exact clean candidate. [Node evidence](evidence/verify.tap)
- Chromium 156 passed 107 cases, including all 103 inherited cases and four new geometry and trusted-touch cases. Zero failed, skipped or cancelled. The focused suite also extends the existing viewport cases with control-pair geometry and verified deselection. [Full Chromium TAP](evidence/browser.tap)

Both playables include the exact candidate commit and `dirty:false`. A second clean checkout reproduced both byte for byte. The Multiplayer ZIP passed archive integrity checks and has the standard three root files. [Solo HTML](Veilwards-REL-04D-b4fab1af-Solo.html) · [Multiplayer ZIP](Veilwards-REL-04D-b4fab1af-Multiplayer.zip) · [SHA-256 manifest](SHA256SUMS.txt)

## Focused reviewer instructions

Build clean checkouts of REL-04C and REL-04D with `python3 build.py` and confirm both tree identities. Run the focused Playwright browser file from the candidate checkout. Use Chromium, Node with `playwright-core`, Three.js 0.180.0, and Python with `jsonschema`. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` if needed.

```sh
mkdir -p /tmp/rel04d-before /tmp/rel04d-after
REL04D_PREVIOUS_DIST=/path/to/rel04c/dist REL04D_SCREENSHOTS=/tmp/rel04d-before \
  node --test tests/network-lifecycle.browser.mjs
REL04D_SCREENSHOTS=/tmp/rel04d-after REL04C_SCREENSHOTS=/tmp/rel04d-after \
  node --test --test-name-pattern='REL04-V0[46]' tests/network-lifecycle.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
sha256sum -c SHA256SUMS.txt
```

Physical Android, public signaling, physical four-player play and sustained hardware acceptance remain open.
