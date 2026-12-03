# Veilwards NAV-01 — Navigation Efficiency & Physical Occupancy (Experimental Candidate)

**Milestone:** NAV-01A through NAV-01C  
**Branch:** `feature/navigation-occupancy` (Draft PR targeting `feature/objective-mechanics`)  
**Frozen Base Commit:** `efc6a838ea01b201b560322f54fcc2892cf84a96` (OBJ-01 runtime tree `87bde0a4b3d9333a143c5d773731877844c0c3fe`)  
**Status:** Dependent experimental branch for Integration & Release Management II review. **Not merged into production; does not modify OBJ-01, PR #18, or official v4.49.**

---

## 1. Architecture Summary

### NAV-01A — Pathfinding Efficiency (`src/engine/03_pathfinding_ai_and_combat.part`)
- **Binary Min-Heap Open Queue with Decrease-Key (`navHeapPush` / `navHeapDecrease` / `navHeapPop`)**: Replaces the $O(N^2)$ linear open-list scan and `open.splice()` while preserving the **exact original deterministic tie-breaking** (`f`, then `h`, then `nodeId` with `1e-9` epsilon).
- **Reusable Generation-Stamped Search Buffer Pool (`navSearchPool`)**: Eliminates per-call `Float64Array`/`Int16Array`/`Uint8Array` allocations and `O(W × H)` array `.fill()` clears, while remaining safely re-entrant for nested `pf()` calls inside `allowed` callbacks.
- **Flat Terrain Passability Grid (`syncNavTerrainGrid`) + Automatic `ObstacleSet` Invalidation (`src/engine/02_terrain_state_draft_and_shop.part`, `07a_point_control_objectives.part`)**: Replaces per-neighbor string key allocations (`` `${x},${z}` ``) inside A* with a `Uint8Array(W * H)` table that auto-invalidates on map switch, Training flat-ground toggle, or direct `obstacles.add/delete/clear()` mutations.
- **Bounded LRU Route Cache (`NAV_ROUTE_CACHE_LIMIT = 1024`) & Shared-Destination Suffix Reuse (`NAV_SHARED_GOAL_LIMIT = 12`)**: Eliminates duplicate validation/command/preview searches and reuses optimal suffixes for units converging on shared destinations (Beacon, Point C, Site Clearance points, group orders) while always returning isolated waypoint copies.
- **Bounded Candidate Scans & Reduced Redundant Repathing**:
  - `manualTargetRoute()` scans only `[target ± (radius + 1)]` instead of all `W × H` tiles.
  - `spacedSquadDestinations()` (`src/engine/05_ui_input_and_screen_flow.part`) searches a bounded ring around the destination before falling back to the full map.
  - `travel()` avoids unconditionally throwing away valid enemy routes every `1.1s` when the destination tile is unchanged and the unit is making forward progress.

### NAV-01B — Physical Occupancy (`src/engine/03_pathfinding_ai_and_combat.part`, `03b_hero_focus.part`)
Distinguishes three clean layers without turning moving units into continuously changing global terrain obstacles:
1. **Layer 1 — Global Terrain Pathfinding (`pf` / `findPath`)**: Pure static terrain A* with deterministic tie-breaking and diagonal corner protection.
2. **Layer 2 — Local Occupancy Awareness & Controlled Repathing (`findOccupancyRoute`, `findLocalOccupancyPath`, `navHandleHostileBlock`)**:
   - Evaluates estimated travel time (including Veilwards' turning profile overhead) so units prefer unobstructed flanks when genuinely faster, while Lone Heroes cut through allied formations and Regiments push through narrow allied corridors when detouring is slower.
   - Routes around open hostile blockers without mutating the global terrain cache; under sustained hostile blocking (e.g., a sealed choke), uses bounded exponential-backoff repath cooldowns (`0.50s` → `1.50s`) and **never automatically converts an ordinary movement order into an attack order**.
3. **Layer 3 — Substepped Physical Movement Enforcement (`navResolvePhysicalStep`, `stepMarchRoute`, `stepFocusMovement`)**:
   - Queries a pooled 2-tile **Spatial Hash Grid** (`navSpatial`, rebuilt once per simulation tick and updated incrementally on cell crossing, zero steady-state allocations).
   - Applies non-stacking class speed penalties immediately during allied overlap and restores full speed immediately upon exiting occupied space without modifying or compounding base `marchMaxSpeed` / `enemyMarchMaxSpeed`.
   - Substeps displacement at `<= 0.22` tiles (strictly below the smallest radius `0.28`) to prevent tunneling; enforces solid opposing separation with smooth tangent sliding along passable terrain; **never forcibly pushes stationary entities**; and provides a **safe escape path** (strictly increasing separation allowed) for pre-existing spawn/resurrection/recovery overlaps.

---

## 2. Collision Footprint & Penalty Configuration Locations

All configurable occupancy constants live in one location:
- **`src/engine/03_pathfinding_ai_and_combat.part`** — `NAV_OCCUPANCY_DEFAULTS` and runtime `navOccupancyConfig` (reset via `resetNavOccupancyConfig()`).

| Entity Class | Speed Penalty | Remaining Speed | Logical Footprint Radius (tiles) | Diameter (tiles) |
|---|---:|---:|---:|---:|
| Regiment (`archetype === 'regiment'`) | 60% (`0.60`) | 40% (`0.40`) | `0.44` | `0.88` |
| Warband (`archetype === 'hero'`) | 60% (`0.60`) | 40% (`0.40`) | `0.40` | `0.80` |
| Lone Hero (`archetype === 'lone'`) | 20% (`0.20`) | 80% (`0.80`) | `0.28` | `0.56` |
| Enemy · Standard (`wisp`/`grunt`/`patrol`) | 60% (`0.60`) | 40% (`0.40`) | `0.32` | `0.64` |
| Enemy · Swift (`swift`) | 60% (`0.60`) | 40% (`0.40`) | `0.28` | `0.56` |
| Enemy · Brute (`brute`) | 60% (`0.60`) | 40% (`0.40`) | `0.40` | `0.80` |

**Experimental Dimension Justification:**
- **1-tile corridor clearance**: Maximum footprint diameter (`0.88 < 1.0`) fits cleanly through 1-tile obstacle passages.
- **Adjacent-tile clearance & group spacing**: Two adjacent Regiments (`0.44 + 0.44 = 0.88 < 1.0` and `< GROUP_DESTINATION_GAP = 1.25`) do not falsely slow each other on parallel lanes.
- **Solid hostile walls**: Two adjacent enemies (`1.0 - 0.64 = 0.36` gap) prevent even a Lone Hero (`0.56` diameter) from squeezing through a closed line.
- **Melee engagement preserved**: Maximum opposing contact distance (`Regiment 0.44 + Brute 0.40 = 0.84`) remains well inside enemy melee range (`< 1.1`), allied melee range (`1.45–1.50`), and Wide Slash (`1` tile ahead).
- **Visual fidelity**: Matches the `0.43`-radius selection ring, `±0.41×0.34` Regiment layout, `±0.29..0.37` Warband layouts, and single-figure Lone Hero / Enemy silhouettes.

---

## 3. Experimental Movement Lab Instructions

The Movement Lab extends the existing **Training Ground** (`src/engine/07b_training_ground.part`, `src/index.template.html`) without creating a separate permanent game mode:

1. Open `dist/Veilwards_NAV01_Experimental_Solo.html` (or `dist/Veilwards_v4.49_Solo.html`).
2. Click **⚒ Training Ground** on the Main Menu.
3. Expand **🧭 Movement Lab · NAV-01 (Exp)** inside the Training Ground panel.
4. Select any of the **9 built-in scenarios** and click **Load & run scenario**:
   1. *Unobstructed travel* — Regiment, Warband, and Lone Hero open-ground sprint.
   2. *Crossing stationary allied formations* — Allied wall traversal (`40%`) vs open-flank detour comparison.
   3. *Lone Hero traversal (Focus ready)* — Lone Hero (`80%`) vs Regiment (`40%`) side-by-side; press `F` to test Hero Focus traversal directly.
   4. *Enemy-to-enemy traversal* — Swift & Wisp enemies crossing allied Brutes at flat `40%` speed.
   5. *Opposing armies meeting* — Head-on solid blocking with intact melee combat.
   6. *Narrow choke points* — Custom `nav-lab-choke` obstacle wall (1-tile center choke + 2-tile flank chokes).
   7. *Multiple armies → one destination* — 6 allied armies converging on `(9, 7)`.
   8. *Crossing movement orders* — Perpendicular crossing Regiment and Warband groups.
   9. *Dense objective congestion* — 7 allied armies and 6 enemies contesting a central zone.
5. **Controls**:
   - **Show occupancy footprints & speed %**: Toggles `drawOccupancyFootprints()` (`src/engine/04_world_camera_and_rendering.part`), displaying logical footprints for active operational entities only (omitting dead, DBNO, respawning, retired, and dormant defenders) plus live `40%` / `80%` / `STOP` indicators.
   - **Navigation config (A / B / C)**: Switch live between Original A* (A), Optimized without Occupancy (B), and Optimized with Occupancy (C).
   - **Traversal penalties %**: Live-editable penalty inputs with **Apply penalties** and **Reset defaults**.
   - **Run A / B / C pathfinding comparison**: Runs a deterministic in-browser A/B/C pathfinding comparison and prints timings, expanded nodes, and cache hit counts.
6. Clicking **↻ Menu** (or starting any regular game/Point Control run) calls `cleanupMovementLab()`, automatically restoring normal production defaults (`Config C`, `60%/60%/20%/60%` penalties, footprint overlay off, Outpost 07 terrain).

---

## 4. Before-and-After Performance Evidence

Measured headless via `node --expose-gc tools/nav01-benchmark.mjs` (completely separated from rendering and WebRTC networking; 200 simulation ticks = `10s` per workload at `dt = 0.05s`).
Raw evidence stored in:
- Pre-optimization untouched baseline (`efc6a838`): `docs/evidence/nav-01-baseline-pre-opt.json`
- Full A vs B vs C comparison: `docs/evidence/nav-01-benchmark.json`

### Pathfinding & Simulation Comparison (A = Original, B = Optimized no Occupancy, C = Optimized + Occupancy)

| Workload (Map) | Cfg | Req/s | Path Median / p95 (ms) | Nodes/Search | Cache Hit | Occ Query p95 / Tick | Sim Tick Med / p95 (ms) | Packet Bytes |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Outpost 07 · Solo (`19×15`) | A | 8.9 | 0.226 / 1.947 | 6.75 | 0% | 0.000 ms | 0.359 / 2.837 | 3,795 |
| Outpost 07 · Solo (`19×15`) | B | 4.2 | 0.067 / 0.505 | 7.59 | 19.0% | 0.000 ms | 0.300 / 1.755 | 3,791 |
| Outpost 07 · Solo (`19×15`) | C | 5.5 | 0.055 / 0.197 | 7.24 | 32.7% | 0.102 ms | 0.497 / 1.961 | 4,015 |
| Outpost 07 · 4P (`19×15`) | A | 31.6 | 0.132 / 1.396 | 6.42 | 0% | 0.000 ms | 1.234 / 7.373 | 11,466 |
| Outpost 07 · 4P (`19×15`) | B | 22.4 | 0.029 / 0.174 | 6.76 | 48.7% | 0.000 ms | 1.140 / 5.660 | 11,614 |
| Outpost 07 · 4P (`19×15`) | C | 18.6 | 0.035 / 0.174 | 6.98 | 39.8% | 0.438 ms | 1.828 / 8.207 | 11,915 |
| Territorial Assault · Solo (`41×21`) | A | 1.2 | 3.166 / 6.776 | 21.50 | 0% | 0.000 ms | 0.342 / 1.233 | 5,191 |
| Territorial Assault · Solo (`41×21`) | B | 1.2 | 0.330 / 2.097 | 20.82 | 8.3% | 0.000 ms | 0.345 / 1.479 | 5,191 |
| Territorial Assault · Solo (`41×21`) | C | 1.2 | 0.207 / 0.931 | 21.56 | 25.0% | 0.040 ms | 0.454 / 2.043 | 5,211 |
| Territorial Assault · 4P (`41×21`) | A | 6.8 | 0.504 / 8.865 | 14.51 | 0% | 0.000 ms | 1.504 / 5.748 | 13,835 |
| Territorial Assault · 4P (`41×21`) | B | 6.8 | 0.082 / 0.947 | 12.73 | 27.9% | 0.000 ms | 1.486 / 5.849 | 13,835 |
| Territorial Assault · 4P (`41×21`) | C | 7.2 | 0.074 / 0.444 | 12.56 | 27.8% | 0.269 ms | 1.889 / 6.276 | 13,285 |
| Site Clearance · Solo (`55×25`) | A | 2.3 | 0.498 / 8.122 | 14.13 | 0% | 0.000 ms | 0.322 / 1.545 | 6,069 |
| Site Clearance · Solo (`55×25`) | B | 2.3 | 0.111 / 1.394 | 15.24 | 8.7% | 0.000 ms | 0.305 / 0.607 | 6,069 |
| Site Clearance · Solo (`55×25`) | C | 2.2 | 0.115 / 2.611 | 14.68 | 0.0% | 0.064 ms | 0.408 / 3.263 | 6,029 |
| Site Clearance · 4P (`55×25`) | A | 7.5 | 1.762 / 11.116 | 20.31 | 0% | 0.000 ms | 0.917 / 4.986 | 12,971 |
| Site Clearance · 4P (`55×25`) | B | 7.5 | 0.167 / 1.218 | 19.28 | 13.3% | 0.000 ms | 0.920 / 4.855 | 12,971 |
| Site Clearance · 4P (`55×25`) | C | 7.5 | 0.160 / 0.681 | 19.51 | 9.3% | 0.242 ms | 1.259 / 6.883 | 12,945 |
| Synthetic Stress · Dense (`81×41`, 56 units) | A | 39.0 | 11.264 / 34.194 | 76.30 | 0% | 0.000 ms | 1.515 / **333.739** | 15,737 |
| Synthetic Stress · Dense (`81×41`, 56 units) | B | 11.1 | 0.674 / 3.401 | 83.44 | 21.6% | 0.000 ms | 1.501 / **7.123** | 15,713 |
| Synthetic Stress · Dense (`81×41`, 56 units) | C | 11.1 | 0.707 / 5.400 | 80.37 | 18.0% | 0.351 ms | 2.263 / **10.960** | 15,733 |

### Movement Completion Times (seconds)

| Scenario | Config A | Config B | Config C |
|---|---:|---:|---:|
| Unobstructed Regiment (10 tiles) | `9.70s` | `9.70s` | `9.70s` |
| Regiment through 2 stationary allies (1-tile corridor) | `9.70s` | `9.70s` | `14.10s` *(+4.40s @ 40% speed)* |
| Lone Hero through 2 stationary allies (1-tile corridor) | `5.30s` | `5.30s` | `5.70s` *(+0.40s @ 80% speed)* |
| Regiment past 1 ally (open field) | `9.70s` | `9.70s` | `11.90s` |
| Shared destination (6 armies → `(9,7)`) | `7.80s` | `7.80s` | `11.50s` |

### Simulated Guest Reconciliation & Payload (100ms cmd delay, 250ms snapshot cadence)

| Metric | Config A | Config B | Config C |
|---|---:|---:|---:|
| Mean Snapshot Size | `4,428 B` | `4,408 B` | `4,410 B` *(zero wire overhead)* |
| Reconciliation Corrections > 0.05 tiles (of 48 samples) | `2` | `2` | `5` |
| Correction Distance · Median / p95 / Max (tiles) | `0 / 0.041 / 0.215` | `0 / 0.041 / 0.215` | `0 / 0.103 / 0.254` |

**Transparent Cost Attribution (B vs C):**
- NAV-01A (B vs A) cuts per-query pathfinding latency by **~5×–16×** on medium/large maps and eliminates the **333.7 ms** simulation spike on `81×41` down to **7.1 ms** (a **47×** p95 tick improvement) while cutting path request rate by **71.5%** under heavy traffic.
- NAV-01B physical occupancy (C vs B) adds a measurable, bounded per-tick occupancy cost of **0.04–0.44 ms p95** (and ~0.15–0.75 ms median tick overhead in high-density 4P/stress workloads) for spatial indexing, allied overlap checks, and substepped hostile enforcement — well within frame budgets and **~30× faster** at p95 than original Config A under `81×41` stress.

---

## 5. Known Limitations & Unresolved Design Questions

1. **Forced-Displacement Skills (Design Decision Required Later)**:
   - No live Veilwards skill currently applies forced displacement (knockback, pull, dash, or charge). Existing slows (`branSlowed = 0.35×`, `intimidated = 0.50×`) compose multiplicatively with occupancy without compounding.
   - Before adding future knockback/charge/pull skills, a separate design decision should define wall-impact behavior, hostile-into-hostile chain collision rules, and whether forced displacement can interrupt or override stationary non-pushing guarantees.
2. **Physical Public Multiplayer Acceptance**:
   - All multiplayer tests in this milestone (`tests/navigation-occupancy.test.mjs`, `tools/nav01-benchmark.mjs`, and `tests/regression.test.mjs`) execute simulated host+guest peers over local/in-memory transport with zero wire/protocol/checkpoint changes (`PROTOCOL=438`, `wireVersion=10`, 44 `SQUAD_WIRE_KEYS`, `RUN_SCHEMA_VERSION=2`).
   - **No physical public WebRTC multiplayer playtest acceptance is claimed from local/simulated verification.** Live multi-device WebRTC testing remains required before any promotion decision.
3. **Dense Stationary Rest Stacking**:
   - Soft allied occupancy permits multiple allied units to share the same destination tile at rest (e.g., if manually ordered one-by-one onto an identical tile; multi-select already spaces via `GROUP_DESTINATION_GAP = 1.25`). If a future milestone wants soft post-arrival spreading for manually stacked allies, that should be designed separately without violating the non-pushing stationary rule.

---

## 6. Verification Summary

| Suite / Command | Outcome | Notes |
|---|---|---|
| `python3 verify.py` (`regression.test.mjs`) | **1,122 / 1,122 passed** | Zero existing regression assertions weakened or altered. |
| `python3 verify.py` (`benchmark.test.mjs`) | **31 / 31 passed** | All frame-scheduling, pathfinding attribution, shadow & diagnostic checks intact. |
| `python3 verify.py` (`compare_batch1.mjs`) | **Exact match passed** | Numerical combat precision unchanged. |
| `node --test tests/navigation-occupancy.test.mjs` | **10 / 10 passed** | Deterministic A* parity, cache invalidation, occupancy multipliers, hostile blocking, melee combat, inactive/dormant exclusion, safe escape, Hero Focus, multiplayer authority/reconciliation, and Movement Lab. |
| `node --test tests/point-control.browser.mjs` | **3 / 3 passed** | Live Chromium WebGL: Territorial Assault, Site Clearance, Mobile HUD/Hero Focus/Cleanup. |
| `node --test tests/terrain-batching.browser.mjs` | **1 / 1 passed** | Live Chromium WebGL terrain batching preservation. |
| `node --test tests/training-damage-containment.browser.mjs` | **7 / 7 passed** | Live Chromium WebGL Training Ground containment preserved with Movement Lab extension. |
| `node --test tests/rescue-assistance.browser.mjs` | **3 / 3 passed** | Live Chromium WebGL desktop/touch/drag Assist behavior preserved. |
| Movement Lab live Chromium WebGL smoke check | **Passed (0 console/page errors)** | Verified scenario loading, choke-point map rendering, footprint overlay, A/B/C comparison, and clean menu reset. |
| `node --expose-gc tools/nav01-benchmark.mjs` | **Completed (A/B/C recorded)** | Saved to `docs/evidence/nav-01-baseline-pre-opt.json` and `docs/evidence/nav-01-benchmark.json`. |

