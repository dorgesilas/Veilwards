# EN-VIS-01-P01-C02 focused benchmark

The C02 rerun covers two matched cases and six captures. Repeated direction changes exercise the new support steps and gait. Dense movement and collision checks the combined cost at 200 enemies. The [C01 full benchmark](../en-vis-01-p01-c01/benchmark.md) remains available for its broader workload coverage.

Measured at source [`86d3b9cd7444154c8367d8d086dfe5c74169a815`](https://github.com/dorgesilas/Veilwards/commit/86d3b9cd7444154c8367d8d086dfe5c74169a815) in Linux headless Chromium with ANGLE SwiftShader and WebGL 2. The mobile-oriented setup used a 640 × 360 CSS viewport, emulated touch, a 344 × 360 WebGL buffer, Performance resolution at 1.0×, shadows off, and NAV-01 configuration C. Each cell warmed up for eight submissions and measured 24 render submissions. The engine stepped the same seeded scenario four times at 1/30 second between submissions. Short frame-time tails are sensitive to individual stalls.

The eye uses 12 triangles inside the existing head-and-torso section. Brute uses a shaded socket in that section. The redesigned triangle budgets are 228 per Swift, 324 per Wisp and 312 per Brute, across five shared rigid sections per archetype. Full mode computes per-model movement and turn blending on the CPU.

| Case | Mode | Enemies deployed | Enemy models | Allied models | FPS | Median ms | P95 ms | P99 ms | Draw calls | Triangles | Enemy pose and upload ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Repeated direction changes | Original | 50 | 50.0 | 0.0 | 6.51 | 157.7 | 179.2 | 237.4 | 706 | 102,924 | — |
| Repeated direction changes | Basic | 50 | 101.0 | 0.0 | 10.40 | 94.1 | 120.4 | 122.1 | 413 | 38,760 | 0.94 |
| Repeated direction changes | Full | 50 | 101.0 | 0.0 | 11.94 | 89.4 | 97.5 | 98.6 | 413 | 38,760 | 0.38 |
| Dense movement and collision | Original | 200 | 190.0 | 179.8 | 1.32 | 762.6 | 825.6 | 876.0 | 2,548 | 698,330 | — |
| Dense movement and collision | Basic | 200 | 373.2 | 179.8 | 1.77 | 563.3 | 629.9 | 677.5 | 1,388 | 452,989 | 1.49 |
| Dense movement and collision | Full | 200 | 373.2 | 179.8 | 1.74 | 545.6 | 758.7 | 758.8 | 1,388 | 452,989 | 2.06 |

- Repeated direction changes averaged 6.51 FPS in Original, 10.40 in Basic and 11.94 in Full. The Full-versus-Basic change was +14.8%.
- Dense movement and collision averaged 1.32 FPS in Original, 1.77 in Basic and 1.74 in Full. The Full-versus-Basic change was -1.7%.


Clearing disposed all active enemy instance buffers and removed all pose groups in each capture. The shared geometry cache remained available for reuse. The software-rendered numbers characterize this harness. Physical mobile performance remains pending. [Raw capture data](benchmark.json)
