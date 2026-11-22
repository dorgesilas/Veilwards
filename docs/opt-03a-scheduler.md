# OPT-03A frame scheduler correction

The accepted baseline is `729e71aeba429898f2ac97d37362fe1561b1080c`. The first rejected version is `1edbc91853bbcf74ba2b8f177dfe5eb00b508a7e`, with the 10.61 ms gate from `49ef063`. The second rejected version is `c5d37169f0088e8d934cfec5452120cdd956952e`, with a 125 ms cadence estimator. Its 90.5/s admission and 92/s demotion thresholds allowed a smooth change in callback spacing to repeatedly switch the accepted stride.

## Policy

Count delivered callbacks between successful submissions. Start at one submission per two callbacks. Each completed observation covers at least 250 ms, about 19 callbacks at 75 Hz. A single observation above 92 submissions/s at the current divisor can lower the submission rate. The first observation can qualify a faster stride at no more than 84/s. Subsequent promotions require at least 2.5 seconds of consecutive observations supporting the proposed divisor, which spans more than three cycles of the 64-callback audit trace. An interrupted observation or insufficient headroom resets promotion evidence. This creates a minimum residence in the slower mode before a retry and avoids averaging a fast lobe and a slow lobe into false evidence for promotion.

The 92/s settled target retains the previous work ceiling. The 84/s admission rate leaves 9/s above a stable 75 Hz display for measurement variation and 8/s below the demotion threshold. With this band, a cold 90 Hz schedule stays at divisor two. A previously qualified divisor can persist inside the band. Using a fixed elapsed-time gate would simplify state management, but an irregular trace around its cutoff can alternate strides on individual frames. A fixed divisor two would give up the improvement at 75 Hz and exceed the settled budget at 240 Hz.

The 10 ms spacing guard caps transient submissions at 100 in any half-open second of the callback clock. Two guard misses within one second are evidence that the current stride is repeatedly introducing an extra callback. At the next observation the scheduler increases the divisor and remembers that admission to the faster stride requires clean spacing as well as headroom. The second-shortest gap in each window allows one outlier when assessing the spacing of a proposed stride. This matters when entering an irregular cadence from an already qualified fast mode. Testing only cold starts missed that failure mode.

A gap of at least 100 ms permits one immediate recovery submission, discards partial evidence and retains the established divisor. Routine callback gaps around 16 ms follow the same divisor rule as the rest of the window. The first callback also renders. There is at most one submission per callback and no catch-up debt. The pacing logic uses the existing callback timestamp, constant state, and no additional timing reads. Simulation, camera and input ordering, host and guest clocks, the 60 ms simulation clamp, renderer passes and Performance Lab recovery are unchanged.

## Four-way replay of the 91.1 Hz audit trace

All 64 starting phases of `1000/91.1 + 0.26 × sin(2πi/64)` ran for 12 seconds from cold start. Each model charges 0.8 ms of update work and 3 ms per light render. The earlier fixed gates have no internal divisor, so callback stride changes are the comparable pacing measure. The oscillating build's 32–34 transitions depend on the replay's first-callback phase and timestamp convention.

| Version | Submissions/s | Divisor changes/s | Peak stride changes in 1 s | Median / P95 / P99 interval, ms | Modeled render CPU ms/s |
|---|---:|---:|---:|---:|---:|
| Accepted 14 ms | 45.50 | — | 0 | 21.93–21.98 / 22.47 / 22.47 | 136.50 |
| Rejected 10.61 ms | 91.08 | — | 0 | 10.98 / 11.23 / 11.24 | 273.25 |
| Rejected 125 ms estimator | 58.50–62.50 | 2.67–2.83 | 4 | 11.10–21.48 / 22.46 / 22.47 | 175.50–187.50 |
| Current candidate | 45.58 | 0 | 0 | 21.93–21.98 / 22.47 / 22.47 | 136.75 |

## Wider pacing and work

The suite covers 13,664 sinusoidal traces from 89–95 Hz with amplitudes of 0.10–1.20 ms, periods of 8–256 callbacks, and every phase. Each runs cold and after a qualified 75 Hz lead-in, for 27,328 runs. A cold start can qualify then demote once. A warmed transition can demote once. Settled stride changes are checked in sliding one-second windows. Another 405 runs exercise the higher divisor boundary after qualifying at 144 Hz. The suite also covers steady 60–240 Hz at 23 rates, abrupt steps and ramps, alternating and multi-phase jitter, VRR-like inputs, crossed 16 ms gaps, missed callback slots, a 150 ms stall, and five 120-second runs. Both the full frame loop and the benchmark's host/guest clock and render counters are exercised.

The deterministic slot model charges 0.8 ms per update and 3, 11 or 16.5 ms per render. Occupied time can consume later callback slots. The work below is modeled render CPU time. On a real browser the CPU cost per frame varies and GPU work can queue asynchronously. The submission budget limits the amount of work offered to the renderer. It does not establish a CPU utilization or GPU-time guarantee.

| Callback slots | Light submissions/s accepted / fixed / oscillating / candidate | Intermediate submissions/s accepted / fixed / oscillating / candidate | Heavy submissions/s accepted / fixed / oscillating / candidate |
|---|---:|---:|---:|
| 60 Hz | 60 / 60 / 60 / 60 | 60 / 60 / 60 / 60 | 30 / 30 / 30 / 30 |
| 75 Hz | 37.5 / 75 / 75 / 75 | 37.5 / 75 / 75 / 75 | 37.5 / 37.5 / 37.5 / 37.5 |
| 90 Hz | 45 / 90 / 90 / 45 | 45 / 45 / 45 / 45 | 45 / 45 / 45 / 45 |
| 94 Hz | 47 / 94 / 47 / 47 | 47 / 47 / 47 / 47 | 47 / 47 / 47 / 47 |
| 95 Hz | 47.5 / 47.5 / 47.5 / 47.5 | 47.5 / 47.5 / 47.5 / 47.5 | 47.5 / 47.5 / 47.5 / 47.5 |
| 120 Hz | 60 / 60 / 60 / 60 | 60 / 60 / 60 / 60 | 40 / 40 / 40 / 40 |
| 144 Hz | 48 / 72 / 72 / 72 | 48 / 72 / 48 / 48 | 48 / 48 / 48 / 48 |
| 180 Hz | 60 / 90 / 90 / 90 | 60 / 60 / 60 / 45 | 45 / 45 / 45 / 45 |
| 240 Hz | 60 / 80 / 80 / 80 | 60 / 80 / 60 / 60 | 48 / 48 / 48 / 48 |

Light 75 Hz render work rises from 112.5 to 225 modeled CPU ms/s versus the accepted baseline. Intermediate 75 Hz rises from 412.5 to 825 ms/s. Intermediate 180 Hz falls from 660 to 495 ms/s, with a corresponding reduction from 60 to 45 submissions/s. Heavy steady cases in the table match the accepted baseline. The wide VRR trace trades some throughput for a consistent stride. It runs at 36.5/s with 28.5 / 37.3 / 37.3 ms median / P95 / P99 and zero stride changes in the worst second. The prior divisor build ran at 56.83/s with 18.4 / 21.8 / 21.8 ms and up to 33 stride changes per second.

On the 75→120→75 step the previous divisor algorithm took about 75 ms to slow down and 275 ms to speed back up. The candidate took about 50 ms and 2.69 seconds on the same phase. Qualification generally takes one full observation to detect a sustained overload, or 2.5 seconds of qualifying observations to speed up plus up to two partial windows. A 1.5-second excursion does not upshift. The first delivered callback after the simulated stall renders immediately. The gradual ramp makes one transition in each direction.

Chromium 156 and SwiftShader replayed one phase of the audit trace for four scripted seconds with actual WebGL drawing. The rejected build submitted 239 frames and changed stride 11 times. The candidate submitted 183 frames at a constant stride of two, with a median of 21.98 ms and P95/P99 of 22.47 ms. A separate native Performance Lab capture exported successfully. Its software-only throughput does not establish hardware performance.

## Reproduction and hardware acceptance

Run from this branch with the three historical source checkouts available. Build the rejected divisor checkout separately for the WebGL comparison. The optional `--three-dir` argument in the Python probe can point to an offline copy of the pinned Three.js r180 modules.

```sh
python3 verify.py
node tools/opt03a_scheduler_probe.mjs ACCEPTED FIXED_GATE REJECTED_DIVISOR .
python3 tools/opt03a_browser_probe.py dist --audit-trace-comparison REJECTED_DIVISOR/dist --output /tmp/opt03a-webgl-trace.json
python3 tools/opt03a_browser_probe.py dist --scripted-only --output /tmp/opt03a-webgl-cases.json
python3 tools/opt03a_browser_probe.py dist --native-workload light-off --output /tmp/opt03a-webgl-native.json
NODE_PATH=/tmp/veilwards-browser/node_modules node --test tests/outline-recovery.browser.mjs
```

Verify 75 Hz on the physical PC and check 90–100 Hz with VRR enabled and disabled. Record presentation intervals, input-to-display latency, CPU and GPU work, and power or thermal limits. Software WebGL and the slot model cannot measure physical presentation. Physical Android acceptance remains deferred.
