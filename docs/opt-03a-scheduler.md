# OPT-03A frame scheduler

## Baseline investigation

The accepted development source is `729e71aeba429898f2ac97d37362fe1561b1080c`. The animation loop is the only source of game-render submissions. It starts at boot, requeues one callback at the end of each frame and requeues on a Performance Lab render failure. Each delivered callback updates the authoritative simulation or guest presentation, and then camera follow, before checking the renderer gate. WebGL depth, main, outline and Canvas FX are ordered inside the selected render. Input handlers run independently. Dirty HUD refresh, host snapshots and guest pings have their own clock checks after rendering.

The gate requires strictly more than 14 ms since the last submission callback. Resetting its origin to each submission means a display gets the first available integer multiple of its callback interval that exceeds 14 ms.

| Callback Hz | Callback interval ms | Baseline render Hz | Render interval ms |
|---:|---:|---:|---:|
| 60 | 16.667 | 60 | 16.667 |
| 75 | 13.333 | 37.5 | 26.667 |
| 90 | 11.111 | 45 | 22.222 |
| 120 | 8.333 | 60 | 16.667 |
| 144 | 6.944 | 48 | 20.833 |

The 144 Hz case is especially sensitive to jitter around two callbacks, since 13.889 ms is near 14 ms. Two callbacks sometimes qualify and some intervals stretch to three. There is no deadline catch-up work, but the quantization wastes callbacks when render capacity is available.

Chromium 156 with SwiftShader and real WebGL 2 reproduced the gate with injected regular callback timestamps. At 75 Hz it submitted 12 of 24 callbacks. At 144 Hz it submitted 8 of 24. These tests fix the callback stream and isolate the gate.

On that same browser's native callback stream, the captured cases submitted on every in-window callback. A 540 × 350 viewport and a six-second capture after normal Quick warm-up yielded the following baseline measurements.

| Workload | Callback Hz | Submission Hz | Mean Three.js CPU wall ms | GPU ms |
|---|---:|---:|---:|---|
| 50 figures idle, shadows off | 9.392 | 9.392 | 8.07 | Unavailable |
| 200 figures active, reference shadows | 1.516 | 1.516 | 71.35 | Unavailable |
| 200 figures active, selective receivers | 2.545 | 2.545 | 30.43 | Unavailable |

The owner supplied 74.733 callback Hz and 37.433 submissions/s on Edge at 75 Hz, with 16.499 ms mean Three.js CPU wall time and 8.328 ms mean GPU execution. The callback-to-submission ratio matches the scheduling mechanism. The CPU wall time and browser/GPU overlap still affect the rate the physical system can sustain. The existing sample cannot establish whether the system can render at 75 Hz after correction. Callback and submission counters do not measure display presentation.

The candidate should keep a per-submission interval guard and browser backpressure through native callbacks. Test a bounded interval that admits light native 75 and 90 Hz and retains even callback divisors at 120 and 144 Hz. Test stalled callbacks separately. Keep the simulated timing and the existing profiler clocks intact.

## Candidate and controlled pacing results

The change keeps the existing callback-relative gate and admits a nominal 90 Hz interval with 0.5 ms allowance for timestamp variation. The minimum spacing is approximately 10.61 ms. The resulting ceiling for arbitrary callback streams is about 94.2 submissions/s. A steady 120 or 144 Hz stream still uses every second callback and gives even 60 or 72 Hz submissions. This retains even spacing at those rates and leaves headroom for 75 and 90 Hz. Every render still requires an actual browser callback. A slow renderer consumes callback opportunities, and there is no catch-up queue or third timing read. Simulation and camera updates still run before the gate, with the same elapsed-time clamp. OPT-02C policy, pass order and the existing benchmark clocks remain intact.

The model executes each checkout's actual frame loop with deterministic display slots. Light draws cost 3 ms. Heavy draws cost 16.5 ms, and 0.8 ms of simulation work applies to both. Slots that arrive before prior work completes are unavailable. The irregular run adds timestamp variation and a 110 ms stall. Each model warms up for one second and reports a ten-second window.

| Callback schedule | Light submissions/s before → after | Light P95 interval ms before → after | Heavy submissions/s before → after | Irregular P95 interval ms before → after |
|---:|---:|---:|---:|---:|
| 60 Hz | 60 → 60 | 16.667 → 16.667 | 30 → 30 | 17.077 → 17.077 |
| 75 Hz | 37.5 → 75 | 26.667 → 13.333 | 37.5 → 37.5 | 26.987 → 13.743 |
| 90 Hz | 45 → 90 | 22.222 → 11.111 | 45 → 45 | 22.542 → 11.521 |
| 120 Hz | 60 → 60 | 16.667 → 16.667 | 40 → 40 | 16.987 → 16.987 |
| 144 Hz | 48 → 72 | 20.833 → 13.889 | 48 → 48 | 20.513 → 14.209 |

The stall still causes a long gap. The maximum 75 Hz irregular render interval was 133.33 ms in both versions. The scheduler submitted at the next eligible callback and kept the same minimum spacing afterward. Simulation advancement in the light and irregular model was identical at each rate. The heavy model consumed the same number of slots per second, with at most one callback interval of simulation difference at the sampling-window edges because some runs begin on a different display slot.

Higher light-load submission rates intentionally raise possible work per second. In the model, 3 ms draws at 90 Hz account for 270 ms/s after the change versus 135 ms/s before it. Heavy modeled work stays steady. The browser retains control of callback delivery. Hardware CPU/GPU utilization, energy, and responsiveness under intermediate workloads still require measurement.

## Chromium candidate results

The injected WebGL 2 comparison measured 12 → 24 submissions from 24 callbacks at 75 Hz, and 8 → 12 from 24 at 144 Hz. Camera rotation issued immediately after the initial draw appeared in the first eligible submission. On the injected callback clock, the next submission moved from 26.67 to 13.33 ms at 75 Hz and from 20.83 to 13.89 ms at 144 Hz. This measures scheduling delay to game submission. Physical input-to-display latency remains open. Simulation stayed paused in these visual checks.

Sphere Full and the Lab reference each submitted 4,383 draws in the scripted 50-figure scene. Sphere Fast submitted 3,667. The three Three.js render invocations per game submission remained in place, including selection mask and composite. An injected Lab renderer failure ended the diagnostic and the next eligible frame restored the original Sphere Fast policy and the same draw and outline counts. The native captures also exercised Performance Lab reference and selective overrides with active Training and a light shadows-off scenario.

In the native software runs, the callback and game-submission counts matched for every case before and after. GPU timer queries were unavailable. These short samples describe the browser under software load, where the render gate is inactive at the observed intervals.

| Workload | Submissions/s before → after | P95 submission interval ms before → after | Mean Three.js CPU wall ms before → after |
|---|---:|---:|---:|
| 50 idle, shadows off | 9.392 → 9.394 | 134.0 → 139.5 | 8.07 → 6.89 |
| 200 active, reference shadows | 1.516 → 1.465 | 613.2 → 673.8 | 71.35 → 75.97 |
| 200 active, selective receivers | 2.545 → 2.252 | 474.7 → 593.7 | 30.43 → 34.23 |

Across three short native selective runs per build, the baseline submitted 2.545–2.650/s and the candidate 2.201–2.442/s. Mean Three.js CPU wall times ranged from 27.63–30.43 ms before and 29.25–34.23 ms after. All delivered callbacks in these windows still rendered. The lower native callback rate remains unexplained.

A matched follow-up used one Chromium process in baseline/candidate/candidate/baseline order. Each case used the same seeded 200-figure active scene, frozen at 0.31 game seconds after 38 recorded attacks, with the same injected callback trace. Both builds drew 7,777 calls on every sampled frame. Across 20 main-scene submissions per build, the median renderer CPU wall time was 20.75 ms before and 20.60 ms after. This isolates the fixed-scene cost under the same callback opportunities. Physical testing still needs to resolve the native throughput difference and pacing around the new cutoff, including variable refresh.

## Independent review

Review the 10.61 ms spacing and the absence of a pending-render queue first. On physical Edge, repeat the supplied 200-active selective scenario, with comparable GPU timer support, at 75 Hz and one faster display mode. Check callback and submission percentiles, simulation advance, whole-frame CPU and GPU work, thermals and compositor presentation. Use a separate input-to-display check, and keep the 120/144 Hz divisor and Android regression checks in the review. The owner-supplied GPU timing predates this candidate. No release change or merge is part of this assignment.

## Automated checks and rollback

`python verify.py` passed all 1,028 gameplay tests, 20 benchmark tests and the Batch 1 numerical comparison. The previous 144 Hz frame-loop assertion now expects 72 submissions in one second, with two existing timing reads per submission and no extra reads on skipped frames. The irregular capture fixture at 7, 14, 21, 28 and 100 ms now expects three submissions, at 14, 28 and 100 ms. Its callback count and clamped simulation progress are unchanged. The new tests exercise even pacing at all five rates under light and busy schedules, 90 Hz jitter, a temporary stall with pending input, paused simulation, and host and guest clock paths.

The scheduler commit is independently reversible. Restoring the former gate and its two corresponding expectations returns the previous pacing. The baseline investigation was committed before the scheduling change.

To reproduce, make a clean checkout of the accepted baseline and a checkout of this branch. Run `python build.py` in each. From this branch, run `node tools/opt03a_scheduler_probe.mjs BASELINE_CHECKOUT .` with the actual baseline checkout path. With Playwright and Chromium available, run `python tools/opt03a_browser_probe.py CHECKOUT/dist --output /tmp/opt03a.json` for each build. The optional `--three-dir` argument points to a cache of the two unchanged Three.js r180 CDN modules. Use `--scripted-only` to replay callbacks and check policy and outline recovery without native timing windows.

For focused repeats, use `--native-workload heavy-selective`. To run the one-browser fixed-scene check, pass `--matched-baseline BASELINE_CHECKOUT/dist` when probing the candidate build.
