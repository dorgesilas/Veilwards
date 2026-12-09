# EN-VIS-01-MESHY-03 matched performance

Each workload ran the archival Original placeholders, the full-animation C02 roster, and the full-animation Meshy roster. Procedural and Meshy used the same 110% / 150% / 180% crown heights. Original uses its archival dimensions and one placeholder per living enemy. In both redesigned modes a full-health Swift has three figures, Wisp two, and Brute one.

The three variants shared the same seeded deployment, camera, simulation steps, graphics configuration and viewport within each workload. All five sets produced identical authoritative snapshots. The two redesigned rosters matched model and part populations as well as draw-call counts. By the end of cleanup all three had zero active enemy instances, pose groups, enemy batches and enemy instance capacity. Shared geometry and material caches remained available for future spawns.

The benchmark ran on Linux headless Chromium with WebGL 2 and ANGLE SwiftShader, a 640 × 360 CSS touch-emulated viewport, a 344 × 360 framebuffer at Performance resolution, and shadows off. Each cell warmed up for eight submissions and measured 24 submissions, with 30 for sustained combat. The order reversed every other workload. P95 and P99 at this sample size are sensitive to individual stalls. FPS here measures game render submissions.

| Workload | Roster | Enemies deployed | Live figures avg | Falling figures avg | Draw calls avg | Triangles avg | FPS | Median ms | P95 ms | P99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Original | 60 | 60.0 | 0.0 | 763.0 | 121,284 | 5.18 | 191.0 | 284.4 | 291.6 |
| Stationary | C02 procedural | 60 | 120.0 | 0.0 | 413.0 | 44,004 | 8.86 | 107.6 | 149.9 | 161.3 |
| Stationary | Full Meshy | 60 | 120.0 | 0.0 | 413.0 | 88,124 | 7.04 | 133.4 | 170.5 | 199.1 |
| Mass movement | Original | 60 | 60.0 | 0.0 | 763.0 | 121,284 | 5.93 | 168.8 | 200.7 | 219.8 |
| Mass movement | C02 procedural | 60 | 120.0 | 0.0 | 413.0 | 44,004 | 9.60 | 102.7 | 119.5 | 145.5 |
| Mass movement | Full Meshy | 60 | 120.0 | 0.0 | 413.0 | 88,124 | 6.48 | 156.4 | 172.9 | 175.5 |
| Repeated direction changes | Original | 60 | 60.0 | 0.0 | 765.9 | 121,284 | 6.00 | 167.8 | 189.4 | 193.5 |
| Repeated direction changes | C02 procedural | 60 | 120.0 | 0.0 | 413.0 | 44,004 | 8.85 | 108.5 | 143.4 | 146.2 |
| Repeated direction changes | Full Meshy | 60 | 120.0 | 0.0 | 413.0 | 88,124 | 7.06 | 134.2 | 182.7 | 187.5 |
| Sustained combat | Original | 36 | 31.7 | 0.0 | 974.9 | 187,700 | 3.58 | 276.2 | 324.6 | 347.1 |
| Sustained combat | C02 procedural | 36 | 56.7 | 1.2 | 774.4 | 145,549 | 4.27 | 218.9 | 296.2 | 341.2 |
| Sustained combat | Full Meshy | 36 | 56.7 | 1.2 | 774.4 | 167,908 | 3.89 | 260.9 | 299.1 | 311.7 |
| Dense mixed battlefield | Original | 200 | 190.0 | 0.0 | 2,547.9 | 698,330 | 1.32 | 749.6 | 839.2 | 840.0 |
| Dense mixed battlefield | C02 procedural | 200 | 373.2 | 3.6 | 1,387.5 | 452,989 | 1.57 | 619.7 | 773.2 | 781.6 |
| Dense mixed battlefield | Full Meshy | 200 | 373.2 | 3.6 | 1,387.5 | 592,419 | 1.34 | 713.4 | 936.8 | 1031.7 |

## CPU and rendering measurements

Enemy draw preparation covers pose evaluation and object or instance transforms. Enemy batch finalization includes marking the instance buffers for transfer. The Three.js scene submission measurement is whole-scene CPU wall time, including any driver wait. The WebGL timer column describes main scene, shadows and selection-outline execution where available. All values are mean milliseconds per measured submission or per completed WebGL sample.

| Workload | Roster | Enemy draw prep ms | Enemy batch finalization ms | Three.js submission ms | WebGL execution ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Stationary | Original | 1.39 | 0.00 | 3.97 | Unavailable |
| Stationary | C02 procedural | 0.59 | 0.03 | 1.45 | Unavailable |
| Stationary | Full Meshy | 0.54 | 0.01 | 1.25 | Unavailable |
| Mass movement | Original | 1.95 | 0.00 | 2.05 | Unavailable |
| Mass movement | C02 procedural | 0.55 | 0.04 | 1.16 | Unavailable |
| Mass movement | Full Meshy | 0.57 | 0.06 | 1.11 | Unavailable |
| Repeated direction changes | Original | 1.31 | 0.00 | 1.83 | Unavailable |
| Repeated direction changes | C02 procedural | 0.63 | 0.03 | 1.60 | Unavailable |
| Repeated direction changes | Full Meshy | 0.53 | 0.00 | 1.34 | Unavailable |
| Sustained combat | Original | 0.68 | 0.00 | 5.59 | Unavailable |
| Sustained combat | C02 procedural | 0.37 | 0.03 | 3.55 | Unavailable |
| Sustained combat | Full Meshy | 0.56 | 0.03 | 4.14 | Unavailable |
| Dense mixed battlefield | Original | 3.08 | 0.00 | 11.07 | Unavailable |
| Dense mixed battlefield | C02 procedural | 1.93 | 0.05 | 6.15 | Unavailable |
| Dense mixed battlefield | Full Meshy | 1.45 | 0.02 | 5.47 | Unavailable |

WebGL timer availability. EXT_disjoint_timer_query_webgl2 unavailable.

## Change from C02 to the full Meshy roster

- Stationary submitted 44,120 extra scene triangles (+100.3%). Submission rate changed by -20.6%, and P95 frame time changed by +20.6 ms.
- Mass movement submitted 44,120 extra scene triangles (+100.3%). Submission rate changed by -32.5%, and P95 frame time changed by +53.4 ms.
- Repeated direction changes submitted 44,120 extra scene triangles (+100.3%). Submission rate changed by -20.2%, and P95 frame time changed by +39.3 ms.
- Sustained combat submitted 22,359 extra scene triangles (+15.4%). Submission rate changed by -8.9%, and P95 frame time changed by +2.9 ms.
- Dense mixed battlefield submitted 139,430 extra scene triangles (+30.8%). Submission rate changed by -14.4%, and P95 frame time changed by +163.6 ms.

Physical mobile performance and owner acceptance are pending. [Exact source](https://github.com/dorgesilas/Veilwards/commit/3f35dd7247ccdcc0505f73fcf26cd3d4ee71cb3a) · [Raw captures](benchmark.json)
