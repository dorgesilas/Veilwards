# EN-VIS-01-P01-C01 benchmark report

Measured with Linux headless Chromium 156.0.8078.79, WebGL 2, Three.js r180 and ANGLE SwiftShader. The Cloud host reported an AMD EPYC 7763 and a two-CPU quota. This is software rendering in a shared Cloud environment. Physical mobile performance and an acceptance threshold remain open.

Source under test is [`584e6186948045304dcca4c4fc0f34e821195bcd`](https://github.com/dorgesilas/Veilwards/commit/584e6186948045304dcca4c4fc0f34e821195bcd). The captures use the corrected standalone C01 artifact.

At 200 enemies in the mobile-oriented dense case, Full averaged 1.78 render submissions per second and Original averaged 1.24. The 25-enemy desktop stationary case with shadows averaged 3.63 in Full and 3.88 in Original. The 100-enemy extended run averaged 5.88 in Full, 6.11 in Basic, and 3.87 in Original. These are SwiftShader measurements.

## Method

All modes use the same seed, authoritative entity counts, map, NAV-01 configuration C, script, camera, rendering configuration and simulation step within a workload. The benchmark warms up for eight submission frames in each cell. It then steps the shared simulation at 1/30 s in batches of one to ten steps per render and samples actual browser render submissions. Extended stress budgets 60 seconds of fixed simulation steps per mode and records 55 seconds of battlefield-clock advance in each mode. Software rendering and the stepped workload make the observed FPS specific to this harness. P95 and P99 have limited precision in these short comparison runs. The report uses one capture per mode and workload. The C01 smoke test ran separately from the benchmark captures. Invincible testing was disabled for the measured scenarios.

Each corrected Swift uses 240 triangles per model, down from 392 in P01. Wisp uses 336, down from 526, including its sword. Brute uses 328, down from 578. These counts cover the five shared rigid sections per model and exclude the terrain, HP indicators, and shadows.

The Original mode uses the baseline mesh and health bar. Basic uses the redesigned geometry and shared strike timing. Full adds independent facing, gait offsets, formation interpolation and staggered strikes. In the table, **enemy models** is the average number of living enemy models submitted by the presentation code. Collapse models are listed separately and included in **total models**. Allied counts track living figures issued to the renderer. View clipping can reduce the triangles that reach the screen. FPS is render submissions per wall second. Draw calls and triangles include the enabled render passes. Animation CPU includes the redesigned enemy pose and instance upload preparation on the main thread, and includes both geometry submission work and per-model animation work.

See [benchmark.json](benchmark.json) for per-frame-stat distributions, navigation telemetry, browser and graphics fields, heap measurements, draw calls, instance counts, and cleanup snapshots.

## Desktop layout

800 × 450 CSS viewport, device pixel ratio 1, 499 × 450 WebGL buffer, Performance resolution at 1.0×, 512 × 512 shadow map, instanced allied silhouettes and batched terrain.

| Workload | Mode | Enemy units deployed | Enemy units alive | Enemy models | Collapse models | Allied models | Total models | FPS | Median ms | P95 ms | P99 ms | Draw calls | Triangles | Enemy instances | Pose and upload ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Original | 25 | 25.0 | 25.0 | 0.0 | 0.0 | 25.0 | 3.88 | 251.6 | 305.7 | 332.9 | 693 | 114,972 | 0 | — |
| Stationary | Basic | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 4.63 | 211.3 | 267.9 | 269.4 | 552 | 53,276 | 255 | 0.25 |
| Stationary | Full | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 3.63 | 263.3 | 448.2 | 452.1 | 552 | 53,276 | 255 | 0.47 |

## Mobile-oriented layout

640 × 360 CSS viewport, device pixel ratio 2, 344 × 360 WebGL buffer, Performance resolution at 1.0×, shadows off, instanced allied silhouettes and batched terrain.

| Workload | Mode | Enemy units deployed | Enemy units alive | Enemy models | Collapse models | Allied models | Total models | FPS | Median ms | P95 ms | P99 ms | Draw calls | Triangles | Enemy instances | Pose and upload ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Original | 25 | 25.0 | 25.0 | 0.0 | 0.0 | 25.0 | 7.94 | 113.6 | 186.3 | 186.7 | 553 | 57,024 | 0 | — |
| Stationary | Basic | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 11.81 | 85.3 | 112.6 | 162.6 | 413 | 25,604 | 255 | 0.26 |
| Stationary | Full | 25 | 25.0 | 51.0 | 0.0 | 0.0 | 51.0 | 12.05 | 85.8 | 103.3 | 106.6 | 413 | 25,604 | 255 | 0.31 |
| Mass movement | Original | 50 | 50.0 | 50.0 | 0.0 | 0.0 | 50.0 | 6.46 | 162.6 | 198.4 | 210.0 | 703 | 102,924 | 0 | — |
| Mass movement | Basic | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 9.31 | 102.2 | 147.6 | 154.7 | 413 | 40,036 | 505 | 0.35 |
| Mass movement | Full | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 8.65 | 109.5 | 163.3 | 166.5 | 413 | 40,036 | 505 | 0.46 |
| Direction changes | Original | 50 | 50.0 | 50.0 | 0.0 | 0.0 | 50.0 | 6.05 | 171.6 | 195.8 | 220.7 | 706 | 102,924 | 0 | — |
| Direction changes | Basic | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 10.42 | 96.7 | 120.3 | 143.6 | 413 | 40,036 | 505 | 0.51 |
| Direction changes | Full | 50 | 50.0 | 101.0 | 0.0 | 0.0 | 101.0 | 10.37 | 96.8 | 110.3 | 113.0 | 413 | 40,036 | 505 | 0.41 |
| Sustained combat | Original | 25 | 20.7 | 20.7 | 0.0 | 60.0 | 80.7 | 3.58 | 277.3 | 345.5 | 368.7 | 903 | 167,404 | 0 | — |
| Sustained combat | Basic | 25 | 20.7 | 36.0 | 1.0 | 60.0 | 97.0 | 4.29 | 224.7 | 281.8 | 307.9 | 773 | 140,246 | 185 | 0.25 |
| Sustained combat | Full | 25 | 20.7 | 36.0 | 1.0 | 60.0 | 97.0 | 4.29 | 230.0 | 276.4 | 301.4 | 773 | 140,246 | 185 | 0.37 |
| Mixed movement | Original | 100 | 97.1 | 97.1 | 0.0 | 25.2 | 122.3 | 2.87 | 350.5 | 410.5 | 440.6 | 1,204 | 240,160 | 0 | — |
| Mixed movement | Basic | 100 | 97.1 | 194.9 | 0.9 | 25.2 | 221.0 | 4.86 | 199.7 | 254.3 | 276.6 | 600 | 117,818 | 979 | 0.73 |
| Mixed movement | Full | 100 | 97.1 | 194.9 | 0.9 | 25.2 | 221.0 | 4.78 | 205.5 | 265.4 | 267.0 | 600 | 117,818 | 979 | 0.68 |
| Dense collision | Original | 200 | 184.8 | 184.8 | 0.0 | 178.8 | 363.5 | 1.24 | 788.5 | 937.9 | 1,038.9 | 2,516 | 687,304 | 0 | — |
| Dense collision | Basic | 200 | 184.8 | 360.1 | 4.2 | 178.8 | 543.1 | 1.73 | 578.0 | 658.6 | 680.7 | 1,395 | 452,759 | 1,822 | 1.18 |
| Dense collision | Full | 200 | 184.8 | 360.1 | 4.2 | 178.8 | 543.1 | 1.78 | 557.3 | 657.1 | 705.8 | 1,395 | 452,759 | 1,822 | 1.37 |
| Casualties and cleanup | Original | 100 | 81.5 | 81.5 | 0.0 | 5.0 | 86.5 | 4.20 | 261.7 | 303.8 | 376.0 | 975 | 176,727 | 0 | — |
| Casualties and cleanup | Basic | 100 | 81.5 | 120.9 | 28.3 | 5.0 | 154.2 | 6.47 | 158.6 | 200.5 | 206.7 | 499 | 70,372 | 746 | 0.74 |
| Casualties and cleanup | Full | 100 | 81.5 | 120.9 | 28.3 | 5.0 | 154.2 | 6.29 | 157.9 | 190.1 | 239.1 | 499 | 70,372 | 746 | 0.82 |
| Extended stress | Original | 100 | 85.9 | 85.9 | 0.0 | 15.1 | 101.0 | 3.87 | 254.2 | 340.0 | 359.1 | 1,067 | 200,093 | 0 | — |
| Extended stress | Basic | 100 | 85.9 | 167.3 | 0.4 | 15.1 | 182.9 | 6.11 | 165.2 | 227.8 | 272.0 | 524 | 90,917 | 839 | 0.58 |
| Extended stress | Full | 100 | 85.9 | 167.3 | 0.4 | 15.1 | 182.9 | 5.88 | 167.8 | 249.3 | 261.6 | 524 | 90,917 | 839 | 0.85 |

## Effect of presentation on throughput

The percentages compare FPS within each matched workload. Interpret low-sample deltas alongside frame tails, draw calls, and the documented software configuration.

| Setup | Workload | Basic vs Original | Full vs Original | Full vs Basic |
| --- | --- | ---: | ---: | ---: |
| desktop | Stationary | +19.3% | -6.6% | -21.7% |
| mobile-oriented | Stationary | +48.8% | +51.8% | +2.0% |
| mobile-oriented | Mass movement | +44.1% | +33.9% | -7.1% |
| mobile-oriented | Direction changes | +72.1% | +71.3% | -0.5% |
| mobile-oriented | Sustained combat | +19.7% | +19.8% | +0.0% |
| mobile-oriented | Mixed movement | +69.3% | +66.5% | -1.7% |
| mobile-oriented | Dense collision | +40.0% | +43.7% | +2.7% |
| mobile-oriented | Casualties and cleanup | +54.2% | +49.8% | -2.8% |
| mobile-oriented | Extended stress | +58.0% | +52.2% | -3.7% |

## Cleanup and resources

Redesigned CPU geometry is bounded to five cached sections per archetype, across a maximum of 15 shared geometries. Every measured clear reached zero active enemy models, collapse models, pose groups, and enemy instance-buffer capacity. Enemy geometry stays in the session cache for reuse. The engine's own painted geometry and materials may remain warm after clears. These are JS heap observations from Chromium and renderer resource counts.

| Workload | Mode | Wall seconds | WebGL geometries at start / end / clear | Scene materials at start / end / clear | JS heap start / peak / end MB | Enemy section capacity at end / clear |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Casualties and cleanup | Original | 15.5 | 244 / 246 / 246 | 51 / 51 / 51 | 39.6 / 47.0 / 43.5 | 0 / 0 |
| Casualties and cleanup | Basic | 10.0 | 246 / 246 / 246 | 51 / 51 / 51 | 36.2 / 50.6 / 39.2 | 1600 / 0 |
| Casualties and cleanup | Full | 10.3 | 246 / 246 / 246 | 51 / 51 / 51 | 48.9 / 62.2 / 37.6 | 1600 / 0 |
| Extended stress | Original | 46.6 | 254 / 248 / 248 | 55 / 51 / 51 | 35.5 / 63.3 / 57.5 | 0 / 0 |
| Extended stress | Basic | 29.5 | 254 / 248 / 248 | 55 / 51 / 51 | 30.3 / 62.5 / 31.0 | 1600 / 0 |
| Extended stress | Full | 30.6 | 251 / 248 / 248 | 54 / 51 / 51 | 36.5 / 61.0 / 31.1 | 1600 / 0 |

Browser verification exercised direct offline boot, invincible combat, sword sweep keyframes, casualty thresholds, collapse cleanup and restoration, elevation, and deterministic combat and navigation comparisons across the three modes. The protected duel recorded 18 enemy attacks and 16 allied attacks with zero HP loss on either side. See [smoke.json](smoke.json) and the [integration notes](../../docs/enemy-visual-laboratory.md).
