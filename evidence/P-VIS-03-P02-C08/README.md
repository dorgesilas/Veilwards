# C08 · Comfortable imperfect arrival · decision needed

**The first replay experiment fails the surprise-contact and casualty tests. Keep C06.** The viewer can remove the delayed shuffle and preserve first response, but restoring C06's exact combat positions in one frame creates a larger jump. No playable C08 was built or promoted from this trial.

[Comparison film](arrival.mp4) · [Mouse test](mouse.json) · [Per-drill results](results.csv) · [Response times](response.csv) · [Per-tick measurements](timeline.csv.gz) · [Prior reassessment](../../docs/P-VIS-03-P02-C07-VISUAL-REASSESSMENT/README.md)

## What to review

The left side is unchanged C06. The right side is the rejected in-memory experiment. The film uses Training Solo renders, a fixed camera per shot, span 16.6, 25 frames per simulation second and playback at 1×. Each of the 870 source frames was checked against the corresponding submitted body matrices. The clip has no audio.

| Time | Watch |
|---|---|
| 0–7.20 s | Vanguard stops at 1.00 s. The left corners start again at 1.60 s. The right group remains in place. Compare the next order at 4.60 s and the reversal at 6.04 s. |
| 7.20–10.20 s | Spearmen disengage with some committed and others free. Both sides keep the same cues. |
| 10.20–14.40 s | Spearmen finish the withdrawal in open space. Compare local adjustments after the flag stops at 11.48 s. |
| 14.40–17.40 s | A new nearby target appears. Step from 15.92 to 15.96 s to see the failed transition on the right. |

## Independent reproduction with real controls

Start a fresh session with no targets. Select Vanguard and click (9,7), or select Spearman and click (8,7). Leave the group for 210 updates of 40 ms after the click. Click **Targets**. The training fixture places the regular pair at (7,8) and (10,8). The largest submitted base displacement in the following update, in tiles, was as follows.

| Role | C06 | Trial | Target ID |
|---|---:|---:|---:|
| Vanguard | .01248 | .41926 | 2 |
| Spearman | .01248 | .42003 | 1 |

The mouse drill used actual page controls and fixed update intervals. The scripted film uses a separate single-target injection at (4,9) with Vanguard at (4,8). The same fault occurs with either input. These are deterministic observations and do not measure device latency.

## Why the transition fails

The [trial](../../tests/miniature/arrival/retain.js) takes the previous comfortable placement on the C06 quiet edge before station reassignment. It checks travel history, active contact, vicinity, terrain, spacing, reservations, velocity and room. It leaves logical offsets, assignment, heading and gait history to C06. It removes stationary step and lift only from the draw submission. It never adds forward carry. A departure keeps the opening .10 tile of translation and interpolates back to scoring offsets over the next .75 tile of actual travel. These are diagnostic parameters, not changes to the gameplay envelope. This reduces the discrepancy ahead of the sampled repeated turns but increases peak local steps, e.g. .04640 to .07089 tile on Vanguard after a diagonal at 40 ms.

The experiment removes all 45 later moving ticks in both empty diagonal drills at 40 ms. It remains still through a 40-second run. Near a known target the experiment defers to C06, so the closely spaced two-target peel drills still show the original regroup. Safe empty stops and displacements required for clearance must be judged separately.

In the scripted Vanguard contact drill, tick 194 has stationary bases .40766 tile from the internal C06 corners. At 195 the combat pose must match C06 exactly. C06 steps .01248 tile and the experiment steps .42013 tile. Even in the most favorable direction the distance is at least .40766 − .01248 = .39518 tile. The command can arrive without any advance movement. The existing combat system cannot both preserve those absolute transforms instantly and keep the retained bodies continuous. A roster change also exposes a .40766 tile discontinuity among survivors. Reducing the time to recover during travel cannot solve those stationary cases.

Directly changing the assignment or offsets before [organicContact](../../src/experiments/miniature/organic/occupation.part) would change distance rankings and potentially the fighters. The replay deliberately preserves this selection. No gameplay or combat policy changed.

**Management decision requested.** Allow the viewer to anchor a protected animation at a soldier's retained position while preserving C06's selected fighter, attack time, target, facing, relative weapon and boot motion and gameplay. This would allow different absolute matrices during the handoff. Clearance, grounding, weapon reach and cue readability would still need verification. No exception has been applied. Without that authorization the experiment stops here.

## Verification boundary

The test loads the [returned C06 HTML](../../artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html) directly and checks SHA-256 `40813cf2fa6d7e990a885e2f718ad6b2f6476d81f803de901fe9680a12eb9ba2` against the [published snapshot](https://github.com/dorgesilas/Veilwards/tree/cd34d2055a17726497be3511726ba4e0cdf072a2/artifacts/P-VIS-03-P02-C06). C06 implementation `13c2133026cbd5525c1902affdc42523e37ad567` and checkpoint `5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a` both have source tree `32d0e48e3ee3af4aec69f187ac02b1f20beed071`. The diagnostic files accompany the reassessment at parent `b81521e308e51ba5c4f92dbed40efcec7a16df53`. No C07 runtime or easing is loaded. No source, builder, existing suite, artifact or reference branch was modified.

Chromium 156.0.8078.79, Playwright, SwiftShader, seed 51, two five-member groups, offline. There were 54 paired drills per clock. The comparison checks canonical simulation including events, collisions and RNG, routes, targets, assignments, logical offsets, underlying pose history, body orientation and exact reserved body, boot and weapon submissions. Counts include repeated scenarios and resets. Sweeps sample inter-frame chords and do not certify continuous collision freedom.

| Clock in ms | Paired rows | Protected member samples | Swept intervals | Stationary correction ticks A / B while retained |
|---|---:|---:|---:|---:|
| 40 | 17,684 | 10,872 | 6,600 | 1,250 / 0 |
| 20 | 35,314 | 21,711 | 13,182 | 2,492 / 0 |
| 9, 31, 27, 13, 16, 24, 33, 7 repeating | 35,314 | 21,685 | 13,226 | 2,502 / 0 |

All 88,312 paired state comparisons and 54,268 reserved sample checks matched. The cut back into those samples failed visual continuity. The measured minimum peer, weapon and boot distances over sampled retained intervals were .47862, .30056 and .38760 tile. Full normal/repeated/skipped/absent submission and exclusion coverage, traffic and performance qualification of a playable have not been done. The diagnostic uses temporary pose copies that are unsuitable for a production frame loop. The [allocation and pacing gate](../P-VIS-03-P02-C07/PERFORMANCE.md) stays open. Physical Android, live co-op, Campaign and owner acceptance remain unverified. Shared destinations and cliff-edge boots remain inherited limitations.

[Response checks](../../tests/miniature/arrival/response.py) compare the first submitted displacement over .01 tile along +z or the return diagonal, and the first yaw change over .01 rad. All five member times matched in 36 comparisons. Forward departure took 80 ms. First open reversal response took 80 / 80 / 73 ms. An early analysis incorrectly applied that open reversal schedule to a different phase of the irregular clock. For the second Spearman order following idle the first yaw was 80 ms in both runs. The check still requires exact equality to the matched C06 for each soldier.

### Baseline checks and diagnostic identity

On a detached clean C06 checkout at `5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a`, `python3 -B verify.py` passed 1,147 gameplay tests, 32 benchmarks and the exact Batch 1 comparison. `node tests/individual-animation.mjs` reported 147 checks. The Training damage-containment browser suite passed all seven tests with the existing preparation navigation timeout wrapper and local Three.js modules. These checks establish the baseline only. The full historical paired suites and a C05/C06/C08 performance comparison were not rerun for the rejected harness.

[Diagnostic code](https://github.com/dorgesilas/Veilwards/commit/dcd0fa490c1e32f2332d0e9c7ff3961936b81e58) adds only files under `tests/miniature/arrival`. Its tree is `77a6ce2c0569c94ccab9aaa7951b53067ef1d21a`. Its source tree remains the research checkout's `54676416fababd51fbf85ceac1cfac87937633bf`. The executable under test is the hash-checked C06 artifact in both panes. The film is 502,249 bytes, SHA-256 `b4939baedc11500ec8146c5959dc9cbcc5f3f0872ac129d18fcead988827a53d`.

## Reproduce the diagnostic

Use a clean disposable checkout with the historical objects, from repository root. The existing preparation tool supplies ignored historical files required by imported test modules. The actual A and B input is the returned artifact in the repository. Install Python Playwright, Chromium at /usr/bin/chromium, Pillow, DejaVu Sans and ffmpeg.

```sh
python3 -B tests/miniature/recovery/prepare.py
T=tests/miniature/arrival
for clock in 40 20 mixed; do python3 -B "$T/run_trial.py" "$clock"; done
python3 -B "$T/check_trial.py"
python3 -B "$T/response.py"
python3 -B "$T/mouse.py"
python3 -B "$T/film.py" 0
python3 -B "$T/film.py" 1
python3 -B "$T/film.py"
```

The per-tick CSV records commands at the first update after dispatch. Time is simulation seconds. Gap is maximum A/B base separation. Step A and B are the largest member displacements since the preceding update. Held describes admission, even if both placements coincide. Event records the most recent rejection or exit. Per-drill extraOnCut compares peak step sizes specifically on interrupted exits. A successful measurement run can document a failed experiment.
