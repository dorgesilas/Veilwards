# Veilwards REL-04E technical delivery

29 November 2026 · Candidate for independent verification

| Revision | Git identity |
|---|---|
| Candidate on `dev/rel-04-network-lifecycle` | `93c545584882098414755d90acc65cce8eeb1d45` |
| Candidate runtime `src` tree | `37e442fd322d60d8ee0a77252639b9317a8ea2a7` |
| Candidate full repository tree | `c9ed3de32034046c77ce76550c6a2a825a485183` |
| Direct parent and rejected REL-04D | `b4fab1af5149baba5150b6f0e40a857578efa7a0` |
| REL-04D runtime tree | `6c4bb118d56aa998f9c54d5b75021331dca7e2ea` |
| REL-04D full repository tree | `266d65fe9bc4328d95c6be0e518621a0d34ce957` |
| REL-04D direct parent | `80070418aa2a63b24654a836c84ba94ded78ba6f` |
| Accepted development head | `7919d4a94d85a65264abd13466d9fb321de2f0f9` |
| Accepted development runtime tree | `3864025fe38bccdc5b73a8375aa208c9c479d50a` |
| Official `v4.46` target | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

[Corrective comparison](https://github.com/dorgesilas/Veilwards/compare/b4fab1af5149baba5150b6f0e40a857578efa7a0...93c545584882098414755d90acc65cce8eeb1d45) · [Pinned REL-04D delivery](https://github.com/dorgesilas/Veilwards/tree/efb6086e139b9de89d131558211333f4bc7e9a98/rel04d)

## Root cause and shared portrait layout

REL-04D tied its reserved portrait control space to the visibility of the Leave Room control. Single player can show performance diagnostics after a sample when AI teammates participate. The diagnostic presentation widened the default controls panel to x=305 at 320 CSS pixels, while Attack-Move independently used the same right-hand area. The predecessor matrix also reproduced collisions in several unsampled or AI-free Single player states.

On coarse-pointer portrait, visible selection tools identify combat even when no squad is selected. The existing performance and authority rows also activate the reserved lanes if visible. Main controls use the same three-column grid between the 84 px camera inset and the 53 px tactical inset in both builds. Training retains its 62 px tactical inset plus the right safe-area inset. Diagnostics occupy a full grid row and pass input to the battlefield where no button sits. Main buttons retain a 35 px minimum height, camera buttons remain 35 px wide and the Performance Lab button stays at least 44 px high. The Lab shares an existing camera row with Follow, clearing the selection tools at small portrait widths.

The tactical dock, skill dock, squad cards and selection tools retain their positioning. The CSS correction leaves the HTML template, engine, input and permission handling, authority timing, invitation ownership, simulation, scheduler and transport byte-identical. The comparison covers all `src` changes. Previous native WebRTC evidence and the matched scheduler replays remain applicable. [Native WebRTC evidence](https://github.com/dorgesilas/Veilwards/blob/d4f2734ebbdf054b3d403f9fa5da693bea25e705/rel04b/evidence/live-webrtc.json) · [Scheduler replays](https://github.com/dorgesilas/Veilwards/blob/d4f2734ebbdf054b3d403f9fa5da693bea25e705/rel04b/evidence/scheduler.json)

## REL04-V07 before and after

Each case follows the real Single player start and draft flow with one AI teammate and waits for the first performance sample. Each point is measured in viewport CSS pixels. The same relative point is used on each release's intended control.

| Case | REL-04D | REL-04E |
|---|---|---|
| Multiplayer ZIP Room center, 320×568 | (278.78, 115.50) hit Attack-Move. Room stayed closed. Intersection 31.00×23.11 px. | (113.18, 162.42) hit Room and opened the lobby. Intersection 0 px². |
| Solo HTML, 13 px inside Menu's right edge, 320×568 | (292.00, 115.50) hit Attack-Move. Combat stayed active. Intersection 31.00×23.11 px. | (254.00, 123.42) hit Menu and opened the main menu. Intersection 0 px². |
| Multiplayer ZIP, 13 px inside Upgrades' right edge, 360×640 | (332.00, 149.50) hit Attack-Move. Upgrades stayed closed. Intersection 31.00×29.00 px. | (218.34, 156.50) hit Upgrades and opened the ledger. Intersection 0 px². |

All six events were trusted touches. Each predecessor touch armed Attack-Move. The tactical selection remained neutral after each corrected touch. At 320×568 the sampled controls panel's right edge moves from 305 to 267 px.

| Capture | REL-04D | REL-04E |
|---|---|---|
| Multiplayer Single player Room | [Before](evidence/before/online-lobbyBtn-320x568.png) | [After](evidence/after/online-lobbyBtn-320x568.png) |
| Solo HTML Menu | [Before](evidence/before/solo-resetBtn-320x568.png) | [After](evidence/after/solo-resetBtn-320x568.png) |
| Multiplayer Single player Upgrades | [Before](evidence/before/online-upgradeBagToggle-360x640.png) | [After](evidence/after/online-upgradeBagToggle-360x640.png) |

The opening-wave notice briefly crosses the center lane and passes touch input through. Three additional checks opened the exact packaged playables with the natural animation clock and repeated the touches after the notice cleared. All three reached their intended controls. [Settled screenshots](evidence/after/settled) · [Packaged-playable touch traces](evidence/packaged-playables-settled.jsonl)

[Measured rectangles and touch traces](evidence/geometry.json) · [REL-04D reproduction and matrix](evidence/predecessor.tap)

## Cross-mode regression coverage

All ten rows of the portrait matrix use 312×568, 320×568, 328×568, 360×640 and 390×844. Each mode is measured with a squad selected before and after the sampling opportunity, then with the selection empty. The test checks zero selected IDs with a focus of −1. Measurements after resize wait for the existing selection-tools positioning to settle. Collision checks cover the main, camera, tactical, selection, squad and skill targets plus the Training panel where applicable. All remaining intersections across 156 measured layouts match the corresponding REL-04D rows.

| Build and mode | Geometry and presentation states |
|---|---|
| Solo HTML Single player, 0, 1 and 3 AI | Normal start and draft for all three AI counts. Diagnostics stay hidden at zero AI and appear with one and three. The one-AI round trip rotates portrait → 844×390 coarse landscape → portrait. |
| Multiplayer Single player, 0, 1 and 3 AI | Same entry, sampling and rotation coverage, with Room available. Upgrades and Room are both measured in combat. |
| Multiplayer Host | Hero skill buttons visible with a selected Hero. Pre-sample, sampled and empty selection states. Trusted Menu uses the enabled production handler. |
| Multiplayer Guest | Awaiting the first authoritative snapshot, healthy, stale and recovered. Additional captures verify authority warning visibility, opening the in-combat lobby, and separate representative layouts at 844×390 coarse landscape and 1280×800 fine-pointer desktop. |
| Solo HTML Training and Multiplayer Training | Normal Training entry and fixture-assisted placement of an allied Hero. Diagnostics and Upgrades are unavailable. The measurements include the Training panel, camera, tactical, skill and selection controls. |

The shared lanes also cleared predecessor overlaps between Performance Lab and the Single player selection controls, and between Training's Menu and Collapse controls.

[Representative Host, Training and desktop captures](evidence/after)

Trusted input also confirmed that Zoom Out increases camera span, Attack-Move arms when its own control is tapped, Performance Lab opens, and the squad checkbox selects and deselects the same squad. A tap through the visible diagnostics reached the battlefield canvas in Solo and Guest.

### Retained observations

The landscape Upgrades and Attack-Move overlap remains 31.00×2.02 px. The Lab and Alpha detachment overlap remains 41.07×4.20 px. Both pairs retain hittable centers. The selected Host Hero skill and Neutral still overlap by up to 38.00×23.73 px. The Host's passive graphics diagnostics also overlap the skill area in six sampled matrix rows, with the diagnostics retaining `pointer-events: none`. At 312–328 px, Training's Hero skill overlaps the unit picker and placement control by 15.05×23.00 px and 15.05×6.00 px respectively. Both centers still hit in each Training pair, and dimensions match the REL-04D predecessor. The matrix fails on newly observed interactive intersections and on a blocked center in any recorded exception pair.

### Preserved REL04-V06

The REL-04C predecessor again placed Menu and Zoom Out across the same 22.92×10.64 px area in healthy, stale and recovered Guest states. A trusted tap at (74, 158) hit Zoom Out and changed the span from 16.6 to 19.92. In REL-04E the overlap is zero in all three states. A touch at (49, 158) hit Zoom Out and increased span from 16.6 to 19.92. The Guest Menu fixture returned to the menu at (213, 110), and the production-enabled Host Menu did so at (262, 110). The genuine Guest Menu remains disabled. Only the specific action fixture enables it locally to exercise the leave handler at the same layout. [REL-04C reproduction](evidence/v06-predecessor.tap) · [Before screenshot](evidence/before/v06-guest-stale.png) · [After screenshot](evidence/after/v06-guest-stale.png) · [Guest and Host traces](evidence/geometry.json)

## Verification and playables

- `python3 verify.py` passed 1,028 gameplay tests, 31 benchmark tests and the Batch 1 numerical comparison. [Node verification](evidence/verify.tap)
- Chromium 156 passed 121 cases, including every one of the 107 predecessor cases and 14 new REL04-V07 cases. The combined regression total was 1,181 checks, with zero failures, skips or cancellations. [Full Chromium TAP](evidence/browser.tap)
- The 13 REL-04D reproduction and comparison cases, the REL-04C V06 reproduction, and the packaged-playable smoke checks are recorded separately from the 1,181. [Packaged-playable smoke traces](evidence/packaged-playables.jsonl)

Both playables embed `93c545584882098414755d90acc65cce8eeb1d45` and `dirty:false`. A second clean checkout reproduced both byte for byte. The Multiplayer archive passed `unzip -t` and contains `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at its root. Browser fixture code is absent from the playables. [Solo HTML](Veilwards-REL-04E-93c5455-Solo.html) · [Multiplayer ZIP](Veilwards-REL-04E-93c5455-Multiplayer.zip) · [SHA-256 manifest](SHA256SUMS.txt)

Physical Android, public signaling, physical four-player play and sustained hardware performance remain outside this Chromium evidence.

## Focused independent review

Build clean checkouts of REL-04C, REL-04D and REL-04E with `python3 build.py`. Use Chromium, Node with `playwright-core`, Three.js 0.180.0 and Python with `jsonschema`. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` if needed. Run from REL-04E.

```sh
mkdir -p /tmp/rel04e-before /tmp/rel04e-after
REL04E_PREVIOUS_DIST=/path/to/rel04d/dist REL04E_BASELINE_MATRIX=1 \
  REL04E_SCREENSHOTS=/tmp/rel04e-before node --test tests/network-lifecycle.browser.mjs
REL04D_PREVIOUS_DIST=/path/to/rel04c/dist \
  node --test --test-name-pattern='REL04-V06 trusted portrait' tests/network-lifecycle.browser.mjs
REL04E_SCREENSHOTS=/tmp/rel04e-after REL04D_SCREENSHOTS=/tmp/rel04e-after \
  node --test --test-name-pattern='REL04-V0[467]' tests/network-lifecycle.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
```

Compare the three relative touch points and the 320 px right inset against the table above. Check the retained Guest permission and the Host Menu touch independently. Use `sha256sum -c SHA256SUMS.txt` in the delivery directory, then compare the downloaded playables with clean output from the candidate checkout.
