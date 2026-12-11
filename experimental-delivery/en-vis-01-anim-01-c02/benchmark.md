# Matched C01 and C02 performance

Each pair used the same renderer, graphics settings, scene seed, visual scale, and number of fixed simulation steps per frame. Both versions used all three Meshy models, Full presentation, shadows off, and the Performance resolution preset. Chromium used software WebGL. Submission rates describe this test environment. The measured CPU phases include actual wall scheduling and can vary with software raster load.

| Workload | Enemy armies | C01 → C02 submissions/s | p50 / p95 / p99 frame interval, ms | C01 → C02 controller CPU, ms | C01 → C02 pose and upload CPU, ms | C01 → C02 Three.js submission CPU, ms | Draw calls C01 → C02 | Scene triangles C01 → C02 |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Stationary | 36 | 8.00 → 7.38 | 112 / 177 / 187 → 119 / 190 / 237 | 0.09 → 0.17 | 0.37 → 0.50 | 2.87 → 1.99 | 413.0 → 413.0 | 57,324 → 57,324 |
| Mass march | 48 | 6.02 → 6.95 | 147 / 299 / 374 → 124 / 163 / 253 | 0.75 → 1.08 | 0.56 → 0.88 | 3.05 → 4.37 | 413.0 → 413.0 | 72,724 → 72,724 |
| Repeated turns | 48 | 6.89 → 6.71 | 138 / 178 / 192 → 140 / 203 / 292 | 0.86 → 1.50 | 0.41 → 1.49 | 2.68 → 1.76 | 413.0 → 413.0 | 72,724 → 72,724 |
| Combat | 36 | 3.80 → 3.90 | 257 / 297 / 323 → 259 / 314 / 329 | 0.95 → 1.74 | 0.33 → 0.32 | 3.35 → 3.44 | 774.4 → 774.4 | 167,908 → 167,908 |
| Dense mixed | 200 | 0.90 → 1.23 | 1156 / 1561 / 1611 → 796 / 904 / 965 | 5.79 → 7.40 | 2.46 → 1.61 | 9.54 → 7.87 | 1387.5 → 1387.5 | 592,152 → 592,152 |

CPU values are means per rendered frame. The controller column includes all simulation steps in that frame. The pose column covers model transforms and instance uploads. The Three.js submission column is CPU wall time, with software renderer scheduling and any wait it induces. GPU completion and physical presentation time require different measurements.

The five workload pairs matched authoritative state and attack ledgers byte-for-byte before hashing. Batch, group and active enemy counts returned to zero on clear for every pair. The scene triangle and draw call columns include the field and allies.

Controller CPU increased in every pair. The increase ranged from 0.08 ms per frame in the stationary test to 1.61 ms per frame in the dense stress test. Frame submission rates varied in both directions, with identical draw calls and triangle counts.

This controlled benchmark supplements the live right-click replays. Physical mobile performance remains pending.

[Raw JSON](benchmark.json)
