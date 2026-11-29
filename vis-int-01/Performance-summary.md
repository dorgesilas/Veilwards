# VIS-INT-01 matched software rendering

The original comparison used the implementation commit’s runtime and accepted REL-04-M on the same Chromium 156 ANGLE SwiftShader backend. Each sequential run used a 640 × 360 viewport and framebuffer, DPR 1, shadows enabled, Fast spheres and selective receivers, terrain batching, opaque silhouette instancing, and 4.5 seconds of warmup followed by an 8.5-second capture. The camera and the mixed idle roster on authored terrain were identical at each population. The candidate used the VIS-04C refined sword and class standards. Simulation effects were isolated with the matched fixture paused in combat presentation. The simulation column measures the paused update path.

| Figures | Case | Render FPS | Interval median / p95 ms | Scene prep / submission ms | Idle sim ms | Draws | Triangles | GPU geoms / textures | Scene mats | Animated cloths / animation CPU ms |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 50 | baseline | 3.882 | 271.50 / 324.6 | 2.045 / 18.645 | 0.030 | 1,735 | 185,672 | 24 / 3 | 207 | — |
| 50 | animated | 3.882 | 258.10 / 364.2 | 1.594 / 15.991 | 0.033 | 1,672 | 181,540 | 33 / 9 | 206 | 9 / 0.009 |
| 100 | baseline | 3.059 | 350.10 / 381.0 | 2.238 / 26.050 | 0.027 | 2,211 | 334,544 | 24 / 3 | 301 | — |
| 100 | animated | 3.059 | 326.00 / 392.4 | 2.542 / 21.988 | 0.035 | 2,108 | 328,132 | 43 / 11 | 298 | 19 / 0.035 |
| 200 | baseline | 2.118 | 497.40 / 549.6 | 5.422 / 32.200 | 0.022 | 3,095 | 634,692 | 24 / 3 | 487 | — |
| 200 | static | 2.235 | 465.75 / 554.6 | 3.921 / 33.768 | 0.021 | 2,882 | 621,520 | 63 / 11 | 484 | 0 / 0.005 |
| 200 | animated | 2.235 | 463.45 / 664.9 | 3.874 / 31.653 | 0.016 | 2,882 | 621,520 | 63 / 11 | 484 | 39 / 0.058 |

At 200 figures the animated candidate submitted 213 fewer draws and 13,172 fewer triangles per render and had the same software render rate as the static candidate. The additional 39 resident geometries are carrier cloth meshes. The artwork shares textures across carriers. Mean measured deformation cost was 0.058 ms per render with motion and 0.005 ms with static cloth. The 200-figure animated run had a longer p95 interval in this short window. The repeats below put that result in context.

Each report records the source revision, settings, backend, full timing and population trajectories. The baseline was exported from Git with the accepted commit explicitly supplied to its original build script, whose archive provenance field reports an unspecified dirty state. [Raw matched captures](Matched-performance.json)


## Repeated 200-figure comparison

The recovered follow-up runs used the exact final candidate `8a83d29` and REL-04-M, 4.5 seconds of warmup, and a 15-second measurement window. The run order was baseline, static, animated, animated, static, baseline. The workload and renderer settings matched the original comparison. Each row reports software render submissions per second and CPU wall timings for that case.

| Case | Render FPS | Median / p95 / p99 interval (ms) | Mean scene preparation / Three.js submission (ms) | Mean idle simulation (ms) | Mean cloth deformation (ms) |
|---|---:|---:|---:|---:|---:|
| baseline | 1.867 | 541.40 / 702.2 / 754.8 | 3.696 / 36.311 | 0.011 | — |
| static | 1.933 | 545.80 / 629.5 / 631.9 | 5.748 / 39.462 | 0.031 | 0.010 |
| animated | 2.000 | 519.20 / 580.2 / 589.9 | 5.113 / 35.943 | 0.023 | 0.073 |
| animated | 1.933 | 557.10 / 589.9 / 601.4 | 4.293 / 38.093 | 0.017 | 0.028 |
| static | 1.867 | 552.00 / 724.3 / 737.3 | 5.532 / 39.136 | 0.039 | 0.014 |
| baseline | 1.933 | 530.15 / 592.5 / 703.4 | 4.814 / 38.117 | 0.014 | — |

The animated candidate held the 2,882 draw count, with 1.933–2.000 submissions/s versus 1.867–1.933 for the baseline. Its median frame intervals spanned 519.2–557.1 ms and overlapped the baseline’s 530.15–541.4 ms. Its p95 and p99 were lower in both repeats than in either baseline repeat. The earlier tail spike did not recur. These are short captures with 27–29 measured intervals per repeat. They establish comparative software evidence and leave physical performance open. [Raw repeats](evidence/Performance-200-repeats.json)

## Customized appearance and mesh census

The continuation reran the same 200-figure candidate setup twice for 15 seconds, with animated standards active in both runs. The custom run set all 13 weapon channels and uniform, head, helmet, and mitt palette masters across the three archetypes. It activated the split lance shaft, accounting for 720 additional triangles. All 39 standards remained animated.

| Appearance | Render FPS | Median / p95 interval (ms) | Draws / triangles | Scene preparation / submission (ms) | Idle simulation (ms) |
|---|---:|---:|---:|---:|---:|
| animated | 1.933 | 528.7 / 588.0 | 2,882 / 621,520 | 5.424 / 36.914 | 0.028 |
| custom-animated | 2.067 | 498.9 / 534.1 | 2,838 / 622,240 | 3.781 / 27.410 | 0.016 |

A separate short inventory counted visible Three.js mesh objects after the same fixed scene rendered. An instanced mesh counts as one object. The last column counts its active instance entries across all instanced meshes, including terrain.

| Case | Visible mesh objects | Non-instanced meshes | Instanced meshes | Instance entries |
|---|---:|---:|---:|---:|
| baseline | 1,667 | 1,658 | 9 | 2,412 |
| animated | 1,454 | 1,444 | 10 | 2,417 |
| custom-animated | 1,410 | 1,399 | 11 | 2,462 |

The sampled custom palette completed with stable conditions and no draw or frame-interval increase in its paired window. The custom case used one extra GPU geometry and the same 11 GPU textures. Mean cloth deformation was 0.074 ms per custom render and 0.045 ms in its paired animated run. These samples cover the exercised palette and layout. [Custom capture](evidence/Performance-200-custom.json) · [Mesh inventory](evidence/Performance-200-mesh-inventory.json)
