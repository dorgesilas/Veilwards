# OPT-03A frame pacing correction

The accepted development baseline is `729e71aeba429898f2ac97d37362fe1561b1080c`. The rejected candidate is `1edbc91853bbcf74ba2b8f177dfe5eb00b508a7e`. Both chose the first callback after a fixed elapsed-time threshold. The rejected 10.611 ms threshold fell between the regular 94 and 95 Hz intervals. Sub-millisecond variation at the same average 94 Hz could also push individual callbacks across it, changing the number of callbacks per submitted frame.

## Policy

Choose an integer divisor of the **delivered callback cadence** and count callbacks since the last successful render. Cadence is estimated in windows of at least 125 ms. Start conservatively at divisor two. Increase the divisor when a window exceeds 92 callbacks/s per current divisor. Decrease it only after two consecutive windows support the faster pacing at no more than 90.5 callbacks/s per proposed divisor. Keep the current choice in the 90.5–92 band. Normal jitter then affects the duration of each callback interval without repeatedly deciding whether to submit.

Submit on the first callback and allow an interval of at least 16 ms since the previous callback to bypass the divisor. These sparse deliveries already leave at least 16 ms between submissions. A gap of at least 100 ms discards the partial observation and pending promotion, while retaining the established divisor. The first callback after such a gap can render immediately. A 10 ms spacing guard in the callback clock bounds fast transients to at most 100 successful submissions in a half-open second, with headroom for individual timestamp variation at 90 Hz. The 92/s target governs settled cadence, including at 180 and 240 Hz. There is at most one submission per callback and no render debt, queue, new timing read or allocation in the pacing code. The cadence clock is independent of the simulation clock, which the game can reset.

This preserves the authoritative and guest update paths, the 60 ms simulation clamp, input handling, camera-before-render order, HUD updates, network timers and Performance Lab recovery. OPT-02C Sphere Fast/Full selection and render-pass code are unchanged. At cold start or following a sustained shift to a slower cadence, render opportunities can remain conservative for roughly 250 ms while the faster divisor qualifies.

## Controlled results

The Node probe executes each checkout's frame loop. Its deterministic display-slot model charges 0.8 ms for update and 3, 11 or 16.5 ms per render. Work can consume later callback opportunities. It measures twelve seconds after one second of warm-up. The numbers describe callback delivery, submission timing and modeled work. Hardware presentation and GPU execution require separate measurement.

Each fixed-rate row shows **baseline / rejected / corrected**. Under light work the median, P95 and P99 are equal to the listed interval at each regular rate.

| Nominal slot rate | Light submissions/s | Light render interval ms | Intermediate submissions/s | Heavy submissions/s |
|---:|---:|---:|---:|---:|
| 60 | 60 / 60 / 60 | 16.67 / 16.67 / 16.67 | 60 / 60 / 60 | 30 / 30 / 30 |
| 75 | 37.5 / 75 / 75 | 26.67 / 13.33 / 13.33 | 37.5 / 75 / 75 | 37.5 / 37.5 / 37.5 |
| 90 | 45 / 90 / 90 | 22.22 / 11.11 / 11.11 | 45 / 45 / 45 | 45 / 45 / 45 |
| 94 | 47 / 94 / 47 | 21.28 / 10.64 / 21.28 | 47 / 47 / 47 | 47 / 47 / 47 |
| 95 | 47.5 / 47.5 / 47.5 | 21.05 / 21.05 / 21.05 | 47.5 / 47.5 / 47.5 | 47.5 / 47.5 / 47.5 |
| 100 | 50 / 50 / 50 | 20 / 20 / 20 | 50 / 50 / 50 | 50 / 50 / 50 |
| 120 | 60 / 60 / 60 | 16.67 / 16.67 / 16.67 | 60 / 60 / 60 | 40 / 40 / 40 |
| 144 | 48 / 72 / 72 | 20.83 / 13.89 / 13.89 | 48 / 72 / 48 | 48 / 48 / 48 |
| 180 | 60 / 90 / 90 | 16.67 / 11.11 / 11.11 | 60 / 60 / 60 | 45 / 45 / 45 |
| 240 | 60 / 80 / 80 | 16.67 / 12.50 / 12.50 | 60 / 80 / 60 | 48 / 48 / 48 |

| Variable callbacks, light work | Submissions/s B / R / C | Rejected median / P95 / P99 ms | Corrected median / P95 / P99 ms |
|---|---:|---:|---:|
| 94 Hz, alternating ±0.15 ms | 47 / 47 / 47 | 21.28 / 21.28 / 21.28 | 21.28 / 21.28 / 21.28 |
| 94 Hz, repeating −0.18/+0.09/+0.09 ms | 47 / 62.67 / 47 | 10.73 / 21.19 / 21.19 | 21.19 / 21.46 / 21.46 |
| 94↔95 Hz, one-second windows | 47.25 / 70.50 / 47.25 | 10.64 / 21.05 / 21.05 | 21.16 / 21.28 / 21.28 |
| VRR-like interval pattern near the boundary | 47.33 / 56.83 / 47.42 | 18.80 / 21.20 / 21.20 | 21.20 / 22.20 / 22.20 |
| VRR-like 75↔120 Hz with jitter and a 110 ms stall | 48.42 / 66.75 / 63.92 | 13.53 / 16.87 / 16.87 | 16.47 / 16.87 / 26.87 |

At the former cliff the corrected candidate submits every second callback for all four near-boundary inputs. Remaining interval variation comes from the delivered spacing of those pairs. In the wider variable case all three runs had a 133.13 ms maximum gap. Recovery uses the next callback, with no burst. Deliberate changes in delivered cadence take time to qualify, which accounts for the longer corrected tail in the 75↔120 test.

At 75 and 90 Hz under light work the correction uses 225 and 270 modeled render CPU ms/s, versus 112.5 and 135 on baseline. At steady 94 Hz the correction uses 141 ms/s, versus 282 on the rejected version. At intermediate 144 Hz, work consumes slots and the corrected policy sees 96 callbacks/s. It submits at 48/s (528 modeled ms/s), matching baseline. The rejected policy submits at 72/s (792 ms/s) on a different delivered cadence. Heavy modeled work is unchanged. These are model costs, and increased submissions can increase CPU and GPU work per second on real hardware. A phase-locked 90/s target on 95 Hz was ruled out because it would raise the steady budget from 47.5/s and introduce uneven callback divisors.

## Native SwiftShader

Chromium 156 WebGL 2 ran six captures in baseline/rejected/corrected/corrected/rejected/baseline order, using fresh contexts in one browser. The seeded 200-figure scene was frozen at 0.31 game seconds after 38 hits, with Sphere Fast enabled. Each capture followed five seconds of native warm-up and lasted at least 6.5 seconds. Every delivered callback submitted one game frame with 7,777 draw calls.

| Build | Native callbacks/s | Median whole-callback CPU wall time across runs |
|---|---:|---:|
| Baseline | 2.19–2.74 | 30.70–41.00 ms |
| Rejected | 2.49–2.88 | 28.70–30.80 ms |
| Corrected | 2.80–2.85 | 27.60–32.55 ms |

The earlier ordering with lower rejected throughput did not recur consistently. Gaps between callback exit and the next callback entry accounted for 308–418 ms at the median in these short software runs. GPU timer queries were unavailable. The samples do not establish a cause, hardware throughput improvement or physical presentation performance.

## Verification and reproduction

`python verify.py` passed the five-artifact build, 1,028 gameplay tests, 22 benchmark tests and the Batch 1 numerical comparison.

The Chromium replay uses the built game with real WebGL 2 and injected callback timestamps. The corrected build submitted 12 of 24 callbacks at steady 94, 95 and 100 Hz, and in both jitter traces and the 94↔95 transition. The rejected build submitted 24 of 24 at steady 94 Hz and 16 of 24 with the repeating jitter. Camera rotation appeared in the first eligible submission. At 75 and 144 Hz, the scripted delay from input immediately after a render to the next submission dropped from 26.67 to 13.33 ms and from 20.83 to 13.89 ms respectively versus baseline. The probe also verifies unchanged paused simulation time and three Three.js render invocations per game submission. An injected error restored Sphere Fast and the outline passes after the lab stopped. Sphere Fast used 3,667 calls and Sphere Full and the lab reference used 4,383 in the same scene. A separate native Performance Lab smoke capture completed and exported with matched callback and submission counts, no changed conditions and an unavailable GPU timer.

The benchmark regressions now warm up before asserting settled divisors. Fixed-rate coverage includes intermediate load and all ten rates shown above. The near-90 jitter assertion checks the settled one-to-one interval stream. New cases assert exact every-other callback behavior at the old cliff, the hysteresis band from either direction and the transient spacing guard. The short metrics fixture renders on 7, 21 and 100 ms after the first-submission change, still recording three submissions, five callbacks and the same clamped game advance. The 144 Hz metrics and timing-read counts and the host/guest clock expectations are unchanged.

Build each checkout with `python build.py`. From the corrected branch run the deterministic comparison and then the browser probe with each built `dist` directory. Playwright and Chromium are optional for this verification. `--three-dir` points to the offline cache of the two unchanged Three.js r180 CDN modules.

```sh
python verify.py
node tools/opt03a_scheduler_probe.mjs BASELINE REJECTED .
python tools/opt03a_browser_probe.py dist --scripted-only --output /tmp/opt03a-replay.json
python tools/opt03a_browser_probe.py dist --native-comparison BASELINE/dist REJECTED/dist --output /tmp/opt03a-native.json
```

The independent acceptance should repeat the 75 Hz physical PC test and check fixed refresh modes around 90–100 Hz with VRR enabled and disabled. Compare presentation, input-to-display latency, callback and submission intervals, and renderer CPU and GPU work under matched graphics conditions. Physical Android acceptance remains deferred by owner decision.
