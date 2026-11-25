# VEILWARDS — OPT-04D Adjustable Render Resolution

25 November 2026 · Optimization Foundations · PASS for development integration

## Development acceptance

**Final independent verdict: PASS for development integration.** Both corrective passes are closed. Pass I made benchmark termination exception-safe when framebuffer restoration failed. Pass II aligned schema version 1 with cleanup-failed exports that contain zero captures. No development integration blockers remain.

[PR #9](https://github.com/dorgesilas/Veilwards/pull/9) was merged into `dev/optimization-foundations` at `9e4d0fd669f8faed65af42e6ba0a2b6a9659de67`. The merge parents are the previous accepted baseline `7c0f4e088f3aa1da973dd46db03ea5db7129aae8` and approved PR head `2e0e08ce742cc4ab4dd1ce7c8eb4e6a5f72fcc53`. The merged Git tree `a7f5d4acaf3a3f778748782d4ec17ffb2d2df02c` exactly matches the approved head. Its `src` tree `9fbadd4c664dda9e80c6486a5e54baf3194f8557` exactly matches the independently verified runtime `78db5aebf855d4625ab9e7d7b7e219319485a93c`. The prior audits, regression results, benchmark captures, and pinned playable builds carry forward. [Integration commit](https://github.com/dorgesilas/Veilwards/commit/9e4d0fd669f8faed65af42e6ba0a2b6a9659de67)

The pre-existing first-frame WebGL warning after context restoration, the independently unverified digest of the original published Recovery Kit, and the inconclusive software-renderer timing observations remain non-blocking. Physical OPT-04C performance and OPT-04D resolution verification on RTX 4060 and Redmi Pad Pro, sustained Android thermal behavior, and live multiplayer remain deferred to consolidated acceptance. The experimental visual branch and official v4.46 were preserved.

## Pinned source and builds

The previous accepted development baseline was verified at `7c0f4e088f3aa1da973dd46db03ea5db7129aae8`. The independently verified runtime remains `78db5aebf855d4625ab9e7d7b7e219319485a93c`. The independently approved PR head was `2e0e08ce742cc4ab4dd1ce7c8eb4e6a5f72fcc53`. Both revisions resolve `src` to tree `9fbadd4c664dda9e80c6486a5e54baf3194f8557`. The pinned playable builds and checksums carry forward from Pass I. The prior reviewed runtime was `3a78596dc589430e212fc96169326c761a0bc4f2`. Each build embeds its clean source revision. [Baseline source](https://github.com/dorgesilas/Veilwards/commit/7c0f4e088f3aa1da973dd46db03ea5db7129aae8) · [Corrected runtime](https://github.com/dorgesilas/Veilwards/commit/78db5aebf855d4625ab9e7d7b7e219319485a93c)

| Build | Solo HTML | Multiplayer ZIP |
|---|---|---|
| Previous accepted baseline | [GitHub download](opt04d/builds/Veilwards-Baseline-7c0f4e08-Solo.html) | [GitHub download](opt04d/builds/Veilwards-Baseline-7c0f4e08-Multiplayer.zip) |
| Previously reviewed candidate | [GitHub download](opt04d/builds/Veilwards-OPT-04D-3a78596d-Solo.html) | [GitHub download](opt04d/builds/Veilwards-OPT-04D-3a78596d-Multiplayer.zip) |
| Accepted OPT-04D runtime | [GitHub download](opt04d/builds/Veilwards-OPT-04D-Corrected-78db5aeb-Solo.html) | [GitHub download](opt04d/builds/Veilwards-OPT-04D-Corrected-78db5aeb-Multiplayer.zip) |

[SHA-256 checksums](opt04d/builds/SHA256SUMS.txt)

## Corrective Pass II — validation of empty failure reports

Independent verification passed the Pass I cleanup fix and found one remaining integration condition. The schema required at least one capture even when capture finalization failed and the runtime exported a valid failure report. Schema version 1 now allows an empty `captures` array only when the report has `status: "cleanup-failed"`, `endedUtc`, and a nonempty `cleanupErrors` array. The six-capture maximum and capture item schema are preserved. [Schema and test diff](https://github.com/dorgesilas/Veilwards/commit/2e0e08ce742cc4ab4dd1ce7c8eb4e6a5f72fcc53)

A focused Chromium regression exported three JSON reports directly from the pinned Solo build using fixed-clock Training 50 Idle. It ran a normal completion, injected a one-shot framebuffer restoration failure after capture began, and injected a GPU timing closure failure to exercise export with zero captures. Python `jsonschema` 4.26.0 checked the schema and validated all three reports with its Draft 2020-12 validator and date-time format checks.

| Case | Result |
|---|---|
| Completed runtime export | Accepted |
| Cleanup-failed export with a retained capture | Accepted |
| Cleanup-failed export with zero captures and failure metadata | Accepted |
| Completed or stopped with zero captures | Both rejected |
| Empty cleanup-failed report missing `endedUtc` or `cleanupErrors` | Both rejected |
| Empty cleanup-failed report with empty `cleanupErrors` | Rejected |
| Malformed capture entry | Rejected |
| Seven captures | Rejected |

To reproduce, install the existing Chromium test dependencies (`playwright-core`, Chromium and Three.js 0.180.0) and make Python's `jsonschema` available. Set `BENCHMARK_SCHEMA_BUILD` to the pinned Solo HTML, then run `node --test tests/benchmark-report-schema.browser.mjs`. The fixture also accepts `THREE_BUILD_DIR` and `CHROMIUM_PATH`. The new evidence covers the schema correction. The earlier runtime audit, benchmarks and playable builds remain pinned to the verified runtime. [Schema test log](opt04d/evidence/schema-validation.tap)

## Corrective Pass I — exception-safe benchmark termination

Independent review identified one integration blocker. A failed player framebuffer resize during Stop aborted all later cleanup. Termination now attempts capture finalization, hold release, player resolution sync, shadow-map and shadow switch restoration, listener removal, and the panel update separately. The active run is cleared before restoring the viewer preference, so the next normal resize can retry a failed framebuffer sync. A one-shot failure recovers on the following frame. The report records `cleanup-failed`, `endedUtc` and a list of step-specific `cleanupErrors`. The Lab shows the failures, enables Start for a new run, and allows the failure report to be exported even if capture statistics could not be finalized. The console retains the aggregate error and causal exceptions.

Capture finalization now attempts the timing-hook restore, GPU timing close and observer disconnects independently. Final observation errors do not skip capture closure. Hold ownership is cleared before release, and the old shadow target is detached before disposal. Both the capture-close and normal completion paths retain failures. Schema version 1 is unchanged and documents the optional cleanup field. [Run termination](https://github.com/dorgesilas/Veilwards/blob/78db5aebf855d4625ab9e7d7b7e219319485a93c/src/engine/07d_benchmark_scenarios.part#L257-L296) · [Corrective diff](https://github.com/dorgesilas/Veilwards/compare/56a1c2bac9e5f245f3cfc4ade39847d198d37948...78db5aebf855d4625ab9e7d7b7e219319485a93c)

The Chromium regression uses Balanced High as the viewer setting, shadows initially off, and Training 50 Idle with Performance resolution and the half-shadow-map diagnostic. After capture starts at 1.0× and 512 × 512, Stop injects one failure in `renderer.setDrawingBufferSize`.

| Check | Before correction | Corrected |
|---|---|---|
| Player resolution after next frame | 1.4× | 1.4× |
| Shadow map immediately after Stop | 512 × 512 | 1024 × 1024 |
| Shadows immediately after Stop | On | Off |
| Visibility and context-loss listeners | Both retained | Both removed |
| Report status and timestamp | Running, no end timestamp | Cleanup failed, with end timestamp and error |
| Start button | Disabled | Enabled |
| Next run | Programmatic start left stale cleanup state | Completed and restored the player settings |

[Failing reproduction on the previous runtime](opt04d/evidence/correction-before.log) · [Corrected Chromium reproduction](opt04d/evidence/corrected-resolution-browser.log)

The pre-existing first-frame WebGL warning after context restoration remains outside this correction. The original published Recovery Kit archive digest remains independently unverified. Software-renderer timings remain inconclusive for physical performance. Physical, thermal, and live multiplayer acceptance remain deferred.

## Operation and scope

Open **Graphics** in the main menu, multiplayer lobby or battlefield. The selector applies immediately and the browser remembers it on the same origin. If storage is unavailable, the selected setting works for the current session and a new session starts at Auto. An invalid saved value also falls back to Auto.

| Mode | Effective WebGL ratio |
|---|---|
| Auto (default) | Current browser DPR capped at 1.6× |
| High | 1.6× |
| Balanced High | 1.4× |
| Balanced | 1.2× |
| Performance | 1.0× |

Fixed values are render pixels per CSS pixel. A fixed value above the display DPR supersamples. The size guard changes the WebGL buffer only when its effective ratio or physical dimensions change. Three.js receives CSS dimensions and ratio together without modifying CSS size. The game reads a changed device DPR in Auto, such as when moving between displays. Resolution never responds to render timing.

Camera framing, pointer coordinates and selection still use CSS-space dimensions. The Canvas 2D effects buffer keeps the existing capped native DPR. The shadow map, UI and text, framebuffer antialiasing, instancing policy, simulation and multiplayer transport remain on their existing paths. The selection mask still allocates at the existing fraction of the WebGL buffer, with the outline sampling offset referenced to Auto's CSS-space stroke. Lower ratios can soften or alias silhouettes. [Resolution policy and outline sampling](https://github.com/dorgesilas/Veilwards/blob/3a78596dc589430e212fc96169326c761a0bc4f2/src/engine/01_scene_assets_and_unit_meshes.part#L13) · [Resize and projection](https://github.com/dorgesilas/Veilwards/blob/3a78596dc589430e212fc96169326c761a0bc4f2/src/engine/04_world_camera_and_rendering.part#L116)

## Performance Lab

Choose **Render resolution** independently of spheres, terrain, silhouettes, shadows and receiver policy. **Player setting** uses the preference selected when the run begins. Explicit Lab modes apply only to the run. The legacy **75% of selected WebGL ratio** multiplies the selected base ratio once, per axis. For example, Balanced composes as 1.2 × 0.75, with final dimensions floored by Three.js. The existing restrictions for the legacy diagnostic still apply. The Graphics selector is locked during a capture. Completion, Stop, interruption and the error cleanup path restore the viewer preference without rewriting storage.

JSON keeps schema version 1 and build-identifying filenames. `settings.renderResolution` is additive. The existing `settings.renderPixelRatio` and `settings.framebuffer` contain the effective ratio and physical dimensions. Capture settings are refreshed after applying the override. [Lab settings and cleanup](https://github.com/dorgesilas/Veilwards/blob/3a78596dc589430e212fc96169326c761a0bc4f2/src/engine/07d_benchmark_scenarios.part#L91)

## Inherited capture method and limitations

The figures and screenshots below are inherited from the independently reviewed runtime `3a78596dc589430e212fc96169326c761a0bc4f2`. The cleanup correction leaves normal rendering behavior unchanged. The original capture campaign was retained. Matched captures used Chromium with ANGLE/SwiftShader, Three.js r180, 480 × 270 CSS pixels, DPR 2.75, coarse-pointer emulation, Sphere Fast with selective receivers, Batched terrain, Instanced silhouettes and shadows on. The seeded Training 100/200 fixtures and normal encounter kept visual policies fixed. The normal fixture uses the existing Companions draft and six seeded enemies. Fixed captures inventory actual submissions at the same callback and read back the gameplay canvas. Native capture used 1.8 seconds warmup and 4.5 seconds per case. High and Auto use the same ratio at the emulated native DPR, so High has fixed evidence rather than a duplicate timing run. Software timing includes browser and driver stalls. Short rolling combat captures can advance different amounts of simulation. These results characterize software rendering and pixel-workload changes. Physical GPU performance remains an acceptance item. [Harness](https://github.com/dorgesilas/Veilwards/blob/3a78596dc589430e212fc96169326c761a0bc4f2/tools/opt-04d-lab.mjs)

## Consolidated hardware acceptance

Open each Solo HTML locally in a browser with WebGL 2 and access to the pinned Three.js CDN. Use the Multiplayer ZIP in the existing private test deployment or local HTTP flow. Start consolidated acceptance with the candidate Auto setting as control and Performance as the lowest ratio for Training 100/200 Active. Keep device refresh, orientation, framing, selection, sphere/terrain/silhouette modes and shadows fixed. Record framebuffer, draw and triangle counts, submission cadence, p95/p99 render intervals and CPU stage times. Inspect 3D edges, outline legibility, and touch input. Add Balanced if Performance softens the view more than desired. Check host and guest using different modes in live acceptance. Earlier accepted hardware comparisons need no repetition solely for this implementation.

Physical OPT-04C performance, RTX 4060, Redmi Pad Pro, sustained Android thermal behavior and live multiplayer remain deferred to OPT-05 consolidated acceptance. Auto restores the original rendering workload at the same display DPR. The official release and experimental visual branch remain outside this candidate.

## Deterministic results and matched screenshots

- Training 100 Active [baseline Auto](opt04d/evidence/training-100-active-baseline-auto.png)
- Training 200 Active [baseline Auto](opt04d/evidence/training-200-active-baseline-auto.png)
- Normal combat [baseline Auto](opt04d/evidence/encounter-active-baseline-auto.png)

| Scene | Candidate mode | Ratio | Framebuffer | Pixels | Draws | Triangles | Mean normalized RGB difference | Canvas capture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Training 100 Active | Auto | 1.6 | 768 × 432 | 331,776 | 831 | 337694 | 0.000 | [Candidate](opt04d/evidence/training-100-active-candidate-auto.png) |
| Training 100 Active | High | 1.6 | 768 × 432 | 331,776 | 831 | 337694 | 0.000 | [Candidate](opt04d/evidence/training-100-active-candidate-high.png) |
| Training 100 Active | Balanced High | 1.4 | 672 × 378 | 254,016 | 831 | 337694 | 0.406 | [Candidate](opt04d/evidence/training-100-active-candidate-balanced-high.png) |
| Training 100 Active | Balanced | 1.2 | 576 × 324 | 186,624 | 831 | 337694 | 0.500 | [Candidate](opt04d/evidence/training-100-active-candidate-balanced.png) |
| Training 100 Active | Performance | 1 | 480 × 270 | 129,600 | 831 | 337694 | 0.649 | [Candidate](opt04d/evidence/training-100-active-candidate-performance.png) |
| Training 200 Active | Auto | 1.6 | 768 × 432 | 331,776 | 1611 | 661374 | 0.000 | [Candidate](opt04d/evidence/training-200-active-candidate-auto.png) |
| Training 200 Active | High | 1.6 | 768 × 432 | 331,776 | 1611 | 661374 | 0.000 | [Candidate](opt04d/evidence/training-200-active-candidate-high.png) |
| Training 200 Active | Balanced High | 1.4 | 672 × 378 | 254,016 | 1611 | 661374 | 0.628 | [Candidate](opt04d/evidence/training-200-active-candidate-balanced-high.png) |
| Training 200 Active | Balanced | 1.2 | 576 × 324 | 186,624 | 1611 | 661374 | 0.777 | [Candidate](opt04d/evidence/training-200-active-candidate-balanced.png) |
| Training 200 Active | Performance | 1 | 480 × 270 | 129,600 | 1611 | 661374 | 1.016 | [Candidate](opt04d/evidence/training-200-active-candidate-performance.png) |
| Normal combat | Auto | 1.6 | 768 × 432 | 331,776 | 1610 | 123672 | 0.000 | [Candidate](opt04d/evidence/encounter-active-candidate-auto.png) |
| Normal combat | High | 1.6 | 768 × 432 | 331,776 | 1610 | 123672 | 0.000 | [Candidate](opt04d/evidence/encounter-active-candidate-high.png) |
| Normal combat | Balanced High | 1.4 | 672 × 378 | 254,016 | 1610 | 123672 | 0.430 | [Candidate](opt04d/evidence/encounter-active-candidate-balanced-high.png) |
| Normal combat | Balanced | 1.2 | 576 × 324 | 186,624 | 1610 | 123672 | 0.526 | [Candidate](opt04d/evidence/encounter-active-candidate-balanced.png) |
| Normal combat | Performance | 1 | 480 × 270 | 129,600 | 1610 | 123672 | 0.674 | [Candidate](opt04d/evidence/encounter-active-candidate-performance.png) |

Candidate Auto and High matched baseline Auto pixel-for-pixel at DPR 2.75. Native DPR 1 tested separately preserves Auto at 1.0 and allows High supersampling. Lower-resolution visual differences are reported after resizing each 3D canvas to the same CSS-sized image with Lanczos resampling. The identical seeded frames match total and per-pass draw counts and submitted triangles. Selection outline mask dimensions follow WebGL resolution, and interactive verification checked the Auto-referenced stroke offset, camera projection, mouse/touch selection and CSS-space aiming. [Fixed capture JSON](opt04d/evidence/fixed.json)

## Native-clock software observations

| Scene | Configuration | Ratio | Framebuffer | Pixels | Renders | Renders/s | p95 ms | p99 ms | Three.js ms | Callback ms | GPU ms (n) | Draws | Triangles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Training 100 Active | baseline Auto | 1.6 | 768 × 432 | 331776 | 11 | 2.444 | 532.4 | 532.4 | 8.8 | 21.827 | 380.209 (5) | 759 | 336542 |
| Training 100 Active | candidate Auto | 1.6 | 768 × 432 | 331776 | 11 | 2.444 | 493.6 | 493.6 | 9.518 | 17.436 | 393.459 (5) | 759 | 336542 |
| Training 100 Active | candidate Balanced High | 1.4 | 672 × 378 | 254016 | 11 | 2.444 | 500.9 | 500.9 | 4.673 | 12.2 | 355.631 (4) | 759 | 336542 |
| Training 100 Active | candidate Balanced | 1.2 | 576 × 324 | 186624 | 12 | 2.667 | 498.3 | 498.3 | 5.908 | 14.275 | 328.066 (5) | 759 | 336542 |
| Training 100 Active | candidate Performance | 1 | 480 × 270 | 129600 | 12 | 2.667 | 456.8 | 456.8 | 7.158 | 17.4 | 319.213 (5) | 759 | 336542 |
| Training 200 Active | baseline Auto | 1.6 | 768 × 432 | 331776 | 7 | 1.556 | 815.5 | 815.5 | 7.743 | 25.5 | 695.294 (4) | 1459 | 658942 |
| Training 200 Active | candidate Auto | 1.6 | 768 × 432 | 331776 | 7 | 1.556 | 793.9 | 793.9 | 19.2 | 36.214 | 657.527 (4) | 1459 | 658942 |
| Training 200 Active | candidate Balanced High | 1.4 | 672 × 378 | 254016 | 7 | 1.556 | 764.7 | 764.7 | 7.486 | 17.043 | 616.482 (4) | 1459 | 658942 |
| Training 200 Active | candidate Balanced | 1.2 | 576 × 324 | 186624 | 8 | 1.778 | 754.5 | 754.5 | 14.375 | 22.912 | 594.954 (5) | 1459 | 658942 |
| Training 200 Active | candidate Performance | 1 | 480 × 270 | 129600 | 8 | 1.778 | 744.7 | 744.7 | 7.45 | 16.588 | 591.364 (5) | 1459 | 658942 |
| Normal combat | baseline Auto | 1.6 | 768 × 432 | 331776 | 14 | 3.111 | 389.7 | 389.7 | 21.757 | 29.75 | 260.993 (6) | 1599.643 | 120237.714 |
| Normal combat | candidate Auto | 1.6 | 768 × 432 | 331776 | 14 | 3.111 | 395.5 | 395.5 | 19.514 | 24.871 | 264.749 (6) | 1599.643 | 120237.714 |
| Normal combat | candidate Balanced High | 1.4 | 672 × 378 | 254016 | 15 | 3.333 | 354.9 | 354.9 | 21.173 | 26.52 | 257.083 (6) | 1593.4 | 119616 |
| Normal combat | candidate Balanced | 1.2 | 576 × 324 | 186624 | 16 | 3.556 | 343.7 | 343.7 | 23.75 | 30.906 | 241.41 (7) | 1596.563 | 120271.75 |
| Normal combat | candidate Performance | 1 | 480 × 270 | 129600 | 17 | 3.778 | 339.7 | 339.7 | 23.865 | 28.871 | 209.888 (7) | 1592.529 | 120095.765 |

Native-clock means can differ with combat progression. The GPU query covers the WebGL passes and reports samples completed within the capture. The broad pixel reduction is deterministic. The short software timing runs do not establish physical performance or pacing. [Native capture JSON](opt04d/evidence/wall.json)

At the tested high-DPR viewport, Balanced High saves 23.4%, Balanced 43.8%, and Performance 60.9% of framebuffer pixels relative to Auto. In Training 200 Active, candidate Auto and Performance recorded 1.556 and 1.778 renders/s with software GPU query means of 657.527 and 591.364 ms. In normal combat the same modes recorded 3.111 and 3.778 renders/s with GPU query means of 264.749 and 209.888 ms, while CPU submission increased in that capture. The measured work and timings include the existing fixed shadow-map and geometry workload. Lower WebGL resolution reduces raster workload and can soften 3D details. It has no deterministic geometry-submission saving.

## Prior regression and delivery checks

The previously reviewed PR head was `56a1c2bac9e5f245f3cfc4ade39847d198d37948` with the same runtime source tree as the pinned candidate. The follow-up is test-only. It fixes a browser-probe insertion point, checks pan, and uses the same arithmetic order as the renderer when calculating the floored legacy diagnostic framebuffer.

- `python3 verify.py` passed 1,028 gameplay tests, 20 benchmark tests, both seeded gameplay differentials and the Batch 1 numerical comparison. [Verification log](opt04d/evidence/verify.tap)
- Focused Chromium tests covered DPR 1 and 2.75, each preference, unchanged sizing on steady frames, camera pan/zoom/rotation and projection, CSS picking, mouse and touch selection, outline sampling and allocation, unchanged FX and shadow dimensions, viewport resize, menu and Training resets, persistence and missing or invalid storage. They also exercised override restoration on Stop, completion, menu interruption and an injected WebGL context-loss event, including composition with the existing 75% diagnostic. [Focused Chromium log](opt04d/evidence/resolution-browser.log)
- Both Solo and Multiplayer build pairs passed revision and checksum checks. The Multiplayer archives contain the expected three files and identical transport bytes. The earlier Recovery Kit from the previously reviewed PR head passed its build, full verification and ZIP integrity checks. [Build checksums](opt04d/builds/SHA256SUMS.txt) · [Packaging log](opt04d/evidence/package.log)
- The remaining Chromium suites passed, including 2 silhouette checks, 1 terrain lifecycle check, and 11 outline, sphere, touch and local host/guest checks. The host selected Balanced while the guest selected High, and the test verified that the game snapshot stayed identical. The transport was a local non-WebRTC test fixture. [Silhouette](opt04d/evidence/silhouette-browser.log) · [Terrain](opt04d/evidence/terrain-browser.log) · [Outline and local host/guest](opt04d/evidence/outline-recovery.log)

## Rollback and recovery

Select **Graphics → Auto** to restore the baseline framebuffer behavior at the same display DPR. In a Lab run, Stop restores the saved viewer preference. The pinned baseline builds provide a separate rollback build for comparison.

The continuation recovered both source commits, all 33 captures, 18 canvas captures, both build pairs, and completed regression and packaging logs. Delivery verification rechecked the pinned build checksums and embedded revisions, compared the fixed-frame inventories and images, and verified the retained Recovery Kit digest and its internal SHA-256 manifest. The missing work was report completion, publication, and draft PR creation. The candidate runtime remained the same after resuming.

## Corrected-runtime regression and packaging

Against `78db5aebf855d4625ab9e7d7b7e219319485a93c`, the full verification command passed **1,028 gameplay tests**, **22 benchmark tests**, the seeded gameplay differentials and the Batch 1 numerical comparison. The new benchmark regressions also inject parallel failures in final observation, GPU timing, observer reading, hold release and shadow-target disposal to verify that independent steps still run and errors remain visible. [Corrected full verification](opt04d/evidence/corrected-verify.tap)

All **3 resolution and cleanup Chromium cases** and **11 renderer cases** passed on the corrected runtime. The latter cover outline state recovery, sphere and terrain policies and the local host/guest fixture. The earlier fixed/native captures and separate dedicated terrain and silhouette suites remain evidence from the previously reviewed runtime. [Corrected resolution and cleanup](opt04d/evidence/corrected-resolution-browser.log) · [Corrected renderer suite](opt04d/evidence/corrected-outline-recovery.log)

The corrected Solo and Multiplayer artifacts embed the clean runtime commit. ZIP members, transport bytes and checksums were verified. The new corrected Recovery Kit also passed ZIP integrity and internal checksum verification. The new kit result applies to this rebuild. [Corrected packaging log](opt04d/evidence/corrected-package.log) · [Artifact checksums](opt04d/builds/SHA256SUMS.txt)
