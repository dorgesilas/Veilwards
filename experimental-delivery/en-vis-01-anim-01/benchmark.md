# EN-VIS-01-ANIM-01 matched performance

The published MESHY-03 and ANIM-01 Solo builds ran the full-animation Meshy roster with the same display scales, seeded scenarios, viewport, camera and graphics settings. All five workload pairs ended in the same authoritative snapshot. Both builds released active enemy batches, pose groups and instance capacity on cleanup.

Headless Chromium used ANGLE SwiftShader with WebGL 2, a 640 × 360 CSS touch viewport, a 344 × 360 framebuffer, and shadows off. Each capture used eight warm-up submissions, followed by 24–30 measured submissions. Each measured submission carried the workload's fixed number of simulation steps. The order alternated by workload. Frame-time tails in these short software-rendered captures are sensitive to individual stalls. FPS measures render submissions.

| Workload | Build | Deployed | Steps/frame | Live figures avg | Falling avg | Draw calls avg | Triangles avg | FPS | Median ms | P95 ms | P99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | MESHY-03 | 36 | 1 | 72.0 | 0.0 | 413.0 | 57,324 | 6.40 | 141.6 | 242.0 | 272.8 |
| Stationary | ANIM-01 | 36 | 1 | 72.0 | 0.0 | 413.0 | 57,324 | 8.24 | 117.0 | 146.4 | 146.8 |
| Mass march | MESHY-03 | 48 | 3 | 96.0 | 0.0 | 413.0 | 72,724 | 7.07 | 141.3 | 179.4 | 192.0 |
| Mass march | ANIM-01 | 48 | 3 | 96.0 | 0.0 | 413.0 | 72,724 | 5.96 | 159.5 | 297.5 | 309.5 |
| Repeated turns | MESHY-03 | 48 | 4 | 96.0 | 0.0 | 413.0 | 72,724 | 6.56 | 154.1 | 190.0 | 193.1 |
| Repeated turns | ANIM-01 | 48 | 4 | 96.0 | 0.0 | 413.0 | 72,724 | 5.13 | 188.0 | 251.4 | 295.5 |
| Sustained combat | MESHY-03 | 36 | 5 | 56.7 | 1.2 | 774.4 | 167,908 | 3.49 | 275.8 | 367.2 | 588.3 |
| Sustained combat | ANIM-01 | 36 | 5 | 56.7 | 1.2 | 774.4 | 167,908 | 3.25 | 293.5 | 428.5 | 448.0 |
| Dense combat | MESHY-03 | 200 | 4 | 373.2 | 3.6 | 1387.5 | 592,419 | 1.29 | 763.4 | 860.1 | 928.1 |
| Dense combat | ANIM-01 | 200 | 4 | 373.2 | 3.1 | 1387.5 | 592,152 | 1.02 | 913.8 | 1458.8 | 1914.1 |

## CPU breakdown

All times are CPU wall milliseconds per submission. MESHY-03 evaluates pose during enemy draw preparation, which also packs the instance transforms. ANIM-01 measures its controller separately across all simulation steps in a submission. Combined enemy CPU adds controller, enemy draw preparation, and batch finalization. Batch finalization marks instance buffers for transfer. Three.js submission covers the whole scene, including driver time during the call. WebGL execution timing was unavailable in this environment.

| Workload | Build | Controller ms | Enemy draw prep ms | Batch finalization ms | Combined enemy ms | Three.js submission ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Stationary | MESHY-03 | In draw prep | 0.529 | 0.046 | 0.575 | 4.312 |
| Stationary | ANIM-01 | 0.112 | 0.304 | 0.075 | 0.491 | 1.667 |
| Mass march | MESHY-03 | In draw prep | 1.408 | 0.029 | 1.437 | 1.696 |
| Mass march | ANIM-01 | 0.658 | 0.517 | 0.033 | 1.208 | 2.454 |
| Repeated turns | MESHY-03 | In draw prep | 1.615 | 0.038 | 1.653 | 2.419 |
| Repeated turns | ANIM-01 | 1.127 | 0.554 | 0.023 | 1.704 | 2.842 |
| Sustained combat | MESHY-03 | In draw prep | 1.390 | 0.060 | 1.450 | 4.997 |
| Sustained combat | ANIM-01 | 1.083 | 0.487 | 0.067 | 1.637 | 4.347 |
| Dense combat | MESHY-03 | In draw prep | 2.308 | 0.138 | 2.446 | 5.963 |
| Dense combat | ANIM-01 | 5.087 | 2.150 | 0.071 | 7.308 | 6.229 |

## ANIM-01 versus MESHY-03

- Stationary changed by +28.9% in submission rate and -95.6 ms in P95 frame time.
- Mass march changed by -15.7% in submission rate and +118.1 ms in P95 frame time.
- Repeated turns changed by -21.7% in submission rate and +61.4 ms in P95 frame time.
- Sustained combat changed by -6.9% in submission rate and +61.3 ms in P95 frame time.
- Dense combat changed by -20.7% in submission rate and +598.7 ms in P95 frame time.

The two builds use the same geometry. A different collapse start time can change the number of falling figures submitted in a captured frame. Physical mobile performance remains pending. [Raw captures](benchmark.json)
