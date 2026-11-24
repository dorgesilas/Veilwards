# VEILWARDS — OPT-04B Ordinary Terrain Batching

24 November 2026 · Optimization Foundations · Accepted for development integration

## Revisions and downloads

- Matched baseline `7ce4cc16129f9d19c77155488c10d15f685560c2`, verified at the development head before implementation. [Baseline source](https://github.com/dorgesilas/Veilwards/commit/7ce4cc16129f9d19c77155488c10d15f685560c2) · [OPT-04A investigation](https://github.com/dorgesilas/Veilwards/blob/4c42fb599a49c6491654d8da31f52a3c15f4cffb/VEILWARDS-OPT-04A-Bottleneck-Investigation.md)
- Candidate `12669a8467ee5d9358cfff36b2d9014c4209d43e`. Both build pairs were produced from clean checkouts and include the exact embedded source commit. [Candidate source](https://github.com/dorgesilas/Veilwards/commit/12669a8467ee5d9358cfff36b2d9014c4209d43e)

| Build | Solo HTML | Multiplayer ZIP |
|---|---|---|
| Accepted baseline | [Download](opt04b/builds/Veilwards-Baseline-7ce4cc16-Solo.html?raw=1) | [Download](opt04b/builds/Veilwards-Baseline-7ce4cc16-Multiplayer.zip?raw=1) |
| OPT-04B candidate | [Download](opt04b/builds/Veilwards-OPT-04B-12669a84-Solo.html?raw=1) | [Download](opt04b/builds/Veilwards-OPT-04B-12669a84-Multiplayer.zip?raw=1) |

[SHA-256 manifest](opt04b/builds/SHA256SUMS.txt)

## Implementation and rollback

The existing battlefield adapter supplies dimensions, height, raised classification and world coordinates to the terrain layout builder. The batch builder takes eligible descriptors, groups them by compatible checkerboard material and sizes each group from its tiles. Current map sizes are inputs at the adapter boundary. The batch code has no fixed capacity or dependency on Training or campaign layout. Raised or tall columns, fading scenery, ornaments and other incompatible geometry use the existing pooled path. The test exercised rectangular, empty, larger-than-current and same-size replacement layouts with different raised cells.

Each ground batch uses the existing baked geometry and material. Its matching receiver uses the same matrix attribute and the existing double-sided ShadowMaterial, render order, depth-write and polygon-offset behavior. Neither batch casts. Static tile matrices are initialized once per layout. Impact frames compare compression per tile and queue 16-float ranges only for changed matrices. A tile leaving compression is restored immediately, including the frame where the impact list clears. Hidden batches retain bounded capacity for quick toggles. Replacement detaches and disposes both meshes and the shared GPU attribute while retaining shared geometry and materials. [Terrain layout, batches and fallback](https://github.com/dorgesilas/Veilwards/blob/12669a8467ee5d9358cfff36b2d9014c4209d43e/src/engine/04_world_camera_and_rendering.part#L307) · [Existing materials and caster policy](https://github.com/dorgesilas/Veilwards/blob/12669a8467ee5d9358cfff36b2d9014c4209d43e/src/engine/01_scene_assets_and_unit_meshes.part#L46)

**Immediate rollback.** In Performance Lab choose **Ordinary terrain → Pooled** before starting a capture. For a live local diagnostic outside a capture, run `window.__VEILWARDS_DEV__.setTerrainBatching(false)` in the developer console. The next render uses the pooled path. Pass `true` to restore batching. For source rollback, use the matched baseline or revert the implementation commit on the candidate branch. The development branch and v4.46 release received no changes.

The Lab’s reference diagnostic supports each Fast/Full and shadows On/Off combination. Use Selective receivers on both Fast and Full to isolate sphere instancing. Full receivers require Full spheres. Legacy shadow diagnostics keep their existing individual Training constraints. JSON schema version 1 is retained. Capture settings export actual sphere, receiver, terrain and shadow modes. Renderer stats record logical ordinary tiles, active base/receiver instances, capacity and CPU matrix writes. Export filenames include a short source hash, with a dirty suffix when applicable. [Lab settings and capture setup](https://github.com/dorgesilas/Veilwards/blob/12669a8467ee5d9358cfff36b2d9014c4209d43e/src/engine/07d_benchmark_scenarios.part#L91) · [Logical receiver attribution](https://github.com/dorgesilas/Veilwards/blob/12669a8467ee5d9358cfff36b2d9014c4209d43e/src/engine/07c_benchmark_capture.part#L235)

## Verification methodology

The paired runs used Chromium 156 WebGL 2, ANGLE/SwiftShader, Three.js r180, 640 × 360 CSS and framebuffer at DPR 1, default camera, shadows On and selective sphere receivers. Each case started a fresh page. The harness used seed 593548 in a gameplay-only stream. Training cases used the Lab layouts. Empty Training cleared the roster and selection. Companions used the opening Lab fixture. Normal combat used the normal map and Companions roster with six enemies spawned at fixed positions through the existing spawn function. The baseline harness resolved legacy Reference to Fast during rendering so the sphere and shadow policies matched all scenarios. Candidate controls were selected through the new Lab API.

Deterministic runs stepped at 20 ms and instrumented the eleventh render. Three.js draw counters attributed ordinary base/receiver and main, shadow, outline mask and composite draws. Canvas snapshots were taken in the render task. Native-clock captures alternated baseline/candidate order by scenario, warmed up for 1.8 seconds and recorded for 4.5 seconds per build per scenario. Native callbacks can advance simulation differently. Render cadence measures submissions and SwiftShader shares CPU resources across rendering and browser work. Small samples, transient effects, backend stalls and GPU query discard can materially affect results. These runs establish a matched workload reduction and provide software timing observations. The Pixel 7 physical results are recorded below. Sustained thermal and live multiplayer acceptance remain open.

## Physical acceptance and development integration

The owner accepted OPT-04B on a physical **Pixel 7 / Tensor G2**. The first matched 200-figure comparison measured **23.767 rendered FPS** on the baseline and **58.533 rendered FPS** on OPT-04B.

The owner then isolated terrain batching within candidate runtime `12669a8467ee5d9358cfff36b2d9014c4209d43e`. Both runs used Training 200 Active, Quick, Sphere Fast, selective receivers, shadows on, and the same 931 × 523 framebuffer, camera, selection, and population.

| Metric | Pooled | Batched |
|---|---:|---:|
| Rendered FPS | 25.300 | 57.367 |
| Three.js submission | 29.144 ms | 8.821 ms |
| Whole callback | 36.218 ms | 15.193 ms |
| Render interval p95 | 49.0 ms | 23.6 ms |
| Render interval p99 | 52.1 ms | 28.6 ms |
| Mean draw calls | 3499.220 | 2650.191 |
| Mean triangles | 659185.520 | 659185.059 |
| Long tasks | 16 | 3 |

These owner-reported captures confirmed the physical improvement on Pixel 7 for this workload. Independent software verification also passed. The merge commit `d4f94e4869ef0ffbd9f92e23f13652d622703313` is the accepted development baseline. Its tree matches the reviewed PR head `a898bf39cf50ef80180e91a77a79c6eccf535651`, which differs from the tested candidate only in a browser test. [Merged PR](https://github.com/dorgesilas/Veilwards/pull/7) · [Integration commit](https://github.com/dorgesilas/Veilwards/commit/d4f94e4869ef0ffbd9f92e23f13652d622703313)

RTX 4060, Redmi Pad Pro, sustained Android thermal, and live multiplayer acceptance are deferred to consolidated optimization acceptance. Official release v4.46 remains unchanged.

## Consolidated physical acceptance sequence

1. Save and open each Solo HTML in a browser with WebGL 2 and access to the pinned Three.js CDN. For Multiplayer, extract and serve the ZIP over HTTP locally, or upload it to an owner-controlled private HTTPS test page. The live transport also needs its normal signaling and network dependencies.
2. On the Snapdragon 7s Gen 2 tablet and RTX 4060 desktop, start with one paired Quick capture per build at Training 100 Active, then 200 Active. Keep orientation, viewport, framebuffer, device refresh, camera, selection and shadows identical. Set baseline legacy **Selective figure-sphere receiver suppression** and shadows On. Set candidate **Reference rendering** diagnostic, **Fast** spheres, mode-default receivers and **Batched** terrain, shadows On. Alternate order when repeating. Record device, browser, power, initial temperature and report filenames.
3. Compare submissions, callback cadence, render interval p95/p99, CPU stage times, triangles and per-pass calls. Record GPU timings where exposed and use a separate trace or display observation for physical presentation. Then extend to Formal repetitions, normal combat, five-minute Android thermal and private live host/guest acceptance as needed. Preserve desktop visual quality and pacing and evaluate the approximately 30 rendered FPS Android target on-device.

## Results

### Deterministic draws and triangles

| Scenario | Logical tiles and receivers each | Ordinary base + receiver | Main | Shadow | Mask | Composite | Total | Saved | Triangles each |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Empty Training | 285 | 285 + 570 → 2 + 4 | 855 → 6 | 0 | 0 | 0 | 855 → 6 | 849 | 10260 |
| Training 50 Idle | 285 | 285 + 570 → 2 + 4 | 1356 → 507 | 151 | 20 | 1 | 1528 → 679 | 849 | 175342 |
| Training 100 Active | 285 | 285 + 570 → 2 + 4 | 1913 → 1064 | 322 | 20 | 1 | 2256 → 1407 | 849 | 337694 |
| Training 200 Active | 285 | 285 + 570 → 2 + 4 | 2973 → 2124 | 642 | 20 | 1 | 3636 → 2787 | 849 | 661374 |
| Companions opening | 259 | 259 + 518 → 2 + 4 | 2136 → 1365 | 242 | 20 | 1 | 2399 → 1628 | 771 | 104228 |
| Normal combat | 259 | 259 + 518 → 2 + 4 | 2242 → 1471 | 266 | 20 | 1 | 2529 → 1758 | 771 | 123736 |

Training batches hold exactly 285 matrices across two materials (18,240 bytes) and the normal map holds 259 (16,576 bytes). Receiver batches share these matrices. After initialization the standing fixtures need zero matrix writes. The browser test separately verified zero writes when holding a static or identical compressed pose and writes when recovering. No ordinary-tile depth draws were introduced.

### Native-clock observations

| Scenario | Build | Callbacks/s | Renders | Submits/s | p95 ms | p99 ms | Prep ms | Three.js ms | Shadow ms | Callback ms | Draws | Main | Depth | Triangles | GPU ms (n) | Terrain instances | Capacity | Matrix writes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Empty Training | baseline | 4.667 | 21 | 4.667 | 345.8 | 406.4 | 1.119 | 47.705 | 0.186 | 50.786 | 855 | 855 | 0 | 10260 | 154.656 (7) | — | — | — |
| Empty Training | candidate | 6.667 | 30 | 6.667 | 277.7 | 361.9 | 0.223 | 1.623 | 0.473 | 2.25 | 6 | 6 | 0 | 10260 | 130.112 (8) | 285 | 285 | 0 |
| Training 50 Idle | baseline | 2.667 | 12 | 2.667 | 501.6 | 501.6 | 2.833 | 40.158 | 4.05 | 45.55 | 1528 | 1356 | 151 | 175342 | 339.215 (5) | — | — | — |
| Training 50 Idle | candidate | 2.222 | 10 | 2.222 | 531.2 | 531.2 | 2.07 | 7.32 | 4.4 | 13.38 | 679 | 507 | 151 | 175342 | 324.011 (4) | 285 | 285 | 0 |
| Training 100 Active | baseline | 2 | 9 | 2 | 717.8 | 717.8 | 8.867 | 48.778 | 2.311 | 61.511 | 2184 | 1859 | 304 | 336542 | 460.699 (6) | — | — | — |
| Training 100 Active | candidate | 2 | 9 | 2 | 705.7 | 705.7 | 3.511 | 6.178 | 1.044 | 12.889 | 1335 | 1010 | 304 | 336542 | 499.658 (6) | 285 | 285 | 0 |
| Training 200 Active | baseline | 1.111 | 5 | 1.111 | 1195.4 | 1195.4 | 7.78 | 57.92 | 2.66 | 71.68 | 3484 | 2859 | 604 | 658942 | 821.971 (4) | — | — | — |
| Training 200 Active | candidate | 1.333 | 6 | 1.333 | 1017.1 | 1017.1 | 7.6 | 23.25 | 4.433 | 40.85 | 2635 | 2010 | 604 | 658942 | 819.824 (3) | 285 | 285 | 0 |
| Companions opening | baseline | 2.889 | 13 | 2.889 | 402.5 | 402.5 | 3.277 | 53.662 | 1.9 | 59.992 | 2398.692 | 2135.846 | 241.846 | 104228 | 297.477 (5) | — | — | — |
| Companions opening | candidate | 2.889 | 13 | 2.889 | 431.8 | 431.8 | 4.915 | 18.623 | 1.338 | 29 | 1627.692 | 1364.846 | 241.846 | 104228 | 292.163 (5) | 259 | 259 | 0 |
| Normal combat | baseline | 2.444 | 11 | 2.444 | 422.3 | 422.3 | 3.818 | 66.509 | 5.164 | 73.664 | 2516.364 | 2232.455 | 262.909 | 121055.273 | 338.578 (5) | — | — | — |
| Normal combat | candidate | 2.222 | 10 | 2.222 | 636.8 | 636.8 | 3.56 | 33.68 | 1.72 | 45.51 | 1746.1 | 1462 | 263.1 | 121424 | 364.118 (5) | 259 | 259 | 0 |

Per-frame means are shown for CPU, draws, triangles, instances and writes. The Three.js stage includes shadow CPU time. A dash indicates the accepted build lacks that terrain-specific counter. Each capture is a software observation with a short time window and sparse samples. [Fixed capture JSON](opt04b/evidence/fixed.json) · [Native capture JSON](opt04b/evidence/wall.json)

### Matched visual evidence

Each image pair uses the same camera, layout and render state. Pixel metrics compare the maximum absolute RGB channel difference at each pixel in the 640 × 360 gameplay canvas. DOM and Canvas 2D overlays are outside the image metric. Mouse and touch selection were checked independently in the browser.

| Condition | Matched images | Pixels changed | Pixels >8 | Max channel Δ | Mean per-pixel max Δ |
| --- | --- | --- | --- | --- | --- |
| Empty Training | [Baseline](opt04b/evidence/empty-baseline.png) · [Candidate](opt04b/evidence/empty-candidate.png) | 3 | 0 | 1 | 1e-05 |
| Training 50 Idle | [Baseline](opt04b/evidence/training-50-idle-baseline.png) · [Candidate](opt04b/evidence/training-50-idle-candidate.png) | 3 | 0 | 1 | 1e-05 |
| Training 100 Active | [Baseline](opt04b/evidence/training-100-active-baseline.png) · [Candidate](opt04b/evidence/training-100-active-candidate.png) | 3 | 0 | 1 | 1e-05 |
| Training 200 Active | [Baseline](opt04b/evidence/training-200-active-baseline.png) · [Candidate](opt04b/evidence/training-200-active-candidate.png) | 2 | 0 | 1 | 1e-05 |
| Companions opening | [Baseline](opt04b/evidence/companion-ai-baseline.png) · [Candidate](opt04b/evidence/companion-ai-candidate.png) | 4 | 0 | 2 | 2e-05 |
| Normal combat | [Baseline](opt04b/evidence/encounter-active-baseline.png) · [Candidate](opt04b/evidence/encounter-active-candidate.png) | 4 | 0 | 2 | 2e-05 |
| empty | [Pooled](opt04b/evidence/lifecycle/empty-pooled.png) · [Batched](opt04b/evidence/lifecycle/empty-batched.png) | 3 | 0 | 1 | 1e-05 |
| full | [Pooled](opt04b/evidence/lifecycle/full-pooled.png) · [Batched](opt04b/evidence/lifecycle/full-batched.png) | 3 | 0 | 2 | 2e-05 |
| normal | [Pooled](opt04b/evidence/lifecycle/normal-pooled.png) · [Batched](opt04b/evidence/lifecycle/normal-batched.png) | 4 | 0 | 2 | 2e-05 |
| recovered | [Pooled](opt04b/evidence/lifecycle/recovered-pooled.png) · [Batched](opt04b/evidence/lifecycle/recovered-batched.png) | 3 | 0 | 1 | 1e-05 |
| ripple-held | [Pooled](opt04b/evidence/lifecycle/ripple-held-pooled.png) · [Batched](opt04b/evidence/lifecycle/ripple-held-batched.png) | 3 | 0 | 1 | 1e-05 |
| ripple | [Pooled](opt04b/evidence/lifecycle/ripple-pooled.png) · [Batched](opt04b/evidence/lifecycle/ripple-batched.png) | 3 | 0 | 1 | 1e-05 |
| rotated-panned-zoomed | [Pooled](opt04b/evidence/lifecycle/rotated-panned-zoomed-pooled.png) · [Batched](opt04b/evidence/lifecycle/rotated-panned-zoomed-batched.png) | 3 | 0 | 2 | 2e-05 |
| shadows-off | [Pooled](opt04b/evidence/lifecycle/shadows-off-pooled.png) · [Batched](opt04b/evidence/lifecycle/shadows-off-batched.png) | 3 | 0 | 2 | 2e-05 |
| shadows-restored | [Pooled](opt04b/evidence/lifecycle/shadows-restored-pooled.png) · [Batched](opt04b/evidence/lifecycle/shadows-restored-batched.png) | 3 | 0 | 2 | 2e-05 |
| still | [Pooled](opt04b/evidence/lifecycle/still-pooled.png) · [Batched](opt04b/evidence/lifecycle/still-batched.png) | 3 | 0 | 1 | 1e-05 |
| training-reset | [Pooled](opt04b/evidence/lifecycle/training-reset-pooled.png) · [Batched](opt04b/evidence/lifecycle/training-reset-batched.png) | 3 | 0 | 1 | 1e-05 |

These comparisons cover the tested poses and effects. Small isolated differences can arise from Float32 instance transforms and changed submission order. Multi-device driver behavior and extended play remain part of consolidated acceptance.

### Interpretation and remaining risks

The main draw difference exactly follows the eligible tile count. Training saves 849 because 285 tiles previously submitted 855 draws. Normal-map fixtures contain 259 eligible tiles, yielding 771 saved draws. Fixed captures matched shadow-map and outline submissions and all triangles. On the native clock, Three.js submission wall time fell in all six pairs. The 200 Active software run changed from 57.92 to 23.25 ms and Companions from 53.66 to 18.62 ms. Render cadence rose in two pairs, tied in two and declined in two. Normal combat advanced slightly differently between native windows, so its averaged draw and triangle counts differ. The fixed comparison isolates the terrain reduction. Separate GPU execution samples vary, as expected for a short software run.

During impacts the batch still tests candidate tile compression across the supplied ordinary layout. It avoids rewriting unchanged matrices. Very large future maps may warrant spatial filtering or different culling granularity after profiling. Scene sort order also changes when receivers are grouped. The tested canvas pairs differ by at most two levels of any RGB channel, with at most four changed pixels in a pair. Physical behavior on the RTX 4060 and Redmi Pad Pro, sustained Android thermal behavior, and live multiplayer remain open.

Run the matched harness with `node tools/opt-04b-lab.mjs BASELINE_CHECKOUT CANDIDATE_CHECKOUT fixed OUTPUT_DIR` or use `wall` for native-clock captures. Build both checkouts first and make Playwright Core and Three.js r180 available. `THREE_BUILD_DIR` can point to the pinned Three.js build directory. The independent lifecycle test is `node --test tests/terrain-batching.browser.mjs`.

### Regression and packaging results

- `python3 verify.py` passed **1,028 gameplay regressions**, **18 benchmark tests**, both seeded gameplay differentials in the regression suite, and the Batch 1 numerical comparison. [Verification log](opt04b/evidence/verify.tap)
- Chromium passed **11 existing browser cases** with the OPT-03C baseline comparison enabled, plus the new terrain lifecycle test. The legacy outline instrumentation was updated to include visible standalone terrain receiver batches alongside pooled receiver children. That follow-up is test-only, at `a898bf39cf50ef80180e91a77a79c6eccf535651`, with the same runtime source tree as the delivered candidate. The existing host/guest browser test exercises game snapshots through its local transport fixture. [Existing browser log](opt04b/evidence/outline-recovery.log) · [Terrain browser log](opt04b/evidence/terrain-batching.log)
- The normal build generated Solo and Multiplayer artifacts for each revision. Both multiplayer archives passed ZIP integrity checks, contained the expected three members, embedded the declared clean source revision and contained identical transport bytes. The candidate Recovery Kit also built, verified and passed ZIP integrity. The candidate does not touch the network protocol implementation. [Build hashes](opt04b/builds/SHA256SUMS.txt)
