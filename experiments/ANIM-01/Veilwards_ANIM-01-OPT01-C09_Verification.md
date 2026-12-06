# OPT01-C09 — Warband Banner Anchoring

Select **OPT01-C09 — Warband Banner Anchoring** in the Individual Animation Lab. Original, C07 and C08 remain selectable.

## Placement

The supplied red wedge determines the fixed anchor region. In the default tactical view, the Balanced pole starts in front and to the right of the hero, between the hero and the foremost ordinary soldier in screen depth. The anchor translates with the army in map-aligned axes. It uses neither a soldier slot nor the live camera or army heading.

The four local points are `(.22, .14)`, `(.25, .20)`, `(.30, .14)` and `(.27, .10)` tiles in map X/Z. Their convex hull is 0.08 tiles wide in X and 0.10 tiles deep in Z. Balanced and Shieldwall use the first point as their home. Spearhead uses the second to suit its more forward hero. Formation changes ease between these points.

When stationary, C09 samples overlap every 0.28 s and requires two overlapping samples before considering a nudge. Local adjustments are capped at 0.16 tiles/s, with a clearance margin between entering and leaving the overlap threshold. A failed search backs off for 0.84 s before another sample. The pole holds its position if clearance is unavailable. Marches carry the pole with the army and skip candidate searches. Camera-favored cloth orientation remains independent.

## Browser evidence

[Normal-speed comparison](Veilwards_ANIM-01-OPT01-C09_Comparison.mp4) · [Balanced desktop](Veilwards_ANIM-01-OPT01-C09_Desktop.png) · [Shieldwall mobile viewport](Veilwards_ANIM-01-OPT01-C09_Mobile.png) · [Spearhead](Veilwards_ANIM-01-OPT01-C09_Spearhead.png) · [Stationary combat](Veilwards_ANIM-01-OPT01-C09_Combat.png) · [Raised ground](Veilwards_ANIM-01-OPT01-C09_Terrain.png)

At the default tactical camera angle, the Balanced pole’s ground contact projected 8.3 px to the right and 13.5 px below the hero. The foremost soldier projected 21.4 px below the hero. The supplied diagram is a placement reference, so these pixel measurements describe the Chromium fixture.

Every sampled C09 pose and goal stayed inside the wedge. The pole had zero local travel in the slow and fast orbits, 90° and 180° turns, stationary combat, and the foreground soldier loss and restoration sequence. C08 traveled 1.011 tiles locally during the fast orbit and 0.442 tiles during the loss and restoration sequence. The C09 march with a formation change used one 0.067-tile home adjustment and respected the local speed cap. Minor clipping and views that obscure the pole are possible.

C08 and C09 traced the same Warband movement, combat and stations across 4,292 matched ticks from 17 fixtures. All 2,204 Regiment snapshots matched, including flag position. Matching screenshots and render traces verified Regiment flags, health pills, pole fade and terrain contact.

## Verification and provenance

`python3 build.py` and `python3 verify.py` passed from a clean worktree, with 1,111 gameplay checks, 31 benchmark checks and exact Batch 1 values. The targeted runs passed 147 controller assertions and six Chromium integration checks. Gameplay and wire v10 matched across 16 modes over 301 ticks, seven paths and 84 combat ledger events. Physical Android and owner acceptance are pending.

| Item | Identity |
| --- | --- |
| Branch | `feature/individual-model-animation` |
| Source commit | `84c860b0f92b5b688e2969d5ab4791ff0eee35fd` |
| Runtime `src` tree | `6ceb90ffbfcc2f7e93350e38c83eb4c5da1768d7` |
| Solo SHA-256 | `a07357c0489efe14e465e40d0c1ed4f0f4080f7683cf836086f26e9a3ef9026b` |

[Solo HTML](Veilwards_ANIM-01-OPT01-C09_Solo.html)
## Matched Chromium performance

Software WebGL2 at 480 × 270, shadows off, with an identical simulation timeline for each mode. Absolute results are medians across the matched rounds. Relative deltas are the medians of the paired changes. Each pair is median FPS / P95 frame time in ms for absolute results and percent change for comparisons. The Original-relative limits are −5% FPS and +10% P95.

| Workload | Rounds | Original | C08 | C09 | C09 vs Original | C09 vs C08 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hero clearance | 2 | 17.68 / 116.3 | 16.81 / 133.4 | 17.55 / 118.8 | -0.5% / +3.9% | +4.7% / -11.2% |
| Stationary formation | 2 | 14.27 / 106.4 | 13.18 / 127.8 | 14.62 / 100.7 | +3.0% / -6.2% | +11.2% / -22.5% |
| Marching | 2 | 13.35 / 125.0 | 14.08 / 133.6 | 13.75 / 134.4 | +3.0% / +7.8% | -2.3% / +0.6% |
| Turning | 3 | 14.06 / 119.2 | 11.87 / 108.7 | 12.78 / 130.1 | **-2.5% / +10.6%** | +7.7% / -1.9% |
| Banner combat | 2 | 14.84 / 121.2 | 13.87 / 133.2 | 14.27 / 113.8 | -3.9% / -7.0% | +2.9% / -14.0% |
| 200-model combat | 2 | 3.65 / 319.2 | 3.58 / 326.9 | 3.49 / 332.8 | -4.3% / +4.5% | -2.4% / +1.8% |
| 200-model movement | 2 | 3.62 / 451.0 | 3.51 / 324.3 | 3.56 / 330.7 | -1.5% / -20.7% | +1.6% / +1.9% |
| Battle-to-battle | 3 | 13.06 / 137.2 | 13.04 / 112.7 | 12.34 / 156.1 | **+0.3% / +18.5%** | +0.9% / +45.8% |

Controller CPU in ms/frame, active figure batches and draw calls use medians across matched rounds. Each row includes C08 and C09.

| Workload | C08 controller / batches / draws | C09 controller / batches / draws |
| --- | ---: | ---: |
| Hero clearance | 0.058 / 7 / 34 | 0.040 / 7 / 34 |
| Stationary formation | 0.074 / 8 / 79 | 0.057 / 8 / 79 |
| Marching | 0.099 / 8 / 79 | 0.086 / 8 / 79 |
| Turning | 0.096 / 10 / 81 | 0.085 / 10 / 81 |
| Banner combat | 0.096 / 23 / 132 | 0.083 / 23 / 132 |
| 200-model combat | 0.302 / 56 / 770 | 0.227 / 56 / 770 |
| 200-model movement | 0.598 / 53.5 / 767.5 | 0.388 / 53.5 / 767.5 |
| Battle-to-battle | 0.104 / 18 / 124 | 0.073 / 18 / 124 |

Six of eight workloads met both Original-relative limits. C08's hero-clearance exception cleared at +3.9% P95, and its 200-model movement exception cleared at −1.5% FPS and −20.7% P95. Turning recovered to −2.5% FPS, while its +10.6% P95 remains slightly above the +10% limit. Battle-to-battle is a new exception at +18.5% P95 against Original and +45.8% against C08. C09 matched C08's figure batch and draw counts in all eight workloads. Controller measurements did not show a corresponding increase in battle-to-battle. The cause of the frame-time tail remains unresolved.

## Continuation record

The source commit, clean build and official test logs, browser comparison, screenshots, trace captures and two complete performance rounds were recovered from the existing Cloud workspace. The continuation rechecked the recorded trace assertions and clean build bytes and ran one additional rotated-order round for turning and battle-to-battle. The implementation commit was preserved.
