# EN-VIS-01-MESHY-02 performance comparison

Swift goes from 228 to 454 triangles per model. Three living Swift models add 678 triangles per full-health entity. Wisp goes from 324 to 776 triangles per model, including its sword, for 904 extra triangles per full-health entity. Brute stays at 312 triangles. All variants use five shared rigid batches per visible archetype in the fixed comparison cells.

The benchmark ran Full animation in headless Chromium on Linux with WebGL 2 and ANGLE SwiftShader. Shadows were off. Performance resolution used a 344 × 360 WebGL buffer and a 640 × 360 CSS viewport with touch emulation. All variants used the experimental scales and the same seeded layout, camera, and simulation steps. Each cell used eight warm-up frames and 24 measured frames, with 30 measured frames for combat. The order alternated by workload. At this sample size, single stalls can affect P95 and P99.

The authoritative snapshots and rendered populations matched across all three variants in every workload. Cleanup released all active enemy pose groups and instance batches. Draw calls and triangles represent the whole scene. Pose and upload time covers all enemy models. FPS is the rate of browser game render submissions.

| Workload | Variant | Enemies deployed | Enemy models avg | FPS | Median ms | P95 ms | P99 ms | Draw calls avg | Triangles avg | Enemy pose and upload ms avg |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | C02 Swift + Wisp | 60 | 120.0 | 5.92 | 170.7 | 237.1 | 237.5 | 413 | 44,004 | 1.03 |
| Stationary | Meshy Wisp | 60 | 120.0 | 5.14 | 182.3 | 268.3 | 282.6 | 413 | 62,084 | 1.12 |
| Stationary | Meshy Swift + Wisp | 60 | 120.0 | 6.51 | 150.2 | 201.9 | 278.1 | 413 | 75,644 | 1.66 |
| Mass movement | C02 Swift + Wisp | 60 | 120.0 | 7.56 | 124.1 | 166.7 | 171.6 | 413 | 44,004 | 0.61 |
| Mass movement | Meshy Wisp | 60 | 120.0 | 5.69 | 162.3 | 279.3 | 308.5 | 413 | 62,084 | 0.68 |
| Mass movement | Meshy Swift + Wisp | 60 | 120.0 | 6.49 | 153.8 | 191.9 | 194.5 | 413 | 75,644 | 0.59 |
| Repeated direction changes | C02 Swift + Wisp | 60 | 120.0 | 7.42 | 120.6 | 174.4 | 226.2 | 413 | 44,004 | 0.85 |
| Repeated direction changes | Meshy Wisp | 60 | 120.0 | 6.65 | 146.0 | 190.8 | 261.8 | 413 | 62,084 | 0.87 |
| Repeated direction changes | Meshy Swift + Wisp | 60 | 120.0 | 6.96 | 142.3 | 175.6 | 175.7 | 413 | 75,644 | 0.55 |
| Sustained combat | C02 Swift + Wisp | 36 | 56.7 | 4.08 | 238.9 | 296.9 | 315.8 | 774 | 145,549 | 0.41 |
| Sustained combat | Meshy Wisp | 36 | 56.7 | 3.67 | 264.1 | 340.9 | 396.6 | 774 | 154,574 | 1.16 |
| Sustained combat | Meshy Swift + Wisp | 36 | 56.7 | 3.76 | 265.3 | 311.1 | 334.1 | 774 | 160,420 | 0.64 |
| Dense mixed battlefield | C02 Swift + Wisp | 200 | 373.2 | 1.64 | 596.8 | 703.2 | 749.8 | 1,388 | 452,989 | 1.89 |
| Dense mixed battlefield | Meshy Wisp | 200 | 373.2 | 1.49 | 657.8 | 788.9 | 857.5 | 1,388 | 509,752 | 1.72 |
| Dense mixed battlefield | Meshy Swift + Wisp | 200 | 373.2 | 1.41 | 701.4 | 792.8 | 867.8 | 1,388 | 551,807 | 1.60 |

## Change from both C02 models to both Meshy models

- Stationary added 31,640 mean scene triangles (+71.9%) with the same mean draw-call count. Submission rate changed by +10.1% and P95 changed by -35.2 ms.
- Mass movement added 31,640 mean scene triangles (+71.9%) with the same mean draw-call count. Submission rate changed by -14.1% and P95 changed by +25.2 ms.
- Repeated direction changes added 31,640 mean scene triangles (+71.9%) with the same mean draw-call count. Submission rate changed by -6.2% and P95 changed by +1.2 ms.
- Sustained combat added 14,871 mean scene triangles (+10.2%) with the same mean draw-call count. Submission rate changed by -7.9% and P95 changed by +14.2 ms.
- Dense mixed battlefield added 98,818 mean scene triangles (+21.8%) with the same mean draw-call count. Submission rate changed by -14.3% and P95 changed by +89.6 ms.

The earlier run, made before the compact lineup label adjustment, returned the same geometry and draw calls. Dense FPS changed from 1.83 to 1.42 with both Meshy models in that run, and median frame time went from 532.6 to 713.4 ms. Dense rendering slowed in both runs. Stationary FPS varied between runs, including a change from 8.31 to 4.43 in the earlier run. Stationary estimates are sensitive to stalls at this capture length. Physical mobile acceptance remains pending. [Earlier source revision](https://github.com/dorgesilas/Veilwards/commit/6f227bf4487a887398e2e8941b20a9a4d9ba5d8b) · [Earlier captures](benchmark-initial.json) · [Raw final captures](benchmark.json)
