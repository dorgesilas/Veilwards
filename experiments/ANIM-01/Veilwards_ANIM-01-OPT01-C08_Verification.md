# OPT01-C08 — Warband Continuity & Banner Visibility

C08 is an experimental candidate for owner review. In the Individual Animation Lab, select **OPT01-C08 — Warband Continuity & Banner Visibility**. Original and C07 remain selectable.

## Findings and changes

- C06 and C07 produced identical Warband position, heading, gait and station traces in eight matched Chromium scenes. The final route step moved the army roughly 0.02 tiles after it had already slowed. The hero inherited that step, and the soldiers resumed local recovery in the same frame. C08 carries the displayed poses through valid final route steps and eases the small correction into the existing stations. The C07 Regiment marching and recovery policies stay scoped as before.
- C07 searches around the soldiers' centroid for pole clearance. The placement could be behind the hero in camera depth. C08 prefers nearby clear foreground candidates, reuses the last suitable placement, and samples at the existing cadence. A bounded lateral or hero-side candidate is available for deeper formations. The banner changes only its own displayed position.
- Changes are in the viewer-local controller, the Animation Lab selector and its controller tests.

## Movement and visual evidence

The normal-speed Chromium recording uses matched camera and movement commands. The repeated-stop sequence approximates the owner clip. The exact input sequence was unavailable. [Comparison video](Veilwards_ANIM-01-OPT01-C08_Comparison.mp4)

Across all 16 Warband short and long routes, the median peak change in displayed velocity near arrival fell from 1.809 to 0.040 tiles/s for ordinary soldiers and from 1.412 to 0.092 tiles/s for the hero. The largest displayed step fell from 0.0365 to 0.0069 tiles. All 35 safe arrival samples retained their previous station assignments. Uninterrupted individual settling took up to 0.30 s in C08, with authoritative arrival at the same tick and immediate engagement when a valid target was present. The new order during recovery still produced a visible change of direction. The soldiers went on to occupy all authored stations.

Regiment traces matched C07 exactly across 7,370 frames from the directional, interrupted recovery, combat and Archer Backup fixtures. The shared stress fixture reached 200 active models. Casualty and restoration checks included both detachments.

The Warband flag appears in front of its hero in the five still comparisons. The Regiment flag, HP pills, and pole geometry and fade matched C07. Raised-terrain ground contact matched the scene height. During a continuous fast orbit the pole can briefly lag behind the camera and become occluded while it moves to a new position. Its offset moved at most 0.0077 tiles per frame in the stationary orbit, and remained stationary in the sampled standstill combat fixture. The mobile evidence uses a browser viewport. [Desktop](Veilwards_ANIM-01-OPT01-C08_Desktop.png) · [Mobile](Veilwards_ANIM-01-OPT01-C08_Mobile.png) · [Spearhead](Veilwards_ANIM-01-OPT01-C08_Spearhead.png) · [Stationary combat](Veilwards_ANIM-01-OPT01-C08_Combat.png) · [Raised terrain](Veilwards_ANIM-01-OPT01-C08_Terrain.png)

## Verification

The official build and verification passed with 1,111 gameplay checks, 31 benchmark checks and the exact Batch 1 numerical comparison. The targeted runs passed 139 controller assertions and six Chromium integration tests. The gameplay and wire v10 traces matched across all 15 selectable modes over 301 ticks, seven paths and 84 combat ledger events. Physical Android performance and owner acceptance are pending.

## Provenance

| Item | Identity |
| --- | --- |
| Branch | `feature/individual-model-animation` |
| Source commit | `c8e5ced82e03ea870fba4a03c1499323836f2645` |
| Runtime `src` tree | `0978e54439976114df71f44d39e701dd2f4a3663` |
| Solo SHA-256 | `9aebe538315cb9c0af3ae7d8c0b330e96cf55a88f8eb21468a06a30a9801b7d2` |

The Solo HTML is the official single-file build. It uses the existing Three.js CDN dependency. [Solo HTML](Veilwards_ANIM-01-OPT01-C08_Solo.html)
## Matched Chromium performance

Software WebGL2 at 480 × 270, shadows off, with an identical simulation timeline for each mode. Absolute results are medians across the matched rounds. Relative deltas are the medians of the paired changes. Each pair is median FPS / P95 frame time in ms for absolute results and percent change for comparisons. The Original-relative limits are −5% FPS and +10% P95.

| Workload | Rounds | Original | C07 | C08 | C08 vs Original | C08 vs C07 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hero clearance | 3 | 16.17 / 99.5 | 16.89 / 107.2 | 16.88 / 138.1 | **+4.4% / +45.5%** | +3.8% / +7.9% |
| Stationary formation | 3 | 14.02 / 126.6 | 14.37 / 122.1 | 14.23 / 121.0 | -1.4% / +6.2% | -6.5% / +10.6% |
| Marching | 3 | 12.44 / 133.0 | 14.40 / 136.4 | 13.20 / 130.0 | -0.7% / -6.2% | -5.5% / -3.8% |
| Turning | 3 | 14.08 / 128.6 | 13.21 / 110.8 | 13.35 / 132.9 | **-10.0% / +10.8%** | +0.5% / +19.9% |
| Banner combat | 2 | 13.65 / 143.8 | 13.66 / 134.0 | 13.00 / 120.0 | -4.9% / -4.1% | -4.9% / -10.0% |
| 200-model combat | 3 | 3.77 / 302.5 | 3.67 / 310.9 | 3.46 / 371.2 | -1.9% / +3.4% | -4.0% / +17.7% |
| 200-model movement | 3 | 3.54 / 351.8 | 3.63 / 324.8 | 3.36 / 376.6 | **-5.1% / +11.7%** | -7.5% / +15.2% |
| Battle-to-battle | 2 | 11.32 / 171.8 | 12.04 / 156.7 | 11.32 / 141.5 | +0.1% / -15.7% | -5.8% / -8.2% |

Controller CPU in ms/frame, active figure batches and draw calls use medians across matched rounds. Each row includes C07 and C08.

| Workload | C07 controller / batches / draws | C08 controller / batches / draws |
| --- | ---: | ---: |
| Hero clearance | 0.058 / 7 / 34 | 0.083 / 7 / 34 |
| Stationary formation | 0.119 / 8 / 79 | 0.119 / 8 / 79 |
| Marching | 0.078 / 8 / 79 | 0.108 / 8 / 79 |
| Turning | 0.071 / 10 / 81 | 0.079 / 10 / 81 |
| Banner combat | 0.067 / 23 / 132 | 0.078 / 23 / 132 |
| 200-model combat | 0.229 / 56 / 770 | 0.250 / 56 / 770 |
| 200-model movement | 0.325 / 53.5 / 767.5 | 0.512 / 53.5 / 767.5 |
| Battle-to-battle | 0.096 / 18 / 124 | 0.124 / 18 / 124 |

Five of eight workloads met both limits. Hero clearance exceeded the P95 limit. Turning and 200-model movement exceeded both limits by the paired medians. Battle-to-battle met both limits. The 200-model combat workload met the Original-relative limits and still measured +17.7% P95 relative to C07 across the paired rounds. Its confirmation round measured −4.7% P95 relative to C07.

C08 and C07 had identical active batch and draw-call counts. Six rounds of isolated controller profiling produced C07-to-C08 differences of +0.002 ms/frame for clearance, −0.001 for formation, −0.003 for march, +0.006 for 200-model combat, and +0.009 for 200-model movement. The 200-model combat fixture consists of Regiments and enemy wisps, so it never runs C08's Warband banner or arrival branches. Frame-time variance remains unresolved in the software renderer. The performance exceptions remain open for candidate review.
