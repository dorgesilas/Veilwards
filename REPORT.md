# Veilwards — PROP-01-P02-C02 Experimental Delivery Report

**Status:** Experimental candidate ready for owner visual/playability review (pending owner acceptance; NOT promoted to production `main` or official `v4.49`).

## 1. Provenance & Build Identities

| Identity | Value |
| --- | --- |
| Candidate Build ID | `PROP-01-P02-C02` (internal `BUILD_ID` preserved at `v4.49`) |
| Source Branch | `experiment/prop-01-p02-c02-terrain-inscriptions` |
| Source Commit SHA | `41737d09c162de035c202983f5b37f551ee1ae1b` |
| Source Full Tree SHA | `b67813ee47442bb12df5e4bf1cf7142e38473c3a` |
| Runtime `src` Tree SHA | `23f3a098ce4afab754452be61c26df9e7d090cca` |
| Parent C01 Commit SHA | `1b647ba29bae12d11d274373c98ca78d3288352d` (`experiment/prop-01-p02-c01-atlas-refinement`) |
| P02 Ancestor Commit | `71ba289fa44cf386d5c264045620fc6dd44c1d89` |
| Destination Base Commit | `8925945657b25cea68ecfd46a680e502abafbe2c` |
| Compatibility Guard | `v4.49` / Protocol `438` / Wire `10` / Campaign Prog `4` / Route `1` |
| Clean-Worktree Reproducibility | Verified byte-for-byte identical (`cmp -s` PASS) |

### Packaged Playable Artifacts

| Artifact | Size (bytes) | SHA-256 |
| --- | ---: | --- |
| `Veilwards_PROP-01-P02-C02_Solo.html` | 2,639,949 | `5bde9603ea4a731c64aaa171facdfb54b504d4d9386bf3d19eb049b88276eb4e` |
| `Veilwards_PROP-01-P02-C02_Itch_Multiplayer.zip` | 659,117 | `90558935f92cdf0afe76b464c20559cd39f89b72145e7b4d06fc9c60f1b2757e` |

## 2. Before vs After Visual Approach & Blending Architecture

- **C01 Baseline (`1b647ba`):** Rendered flat rectangular text quads on a separate merged mesh (`1` extra draw call, `96–144` extra tris, `1` extra texture) with uniform RGBA ink and a camera-yaw `180°` flip.
- **C02 Correction (`41737d0`):**
  1. **True Terrain-Baked Photoshop Overlay Blending (`envBakeTerrainAtlasInscriptions`):** Instead of floating a decal plane above terrain, C02 rasterizes a `2×` supersampled glyph mask per inscription and blends it **pixel-by-pixel directly into the painted ENV ground `mapCanvas`** immediately after `envBakeRoads(...)` and before Three.js `mapTex` upload, using the exact Photoshop Overlay channel equation (`B < 0.5 ? 2*B*S : 1 - 2*(1-B)*(1-S)`) with restrained luminance-balanced strength.
     - Every pixel of every letter inherits the exact underlying sand, dirt, grass, pebble, or cobblestone/mortar pigment underneath it (e.g., `FORWARD CAMP` transitions seamlessly from deep moss-olive on Heath grass to warm burnt-sienna on the dirt trail).
     - Because the ink lives inside `groundMat`'s `mapTex`, it automatically receives real per-vertex slope directional lighting (`groundGeo` vertex colors) and real Three.js cast shadows (`receiver` `shadowInk` at `renderOrder: 6`), conforms continuously to every terrain triangle with zero z-fighting or hovering edges, and sits cleanly beneath all units, props, buildings, and capture rings.
     - **Zero extra draw calls (`-2` total calls vs C01), zero extra triangles (`-192` to `-288` tris vs C01), zero extra GPU geometries (`-1`), zero extra GPU textures (`-1`), and `0.00 ms` per-frame CPU overhead** (`28.7–49.1 ms` one-time map-load bake cost).
  2. **Authored Local Curved Baselines & Fixed World-Space Orientation:**
     - Every multi-character inscription (`BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`, `TREASURE`) is authored as a modest local quadratic Bézier path (`[[x0,z0],[cx,cz],[x1,z1]]`) flowing along its nearby road, camp perimeter, or open clearing, with each glyph positioned at its arc-length midpoint and rotated to the exact local curve tangent (never stretching letters or rotating a flat box).
     - Single capture letters (`A`, `B`) align to local road/terrain tangents with no artificial curvature.
     - Removed C01's `180°` camera-yaw flip/hysteresis: inscriptions are permanently fixed in world geography (naturally upside-down from reverse camera angles while contextual floating markers remain camera-readable).
  3. **Semantic Vocabulary + `TREASURE` Role:**
     - **Beachhead:** `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `A`, `TREASURE` (`bh-cache`).
     - **Wilderness A:** `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`, `A`, `TREASURE` (`wla-hollow-stash`). **Excluded:** `wla-raider-camp` (`kind: 'clearance'`, not a treasure site).
     - **Wilderness B:** `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`, `A`, `TREASURE` (`wlb-hollow-stash`). **Excluded:** `wlb-raider-camp` (`kind: 'clearance'`, not a treasure site).
     - **Eastern Front:** `BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`, `A`, `B`, `TREASURE` (`fo-armory`).
     - After treasure collection, active reward indicators clear normally while `TREASURE` remains only as a quiet muted geographical inscription on the terrain.
  4. **Preserved C01 Behaviors (100% Unchanged):**
     - All **90** prop placements (`21/21/24/24`), all **11/11** solid prop footprints, C01 camp palette softening, subdued capture rings, active progress arcs, compact vector-stroked `A ✓` confirmation pill & immediate reversal, contextual camp/extraction pills, input pass-through, and compatibility versions (`v4.49` / `438` / `10` / `4` / `1`) are byte-for-byte preserved.

## 3. Comparative Performance Benchmark (C01 `1b647ba` vs C02 `41737d0`)

Measured in headless Chromium SwiftShader (`960×540`, `DPR=1`, paired windows):

| Scenario | Draw Calls | Triangles | GPU Geos | GPU Textures | C02 Atlas Bake | Median Frame Time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `beachhead-low` | 139 → 137 (-2) | 66,045 → 65,853 (-192) | 126 → 125 (-1) | 5 → 4 (-1) | 39.3 ms | 266.6 → 266.7 ms (+0.1) |
| `beachhead-medium` | 140 → 138 (-2) | 115,713 → 115,521 (-192) | 90 → 89 (-1) | 5 → 4 (-1) | 36.5 ms | 300.1 → 299.9 ms (-0.2) |
| `beachhead-high` | 140 → 138 (-2) | 220,057 → 219,865 (-192) | 124 → 123 (-1) | 5 → 4 (-1) | 34.6 ms | 500 → 466.7 ms (-33.3) |
| `beachhead-shadows-off` | 94 → 92 (-2) | 63,346 → 63,154 (-192) | 90 → 89 (-1) | 5 → 4 (-1) | 49.1 ms | 233.3 → 233.3 ms (+0.0) |
| `wilderness-a` | 155 → 153 (-2) | 354,152 → 353,912 (-240) | 91 → 90 (-1) | 10 → 9 (-1) | 28.7 ms | 533.3 → 466.7 ms (-66.6) |
| `wilderness-b` | 159 → 157 (-2) | 252,967 → 252,727 (-240) | 125 → 124 (-1) | 11 → 10 (-1) | 48.7 ms | 450 → 439.6 ms (-10.4) |
| `eastern-front` | 157 → 155 (-2) | 171,940 → 171,652 (-288) | 120 → 119 (-1) | 9 → 8 (-1) | 34.9 ms | 383.3 → 349.9 ms (-33.4) |

*Note: SwiftShader software WebGL timings confirm structural render-cost reductions (`-2` draw calls, `-192` to `-288` triangles, `-1` geometry, `-1` texture) and do not represent hardware GPU FPS.*

## 4. Technical Verification Summary

- `python3 verify.py`: **1,147/1,147** gameplay regression PASS, **32/32** benchmark PASS, Batch 1 exact numerical parity PASS.
- All 18 specialized Node suites (including new `tests/prop-01-p02-c02.test.mjs`): **100/100 PASS**.
  - *Documented supersession:* `tests/prop-01-p02-c01.test.mjs`'s prior `180°` yaw-flip assertion was intentionally replaced with C02's fixed world-space no-flip stability + `TREASURE` check per Section 5.
- `node tools/validate-authored-battlefield.mjs`: **4/4 nodes PASS**, **0 blocking issues**.
- `tests/training-damage-containment.browser.mjs`: **7/7 PASS**.
- `tests/prop-01-p02-c02.browser.mjs`: **3/3 PASS** (Browser 1: matched C01 vs C02 across all 4 nodes, curved Overlay substrate proof, `TREASURE` pre/post-collection, static `180°` yaw, preserved `A ✓` & reversal, click-through move order, mobile `844×390`, Training Ground smoke, GPU leak check; Browser 2: Local 2P WebRTC Host High/Shadows ON vs Guest Low/Shadows OFF; Browser 3: Paired C01 vs C02 comparative benchmark).

### Unverified Environments & Carried-Forward Notes

- Physical desktop GPU, physical mobile hardware, real WAN 4P / reconnect / mixed-build sessions, and cold-cache CDN Three.js load remain open/unverified in this sandboxed headless VM.
- Pre-existing carried-forward legacy browser suite failures inherited from `89259456` (`tests/act1-c02-acceptance.browser.mjs`, `tests/silhouette-instancing.browser.mjs`, `tests/resource-lifecycle.browser.mjs`) remain unchanged and out of scope.

## 5. Evidence Index

Matched C01 (before) and C02 (after) screenshots plus JSON reports live under `evidence/`:
- `01_before_c01_beachhead_overview.png` / `02_after_c02_beachhead_overview.png`
- `03_before_c01_beachhead_camps_closeup.png` / `04_after_c02_beachhead_camps_closeup.png`
- `05_after_c02_beachhead_treasure_sloped.png`, `06_after_c02_beachhead_treasure_collected.png`, `07_after_c02_capture_a_check.png`, `08_after_c02_camera_rotated_180_static.png`
- `09_before_c01_wilderness_a_forward_camp.png` / `10_after_c02_wilderness_a_forward_camp.png`, `11_after_c02_wilderness_a_treasure.png`
- `12_before_c01_wilderness_b_slope.png` / `13_after_c02_wilderness_b_slope.png`
- `14_before_c01_eastern_front_ab.png` / `15_after_c02_eastern_front_ab.png`
- `16_after_c02_mobile_landscape.png`
- `17_after_c02_webrtc_host_high.png`, `18_after_c02_webrtc_guest_low.png`
- `browser_verification_report.json`, `validator_report.json`
