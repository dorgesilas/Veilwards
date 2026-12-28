# C05, C06 and C08 performance

**The performance gate remains open.** These measurements compare the opt-in desktop playground under software rendering. Android frame time, power, memory limits and sustained hardware performance have no passing result here.

[Runner](../../../tests/miniature/comfort/profile08.py) · [CPU](cpu.json) · [Repeat](repeat.json) · [Readback](render.json) · [Animation cadence](pace.csv) · [Allocation samples](heap.json) · [GC](gc.json)

## Method

Chromium 156, SwiftShader, 320 × 240, fixed 40 ms simulation, seed 51. All three returned builds use the same job and warm-up, two Alphas, ten displayed figures. Steady marches on open ground. Arrival starts sampling after 96 ticks to include stopping and the quiet rematch. Idle waits 450 ticks after sending the groups to (4, 8) and (13, 8). Reverse changes destination after 38 ticks. Fight uses target lanes. Traffic sends both squads toward the same dummy at (8, 8). Each run resets the scene.

- CPU runs use the simulation plus draw preparation and squad submission without submitting pixels. Each build warms up for 20 measured-loop ticks per job. The three-build order rotates across three passes, repeated in a second browser. There are 192 samples per build and job per run, 240 for arrival. Browser timing is quantized and short intervals are noisy.
- Forced readback waits for pixel completion. Two passes in opposite order give 20 observations per job per build and 80 on arrival. Per-frame geometry, texture, call, triangle, figure and route counts are compared between builds. Browser pacing separately uses real animation callbacks, four warm-up callbacks and two passes, with 28 samples per job or 72 at arrival. Each callback advances a fixed simulation step. Wall intervals are distinct from simulated time and can include compositor stalls.
- V8 allocation sampling at 512-byte intervals includes objects collected during profiling. Four reset-and-run jobs include preparation ticks and 20 further samples each, 72 on arrival. Values estimate allocated bytes, including the harness. They do not measure retained memory. A separate warmed trace counts minor and major GC events. Summed event durations need not equal user-visible pause time. Historical C05 and C06 turning costs remain relevant.

## Interpretation

C06 and C08 both measured 0.10 ms median arrival viewer time in each CPU run. The p95 changed from 0.50 to 0.30 ms in the first comparison and 0.30 to 0.40 in the second. During forced pixel completion, median viewer time at arrival rose from 0.20 to 0.30 ms and p95 rose from 0.605 to 0.905 ms. Total arrival readback medians were 45.70 and 46.75 ms respectively. Draw calls and triangles matched frame by frame across all three builds. None of these desktop samples establish a safe mobile frame budget.

Arrival allocation samples rose from 16,198,464 to 17,331,520 bytes, about 7%. C08 sampled 36,796 bytes in admission, 760 in the anchor step and 87,552 in placement. The whole reversal workload also rose by about 10% even though those three functions had zero self samples there. C05’s lower reversal sample and the costs in turning functions warrant keeping the prior performance question open. Across six jobs the separate traces counted 9, 7 and 10 GC events for C05, C06 and C08, with summed durations of 11.40, 9.44 and 12.44 ms. The sample is too small to infer a collection rate.

**Already settled.** The [additional probe](../../../tests/miniature/comfort/settled.py) sampled three consecutive 512-tick periods after a 512-tick warm-up, with no resets between samples. Both roots were stationary, routes empty and all ten C08 anchors retained. [Raw samples](settled.json) gave median totals of 7,866,596 bytes in C06 and 8,074,444 in C08, about 2.6% higher. All three new functions had zero direct self samples during these periods. The enclosing sampleMiniature function measured 148,668 versus 338,784 median self bytes. Inlining and sampling limit attribution. The code reuses member fields and skips settled planning, but the measurement cannot establish zero incremental allocation. This difference merits follow-up before wider adoption.

The first cadence harness failed to initialize. Its instrumentation had matched an unrelated loop in the test fixture. The corrected probe requires a unique match in the benchmark job. No playable code changed for the rerun.

**Frame pacing.** Across two software-rendered passes, arrival callback median / p95 went from 56.20 / 91.36 ms in C06 to 53.80 / 73.37 in C08. Idle went from 54.55 / 97.52 to 63.45 / 203.49. C08 idle medians were 56.5 and 108.4 ms in the two 14-frame samples. Combat p95 also rose from 114.29 to 156.53 ms. The run-to-run difference and small samples prevent attributing the stalls to the anchors. The gameplay comparisons use matched simulation time and cannot guarantee matching wall-clock responsiveness. Recheck sustained idle and combat on target hardware before promotion.

## CPU and frame cadence

All times are median / p95 milliseconds. CPU shows viewer preparation and unit drawing only. Loop adds simulation and the remaining CPU work of the first run. Readback forces pixel completion. Cadence measures the intervals between browser animation callbacks in a separate run.

| Job | Build | CPU | Repeat CPU | Loop | Readback | Cadence | Calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| steady | C05 | 0.10 / 0.20 | 0.00 / 0.20 | 0.10 / 0.40 | 48.70 / 66.96 | 58.55 / 100.56 | 20 | 18980 |
| steady | C06 | 0.10 / 0.20 | 0.10 / 0.30 | 0.10 / 0.40 | 46.60 / 61.42 | 60.35 / 112.61 | 20 | 18980 |
| steady | C08 | 0.10 / 0.30 | 0.10 / 0.30 | 0.10 / 0.60 | 46.85 / 57.67 | 59.25 / 105.82 | 20 | 18980 |
| arrival | C05 | 0.00 / 0.20 | 0.10 / 0.30 | 0.10 / 0.30 | 46.90 / 72.50 | 53.65 / 100.02 | 20 | 18980 |
| arrival | C06 | 0.10 / 0.50 | 0.10 / 0.30 | 0.20 / 0.70 | 45.70 / 72.67 | 56.20 / 91.36 | 20 | 18980 |
| arrival | C08 | 0.10 / 0.30 | 0.10 / 0.40 | 0.10 / 0.50 | 46.75 / 73.94 | 53.80 / 73.37 | 20 | 18980 |
| idle | C05 | 0.00 / 0.10 | 0.00 / 0.10 | 0.10 / 0.20 | 48.25 / 59.53 | 54.45 / 67.03 | 20 | 18980 |
| idle | C06 | 0.00 / 0.10 | 0.00 / 0.10 | 0.00 / 0.20 | 46.50 / 78.46 | 54.55 / 97.52 | 20 | 18980 |
| idle | C08 | 0.00 / 0.15 | 0.00 / 0.20 | 0.10 / 0.20 | 43.50 / 60.91 | 63.45 / 203.49 | 20 | 18980 |
| reverse | C05 | 0.00 / 0.60 | 0.00 / 0.10 | 0.10 / 0.89 | 47.85 / 77.24 | 56.80 / 105.41 | 20 | 18980 |
| reverse | C06 | 0.10 / 0.25 | 0.10 / 0.20 | 0.10 / 0.30 | 46.95 / 62.26 | 59.70 / 100.35 | 20 | 18980 |
| reverse | C08 | 0.10 / 0.20 | 0.10 / 0.30 | 0.10 / 0.20 | 46.95 / 54.61 | 58.65 / 72.87 | 20 | 18980 |
| fight | C05 | 0.10 / 0.40 | 0.10 / 0.34 | 0.20 / 0.60 | 56.20 / 88.22 | 66.05 / 101.71 | 41–45 | 25508–25572 |
| fight | C06 | 0.10 / 0.30 | 0.10 / 0.30 | 0.20 / 0.60 | 50.45 / 83.92 | 68.40 / 114.29 | 41–45 | 25508–25572 |
| fight | C08 | 0.10 / 0.30 | 0.10 / 0.40 | 0.20 / 0.50 | 49.90 / 124.03 | 68.35 / 156.53 | 41–45 | 25508–25572 |
| traffic | C05 | 0.10 / 0.30 | 0.10 / 0.20 | 0.20 / 0.50 | 47.10 / 62.78 | 58.15 / 98.47 | 35–39 | 22244–22308 |
| traffic | C06 | 0.10 / 0.40 | 0.10 / 0.20 | 0.20 / 0.74 | 48.20 / 57.50 | 58.55 / 70.47 | 35–39 | 22244–22308 |
| traffic | C08 | 0.10 / 0.20 | 0.10 / 0.40 | 0.10 / 0.40 | 48.10 / 61.66 | 63.40 / 86.41 | 35–39 | 22244–22308 |

## Allocation samples and garbage collection

Approximate sampled bytes per four jobs, including setup and warm-up. The three function columns give C08 self samples. The last column sums traced GC durations in a separate run.

| Job | Build | Bytes | Admission | Moving anchors | Placement | Minor | Major | GC ms |
|---|---|---|---|---|---|---|---|---|
| steady | C05 | 7,924,684 | — | — | — | 2 | 0 | 3.93 |
| steady | C06 | 7,967,104 | — | — | — | 0 | 0 | 0.0 |
| steady | C08 | 7,897,708 | 0 | 0 | 0 | 2 | 0 | 1.63 |
| arrival | C05 | 16,075,616 | — | — | — | 2 | 0 | 1.75 |
| arrival | C06 | 16,198,464 | — | — | — | 1 | 0 | 1.34 |
| arrival | C08 | 17,331,520 | 36796 | 760 | 87552 | 2 | 0 | 1.83 |
| idle | C05 | 31,101,036 | — | — | — | 3 | 0 | 3.21 |
| idle | C06 | 31,605,796 | — | — | — | 4 | 0 | 3.08 |
| idle | C08 | 31,631,084 | 43304 | 0 | 0 | 3 | 0 | 3.4 |
| reverse | C05 | 5,441,256 | — | — | — | 0 | 0 | 0.0 |
| reverse | C06 | 7,018,800 | — | — | — | 0 | 0 | 0.0 |
| reverse | C08 | 7,715,344 | 0 | 0 | 0 | 1 | 0 | 2.97 |
| fight | C05 | 10,300,868 | — | — | — | 1 | 0 | 0.99 |
| fight | C06 | 10,230,736 | — | — | — | 1 | 0 | 2.93 |
| fight | C08 | 10,126,180 | 0 | 0 | 0 | 1 | 0 | 1.61 |
| traffic | C05 | 11,178,536 | — | — | — | 1 | 0 | 1.52 |
| traffic | C06 | 11,156,864 | — | — | — | 1 | 0 | 2.09 |
| traffic | C08 | 11,855,412 | 0 | 0 | 0 | 1 | 0 | 1.0 |
