# RES-01 playables and verification

These playables come from clean source commit `1afb2321aef8c624ef78dec84aff5a1ed8b1fb28` and runtime tree `08b21c085099a611a5d30ce22ded7d814eeceb03`. The archived Multiplayer engine and the embedded Solo engine match byte for byte. See the [investigation and recording guide](../docs/res-01.md).

| Check | Result |
| --- | --- |
| Gameplay regression suite | 1,107 passed |
| Benchmark suite | 31 passed |
| Batch 1 numerical comparison | Matched the checked-in fixture |
| Chromium desktop and 844 × 390 landscape touch | Four passed, including native local Host and Guest with TCP TURN |
| Exact Solo HTML, served over local HTTP | Loaded, entered Training Ground, and exported an opt-in JSON trace bearing the clean source commit |
| Source comparison | Neutral arrival, Lone cast, queued skill, and companion ordering faults reproduced on official v4.47 and C01 |
| Direct marker comparison | Ground command reproduced on C01 and official v4.47 |
| Continued gameplay symptom | Unreproduced, still open |

The evidence archive contains raw passing runs for RES-01, the local C01 suite, and before-fix comparison probes. Failing assertions in the before-fix logs are the observations that distinguish the inherited behavior from the corrected run. Browser runs used Chromium 156, the pinned Three.js build and an emulated touch viewport. The native multiplayer case used local signaling fixtures with an actual WebRTC data channel. Public signaling and physical touch devices were outside these runs.
