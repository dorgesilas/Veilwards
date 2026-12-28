# VEILWARDS — PROP-01-P02-C06 Landmark Label Studio Delivery Report

**Status**: Experimental development-only Studio playable — **awaiting owner live tuning, JSON export, and visual acceptance**. No multiplayer qualification, integration, or production release was performed; C05, C04, and C03 candidates remain untouched.

---

## 1. Source, Baseline, and Clean Build Identities

| Identity | Value |
| --- | --- |
| Candidate | `PROP-01-P02-C06` (Landmark Label Studio) |
| Source branch | `experiment/prop-01-p02-c06-landmark-label-studio` |
| Source commit | `560129efe8448999a20c56668829879a53f7d3cb` |
| Parent commit (exact C05) | `87ce46719f2d164589ed2392316f6c7919a35d64` (`experiment/prop-01-p02-c05-cartographic-sky-ab`) |
| Full source tree | `9a94e30f789687776747352fac1c072e289d64f4` |
| Runtime `src` tree | `a2e58f29717ffafd50855f2d4094f2e1a46a36ab` |
| Delivery branch (orphan, artifacts only) | `delivery/prop-01-p02-c06-experimental` |
| Clean build verification | Repeated clean build from `560129efe8448999a20c56668829879a53f7d3cb` (`dirty: false`), byte-identical SHA-256 across both runs |
| Preserved compatibility | `v4.49`, protocol `438`, wire `10`, Campaign progression `4`, route `1`, `90` props, `11` solid footprints |

### Published Studio Solo Playable

| Artifact | Embedded `BENCHMARK_BUILD` | Size (bytes) | SHA-256 |
| --- | --- | ---: | --- |
| `Veilwards_PROP-01-P02-C06_Landmark_Label_Studio_Solo.html` | `PROP-01-P02-C06-STUDIO`, `campLetterVariant: "B"`, `landmarkLabelStudio: true`, `dirty: false` | `2,703,485` | `c3b0945ac0215b87164dd7830c35d2be4a85a5ed7b5f8eba65d3d32605315735` |

- Ordinary non-studio builds (`landmarkLabelStudio: false`, `campLetterVariant: "A"`) keep `#landmarkStudioToggle` and `#landmarkStudioPanel` completely hidden and uninitialized.

---

## 2. How to Open and Use Landmark Label Studio

1. Open `Veilwards_PROP-01-P02-C06_Landmark_Label_Studio_Solo.html` in a browser (works offline; no console or command line needed) and start **Single Player** (Act I Campaign).
2. Click **`✎ Label Studio`** in the top-right controls bar (next to `Settings`).
   - The Studio opens as a compact scrollable panel to the left of the tactical buttons so you can tune while panning, zooming, moving troops, fighting, and traveling across all four Act I maps.
   - Click **`×`** (or `✎ Label Studio` again, or press `Escape` while focused inside the panel) to collapse it and leave a clean playable viewport.
3. **Presets & Shadow Toggle**:
   - The Studio starts in **C05-B** appearance (`Shadow: ON`) for convenient shadow tuning (this is a department convenience default, not a formal A/B acceptance decision).
   - Use **`Shadow: ON / OFF`** to compare terrain shadow immediately, or **`Reset C05-A`** / **`Reset C05-B`** to restore exact C05 baselines.
4. **Saving & Exporting**:
   - Changes auto-save locally under versioned key `veilwards.landmarkLabelStudio.v1` and persist across map travel, battlefield reset, and page reload (gracefully falling back to session-only mode if browser storage is restricted).
   - Click **`Copy JSON`** or **`Download JSON`** (`veilwards-landmark-label-studio.json`) to send your exact tuned values back for a later final preset. Click **`Clear`** to clear persisted local settings and restore the build default.

---

## 3. Control Ranges, Defaults, and Behavior

Applies globally across the four sky camp categories (`BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`) on all four Act I maps (Beachhead, Wilderness A, Wilderness B, Eastern Front). Ground objective ink, rings, props, camera architecture, gameplay, and C03 travel panel behavior are untouched.

| Group | Control | Range / Options | Step / Units | C05-A Reset | C05-B Reset (Studio start) | Notes |
| --- | --- | --- | --- | ---: | ---: | --- |
| Quick Bar | Shadow toggle (`shadowEnabled`) | ON / OFF | boolean | `false` | `true` | Hides shadow batch in A (`0` extra draws), enables in B (`+1` shared draw) |
| Visibility | Writing opacity (`writingOpacity`) | `0` – `100` | `1%` | `62%` | `62%` | `0%` enables shadow-only testing without zeroing shadow |
| Visibility | Occupied writing opacity (`occupiedOpacity`) | `0` – `100` | `1%` | `10%` | `10%` | Effective absolute text alpha when units overlap label/camp |
| Visibility | Shade / shadow opacity (`shadowOpacity`) | `0` – `100` | `1%` | `10%` | `10%` | Independent nominal shadow alpha; fades smoothly via `occFactor` (exact C05 ratio at reset, safe `0.10/0.62` fallback when writing is `0%`) |
| Appearance | Text color (`textColor`) | Color picker + hex | `#rrggbb` | `#62452e` | `#62452e` | Validated inline; solid serif fill (no outline) |
| Appearance | Shadow color (`shadowColor`) | Color picker + hex | `#rrggbb` | `#222c2e` | `#222c2e` | Validated inline |
| Appearance | Font / world size (`fontSizePct`) | `50` – `200` | `1%` of C05 (`1.54×`) | `100%` | `100%` | Scales world glyph size & curve span around center |
| Position | Floating height (`floatingHeightPct`) | `0` – `200` | `1%` of authored C05 height | `100%` | `100%` | `0%` grounds cleanly (`+0.06` clearance) at camp; `200%` doubles height & sun throw |
| Position | Label horizontal offset (`offsetHorizontal`) | `-3.00` – `+3.00` | `0.05` world tiles | `0.00` | `0.00` | World-space shift along each label's local baseline axis in XZ (not screen pixels) |
| Position | Label vertical offset (`offsetVertical`) | `-3.00` – `+3.00` | `0.05` world tiles | `0.00` | `0.00` | World-space shift perpendicular to local baseline in XZ (`+` = north/up-baseline), distinct from Floating height |
| Position | Text rotation (`textRotationDeg`) | `-45` – `+45` | `1°` | `0°` | `0°` | Additional fixed world yaw around label center (no billboard) |
| Depth | Parallax strength (`parallaxPct`) | `0` – `200` | `1%` of C05 (`gain 0.066, cap 0.68`) | `100%` | `100%` | `0%` truly disables pan offset (`1.0000×` ground speed) |
| Shadow | Shadow offset X (`shadowOffsetX`) | `-3.00` – `+3.00` | `0.05` world tiles | `0.00` | `0.00` | Additive world +X shift from sun-projected shadow |
| Shadow | Shadow offset Z (`shadowOffsetZ`) | `-3.00` – `+3.00` | `0.05` world tiles | `0.00` | `0.00` | Additive world +Z shift from sun-projected shadow |
| Shadow | Shadow softness (`shadowSoftnessPct`) | `0` – `200` | `1%` (`0.0` – `6.5` texels) | `100%` | `100%` | **Real bounded 13-tap 2-ring Gaussian alpha blur** in fragment shader clamped per glyph's `128×128` atlas cell (`0` extra textures, `0` neighbor bleed; `0%` = 1-tap razor sharp, `100%` = `1.6px` penumbra, `200%` = `6.5px` soft blur) |
| Curvature | Curve pattern (`curvePattern`) | `arc` / `s-curve` / `wave` | dropdown | `arc` | `arc` | 1 bend (Arc), 2 alternating bends (S-curve), 3 alternating bends (Wave) |
| Curvature | Curve strength (`curveStrengthPct`) | `-100` – `+100` | `1%` (signed) | `+100%` | `+100%` | Scales perpendicular bend from straight chord only (`0%` flat, negative mirrors, `+100%` Arc = exact C05); does not distort glyph scale |

- **Near-straight curve normalization**: Near-straight authored paths (e.g. `fo-west-extract` with `sag/L = -0.012`) use bounded normalized lobe amplitudes (`S-curve`: `clamp(max(|sag| * 1.15, 0.085 * L), 0.080 * L, 0.125 * L)`; `Wave`: `clamp(max(|sag| * 0.95, 0.068 * L), 0.065 * L, 0.090 * L)`) with 72-step cumulative arc-length sampling and analytic tangents, ensuring smooth alternating bends, zero cusps/self-crossings, and zero inverted text. Shadow glyphs share the exact same curve, scale, and yaw.

---

## 4. Sample Exported JSON

```json
{
  "schema": "veilwards-landmark-label-studio/v1",
  "version": 1,
  "candidate": "PROP-01-P02-C06",
  "buildId": "PROP-01-P02-C06-STUDIO",
  "sourceCommit": "560129efe8448999a20c56668829879a53f7d3cb",
  "scope": "global-camp-sky-lettering",
  "categories": ["BASE CAMP", "STAGING CAMP", "SUPPLY CAMP", "FORWARD CAMP"],
  "settings": {
    "shadowEnabled": true,
    "writingOpacity": 44,
    "occupiedOpacity": 14,
    "shadowOpacity": 24,
    "textColor": "#543822",
    "shadowColor": "#1f2a2d",
    "fontSizePct": 115,
    "floatingHeightPct": 125,
    "offsetHorizontal": 0.45,
    "offsetVertical": -0.35,
    "textRotationDeg": -12,
    "parallaxPct": 130,
    "shadowOffsetX": 0.3,
    "shadowOffsetZ": -0.25,
    "shadowSoftnessPct": 140,
    "curveStrengthPct": -80,
    "curvePattern": "s-curve"
  }
}
```
*(Full exported object in `evidence/c06_browser_report.json` also includes `exportedAt`, full per-field `units`, and immutable `presets['C05-A']` / `presets['C05-B']`.)*

---

## 5. Verification Results (Clean Commit `560129efe8448999a20c56668829879a53f7d3cb`)

### Environment
- Linux VM (`x86_64`), Node `v22.23.5`, Python `3.12.16`
- Headless Chromium: Google Chrome for Testing `159.0.8154.6` (**SwiftShader software WebGL**), offline local Three.js `0.180.0` (`0` external network requests)

### Independently Reproduced C06 Suites

| Suite | Result | Evidence |
| --- | --- | --- |
| `python3 verify.py` (gameplay + benchmark + Batch 1 exact numerical parity) | **PASS** — `1,147/1,147` gameplay, `32/32` benchmark, Batch 1 exact match | `evidence/verify.tap` |
| All 18 specialized Node suites (including new C06 unit tests) | **PASS** — `106/106` | `evidence/specialized.txt` |
| Authored battlefield map validator | **PASS** — `4/4` maps, `0` blockers | `evidence/map-validation.json` |
| `tests/prop-01-p02-c06.browser.mjs` (full Studio browser suite) | **PASS** — `1/1`, `0` page errors, `0` unexpected requests, `20` screenshots | `evidence/c06_browser.txt`, `evidence/c06_browser_report.json` |

### Key Measured Browser Proofs
- **Non-studio build exclusion**: `Veilwards_v4.49_Solo.html` boots with `landmarkStudioEnabled: false`, `variant: "A"`, `#landmarkStudioToggle.hidden === true`, `#landmarkStudioPanel.hidden === true`.
- **Exact C05-A / C05-B reset render-count parity (Beachhead at rest)**:
  - Clean `refC05A`: `140` calls, `113,612` tris, `5` textures — C06 Reset C05-A: **`140` calls, `113,612` tris, `5` textures**.
  - Clean `refC05B`: `141` calls, `113,670` tris, `5` textures — C06 Reset C05-B: **`141` calls, `113,670` tris, `5` textures** (`+1` shared shadow draw, `+58` tris, `0` extra textures).
- **Every control verified against actual WebGL canvas pixel diffs** (tightly clipped `420×260` region over `BASE CAMP` / `SUPPLY CAMP`, `92,134 – 98,608` changed bytes per control across shadow toggle, shadow opacity, writing=0% shadow-only, shadow softness 0% vs 200%, text/shadow colors, font size, floating height, horizontal/vertical XZ offsets, text rotation, shadow X/Z offsets, Arc inverted, 2-bend S-curve, 3-bend Wave, and occupied writing opacity).
- **Bidirectional 6-frame pan parallax (Beachhead `BASE CAMP`)**:
  - `0%`: East & West `249.84 px` terrain vs `249.84 px` label (**`1.0000×`**, `0.00 px` shift)
  - `100%`: East & West `249.84 px` terrain vs `261.14 px` label (**`1.0452×`**, `+11.30 px`, exact C05 parity)
  - `200%`: East & West `249.84 px` terrain vs `272.45 px` label (**`1.0905×`**, `+22.61 px`, `2.00×` differential), exact `0.00000` drift on `#cameraHome` reset.
- **Live combat/marching isolation & 4-node persistence**: Panel drags, clicks, and wheel events produced `0` move orders, `0` camera drift, and `0` pause/map resets while simulation advanced. Custom settings persisted cleanly across `beachhead → wilderness_a → eastern_front`, menu reset → `beachhead → wilderness_b`, and full page reload; corrupt `localStorage` recovered cleanly to `C05-B` default.
- **GPU resource stability**: `atlasBuilds: 1`, `0` geometry rebuilds across 12 idle frames at rest, and `geometries: 127 → 127`, `textures: 7 → 7` across 12 rapid geometry/curve/softness edits (in-place `Float32BufferAttribute` updates).
- **Mobile landscape (`844×390`, touch)**: Opened via tap, edited live (3-bend wave + shadow opacity), and collapsed cleanly via tap (`18_c06_mobile_studio_open.png`, `19_c06_mobile_studio_collapsed.png`).

---

## 6. Matched Screenshots (`screenshots/`, 20 PNGs)

- Reference & Reset parity: `01_ref_c05a_beachhead.png`, `02_ref_c05b_beachhead.png`, `03_c06_studio_b_reset_collapsed.png`, `04_c06_studio_open_desktop.png`, `05_c06_reset_c05a_matched.png`
- Opacity & real shadow softness: `06_c06_shadow_only_writing_zero.png`, `07_c06_shadow_softness_0pct.png`, `08_c06_shadow_softness_200pct.png`, `15_c06_occupied_fade_10pct.png`
- Position, height & rotation: `09_c06_height_0pct_grounded.png`, `10_c06_offset_and_rotation.png`
- Curvature patterns (sky + synchronized shadow): `11_c06_curve_arc_0pct_flat.png`, `12_c06_curve_arc_neg100_inverted.png`, `13_c06_curve_s_2bends.png`, `14_c06_curve_wave_3bends.png`
- Cross-node retention & mobile touch: `16_c06_wilderness_a_custom_retained.png`, `17_c06_eastern_front_custom_retained.png`, `17b_c06_wilderness_b_custom_retained.png`, `18_c06_mobile_studio_open.png`, `19_c06_mobile_studio_collapsed.png`

---

## 7. Limitations & Deferred Scope

- **Software WebGL**: All headless browser verification ran under **SwiftShader software WebGL**; real hardware GPU shader performance, native mobile touch scrolling/slider ergonomics on physical phones/tablets, and browser clipboard permissions on `file://` origins (mitigated by `Download JSON` and fallback copy) remain unverified on physical hardware.
- **Deferred**: Multiplayer packaging/qualification, the 8 pre-existing legacy browser failures from C02, public WAN/TURN networking, and final preset integration remain deferred until the owner finishes tuning and exports desired settings.
