# Veilwards — PROP-01-P02-C01 Experimental Delivery Report

**Status:** Experimental candidate ready for owner visual/playability review (pending owner acceptance; NOT promoted to production `main` or official `v4.49`).

## 1. Provenance & Build Identities

| Identity | Value |
| --- | --- |
| Candidate Build ID | `PROP-01-P02-C01` (internal `BUILD_ID` preserved at `v4.49`) |
| Source Branch | `experiment/prop-01-p02-c01-atlas-refinement` |
| Source Commit SHA | `1b647ba29bae12d11d274373c98ca78d3288352d` |
| Source Full Tree SHA | `807d083886e779441a42edb3e3ad501df6196da2` |
| Runtime `src` Tree SHA | `38a7bdfdd28f46b66344a1c867b5644379c32cd6` |
| Parent P02 Commit SHA | `71ba289fa44cf386d5c264045620fc6dd44c1d89` (`experiment/prop-01-p02-contextual-integration`) |
| Destination Base Commit | `8925945657b25cea68ecfd46a680e502abafbe2c` |
| Prop Asset Donor Commit | `b60927a819bae62305ddf08300c6322aa19845b5` |
| Compatibility Guard | `v4.49` / Protocol `438` / Wire `10` / Campaign Prog `4` / Route `1` |
| Clean-Worktree Reproducibility | Verified byte-for-byte identical (`cmp -s` PASS) |

### Packaged Playable Artifacts

| Artifact | Size (bytes) | SHA-256 |
| --- | ---: | --- |
| `Veilwards_PROP-01-P02-C01_Solo.html` | 2,632,361 | `47f4fb69af657202242c7645f7ecf99804dcf749ac8d0180de6f5b2f5a48c213` |
| `Veilwards_PROP-01-P02-C01_Itch_Multiplayer.zip` | 656,559 | `13d945783469313fd970d4cac116dc96ee7cf77d2f78344ffa09f01ab3a116c1` |

## 2. Implemented Changes

1. **Subdued Medieval Atlas Ground Inscriptions (Approved Option B):**
   - Rendered as flat, ground-aligned, slope-conforming cartographic serif lettering printed directly on clear local terrain using **1 shared cached `CanvasTexture` + 1 merged mesh (1 draw call)** per battlefield.
   - Zero boxes, plaques, borders, or glow; `depthWrite: false`, `polygonOffset`, `renderOrder: 6.1`, and `mesh.raycast = () => {}` so pointer clicks, box-drag selection, move/attack orders, and touch input are never blocked.
   - Upright from the default isometric camera with `180°` yaw flip hysteresis (`±0.18` cos-yaw band) so text stays readable if the camera rotates to the opposite hemisphere.
2. **Approved World-Space Visual Vocabulary (Semantic Roles Only — No String Matching):**
   - `beachhead`: `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `A` (no duplicate stacked label where starting military camp co-locates with hub extraction; optional cache/raider sites never receive capture letters).
   - `wilderness_a`: `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`, `A`.
   - `wilderness_b`: `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`, `A`.
   - `eastern_front`: `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`, `A`, `B`.
3. **Capture Marker Visual Hierarchy:**
   - **Inactive / uncaptured:** subdued muted ground ring + flat ground atlas letter (`A`/`B`); no permanent floating billboard.
   - **Capturing / contested / neutralizing:** temporarily stronger ring (dashed amber when contested) + inner progress arc + compact contextual pill (`A · 56%`, `A · CONTESTED 65%`, `A · −74%`).
   - **Captured & stable:** ring returns to subdued treatment; ground letter remains; compact confirmation pill shows **exact letter + crisp vector-stroked checkmark** (`A ✓`, no platform emoji font). Any later contest or enemy reversal immediately clears `A ✓`.
4. **Camp Visual Refinement & Clutter Trim:**
   - Softened bright tent canvas and reduced beam-vs-canvas contrast across Vale, Heath, and Slate biomes without modifying ENV architecture or weakening signal/aid cross cues.
   - Trimmed **47 purely decorative passable clutter props** (`137 → 90` total across all 4 nodes) while preserving **all 11/11 solid prop footprints (`tent-large`, `tent-small`, `guard-shelter`) byte-for-byte identical to P02**.
   - Idle camps and extractions no longer float permanent verbose labels; concise contextual pills appear only when occupied, ready to travel, recovering (`⏱ RECOVERING`), or hovered on desktop.

### Per-Node Prop & Footprint Delta (P02 → C01)

| Node | P02 Props | C01 Props | Decorative Delta | Solid Props (P02 → C01) | Footprints Identical |
| --- | ---: | ---: | ---: | ---: | :---: |
| Beachhead | 31 | 21 | −10 | 3 → 3 | Yes |
| Wilderness A | 33 | 21 | −12 | 2 → 2 | Yes |
| Wilderness B | 37 | 24 | −13 | 3 → 3 | Yes |
| Eastern Front | 36 | 24 | −12 | 3 → 3 | Yes |
| **Total** | **137** | **90** | **−47** | **11 → 11** | **Yes** |

## 3. Comparative Performance Benchmark (P02 `71ba289` vs C01 `1b647ba`)

Measured in headless Chromium SwiftShader (`960×540`, `DPR=1`, paired windows):

| Scenario | Draw Calls | Triangles | Visible Props | Prop Tris | Atlas Draws | Median Frame Time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `beachhead-low` | 143 → 139 (-4) | 67,385 → 66,045 (-1,340) | 16 → 10 | 3,756 → 2,868 (-888) | 1 | 249.9 → 266.7 ms (+16.8) |
| `beachhead-medium` | 144 → 140 (-4) | 117,965 → 115,713 (-2,252) | 25 → 16 | 7,232 → 4,936 (-2,296) | 1 | 316.6 → 266.6 ms (-50.0) |
| `beachhead-high` | 144 → 140 (-4) | 223,509 → 220,057 (-3,452) | 31 → 21 | 10,964 → 7,524 (-3,440) | 1 | 483.3 → 450 ms (-33.3) |
| `beachhead-shadows-off` | 98 → 94 (-4) | 65,598 → 63,346 (-2,252) | 25 → 16 | 7,232 → 4,936 (-2,296) | 1 | 216.7 → 216.7 ms (+0.0) |
| `wilderness-a` | 162 → 155 (-7) | 357,368 → 354,184 (-3,184) | 27 → 17 | 8,156 → 5,524 (-2,632) | 1 | 450 → 449.9 ms (-0.1) |
| `wilderness-b` | 156 → 151 (-5) | 259,281 → 255,753 (-3,528) | 30 → 19 | 9,048 → 6,020 (-3,028) | 1 | 550 → 483.3 ms (-66.7) |
| `eastern-front` | 162 → 157 (-5) | 172,120 → 169,466 (-2,654) | 27 → 17 | 7,456 → 5,092 (-2,364) | 1 | 316.7 → 333.3 ms (+16.6) |

## 4. Technical Verification Summary

- `python3 verify.py`: **1,147/1,147** gameplay regression tests PASS, **32/32** benchmark tests PASS, Batch 1 numerical parity PASS.
- Specialized Node suites (all 17 `tests/*.test.mjs` including new `tests/prop-01-p02-c01.test.mjs`): **97/97 PASS** (exact 11/11 solid footprint parity against `71ba289`, semantic atlas vocabulary, 180° flip, capture state transitions + immediate reversal, vector checkmark stroke verification, zero steady-state texture growth, compatibility guards).
- `node tools/validate-authored-battlefield.mjs`: **4/4 nodes PASS**, **0 blocking issues**.
- `tests/training-damage-containment.browser.mjs`: **7/7 PASS**.
- `tests/prop-01-p02-c01.browser.mjs`: **3/3 PASS** (Browser 1: all 4 Act I nodes, matched before/after captures, click-through move order over ground inscription, all capture states + `A ✓` + reversal, 180° yaw flip, mobile `844×390`, Training Ground smoke, GPU geometry/texture lifecycle; Browser 2: Local 2P WebRTC Host High/Shadows ON vs Guest Low/Shadows OFF; Browser 3: Paired P02 vs C01 comparative benchmark).

### Unverified Environments & Carried-Forward Notes

- Physical desktop GPU, physical mobile hardware, real WAN 4P / reconnect / mixed-build sessions, and cold-cache CDN Three.js load were not executed in this sandboxed headless VM.
- Pre-existing carried-forward legacy browser test failures inherited from destination `89259456` (`tests/act1-c02-acceptance.browser.mjs`, `tests/silhouette-instancing.browser.mjs`, `tests/resource-lifecycle.browser.mjs`) remain unchanged and out of scope for C01.

## 5. Evidence Index

Matched before (P02) and after (C01) screenshots plus JSON reports live under `evidence/`:
- `01_before_p02_beachhead_overview.png` / `02_after_c01_beachhead_overview.png`
- `03_before_p02_beachhead_camps_closeup.png` / `04_after_c01_beachhead_camps_closeup.png`
- `05_after_c01_capture_inactive.png`, `06_after_c01_capture_capturing.png`, `07_after_c01_capture_contested.png`, `08_after_c01_capture_captured_check.png`, `09_after_c01_capture_reverted.png`
- `10_after_c01_camera_rotated_180.png`
- `11_before_p02_wilderness_a_forward_camp.png` / `12_after_c01_wilderness_a_forward_camp.png`
- `13_after_c01_wilderness_b_slope_atlas.png`
- `14_before_p02_eastern_front_ab.png` / `15_after_c01_eastern_front_ab.png`
- `16_after_c01_mobile_landscape.png`
- `17_after_c01_webrtc_host_high.png`, `18_after_c01_webrtc_guest_low.png`
- `browser_verification_report.json`, `validator_report.json`
