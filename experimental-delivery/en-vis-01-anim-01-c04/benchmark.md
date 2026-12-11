# Focused performance results

C03 and all three C04 presets used matched settings and deterministic seeds in each workload. Each cell has 16 measured renders with four simulation steps per render. Controller, pose and submission costs are CPU wall times per rendered frame. Software-WebGL results are sensitive to renderer scheduling.

| Workload | Preset | Submissions/s | Frame interval p50 / p95, ms | Controller CPU, ms | Pose/upload CPU, ms | Three.js CPU, ms | Draw calls | Triangles |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| combat | C03 | 3.39 | 289 / 561 | 1.43 | 0.34 | 5.54 | 755.4 | 157086 |
| combat | original | 3.38 | 296 / 345 | 1.59 | 0.47 | 6.00 | 755.4 | 157086 |
| combat | conservative | 3.68 | 272 / 489 | 2.88 | 0.18 | 3.92 | 755.4 | 157086 |
| combat | hold | 3.33 | 300 / 366 | 0.68 | 0.33 | 7.27 | 755.4 | 157086 |
| dense | hold | 2.30 | 397 / 792 | 4.82 | 2.74 | 4.56 | 741.8 | 186314 |
| dense | conservative | 2.08 | 476 / 599 | 4.39 | 0.47 | 7.19 | 741.8 | 186314 |
| dense | original | 2.07 | 461 / 665 | 3.83 | 0.57 | 3.85 | 741.8 | 186314 |
| dense | C03 | 2.32 | 463 / 565 | 6.19 | 0.88 | 4.12 | 741.8 | 186314 |

Both workloads matched C03’s authority hash and attack ledger across every preset. Cleanup returned all tracked visual counts to zero. The standalone booted with browser networking disabled and made zero HTTP requests. Physical-device rendering performance remains pending.

[Raw benchmark](benchmark.json)
