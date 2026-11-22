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
