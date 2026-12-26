# VEILWARDS — PROP-01-P02-C05 Experimental Delivery Report

**Status**: Experimental A/B review candidate — **owner A/B selection and visual acceptance pending** (no production merge or release; C04, C03, and earlier candidates remain untouched).

---

## 1. Source, Baseline, and Build Identities

| Identity | Value |
| --- | --- |
| Candidate | `PROP-01-P02-C05` (Variants `A` default and `B` with terrain glyph shadow) |
| Source branch | `experiment/prop-01-p02-c05-cartographic-sky-ab` |
| Source commit | `87ce46719f2d164589ed2392316f6c7919a35d64` |
| Source parent (exact C04) | `9ec00129f060d15c7e992232c9e2fc0b7f18e430` (`experiment/prop-01-p02-c04-sky-writing`) |
| Grandparent (exact C03) | `8246ba4baef66e9c5ad43fbc669533b09cd63669` |
| Full source tree | `79205c7270556d697f0d46245d26f34cee1d4a1b` |
| Runtime `src` tree | `d9590196a81e6225ca933e69ca36e43ce23aa3d4` |
| Delivery branch (orphan, artifacts only) | `delivery/prop-01-p02-c05-experimental` |
| Clean build verification | Double-build from clean `HEAD` (`dirty: false`), byte-identical SHA-256 across both runs |
| Preserved compatibility | `v4.49`, protocol `438`, wire `10`, Campaign progression `4`, route `1`, `90` prop placements, `11` solid footprints |

### Clean Deterministic A/B Artifacts

All four playables are built from the same shared implementation at commit `87ce46719f2d164589ed2392316f6c7919a35d64` (`dirty: false`, `runtimeTree: d9590196a81e6225ca933e69ca36e43ce23aa3d4`). Variant `A` is the default build variant; Variant `B` enables only the shared terrain-projected glyph shadow pass from the same atlas.

| Artifact | Variant | Embedded `BENCHMARK_BUILD` | Size (bytes) | SHA-256 |
| --- | --- | --- | ---: | --- |
| `Veilwards_PROP-01-P02-C05-A_Solo.html` | **A** (default, no shadow) | `PROP-01-P02-C05-A`, `campLetterVariant: "A"`, `dirty: false` | `2,656,456` | `651731f11923f6dd754ea4cd79fb820ecd90ff91bef9608a2ba4d7510dc71c1f` |
| `Veilwards_PROP-01-P02-C05-B_Solo.html` | **B** (+ terrain shadow) | `PROP-01-P02-C05-B`, `campLetterVariant: "B"`, `dirty: false` | `2,656,456` | `944a21d5dddd9b21b41867f01d6bf9284c74b80eecc8d695c499ed6e10ed81e7` |
| `Veilwards_PROP-01-P02-C05-A_Itch_Multiplayer.zip` | **A** (default, no shadow) | `PROP-01-P02-C05-A`, `campLetterVariant: "A"`, `dirty: false` | `664,128` | `645fa164122c935b62ba332ac1844b21cc335cddf18120c24135566a41391212` |
| `Veilwards_PROP-01-P02-C05-B_Itch_Multiplayer.zip` | **B** (+ terrain shadow) | `PROP-01-P02-C05-B`, `campLetterVariant: "B"`, `dirty: false` | `664,129` | `a8be41f14f1d31765908d2fce0d374d6cff6448174f251912af8d1d30732314f` |

---

## 2. How to Review Variants A and B Side by Side

1. **Direct file comparison (recommended)**:
   - Open `Veilwards_PROP-01-P02-C05-A_Solo.html` and `Veilwards_PROP-01-P02-C05-B_Solo.html` in two browser tabs (or upload `Veilwards_PROP-01-P02-C05-A_Itch_Multiplayer.zip` vs `Veilwards_PROP-01-P02-C05-B_Itch_Multiplayer.zip` for Itch multiplayer).
   - Both run identical simulation, maps, camera, and sky lettering; Variant **B** adds only the faint `10%` terrain-projected glyph shadow.
2. **Instant viewer-local query override (same scene, no persistent UI or network state)**:
   - Append `?campVariant=A` or `?campVariant=B` to either Solo HTML URL (or call `window.__VEILWARDS_DEV__.setCampLetterVariant('A' | 'B')` in DevTools) to flip immediately on the exact same camera frame and game state.

---

## 3. Summary of C05 Changes (`src/engine/04d_prop_landmarks.part`)

Scope is strictly limited to the four Act I camp names (`BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`). Ground objective ink, treasure `!`, capture `A ✓` / progress rings, camp/extraction/defense rings, C03 travel panel dismissal, camera architecture, gameplay rules, all 90 props, and all 11 solid footprints remain unchanged.

### Cartographic Sky Lettering (Shared by Variants A & B)
- **Geometry & orientation**: Preserved horizontal `+Y`-facing (`normal = [0, 1, 0]`, `maxYSpread = 0`), curved world-space baseline, fixed authored yaw, no billboard, one shared sky mesh (`2` triangles/glyph, `58` tris on Beachhead, `80` tris on 4-camp maps), one `640×512` canvas atlas (`0` extra textures, `0` per-frame atlas rebuilds).
- **150% world scale & classical serif ink**: Increased actual world glyph dimensions and spacing (`CAMP_LETTER_WORLD_SCALE = 1.54`, `CAMP_LETTER_TRACKING_PX = 5.5`). Rendered in solid bold classical serif muted walnut brown (`#62452e`) with **all outlines, `strokeText`, bevels, glows, and backings completely removed** (`0` `strokeText` calls for camp letters; ground objective atlas untouched).
- **~50% higher elevation & authored sky offsets**: Raised per-site elevation from C04's `2.50–2.95` cells to `3.75–4.40` cells above local terrain max (`bh-west-extract: 4.10`, `bh-med: 3.85`, `bh-east-extract: 4.00`, `wla-west-extract: 4.35`, `wla-med: 3.85`, `wla-mil: 3.90`, `wla-east-extract: 4.10`, `wlb-west-extract: 4.25`, `wlb-med: 3.95`, `wlb-mil: 3.90`, `wlb-east-extract: 4.10`, `fo-west-extract: 4.25`, `fo-med: 3.75`, `fo-mil: 4.05`, `fo-departure: 4.40`). Adjusted per-site sky-layer XZ offsets (without moving any functional camp or ring) to retain unambiguous camp association and clear nearby cliffs/foliage/neighboring labels.
- **Alpha & reconciled occupancy**: Idle alpha `0.62` (within `0.55–0.65`), occupied alpha `0.10` (within `0.08–0.12`), smooth transition & hysteresis (`0.28`) preserved. Scaled occupancy half-height/radius for 150% glyphs and reconciled `campLetterOccupied` against both the ground-projected visual footprint `(visX, visZ)` (accounting for orthographic elevation projection + shader parallax) and the camp center `(campX, campZ)` so armies/enemies visibly beneath the text trigger clean fade while non-overlapping idle camps remain crisp.
- **Restrained ~2× pan parallax**: Increased radial `tanh` per-anchor shader offset from C04's `gain = 0.032, cap = 0.32` to `gain = 0.066, cap = 0.68` cells, keeping CPU occupancy and GPU vertex shader offset synchronized.

### Variant B Projected Terrain Shadow (`shadowMesh`)
- **Single shared draw, zero extra textures**: Reuses the exact same `640×512` `CanvasTexture` (`sharedAtlasTexture: true`, `0` extra textures, `0` shadow maps, `0` dynamic shadow casters, `0` postprocessing).
- **Sun-aligned terrain projection**: Offsets glyph quads along the scene sun direction `(-0.60, -1, +0.667)` scaled by `0.28 × elevation` (`penumbraScale = 1.05`), conforming each quad vertex to local terrain elevation (`envTerrainY + 0.045`) with `polygonOffset: true` (`factor: -1, units: -2`), `depthTest: true`, `depthWrite: false`, and `renderOrder: 2`.
- **Subtlety & unit safety**: Tinted `#222c2e` at `10%` opacity (`opacity: 0.10`), fading in lockstep with the sky lettering occupancy alpha. Because it lies on terrain with `depthTest: true`, zero shadows project onto units or tents.
- **Variant isolation**: In Variant **A**, `shadowMesh.visible = false` (`0` extra draw calls vs C04). In Variant **B**, `shadowMesh.visible = true` (`+1` shared draw call, `+58` tris on Beachhead / `+80` tris on 4-camp maps).

---

## 4. Verification Summary

### Environment
- Linux VM (`x86_64`), Node `v22.23.5`, Python `3.12.16`
- Headless Chromium: Google Chrome for Testing `159.0.8154.6` (`/opt/ms-playwright/chromium-1255/chrome-linux64/chrome`), **SwiftShader software WebGL** (not physical desktop/mobile GPU)
- Local Three.js `0.180.0` served offline (zero unexpected external network requests)

### Independently Reproduced C05 Automated Checks

| Suite | Result | Evidence File |
| --- | --- | --- |
| `python3 verify.py` (all gameplay + benchmark + exact Batch 1 numerical comparison) | **PASS** — `1,147/1,147` gameplay, `32/32` benchmark, exact Batch 1 match | `evidence/verify.tap` |
| Specialized Node suites (including C05 typography/parallax/A-B/occupancy unit tests) | **PASS** — `105/105` | `evidence/specialized.txt` |
| Authored battlefield map validator | **PASS** — `4/4` maps, `0` blockers | `evidence/map-validation.json` |
| Training damage containment suite | **PASS** — `7/7` | `evidence/training.txt` |
| `tests/prop-01-p02-c05.browser.mjs` **Browser 1** (matched C04/A/B desktop+mobile captures across all 4 nodes, mesh/normal/UV/shadow proof, standalone B boot, bidirectional pan, zoom/yaw/reset invariance, occupied/combat fades, click-through, travel panel, GPU lifecycle) | **PASS** — `0` page errors, `0` unexpected requests, `34` matched PNGs | `evidence/c05_browser1.txt`, `evidence/browser_verification_report.json` |
| `tests/prop-01-p02-c05.browser.mjs` **Browser 2** (3-way 9-scenario comparative benchmark: C04 `9ec0012` vs C05-A vs C05-B) | **PASS** — `9/9` scenarios recorded | `evidence/c05_browser.txt`, `evidence/browser_verification_report.json` |

> **Log provenance note**: `evidence/c05_browser.txt` captures the combined run where Browser 2 passed `100%` against the exact final `87ce467` C05-A/C05-B builds while Browser 1 initially tripped on the Beachhead empty-closeup hero stand-off coordinate `(11.5, 10.0)` overlapping the 150% `BASE CAMP` bounds. Updating that test-only closeup stand-off coordinate in `tests/prop-01-p02-c05.browser.mjs` to `(13.0, 10.2)` (leaving `src/` and all built playables byte-identical) produced the clean passing Browser 1 run in `evidence/c05_browser1.txt`, with both Browser 1 `checks` and Browser 2 `benchmarks` consolidated in `evidence/browser_verification_report.json`.

### Measured Pan Parallax, Invariance, Mesh & Lifecycle Proof

- **Bidirectional identical 6-frame pan (Beachhead `BASE CAMP`)**:
  - **C04** (`gain = 0.032, cap = 0.32`): East `249.83 px` terrain vs `254.94 px` label (**`1.0205×`**, `+5.11 px`); West `249.83 px` terrain vs `254.94 px` label (**`1.0205×`**).
  - **C05** (`gain = 0.066, cap = 0.68`): East `249.84 px` terrain vs `261.14 px` label (**`1.0452×`**, `+11.30 px`, **`2.21×`** stronger measured differential); West `249.84 px` terrain vs `261.14 px` label (**`1.0452×`**).
- **Camera invariance & reset**:
  - `#cameraHome` reset: parallax `(-0.39602, 0.29024)` before and after (`0.00000` drift).
  - `#cameraIn` zoom: parallax unchanged at `(-0.39602, 0.29024)` (`0.00000` synthetic shift).
  - `180°` yaw rotation: parallax unchanged at `(-0.39602, 0.29024)`, `atlasFlipped: false`.
- **Live scene mesh & Variant B proof**:
  - `skyTriangles: 58`, `shadowTriangles: 58`, `sharedAtlasTexture: true`, `maxYSpread: 0`, `minNormalY: 1`, `maxNormalXZ: 0`, `skyDepthTest: true`, `skyDepthWrite: false`, `skyForceSinglePass: true`, `shadowDepthTest: true`, `shadowDepthWrite: false`, `shadowPolygonOffset: true`, `shadowVisibleInA: false`.
  - Standalone `Veilwards_PROP-01-P02-C05-B_Solo.html` boots with badge `PROP-01-P02-C05-B`, `variant: "B"`, `shadow.visible: true`, `shadow.draws: 1`, `shadow.triangles: 58`.
- **GPU lifecycle across travel & reset (Wilderness B → reset → Beachhead)**:
  - `geometries: 204 → 205`, `textures: 10 → 10` (no texture leak).

### Matched 3-Way Benchmark (`C04` vs `C05-A` vs `C05-B`, `960×540`, 16 frames, SwiftShader)

| Scenario | Calls (`C04 / A / B`) | Triangles (`C04 / A / B`) | Textures (`C04 / A / B`) | Median ms (`C04 / A / B`) | p95 ms (`C04 / A / B`) |
| --- | :---: | :---: | :---: | :---: | :---: |
| `beachhead-low` | `138 / 138 / 139` | `66039 / 66039 / 66097` | `5 / 5 / 5` | `266.7 / 266.7 / 283.3` | `300.1 / 316.6 / 300.0` |
| `beachhead-medium` | `139 / 139 / 140` | `115707 / 115707 / 115765` | `5 / 5 / 5` | `300.0 / 300.0 / 300.0` | `349.9 / 316.7 / 333.3` |
| `beachhead-high` | `139 / 139 / 140` | `220051 / 220051 / 220109` | `5 / 5 / 5` | `483.3 / 500.0 / 499.9` | `549.9 / 533.4 / 533.3` |
| `beachhead-shadows-off` | `93 / 93 / 94` | `63340 / 63340 / 63398` | `5 / 5 / 5` | `249.9 / 249.9 / 250.0` | `266.7 / 250.0 / 316.7` |
| `beachhead-movement` | `139 / 139 / 140` | `116051 / 116051 / 116109` | `5 / 5 / 5` | `299.9 / 300.0 / 283.5` | `333.3 / 333.3 / 316.7` |
| `beachhead-combat` | `142 / 142 / 143` | `113481 / 113481 / 113539` | `6 / 6 / 6` | `283.4 / 300.0 / 299.9` | `399.9 / 400.1 / 366.7` |
| `wilderness-a` | `154 / 154 / 155` | `354352 / 354352 / 354432` | `8 / 8 / 8` | `499.9 / 483.3 / 500.0` | `550.0 / 516.6 / 566.6` |
| `eastern-front` | `160 / 160 / 161` | `173634 / 173634 / 173714` | `8 / 8 / 8` | `350.0 / 366.6 / 383.4` | `400.0 / 400.1 / 466.7` |
| `wilderness-b` | `150 / 150 / 151` | `253375 / 253375 / 253455` | `10 / 10 / 10` | `450.0 / 416.6 / 450.0` | `499.9 / 466.6 / 549.9` |

- **C05-A vs C04**: `0` added draw calls, `0` added triangles, `0` added geometries, `0` added textures across all 9 scenarios.
- **C05-B vs C05-A**: exactly `+1` shared draw call, `+58` triangles on 3-camp Beachhead / `+80` triangles on 4-camp maps, `+1` geometry, and `0` added textures across all 9 scenarios.

---

## 5. Matched Visual Evidence (`screenshots/`)

34 matched PNGs are included under `screenshots/`:
- **Beachhead overview & close neighboring camps**: `01_c04_beachhead_overview.png`, `02_c05a_beachhead_overview.png`, `03_c05b_beachhead_overview.png`, `04_c04_beachhead_closeup.png`, `05_c05a_beachhead_closeup.png`, `06_c05b_beachhead_closeup.png`
- **Sequential pan & 180° yaw rotation**: `07_c05b_pan_0_west.png`, `07_c05b_pan_1_east.png`, `07_c05b_pan_2_west_return.png`, `08_c05b_camera_rotated_180.png`
- **Occupied camp fade & live combat**: `09a_c05a_base_occupied.png`, `09b_c05b_base_occupied.png`, `09c_c05a_beachhead_combat.png`, `09d_c05b_beachhead_combat.png`
- **Wilderness A, Wilderness B, Eastern Front (desktop)**: `10_c04_wilderness_a_forward.png` through `20_c05b_eastern_front_staging.png`
- **Mobile landscape across all 4 Act I nodes**: `22_c04_mobile_beachhead.png`, `23_c05a_mobile_beachhead.png`, `24_c05b_mobile_beachhead.png`, `mobile_wilderness_a_A.png`, `mobile_wilderness_a_B.png`, `mobile_wilderness_b_A.png`, `mobile_wilderness_b_B.png`, `mobile_eastern_front_A.png`, `mobile_eastern_front_B.png`

---

## 6. Inherited Dispositions, Verification Boundaries & Limitations

- **Independently reproduced on C05**: All gameplay (`1,147`), benchmark (`32`), Batch 1 numerical parity, specialized (`105`), authored map validation (`4`), training (`7`), clean deterministic double-build, and C05 browser verification (Browser 1 functional/visual/parallax/lifecycle + Browser 2 3-way 9-scenario comparative benchmark).
- **Inherited from C02/C03 (not re-run on C05)**:
  - The 8 pre-existing legacy browser test failures originally reproduced on C02 remain untouched and out of scope.
  - Local TURN relay multiplayer pairing passed on C02/C03; direct ICE pairing timeout behavior and public WAN multiplayer were not re-run on C05 (networking, protocol `438`, and wire `10` are untouched).
- **Unverified hardware/runtime domains**:
  - All headless Chromium benchmarks and screenshots ran under **SwiftShader software WebGL**; real frame pacing, anisotropic filtering, and touch ergonomics on physical desktop GPUs and physical mobile devices remain unverified.
  - Long-run multi-hour endurance / memory soak testing was not run.
- **Owner decision required**: Neither Variant **A** nor Variant **B** is accepted or frozen yet; awaiting owner A/B review and visual acceptance.
