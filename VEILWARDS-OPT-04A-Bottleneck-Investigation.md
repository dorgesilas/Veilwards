# VEILWARDS — OPT-04A Remaining Rendering Bottleneck Investigation

24 November 2026 · Optimization Foundations · Read-only investigation with disposable diagnostics

## Decision and revision

**Assign ordinary terrain batching to OPT-04B.** Batch opaque checkerboard tiles and their existing shadow receivers. The prototype removed **849 submissions in Training 200 Active** and **771 in the normal-map opening**, preserved submitted triangles, and produced only small pixel differences. It addresses a fixed cost at every population. Body, head, hat and cape instancing is the strongest large-battle follow-up.

The investigated development branch was verified before and after OPT-04A at `7ce4cc16129f9d19c77155488c10d15f685560c2`. The Android candidate `5fb7a7cd53e9c779948cdcf4d46862a3f708f0a6` has the identical tree `7cbd67ab7f51860e1d977361e48b0634d05274de`. Experiment changes were confined to served HTML in a disposable clone. The development baseline, OPT-03E scheduler work and official v4.46 release were outside the change scope. [Integration commit](https://github.com/dorgesilas/Veilwards/commit/7ce4cc16129f9d19c77155488c10d15f685560c2) · [Android candidate](https://github.com/dorgesilas/Veilwards/commit/5fb7a7cd53e9c779948cdcf4d46862a3f708f0a6)

## Owner-supplied physical evidence

Desktop RTX 4060, Training 200 Active, selective rendering, shadows enabled, 1685 × 948, approximately 60 Hz callback cadence.

| Metric | OPT-03B | OPT-03C |
|---|---:|---:|
| Render FPS | 57.57 | 59.97 |
| Render interval p95 / p99, ms | 20.2 / 22.5 | 16.9 / 17.9 |
| Draw calls/frame | 6,369 | 3,502 |
| Three.js CPU submission, ms | 13.93 | 9.76 |
| GPU execution mean, ms | 12.31 | 5.55 |

Earlier physical desktop captures also showed CPU submission savings. GPU timer gains varied between captures and require repetition.

Android Snapdragon 7s Gen 2 / Adreno 710, 1872 × 1052 framebuffer, render ratio 1.6, 1024² shadow map.

| Metric | 100 Active Fast On | 200 Active Fast On | 200 Active Reference Off |
|---|---:|---:|---:|
| Render FPS | 30.93 | 24.67 | 38.97 |
| Render interval p95 / p99, ms | 35.5 / 37.9 | 45.0 / 48.3 | 30.3 / 31.8 |
| Three.js CPU submission, ms | 26.31 | 31.55 | 15.34 |
| Scene preparation, ms | 3.21 | 5.28 | 6.42 |
| Whole callback CPU, ms | 31.04 | 38.85 | 24.09 |
| Draw calls/frame | 2,192 | 3,499 | 3,748 |

Each Android condition was one 30-second Quick capture. All finished without a browser crash. Simulation averaged below 0.35 ms. Android lacked `EXT_disjoint_timer_query_webgl2`. Reference Off also disabled sphere instancing, so the observed 16.21 ms Three.js difference combines several changes. Reference On, paired baseline captures, thermal testing and live multiplayer acceptance remained pending. Render submissions measure browser rendering activity. Physical display presentation requires separate verification.

## Findings

### Draw workload and scaling

The fixed Training 200 frame had 38 allied detachments with 190 allied figures, plus 10 enemy dummies. There were **3,636** submissions with an early combat-effect burst and **3,484** without the burst. The detailed inventories below retain the pass, logical object and instance counts, and triangles. A transparent double-sided receiver is one logical mesh and two submissions. An instanced mesh submits many logical parts together. At Training 200, 1,438 spheres fit into four facing batches, each drawn in the main and shadow passes. Their eight calls still submit 345,120 triangles across the two passes.

| Contributor | Logical workload | Main | Shadow | Outline |
|---|---|---:|---:|---:|
| Ground | 285 tiles | 285 | 0 | 0 |
| Ground receivers | 285 overlays | 570 | 0 | 0 |
| Body, head and hat | 200 each. Capes were absent in Training | 600 | 600 | 0 |
| Attachments | 200 each of shoulder, skirt band and chest trim, plus 114 banner parts | 714 | 0 | 0 |
| Equipment | Swords, hilts, grips, spear tips and shafts. Equipment spheres belong to the sphere row | 590 | 0 | 0 |
| Sphere batches | 1,438 instances | 4 | 4 | 0 |
| Health bars | Two meshes per detachment or dummy | 96 | 0 | 0 |
| Combat effects | 38 cones, one receiver and one depth draw each | 114 | 38 | 0 |
| Selection | 20 mask parts and one composite | 0 | 0 | 21 |
| Total | | 2,973 | 642 | 21 |

Ground contributed 855 of 855 draws on the empty board, 855 of 1,528 at 50 Idle, and 855 of 2,256 at 100 Active. The normal-map Companions opening had 26 figures and 2,399 draws, of which terrain contributed 1,081 base, 792 receiver and 156 shadow draws. The 156 depth draws came from 26 tall casters using grouped materials. Raised and fading terrain is conditional on the map and viewer. Figure geometry and equipment scale with population and class mix. Health bars scale with detachments and enemy count. Effects vary from frame to frame. Selection scales with locally selected figures. Canvas 2D paths, labels, rings and many strikes add CPU work outside the WebGL count. [Terrain submission](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/04_world_camera_and_rendering.part#L285-L357) · [Figure and weapon parts](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/04_world_camera_and_rendering.part#L363-L444) · [Health bars and figure lifecycle](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/04_world_camera_and_rendering.part#L569-L603) · [Canvas effects](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/04_world_camera_and_rendering.part#L947-L1016)

### Resolution

Renderer boot applies `min(devicePixelRatio, 1.6)` across devices. Coarse pointer affects the 1024² versus 2048² map and the outline mask factor independently. Lowering WebGL DPR changes neither the CSS viewport nor its camera aspect, mouse and touch coordinates, tile picking, DOM HUD or separate Canvas 2D resolution. At all four settings the scripted CSS projection and tile pick of (3, 4) matched, and the FX buffer was 1872 × 1053. The 3D health bars and outline composite share the drawable. The outline mask follows drawable size and a fixed texel kernel, so verify line weight and sharpness at lower settings.

| Render ratio | Framebuffer | Pixels saved vs 1.6 | Coarse outline mask |
|---|---|---:|---|
| 1.6 | 1872 × 1052 | — | 1311 × 737 |
| 1.4 | 1638 × 921 | 23% | 1147 × 645 |
| 1.2 | 1404 × 789 | 44% | 983 × 553 |
| 1.0 | 1170 × 658 | 61% | 819 × 461 |

All four ratios had identical fixed counts and triangles. Native software timings showed no repeatable submission saving. Fixed, reversible choices are a low-cost supplement for GPU fill and thermals, with 1.6 preserved as the high-quality choice. Test 1.2 and 1.0 first and keep 1.4 as an intermediate option if visual quality warrants it. Consider adaptive resolution only after fixed profiles establish a device benefit. [Renderer policy](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/01_scene_assets_and_unit_meshes.part#L12-L41) · [Sizing and projection](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/04_world_camera_and_rendering.part#L90-L131) · [Touch and picking](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/05_ui_input_and_screen_flow.part#L223-L248) · [Outline passes](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/01_scene_assets_and_unit_meshes.part#L384-L416)

### Shadows and CPU submission

One directional BasicShadowMap updates each main render, mixing static scenery and dynamic figures. Legacy hand-projected terrain shadows are retired. The same opaque geometry can be repeated in a depth pass, and transparent receivers repeat geometry in the main pass over the baked paint. Shoulders and most small weapons skip casting already. Generic cone classification includes combat cones and some equipment cones. With 600 body/head/hat depth draws in the fixed Training frame, silhouette instancing preserves those casts while reducing submissions. A shared static/dynamic map complicates caching. Any future caster culling must account for off-camera objects casting into view. The freeze probe produced visibly stale shadows. The half-map probe retained coverage and produced coarser edges with mixed software timings. Global shadow removal carries a substantial style cost.

The live local policy already permits sphere instancing with shadows off. The Lab couples the selective variant to instancing and requires shadows on for rendering diagnostics. Isolated software fixed-frame comparisons were Reference On **9,380**, Reference Off **3,782**, Fast On **3,636**, and Fast Off **2,348**. Fast On → Off removed 642 depth and 646 receiver draws. A receiver-only switch retained casters and removed 646 main draws. Give the Lab independent controls for sphere mode and shadows and record effective settings. To isolate instancing from receiver suppression, compare instanced and ordinary submissions with sphere receivers suppressed on both sides. Keep the existing user-facing modes available.

On physical Android, 100 → 200 Active increased draws about 60%, Three.js wall time about 20%, scene preparation 3.21 → 5.28 ms and the whole callback 31.04 → 38.85 ms. Fixed ground work, different pass and material costs, plus possible queue or driver synchronization can all contribute. Two points cannot identify the fixed time or partition CPU from GPU cost. The software 1.2 and single-pass receiver tests included individual stalls of roughly 1.6–1.9 seconds and illustrate the attribution limit. The owner’s desktop result supports draw reduction as a useful lever. The Android gap to a 33.3 ms frame budget makes it worth testing on-device, without linear extrapolation from call count.

Preparation clears pool-use tracking, sets geometry, transforms, materials and visibility, and hides unused slots up to the high-water mark. Three.js then updates matrices even for retained hidden nodes, with later render traversals skipping invisible branches. Current sphere writers compose every matrix and write all active colors each render, about 109,288 bytes in the active upload prefix at 200 figures. The existing OPT-03C fixed run retained up to 8,704 slots, about 646 KiB for CPU arrays and corresponding GPU attribute capacity before overhead. Static ground matrices are a better reuse opportunity. Later profiling can check dirty-range updates for stable transforms and colors, high-water pool cleanup, duplicate caster accounting, the per-frame camera projection and FX transform refresh, palette blending, and the temporary enemy/squad array. Normal-map camera occlusion scans are skipped in Training and need separate profiling. Keep authoritative simulation outside this assignment. [Cast and receiver rules](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/01_scene_assets_and_unit_meshes.part#L418-L505) · [Sphere attributes](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/01_scene_assets_and_unit_meshes.part#L237-L320) · [Render and CPU stage boundaries](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/04_world_camera_and_rendering.part#L1017-L1098) · [Lab variant validation](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/src/engine/07d_benchmark_scenarios.part#L198-L231) · [Earlier OPT-03C verification](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/docs/opt-03c-figure-sphere-instancing.md#L48-L106)

## Diagnostic methodology and visual results

Chromium 156, ANGLE/SwiftShader WebGL 2, Three.js r180, Playwright Core, 1170 × 658 CSS viewport, browser DPR 2, coarse pointer, fixed default camera, and one local selection for Training population cases. A fresh page was prepared per case. The empty control cleared the Training units and selection. The seed was 593548 and gameplay random draws were decoupled from renderer UUID allocation. The fixed probe stepped callbacks at 20 ms with a priming render and an instrumented inventory render at 220 ms, using Three.js counter deltas around `renderBufferDirect` and shadow-pass attribution. It checked total calls and GL errors. Fixed-step timing fields reflect the synthetic clock and have no timing meaning. The same screen-space captures were compared at CSS screenshot size.

Native-clock Lab experiments used 1.9 seconds warmup and 5.8 seconds capture, two runs with reverse order for the main matrix and one for the normal-map and combined treatments. Across the main matrix there were 3–5 game renders per capture. The software GPU timer was deliberately disabled to match the Android measurement boundary. Native timings measure wall time including software backend or driver waits. Real callbacks can advance different amounts of simulation, so transient effects differ between native samples. The existing benchmark test passed. The prototype did not extend the Lab logical caster/receiver telemetry for the new batches. The fixed inventories and pass draw counters are the basis for the stated savings.

| Treatment and exact modification | Fixed draws | Visual evidence and dependency |
|---|---:|---|
| Fast On control | 3,636 | [Training baseline](opt04a-evidence/veilwards-opt04-base.png) |
| Ground batch by checkerboard color, two opaque batches and two double-sided receiver batches sharing active matrices | 2,787 | 18 of 769,860 pixels changed, maximum 5 levels in an RGB channel. Same 661,374 triangles. Preserve tile compression and receiver blend state. [Training ground batch](opt04a-evidence/veilwards-opt04-terrainBatch.png) |
| Same ground treatment for ordinary tiles on the normal map, raised groups on existing path | 1,628 from 2,399 | 19 pixels at one level each, same 104,228 triangles. Check more camera poses and fading transitions. [Normal control](opt04a-evidence/veilwards-opt04-normal.png) · [Normal ground batch](opt04a-evidence/veilwards-opt04-normalTerrain.png) |
| Bodies, heads, hats and capes use neutral painted material, instance RGB and one batch per baked geometry/facing. Preserve cast policy and the ordinary outline path | 2,460 | Three pixels changed by one level, and triangles matched. Four batches per populated shape per pass at this pose. Test all orientations, classes and lifecycle transitions. [Figure batch](opt04a-evidence/veilwards-opt04-figureBatch.png) |
| Both batching treatments | 1,611 | 21 pixels changed, maximum 5 levels. Same 661,374 triangles. One native timing capture. [Combined](opt04a-evidence/veilwards-opt04-combined.png) |
| Change `renderer.setPixelRatio` while holding other graphics settings fixed | 3,636 at 1.4, 1.2 and 1.0 | Fine geometry and outlines changed. FX size and tested ground coordinates matched. [1.4](opt04a-evidence/veilwards-opt04-dpr14.png) · [1.2](opt04a-evidence/veilwards-opt04-dpr12.png) · [1.0](opt04a-evidence/veilwards-opt04-dpr10.png) |
| Global shadows off with Fast held constant | 2,348 | Cast shading disappeared. [Shadows off](opt04a-evidence/veilwards-opt04-shadowOff.png) |
| Use the Lab receiver suppression policy with Fast retained and casters enabled | 2,990 | Receiver shading disappeared. [Receivers off](opt04a-evidence/veilwards-opt04-receiversOff.png) |
| Resize and recreate shadow map at 512² using the Lab helper, same light coverage | 3,636 | Coarser edges. [Half map](opt04a-evidence/veilwards-opt04-shadowHalf.png) |
| Set `sun.shadow.autoUpdate=false`, allow one update with `needsUpdate` | 2,994 | Moving figures and cached shadows diverged. [Frozen map](opt04a-evidence/veilwards-opt04-shadowFreeze.png) |
| Set `shadowInk.forceSinglePass=true` | 3,313 | 6,257 pixels changed, maximum 59 levels. Both native runs stalled. [Single receiver pass](opt04a-evidence/veilwards-opt04-shadowSingle.png) |

The detailed fixed inventories and native capture tables follow. Raw JSON and the disposable harness are in [the evidence directory](opt04a-evidence/). The harness retains its original disposable-checkout paths as provenance. [Lab guide](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/docs/benchmarking.md) · [Existing harness](https://github.com/dorgesilas/Veilwards/blob/7ce4cc16129f9d19c77155488c10d15f685560c2/tools/opt-03b-lab.mjs#L18-L94)

## Ranked opportunities

| Rank | Assignment | Impact and evidence | Cost and correctness risk | Visual cost and fallback |
|---|---|---|---|---|
| 1 | Batch ordinary ground and receivers | Large fixed reduction in both maps. Software submission improved in both Training repeats | Small–medium. Handle tile compression, blend order, map lifecycle and receiver toggles | No intended style change. Keep pooled fallback |
| 2 | Instance opaque figure silhouettes | 1,176 fewer submissions at 200, split equally across main and depth. Smaller shadow CPU timings in both runs | Medium. Validate mixed classes, tint, animation, flash, depth order and instance lifecycle | No intended style change. Retain pooled or family-specific fallback |
| 3 | Fixed render resolution | Measured pixel reduction. Device timing and thermal impact open | Small. Validate touch and layout in both orientations and check outline weight | Softer 3D edges. Keep 1.6/high |
| 4 | Batch equipment, skirts, shoulders and banners, then inspect cone casting | Population-scaled source inventory. Shared opaque shapes are good candidates | Medium. Compare class silhouettes and preserve flash, tint and effect lifetimes | Keep appearance per mesh family. Disable individual treatments if needed |
| 5 | Review shadow budget, selective casting and caching | Source-supported. Map size/cadence probes had visual costs and mixed software timings | Small for size choice, larger for static/dynamic caching and light-space culling | Keep current map quality and full updates available |

Caching unchanged camera and pool state is a secondary profiling opportunity. Removing the entire shadow system or adopting a shared-material shader rewrite carries more visual and integration cost than the measured batching work.

## Recommended OPT-04B scope and acceptance

Batch ordinary opaque checkerboard tiles by material and use matching receiver batches with shared transforms and lifetime management. Cache static matrices and update visually compressed tiles, restoring them after an impact ends. Keep raised and fading scenery on the pooled path. Preserve palette, gaps, receive/cast behavior, shadow style and world/input coordinates. Add the independent Lab sphere-mode control for matched comparisons and ensure the report attributes new batch draws and logical objects correctly. Keep an immediate pooled fallback.

Accept the draw-count change at **855 → 6** for Training ground and receivers and approximately **770 fewer** in the normal-map opening. Compare visual output and triangle counts against the pooled fallback. Exercise camera rotation and zoom, ripples and recovery, normal/Training transitions, selection and touch picking, and shadow/Fast/Full switches. Follow-up figure batching should verify tint, hit flash, animation, death/respawn, buffer growth and selection silhouettes in mixed rosters. Gameplay, balance, networking and the frame scheduler are outside the implementation assignment.

Measure repeated matched baseline and candidate runs on Snapdragon 7s Gen 2 and RTX 4060 with Sphere Fast, shadows on, fixed framebuffer, camera and selection. Include Training 100/200 Active and a normal battle. Record render submission FPS, p95/p99 intervals, callback and stage CPU times, pass counts, and GPU timing where exposed. Log power and thermal conditions and verify presentation separately with browser or hardware traces. Add Android Reference On and matched Fast On/Off, independent DPR comparisons, a five-minute Thermal preset run and live host/guest acceptance. The objectives are roughly 30 rendered FPS on Android and 60 on desktop with existing desktop quality and pacing preserved. They remain physical verification targets.

## Complete diagnostic tables

### Native-clock Lab captures

| Case | Repeat | Renders | Submits/s | Mean draws | Prep ms | Three.js ms | Shadow ms | Outline ms | Canvas FX ms | Callback ms | Sim ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| base | 1 | 3 | 0.517 | 3484 | 7.833 | 58.067 | 3.033 | 0.267 | 0.767 | 70.567 | 0.9 |
| terrainBatch | 1 | 4 | 0.69 | 2635 | 7 | 22.9 | 2.95 | 0.25 | 0.85 | 34.9 | 1.475 |
| figureBatch | 1 | 4 | 0.69 | 2308 | 10.875 | 51.2 | 0.4 | 0.325 | 1.35 | 68.125 | 0.85 |
| dpr10 | 1 | 4 | 0.69 | 3484 | 8.1 | 72 | 10.625 | 0.425 | 1.725 | 87.675 | 1.25 |
| dpr12 | 1 | 4 | 0.69 | 3484 | 4.8 | 463.225 | 1.75 | 0.375 | 1.175 | 473.175 | 0.675 |
| dpr14 | 1 | 4 | 0.69 | 3522 | 14.675 | 66.225 | 2.625 | 1.325 | 8.65 | 94.075 | 0.55 |
| shadowOff | 1 | 5 | 0.862 | 2310 | 7.52 | 14.36 | 0 | 0.62 | 1.44 | 28.44 | 1.06 |
| shadowHalf | 1 | 3 | 0.517 | 3484 | 8.233 | 91.533 | 2.633 | 0.333 | 1.367 | 107.433 | 0.733 |
| shadowFreeze | 1 | 4 | 0.69 | 2880 | 13.75 | 64.675 | 0.075 | 0.525 | 1.4 | 101.075 | 1.325 |
| shadowSingle | 1 | 4 | 0.69 | 3199 | 8.525 | 950.425 | 5.975 | 0.475 | 1.425 | 974.1 | 1 |
| receiversOff | 1 | 5 | 0.862 | 2914 | 12.8 | 39.92 | 2.82 | 0.3 | 1.76 | 59.06 | 1.44 |
| receiversOff | 2 | 5 | 0.862 | 2914 | 18.98 | 30.48 | 3.42 | 0.68 | 2.16 | 57 | 1.7 |
| shadowSingle | 2 | 4 | 0.69 | 3199 | 7.65 | 970.425 | 5.475 | 0.3 | 1.075 | 983.2 | 1.325 |
| shadowFreeze | 2 | 3 | 0.517 | 2880 | 12.833 | 97.667 | 0.033 | 0.533 | 2.067 | 133.767 | 0.733 |
| shadowHalf | 2 | 3 | 0.517 | 3484 | 16.233 | 45 | 5.833 | 0.433 | 1.233 | 77.267 | 0.7 |
| shadowOff | 2 | 5 | 0.862 | 2310 | 6.88 | 14.42 | 0 | 0.42 | 0.84 | 28.64 | 1.04 |
| dpr14 | 2 | 4 | 0.69 | 3522 | 22.225 | 65.2 | 3.675 | 0.35 | 3.275 | 104.4 | 2.175 |
| dpr12 | 2 | 4 | 0.69 | 3522 | 12.5 | 84.4 | 2.9 | 0.5 | 2.075 | 104.35 | 0.775 |
| dpr10 | 2 | 4 | 0.69 | 3484 | 8.45 | 66.425 | 4.2 | 8.3 | 1.15 | 89.6 | 0.8 |
| figureBatch | 2 | 3 | 0.517 | 2308 | 13.733 | 61.133 | 0.533 | 0.467 | 1.633 | 84.233 | 2.933 |
| terrainBatch | 2 | 4 | 0.69 | 2635 | 22 | 32.975 | 4.05 | 0.5 | 1.675 | 61.7 | 0.825 |
| base | 2 | 3 | 0.517 | 3484 | 8.967 | 72.1 | 4 | 0.367 | 1.433 | 88.1 | 1.667 |
| normal | 1 | 5 | 0.862 | 2398.2 | 7.6 | 49.08 | 1.48 | 0.34 | 0.66 | 64.05 | 0.65 |
| normalTerrain | 1 | 6 | 1.034 | 1627.333 | 5.617 | 41.433 | 1.4 | 0.333 | 1.333 | 51.733 | 0.667 |
| combined | 1 | 4 | 0.69 | 1459 | 7.55 | 14.225 | 0.425 | 0.475 | 1.025 | 29.15 | 2.3 |

### Fixed-frame inventories

Objects count unique submitted objects in each pass/category. Instances count logical parts drawn within those objects. An ordinary mesh contributes zero to the Instances column. Triangle counts include repeated submissions.

#### base

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **3,636 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **3,636** | | | **661,374** |

#### empty

0 allied figures in 0 detachments, 0 enemy figures, 0 effect cones. **855 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| **Total** | | **855** | | | **10,260** |

#### idle50

40 allied figures in 8 detachments, 10 enemy figures, 0 effect cones. **1,528 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 24 | 24 | 0 | 288 |
| main | figure body | 50 | 50 | 0 | 7,000 |
| main | figure chest trim | 50 | 50 | 0 | 600 |
| main | figure hat | 50 | 50 | 0 | 14,400 |
| main | figure head | 50 | 50 | 0 | 8,000 |
| main | figure shoulder | 50 | 50 | 0 | 7,000 |
| main | figure skirt band | 50 | 50 | 0 | 4,200 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 1 | 1 | 358 | 42,960 |
| main | figure sword blade | 40 | 40 | 0 | 1,920 |
| main | health bars | 36 | 36 | 0 | 432 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 40 | 40 | 0 | 480 |
| main | vanguard hilt | 40 | 40 | 0 | 480 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | figure body | 50 | 50 | 0 | 7,000 |
| shadow | figure hat | 50 | 50 | 0 | 14,400 |
| shadow | figure head | 50 | 50 | 0 | 8,000 |
| shadow | figure sphere instances | 1 | 1 | 358 | 42,960 |
| **Total** | | **1,528** | | | **175,342** |

#### active100

90 allied figures in 18 detachments, 10 enemy figures, 18 effect cones. **2,256 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 54 | 54 | 0 | 648 |
| main | combat effect cones | 18 | 18 | 0 | 288 |
| main | combat effect cones receiver | 36 | 18 | 0 | 576 |
| main | figure body | 100 | 100 | 0 | 14,000 |
| main | figure chest trim | 100 | 100 | 0 | 1,200 |
| main | figure hat | 100 | 100 | 0 | 28,800 |
| main | figure head | 100 | 100 | 0 | 16,000 |
| main | figure shoulder | 100 | 100 | 0 | 14,000 |
| main | figure skirt band | 100 | 100 | 0 | 8,400 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 718 | 86,160 |
| main | figure sword blade | 90 | 90 | 0 | 4,320 |
| main | health bars | 56 | 56 | 0 | 672 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 90 | 90 | 0 | 1,080 |
| main | vanguard hilt | 90 | 90 | 0 | 1,080 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 18 | 18 | 0 | 288 |
| shadow | figure body | 100 | 100 | 0 | 14,000 |
| shadow | figure hat | 100 | 100 | 0 | 28,800 |
| shadow | figure head | 100 | 100 | 0 | 16,000 |
| shadow | figure sphere instances | 4 | 4 | 718 | 86,160 |
| **Total** | | **2,256** | | | **337,694** |

#### normal

26 allied figures in 6 detachments, 0 enemy figures, 0 effect cones. **2,399 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 12 | 12 | 0 | 144 |
| main | figure body | 26 | 26 | 0 | 3,640 |
| main | figure cape | 2 | 2 | 0 | 280 |
| main | figure chest trim | 26 | 26 | 0 | 312 |
| main | figure hat | 26 | 26 | 0 | 7,488 |
| main | figure head | 26 | 26 | 0 | 4,160 |
| main | figure shoulder | 26 | 26 | 0 | 3,640 |
| main | figure skirt band | 26 | 26 | 0 | 2,184 |
| main | figure spear tip | 15 | 15 | 0 | 1,800 |
| main | figure sphere instances | 4 | 4 | 186 | 22,320 |
| main | figure sword blade | 11 | 11 | 0 | 528 |
| main | health bars | 12 | 12 | 0 | 144 |
| main | lancer shaft | 15 | 15 | 0 | 180 |
| main | other cube | 5 | 5 | 0 | 60 |
| main | other sphere | 2 | 2 | 0 | 240 |
| main | other sphere receiver | 4 | 2 | 0 | 480 |
| main | scenery | 1 | 1 | 0 | 2 |
| main | scenery crystal | 2 | 2 | 0 | 24 |
| main | terrain | 1,081 | 396 | 0 | 4,752 |
| main | terrain receiver | 792 | 396 | 0 | 9,504 |
| main | vanguard grip | 11 | 11 | 0 | 132 |
| main | vanguard hilt | 11 | 11 | 0 | 132 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | figure body | 26 | 26 | 0 | 3,640 |
| shadow | figure cape | 2 | 2 | 0 | 280 |
| shadow | figure hat | 26 | 26 | 0 | 7,488 |
| shadow | figure head | 26 | 26 | 0 | 4,160 |
| shadow | figure sphere instances | 4 | 4 | 186 | 22,320 |
| shadow | other sphere | 2 | 2 | 0 | 240 |
| shadow | terrain | 156 | 26 | 0 | 312 |
| **Total** | | **2,399** | | | **104,228** |

#### dpr14

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **3,636 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **3,636** | | | **661,374** |

#### dpr12

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **3,636 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **3,636** | | | **661,374** |

#### dpr10

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **3,636 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **3,636** | | | **661,374** |

#### shadowOff

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **2,348 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| **Total** | | **2,348** | | | **362,550** |

#### referenceOn

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **9,380 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere | 1,438 | 1,438 | 0 | 172,560 |
| main | figure sphere receiver | 2,876 | 1,438 | 0 | 345,120 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere | 1,438 | 1,438 | 0 | 172,560 |
| **Total** | | **9,380** | | | **1,006,494** |

#### referenceOff

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **3,782 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere | 1,438 | 1,438 | 0 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| **Total** | | **3,782** | | | **362,550** |

#### shadowHalf

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **3,636 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **3,636** | | | **661,374** |

#### terrainBatch

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **2,787 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 2 | 2 | 285 | 3,420 |
| main | terrain receiver | 4 | 2 | 285 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **2,787** | | | **661,374** |

#### figureBatch

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **2,460 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 4 | 4 | 200 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 4 | 4 | 200 | 57,600 |
| main | figure head | 4 | 4 | 200 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 4 | 4 | 200 | 28,000 |
| shadow | figure hat | 4 | 4 | 200 | 57,600 |
| shadow | figure head | 4 | 4 | 200 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **2,460** | | | **661,374** |

#### shadowFreeze

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **2,994 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 570 | 285 | 0 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| **Total** | | **2,994** | | | **370,606** |

#### normalTerrain

26 allied figures in 6 detachments, 0 enemy figures, 0 effect cones. **1,628 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 12 | 12 | 0 | 144 |
| main | figure body | 26 | 26 | 0 | 3,640 |
| main | figure cape | 2 | 2 | 0 | 280 |
| main | figure chest trim | 26 | 26 | 0 | 312 |
| main | figure hat | 26 | 26 | 0 | 7,488 |
| main | figure head | 26 | 26 | 0 | 4,160 |
| main | figure shoulder | 26 | 26 | 0 | 3,640 |
| main | figure skirt band | 26 | 26 | 0 | 2,184 |
| main | figure spear tip | 15 | 15 | 0 | 1,800 |
| main | figure sphere instances | 4 | 4 | 186 | 22,320 |
| main | figure sword blade | 11 | 11 | 0 | 528 |
| main | health bars | 12 | 12 | 0 | 144 |
| main | lancer shaft | 15 | 15 | 0 | 180 |
| main | other cube | 5 | 5 | 0 | 60 |
| main | other sphere | 2 | 2 | 0 | 240 |
| main | other sphere receiver | 4 | 2 | 0 | 480 |
| main | scenery | 1 | 1 | 0 | 2 |
| main | scenery crystal | 2 | 2 | 0 | 24 |
| main | terrain | 824 | 139 | 259 | 4,752 |
| main | terrain receiver | 278 | 139 | 259 | 9,504 |
| main | vanguard grip | 11 | 11 | 0 | 132 |
| main | vanguard hilt | 11 | 11 | 0 | 132 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | figure body | 26 | 26 | 0 | 3,640 |
| shadow | figure cape | 2 | 2 | 0 | 280 |
| shadow | figure hat | 26 | 26 | 0 | 7,488 |
| shadow | figure head | 26 | 26 | 0 | 4,160 |
| shadow | figure sphere instances | 4 | 4 | 186 | 22,320 |
| shadow | other sphere | 2 | 2 | 0 | 240 |
| shadow | terrain | 156 | 26 | 0 | 312 |
| **Total** | | **1,628** | | | **104,228** |

#### shadowSingle

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **3,313 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 38 | 38 | 0 | 608 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | terrain receiver | 285 | 285 | 0 | 3,420 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **3,313** | | | **657,346** |

#### receiversOff

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **2,990 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | figure body | 200 | 200 | 0 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 200 | 200 | 0 | 57,600 |
| main | figure head | 200 | 200 | 0 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 285 | 285 | 0 | 3,420 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 200 | 200 | 0 | 28,000 |
| shadow | figure hat | 200 | 200 | 0 | 57,600 |
| shadow | figure head | 200 | 200 | 0 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **2,990** | | | **653,318** |

#### combined

190 allied figures in 38 detachments, 10 enemy figures, 38 effect cones. **1,611 draws.**

| Pass | Category | Draws | Objects | Instances | Triangles |
|---|---|---:|---:|---:|---:|
| composite | quad | 1 | 1 | 0 | 2 |
| main | banner parts | 114 | 114 | 0 | 1,368 |
| main | combat effect cones | 38 | 38 | 0 | 608 |
| main | combat effect cones receiver | 76 | 38 | 0 | 1,216 |
| main | figure body | 4 | 4 | 200 | 28,000 |
| main | figure chest trim | 200 | 200 | 0 | 2,400 |
| main | figure hat | 4 | 4 | 200 | 57,600 |
| main | figure head | 4 | 4 | 200 | 32,000 |
| main | figure shoulder | 200 | 200 | 0 | 28,000 |
| main | figure skirt band | 200 | 200 | 0 | 16,800 |
| main | figure spear tip | 10 | 10 | 0 | 1,200 |
| main | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| main | figure sword blade | 190 | 190 | 0 | 9,120 |
| main | health bars | 96 | 96 | 0 | 1,152 |
| main | lancer shaft | 10 | 10 | 0 | 120 |
| main | terrain | 2 | 2 | 285 | 3,420 |
| main | terrain receiver | 4 | 2 | 285 | 6,840 |
| main | vanguard grip | 190 | 190 | 0 | 2,280 |
| main | vanguard hilt | 190 | 190 | 0 | 2,280 |
| mask | body | 5 | 5 | 0 | 700 |
| mask | hat | 5 | 5 | 0 | 1,440 |
| mask | head | 5 | 5 | 0 | 800 |
| mask | shoulder | 5 | 5 | 0 | 700 |
| shadow | combat effect cones | 38 | 38 | 0 | 608 |
| shadow | figure body | 4 | 4 | 200 | 28,000 |
| shadow | figure hat | 4 | 4 | 200 | 57,600 |
| shadow | figure head | 4 | 4 | 200 | 32,000 |
| shadow | figure sphere instances | 4 | 4 | 1,438 | 172,560 |
| **Total** | | **1,611** | | | **661,374** |
