# EN-VIS-01-P01 benchmark report

Measured with Linux headless Chromium 156.0.8078.79, WebGL 2, Three.js r180 and ANGLE SwiftShader. The Cloud host reported an AMD EPYC 7763 and a two-CPU quota. This is software rendering in a shared Cloud environment. Physical mobile performance and an acceptance threshold remain open.

Source under test belongs to [`c048e364cbbdc8ff3bca923ae8df1169fd75c146`](https://github.com/dorgesilas/Veilwards/commit/c048e364cbbdc8ff3bca923ae8df1169fd75c146). The renderer and workload code in the captured build and published build match. The published build has clean commit metadata and a corrected timestamp field for the diagnostic authority snapshot.

The 200-unit dense case averaged 1.33 FPS in Original and 1.54 FPS in Full. The shadows-on 25-unit desktop stationary case averaged 4.32 FPS in Original and 3.83 FPS in Full, an 11.3% reduction. In the 100-unit extended stress case, Full averaged 4.69 FPS, 1.0% below Basic. These are browser render-submission rates on SwiftShader.

## Method

All modes use the same seed, authoritative entity counts, map, NAV-01 configuration C, script, camera, rendering configuration and simulation step within a workload. The benchmark warms up for eight submission frames in each cell. It then steps the shared simulation at 1/30 s in batches of one to ten steps per render and samples actual browser render submissions. Extended stress budgets 60 seconds of fixed simulation steps per mode and records 55 seconds of battlefield-clock advance in each mode. Software rendering and the stepped workload make the observed FPS specific to this harness. P95 and P99 have limited precision in these short comparison runs. The report uses one capture per mode and workload. The browser smoke overlapped with the first set of mixed and dense captures, so those workloads were repeated in isolation. The raw data includes the superseded captures separately.

The Original mode uses the baseline mesh and health bar. Basic uses the redesigned geometry and shared strike timing. Full adds independent facing, gait offsets, formation interpolation and staggered strikes. In the table, **enemy models** is the average number of living enemy models submitted by the presentation code. Collapse models are listed separately and included in **total models**. Allied counts track living figures issued to the renderer. View clipping can reduce the triangles that reach the screen. FPS is render submissions per wall second. Draw calls and triangles include the enabled render passes. Animation CPU includes the redesigned enemy pose and instance upload preparation on the main thread, and includes both geometry submission work and per-model animation work.

See [benchmark.json](benchmark.json) for per-frame-stat distributions, navigation telemetry, browser and graphics fields, heap measurements, draw calls, instance counts, and cleanup snapshots.

## Desktop layout

800 × 450 CSS viewport, device pixel ratio 1, 499 × 450 WebGL buffer, Performance resolution at 1.0×, 512 × 512 shadow map, instanced allied silhouettes and batched terrain.

| Workload | Mode | Enemy units deployed | Enemy units alive | Enemy models | Collapse models | Allied models | Total models | FPS | Median ms | P95 ms | P99 ms | Draw calls | Triangles | Enemy instances | Pose and upload ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Original | 25 | 25.0 | 25.0 | 0.0 | 0.0 | 25.0 | 4.32 | 232.4 | 282.0 | 333.3 | 693 | 114,972 | 0 | — |
| Stationary | Basic | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 4.04 | 242.9 | 313.5 | 322.8 | 552 | 65,824 | 255 | 1.12 |
| Stationary | Full | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 3.83 | 265.8 | 330.5 | 373.2 | 552 | 65,824 | 255 | 0.39 |

## Mobile-oriented layout

640 × 360 CSS viewport, device pixel ratio 2, 344 × 360 WebGL buffer, Performance resolution at 1.0×, shadows off, instanced allied silhouettes and batched terrain.

| Workload | Mode | Enemy units deployed | Enemy units alive | Enemy models | Collapse models | Allied models | Total models | FPS | Median ms | P95 ms | P99 ms | Draw calls | Triangles | Enemy instances | Pose and upload ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Original | 25 | 25.0 | 25.0 | 0.0 | 0.0 | 25.0 | 9.77 | 100.9 | 119.2 | 171.7 | 553 | 57,024 | 0 | — |
| Stationary | Basic | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 12.17 | 87.5 | 109.4 | 110.7 | 413 | 34,748 | 255 | 0.23 |
| Stationary | Full | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 10.74 | 93.7 | 111.0 | 112.5 | 413 | 34,748 | 255 | 0.22 |
| Mass movement | Original | 50 | 50.0 | 50.0 | 0.0 | 0.0 | 50.0 | 5.79 | 175.4 | 205.4 | 235.7 | 703 | 102,924 | 0 | — |
| Mass movement | Basic | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 8.14 | 115.2 | 160.6 | 161.1 | 413 | 58,248 | 505 | 0.37 |
| Mass movement | Full | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 7.86 | 116.3 | 173.0 | 176.2 | 413 | 58,248 | 505 | 0.76 |
| Direction changes | Original | 50 | 50.0 | 50.0 | 0.0 | 0.0 | 50.0 | 5.90 | 176.6 | 199.0 | 199.6 | 706 | 102,924 | 0 | — |
| Direction changes | Basic | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 5.88 | 156.6 | 270.0 | 278.8 | 413 | 58,248 | 505 | 0.45 |
| Direction changes | Full | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 7.89 | 122.2 | 160.2 | 210.9 | 413 | 58,248 | 505 | 0.44 |
| Sustained combat | Original | 25 | 20.7 | 20.7 | 0.0 | 60.0 | 80.7 | 3.80 | 263.6 | 309.1 | 319.7 | 903 | 167,404 | 0 | — |
| Sustained combat | Basic | 25 | 20.7 | 36.0 | 1.0 | 60.0 | 97.0 | 4.39 | 222.1 | 275.0 | 294.6 | 773 | 147,139 | 185 | 0.20 |
| Sustained combat | Full | 25 | 20.7 | 36.0 | 1.0 | 60.0 | 97.0 | 4.21 | 228.5 | 295.8 | 343.3 | 773 | 147,139 | 185 | 0.31 |
| Mixed movement | Original | 100 | 97.1 | 97.1 | 0.0 | 25.2 | 122.3 | 3.14 | 312.0 | 400.7 | 429.1 | 1,204 | 240,160 | 0 | — |
| Mixed movement | Basic | 100 | 97.1 | 194.9 | 0.9 | 25.2 | 221.0 | 3.89 | 254.3 | 312.9 | 344.0 | 600 | 153,160 | 979 | 0.78 |
| Mixed movement | Full | 100 | 97.1 | 194.9 | 0.9 | 25.2 | 221.0 | 3.88 | 252.4 | 308.0 | 339.5 | 600 | 153,160 | 979 | 1.27 |
| Dense collision | Original | 200 | 184.8 | 184.8 | 0.0 | 178.8 | 363.5 | 1.33 | 742.6 | 815.9 | 925.5 | 2,516 | 687,304 | 0 | — |
| Dense collision | Basic | 200 | 184.8 | 360.1 | 4.2 | 178.8 | 543.1 | 1.50 | 646.8 | 801.4 | 961.8 | 1,395 | 519,001 | 1,822 | 1.08 |
| Dense collision | Full | 200 | 184.8 | 360.1 | 4.2 | 178.8 | 543.1 | 1.54 | 643.1 | 717.4 | 752.0 | 1,395 | 519,001 | 1,822 | 1.32 |
| Casualties and cleanup | Original | 100 | 81.5 | 81.5 | 0.0 | 5.0 | 86.5 | 3.36 | 311.4 | 415.3 | 446.8 | 975 | 176,727 | 0 | — |
| Casualties and cleanup | Basic | 100 | 81.5 | 120.9 | 28.3 | 5.0 | 154.2 | 4.69 | 207.4 | 280.7 | 296.1 | 499 | 98,122 | 746 | 0.89 |
| Casualties and cleanup | Full | 100 | 81.5 | 120.9 | 28.3 | 5.0 | 154.2 | 4.93 | 201.0 | 265.9 | 280.5 | 499 | 98,122 | 746 | 0.62 |
| Extended stress | Original | 100 | 85.9 | 85.9 | 0.0 | 15.1 | 101.0 | 3.78 | 262.9 | 340.1 | 371.6 | 1,067 | 200,093 | 0 | — |
| Extended stress | Basic | 100 | 85.9 | 167.3 | 0.4 | 15.1 | 182.9 | 4.74 | 203.1 | 283.8 | 329.8 | 524 | 121,571 | 839 | 0.58 |
| Extended stress | Full | 100 | 85.9 | 167.3 | 0.4 | 15.1 | 182.9 | 4.69 | 212.6 | 296.8 | 342.5 | 524 | 121,571 | 839 | 0.66 |

## Effect of presentation on throughput

The percentages compare FPS within each matched workload. Interpret low-sample deltas alongside frame tails, draw calls, and the documented software configuration.

| Setup | Workload | Basic vs Original | Full vs Original | Full vs Basic |
| --- | --- | ---: | ---: | ---: |
| desktop | Stationary | -6.3% | -11.3% | -5.3% |
| mobile-oriented | Stationary | +24.5% | +9.9% | -11.7% |
| mobile-oriented | Mass movement | +40.6% | +35.7% | -3.5% |
| mobile-oriented | Direction changes | -0.4% | +33.7% | +34.2% |
| mobile-oriented | Sustained combat | +15.7% | +10.8% | -4.2% |
| mobile-oriented | Mixed movement | +24.1% | +23.8% | -0.3% |
| mobile-oriented | Dense collision | +12.2% | +15.1% | +2.6% |
| mobile-oriented | Casualties and cleanup | +39.5% | +46.7% | +5.2% |
| mobile-oriented | Extended stress | +25.4% | +24.1% | -1.0% |

## Cleanup and resources

Redesigned CPU geometry is bounded to five cached sections per archetype, across a maximum of 15 shared geometries. Every measured clear reached zero active enemy models, collapse models, pose groups, and enemy instance-buffer capacity. Enemy geometry stays in the session cache for reuse. The engine's own painted geometry and materials may remain warm after clears. These are JS heap observations from Chromium and renderer resource counts.

| Workload | Mode | Wall seconds | WebGL geometries at start / end / clear | Scene materials at start / end / clear | JS heap start / peak / end MB | Enemy section capacity at end / clear |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Casualties and cleanup | Original | 19.3 | 244 / 246 / 246 | 51 / 51 / 51 | 29.2 / 44.7 / 29.4 | 0 / 0 |
| Casualties and cleanup | Basic | 13.9 | 246 / 246 / 246 | 51 / 51 / 51 | 38.8 / 56.0 / 47.2 | 1600 / 0 |
| Casualties and cleanup | Full | 13.2 | 246 / 246 / 246 | 51 / 51 / 51 | 26.1 / 51.2 / 35.5 | 1600 / 0 |
| Extended stress | Original | 47.6 | 254 / 248 / 248 | 55 / 51 / 51 | 59.3 / 60.2 / 50.0 | 0 / 0 |
| Extended stress | Basic | 38.0 | 254 / 248 / 248 | 55 / 51 / 51 | 35.0 / 59.1 / 55.9 | 1600 / 0 |
| Extended stress | Full | 38.4 | 251 / 248 / 248 | 54 / 51 / 51 | 34.3 / 58.1 / 54.0 | 1600 / 0 |

Browser verification exercised the direct boot while offline, the model and HP thresholds, collapse disposal and restoration, normal movement through elevation changes, and deterministic combat/route comparisons across the three modes. See [smoke.json](smoke.json) and the [integration notes](../../docs/enemy-visual-laboratory.md).
