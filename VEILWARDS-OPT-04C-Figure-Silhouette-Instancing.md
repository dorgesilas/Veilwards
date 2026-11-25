# VEILWARDS — OPT-04C Opaque Figure Silhouette Instancing

25 November 2026 · Optimization Foundations · Accepted for development integration

## Independent verification and integration

**PASS — development integration.** Independent verification found no integration blockers for candidate `181c03956dfb7906bdcabdf6a1f15fba19b9dda2` and reviewed PR head `6e9b15a9aab374bdd55330fe10dc96fd4128d9fb`. The accepted development baseline is now `7c0f4e088f3aa1da973dd46db03ea5db7129aae8`. The merge has the prior accepted baseline and reviewed PR head as its parents, and its tree is identical to the reviewed head. The only change between the delivered candidate and the reviewed head is a browser-test adjustment. [Merged PR #8](https://github.com/dorgesilas/Veilwards/pull/8) · [Integration commit](https://github.com/dorgesilas/Veilwards/commit/7c0f4e088f3aa1da973dd46db03ea5db7129aae8)

- The isolated Training 200 edge pixel is a non-blocking MSAA rasterization difference. The matched logical geometry, transforms, colors, and triangle counts were preserved.
- Companions opening software timing remains inconclusive and is non-blocking. The deterministic draw reduction held, and the short SwiftShader measurements leave the physical performance impact open.
- The original published Recovery Kit archive digest remains unverified. A freshly rebuilt kit passed ZIP integrity and internal checksum verification. This validates the rebuilt kit.

Physical OPT-04C performance, RTX 4060, Redmi Pad Pro, sustained Android thermal behavior, and live multiplayer acceptance remain deferred to consolidated acceptance.

## Revisions and playable builds

The development head was verified at `d4f94e4869ef0ffbd9f92e23f13652d622703313` before implementation. It contains OPT-03C sphere instancing and OPT-04B terrain batching. The candidate runtime is `181c03956dfb7906bdcabdf6a1f15fba19b9dda2`. Both build pairs embed their clean source commit. [Accepted baseline](https://github.com/dorgesilas/Veilwards/commit/d4f94e4869ef0ffbd9f92e23f13652d622703313) · [Candidate runtime](https://github.com/dorgesilas/Veilwards/commit/181c03956dfb7906bdcabdf6a1f15fba19b9dda2) · [OPT-04A investigation](https://github.com/dorgesilas/Veilwards/blob/4c42fb599a49c6491654d8da31f52a3c15f4cffb/VEILWARDS-OPT-04A-Bottleneck-Investigation.md) · [OPT-04B acceptance](https://github.com/dorgesilas/Veilwards/blob/5c2c0cf816d42f79238d8e987f6ce963bba64e01/VEILWARDS-OPT-04B-Terrain-Batching.md)

| Build | Solo HTML | Multiplayer ZIP |
|---|---|---|
| Accepted baseline | [GitHub file and download](opt04c/builds/Veilwards-Baseline-d4f94e48-Solo.html) | [GitHub file and download](opt04c/builds/Veilwards-Baseline-d4f94e48-Multiplayer.zip) |
| OPT-04C candidate | [GitHub file and download](opt04c/builds/Veilwards-OPT-04C-181c0395-Solo.html) | [GitHub file and download](opt04c/builds/Veilwards-OPT-04C-181c0395-Multiplayer.zip) |

Open the GitHub file while signed in and use its download action. The Solo build is playable locally in a browser with WebGL 2 and access to the pinned Three.js CDN. The Multiplayer ZIP is suitable for a private test deployment or a local HTTP server, with the usual signaling dependencies. [Build checksums](opt04c/builds/SHA256SUMS.txt)

## Runtime and rollback

Only the existing baked opaque body, head, hat or helmet, and hero cape shapes are eligible. The normal part emitter still resolves animation, position, rotation, scale, tint, and flash. The GPU writer uses the cached geometry for the corresponding baked facing and writes one matrix and one linear RGB color per active part. The neutral white painted material multiplies that linear RGB by the existing baked vertex colors. Different resolved colors share a compatible batch. Materials with different behavior, unregistered shapes, transparent parts, and reflected or degenerate transforms stay pooled. The existing finite transform guard rejects NaN and infinity. Main-scene and depth submissions use the same instances. The caster policy stays tied to the existing global shadow switch and the same four eligible shape families. The selection mask remains separate and receives the original geometry and transforms through the existing outline path. [Baked geometry and batch writer](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/src/engine/01_scene_assets_and_unit_meshes.part#L239-L369) · [Eligibility and fallback](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/src/engine/01_scene_assets_and_unit_meshes.part#L468-L541) · [Figure appearance and outline](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/src/engine/04_world_camera_and_rendering.part#L457-L488)

Each frame starts with empty active prefixes. It rewrites both attributes before submitting the active prefix, so dead, retired or removed figures leave no stale instance. Capacity starts at 32 entries per occupied baked geometry and doubles as needed. The first GPU use allocates the full buffer. Steady rendering uploads only the active prefix. Up to 16 facing variants per eligible shape can retain their high-water capacity while figures remain on the field. Growth disposes the replaced instance buffers. Switching to pooled mode or rendering an empty silhouette population releases the silhouette batches and their instance buffers. Shared baked geometry and the neutral painted material remain cached. The previous sphere and terrain policies remain independently selectable. The renderer has no per-unit batch ownership. [Frame lifecycle](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/src/engine/01_scene_assets_and_unit_meshes.part#L326-L369) · [Pass and logical caster attribution](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/src/engine/04_world_camera_and_rendering.part#L1149-L1206)

In Performance Lab choose **Figure silhouettes → Pooled** or **Instanced**. It is independent of sphere mode, terrain mode, receiver policy, and shadows. The capture exports `settings.figureSilhouetteMode`, preserves schema version 1, and keeps short-hash filenames. Existing renderer fields still describe logical caster counts and actual per-pass draw counts. Additive fields expose logical silhouette instances, active batches, retained capacity, matrix/color writes, and estimated bytes submitted to WebGL attributes. The estimate counts 76 bytes per matrix/RGB entry, using capacity on first allocation and the active count for updates. Driver transfer behavior is implementation-dependent. Outside a capture, `window.__VEILWARDS_DEV__.setFigureSilhouetteInstancing(false)` restores pooled silhouettes on the next frame. Pass `true` to re-enable batching. [Lab setup and export](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/src/engine/07d_benchmark_scenarios.part#L91-L104) · [Lab comparison and UI](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/src/engine/07d_benchmark_scenarios.part#L411-L444)

## Visual department coordination

Read-only inspection verified `experiment/visual-showcase-01` at `8ea26860280a2fbfc782522db2d804e32193291b`, based on the same accepted OPT-04B commit. Its changes include Color Suite slots with separate baked `painted` and lit `matte` materials. Its extended `soldier(..., visuals, squadId, archetype)` resolves per-part appearance in `part` and passes it into `draw`. It also changes `render(capture,presentation)` and adds showcase-specific Lab behavior. [Showcase head](https://github.com/dorgesilas/Veilwards/commit/8ea26860280a2fbfc782522db2d804e32193291b) · [Color Suite slots](https://github.com/dorgesilas/Veilwards/blob/8ea26860280a2fbfc782522db2d804e32193291b/src/showcase/color-suite.part#L58-L96) · [Showcase renderer](https://github.com/dorgesilas/Veilwards/blob/8ea26860280a2fbfc782522db2d804e32193291b/src/engine/04_world_camera_and_rendering.part#L455)

The integration boundary is `draw(shape,x,y,z,sx,sy,sz,color,rot,paintUnit,opacity)` and, after validating eligibility, `drawFigureSilhouetteInstance(shape,x,y,z,sx,sy,sz,linearColor,rot)`. The accepted renderer supplies a resolved CSS color and obtains the linear value from its pooled painted material. A future approved integration can pass a slot's already-linear `painted.color` to the batch writer after checking the complete baked opaque material behavior. Keep the visual branch's pooled material-slot handling for matte or other material behavior. A replacement geometry needs a stable shape descriptor and its own baked cache identity. The explicit allow-list is the opt-in point for compatible silhouette replacements. Keep independently resolved per-part colors and flashes on the visual side, and do not add palette IDs to the batch key. Keep banners and weapon design out of these batches.

Expect overlapping edits at `draw` eligibility and material resolution, the sphere color writer, the `render` call to `startDraw`, and Lab configuration and telemetry. A future reconciliation should preserve the showcase presentation and palette paths while composing the independent silhouette toggle. The visual branch and its assets were not changed or imported.

## Reproduction and evidence scope

Captures used Chromium 156 WebGL 2, ANGLE/SwiftShader, Three.js r180, 640 × 360 pixels at DPR 1, default camera, one local selection, Sphere Fast with selective receivers, terrain Batched, shadows On, and independent seeded gameplay randomness. Training used the Lab presets. Companions used its opening setup. Normal combat added six seeded enemies to the normal map using the existing spawn function. The synthetic mixed case recruited all current rendered classes and the hero, regiment and lone archetypes across four owners, added three enemy kinds, and covered all 16 baked body facings. It remained paused for stable comparison. The lifecycle fixture also changed camera rotation and zoom, gait/turn offsets, attack pulse and flash, selection, casualty and restoration states, resurrection, respawn, retirement, recruitment and shadow mode.

Fixed comparisons sampled the eleventh callback at 20 ms steps. Each capture inventoried actual renderer submissions, the triangle count, baked geometry fingerprints, and each silhouette's resolved Float32 matrix, linear RGB, cast state, and opacity. Readbacks compare the 3D canvas at matching state. Browser tests also built a two-color synthetic batch, exercised 32 → 64 → 128 capacity, measured active attribute upload ranges at three remaining instances, and observed buffer deletion and fallback. Native Lab runs warmed for 1.8 seconds and captured 4.5 seconds per build, alternating order between scenarios. They report software-backend wall time, render cadence, and GPU query timings where available. Changes in simulation progression can affect native active combat. Neither timing series estimates physical Android FPS. [Reproduction harness](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/tools/opt-04c-lab.mjs) · [Lifecycle assertions](https://github.com/dorgesilas/Veilwards/blob/181c03956dfb7906bdcabdf6a1f15fba19b9dda2/tests/silhouette-instancing.browser.mjs)

## Physical acceptance

During consolidated acceptance on the target devices, use the candidate's own **Pooled / Instanced** silhouette comparison under **Fast / selective receivers / Batched terrain / shadows on**. Match framebuffer, camera, selection and refresh settings. Start with paired Training 200 Active Quick captures and inspect render intervals, submission time, actual draws, triangles, and representative mixed-class visuals. Use a longer thermal capture and a live host/guest check during consolidated acceptance. OPT-04B's Pixel 7 result is prior evidence. OPT-04C physical behavior, RTX 4060 and Redmi Pad Pro consolidated checks, sustained Android thermal behavior, and live multiplayer remain pending. Official v4.46 remains unchanged.

## Matched deterministic results

| Scene | Total draws | Main draws | Shadow draws | Silhouette main | Silhouette shadow | Triangles each | Logical parts | Active batches | Capacity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Training 50 Idle | 679 → 385 | 507 → 360 | 151 → 4 | 150 → 3 | 150 → 3 | 175,342 | 150 | 3 | 192 |
| Training 100 Active | 1,407 → 831 | 1,064 → 776 | 322 → 34 | 300 → 12 | 300 → 12 | 337,694 | 300 | 12 | 1728 |
| Training 200 Active | 2,787 → 1,611 | 2,124 → 1,536 | 642 → 54 | 600 → 12 | 600 → 12 | 661,374 | 600 | 12 | 3264 |
| Companions opening | 1,628 → 1,496 | 1,365 → 1,299 | 242 → 176 | 80 → 14 | 80 → 14 | 104,228 | 80 | 14 | 480 |
| Normal combat | 1,758 → 1,614 | 1,471 → 1,399 | 266 → 194 | 98 → 26 | 98 → 26 | 123,736 | 98 | 26 | 1248 |
| Mixed classes and owners | 1,072 → 736 | 788 → 620 | 262 → 94 | 224 → 56 | 224 → 56 | 243,314 | 224 | 56 | 1792 |

Logical casters, mesh triangles, selection masks and outline composites were preserved in the fixed samples. The difference in main/shadow submissions was fully attributable to eligible silhouettes. [Fixed captures and per-family inventory](opt04c/evidence/fixed.json)

## Native-clock SwiftShader observations

| Scene | Build | Callbacks/s | Renders | Renders/s | p95 ms | p99 ms | Prep ms | Three.js ms | Shadow ms | Callback ms | Draws | Main | Shadow | Triangles | GPU mean ms (n) | Parts | Capacity | Matrix writes | RGB writes | Upload B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Training 50 Idle | baseline | 3.333 | 15 | 3.333 | 383.6 | 383.6 | 3.793 | 4.053 | 0.753 | 9.96 | 679 | 507 | 151 | 175342 | 233.467 (6) | — | — | — | — | — |
| Training 50 Idle | candidate | 2.889 | 13 | 2.889 | 568.3 | 568.3 | 1.746 | 4.692 | 0.262 | 8.854 | 385 | 360 | 4 | 175342 | 282.226 (5) | 150 | 192 | 150 | 150 | 11400 |
| Training 100 Active | baseline | 2.222 | 10 | 2.222 | 679.6 | 679.6 | 3.35 | 6.01 | 1.15 | 14.7 | 1335 | 1010 | 304 | 336542 | 386.134 (5) | — | — | — | — | — |
| Training 100 Active | candidate | 2.222 | 10 | 2.222 | 711.3 | 711.3 | 7.17 | 5.12 | 0.39 | 15.39 | 759 | 722 | 16 | 336542 | 402.247 (5) | 300 | 864 | 300 | 300 | 22800 |
| Training 200 Active | baseline | 1.556 | 7 | 1.556 | 814.5 | 814.5 | 10.871 | 18.314 | 2.429 | 39.757 | 2635 | 2010 | 604 | 658942 | 655.717 (4) | — | — | — | — | — |
| Training 200 Active | candidate | 1.556 | 7 | 1.556 | 793.9 | 793.9 | 10.886 | 8.414 | 0.386 | 23.329 | 1459 | 1422 | 16 | 658942 | 644.894 (4) | 600 | 1344 | 600 | 600 | 45600 |
| Companions opening | baseline | 3.778 | 17 | 3.778 | 352.9 | 352.9 | 1.859 | 19.488 | 1.1 | 26.859 | 1627.765 | 1364.882 | 241.882 | 104228 | 234.249 (7) | — | — | — | — | — |
| Companions opening | candidate | 3.333 | 15 | 3.333 | 388.2 | 388.2 | 5.753 | 32.773 | 0.647 | 41.067 | 1494 | 1298 | 175 | 104228 | 266.715 (6) | 80 | 1026.133 | 80 | 80 | 10781.867 |
| Normal combat | baseline | 3.556 | 16 | 3.556 | 378.3 | 378.3 | 1.75 | 20.406 | 0.888 | 26.944 | 1742.125 | 1459.188 | 261.938 | 120464 | 254.258 (6) | — | — | — | — | — |
| Normal combat | candidate | 3.333 | 15 | 3.333 | 359.4 | 359.4 | 1.74 | 22.007 | 0.533 | 26.573 | 1598.4 | 1386.8 | 190.6 | 119825.6 | 246.305 (7) | 94.4 | 1668.267 | 94.4 | 94.4 | 8527.2 |
| Mixed classes and owners | baseline | 3.111 | 14 | 3.111 | 382.7 | 382.7 | 2.279 | 12.821 | 1.257 | 18.586 | 1072 | 788 | 262 | 243314 | 304.01 (6) | — | — | — | — | — |
| Mixed classes and owners | candidate | 3.111 | 14 | 3.111 | 383.8 | 383.8 | 2.521 | 9.493 | 0.65 | 15.6 | 736 | 620 | 94 | 243314 | 297.803 (6) | 224 | 1792 | 224 | 224 | 17024 |

Three.js wall time includes the shadow submission measurement. The dash means the baseline has no equivalent silhouette-specific statistic. Intervals time browser render submission. SwiftShader may move time across stages, and short windows can advance simulation differently. Treat timings as observations and use the deterministic comparisons for workload acceptance. [Native captures](opt04c/evidence/wall.json)

## Visual comparisons

Each row compares the maximum absolute difference across RGB channels per pixel in the 3D canvas. Pairs cover shadow modes, mixed-class tint and flash, outlines, movement and attack poses, and removal and restoration. DOM and vector overlays are outside the screenshot metric. Camera, outline counts and selection state are checked separately.

| Scene | Matched files | Changed pixels | Pixels >2 | Max RGB delta |
| --- | --- | --- | --- | --- |
| Training 50 Idle | [Baseline](opt04c/evidence/training-50-idle-baseline.png) · [Candidate](opt04c/evidence/training-50-idle-candidate.png) | 0 | 0 | 0 |
| Training 100 Active | [Baseline](opt04c/evidence/training-100-active-baseline.png) · [Candidate](opt04c/evidence/training-100-active-candidate.png) | 0 | 0 | 0 |
| Training 200 Active | [Baseline](opt04c/evidence/training-200-active-baseline.png) · [Candidate](opt04c/evidence/training-200-active-candidate.png) | 1 | 1 | 43 |
| Companions opening | [Baseline](opt04c/evidence/companion-ai-baseline.png) · [Candidate](opt04c/evidence/companion-ai-candidate.png) | 0 | 0 | 0 |
| Normal combat | [Baseline](opt04c/evidence/encounter-active-baseline.png) · [Candidate](opt04c/evidence/encounter-active-candidate.png) | 1 | 0 | 1 |
| Mixed classes and owners | [Baseline](opt04c/evidence/mixed-baseline.png) · [Candidate](opt04c/evidence/mixed-candidate.png) | 1 | 0 | 2 |
| attack-recovered | [Baseline](opt04c/evidence/lifecycle/attack-recovered-baseline.png) · [Candidate](opt04c/evidence/lifecycle/attack-recovered-candidate.png) | 0 | 0 | 0 |
| casualties | [Baseline](opt04c/evidence/lifecycle/casualties-baseline.png) · [Candidate](opt04c/evidence/lifecycle/casualties-candidate.png) | 0 | 0 | 0 |
| cleared | [Baseline](opt04c/evidence/lifecycle/cleared-baseline.png) · [Candidate](opt04c/evidence/lifecycle/cleared-candidate.png) | 0 | 0 | 0 |
| mixed | [Baseline](opt04c/evidence/lifecycle/mixed-baseline.png) · [Candidate](opt04c/evidence/lifecycle/mixed-candidate.png) | 1 | 0 | 2 |
| moving-attacking-flash | [Baseline](opt04c/evidence/lifecycle/moving-attacking-flash-baseline.png) · [Candidate](opt04c/evidence/lifecycle/moving-attacking-flash-candidate.png) | 0 | 0 | 0 |
| normal-map-replacement | [Baseline](opt04c/evidence/lifecycle/normal-map-replacement-baseline.png) · [Candidate](opt04c/evidence/lifecycle/normal-map-replacement-candidate.png) | 0 | 0 | 0 |
| recruited | [Baseline](opt04c/evidence/lifecycle/recruited-baseline.png) · [Candidate](opt04c/evidence/lifecycle/recruited-candidate.png) | 0 | 0 | 0 |
| respawned | [Baseline](opt04c/evidence/lifecycle/respawned-baseline.png) · [Candidate](opt04c/evidence/lifecycle/respawned-candidate.png) | 0 | 0 | 0 |
| resurrected | [Baseline](opt04c/evidence/lifecycle/resurrected-baseline.png) · [Candidate](opt04c/evidence/lifecycle/resurrected-candidate.png) | 0 | 0 | 0 |
| retired | [Baseline](opt04c/evidence/lifecycle/retired-baseline.png) · [Candidate](opt04c/evidence/lifecycle/retired-candidate.png) | 0 | 0 | 0 |
| shadows-off | [Baseline](opt04c/evidence/lifecycle/shadows-off-baseline.png) · [Candidate](opt04c/evidence/lifecycle/shadows-off-candidate.png) | 0 | 0 | 0 |
| unselected | [Baseline](opt04c/evidence/lifecycle/unselected-baseline.png) · [Candidate](opt04c/evidence/lifecycle/unselected-candidate.png) | 1 | 0 | 2 |

The results permit small channel-level rounding where reordering and Float32 instance attributes change rasterization. They do not establish parity on every physical GPU. The suitability of matte cloth and future mesh replacements is an opt-in integration decision.

## Interpretation and remaining risks

Training 200 Active saves 588 silhouette submissions in each of the main and shadow passes. The total reduction is 1,176 draws, reaching the OPT-04A reference of 1,611 with terrain and sphere batching enabled. The mixed fixture saves 336 total draws with four part families, four owners and all 16 body facings. The fixed pose used 56 active batches, illustrating how diverse facings and a smaller number of parts per batch reduce the savings. The exact number depends on the scene. The candidate reduces driver submissions while keeping the triangle workload.

The native Training 200 Active pair showed Three.js wall time **18.314 → 8.414 ms**, shadow submission **2.429 → 0.386 ms**, and whole callback **39.757 → 23.329 ms**. Both runs submitted seven renders in the 4.5-second window. Shadow submission wall time was lower in all six native pairs, while total Three.js submission and cadence were mixed. The normal combat runs advanced differently enough to vary native geometry work. In steady Training 200 the estimated additional matrix/RGB attribute update is **45,600 bytes per render**. Warmups, facing changes and capacity growth can allocate more. These are software measurements. Physical timing and sustained thermal behavior remain separate acceptance items.

In the fixed Training 200 pair, pixel (453, 217) changed by up to 43 RGB levels at a boundary between overlapping figure colors. The isolated pixel is consistent with a coverage or depth-order change from instance transforms and draw order. The exact raster cause was not isolated. Logical geometry, per-part transforms and colors matched, and no adjacent pixel changed. Across the other pairs the peak channel difference was 2. There is no intentional art change. Keep the pooled control available if another driver shows a visible edge difference.

Batches retain their per-facing high-water capacity while a battlefield is populated. An unrelated geometry replacement needs a new cache identity. New material styles should enter the pooled path unless they have been verified against the baked instancing contract. These limits keep the optimization local while allowing per-instance appearance changes.

## Regression and packaging evidence

- `python3 verify.py` passed 1,028 gameplay regressions, 19 benchmark tests, both seeded gameplay differentials, and the Batch 1 numerical comparison. [Verification log](opt04c/evidence/verify.tap)
- Both focused silhouette browser tests passed against the pinned OPT-04B build. The terrain lifecycle suite passed. The same-runtime Lab UI smoke test confirmed that switching modes reduced Training 50 from 679 to 385 draws while keeping the other policies fixed, and retained the source hash in the exported filename. [Silhouette checks](opt04c/evidence/silhouette-browser.log) · [Terrain checks](opt04c/evidence/terrain-browser.log) · [Lab UI check](opt04c/evidence/lab-ui.log)
- The Solo and Multiplayer builds passed revision and archive checks. Both multiplayer archives have the expected three entries and identical transport bytes. The candidate Recovery Kit passed its verification and ZIP integrity check. The runtime diff leaves the simulation, combat logic and network transport unchanged. [Build checksums](opt04c/builds/SHA256SUMS.txt)
- All 11 existing Chromium outline, sphere, touch and host/guest fixture tests passed. The PR head is `6e9b15a9aab374bdd55330fe10dc96fd4128d9fb`, with the same runtime source tree as the pinned candidate. Its test-only follow-up makes the earlier sphere/touch assertion compare silhouette caster geometry and counts across a Training reset, where batch object IDs are intentionally replaced. The host/guest suite uses a local transport fixture. [Existing Chromium suite](opt04c/evidence/outline-recovery.log)
