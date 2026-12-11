# OPT-01 performance evidence

## Results in brief

In the primary 50-army dense workload with shadows, controller cost was 0.284 ms per step versus 0.421 in C04 and 0.490 in Checkpoint A. P95 submission interval was 493.8 ms versus 530.0 ms in C04. OPT-01 retains A’s six extra shadow draws. One initial shadows-on OPT-01 combat window had a 1,889.9 ms frame interval alongside a 1,799.4 ms SwiftShader elapsed query. Other intervals were much shorter. The interleaved recheck below preserves the original capture and tests whether the tail reproduces with build order reversed.

## Test conditions

Headless Chromium 156 on Linux used ANGLE Vulkan SwiftShader, a CPU renderer. The container had a two-CPU quota and the browser reported three logical processors. The matched mobile-shaped viewport was 480 × 320 at DPR 1, using the Performance resolution preset and a 1,024-pixel directional shadow map when enabled. All builds used the redesigned Meshy roster at the C04 settings. Physical mobile and hardware-accelerated performance remain open.

The primary matrix contains 24 windows of 64 measured submissions after 12 warm-up renders. Each window ran 14.8–33.3 seconds and advanced 8.533 simulation seconds in exactly four 1/30-second simulation ticks per render. C04 and Checkpoint A order reversed between runs. OPT-01 was captured after those references with the same browser configuration and scenarios. Primary authority snapshots and attack ledgers matched by scenario and repetition.

## Primary frame intervals · ms

| Workload | Shadows | Build | Mean¹ | Median | P95 | P99 | Submissions/s across runs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Combat 25 | Off | C04 | 282.9 | 286.4 | 365.9 | 469.6 | 3.66 / 3.42 |
| Combat 25 | Off | Checkpoint A | 273.0 | 274.3 | 382.4 | 422.3 | 3.80 / 3.54 |
| Combat 25 | Off | OPT-01 | 249.8 | 232.6 | 373.4 | 594.1 | 4.33 / 3.72 |
| Combat 25 | On | C04 | 419.1 | 395.5 | 613.2 | 887.8 | 2.46 / 2.31 |
| Combat 25 | On | Checkpoint A | 387.4 | 368.1 | 591.9 | 774.9 | 2.67 / 2.50 |
| Combat 25 | On | OPT-01 | 382.0 | 344.2 | 536.8 | 1158.4 | 3.00 / 2.32 |
| Dense 50 | Off | C04 | 316.1 | 307.8 | 483.6 | 565.2 | 3.14 / 3.18 |
| Dense 50 | Off | Checkpoint A | 341.5 | 336.8 | 442.7 | 604.0 | 3.06 / 2.81 |
| Dense 50 | Off | OPT-01 | 301.1 | 297.2 | 386.0 | 504.9 | 3.42 / 3.23 |
| Dense 50 | On | C04 | 447.5 | 437.4 | 530.0 | 736.1 | 2.33 / 2.15 |
| Dense 50 | On | Checkpoint A | 493.8 | 470.8 | 642.3 | 984.1 | 1.92 / 2.14 |
| Dense 50 | On | OPT-01 | 430.8 | 424.5 | 493.8 | 766.4 | 2.26 / 2.39 |

¹ Mean divides capture wall duration by submission count for each run, including the capture boundaries. Median, P95 and P99 come from the 63 recorded inter-submission intervals. The table averages each statistic across two runs. The browser does not expose physical display presentation here.

## Interleaved combat tail recheck · shadows on

| Workload | Shadows | Build | Mean¹ | Median | P95 | P99 | Submissions/s across runs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Combat 25 | On | C04 | 361.6 | 359.2 | 464.5 | 565.6 | 2.86 / 2.68 |
| Combat 25 | On | Checkpoint A | 350.0 | 346.0 | 407.5 | 447.1 | 2.79 / 2.93 |
| Combat 25 | On | OPT-01 | 335.8 | 326.6 | 403.1 | 641.2 | 2.98 / 2.98 |

Per-run P99 in milliseconds was C04 601.3 / 530.0, Checkpoint A 434.0 / 460.1, OPT-01 643.5 / 638.9. The recheck alternated build order and matched the original 25-army, 64-submission window and authority checks.

## Primary workload populations

| Scheduled armies | Initial enemy figures | Active armies during sample | Living displayed enemies | Allied figures mean | Falling figures peak |
| --- | --- | --- | --- | --- | --- |
| Combat 25 | 51 | 18.4 (15–24) | 31.5 (22–44) | 59.6 | 6 |
| Dense 50 | 101 | 42.4 (38–47) | 79.0 (67–93) | 56.6 | 4 |

## Primary CPU, WebGL and draw accounting

| Workload | Shadows | Build | Authority ms/step | Controller ms/step | Enemy pose ms/render | Enemy batch ms/render | Scene prep ms/render | Three.js submit ms/render | Depth shadow CPU ms/render | WebGL elapsed ms | Main draws | Shadow draws | Total draws | Submitted tris |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Combat 25 | Off | C04 | 0.655 | 0.232 | 0.291 | 0.045 | 7.088 | 5.553 | 0.003 | 211.8 | 762.2 | 0.0 | 767.2 | 151,312 |
| Combat 25 | Off | Checkpoint A | 0.620 | 0.177 | 0.235 | 0.026 | 5.387 | 4.372 | 0.002 | 204.6 | 762.2 | 0.0 | 767.2 | 151,312 |
| Combat 25 | Off | OPT-01 | 0.844 | 0.191 | 0.207 | 0.028 | 4.429 | 6.245 | 0.002 | 197.0 | 762.2 | 0.0 | 767.2 | 151,312 |
| Combat 25 | On | C04 | 0.520 | 0.231 | 0.177 | 0.028 | 5.335 | 14.008 | 0.909 | 333.9 | 921.7 | 46.4 | 973.0 | 275,849 |
| Combat 25 | On | Checkpoint A | 0.551 | 0.239 | 0.207 | 0.037 | 4.833 | 13.570 | 0.886 | 320.3 | 921.7 | 52.4 | 979.0 | 279,893 |
| Combat 25 | On | OPT-01 | 0.615 | 0.148 | 0.206 | 0.017 | 3.677 | 10.829 | 0.530 | 338.6 | 921.7 | 52.4 | 979.0 | 279,893 |
| Dense 50 | Off | C04 | 1.385 | 0.765 | 0.334 | 0.038 | 4.941 | 4.193 | 0.002 | 217.9 | 736.0 | 0.0 | 741.0 | 175,945 |
| Dense 50 | Off | Checkpoint A | 1.639 | 0.504 | 0.863 | 0.041 | 5.035 | 5.493 | 0.000 | 233.0 | 736.0 | 0.0 | 741.0 | 175,945 |
| Dense 50 | Off | OPT-01 | 1.187 | 0.351 | 0.589 | 0.045 | 4.294 | 4.846 | 0.002 | 205.1 | 736.0 | 0.0 | 741.0 | 175,945 |
| Dense 50 | On | C04 | 1.132 | 0.421 | 0.320 | 0.048 | 4.796 | 12.493 | 0.591 | 334.1 | 895.1 | 40.5 | 940.5 | 308,300 |
| Dense 50 | On | Checkpoint A | 1.673 | 0.490 | 0.641 | 0.067 | 6.172 | 13.726 | 0.771 | 381.9 | 895.1 | 46.5 | 946.5 | 317,634 |
| Dense 50 | On | OPT-01 | 1.222 | 0.284 | 0.309 | 0.036 | 4.635 | 10.507 | 0.504 | 327.5 | 895.1 | 46.5 | 946.5 | 317,634 |

Controller and authoritative CPU are divided by four. Rendering stages are per submission. Depth shadow CPU is a subset of Three.js submission. WebGL elapsed queries encompass the main scene, shadows and outline on SwiftShader. They include software rendering and queue effects. The On/Off rows and draw counts show the shadow cost.

## Workload coverage · C04 and OPT-01

| Workload | Shadows | Build | Armies / enemy figures / allies (mean) | Initial enemy figures | Peak falling figures | Steps/render | Controller ms/step | Draws | Triangles | Mean ms¹ | Median / P95 / P99 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Idle 25 | Off | C04 | 25.0 / 51.0 / 0.0 | 51 | 0 | 4 | 0.054 | 413.0 | 43,286 | 101.8 | 103.7/169.2/179.2 |
| Idle 25 | Off | OPT-01 | 25.0 / 51.0 / 0.0 | 51 | 0 | 4 | 0.074 | 413.0 | 43,286 | 114.5 | 109.0/151.0/207.4 |
| March 200 | Off | OPT-01 | 200.0 / 394.0 / 0.0 | 393 | 0 | 4 | 2.058 | 413.0 | 263,180 | 408.7 | 409.3/534.0/844.2 |
| March 200 | Off | C04 | 200.0 / 394.0 / 0.0 | 393 | 0 | 4 | 0.718 | 413.0 | 263,180 | 389.1 | 389.0/434.2/449.7 |
| March 200 | On | C04 | 200.0 / 394.0 / 0.0 | 393 | 0 | 4 | 1.007 | 552.0 | 389,014 | 503.6 | 500.2/582.2/583.5 |
| March 200 | On | OPT-01 | 200.0 / 394.0 / 0.0 | 393 | 0 | 4 | 0.688 | 558.0 | 432,622 | 506.9 | 502.5/608.7/684.6 |
| Turns 100 | Off | OPT-01 | 100.0 / 198.8 / 0.0 | 201 | 0 | 4 | 0.852 | 413.0 | 137,623 | 247.7 | 246.6/434.3/499.9 |
| Turns 100 | Off | C04 | 100.0 / 198.8 / 0.0 | 201 | 0 | 4 | 0.594 | 413.0 | 137,623 | 232.8 | 228.3/273.6/395.0 |
| Mixed 50 | Off | C04 | 48.3 / 93.9 / 28.7 | 101 | 2 | 4 | 0.708 | 608.5 | 130,573 | 237.1 | 235.3/361.9/396.7 |
| Mixed 50 | Off | OPT-01 | 48.3 / 93.9 / 28.7 | 101 | 2 | 4 | 0.614 | 608.5 | 130,573 | 219.4 | 219.3/363.4/422.5 |
| Mixed 50 | On | OPT-01 | 48.3 / 93.9 / 28.7 | 101 | 2 | 4 | 0.421 | 804.4 | 233,796 | 341.3 | 335.7/467.6/500.2 |
| Mixed 50 | On | C04 | 48.3 / 93.9 / 28.7 | 101 | 2 | 4 | 0.988 | 798.4 | 223,395 | 349.4 | 342.9/413.0/465.7 |
| Casualties 25 | On | C04 | 20.2 / 31.2 / 5.0 | 51 | 25 | 8 | 0.091 | 639.7 | 93,243 | 179.3 | 183.6/207.3/226.8 |
| Casualties 25 | On | OPT-01 | 20.2 / 31.2 / 5.0 | 51 | 25 | 8 | 0.116 | 645.2 | 97,541 | 174.3 | 174.7/205.8/247.2 |
| Elevation 9 | On | OPT-01 | 8.4 / 16.3 / 9.8 | 18 | 3 | 4 | 0.129 | 553.0 | 70,286 | 184.2 | 187.1/265.8/286.8 |
| Elevation 9 | On | C04 | 8.4 / 16.3 / 9.8 | 18 | 3 | 4 | 0.409 | 547.0 | 68,368 | 177.7 | 179.3/266.8/366.2 |
| Camera 25 | On | C04 | 22.9 / 39.9 / 30.0 | 51 | 2 | 4 | 0.256 | 803.8 | 178,553 | 239.3 | 229.6/286.1/286.2 |
| Camera 25 | On | OPT-01 | 22.9 / 39.9 / 30.0 | 51 | 2 | 4 | 0.203 | 809.8 | 182,842 | 237.1 | 241.8/340.5/380.0 |

Coverage uses 24–33 measured submissions per cell. Casualties use eight simulation steps per submission to capture losses. The elevation workload provides nine distinct enemy positions. The camera run executes a matched pan and zoom path over a mixed battle. The separate live replay records ordinary pursuit orders with adaptive render scheduling.

## Controller attribution · µs per simulation step

| Workload | Build | Controller | Observe targets | Plan stations | Neighbor query / grid | Ground / segment terrain | Step clearance |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Idle 200 | C04 | 254 | 0 | 0 | 0 / 0 | 0 / 0 | 0 |
| Idle 200 | Checkpoint A | 180 | 0 | 0 | 0 / 0 | 0 / 0 | 0 |
| Idle 200 | OPT-01 | 146 | 0 | 0 | 0 / 0 | 0 / 0 | 0 |
| Turns 100 | C04 | 647 | 0 | 11 | 0 / 0 | 122 / 116 | 125 |
| Turns 100 | Checkpoint A | 726 | 0 | 8 | 0 / 0 | 123 / 135 | 148 |
| Turns 100 | OPT-01 | 580 | 0 | 10 | 0 / 0 | 0 / 114 | 144 |
| Dense 100 | C04 | 897 | 48 | 41 | 6 / 11 | 130 / 122 | 161 |
| Dense 100 | Checkpoint A | 1370 | 62 | 73 | 4 / 11 | 213 / 182 | 201 |
| Dense 100 | OPT-01 | 1474 | 133 | 113 | 5 / 11 | 27 / 190 | 311 |
| Elevation 9 | C04 | 120 | 5 | 9 | 2 / 1 | 19 / 13 | 16 |
| Elevation 9 | Checkpoint A | 135 | 5 | 16 | 1 / 0 | 25 / 11 | 16 |
| Elevation 9 | OPT-01 | 118 | 5 | 16 | 1 / 1 | 3 / 15 | 18 |
| Mixed 50 | C04 | 600 | 219 | 17 | 2 / 2 | 106 / 68 | 75 |
| Mixed 50 | Checkpoint A | 836 | 65 | 16 | 2 / 5 | 110 / 70 | 80 |
| Mixed 50 | OPT-01 | 843 | 174 | 18 | 2 / 2 | 18 / 90 | 90 |

Two matched shadows-off captures per build. Counts stayed fixed with invincibility. The first four workloads advanced 360 ticks without drawing. Mixed advanced 120 ticks and drew every sixth tick. Nested costs use exclusive time. The controller column uses inclusive time. Target observation is inside the authoritative update. The probes introduce timer and wrapper overhead. Zero indicates no measured work or work below timer resolution.

## Mixed render instrumentation · CPU ms per submitted render

| Build | Pose calculation | Matrix and color writes | Batch finish |
| --- | --- | --- | --- |
| C04 | 2.035 / 0.515 | 0.610 / 0.440 | 0.085 / 0.030 |
| Checkpoint A | 5.150 / 0.505 | 0.510 / 0.570 | 0.065 / 0.020 |
| OPT-01 | 2.515 / 0.575 | 0.735 / 0.425 | 0.080 / 0.040 |

Two runs are shown per phase. Batch finish includes draw-count updates and marking active ranges. Three.js driver uploads run inside submission and cannot be isolated by this timing.

## Congestion recheck · controller-only ms per simulation step

| Workload | Build | Median run mean | Range of run means | Median run P95 |
| --- | --- | --- | --- | --- |
| Dense 100 | C04 | 0.342 | 0.317–0.438 | 0.600 |
| Dense 100 | Checkpoint A | 0.354 | 0.339–0.391 | 0.550 |
| Dense 100 | OPT-01 | 0.330 | 0.298–0.377 | 0.550 |
| Mixed 50 | C04 | 0.167 | 0.160–0.195 | 0.300 |
| Mixed 50 | Checkpoint A | 0.173 | 0.158–0.182 | 0.300 |
| Mixed 50 | OPT-01 | 0.155 | 0.148–0.184 | 0.300 |

The recheck instruments only the controller and disables rendering. Six 480-step repetitions follow 150 warm-up ticks each. All six build orders were used. The invincible workloads and their end-state authority hashes match. Use this series to interpret the more heavily instrumented congestion numbers above.

## Memory observations and enemy instance buffers

| Workload | Shadows | Build | Start heap MiB | Peak heap MiB | End heap MiB | Painted geometry cache entries | Allocated section slots | Instance bytes allocated | Active upload bytes/render |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Combat 25 | Off | C04 | 21.1 / 20.9 | 31.3 / 21.1 | 26.5 / 19.7 | 25 → 166 | 480 | 36,480 | 12,297 |
| Combat 25 | Off | Checkpoint A | 21.0 / 29.0 | 27.7 / 32.0 | 25.5 / 32.0 | 25 → 166 | 480 | 36,480 | 12,297 |
| Combat 25 | Off | OPT-01 | 22.4 / 28.4 | 30.9 / 34.4 | 29.5 / 30.9 | 25 → 166 | 480 | 30,720 | 10,355 |
| Combat 25 | On | C04 | 22.6 / 21.7 | 24.9 / 23.6 | 23.0 / 23.6 | 166 → 166 | 480 | 36,480 | 12,297 |
| Combat 25 | On | Checkpoint A | 21.7 / 20.4 | 23.3 / 24.8 | 23.3 / 23.1 | 166 → 166 | 480 | 36,480 | 12,297 |
| Combat 25 | On | OPT-01 | 33.7 / 25.6 | 36.3 / 28.8 | 28.1 / 23.3 | 166 → 166 | 480 | 30,720 | 10,355 |
| Dense 50 | Off | C04 | 23.7 / 22.0 | 25.2 / 23.4 | 23.1 / 22.2 | 166 → 194 | 800 | 60,800 | 30,400 |
| Dense 50 | Off | Checkpoint A | 21.3 / 25.0 | 24.7 / 27.2 | 21.2 / 22.5 | 166 → 194 | 800 | 60,800 | 30,400 |
| Dense 50 | Off | OPT-01 | 22.3 / 25.7 | 29.4 / 32.1 | 22.5 / 24.9 | 166 → 194 | 800 | 51,200 | 25,600 |
| Dense 50 | On | C04 | 23.9 / 26.3 | 25.9 / 26.3 | 24.0 / 23.8 | 195 → 195 | 800 | 60,800 | 30,400 |
| Dense 50 | On | Checkpoint A | 21.4 / 28.0 | 24.6 / 28.3 | 22.6 / 24.3 | 195 → 195 | 800 | 60,800 | 30,400 |
| Dense 50 | On | OPT-01 | 30.5 / 30.3 | 36.3 / 39.7 | 35.1 / 24.6 | 195 → 195 | 800 | 51,200 | 25,600 |

Chromium heap snapshots include game state, renderer state, instrumentation and garbage awaiting collection. The browser exposed no GC event trace, so GC time, retained heap and driver allocation are unmeasured. Enemy instance bytes use 64 matrix bytes per active section plus 12 color bytes in C04 and A. Upload counts describe the marked attribute ranges. Capacity counts describe allocated typed-array storage. The first use of a driver buffer can upload its full capacity.

All captures verified zero living and falling enemy visuals, enemy groups, instance batches and allocated slots after reset. Three extra spawn/reset cycles grew the optimized scene from 480 to 1,600 instance slots with 213 live enemy figures, then released those slots. The shared model cache stayed stable. The painted game-geometry cache grew during battle on the reference and optimized builds. These snapshots do not establish long-session heap behavior.

The raw results and the capture harnesses are in the evidence archive.
