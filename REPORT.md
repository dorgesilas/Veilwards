# Veilwards — PROP-01-P02-C04 Review Candidate Report

Isolated visual correction implementing upward-facing horizontal sky lettering for Act I camp names (`BASE CAMP`, `STAGING CAMP`, `SUPPLY CAMP`, `FORWARD CAMP`) directly on top of exact C03 (`8246ba4`). Owner visual acceptance is pending; this is not a production release or merge.

## Source & Delivery Identities

| Identity | Value |
| --- | --- |
| Candidate | `PROP-01-P02-C04` (experimental, owner review pending) |
| Source branch | `experiment/prop-01-p02-c04-sky-writing` |
| Exact C04 source commit | `9ec00129f060d15c7e992232c9e2fc0b7f18e430` |
| Exact C03 parent commit | `8246ba4baef66e9c5ad43fbc669533b09cd63669` |
| Full source tree | `50099db3baecf0de20249f835dbc42602dfa179a` |
| Runtime `src` tree | `d88d7c2288dbcd90dcf12af3100e9c69f1653a14` |
| C03 baseline full/src trees (verified) | `471644e68ae2a9978e1576726660659b05551915` / `8f4e629bf212a1e1fc7e82e989b4e9da0e70c832` |
| C03 delivery reference commit | `57e5da9385a6a0e13ba5977f2ad859a45499562f` |
| Artifact-only delivery branch | `delivery/prop-01-p02-c04-experimental` |
| Compatibility preserved | `v4.49` · protocol `438` · wire `10` · Campaign prog `4` · route `1` · 90 props · 11 solid footprints |

### Playable Artifacts (clean deterministic build from `9ec0012`, `dirty: false`)

| Artifact | Size | SHA-256 |
| --- | ---: | --- |
| `Veilwards_PROP-01-P02-C04_Solo.html` | 2,650,536 bytes | `00abdfe56e025a0a57b1ddda4b39d43ec2b48ee5f810f73431522c5be374db36` |
| `Veilwards_PROP-01-P02-C04_Itch_Multiplayer.zip` | 662,599 bytes | `989e60e40ab27e38aed58c31c96329c5812f75287c142ccff313688a24b8a425` |

## What Changed in C04

Only the elevated camp lettering renderer in `src/engine/04d_prop_landmarks.part` (`envBuildCampLetters`, `campLetterOccupied`, and `campLetterParallaxOffset`) and the experimental build ID (`PROP-01-P02-C04`) changed:

1. **Upward-facing horizontal XZ glyph surface (`+Y` normal)**: Removed C03's ~37° rising tilt (`down * 0.8` horizontal / `down * 0.6` vertical). Every glyph quad lies strictly in a horizontal XZ plane at constant elevation `y` with baseline tangent `(tx, 0, tz)`, perpendicular glyph axis `(-tz, 0, tx)`, and geometric triangle cross-product normal strictly `(0, +1, 0)`. Live WebGL scene mesh inspection confirms `maxYSpread = 0`, `minNormalY = 1`, `maxNormalXZ = 0`.
2. **Per-location authored sky elevations & association**: Raised each camp label from C03's `1.18 / 1.48` cells to `2.50–2.95` cells above the local terrain high point (`max(h_start, h_mid, h_end)`) along each curve, with per-camp sky-layer projection offsets keeping elevated labels clearly associated with their own camps without overlapping neighboring camps or relocating any functional camp, model, prop, or ring:
   - Beachhead: `bh-west-extract` (`2.75`), `bh-med` (`2.55`), `bh-east-extract` (`2.65`)
   - Wilderness A: `wla-west-extract` (`2.95`), `wla-med` (`2.55`), `wla-mil` (`2.60`), `wla-east-extract` (`2.75`)
   - Wilderness B: `wlb-west-extract` (`2.85`), `wlb-med` (`2.65`), `wlb-mil` (`2.60`), `wlb-east-extract` (`2.75`)
   - Eastern Front: `fo-west-extract` (`2.85`), `fo-med` (`2.50`), `fo-mil` (`2.70`), `fo-departure` (`2.95`)
3. **Muted warm pale ink & translucency**: Lightened C03's heavy dark `0x291c13` to warm pale ivory `#f8f2e4` at `0.70` idle alpha (`0.12` occupied alpha) with a crisp 3.6px atlas hairline stroke (`rgba(50, 39, 29, 0.56)` on 88px serif glyphs; `<1px` on screen — no backing rectangle, no glow, no drop shadow, no bobbing/motion). Preserves world visibility through translucent lettering across bright coastal sand, meadow grass, slate cliffs, and cobblestone.
4. **Restrained viewer-local pan parallax without modifying the orthographic camera**: Applied purely via a 2-float `campCamRig` uniform and static per-label `campAnchor` vertex attribute in the single shared lettering material (`onBeforeCompile`), using continuous radially bounded `tanh` mapping (`gain = 0.032` / 3.2%, `cap = 0.32` cells) relative to each label's fixed authored world anchor. Retains the single shared `Mesh`, `BufferGeometry`, `640×512` 19-glyph atlas texture, 1 draw call, `raycast = () => {}`, `depthTest = true`, `depthWrite = false`, and `forceSinglePass = true`. Zero drift on pan-and-return; zero synthetic shift on pure camera yaw or zoom.
5. **Reconciled occupancy fade**: `campLetterOccupied` checks living non-retired units against the rotated label footprint at the logical anchor, parallax-shifted anchor, and current camera-ray ground projection `(visX, visZ)`, preserving C03's `0.24`-cell hysteresis margin and exponential smoothing (`tau = 135 ms`).
6. **Preserved C03 behavior**: Ground objective letters (`A`, `B`) stay C02 Overlay terrain-baked; capture `A ✓`/reversal, treasure `!`/claim, defense/camp/extraction rings, travel panel exit/re-entry dismissal, 90 prop placements, 11 solid footprints, and camera projection/controls/picking remain unchanged.

## Short Review Instructions

1. Open `Veilwards_PROP-01-P02-C04_Solo.html` in a WebGL-capable browser (requires CDN access for Three.js `0.180.0`) and click **Start Campaign** (Solo).
2. Inspect **Beachhead** at normal RTS zoom: confirm `BASE CAMP` and `SUPPLY CAMP` float visibly airborne in a horizontal sky plane in warm pale translucent ink, clear of tents and the guard shelter, with no overlap.
3. Pan the camera (`WASD` or drag) across camps: verify a subtle faster-than-ground cloud-layer parallax shift (`<= 0.32` cells) that returns cleanly on camera reset (`Home` / `⌂`) with zero drift. Zoom (`+`/`-`) and rotate (`⟳`) to confirm fixed world orientation and no synthetic zoom/yaw motion.
4. Walk your army directly underneath `BASE CAMP`: confirm smooth opacity fade to ~12% without obstructing units or rings, then walk away to confirm smooth restoration.
5. Travel through **Wilderness A**, **Wilderness B**, and **Eastern Front** (and test mobile landscape if desired) to verify all four nodes, preserved ground `A`/`B`, capture/treasure cues, and travel-panel dismissal when leaving/re-entering camps.

## Verification Summary (Independently Reproduced on C04)

Environment: Node `v22.23.5`, Python `3.12.16`, Google Chrome for Testing `159.0.8154.6` (Chromium headless + SwiftShader software WebGL), local Three.js `0.180.0`.

| Check | Result | Evidence |
| --- | --- | --- |
| Clean deterministic build (`python3 build.py` × 2) | Passed (7 outputs, byte-identical SHA-256, `dirty: false`) | `SHA256SUMS`, `manifest.json` |
| Full `python3 verify.py` | **1,147** gameplay + **32** benchmark + exact Batch 1 numerical comparison **passed** | `evidence/verify.tap` |
| Specialized Node suites (`tests/*.test.mjs`) | **105/105 passed** (includes new C04 geometry-normal, elevation, ink, parallax, and occupancy checks) | `evidence/specialized.txt` |
| Authored battlefield validator | **4/4 maps passed, 0 blockers** | `evidence/map-validation.json` |
| Training damage containment browser suite | **7/7 passed** | `evidence/training.txt` |
| C04 Browser 1 (matched C03/C04 desktop + mobile captures, live mesh `+Y` normal proof, pan parallax measurement, yaw/zoom/reset invariance, click-through, occupancy fade, treasure/capture, travel panel smoke, Training Ground, GPU lifecycle) | **Passed** (`0` page errors, `0` unexpected external requests) | `evidence/c04_browser1_check.txt`, `evidence/browser_verification_report.json`, `screenshots/` |
| C04 Browser 2 (9-scenario paired C03 `8246ba4` vs C04 comparative benchmark) | **Passed** (`0` draw-call delta, `0` triangle delta, `0` geometry/texture delta across all 9 scenes) | `evidence/c04_browser.txt`, `evidence/browser_verification_report.json` |

### Measured Pan Parallax & Live Mesh Proof (Beachhead, Chromium SwiftShader)

- **Live Three.js mesh**: `58` triangles (identical to C03), `maxYSpread = 0`, `minNormalY = 1`, `maxNormalXZ = 0`, `depthTest = true`, `depthWrite = false`, `forceSinglePass = true`, `raycast = () => {}`.
- **Camera pan (`05_c04_pan_0_west_camp.png` → `06_c04_pan_1_east.png`)**: terrain moved `41.64 px`, sky lettering moved `42.18 px` (**`1.013×`**, faster than terrain in pan direction; bounded `0.25689 <= 0.32` cells).
- **Zero drift / invariance**: `#cameraHome` reset returned exact `parallax = (-0.22713, 0.09334)` (`0.00000` drift); `#cameraIn` zoom and `180°` yaw rotation produced `0.00000` change in parallax offset and `atlasFlipped = false`.
- **GPU lifecycle**: Wilderness B → reset → Beachhead measured `158 → 160` geometries and `10 → 10` textures (bounded, zero texture leak).

### Matched C03 → C04 Render Stats (`960×540`, 16 frame intervals, SwiftShader software WebGL)

Software-rendered frame timings are noisy and do not represent physical GPU/mobile frame rates; draw/triangle/resource counts are deterministic.

| Scene | Calls (C03 → C04) | Triangles (C03 → C04) | Geometries | Textures | Median ms | p95 ms |
| --- | --- | --- | --- | --- | --- | --- |
| `beachhead-low` | 138 → 138 (0) | 66039 → 66039 (0) | 125 → 125 | 5 → 5 | 266.6 → 266.6 | 400.0 → 383.4 |
| `beachhead-medium` | 139 → 139 (0) | 115707 → 115707 (0) | 126 → 126 | 5 → 5 | 266.7 → 266.7 | 350.0 → 433.2 |
| `beachhead-high` | 139 → 139 (0) | 220051 → 220051 (0) | 162 → 162 | 5 → 5 | 450.0 → 450.0 | 483.2 → 466.7 |
| `beachhead-shadows-off` | 93 → 93 (0) | 63340 → 63340 (0) | 164 → 164 | 5 → 5 | 233.3 → 216.7 | 250.0 → 250.0 |
| `beachhead-movement` | 139 → 139 (0) | 116051 → 116051 (0) | 192 → 192 | 5 → 5 | 283.3 → 283.3 | 383.3 → 300.0 |
| `beachhead-combat` | 142 → 142 (0) | 113481 → 113481 (0) | 232 → 232 | 6 → 6 | 283.3 → 266.7 | 333.4 → 333.3 |
| `wilderness-a` | 154 → 154 (0) | 354352 → 354352 (0) | 163 → 163 | 8 → 8 | 500.0 → 483.3 | 666.7 → 650.0 |
| `eastern-front` | 160 → 160 (0) | 173634 → 173634 (0) | 173 → 173 | 8 → 8 | 333.3 → 316.7 | 383.4 → 366.6 |
| `wilderness-b` | 150 → 150 (0) | 253375 → 253375 (0) | 178 → 178 | 10 → 10 | 416.5 → 383.4 | 450.1 → 433.2 |

## Limitations & Historical Dispositions

- **Software WebGL vs physical hardware**: All C04 browser screenshots and benchmarks ran on headless Chromium with SwiftShader software rendering. Physical desktop GPU and physical mobile/Android performance and visual feel require owner device review.
- **Historical C02/C03 dispositions (reported in C03 delivery `57e5da93`, not reopened here)**: The eight legacy browser failure signatures were previously reproduced on exact C02; C02/C03 both passed local 2P TCP TURN relay while direct ICE pairing timed out in sandboxed local Chromium. C04 makes zero multiplayer/wire/protocol changes (`protocol 438`, `wire 10`), and direct ICE pairing, connected extraction/public WAN, physical mobile, and long-run endurance remain unverified on hardware.
- **No production release**: Isolated experimental review candidate only. Awaiting owner visual acceptance before freeze or Central Management handoff.
