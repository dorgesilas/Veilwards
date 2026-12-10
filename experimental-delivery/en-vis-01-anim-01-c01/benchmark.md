# EN-VIS-01-ANIM-01-C01 matched performance

The published ANIM-01 and C01 Solo builds ran the Full Meshy roster with matched scales, seeded workloads, simulation steps, camera and graphics settings. Authoritative snapshots matched in every pair. The combat workloads used aggression-enabled combat. Passive guard persistence was checked in a separate scenario with one real allied hit and is the intended behavioral difference. Both builds cleared the active enemy batches and instance capacity after each workload.

Headless Chromium used ANGLE SwiftShader with WebGL 2, a 640 × 360 CSS touch viewport, a 344 × 360 framebuffer and shadows off. Each capture had 8 warm-up submissions and 24–30 measured submissions. The order alternated by workload. FPS measures game render submissions. P95 and P99 are sensitive to individual stalls at this sample size.

| Workload | Build | Enemies | Steps per frame | Live figures avg | Falling avg | Draw calls avg | Triangles avg | FPS | Median ms | P95 ms | P99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | ANIM-01 | 36 | 1 | 72.0 | 0.0 | 413.0 | 57,324 | 9.10 | 107.2 | 139.8 | 148.5 |
| Stationary | C01 | 36 | 1 | 72.0 | 0.0 | 413.0 | 57,324 | 10.32 | 96.8 | 110.9 | 116.7 |
| Mass march | ANIM-01 | 48 | 3 | 96.0 | 0.0 | 413.0 | 72,724 | 8.95 | 105.6 | 148.8 | 157.8 |
| Mass march | C01 | 48 | 3 | 96.0 | 0.0 | 413.0 | 72,724 | 9.14 | 109.7 | 140.2 | 157.7 |
| Repeated turns | ANIM-01 | 48 | 4 | 96.0 | 0.0 | 413.0 | 72,724 | 10.32 | 96.8 | 112.6 | 113.3 |
| Repeated turns | C01 | 48 | 4 | 96.0 | 0.0 | 413.0 | 72,724 | 10.07 | 97.8 | 113.0 | 134.3 |
| Sustained combat | ANIM-01 | 36 | 5 | 56.7 | 1.2 | 774.4 | 167,908 | 5.00 | 194.5 | 249.4 | 249.4 |
| Sustained combat | C01 | 36 | 5 | 56.7 | 1.2 | 774.4 | 167,908 | 4.93 | 196.3 | 274.5 | 283.4 |
| Dense combat | ANIM-01 | 200 | 4 | 373.2 | 3.1 | 1387.5 | 592,152 | 1.72 | 569.7 | 728.4 | 756.0 |
| Dense combat | C01 | 200 | 4 | 373.2 | 3.1 | 1387.5 | 592,152 | 1.67 | 584.7 | 713.7 | 725.9 |

## CPU breakdown

CPU wall time is per submission. The controller number includes all simulation ticks in the submission. The target and strike observations occur inside the simulation and use its separate timer. Enemy draw preparation evaluates the sampled pose and packs instance transforms. Batch finalization marks instance buffers for transfer. The combined enemy number sums controller, enemy draw preparation and batch finalization. Three.js submission is whole-scene CPU wall time, including driver time inside the call. The environment reported no WebGL execution timing.

| Workload | Build | Enemy controller ms | Enemy draw preparation ms | Batch finalization ms | Combined enemy ms | Three.js submission ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Stationary | ANIM-01 | 0.104 | 0.292 | 0.042 | 0.438 | 1.679 |
| Stationary | C01 | 0.129 | 0.254 | 0.046 | 0.429 | 1.346 |
| Mass march | ANIM-01 | 0.667 | 0.317 | 0.033 | 1.017 | 2.183 |
| Mass march | C01 | 0.500 | 0.346 | 0.029 | 0.875 | 1.204 |
| Repeated turns | ANIM-01 | 0.650 | 0.438 | 0.031 | 1.119 | 1.131 |
| Repeated turns | C01 | 0.619 | 0.327 | 0.004 | 0.950 | 1.177 |
| Sustained combat | ANIM-01 | 0.890 | 0.293 | 0.040 | 1.223 | 2.677 |
| Sustained combat | C01 | 0.930 | 0.220 | 0.030 | 1.180 | 2.597 |
| Dense combat | ANIM-01 | 2.304 | 0.963 | 0.033 | 3.300 | 5.004 |
| Dense combat | C01 | 4.150 | 2.467 | 0.046 | 6.663 | 4.604 |

## C01 versus ANIM-01

- Stationary changed by +13.4% in submission rate and -28.9 ms in P95 frame time.
- Mass march changed by +2.1% in submission rate and -8.6 ms in P95 frame time.
- Repeated turns changed by -2.4% in submission rate and +0.4 ms in P95 frame time.
- Sustained combat changed by -1.4% in submission rate and +25.1 ms in P95 frame time.
- Dense combat changed by -2.8% in submission rate and -14.7 ms in P95 frame time.

These are software-rendered measurements. Physical mobile performance and owner acceptance remain pending. [Raw matched captures](benchmark.json)
