# VEILWARDS — OPT-03E Scheduler Reconciliation

## Development acceptance

**Independent verdict — PASS for development integration.** No new integration blockers remain. PR #10 merged into `dev/optimization-foundations` at `6d954627a201494a76abf6cb593e1f6776a1b571`. Its complete Git tree `fabcd7833f820249d0ace769b88c3811fb9c4e00` exactly matches approved PR head `9c2057c62496258bc0aede7b021225995a83f562`. The merged `src` tree `232b788c0700f05017a41468644fafe81dbf7867` matches pinned playable runtime `60b8cda3b963b639b363adc7556304410a556658`. The pinned builds, checksums and verification evidence carry forward. [Merged PR](https://github.com/dorgesilas/Veilwards/pull/10) · [Accepted baseline](https://github.com/dorgesilas/Veilwards/commit/6d954627a201494a76abf6cb593e1f6776a1b571)

- Bounded short-stall phase recovery can produce several consecutive render callbacks before normal pacing resumes.
- An ordinary-play renderer exception outside Performance Lab can terminate the animation callback chain. This behavior is inherited from the previous accepted baseline. Track ordinary-play renderer exception recovery as a separate runtime reliability follow-up during release preparation.

Physical throughput, display presentation, input responsiveness, sustained Android thermal behavior and live multiplayer remain deferred to OPT-05. The historical scheduler branch, experimental visual branch and official v4.46 were preserved.

## Source and scope

| Revision | Git commit |
|---|---|
| Accepted development baseline | `9e4d0fd669f8faed65af42e6ba0a2b6a9659de67` |
| Reconciled playable runtime | `60b8cda3b963b639b363adc7556304410a556658` |
| Reconciliation PR source | `9c2057c62496258bc0aede7b021225995a83f562` |
| Original scheduler implementation | `d73eb3d2fd6912ef0ee3a415e468e5d00e0fa3cf` |
| Historical scheduler branch head | `5113c12107279616346347ebeb01dafc80e69324` |
| Confirmed common ancestor | `7ce4cc16129f9d19c77155488c10d15f685560c2` |

The original frame-loop and unit-test hunks applied cleanly to the accepted baseline. The original report was retained for historical evidence. The historical Lab harness was updated in place to select the current independent graphics settings and to compare telemetry against the actual main-scene submissions within the capture. The PR source differs from the playable commit only in the diagnostic harness. Both have source tree `232b788c0700f05017a41468644fafe81dbf7867`. [Runtime change](https://github.com/dorgesilas/Veilwards/blob/60b8cda3b963b639b363adc7556304410a556658/src/engine/08_game_loop_and_boot.part#L1-L55) · [Historical report](https://github.com/dorgesilas/Veilwards/blob/5113c12107279616346347ebeb01dafc80e69324/docs/opt-03e-frame-scheduling.md)

The sole runtime change replaces `t - drawLast > 14` with the original fractional deadline of 1,000/60 ms and 0.1 ms timestamp-rounding tolerance. Normal jitter retains fractional phase. A callback that arrives at least two additional deadlines late discards those missed slots and resumes one interval later. Each callback can render at most once. Simulation, guest presentation and camera updates still use the same per-callback deltas, including the 60 ms clamp. Network thresholds, graphics policies, accepted OPT-04D controls, and the benchmark cleanup wrapper are inherited intact.

## Controlled cadence

Both frame loops ran four-second replays with callback timestamps rounded to 0.1 ms. Each host and guest pair produced identical callback records for updates, delta values, camera work and queued animation callbacks. Host snapshot timestamps and guest ping messages matched. Only render eligibility changed. [Dual-loop replay output](opt03e/evidence/four-second-replays.txt)

| Callback rate | Baseline renders / s | Candidate renders / s | Total renders, baseline → candidate |
|---:|---:|---:|---:|
| 30 Hz | 30 | 30 | 120 → 120 |
| 60 Hz | 60 | 60 | 240 → 240 |
| 75 Hz | 37.5 | 60 | 150 → 240 |
| 90 Hz | 45 | 60 | 180 → 240 |
| 120 Hz | 60 | 60 | 240 → 240 |
| 144 Hz | 48 | 60 | 192 → 240 |
| 165 Hz | 55 | 60 | 220 → 240 |

The restored tests cover jitter, a 250 ms stall, and a 120 Hz load model with 4, 19, 41 and 4 ms of work per render in successive stages plus 2 ms per callback. The 30 Hz supply test checks one render and one simulation update per callback. A focused Chromium run simulated a page hide and separately injected a main-scene submission failure during a benchmark. The report closed as `page-hidden` and `render-failed` respectively. In both cases the next three callbacks, after a 250 ms gap, submitted `1, 0, 1` renders at 120 Hz callback spacing. The callback queue remained singular. [Interruption output](opt03e/evidence/interruption.json) · [Reproduction probe](opt03e/evidence/interruption.mjs)

## Matched Chromium evidence

The adapted historical harness ran fixed-clock Training 200 Active with shadows on. The default pairs used Fast spheres, selective receivers, Batched terrain, Instanced silhouettes and Auto resolution. The two 75 Hz controls used Full spheres with full receivers and pooled terrain and silhouettes at Balanced, and the default modes with Balanced and the legacy 75% framebuffer diagnostic. Capture lasted 334 ms, so counts in this table are integer totals from the scripted callback stream. The harness counted main-scene render calls, independently recomputed interval statistics from their timestamps, and matched them to Lab exports.

| Case | Callbacks | Renders | Median, ms | p95, ms | p99, ms |
|---|---:|---:|---:|---:|---:|
| 60hz-fast | 20 | 20 → 20 | 16.67 → 16.67 | 16.67 → 16.67 | 16.67 → 16.67 |
| 75hz-fast | 25 | 12 → 20 | 26.67 → 13.33 | 26.67 → 26.67 | 26.67 → 26.67 |
| 90hz-fast | 30 | 15 → 20 | 22.22 → 11.11 | 22.22 → 22.22 | 22.22 → 22.22 |
| 120hz-fast | 40 | 20 → 20 | 16.67 → 16.67 | 16.67 → 16.67 | 16.67 → 16.67 |
| 144hz-fast | 48 | 16 → 20 | 20.83 → 13.89 | 20.83 → 20.83 | 20.83 → 20.83 |
| 165hz-fast | 55 | 18 → 20 | 18.18 → 18.18 | 18.18 → 18.18 | 18.18 → 18.18 |
| 75hz-full-pooled | 25 | 12 → 20 | 26.67 → 13.33 | 26.67 → 26.67 | 26.67 → 26.67 |
| 75hz-framebuffer-75 | 25 | 12 → 20 | 26.67 → 13.33 | 26.67 → 26.67 | 26.67 → 26.67 |

All pairs matched serialized state, simulated time, population trajectory and the baseline callback stream. Each captured render had a matching draw-counter sample. At the common post-capture render timestamp, draw and triangle counts matched within each pair and the WebGL buffers were pixel-identical. All 16 Lab exports validated against the accepted Draft 2020-12 schema and identified the correct clean source commit. [Paired Lab exports, screenshots and summary](opt03e/evidence/lab)

Two additional Training 50 Idle checkpoints compared the active overrides directly at the shared 150 ms render. Full/Pooled/Balanced matched at 576 × 324, with 2,958 draws and 261,262 triangles per build. Fast/Batched/Balanced × 75% matched at 431 × 242, with 385 draws and 175,342 triangles per build. Fractional pixel ratios can floor one pixel below the decimal product in Three.js. Both paired readbacks and serialized states were identical. [Active-policy results](opt03e/evidence/active-policies.jsonl) · [Reproduction probe](opt03e/evidence/active-policies.mjs)

Chromium ran ANGLE/SwiftShader with Three.js r180. The replay controls callback timing, so the results quantify scheduler behavior and matched rendering. Physical display presentation and throughput require device measurements.

## Regression and packaging

- `python3 verify.py` passed 1,028 gameplay and 31 benchmark/scheduler tests, including both seeded gameplay differentials and the Batch 1 numerical comparison. [Full TAP](opt03e/evidence/verify.tap)
- All 18 Chromium cases passed, covering sphere, terrain and silhouette rendering, selection outlines, mouse and touch input, Training resets, map transitions, an actual host/guest exchange over local test transport, graphics preference and 75% diagnostic restoration, the one-shot framebuffer cleanup failure, and Draft 2020-12 schema validation. The schema accepted three runtime exports and rejected seven invalid variants. The local host/guest fixture leaves live-session acceptance open. [Chromium TAP](opt03e/evidence/browser.tap)
- The Recovery Kit from the candidate runtime passed archive integrity and internal SHA-256 verification. The archive-build source dirty marker is null because it lacks a Git working tree. The clean checkout builds carry explicit clean markers and both sets embed the same runtime commit. Both published Multiplayer ZIP files passed archive integrity and member verification. [Packaging evidence](opt03e/evidence/packaging.txt)

| Runtime | Solo HTML | Multiplayer ZIP |
|---|---|---|
| Baseline | [Solo](opt03e/builds/Veilwards-Baseline-9e4d0fd6-Solo.html) | [Multiplayer](opt03e/builds/Veilwards-Baseline-9e4d0fd6-Multiplayer.zip) |
| Reconciled candidate | [Solo](opt03e/builds/Veilwards-OPT-03E-60b8cda3-Solo.html) | [Multiplayer](opt03e/builds/Veilwards-OPT-03E-60b8cda3-Multiplayer.zip) |

[SHA-256 checksums](opt03e/builds/SHA256SUMS.txt)

## Reproduce, roll back and accept

Build both pinned revisions with `python3 build.py` then run `node tools/opt-03e-lab.mjs BASELINE_DIR CANDIDATE_DIR OUTPUT_DIR` from the PR source with Chromium, `playwright-core`, and Three.js r180. Use `CHROMIUM_PATH` and `THREE_BUILD_DIR` if the local dependencies require explicit paths. Prefix the browser test command with the same dependency variables and run `node --test --test-concurrency=1 tests/*.browser.mjs`. The schema regression uses Python `jsonschema` with Draft 2020-12 validation.

For immediate A/B rollback, run the pinned baseline build or check out and build `9e4d0fd669f8faed65af42e6ba0a2b6a9659de67`. If this work later lands through a merge commit, revert that merge with `git revert -m 1 <merge-commit>`. If it lands as a squash commit, use a regular revert. Both approaches retain OPT-04D.

During OPT-05, start with matched Quick Training 100 and 200 Active captures. Hold graphics settings, viewport, camera and selection fixed. Compare 60 Hz with 75 Hz and a high refresh mode, recording the display mode, any VRR setting, delivered callbacks and game-render intervals. Use a separate presentation trace and check input feel. Include sustained Android thermal testing and live multiplayer, including host and guest with independent graphics settings. Software callback replays establish scheduler behavior. Physical presentation, throughput, input responsiveness, thermals and live-session acceptance remain deferred.
