# EN-VIS-01-MESHY-01 performance comparison

[Source under test](https://github.com/dorgesilas/Veilwards/commit/8128bb42f9d70d5cc44a984e72f2477ec479e8c7)

The Meshy Wisp uses 776 triangles including its 36-triangle sword. C02 uses 324 triangles including its sword. Both variants render five shared sections per model and two models per living Wisp before casualties. Swift and Brute use their C02 meshes. The authoritative snapshots and model populations matched in all five workload pairs.

The benchmark used headless Chromium on Linux with ANGLE SwiftShader, WebGL 2, Full animation, shadows off, and Performance resolution at 1.0×. The CSS viewport was 640 × 360 with touch emulation, and the WebGL buffer was 344 × 360. Each pair used the same seeded mixed lineup, camera, and fixed simulation steps. Each variant warmed up for eight submissions, followed by 24 measured submissions, or 30 for combat. At this sample size the upper percentiles are sensitive to individual stalls.

Pose and upload timing covers all enemy models, including Swift and Brute. Draw calls and triangles count the whole scene. FPS measures browser render submissions per second.

| Workload | Variant | Enemies deployed | Enemy models avg | FPS | Median ms | P95 ms | P99 ms | Draw calls avg | Triangles avg | Pose and upload ms avg |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | C02 | 60 | 120.0 | 9.30 | 103.9 | 150.4 | 152.8 | 413 | 44,004 | 1.00 |
| Stationary | Meshy | 60 | 120.0 | 7.49 | 129.9 | 159.7 | 160.4 | 413 | 62,084 | 0.74 |
| Mass movement | C02 | 60 | 120.0 | 9.15 | 106.0 | 149.0 | 152.4 | 413 | 44,004 | 0.50 |
| Mass movement | Meshy | 60 | 120.0 | 6.94 | 128.3 | 206.7 | 212.9 | 413 | 62,084 | 0.65 |
| Repeated direction changes | C02 | 60 | 120.0 | 8.01 | 104.4 | 212.1 | 260.3 | 413 | 44,004 | 0.70 |
| Repeated direction changes | Meshy | 60 | 120.0 | 7.86 | 118.0 | 160.5 | 161.9 | 413 | 62,084 | 0.47 |
| Sustained combat | C02 | 36 | 56.7 | 4.34 | 224.9 | 268.1 | 284.2 | 774 | 145,549 | 0.40 |
| Sustained combat | Meshy | 36 | 56.7 | 4.32 | 226.0 | 270.8 | 302.0 | 774 | 154,574 | 0.39 |
| Dense mixed battlefield | C02 | 200 | 373.2 | 1.60 | 608.8 | 801.4 | 842.0 | 1,388 | 452,989 | 2.04 |
| Dense mixed battlefield | Meshy | 200 | 373.2 | 1.40 | 700.7 | 789.2 | 833.3 | 1,388 | 509,752 | 1.54 |

- Stationary changed by -19.5% in submission rate and +41.1% in submitted triangles.
- Mass movement changed by -24.1% in submission rate and +41.1% in submitted triangles.
- Repeated direction changes changed by -1.8% in submission rate and +41.1% in submitted triangles.
- Sustained combat changed by -0.5% in submission rate and +6.2% in submitted triangles.
- Dense mixed battlefield changed by -12.7% in submission rate and +12.5% in submitted triangles.

The capture pairs used the same software renderer and clear the enemy instance buffers and pose groups at the end of each run. These short captures establish the cost in this setup. Physical mobile performance remains open. [Raw captures](benchmark.json)
