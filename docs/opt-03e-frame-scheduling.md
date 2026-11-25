# OPT-03E refresh-rate-independent frame scheduling

## Why the gate skipped views

The accepted development head is `7ce4cc16129f9d19c77155488c10d15f685560c2`, including OPT-03C. The prior frame gate reset its clock after each actual render and required more than 14 ms to pass before rendering again. A 75 Hz callback arrives every 13.333 ms, so the first callback after a render always missed and the second rendered. At 60 Hz, the 16.667 ms gap cleared the gate every time. At 144 Hz, two callbacks span 13.889 ms, so the old gate rendered every third callback. The physical 75/60 Hz observations in the assignment match this mechanism.

The gate and its existing 144 Hz regression establish that render work was deliberately throttled. The 14 ms minimum spacing permits up to about 71.4 submissions/s on a suitably timed callback stream. The integrated code specifies no fixed target. This candidate uses a conservative **60 renders/s steady-state budget**. That retains the accepted 60 Hz behavior, fits under the former maximum, and keeps high-refresh devices from rendering on every callback. This is an explicit policy choice. The parked OPT-03A draft proposed a separate experimental budget.

## Scheduling policy

An eligible callback renders once and advances the next deadline by 1/60 second from the previous deadline. This preserves the fractional phase when an eligible callback arrives late. The 0.1 ms tolerance accounts for timestamp rounding at a deadline. A callback that reaches two more deadlines discards the overdue slots and starts a fresh interval. The code makes its decision from the animation callback timestamp and requires no new clock read or queued work.

Simulation, its raw and 60 ms-clamped deltas, guest presentation, and the camera still update once per callback. Snapshot and ping conditions still use their original callback-time thresholds. The Lab records an animation callback at its current entry point and a game submission only when a render actually runs. The Sphere Fast and Full paths use the same scheduling decision.

When refresh and budget are not integer multiples, adjacent rendered frames can span either of two callback intervals. At 75 Hz, the candidate uses a repeating mix of 13.33 and 26.67 ms gaps. At 144 Hz it uses 13.89 and 20.83 ms gaps. This bounded variation follows the display callback grid. The render deadline stays independent of the measured callback rate.

## Controlled callback replays

Both actual frame loops were replayed for four seconds with timestamps rounded to 0.1 ms. Renders and skips are totals over four seconds.

| Callback Hz | Baseline renders/s | Candidate renders/s | Baseline → candidate renders | Baseline → candidate skipped callbacks |
| ---: | ---: | ---: | ---: | ---: |
| 60 | 60 | 60 | 240 → 240 | 0 → 0 |
| 75 | 37.5 | 60 | 150 → 240 | 150 → 60 |
| 90 | 45 | 60 | 180 → 240 | 180 → 120 |
| 120 | 60 | 60 | 240 → 240 | 240 → 240 |
| 144 | 48 | 60 | 192 → 240 | 384 → 336 |
| 165 | 55 | 60 | 220 → 240 | 440 → 420 |

Each candidate replay gave exactly four simulated seconds, one update and one scheduled callback per callback, and the expected host snapshot timestamps. A jittered 60 Hz guest trace checked guest and camera deltas, the guest ping sequence, and recovery from a 250 ms stall. The stall allowed one render, skipped the next half-period callback, and resumed at the following budget interval.

A repeatable 120 Hz CPU model charged 2 ms for each update and used per-render work of 4, 19, 41, then 4 ms in successive seconds. Baseline and candidate both produced 60, 40, 20, then 60 renders as the load rose and recovered. The replay skipped refresh callbacks while the model CPU was busy and checked elapsed simulation against the delivered callback timestamps.

## Matched Chromium captures

The harness ran Training 200 Active with shadows on in Chromium 156, Three.js r180, and ANGLE/SwiftShader. Each case used exactly one-third of a second of scripted callbacks within a 334 ms Lab window. The shorter window gives integer render totals, so its counts can round differently from the four-second rates above. The paired Lab exports identify the accepted baseline and candidate build commit `4a208db79ea4271f87febc42350fc8dc39195152`. The scheduler implementation is commit `d73eb3d2fd6912ef0ee3a415e468e5d00e0fa3cf`.

| Callback Hz | Sphere mode | Callbacks | Baseline → candidate renders | Median render interval, ms | P95 render interval, ms |
| ---: | --- | ---: | ---: | ---: | ---: |
| 60 | Fast | 20 | 20 → 20 | 16.67 → 16.67 | 16.67 → 16.67 |
| 75 | Fast | 25 | 12 → 20 | 26.67 → 13.33 | 26.67 → 26.67 |
| 90 | Fast | 30 | 15 → 20 | 22.22 → 11.11 | 22.22 → 22.22 |
| 120 | Fast | 40 | 20 → 20 | 16.67 → 16.67 | 16.67 → 16.67 |
| 144 | Fast | 48 | 16 → 20 | 20.83 → 13.89 | 20.83 → 20.83 |
| 165 | Fast | 55 | 18 → 20 | 18.18 → 18.18 | 18.18 → 18.18 |
| 75 | Full | 25 | 12 → 20 | 26.67 → 13.33 | 26.67 → 26.67 |

All seven pairs matched serialized game state, Lab simulation progression, callback statistics and population. The shared-time 640 × 360 WebGL checkpoints matched pixel for pixel. Their draw and triangle counts also matched within each pair. Each Lab submission had a matching renderer counter sample. The attached browser evidence contains the 14 Lab exports, 14 images, checkpoint comparisons and test logs. The virtual clock determines the reported cadence.

## Verification

- 1,028 gameplay regressions, 25 benchmark and scheduler tests, 11 Chromium browser tests, and the Batch 1 numerical comparison passed.
- The browser suite covered selected outlines and fault recovery, sphere mode switches, touch, Training lifecycle, and host/guest snapshots through a local test transport. Its 14 matched state checkpoints used 20 ms steps and were pixel-identical.
- Playable builds embed the source commit in the engine and Lab export. Use the checksummed private artifacts for A/B testing.

## Physical acceptance

1. Use the same PC, Chrome version, window size, scene and graphics options for both builds. Set the display to 75 Hz and repeat at 60 Hz and 144 Hz where offered. Record the actual refresh setting and whether VRR is enabled.
2. In **Performance Lab**, run **Training · 200 active**, **Quick**, and **Selective figure-sphere receiver suppression** for the shadows-on Fast comparison. Export both JSON reports. Compare `animationCallbacks.hz`, `gameRenderSubmissions.hz`, and `gameRenderSubmissions.intervalMs`. The candidate targets around 60 submissions/s when callback supply and render cost allow it. Run **Reference rendering** as the Sphere Full control.
3. Watch motion and camera turns and record a separate Chrome presentation trace on hardware. Repeat a high-refresh run on Android and check sustained cadence and thermals. Check input response and live multiplayer on the devices during hardware acceptance.

Scripted callbacks establish submission scheduling. Display presentation, hardware CPU/GPU throughput, input latency and Android thermal behavior require device measurements.

## Reproduce and roll back

Use Chromium and the same Three.js r180 dependency as the game. Build each checkout before running the capture harness.

```sh
git worktree add --detach /tmp/veilwards-opt03e-base 7ce4cc16129f9d19c77155488c10d15f685560c2
(cd /tmp/veilwards-opt03e-base && python3 build.py)
python3 verify.py
npm install --prefix /tmp/veilwards-browser --no-save playwright-core@1.65.1 three@0.180.0
export NODE_PATH=/tmp/veilwards-browser/node_modules
OPT03C_BASELINE_DIR=/tmp/veilwards-opt03e-base OPT03C_VISUAL_DIR=/tmp/veilwards-opt03e-regression \
  node --test tests/outline-recovery.browser.mjs
node tools/opt-03e-lab.mjs /tmp/veilwards-opt03e-base . /tmp/veilwards-opt03e-captures
```

For hardware rollback, reopen the supplied OPT-03C baseline build. To reproduce the source rollback, run `git switch --detach 7ce4cc16129f9d19c77155488c10d15f685560c2` from a clean checkout and rebuild. If this draft is later integrated, revert the integration commit on the target branch. Use `git revert -m 1 <merge-commit>` for a merge commit or `git revert <squash-commit>` for a squash merge. These procedures restore the former gate while retaining OPT-03C.
