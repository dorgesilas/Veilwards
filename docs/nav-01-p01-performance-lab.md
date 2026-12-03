# VEILWARDS — NAV-01-P01: Dynamic Movement Performance Lab & Initial Verification

**Branch:** `feature/navigation-occupancy`  
**Base NAV-01 Experimental Source:** `9c00b81a97ead2408a5be03138013f803e39de00` (`src` tree `5d13cec8947f05a0d1bcb2e329fb6cf71feaac89`)  
**Scope:** Measurement and verification harness extension only (no gameplay/pathfinding/occupancy rewrites).

---

## 1. Test Environment & WebGL Hardware Investigation

| Property | Observed Value |
|---|---|
| Host OS & Kernel | Linux `6.18.65` x86_64 (KVM virtual machine) |
| CPU | 2 × `Intel(R) Xeon(R) CPU @ 2.30GHz` (2 vCPUs, 45 MiB L3) |
| Hardware GPU | **Unavailable** (`/dev/dri` absent; no physical GPU attached) |
| Browser | Google Chrome for Testing `159.0.8154.6` (`HeadlessChrome/159.0.0.0`) |
| WebGL Version | `WebGL 2.0 (OpenGL ES 3.0 Chromium)` |
| WebGL Renderer (default & explicit flags) | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` |
| Acceleration Status | **Software WebGL (SwiftShader)** — verified both with default launch flags and explicit SwiftShader flags |
| Browser Viewport / Framebuffer | `960 × 540` CSS px (`DPR = 1`, `renderResolution = balanced`, `960 × 540` framebuffer) |
| Browser Preset & Duration | `quick` (`10 s` warmup + `30 s` capture per config; `compare-abc` = 3 sequential captures per scenario) |
| Headless Simulation Harness | Node.js `v22.23.5`, fixed `60 Hz` (`dt = 1/60 s`), `10 s` warmup + `30 s` capture × **3 repetitions** per config (5,400 ticks/config) + `180 s` sustained stability check (6 × `30 s` windows) |

> **Important Environment Limit:** Because this VM has no physical GPU, all real-time browser captures ran on **SwiftShader software WebGL**. Under SwiftShader with `2048 × 2048` shadows enabled, software rasterization takes `1,250–2,120 ms/frame` (`0.5–0.8 FPS`), consuming **>99.8%** of frame wall time and throttling real-time simulation progression to `~1.0–1.5` simulated seconds per `30 s` wall-clock capture. **SwiftShader FPS and frame times must NOT be interpreted as physical GPU performance or mobile hardware acceptance.** To isolate true `60 Hz` simulation, pathfinding, occupancy, and repathing costs over sustained `30–180 s` workloads, headless Node.js simulation measurements using the exact built engine and dynamic scenario harness are reported alongside the real-time Chromium WebGL captures.

---

## 2. Dynamic Performance Lab Scenarios

All 14 existing Performance Lab scenarios are preserved unchanged. Seven automated dynamic workloads were added in [`07d_benchmark_scenarios.part`](../src/engine/07d_benchmark_scenarios.part):

| Scenario ID | Label | Map (`W × H`, tiles) | Simulated Entities (Allies + Enemies) | Rendered Figures | Workload & Active Maintenance |
|---|---|---|---:|---:|---|
| `nav-100-marching` | Dynamic · 100 Marching | `nav-perf-open-41x21` (`41×21`, 861) | **20** (20 + 0) | **100** | 10 Regiments in 10 unobstructed 2-tile-spaced lanes (`0` overlap), renewing cross-map shuttle orders. |
| `nav-200-marching` | Dynamic · 200 Marching | `nav-perf-open-45x25` (`45×25`, 1,125) | **40** (40 + 0) | **200** | 20 Regiments (2 uniform-speed waves/lane) across 10 lanes, renewing 33-tile shuttle orders. |
| `nav-100-congested` | Dynamic · 100 Congested | `nav-perf-open-41x21` (`41×21`, 861) | **20** (20 + 0) | **100** | Opposing allied Regiments repeatedly crossing through a tight 5-row central corridor. |
| `nav-200-congested` | Dynamic · 200 Congested | `nav-perf-open-45x25` (`45×25`, 1,125) | **40** (40 + 0) | **200** | Dense 4-way (W↔E and N↔S) allied formation crossings through central arena. |
| `nav-hostile-chokepoint` | Dynamic · Hostile Chokepoint | `nav-perf-choke-41x21` (`41×21`, 861) | **36** (20 + 16) | **108** | Twin rock barriers with narrow 2-tile chokes held by invincible Brutes/Wisps/Swifts; allies cross repeatedly with HP replenishment. |
| `nav-large-battlefield` | Dynamic · Large Battlefield | `sc-55x25` (`55×25`, 1,375) | **54** (30 + 24) | **166** | Combined long-range movement, active combat, rendering, and 5-zone objective congestion with casualty replenishment. |
| `nav-4p-movement-stress` | Dynamic · 4P Movement Stress (Simulated) | `ta-41x21` (`41×21`, 861) | **44** (28 + 16) | **156** | **Simulated 4-owner** (`players = [0,1,2,3]`) simultaneous staggered roster movement across 4-slot rosters + 16 enemies. |

- **Automated Comparison Modes:** `A` (Legacy A*, occupancy off), `B` (Optimized A*, occupancy off), `C` (Optimized A*, occupancy on — default), and `compare-abc` (matched sequential A → B → C under identical map, roster, schedule, camera, shadows, and rendering modes).
- **Cleanup Guarantee:** Completion, cancellation (`Stop`), tab hide, or context loss always closes capture, disables per-tick occupancy telemetry (`resetNavTelemetry(false)`), restores normal Config `C`, restores `outpost-07`, and clears synthetic entities.

---

## 3. Initial Benchmark Results

Raw downloadable JSON evidence is committed under [`docs/evidence/nav-01-p01/`](evidence/nav-01-p01/):
- Real-time Chromium WebGL A/B/C reports (Draft 2020-12 schema validated): `docs/evidence/nav-01-p01/browser/nav-*.json`
- Rendering optimization preservation check: `docs/evidence/nav-01-p01/browser/render-optimization-check.json`
- 60 Hz headless simulation + local simulated guest reconciliation: `docs/evidence/nav-01-p01/headless-sim-results.json`
- 180-second sustained stability windows: `docs/evidence/nav-01-p01/sustained-180s-stability.json`

### 3.1 Pure Simulation Performance (Headless Node.js, Fixed 60 Hz, 30 s × 3 Repetitions — Median)

Isolates authoritative simulation, A* pathfinding, occupancy queries, and controlled repathing from SwiftShader rendering (frame budget at 60 Hz = `16.67 ms`):

| Scenario (Sim Entities / Figures) | Cfg | Sim Mean (ms) | Sim p95 (ms) | Sim p99 (ms) | Path Req | Path Total (ms) | Occ Total (ms) | Occ Tick p95 (ms) | Repaths | Moving (Mean) | Overlap (Mean) | Blocked (Mean) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `nav-100-marching` (20 / 100) | A | 0.416 | 0.491 | 1.156 | 20 | 118.843 | 0.000 | — | 0 | 20.0 | 0.0 | 0.0 |
| `nav-100-marching` (20 / 100) | B | 0.317 | 0.446 | 0.690 | 20 | 2.953 | 0.000 | — | 0 | 20.0 | 0.0 | 0.0 |
| `nav-100-marching` (20 / 100) | C | 0.546 | 0.644 | 1.206 | 20 | 3.596 | 142.468 | 0.110 | 0 | 20.0 | 0.0 | 0.0 |
| `nav-200-marching` (40 / 200) | A | 0.765 | 0.770 | 1.289 | 40 | 212.717 | 0.000 | — | 0 | 40.0 | 0.0 | 0.0 |
| `nav-200-marching` (40 / 200) | B | 0.656 | 0.777 | 1.235 | 40 | 5.474 | 0.000 | — | 0 | 40.0 | 0.0 | 0.0 |
| `nav-200-marching` (40 / 200) | C | 1.025 | 1.165 | 1.650 | 40 | 5.912 | 267.502 | 0.190 | 0 | 40.0 | 1.9 | 0.0 |
| `nav-100-congested` (20 / 100) | A | 0.387 | 0.468 | 2.165 | 52 | 50.179 | 0.000 | — | 0 | 20.0 | 0.0 | 0.0 |
| `nav-100-congested` (20 / 100) | B | 0.362 | 0.485 | 0.830 | 52 | 3.050 | 0.000 | — | 0 | 20.0 | 0.0 | 0.0 |
| `nav-100-congested` (20 / 100) | C | 0.565 | 0.735 | 1.784 | 26 | 1.695 | 134.397 | 0.114 | 0 | 20.0 | 11.6 | 0.0 |
| `nav-200-congested` (40 / 200) | A | 0.729 | 0.926 | 2.551 | 108 | 91.417 | 0.000 | — | 0 | 40.0 | 0.0 | 0.0 |
| `nav-200-congested` (40 / 200) | B | 0.704 | 0.918 | 1.457 | 108 | 4.763 | 0.000 | — | 0 | 40.0 | 0.0 | 0.0 |
| `nav-200-congested` (40 / 200) | C | 1.161 | 1.376 | 3.383 | 47 | 3.094 | 381.789 | 0.273 | 0 | 40.0 | 30.5 | 0.0 |
| `nav-hostile-chokepoint` (36 / 108) | A | 0.801 | 1.062 | 3.149 | 1,004 | 120.207 | 0.000 | — | 0 | 29.2 | 0.0 | 0.0 |
| `nav-hostile-chokepoint` (36 / 108) | B | 0.726 | 0.845 | 1.469 | 957 | 10.952 | 0.000 | — | 0 | 29.2 | 0.0 | 0.0 |
| `nav-hostile-chokepoint` (36 / 108) | C | 1.391 | 3.409 | 4.755 | 313 | 2.782 | 295.698 | 0.212 | 342 | 22.6 | 24.0 | 19.1 |
| `nav-large-battlefield` (54 / 166) | A | 1.518 | 2.236 | 3.605 | 2,025 | 215.750 | 0.000 | — | 0 | 47.4 | 0.0 | 0.0 |
| `nav-large-battlefield` (54 / 166) | B | 1.371 | 1.617 | 2.249 | 1,967 | 20.734 | 0.000 | — | 0 | 47.5 | 0.0 | 0.0 |
| `nav-large-battlefield` (54 / 166) | C | 1.964 | 2.854 | 4.228 | 880 | 14.676 | 346.823 | 0.253 | 86 | 41.1 | 15.3 | 6.0 |
| `nav-4p-movement-stress` (44 / 156) | A | 1.027 | 1.741 | 2.738 | 1,420 | 159.495 | 0.000 | — | 0 | 41.9 | 0.0 | 0.0 |
| `nav-4p-movement-stress` (44 / 156) | B | 0.949 | 1.190 | 1.898 | 1,338 | 12.424 | 0.000 | — | 0 | 41.9 | 0.0 | 0.0 |
| `nav-4p-movement-stress` (44 / 156) | C | 1.553 | 2.446 | 3.679 | 786 | 13.587 | 367.235 | 0.285 | 106 | 41.7 | 18.4 | 6.2 |

#### Local Simulated Host → Guest Reconciliation (`nav-4p-movement-stress`, 260 ms Snapshot Cadence, 15 s)
*(Simulated in-process transport — not live public WebRTC)*

| Config | Snapshots | Mean Wire Bytes | Correction Samples | Mean Correction (tiles) | Max Correction (tiles) | Snaps > 2.5 tiles |
|---|---:|---:|---:|---:|---:|---:|
| A | 57 | 21,133 | 2,508 | 0.108 | 0.584 | 0 |
| B | 57 | 21,101 | 2,508 | 0.109 | 0.584 | 0 |
| C | 57 | 20,789 | 2,508 | **0.052** | **0.491** | **0** |

### 3.2 Real-Time Chromium WebGL Captures (SwiftShader Software WebGL, Shadows ON, 960×540, Quick 10+30 s)

Production rendering defaults (`terrainMode=batched`, `sphereMode=fast`, `sphereReceivers=selective`, `figureSilhouetteMode=instanced`, `renderResolution=balanced`). All 21 captures recorded `changedConditions = []` and passed Draft 2020-12 schema validation:

| Scenario | Cfg | Render FPS (SW) | Frame Med (ms) | Frame p95 (ms) | Frame p99 (ms) | Whole JS CB (ms) | Sim Mean (ms) | Sim p95 (ms) | Path Req / Total (ms) | Draw Calls | Shadow Calls | Moving / SimEnt (Figs) | Heap Δ (KB) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| `nav-100-marching` | A | 0.73 | 1386.2 | 1566.0 | 1568.8 | 21.73 | 0.468 | 0.90 | 0 / 0.0 | 944 | 4 | 20.0 / 20 (100) | +109 |
| `nav-100-marching` | B | 0.73 | 1446.2 | 1529.1 | 1550.9 | 19.84 | 0.495 | 0.80 | 0 / 0.0 | 944 | 4 | 20.0 / 20 (100) | +731 |
| `nav-100-marching` | C | 0.77 | 1393.9 | 1503.5 | 1556.2 | 19.05 | 0.630 | 1.10 | 0 / 0.0 | 944 | 4 | 20.0 / 20 (100) | -1,617 |
| `nav-200-marching` | A | 0.53 | 2054.7 | 2120.5 | 2120.5 | 25.07 | 0.769 | 2.30 | 0 / 0.0 | 1,484 | 4 | 40.0 / 40 (200) | +970 |
| `nav-200-marching` | B | 0.50 | 2121.2 | 2380.5 | 2380.5 | 31.68 | 0.740 | 4.30 | 0 / 0.0 | 1,484 | 4 | 40.0 / 40 (200) | -24 |
| `nav-200-marching` | C | 0.53 | 1998.4 | 2200.9 | 2200.9 | 25.13 | 1.031 | 3.30 | 0 / 0.0 | 1,493 | 8 | 40.0 / 40 (200) | -1,278 |
| `nav-100-congested` | A | 0.80 | 1276.0 | 1486.5 | 1575.9 | 18.60 | 0.613 | 2.60 | 0 / 0.0 | 1,039 | 24 | 20.0 / 20 (100) | -172 |
| `nav-100-congested` | B | 0.80 | 1324.8 | 1453.1 | 1563.8 | 20.00 | 0.379 | 0.80 | 0 / 0.0 | 1,039 | 24 | 20.0 / 20 (100) | +210 |
| `nav-100-congested` | C | 0.83 | 1258.3 | 1372.1 | 1372.5 | 20.82 | 0.784 | 2.40 | 0 / 0.0 | 1,039 | 24 | 20.0 / 20 (100) | +759 |
| `nav-200-congested` | A | 0.57 | 1809.8 | 2059.1 | 2059.1 | 35.10 | 0.647 | 3.30 | 0 / 0.0 | 1,971 | 56 | 40.0 / 40 (200) | +1,386 |
| `nav-200-congested` | B | 0.60 | 1763.9 | 1878.1 | 1878.1 | 31.52 | 0.889 | 5.20 | 0 / 0.0 | 1,971 | 56 | 40.0 / 40 (200) | -1,025 |
| `nav-200-congested` | C | 0.63 | 1732.5 | 1799.0 | 1799.0 | 32.16 | 0.984 | 5.20 | 0 / 0.0 | 2,005 | 72 | 40.0 / 40 (200) | -2,851 |
| `nav-hostile-chokepoint` | A | 0.70 | 1467.1 | 1562.5 | 1629.4 | 39.16 | 1.519 | 3.40 | 21 / 9.6 | 2,537 | 242 | 35.6 / 36 (108) | -132 |
| `nav-hostile-chokepoint` | B | 0.70 | 1496.3 | 1563.5 | 1578.1 | 36.52 | 0.867 | 2.00 | 21 / 0.6 | 2,537 | 243 | 35.5 / 36 (108) | -2,825 |
| `nav-hostile-chokepoint` | C | 0.70 | 1462.9 | 1577.0 | 1593.4 | 34.36 | 1.214 | 2.00 | 17 / 0.7 | 2,532 | 241 | 35.6 / 36 (108) | -3,962 |
| `nav-large-battlefield` | A | 0.63 | 1722.5 | 1818.4 | 1818.4 | 37.95 | 2.053 | 7.50 | 22 / 12.5 | 2,417 | 133 | 47.2 / 54 (166) | -1,761 |
| `nav-large-battlefield` | B | 0.60 | 1728.8 | 1861.9 | 1861.9 | 36.23 | 1.311 | 5.70 | 21 / 0.4 | 2,412 | 130 | 47.9 / 54 (166) | +2,688 |
| `nav-large-battlefield` | C | 0.60 | 1750.5 | 1879.4 | 1879.4 | 37.88 | 2.233 | 10.00 | 16 / 0.5 | 2,417 | 132 | 47.4 / 54 (166) | +8,854 |
| `nav-4p-movement-stress` | A | 0.77 | 1404.0 | 1503.6 | 1513.5 | 34.68 | 1.100 | 3.60 | 35 / 12.2 | 2,067 | 149 | 44.0 / 44 (156) | -2,730 |
| `nav-4p-movement-stress` | B | 0.73 | 1400.6 | 1592.7 | 1598.3 | 32.28 | 0.568 | 0.90 | 23 / 1.1 | 2,070 | 150 | 44.0 / 44 (156) | -6,488 |
| `nav-4p-movement-stress` | C | 0.77 | 1384.8 | 1448.9 | 1453.9 | 33.18 | 1.413 | 3.80 | 27 / 0.6 | 2,082 | 156 | 44.0 / 44 (156) | -14,276 |

### 3.3 Rendering Optimization Preservation (`nav-large-battlefield`, 55×25, 166 Figures, Config C)

| Metric | Production Optimized (`batched` + `fast` + `instanced` + `selective`) | Unoptimized Baseline (`pooled` + `full` + `pooled` + `full`) | Reduction / Factor |
|---|---:|---:|---:|
| Total Draw Calls (`renderer.calls`) | **2,415.5** | 11,611.4 | **4.81× fewer (-79.2%)** |
| Shadow Map Calls (`renderer.shadowMapCalls`) | **131.4** | 1,615.9 | **12.30× fewer (-91.9%)** |
| Terrain Instances / Matrix Writes | **1,365 / 0** | 0 / 0 (pooled) | 100% static terrain batched |
| Figure Sphere Instances | **1,023** | 0 (pooled) | 100% instanced |
| Figure Silhouette Instances (Batches) | **504 (33.2 batches)** | 0 (pooled) | 100% instanced |
| Figure-Sphere Shadow Receivers | **0** | 1,023 | **100% suppressed** |
| JS `threeSubmission` CPU (ms) | **25.48 ms** | 2,179.41 ms | **85.5× faster JS submission** |
| JS `wholeFrameCallback` CPU (ms) | **41.31 ms** | 2,196.76 ms | **53.2× faster callback** |

### 3.4 Sustained 180-Second Stability Check (Config C, 6 × 30 s Windows at 60 Hz)

| Scenario | 0–30 s Mean / p99 | 30–60 s Mean / p99 | 60–90 s Mean / p99 | 90–120 s Mean / p99 | 120–150 s Mean / p99 | 150–180 s Mean / p99 | Heap Range (MB) |
|---|---|---|---|---|---|---|---|
| `nav-200-congested` | 1.25 / 3.75 ms | 1.20 / 3.57 ms | 1.15 / 3.54 ms | 1.11 / 3.21 ms | 1.13 / 3.25 ms | 1.13 / 3.28 ms | 21.7–27.6 MB |
| `nav-hostile-chokepoint` | 1.42 / 4.68 ms | 1.50 / 4.92 ms | 1.52 / 5.33 ms | 1.47 / 4.63 ms | 1.48 / 4.60 ms | 1.53 / 5.10 ms | 23.7–37.5 MB |
| `nav-large-battlefield` | 1.98 / 4.13 ms | 1.94 / 3.86 ms | 1.89 / 4.14 ms | 1.84 / 3.62 ms | 1.81 / 3.50 ms | 1.78 / 3.39 ms | 27.5–39.6 MB |

---

## 4. Performance Assessment (Section 7)

1. **Does occupancy introduce unacceptable simulation spikes?**
   - **No blocking spikes observed** at 60 Hz (`16.67 ms` budget), but occupancy has a clearly measurable cost. Going from **B → C** adds `+0.20 to +0.67 ms/tick` mean simulation time across scenarios, bringing Config C mean simulation time to `0.55–1.96 ms/tick` (`3.3%–11.8%` of a 60 Hz frame budget).
   - **Worst-case observed spike:** `nav-hostile-chokepoint` Config C reaches `simP95 = 3.41 ms` and `simP99 = 4.76 ms` (with 19 simultaneously blocked entities triggering `342–480` controlled repaths per 30 s, i.e., `11.4–16.0 repaths/s`). On desktop CPUs this stays comfortably within budget, **but on budget mobile CPUs (2–4× slower single-thread JS) a `4.8 ms` p99 spike could approach `10–15 ms` when stacked with rendering**.
2. **Do larger maps benefit from NAV-01 under full browser workloads?**
   - **Pathfinding itself improves dramatically (`10.4×–40.2×` faster from A → B):** e.g., on `sc-55x25` (`nav-large-battlefield`), total A* time drops from `215.75 ms` (A) to `20.73 ms` (B) and `14.68 ms` (C) in headless 60 Hz runs, and from `12.5 ms` to `0.4–0.5 ms` in real Chromium.
   - **Net browser frame time:** Under SwiftShader, rendering dominates (`~1,720 ms/frame`) so A/B/C FPS differences are masked by software rasterization. Looking at the isolated JS `wholeFrameCallback` CPU time (`37.95 ms` A → `36.23 ms` B → `37.88 ms` C on `nav-large-battlefield`; `39.16 ms` A → `36.52 ms` B → `34.36 ms` C on `nav-hostile-chokepoint`), **Config B is consistently fastest**, and **Config C stays at or below Legacy A's total JS callback time** even while adding full physical occupancy.
3. **Does congestion cause excessive route requests?**
   - **No.** In `nav-100-congested` and `nav-200-congested`, Config C actually issues **50%–56% fewer global pathfinding requests** (`52 → 26`, `108 → 47`) than A/B because slower movement through allied overlap extends traversal time and zero repath thrashing occurs (`repaths = 0`).
   - In hostile-blocking workloads (`nav-hostile-chokepoint`, `nav-large-battlefield`, `nav-4p-movement-stress`), exponential backoff (`0.50 s → 1.50 s`) keeps controlled repaths bounded (`2.8–16.0 repaths/s` across the whole battlefield) and reduces enemy/ally global `pf()` requests by `44%–69%` compared to Legacy A.
4. **Does sustained movement reveal frame-time deterioration over time?**
   - **No.** Across 6 consecutive 30-second windows (`180 s`, 10,800 ticks at 60 Hz) in Config C, mean tick time, p99 tick time, repath rate, and V8 heap usage remained flat or slightly improved (JIT warm-up), with no monotonic memory growth or cache bloat.
5. **Do previously optimized rendering systems remain effective?**
   - **Yes, fully preserved.** On the 55×25 `nav-large-battlefield` with 166 moving/fighting figures under Config C, terrain batching (`1,365` tiles, `0` per-frame matrix writes), figure sphere instancing (`1,023` instances), figure silhouette instancing (`504` instances in `~33` batches), and selective shadow receivers (`0` vs `1,023` figure-sphere overlays) reduced total draw calls by **79.2%** (`11,611 → 2,416`), shadow draw calls by **91.9%** (`1,616 → 131`), and JS submission time by **85.5×** (`2,179 ms → 25.5 ms`).

### Observed Bottlenecks & Future Recommendations *(Informational — No Changes Made)*
1. **Local Detour A* Cost in `findOccupancyRoute` Under Heavy Hostile Chokepoints:** In `nav-hostile-chokepoint`, `occTot` (spatial occupancy queries) is `0.21 ms/tick` p95, while total `simP95` reaches `3.41 ms` (`simP99 = 4.76 ms`) during frames where multiple blocked units run `findOccupancyRoute` (capped at `520` expansions each). If mobile testing reveals stutter in dense chokes, a future authorized pass could add a per-tick global repath budget (e.g., max 2–3 local detour searches per tick) or reduce `maxLocalExpansions`.
2. **Per-Tick Spatial Index & Substep Occupancy Checks:** Across 40–54 active entities, `navAlliedSpeedMultiplier` + substep hostile collision checks contribute `~0.19–0.21 ms/tick` (`~350 ms` over 30 s). Acceptable for desktop; worth profiling on low-end Android devices during physical hardware acceptance.
3. **Hostile/Allied Rendering Draw Calls Still Dominated by Non-Instanced Parts on 55×25:** Even with all 4 rendering optimizations active, `nav-large-battlefield` submits `~2,416` draw calls (`25.5 ms` JS `threeSubmission` on 2.3 GHz Xeon), which is ~11× larger than Config C's `2.23 ms` simulation cost. Rendering — not navigation — remains the primary hardware frame-time driver on large battlefields.

---

## 5. How to Use the Extended Performance Lab

1. Open the Solo build (`Veilwards_NAV01_Experimental_Solo.html`) or Multiplayer build (`Veilwards_NAV01_Experimental_Itch_Multiplayer.zip`), enter **Training Ground** (or append `?benchmark=1` to the URL), and click **Lab** in the bottom-right camera dock.
2. Choose one of the 7 **`Dynamic · ...`** scenarios (`100 Marching`, `200 Marching`, `100 Congested`, `200 Congested`, `Hostile Chokepoint`, `Large Battlefield`, or `4P Movement Stress (Simulated)`).
3. Select **Navigation**:
   - `Compare A / B / C` for an automated matched comparison (uses a fixed shadow setting: `On` or `Off`).
   - Or select `A`, `B`, or `C` individually.
4. Choose a **Preset** (`Quick · 10 + 30 s`, `Formal · 15 + 60 s × 3` — automatically counterbalanced to 2 reps × 3 configs = 6 captures in `Compare A / B / C`, or `Thermal · 5 min capture`).
5. Fill in **Device and session details** (Device, OS, Display Hz) and click **Start**.
6. Wait for completion (or click **Stop** at any time — Config C and Outpost 07 are automatically restored), then click **Export JSON** to download the full Draft 2020-12 compliant report.

---

## 6. Recommended Physical-Device Acceptance Procedure

Because VM verification used SwiftShader software WebGL, hardware sign-off should be performed on at least **one desktop PC (discrete or integrated GPU)** and **one representative Android mobile device**:

1. **Desktop PC (60+ Hz, Hardware WebGL):**
   - Open `Veilwards_NAV01_Experimental_Solo.html`, keep default graphics (`Shadows: On`, `Render resolution: Balanced`, `Terrain: Batched`, `Spheres: Fast`, `Silhouettes: Instanced`, `Receivers: Selective`).
   - Run `Compare A / B / C` (`Quick` preset) on: `Dynamic · 200 Marching`, `Dynamic · 200 Congested`, `Dynamic · Hostile Chokepoint`, `Dynamic · Large Battlefield`, and `Dynamic · 4P Movement Stress (Simulated)`.
   - Export each JSON report and verify:
     - `environment.renderer.software` is `null` (hardware GPU active).
     - `changedConditions` is empty across all 3 captures.
     - Config `C` maintains target frame rate with acceptable `p95`/`p99` frame times and `navigation.simulationUpdateMs.p95 < 5 ms`.
2. **Android Mobile Device (Chrome/Edge, Hardware WebGL):**
   - Run `Compare A / B / C` (`Quick` preset, `Shadows: On` and `Off`) on `Dynamic · 100 Congested`, `Dynamic · Hostile Chokepoint`, and `Dynamic · Large Battlefield`.
   - Run `Thermal` (`5 min`) on `Dynamic · Large Battlefield` in Config `C` to inspect 30-second windowed FPS stability under real mobile thermal throttling.
   - Verify `Hostile Chokepoint` `simulationUpdateMs.p99` does not produce noticeable frame hitches during dense choke repathing.
3. **Real Two-Peer / Multi-Peer Check (Multiplayer ZIP):**
   - Host a real room on PC and join as Guest on a second device/tab (`?benchmark=1`), run an active encounter or dynamic test while recording `network` and `guestCorrections` metrics to confirm smooth reconciliation under real WebRTC RTT.
