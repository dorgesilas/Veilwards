# Focused performance comparison

All cases used the same hardware, seeded scene, graphics settings and simulation steps per frame. These short software-WebGL captures recorded 18 frames per cell. Submission rate includes software graphics work. Animation controller and Three.js submission numbers are CPU wall times per rendered frame.

| Scenario | Preset | Submissions/s | Frame interval p50 / p95 / p99, ms | Controller CPU, ms | Pose/upload CPU, ms | Three.js CPU, ms | Calls | Triangles |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| march | C02 | 5.98 | 180 / 300 / 300 | 0.67 | 0.44 | 3.12 | 413.0 | 41924 |
| march | C03 legacy | 5.77 | 177 / 322 / 322 | 0.91 | 0.31 | 4.31 | 413.0 | 41924 |
| march | C03 experimental | 4.29 | 195 / 706 / 706 | 1.11 | 0.48 | 2.43 | 413.0 | 41924 |
| combat | C03 experimental | 1.62 | 615 / 1168 / 1168 | 2.82 | 1.26 | 19.02 | 756.3 | 156876 |
| combat | C03 legacy | 1.96 | 434 / 886 / 886 | 3.44 | 0.66 | 9.73 | 758.3 | 156479 |
| combat | C02 | 2.81 | 350 / 738 / 738 | 1.82 | 5.66 | 5.12 | 758.3 | 156479 |
| dense | C02 | 1.84 | 533 / 600 / 600 | 6.47 | 2.60 | 5.91 | 856.7 | 247587 |
| dense | C03 legacy | 1.80 | 582 / 665 / 665 | 9.93 | 0.81 | 4.64 | 856.7 | 247587 |
| dense | C03 experimental | 1.87 | 530 / 609 / 609 | 3.96 | 0.77 | 6.36 | 854.2 | 247494 |

Legacy reach at Refined matched C02 authority in each workload, including the action ledger. Experimental reach can change combat positions, health and model populations by stopping pursuit earlier and permitting more attacks. Rendering differences in combat-heavy cells can reflect those new outcomes. Every marked cleanup counter returned to zero. The offline smoke made zero HTTP requests.

[Raw measurements](benchmark.json)
