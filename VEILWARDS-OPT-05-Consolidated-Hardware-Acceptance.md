# VEILWARDS — OPT-05 Consolidated Hardware Acceptance

**Current stage:** OPT-05A initial hardware screening

**Verdict:** Pending the first consolidated physical captures.

## Build and scope

The accepted head of `dev/optimization-foundations` is `6d954627a201494a76abf6cb593e1f6776a1b571`. The pinned playable build embeds `60b8cda3b963b639b363adc7556304410a556658` with a clean source stamp. Both revisions have source tree `232b788c0700f05017a41468644fafe81dbf7867`. The pinned Solo HTML passed the published SHA-256 check. [Accepted commit](https://github.com/dorgesilas/Veilwards/commit/6d954627a201494a76abf6cb593e1f6776a1b571) · [Download pinned Solo HTML](https://github.com/dorgesilas/Veilwards/raw/3be21ccaa6b014da372383eb4e923cacd877fe92/opt03e/builds/Veilwards-OPT-03E-60b8cda3-Solo.html) · [Checksums](https://github.com/dorgesilas/Veilwards/blob/3be21ccaa6b014da372383eb4e923cacd877fe92/opt03e/builds/SHA256SUMS.txt)

## OPT-05A owner session

1. Download the Solo HTML and open it in the device's usual browser with an internet connection so it can load Three.js. Use the display mode and orientation you normally play with. Keep the same refresh mode, browser zoom, viewport, and orientation for the two runs on each device.
2. From the main menu, open **Performance Lab**. For the first run choose **Training · 100 active**. Use **Quick · 10 + 30 s** and set the following explicitly. **Reference rendering** is the diagnostic selector and works with **Fast** spheres and **Selective** receivers when those are chosen separately.

   | Control | Value |
   |---|---|
   | Shadows | On |
   | Rendering diagnostic | Reference rendering |
   | Spheres | Fast |
   | Sphere receivers | Selective |
   | Ordinary terrain | Batched |
   | Figure silhouettes | Instanced |
   | Render resolution | Auto |

3. In **Device and session details**, enter the device, OS, refresh setting if known, and a short session label such as `redmi-quick-a`. In **Run notes**, include orientation, power or battery-saver status, and any interruption or unusual warmth. Add the browser version here if convenient. The export includes browser/renderer information, viewport, framebuffer dimensions and effective WebGL ratio. Keep unknown details marked unknown or blank.
4. Press **Start** and let the 10-second warm-up and 30-second capture finish. Keep the game visible and avoid moving the camera, rotating the device or resizing the window during capture. After completion, use **Export JSON** before starting the next run.
5. Repeat with **Training · 200 active** and the same settings. Upload both original JSON files after each device session. If a run stops, the browser crashes or an export fails, retain any available JSON and include a short note.

| Device | 100 Active | 200 Active | Screening objective at 200 |
|---|---|---|---|
| Core i5-12400F-class / RTX 4060 desktop | Awaiting export | Awaiting export | Approximately 60 render submissions/s |
| Redmi Pad Pro / Snapdragon 7s Gen 2 / Adreno 710 | Awaiting export | Awaiting export | Approximately 30 render submissions/s |
| Pixel 7 / Tensor G2 / Mali-G710 | Awaiting export | Awaiting export | Establish consolidated throughput and check for stability issues in the Quick runs. Cumulative improvement and sustained stability require supporting evidence. |

One pair per device is enough for screening. Start with whichever device is convenient and send each pair as it becomes available.

## Analysis when reports arrive

Check the build stamp, report/capture status, duration, scenario, population trajectory, graphics policies, recorded display mode, and actual framebuffer before comparing results. Per capture, record callback and submission rates, median/p95/p99 render intervals, wall times for simulation, preparation and rendering, draw and triangle counts, long tasks and GPU timing when available. Report anomalies and unknown values alongside the numbers.

Assess each 200-figure result against the device objective and use its 100-figure capture to examine load sensitivity. If callback supply is already low, qualify the result with delivered callback cadence. CPU submission wall time can include driver or GPU waits. Missing GPU timers leave GPU execution unmeasured. The Lab measures render submissions. Physical display presentation requires separate evidence. Quick runs provide a short screening sample and leave thermal stability and live multiplayer acceptance open. Auto is the common screening setting. Device-specific recommendations follow the results.

Choose follow-up tests after screening. Any future lower-resolution comparison should keep the scene and other settings fixed, include a readability and outline check, and be limited to devices that warrant it. Physical scheduler comparisons, sustained Android runs and live sessions remain pending.

## Historical evidence retained

| Evidence | Result in its original conditions | How to use it |
|---|---|---|
| OPT-03C desktop, RTX 4060 | Training 200 Active with selective rendering and shadows on at 1685 × 948 and approximately 60 Hz callbacks. OPT-03B → OPT-03C measured 57.57 → 59.97 render submissions/s. | Retain the original comparison. Different callback cadence, framebuffer or graphics policies in screening can explain part of any change. |
| OPT-03C tablet, Snapdragon 7s Gen 2 | At 1872 × 1052, ratio 1.6 and a 1024² shadow map, Selective ON measured 30.93 at 100 and 24.67 at 200 render submissions/s. Reference OFF measured 38.97 at 200 and also changed sphere instancing. Each condition was one 30-second capture with no Android GPU timer. | Use Selective ON as context if conditions match. Reference OFF does not isolate a single graphics change. |
| OPT-04B Pixel 7 | The initial 200-figure comparison measured 23.767 → 58.533 render submissions/s. A matched same-runtime batching toggle at 931 × 523 measured 25.300 → 57.367 pooled → batched, with Three.js wall time 29.144 → 8.821 ms. | Carry forward validated terrain-batching evidence. Establish a consolidated before/after claim only if compatible baselines and device settings are available. |
| Later deterministic renderer and scheduler verification | Matched software captures checked geometry, state and visual equivalence, and controlled replays checked scheduler behavior. | Retain as correctness evidence. Hardware throughput, displayed frames and live-network stability remain physical questions. |

[OPT-03C hardware evidence](https://github.com/dorgesilas/Veilwards/blob/4c42fb599a49c6491654d8da31f52a3c15f4cffb/VEILWARDS-OPT-04A-Bottleneck-Investigation.md) · [OPT-04B Pixel 7 evidence](https://github.com/dorgesilas/Veilwards/blob/5c2c0cf816d42f79238d8e987f6ce963bba64e01/VEILWARDS-OPT-04B-Terrain-Batching.md) · [OPT-03E reconciliation and software acceptance](https://github.com/dorgesilas/Veilwards/blob/3be21ccaa6b014da372383eb4e923cacd877fe92/VEILWARDS-OPT-03E-Scheduler-Reconciliation.md)

## Known findings carried forward

- Bounded short-stall phase recovery can render on several consecutive callbacks before normal pacing resumes.
- The inherited ordinary-play renderer exception path can stop the animation callback chain outside Performance Lab. It remains a separate release-preparation reliability follow-up.
- A pre-existing WebGL warning can occur on the first frame after context restoration.
- The OPT-04C review found a minor MSAA-sensitive rasterization difference.
