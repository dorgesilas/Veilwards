# Veilwards — EN-VIS-INT-01-P01 Verification Report

**Status:** Implemented and technically verified in software/headless environments; **awaiting owner review and acceptance**. Production merge, advancing official version `v4.49`, and itch.io publishing are **not authorized** and were not performed.

---

## 1. Provenance & Exact Identities

| Role | Branch / Tag | Commit SHA | Full Git Tree | Runtime `src` Tree |
|---|---|---|---|---|
| **Candidate Source (`EN-VIS-INT-01-P01`)** | `experiment/en-vis-int-01-p01` / `checkpoint/en-vis-int-01-p01` (`3c22e69ed8a5ca6def01ca4689e95eae834d836b`) | `8925945657b25cea68ecfd46a680e502abafbe2c` | `04c02d3586fb144329e6817e0b2ff395b480c36f` | `ccd19c5f9a5ba4da497ffa420ac4ffcafba96c38` |
| **Destination Baseline (`ENV-INT-01-P03-C02`, direct parent)** | `experiment/env-int-01-p03-c02-occlusion` / `checkpoint/env-int-01-p03-c02` (`b2bb76910bec013518ceb6ffacf7868139b75ec7`) | `cfc55a39a955033eb13c413ceff2bcf3bfa5b79e` | `1fb7fd0485c86e7a488acec62500f2c943cea2e2` | `4661f01946c79b4c5b3e35e3e73482efa349cd53` |
| **Donor Source (`EN-VIS-01-OPT-01-C01`)** | `feature/enemy-visual-opt01-c01` | `ea294180f8c1d72a1840f66da04243eea1ff74a5` | `96370a08e003c83959b8dd2cbdc373e27eb86d38` | `7eb27261abbd026f29653ca92a34479062851a63` |
| **Common Ancestor (merge-base)** | `checkpoint/int-act-i-p02-c01` | `7fe2ed8ce42d6b73c4cbe5d2d3f5baf8679506aa` | — | — |

- **Destination delivery reference:** `delivery/env-int-01-p03-c02-experimental` @ `97b61687a1dbc5b9b00f9af4277b50dffbb8f1c5` (rebuilt locally from `cfc55a39` and matched manifest SHA-256 bit-for-bit prior to edits).
- **Donor delivery reference:** `delivery/en-vis-01-opt-01-c01` @ `f6e622dc21024e7c94c2267caacbd087a188bb8b`.
- **Clean-build determinism:** Rebuilding committed `8925945657b25cea68ecfd46a680e502abafbe2c` via `python3 build.py` in two independent clean checkouts produced bit-identical artifacts (`BENCHMARK_BUILD.dirty === false`, `runtimeTree === ccd19c5f9a5ba4da497ffa420ac4ffcafba96c38`):
  - `Veilwards_EN-VIS-INT-01-P01_Solo.html`: `2,222,477` bytes, SHA-256 `990cb7ddcd8b9687bed9c4dc72bd620583f801783f354edc0a2d4ea5871659a7`
  - `Veilwards_EN-VIS-INT-01-P01_Itch_Multiplayer.zip`: `575,959` bytes, SHA-256 `4e519cda55feb03987da3d40bea0b6884d651da339b403562842cfd4acfbb2d7`

---

## 2. Ported Components, ENV-INT-01 Adaptations & Excluded Donor Changes

### Ported from `EN-VIS-01-OPT-01-C01` (`ea294180`)
- **Verified Meshy rigid-section enemy assets** (`src/assets/enemies/`):
  - `Veilwards_Swift_RigidSections.glb` (SHA-256 `bd6662722ae1670a50f5eb31a45dfef3c23ca8dfdddd61609306880a57c0ad23`): 5 sections, 454 tris, 1,362 verts (expanded), 3 figures per Swift army at scale `1.10`.
  - `Veilwards_Wisp_RigidSections.glb` (SHA-256 `83010f33c5d111c46f3e7b91005d116a787f9b6ffab0676cc4dfd46ad2bf73df`): 5 sections with right-arm blade attachment, 776 tris, 732 vertices + 2,328 indices (exact indexed), 2 figures per Wisp army at scale `1.50`.
  - `Veilwards_Brute_RigidSections.glb` (SHA-256 `6d2c37613ade82f4c7ebcd504aa3e9989889115f4ece0f29af97ebb4c175edb3`): 5 sections, 936 tris, 2,808 verts (expanded), 1 figure per Brute army at scale `1.80`.
- **Packed build pipeline (`build.py`)**: Inline Meshy rigid-section packer with SHA-256 verification and donor geometry transforms; added `04c_enemy_visual_and_occupation.part` to `ENGINE_ORDER`; updated `EXPERIMENTAL_BUILD_ID = "EN-VIS-INT-01-P01"` while keeping official `BUILD_ID = "v4.49"` unchanged.
- **Enemy visual, animation/occupation, selective shadows & contact shadows (`src/engine/04c_enemy_visual_and_occupation.part`)**:
  - Final accepted defaults active in Campaign and Training Ground: `enemyVisualMode = 'full'`, Refined 80% correction (`0.8`), Conservative forward occupation (`'conservative'`), contact shadows ON by default (`veilwards.enemyContactShadows`).
  - Batched rendering: 15 shared vertex-colored section `InstancedMesh` batches (`instanceColors=false`, 320 bytes/figure vs 380) + 9 directional shadow casters (torso + 2 legs per archetype; arms and Wisp blade excluded) + 1 single `InstancedBufferGeometry` contact-shadow draw call (`renderOrder = 7`).
  - Independent `Enemy ground contact shadows` toggle in `#graphicsDialog`, persisted in `localStorage` and decoupled from directional `#shadowBtn`.
  - Clean 2D Canvas red-outlined field HP pills at `visibleHeight` (no duplicate legacy 3D cube HP bars).

### ENV-INT-01 & Multiplayer Adaptations
- **Sloped terrain & obstacle clearance:** Grounding uses `visibleHeight(x, z)` and `envSupportedRoot(e, rawX, rawZ)`. `enemyOccupationTerrainOpen()` respects `activeEnvFootprints.hit(ax, az, bx, bz)` so visual offsets do not walk through solid ENV props or gate jambs.
- **Terrain-clipped contact shadows on ENV slopes:** Stride-13 `InstancedInterleavedBuffer` with `vec4 cornerY` clips each contact shadow to integer `[i,i+1]×[j,j+1]` ENV terrain cells matching the NW–SE diagonal triangulation (`0,2,1,0,3,2`) with `+0.006` lift on ENV maps, while retaining exact flat tile-top clipping on non-ENV maps (Training Ground / Legacy Outpost).
- **Dormant site garrisons:** `prepareEnemyDormantPose()` renders dormant garrisons in grounded Meshy formations with idle breathing and seamless group handoff by `e.id + e.kind` on activation.
- **Wire v10 Guest compatibility:** Keyed by `individualAnimationBattleKey()` so Wire v10 snapshot replacement never wipes guest enemy visual state; synthesizes viewer-local proximity/strike animation cues from existing Wire v10 fields (`attackPulse`, `strikeDir`, active ally positions) with zero wire/protocol changes.
- **Occlusion & lifecycle isolation:** World obstruction fade continues to sample living non-retired friendly units only; `releaseEnemyVisualResources()` and `resetEnemyVisualPresentation()` clean up GPU buffers on WebGL context loss, node travel, and reset.

### Explicitly Excluded Donor Changes
- Donor laboratory `1.42`-tile enemy melee reach (excluded).
- Donor passive retaliation AI, invulnerability toggles, and laboratory-only map/UI/scale/debug sliders (excluded).
- Unrelated `PROP-01`, `P-VIS-02`, `CORE/MERC-2`, GM/Director, and enemy expansion work (excluded).

### Enemy Melee Reach Confirmation
- **Destination enemy melee reach (`1.10` tiles, `dist(e, t) < 1.1`) was retained strictly unchanged** across `03_pathfinding_ai_and_combat.part` and `07a_point_control_objectives.part`.
- Verified dynamically in `tests/en-vis-int-01-p01.test.mjs`: enemy melee does **not** strike at `1.25` tiles and **does** strike at `1.05` tiles, with bit-for-bit authoritative combat/damage/casualty parity against pinned destination `cfc55a39` across all 4 Campaign nodes.

---

## 3. Protocol & Build Compatibility

- `PROTOCOL = 438`, Wire `10`, `CAMPAIGN_PROG_VERSION = 4`, `CAMPAIGN_ROUTE_VERSION = 1`, official `BUILD_ID = "v4.49"` (all unchanged).
- Experimental `BENCHMARK_BUILD.buildId = "EN-VIS-INT-01-P01"`.
- Same-build P01 Host ↔ P01 Guest verified over local loopback WebRTC DataChannels. Mixed-build P01 ↔ P03-C01/C02 interoperability was **not** explicitly tested and is not promised without an explicit mixed-build test.

---

## 4. Verification Matrix (Newly Executed on Clean Committed `8925945`)

Environment: Linux x64, Node `v22.23.5`, Python 3.12, Chromium (`/usr/bin/google-chrome`, ANGLE SwiftShader headless software WebGL).

| Suite / Command | Pinned Destination (`cfc55a39`) | Candidate (`8925945`) | Notes |
|---|---|---|---|
| `python3 verify.py` — `tests/regression.test.mjs` | **1,147 pass / 0 fail** | **1,147 pass / 0 fail** | Exact parity |
| `python3 verify.py` — `tests/benchmark.test.mjs` | **32 pass / 0 fail** | **32 pass / 0 fail** | Exact parity |
| `python3 verify.py` — Batch 1 numerical comparison | **PASS** | **PASS** | Exact parity |
| Specialized Node suites (`tests/*.test.mjs`, excl. regression/benchmark) | **85 pass / 0 fail** (14 suites) | **89 pass / 0 fail** (15 suites) | Includes new `tests/en-vis-int-01-p01.test.mjs` (4/4 pass: Meshy packing, 4-node paired deterministic parity + 1.10 reach, 8-dir/rear Swift/ENV clearance/dormant/guest, wire/proto) |
| `node tools/validate-authored-battlefield.mjs --all` | **4/4 nodes PASS, 0 blocking** | **4/4 nodes PASS, 0 blocking** | Frozen 4-node Act I layouts preserved |
| Clean-build determinism (`python3 build.py` × 2 worktrees) | Rebuilt & matched manifest SHA-256 | **PASS (bit-identical Solo & MP ZIP)** | `BENCHMARK_BUILD.dirty === false` |
| `tests/training-damage-containment.browser.mjs` | *(not re-run)* | **7 pass / 0 fail** | Training Ground damage containment intact |
| `tests/en-vis-int-01-p01.browser.mjs` — Browser 1 (Solo Campaign + Training + Mobile) | — | **PASS (1/1)** | 0 external requests, 0 console/page errors, all 4 nodes via real travel UI, 3 archetypes, independent shadow/contact toggles, **actual Hero Focus ON (`focusActive: true`)**, Training Ground 3-archetype dummy placement, repeated-reset zero leak (`175/175` geos, `6/6` groups), 844×390 mobile touch |
| `tests/en-vis-int-01-p01.browser.mjs` — Browser 2 (Local WebRTC Host + Guest) | — | **PASS (1/1)** | 2P Campaign room (`HostCmdr` + `GuestCmdr`), differing cameras & shadow/contact settings (`Host` shadows ON / contact ON vs `Guest` shadows OFF / contact OFF), exact matching authoritative enemies/HP/positions/dormant count/objectives |
| `tests/en-vis-int-01-p01.browser.mjs` — Browser 3 (Paired 8-case Benchmark) | 8 scenarios (24 frames each) | **PASS (1/1)** | See Section 5 |
| *Legacy pre-existing:* `tests/act1-c02-acceptance.browser.mjs` | **1 pass / 3 fail** | *(pre-existing outdated selectors)* | Outdated `#startAct1Campaign`/`#beginOnlineCampaign` hidden behind Developer Mode; documented in Section 8 of kickoff scroll |
| *Legacy pre-existing:* `tests/silhouette-instancing.browser.mjs` | **1 pass / 1 fail** (`195 !== 171`) | **1 pass / 1 fail** (`178 !== 156`) | Pre-existing triangle count mismatch on destination |
| *Legacy pre-existing:* `tests/resource-lifecycle.browser.mjs` | **3 pass / 4 fail** | **3 pass / 4 fail** | Pre-existing lifecycle baseline failure reproduced identically |

---

## 5. Paired Comparative Performance (Destination `cfc55a39` vs Candidate `EN-VIS-INT-01-P01`)

Measured under identical machine, headless Chromium ANGLE SwiftShader, seed, camera, authoritative workload, and 24 measured frames per scenario (raw data in `evidence/paired_benchmark_dest_vs_p01.json`).

| Scenario | Workload (Squads / Active+Dormant Armies → Rendered Meshy Figures) | Draw Calls (Dest → Cand) | Triangles (Dest → Cand) | GPU Geos (Dest → Cand) | Median Frame ms (Dest → Cand) | P95 / P99 ms (Cand) |
|---|---|---:|---:|---:|---:|---:|
| `beachhead-idle-1p-shON-ctON` | 1P / 3+3 → 0 in view (6 groups) | 156.0 → **119.0** (-23.7%) | 68,026 → **48,442** | 79 → 101 | 266.7 → **249.9** | 283.3 / 283.4 |
| `beachhead-combat-1p-shON-ctON` | 1P / 9+3 → **24 figures** | 243.1 → **146.0** (-39.9%) | 88,408 → **75,033** | 205 → **93** | 300.0 → **283.4** | 316.7 / 350.0 |
| `beachhead-combat-1p-shOFF-ctON` | 1P / 9+3 → **24 figures** | 187.0 → **101.0** (-46.0%) | 48,155 → **42,424** | 198 → **93** | 233.3 → 233.4 | 250.0 / 250.0 |
| `beachhead-combat-1p-shON-ctOFF` | 1P / 9+3 → **24 figures** | 243.1 → **145.0** (-40.4%) | 88,408 → **74,938** | 205 → **92** | 299.9 → **283.4** | 350.1 / 366.6 |
| `beachhead-combat-1p-highRes` | 1P / 9+3 → **24 figures** | 251.9 → **146.0** (-42.0%) | 238,784 → **225,407** | 209 → **129** | 533.3 → 533.3 | 566.7 / 566.7 |
| `wilderness-a-2p-marching-shON-ctON` | 2P / 13+6 → **29 figures** | 312.8 → **179.2** (-42.7%) | 205,893 → **178,058** | 229 → **186** | 366.7 → 383.3 | 400.0 / 400.0 |
| `eastern-front-4p-combat-shON-ctON` | 4P / 23+3 → **49 figures** | 377.2 → **201.3** (-46.6%) | 162,336 → **132,684** | 237 → **185** | 350.0 → 350.0 | 400.0 / 450.0 |
| `eastern-front-stress-24armies-4p-shON-ctON` | 4P / 35+3 → **71 figures** | 449.5 → **201.5** (-55.2%) | 198,243 → **154,686** | 241 → **185** | 383.3 → **366.7** | 400.0 / 416.6 |

### Batching & Overhead Notes
- **Why draw calls & triangles dropped substantially:** Legacy `drawEnemy` submitted per-enemy `soldier()` meshes plus 3D cube HP bars across dynamic pools. The integrated `EN-VIS-01` renderer replaces them with 15 shared vertex-colored Meshy section `InstancedMesh` batches (`batchColorAttrs === 0`) + 9 selective directional shadow casters (torso + 2 legs per archetype) + 2D Canvas red-outlined field HP pills.
- **Exact contact-shadow overhead:** Toggling `Enemy ground contact shadows` ON vs OFF (`beachhead-combat-1p-shON-ctON` vs `ctOFF`) adds **exactly +1.0 draw call** (`145.0 → 146.0`) and **+95 triangles** across 45 clipped contact-shadow pieces, with zero extra shadow-map passes.
- **Idle geometry count note:** `beachhead-idle-1p-shON-ctON` shows `+22` geometries (`79 → 101`) because the 15 cached Meshy rigid-section geometries are initialized once; once active combat begins, GPU geometries are **54% lower** (`205 → 93` on Beachhead Combat) due to eliminating per-enemy legacy geometry overhead.
- **Software WebGL caveat:** SwiftShader frame times reflect CPU software rasterization and are **not** physical GPU or mobile FPS acceptance.

---

## 6. Visual Captures (`evidence/`)

1. `01_beachhead_tactical_all_archetypes.png` — Beachhead tactical zoom with Swift, Wisp, and Brute formations, directional + contact shadows, and red HP pills.
2. `02_beachhead_shadows_on_contact_off.png` — Directional shadows ON, contact shadows OFF (`-1` draw call).
3. `03_beachhead_shadows_off_contact_on.png` — Directional shadows OFF, contact shadows ON (independent toggle verified).
4. `04_hero_focus_active_combat.png` — Actual **Hero Focus ON** (`focusActive: true`, `cameraSpan: 9.20`) during active Beachhead combat.
5. `05_wilderness_a_slopes_and_combat.png` — Wilderness A sloped terrain, forest canopy, and grounded Meshy enemy formations.
6. `06_eastern_front_gate_combat.png` — Eastern Front fortified gate/walls and grounded multi-archetype formations.
7. `07_wilderness_b_cliffs_and_combat.png` — Wilderness B cliff corridors and grounded enemy formations.
8. `08_training_ground_intact.png` — Training Ground intact with player-placed Swift (3), Wisp (2), and Brute (1) dummies and flat-tile contact shadows.
9. `09_mobile_landscape_campaign.png` — Mobile landscape (`844×390`, `deviceScaleFactor: 2`, touch enabled) in actual Beachhead Campaign.
10. `10_webrtc_host_campaign.png` — Local WebRTC Host (`shadows ON`, `contact ON`).
11. `11_webrtc_guest_campaign_diff_settings.png` — Local WebRTC Guest (`shadows OFF`, `contact OFF`, differing camera) receiving matching authoritative host snapshots.

---

## 7. Known Limitations & Deferred Owner/Hardware Gates

The following gates cannot be verified inside this headless Linux VM and remain **deferred (not passed)**:
1. **Physical desktop GPU** frame pacing, shader compile timings, and real-time visual feel across all 4 Act I Campaign nodes.
2. **Physical Android phone/tablet** touch responsiveness, readability at real pixel density, GPU frame pacing, and long-session thermal behavior.
3. **Live public WAN / itch.io multiplayer** room creation, NAT traversal / TURN relay, remote peer latency, reconnect, and 4-player live co-op (local verification exercised 2-player loopback WebRTC DataChannels + separate 4-squad stress workload).
4. **Offline Solo CDN note:** Consistent with `ENV-INT-01-P03-C02` and `v4.49`, all Meshy enemy GLBs and Beachhead nature GLBs are packed inline as base64; the HTML keeps the standard pinned `three@0.180.0` CDN ES module import (zero other external requests).

---

## 8. Owner Physical-Device Testing Guide

1. **Desktop Solo (`Veilwards_EN-VIS-INT-01-P01_Solo.html`):**
   - Open locally in Chrome/Edge/Firefox on a physical GPU machine.
   - Start Solo Expedition → draft Lone Hero or Warband → confirm `EN-VIS-INT-01-P01` top-left badge and `v4.49` footer/menu identity.
   - Inspect all 3 enemy archetypes (3× Swift, 2× Wisp w/ blade, 1× Brute) on Beachhead, Wilderness A/B, and Eastern Front: verify terrain grounding on slopes/ramps, no walking through gates/cliffs, directional shadows + contact shadows, and red field HP pills.
   - Open **Settings → Graphics** and toggle **Enemy ground contact shadows** independently from **Shadows ON/OFF**; confirm toggle persists across reload.
   - Press `F` to enter **Hero Focus** during active melee; confirm smooth close-up animation, reach readability at `1.10` tiles, and friendly-only obstruction fade (enemies alone must not fade trees/walls).
   - Return to Menu → open **Training Ground** → place Swift, Wisp, and Brute dummies → confirm flat-tile contact shadows and intact Training Ground controls.
2. **Physical Android Landscape:**
   - Open `Veilwards_EN-VIS-INT-01-P01_Solo.html` on an Android browser in landscape orientation; test tap/pan/pinch, `◎ Focus`, shadow/contact toggles, and thermal stability over a 10–15 minute Beachhead → Eastern Front run.
3. **Multiplayer Test (`Veilwards_EN-VIS-INT-01-P01_Itch_Multiplayer.zip`):**
   - Extract or host privately (do **not** publish to production itch.io) on two devices (desktop + desktop or desktop + Android).
   - Host creates a room and starts Act I Expedition; Guest joins with different camera position and opposite Shadows / Contact Shadows toggles.
   - Verify matching enemy counts, HP, objective progress, dormant garrison activation, and node travel with zero disconnects or console errors.
