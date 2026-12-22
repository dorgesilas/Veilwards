# VEILWARDS — PROP-01-P02 Contextual Landmark Integration Report

**Issued:** 2026-12-22  
**Department:** PROP-01 — World Props & Landmarks  
**Status:** Isolated Campaign Review Candidate — **Technical Verification Complete; Awaiting Owner Contextual Campaign Review** (Not approved for production merge or public release).

---

## 1. Authoritative Source & Provenance Identities

| Identity | Exact Verified Value |
|---|---|
| Implementation source branch | `experiment/prop-01-p02-contextual-integration` |
| Implementation source commit | `71ba289fa44cf386d5c264045620fc6dd44c1d89` |
| Implementation full tree | `2a7dffd0a8c0f848bd04edec71de3c806c583612` |
| Implementation runtime `src` tree | `dfcea5b9e912f385b8aa8a919a701adc9947613b` |
| Direct parent / Pinned destination (EN-VIS-INT-01-P01) | `8925945657b25cea68ecfd46a680e502abafbe2c` (`experiment/en-vis-int-01-p01`, `checkpoint/en-vis-int-01-p01`) |
| Destination full tree / runtime `src` tree | `04c02d3586fb144329e6817e0b2ff395b480c36f` / `ccd19c5f9a5ba4da497ffa420ac4ffcafba96c38` |
| Accepted Worlds ancestor (ENV-INT-01-P03-C02) | `cfc55a39a955033eb13c413ceff2bcf3bfa5b79e` (`checkpoint/env-int-01-p03-c02`) |
| Prop donor (PROP-01-P01-C01) | `b60927a819bae62305ddf08300c6322aa19845b5` (`experiment/prop-01-p01`) |
| Donor runtime `src` tree | `ed7d4bcb0b546fd4370516ad321892993aa30fa2` |
| Donor original ENV baseline | `7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca` |
| Artifact delivery branch (artifacts only) | `delivery/prop-01-p02-experimental` |
| Official / Experimental build identity | `v4.49` / `PROP-01-P02` |
| Preserved protocol / wire / Campaign versions | Protocol `438` / Wire `10` / Campaign Prog `4` / Route `1` |

### Donor Asset Import & Replacement Workflow
- Reproduced the pinned `PROP-01-P01-C01` assets using its locked `package-lock.json`, `build.cjs`, and `check.cjs` (`55 validated GLBs`, reproducible Solo hash `c813606f4fc764838fea304d2202f8d92328c618b7b632bed2b20e8a3683eb5a`, `check.cjs` PASS).
- Selectively imported **17 needed prop roles** (**49 SHA-256-verified GLBs** across `low`/`medium`/`high`, plus trimmed `veilwards.prop/1` `manifest.json` and `pigments.json` sidecar) into `src/assets/props/`. Excluded unused fortification/perimeter roles (`fence-light`, `barricade`, `stakes`) and excluded all P01 experimental lab scripts/viewer (`src/experiments/props/` was **never** merged).
- `build.py` (`pack_prop_assets()`) verifies every GLB's SHA-256, byte length, `veilwards.prop/1` schema, axes (`+Y up, +Z front`), ground seating (`minY === 0`), bounds, and linear `COLOR_0` vertex colors against `manifest.palettes.vale` + `pigments.json`, then packs compact indexed geometry into `ENV_PROP_ASSETS`.
- **Asset replacement workflow & limitations:** Replacing `crate` (or any imported role following the P01 strict DCC subset: opaque matte, no textures, transforms applied, matching pigment slots and bounds envelope) requires replacing `src/assets/props/glb/<id>-<tier>.glb` and updating its entry in `manifest.json` and `pigments.json`, then running `python3 build.py` with zero engine edits. Per P01 evidence, only `crate` has a proven offline replacement demonstration (`example/banded-crate.glb` in donor); other roles share the same manifest interface but have not undergone separate DCC replacement demos.

---

## 2. Contextual Landmark Placement Mapping & Solid Footprint Inventory

Act I remains a sparse frontier expedition: **137 total props** across all four battlefields (`31` Beachhead, `33` Wilderness A, `37` Wilderness B, `36` Eastern Front), with **11 solid footprints** total and **zero** new disconnected pockets. All authored node IDs, objective/camp/extraction centers, trigger radii, defender spawns, rewards, and travel rules are preserved untouched.

### Composition Coverage Across All 4 Act I Nodes
| Act I Node | Palette | Military Camp | Medical Camp | Capture Point(s) | Extraction Point(s) | Observation Post | Optional Site Dressing (No Capture Flag) |
|---|---|---|---|---|---|---|---|
| **Beachhead** (`41×21`) | `vale` | `bh-mil` (`5.95, 12.05` exterior south of `6,10`) | `bh-med` (`5.3, 5.2` north flank of `6,7`) | `bh-ridge` (`21,10`) | `bh-west-extract` (`7.35, 9.25`), `bh-east-extract` (`34.7, 12.15`) | Paired with existing ENV `Signal tower` (`10.65, 6.75`) | `bh-cache` (`27,16`, treasure chest + supplies) |
| **Wilderness A** (`55×25`) | `heath` | `wla-mil` (`25.0, 9.75` north clearing of `25,12`) | `wla-med` (`8.85, 14.15` east flank of `7,14`) | `wla-crossing` (`40,14`) | `wla-west-extract` (`8.35, 10.9`), `wla-east-extract` (`50.2, 10.75`) | *Omitted by design:* no accepted ENV `watch` tower exists in `W01` (`Abandoned keep` is tucked against northern ruins/cliff); kept woodland open rather than altering frozen ENV architecture | `wla-raider-camp` (`20.3, 4.2`, passable camp clutter), `wla-hollow-stash` (`31,21`, chest + supplies) |
| **Wilderness B** (`55×25`) | `slate` | `wlb-mil` (`27.0, 9.75` north clearing of `27,12`) | `wlb-med` (`5.25, 14.55` west flank of `7,14`) | `wlb-crossing` (`40,18`) | `wlb-west-extract` (`4.85, 12.05`), `wlb-east-extract` (`49.8, 9.75`) | Paired with existing ENV `Signal crag` (`15.35, 6.1`) | `wlb-raider-camp` (`20.8, 3.9`, passable camp clutter), `wlb-hollow-stash` (`27,19`, chest + supplies) |
| **Eastern Front** (`51×25`) | `slate` | `fo-mil` (`4.85, 15.75` southwest clearing of `6,14`) | `fo-med` (`6.55, 7.2` north meadow of `7,9`) | `fo-gate` (`31,12`), `fo-citadel` (`42,12`) | `fo-west-extract` (`7.4, 11.1`), `fo-departure` (`47.2, 11.0`) | Paired with existing ENV `Crossroads watch` (`18.05, 9.5`) | `fo-armory` (`25,5`, chest + weapon-rack + supplies) |

### Complete Solid Footprint Inventory (Authoritative, Quality-Independent)
All small clutter and all signal/beacon markers are passable (`footprint: []`). Only the 11 substantial shelters (`tent-large`, `tent-small`, `guard-shelter`) project donor OBB footprints into `buildAuthoredEnvMap()`:

| Node | Stable Prop ID | Asset | Composition | Site | World `(x, z)` | Yaw | Max Slope Δ |
|---|---|---|---|---|---|---|---|
| `beachhead` | `prop:beachhead-env-p05-v01:bh-mil-camp:command-tent` | `tent-large` | `military-camp` | `bh-mil` | `(5.95, 12.05)` | `175°` | `0.032` |
| `beachhead` | `prop:beachhead-env-p05-v01:bh-med-camp:aid-tent` | `tent-small` | `medical-camp` | `bh-med` | `(5.3, 5.2)` | `18°` | `0.017` |
| `beachhead` | `prop:beachhead-env-p05-v01:bh-signal-obs:shelter` | `guard-shelter` | `observation-post` | `Signal tower` | `(10.65, 6.75)` | `10°` | `0` |
| `wilderness_a` | `prop:wilderness-w01-env-v01:wla-med-camp:aid-tent` | `tent-small` | `medical-camp` | `wla-med` | `(8.85, 14.15)` | `275°` | `0.088` |
| `wilderness_a` | `prop:wilderness-w01-env-v01:wla-mil-camp:command-tent` | `tent-large` | `military-camp` | `wla-mil` | `(25, 9.75)` | `6°` | `0` |
| `wilderness_b` | `prop:wilderness-w02-env-v01:wlb-med-camp:aid-tent` | `tent-small` | `medical-camp` | `wlb-med` | `(5.25, 14.55)` | `70°` | `0.047` |
| `wilderness_b` | `prop:wilderness-w02-env-v01:wlb-mil-camp:command-tent` | `tent-large` | `military-camp` | `wlb-mil` | `(27, 9.75)` | `352°` | `0.136` |
| `wilderness_b` | `prop:wilderness-w02-env-v01:wlb-crag-obs:shelter` | `guard-shelter` | `observation-post` | `Signal crag` | `(15.35, 6.1)` | `72°` | `0` |
| `eastern_front` | `prop:eastern-front-env-p05-v01:fo-med-camp:aid-tent` | `tent-small` | `medical-camp` | `fo-med` | `(6.55, 7.2)` | `12°` | `0.031` |
| `eastern_front` | `prop:eastern-front-env-p05-v01:fo-mil-camp:command-tent` | `tent-large` | `military-camp` | `fo-mil` | `(4.85, 15.75)` | `155°` | `0` |
| `eastern_front` | `prop:eastern-front-env-p05-v01:fo-crossroads-obs:shelter` | `guard-shelter` | `observation-post` | `Crossroads watch` | `(18.05, 9.5)` | `346°` | `0` |

---

## 3. Changed Files Summary

- **`src/assets/props/`** (new): 17 selected donor roles (49 SHA-256 GLBs), `manifest.json` (`veilwards.prop/1`), `pigments.json`.
- **`build.py`**: Added `pack_prop_assets()`, added `04d_prop_landmarks.part` to `ENGINE_ORDER`, set `EXPERIMENTAL_BUILD_ID = "PROP-01-P02"` (preserved `BUILD_ID = "v4.49"`).
- **`src/engine/04d_prop_landmarks.part`** (new): Reusable composition recipes, authored 4-node placements, quality-independent solid footprint OBB projector, shared instanced ENV-matched prop renderer (3×24 palettes, dynamic capture/extraction tinting, vertex-shader cloth/fire/smoke motion, friendly-only fade batches, bobbing reward chests, full `.dispose()`).
- **`src/engine/04_world_camera_and_rendering.part`**: Mounted `envBuildPropPresentation` inside `envBuildPresentation`, wired `update`/`dispose`, friendly-only occlusion counters, and `envPresentationStats()`.
- **`src/engine/07g_act1_campaign.part`**: Merged `envBuildPropShapes` into `buildAuthoredEnvMap`, added prop validation rules in `validateAuthoredBattlefieldLayout`, deferred Act I camp/extraction/pickup placeholder cubes to `envPresentation.props` when ENV is active.
- **`src/engine/07a_point_control_objectives.part`**: Deferred Act I ENV objective/site placeholder cube pylons to `envPresentation.props` while keeping 3D world markers, rings, labels, offscreen indicators, and non-ENV modes untouched.
- **`src/engine/08_game_loop_and_boot.part`**: Updated fallback `buildId` string to `PROP-01-P02`.
- **`tools/validate-authored-battlefield.mjs`**: Loaded `04d_prop_landmarks.part` so static 4-node validation enforces solid prop footprints and placement checks.
- **`tests/prop-01-p02.test.mjs`** & **`tests/prop-01-p02.browser.mjs`** (new): Dedicated Node and Chromium verification, 2P WebRTC, visual capture, and paired benchmark suites.
- **`tests/env-int-01-p02-c02.test.mjs`**, **`tests/env-int-01-p03-c02.test.mjs`**, **`tests/en-vis-int-01-p01.test.mjs`**: Updated only the `EXPERIMENTAL_BUILD_ID` regex assertion from `"EN-VIS-INT-01-P01"` to `"PROP-01-P02"` (matching the established experimental build identity intent; all gameplay, compatibility, v4.49, protocol 438, wire 10, prog 4, and route 1 assertions remain intact and unweakened).

---

## 4. Verification & Test Results

| Suite | Result | Notes |
|---|---|---|
| `python3 build.py` + clean `git worktree` reproducibility | **PASS** | Exact byte-for-byte match across Solo HTML & Multiplayer ZIP (`dirty: false`, anchored to `71ba289fa44cf386d5c264045620fc6dd44c1d89`) |
| `node tools/validate-authored-battlefield.mjs` | **PASS (4/4 nodes, 0 blocking)** | Beachhead `31` props (`3` solid), Wilderness A `33` (`2` solid), Wilderness B `37` (`3` solid), Eastern Front `36` (`3` solid); 0 new pockets; all camp/extract/objective/site/gate capacities verified |
| `python3 verify.py` (regression + benchmark + Batch 1) | **PASS** | `1147/1147` regression, `32/32` benchmark, `Batch 1 numerical comparison passed` |
| Specialized Node suites (16 suites incl. `tests/prop-01-p02.test.mjs`) | **PASS (93/93)** | Includes `tests/prop-01-p02.test.mjs` (`4/4`: donor provenance/49 GLBs, determinism/host-guest parity, quality-independent collision, capture-flag exclusivity, `mustShow` on Low, friendly-only prop occlusion, preserved versions) |
| `tests/training-damage-containment.browser.mjs` | **PASS (7/7)** | Training Ground intact |
| `tests/prop-01-p02.browser.mjs` — Browser 1 (Solo 4-node, tiers, occlusion, TG, mobile, leaks) | **PASS (1/1)** | Zero page errors, zero unexpected external requests, exact `0` GPU geometry/texture leak across repeated resets (`211 -> 211` geos, `33 -> 33` textures) |
| `tests/prop-01-p02.browser.mjs` — Browser 2 (Local 2P WebRTC Host High vs Guest Low) | **PASS (1/1)** | Loopback WebRTC DataChannels, `51` live snapshots received; Host (`high`, shadows ON, `31/31` props) & Guest (`low`, shadows OFF, `16/31` props) share identical authored prop count (`31`), mapId, enemies, and objectives |
| `tests/prop-01-p02.browser.mjs` — Browser 3 (Paired 7-scenario benchmark) | **PASS (1/1)** | Matched destination `89259456` vs candidate `PROP-01-P02` |
| *Carried-forward pre-existing baseline failures (unchanged from `89259456`):* | **Not re-claimed PASS** | `act1-c02-acceptance.browser.mjs` (`1/4` outdated selectors), `silhouette-instancing.browser.mjs` (`1/2`), `resource-lifecycle.browser.mjs` (`3/7`) — documented pre-existing baseline issues on destination `89259456` |

---

## 5. Paired Comparative Performance (Destination `89259456` vs Candidate `PROP-01-P02`)

Measured under identical headless Chromium (`960×540@1x`, `ANGLE SwiftShader` software WebGL), 6 warm-up frames + 24 measured frames per scenario (raw data: `evidence/paired_benchmark_dest_vs_p02.json`).

| Scenario | Workload | Draw Calls (Dest → Cand) | Triangles (Dest → Cand) | GPU Geos (Dest → Cand) | Median Frame ms (Dest → Cand) | P95 / P99 ms (Cand) |
|---|---|---:|---:|---:|---:|---:|
| `beachhead-combat-1p-low-shON` | 1 sq / 9+3 en → 16/31 props | 146.0 → **142.0** (-4.0) | 75,034 → **82,205** (+7,171) | 102 → 133 | 316.7 → **316.7** | 350.0 / 350.0 |
| `beachhead-combat-1p-med-shON` | 1 sq / 9+3 en → 25/31 props | 146.0 → **143.0** (-3.0) | 122,362 → **132,786** (+10,424) | 81 → 97 | 333.3 → **366.6** | 383.3 / 383.4 |
| `beachhead-combat-1p-high-shON` | 1 sq / 9+3 en → 31/31 props | 146.0 → **143.0** (-3.0) | 225,410 → **238,330** (+12,920) | 102 → 131 | 600.0 → **600.0** | 683.4 / 733.3 |
| `beachhead-combat-1p-med-shOFF` | 1 sq / 9+3 en → 25/31 props | 101.0 → **97.0** (-4.0) | 66,641 → **74,893** (+8,252) | 81 → 97 | 250.0 → **266.6** | 300.0 / 316.6 |
| `wilderness-a-2p-combat-med-shON` | 2 sq / 13+6 en → 27/33 props | 178.9 → **168.9** (-10.0) | 372,642 → **383,346** (+10,704) | 141 → 158 | 533.3 → **516.7** | 600.0 / 616.7 |
| `wilderness-b-2p-combat-med-shON` | 2 sq / 13+6 en → 30/37 props | 181.5 → **172.5** (-9.0) | 269,213 → **281,357** (+12,144) | 126 → 143 | 500.1 → **516.6** | 550.0 / 566.7 |
| `eastern-front-4p-combat-med-shON` | 4 sq / 23+3 en → 27/36 props | 202.0 → **192.0** (-10.0) | 208,468 → **219,588** (+11,120) | 156 → 172 | 416.7 → **416.6** | 450.0 / 450.0 |

### Performance Notes
- **Draw calls decreased (`-3` to `-10` calls across every scenario):** Replacing individual per-camp, per-extraction, and per-objective pooled `cube`/`ball` meshes with 12–17 shared instanced prop batches reduced total scene draw calls while adding 16–31 detailed contextual landmarks per map.
- **Triangle budget:** Adds `+7,171` to `+12,920` triangles (including directional shadows cast only by tall `mustShow` landmarks when Shadows ON). Low/Performance tier trims Beachhead prop geometry from `10,964` tris (`31/31` props) down to `3,756` tris (`16/31` props) while preserving every solid and functional landmark.
- **Software WebGL caveat:** ANGLE SwiftShader frame times reflect CPU software rasterization and are **not** physical GPU or mobile FPS acceptance.

---

## 6. Visual Review Evidence (`evidence/`)

- `01_before_beachhead_overview.png` / `02_after_beachhead_overview.png` — Matched Beachhead overview before vs after contextual integration.
- `03_after_beachhead_camps_closeup.png` — Close-up of Military Camp (`bh-mil`), Medical Camp (`bh-med`), and Landing Extraction (`bh-west-extract`).
- `04_after_beachhead_observation_post.png` — Close-up of Signal Tower Observation Post (`guard-shelter` + accepted ENV `Signal tower`).
- `05_after_beachhead_capture_point_combat.png` — Landing Ridge Capture Point (`capture-standard` dynamic contested state + EN-VIS combat + Sunken Cache chest).
- `05b_after_beachhead_east_extraction.png` — East Trail Extraction Point (`extraction-beacon` + supply cache by Inland marker gate).
- `06_after_beachhead_quality_low.png` / `07_after_beachhead_quality_high.png` — Matched Low (`16/31` props, `3,756` tris) vs High (`31/31` props, `10,964` tris) comparison.
- `08_after_beachhead_friendly_occlusion.png` — Friendly-only localized translucency fade on Military Camp command tent.
- `09_before_wilderness_a_supply_post.png` / `10_after_wilderness_a_supply_post.png` — Matched Wilderness A Forward Supply Post (`heath` palette).
- `11_before_wilderness_b_signal_crag.png` / `12_after_wilderness_b_signal_crag.png` — Matched Wilderness B Signal Crag Observation Post, Highland Military Camp (`slate` palette), and Raider Camp (no capture flag).
- `13_before_eastern_front_crossroads_obs.png` / `14_after_eastern_front_crossroads_obs.png` — Matched Eastern Front Crossroads Watch Observation Post & West Staging Extraction.
- `15_after_training_ground_intact.png` — Training Ground intact with zero stray ENV props.
- `16_after_mobile_landscape_campaign.png` — Mobile landscape (`844×390@2x`, touch enabled) in actual Beachhead Campaign.
- `17_webrtc_host_high.png` / `18_webrtc_guest_low_diff_tier.png` — Local 2P WebRTC Host (`high`, Shadows ON) vs Guest (`performance/low`, Shadows OFF).

---

## 7. Known Limitations & Unverified Environment Gates

The following gates could **not** be executed inside this headless Linux VM and remain **NOT TESTED (open for owner/hardware review)**:
1. **Physical desktop GPU** visual feel, frame pacing, and shader compile smoothness across all 4 Act I nodes.
2. **Physical mobile (Android/iOS)** touch gameplay, pixel-density readability, GPU frame pacing, and long-session thermal behavior.
3. **Real public WAN / itch.io multiplayer** (4-player live co-op, NAT/TURN relay, remote latency, reconnect, and mixed-build behavior) — only 2P local loopback WebRTC DataChannels were verified.
4. **Offline cold-cache Solo CDN note:** All 49 prop GLBs, 3 Meshy enemy GLBs, and Beachhead nature GLBs are packed inline as base64; however, the Solo HTML preserves the existing pinned `three@0.180.0` jsDelivr ES module import, so cold-cache completely disconnected offline use still requires cached `three@0.180.0` (disclosed rather than claiming fully offline cold-cache support).

---

## 8. Deliverables & SHA-256 Hashes

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `Veilwards_PROP-01-P02_Solo.html` | `2,606,997` | `51b3a4bf7943b51249001da562779440b23397e7f66bf9c70b347f6cb1af6862` |
| `Veilwards_PROP-01-P02_Itch_Multiplayer.zip` | `649,115` | `8bb77a17d98bac25c72a21181eb737ed435c7fb31c5403f744ba41a35a401dd6` |

---

## 9. Owner Contextual Campaign Review Guide

1. **Desktop Solo (`Veilwards_PROP-01-P02_Solo.html`):**
   - Open locally in Chrome/Edge/Firefox on a physical GPU machine. Start Solo Expedition and confirm `PROP-01-P02` top-left badge and `v4.49` identity.
   - Inspect Beachhead (`vale`), Wilderness A (`heath`), Wilderness B (`slate`), and Eastern Front (`slate`) at normal RTS zoom: judge sparse frontier atmosphere, readability of all 5 compositions (Military Camp, Medical Camp, Capture Point, Extraction Point, Observation Post), and terrain seating on slopes.
   - Command armies around tents and guard-shelters to verify smooth pathing and ample fighting space around objectives; walk behind a command tent to verify friendly-only translucency fade (enemies alone must not trigger fades).
   - Capture an objective to confirm `capture-standard` cloth pennant switches from hostile red → contested gold → friendly cyan; toggle Settings → Graphics (`Performance` / `Auto` / `High` and Shadows ON/OFF) and confirm solid/functional landmarks stay present and collision never changes.
2. **Multiplayer (`Veilwards_PROP-01-P02_Itch_Multiplayer.zip`):**
   - Host privately on two devices with differing quality tiers (e.g., Host High / Shadows ON vs Guest Performance / Shadows OFF) and confirm identical landmark placement, collision, combat, capture, and travel.
