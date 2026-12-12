# Enemy contact shadows · C01 measurements

The two builds used the same seeded armies, movements, camera, graphics and simulation steps. Combat and dense melee used directional shadows at 1024 pixels. Mass marching used directional shadows off. Each baseline window is paired with C01 using its default contact shadows. Capture order reversed in the second repetition.

## Matched browser runs

| Scenario | Build | Mean living figures | Controller ms/step | Enemy pose and batch ms/render | Three.js ms/render | Draws | Shadow draws | Triangles | Mean ms | Median ms | P95 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Combat 25 | OPT-01 | 38.3 | 0.225 | 0.364 | 12.09 | 984.9 | 53.9 | 287,253 | 305.3 | 301.6 | 368.9 |
| Combat 25 | C01 | 38.3 | 0.289 | 0.377 | 14.06 | 985.9 | 53.9 | 287,404 | 297.2 | 297.2 | 358.7 |
| Dense 50 | OPT-01 | 87.2 | 0.428 | 0.380 | 11.56 | 952.2 | 43.0 | 333,826 | 361.0 | 352.6 | 474.4 |
| Dense 50 | C01 | 87.2 | 0.433 | 0.913 | 10.83 | 953.2 | 43.0 | 334,162 | 375.5 | 360.7 | 498.0 |
| March 100 | OPT-01 | 183.8 | 0.610 | 0.691 | 3.13 | 413.0 | 0.0 | 127,815 | 213.6 | 214.4 | 401.5 |
| March 100 | C01 | 183.8 | 0.634 | 1.514 | 3.26 | 414.0 | 0.0 | 128,332 | 219.3 | 213.1 | 359.2 |

Headless Chromium used the ANGLE SwiftShader software renderer, a 400 × 280 touch viewport at DPR 1 and Performance resolution. Each of the 12 runs includes eight warm-up renders and 32 measured submissions at four 1/30-second simulation steps per render. Mean uses capture duration divided by submission count, including boundaries. Median and P95 use inter-submission intervals. The table averages both runs of each configuration. Intervals describe browser submissions. Physical GPU and mobile frame pacing remain unverified.

The enemy pose and batch timer includes contact preparation. Three.js submission includes the entire scene. Controller CPU uses the existing unmodified timer divided by four. These whole-frame measurements include browser and renderer scheduling variability. Full per-window results and authority hashes are in perf.json.

## Interpreting the spikes

In the first 50-army C01 window, enemy pose and batch work peaked at 28.8 ms. The repeat peaked at 2.1 ms. In the first 100-army C01 window, a 32.0 ms peak included 31.0 ms in batch finalization. The repeat peaked at 3.2 ms. Both initial peaks are included in the averages. The measurements cannot isolate scheduling stalls or garbage collection from CPU work inside the respective timers.

For a closer comparison, four additional C01 windows repeated the 50-army dense scenario with contact shadows switched off and on. The two conditions reversed order on the second run. In dense-toggle.json the baseline label refers to C01 with contacts disabled. Run node toggle.cjs to repeat this check.

| Contacts | Median ms | P95 ms | Enemy pose and batch ms/render | Peak ms |
| --- | --- | --- | --- | --- |
| Off | 380.6 | 468.2 | 0.633 | 6.4 |
| On | 364.1 | 488.1 | 0.832 | 23.3 |

## Contact preparation in isolation

| Scene | Live figures | Clipped pieces | Active bytes | Median CPU ms/frame | Run range ms |
| --- | --- | --- | --- | --- | --- |
| Combat 25 | 51 | 133 | 4788 | 0.0141 | 0.0107–0.0935 |
| Dense 50 | 101 | 264 | 9504 | 0.0157 | 0.0148–0.0173 |
| March 100 | 201 | 533 | 19188 | 0.0326 | 0.0300–0.1155 |
| March 200 | 401 | 1070 | 38520 | 0.0609 | 0.0580–0.1407 |

An instrumented browser replay collected the actual root coordinates and sizes after 42 simulation steps in each scenario. Each sample rebuilt the contact buffer and marked its upload range 400 times. The first batch warmed the code and the next eight supplied the timings. This isolates packing, terrain clipping and range marking. It excludes shader execution, driver uploads and drawing. The separate matched browser runs include these costs.

## Repeated pose CPU check

The same C01 browser also ran 200 complete enemy pose and batch preparations per window without Three.js submission. Two warm-up pairs preceded eight alternating pairs per scenario. The sample reused the state after 70 simulation ticks. The median window mean for dense melee with 101 displayed figures was 0.223 ms off and 0.180 ms on. For marching with 187 displayed figures it was 0.287 ms off and 0.324 ms on. Both conditions had individual outliers, reaching 31.1 ms with the feature off and 35.9 ms on. The timings in pose.json are tabulated by pose.cjs.

The low packing cost and single additional draw support the small rendering budget. The dense workload's P95 submission interval increased by about 5% against OPT-01 and 4% against C01 with contact shadows disabled. The median moved in opposite directions across those comparisons. The dense tail warrants a hardware check. The tests do not establish a device frame-rate guarantee or isolate the cause of individual stalls.

## Matched visual samples

| Case | Living / falling | Pieces | Draws off → on | Extra triangles |
| --- | --- | --- | --- | --- |
| diagonal-0-1 | 3 / 0 | 5 | 75 → 76 | 10 |
| diagonal-0-0 | 3 / 0 | 5 | 54 → 55 | 10 |
| diagonal-1-1 | 3 / 0 | 5 | 75 → 76 | 10 |
| diagonal-2-1 | 3 / 0 | 5 | 75 → 76 | 10 |
| cardinal-0-1 | 3 / 0 | 5 | 73 → 74 | 10 |
| lineup-0-1 | 6 / 0 | 6 | 30 → 31 | 12 |
| collapse-0-1 | 4 / 2 | 6 | 38 → 39 | 12 |
| dense-0-1 | 79 / 0 | 149 | 968 → 969 | 298 |
| march-0-1 | 12 / 0 | 20 | 558 → 559 | 40 |
| elevation-0-1 | 18 / 0 | 26 | 555 → 556 | 52 |

The case suffix gives the camera rotation index and the directional shadow toggle. Every visible contact batch added exactly one main-scene draw and two triangles per clipped piece. A footprint can cover several terrain tops. The contact mesh casts and receives no directional shadows. It releases its geometry and material when empty, disabled or reset.

Across three 200-army cycles, capacity grew to 1024 pieces, with 392 rendered figures. Each cycle verified contact removal on disable and clear, stable patch counts on toggle and no gameplay mutation. Scale checks covered the 60% and 220% extremes. The collapse trace verifies shrinking opacity followed by removal. Original presentation disables this comparison control.

## Reproduction

Serve the published OPT-01 HTML under /en-vis-opt01/ and the C01 HTML under /opt01c01/ on localhost port 3000. The scripts use Node, playwright-core and Chromium at /usr/bin/chromium. From a clean scratch directory, run node perf.cjs, node visual.cjs final, node visual.cjs video and node lifecycle.cjs. The latter instruments the served HTML in memory for isolated timing. The image pairs and performance windows use the untouched builds.
