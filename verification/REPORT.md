# P-VIS-02-P02-C03 · Verification record

**13 December 2026 · Tier 2 local visual correction with extended checks.** [Review gallery](../README.md) · [Motion](../Vanguard-P02-C03.mp4) · [Checksums](../SHA256SUMS)

The C02 migration reproduced in the published Solo build. In C03 the same hand and blade stayed laterally fixed to the Soldier within floating-point precision through the sampled non-attacking motion. The hand still moved vertically and forward with gait. The owner retains artistic judgment.

## Source and delivery

| Item | Identity |
| --- | --- |
| Repository | [dorgesilas/Veilwards](https://github.com/dorgesilas/Veilwards) · Protocol 438 / Wire v10 |
| Verified starting branch | experiment/p-vis-02-p02-c02 · `c6d67a3323416baa384d17d9700507ae256af10c` · src `a81d943c9e0912f222b56625400bc773a3195af8` |
| C02 delivery | artifact `0c4c7a3b0c9e8b67971b7787642f8ee8cf5eaf1b` · evidence `192120d8cee8622890c86b125a71dd6d008b3912` |
| C02 HTML SHA-256 | `e8b7ab89d8d7c6c26856cb4ce2359f59d92b8bed4cddae4481f748d69c5c3e94` |
| New branch | [experiment/p-vis-02-p02-c03](https://github.com/dorgesilas/Veilwards/tree/3202d7a576ce0d6fa010dfa39277f405505877fb) |
| Recoverable checkpoint before extended verification | `d86f16a628231b7fc1c7b0dd53a2628007c179e5` |
| Implementation | `3202d7a576ce0d6fa010dfa39277f405505877fb` |
| Runtime src, both new commits | `7618c98caf897067e7e7fee53194fe295b0c1248` |
| Shared engine, C02 and C03 | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| Artifact commit | [delivery/p-vis-02-p02-c03](https://github.com/dorgesilas/Veilwards/tree/13d6eaa093ed8c17cb49b8efd164f0e5f9ffe0a4) · `13d6eaa093ed8c17cb49b8efd164f0e5f9ffe0a4`. The evidence commit is the immediate child on that branch. |
| Veilwards_P-VIS-02-P02-C03_Solo.html | 2,483,576 bytes · `c324f9c59e1a4190efdffabff5b89dc852fa68aa146c794f88aa59ff99b542bb` |
| Veilwards_P-VIS-02-P02-C03_Solo.zip | 674,424 bytes · `199c446515d1064ca3fac718d6dca898708d16930243b0d59ed62aeff9eed481` |

Before editing, the C02 source and delivery were clean. Local identities, remote branch refs, the C02 checksum manifest and preview readback matched. The C03 worktree began at the exact reviewed source. C01 and C02 branches and playables remain intact. This is an isolated artistic review candidate with no release, integration or freeze.

## Reproduction and correction

[Pre-edit measurement](c02-reproduction.json) · [Live frame data](stability.json) · [Summary](motion-summary.txt) · [Chart](../views/trace.png)

On the original C02 artifact, a forward move at 114% with heading and swing both zero moved the grip from −.102610 to −.134689 and the tip from −.058391 to −.196373 along Soldier-local X. This was visible in the actual renderer. The test reconstructed both positions from the submitted refined sword transform, subtracting the Soldier origin and undoing its heading.

The accepted animation controller supplies a continuous gait to soldier, drawInfantry, drawFigurine and applyEquipmentCarry. C02 used the greater of gait and gesture activity to remove the entire front-rest correction, so full march restored the outward C01 carry. The shared figurinePose also subtracts .018 times gait from held-arm roll. Under the existing YXZ rotation this moves the palm laterally even if the sword tilt is kept constant.

C03 uses the existing smoothstep of clamped absolute swing divided by .7 as its only rest-to-attack blend. The cosmetic arm correction cancels the shared gait roll only in proportion to the rest weight. This preserves the existing pitch wave, lean, pivots, grip, yaw, idle angle and stroke endpoint. The held arm and sword follow facing. The correction eases out during windup and back during recovery. At absolute swing ≥ .7 the endpoint path is identical. Transitional moving poses intentionally differ from C02. No new clock or per-figure objects are used.

[Six changed files](https://github.com/dorgesilas/Veilwards/compare/c6d67a3323416baa384d17d9700507ae256af10c...3202d7a576ce0d6fa010dfa39277f405505877fb) cover only `src/experiments/infantry/p02/equipped.part`, `src/experiments/infantry/lab.part`, the build identity in `tools/build_infantry.py`, and `tools/infantry_standby.cjs`, `tools/infantry_review.cjs`, `tools/infantry_smoke.cjs`. ANIM-01, geometry, helmets, colors, clothing, scale presets, leaders, Lancer, other classes, warbands, formation, pathfinding, combat, networking, shared renderer and Campaign files are unchanged.

## Motion and geometry

| Scale | C02 grip travel | C02 tip travel | C03 grip and tip travel | C03 minimum blade lead | C03 lowest sword point |
| --- | ---: | ---: | ---: | ---: | ---: |
| 106% | .02983 | .20275 | < 5 × 10⁻¹⁶ | .00265 | .01037 |
| 114% | .03208 | .13798 | < 5 × 10⁻¹⁶ | .00407 | .02737 |
| 122% | .03433 | .14023 | < 5 × 10⁻¹⁶ | .00549 | .04959 |

Travel is the range of body-local X in the non-attacking browser samples. Lead is the smallest forward separation of blade vertices from the torso and boot envelope in the non-attacking geometry sweep. Height is the lowest sampled sword vertex relative to flat ground across all C03 gait and swing combinations. Units are world units.

- [Geometry regression](standby.json) retained the C01/C02 checks and added 7,560 C03 samples across three scales, 21 gait weights, 12 phases, eight distributed headings and ten swing values. All 756 no-attack cases retained C02 idle lateral placement exactly while hand height varied. The full log contains 16,812 Vanguard evaluations including historical controls. Worst socket discrepancy was 5.44 × 10⁻¹⁶. The log's top-level lowest value includes the old poses. [Fit checks](fit.json) passed all 2,016 samples with zero measured leg overhang.
- The C03 browser run recorded 167 matched pairs. The first 54 follow the same ordinary Vanguard from idle through acceleration, cruise, braking and rest. Measured forward speed rose through .117 to about 1.158 world units/s and returned to zero. Gait went from 0 to 1 and back. The hand rose and fell over .0275 units at 114%. Twenty more pairs follow a non-attacking turn through 90°. Camera, simulation tick, facing, scale and origin matched between the two renders. The worst measured palm-to-grip error across 1,748 submissions was 1.27 × 10⁻⁷ against 10⁻⁵ tolerance.
- After 24 live melee pairs, the studio replayed a sampled ANIM-01 gesture at zero and full gait for 24 pairs each. Both reached the same peak and recovered to front rest. These last two sequences isolate the gesture using controlled inputs. The movie uses 12 fps with five ticks per frame for travel and three for combat and replay. The final 21 comparison pairs cover close views and tactical zoom at all three presets. [Longer traces](measure.json) cover 64 projection cases and 60 idle, 640 walk and 240 fight ticks.
- [Presentation review](review.json) covered 82 samples, including terrain up to .58, march, melee, shield formation, separation from combat, customization and casualty/restoration. Imported counts changed 16 → 13 → 16. Maximum ground error at the supporting sole was 3.04 × 10⁻⁸. Across 693 Vanguard and 264 Lancer submissions the largest difference between grip and arm socket was 2.31 × 10⁻⁷.
- [Retained comparison check](controls.log) matched seven RGB frames per earlier version to its published artifact at the same simulation ticks with wall-clock banner motion held constant. [Unaffected submission check](unaffected.json) found identical part transforms and paints in lineup, walk, fight and Showcase for observed leaders, Heroes, Lancers, Archers and Healers. The five Lancer section transforms were checked separately. Other excluded paths are protected by the unchanged source and dispatch gates.

## Rendering and performance

[Paired observations](carrybench.json) · [Summary](timing-summary.txt). Chromium 156.0.8078.79 with ANGLE Vulkan SwiftShader software rendering at 640 × 360 and 512² shadows. Nine Vanguard armies, 18 detachments and 72 imported Soldiers. Each scenario used three initialization renders, four paired warmups and 24 measured pairs. The prior C02 mode and default C03 mode alternated first position. The second render reused the same simulation frame. Times exclude simulation advancement and include synchronous pixel readback.

| Workload | Draw calls, both | Submitted triangles, both | Materials, both | C02 median / p95 ms | C03 median / p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standby | 126 | 181,054 | 11 | 193.40 / 244.4 | 193.25 / 237.2 |
| March | 126 | 181,054 | 11 | 184.55 / 201.7 | 185.90 / 221.2 |
| Combat | 229–303 | 213,694–214,846 | 17–18 | 190.15 / 250.8 | 193.95 / 216.8 |

All 84 pairs including warmups preserved packed simulation state, batch, material and geometry identities. All measured pairs had matching calls, triangles, shadow workload, instance usage and visible geometry bytes. The five infantry batches used 61,029 geometry bytes throughout. There were 18 moving detachments on each measured march frame and 99 combat swing observations per mode. Synchronized median differences ran from −.15 to +3.80 ms. The variation in software timings precludes hardware parity claims.

## Test ledger and limitations

| Check | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| [Preparation](prepare.log) | 7 | 0 | 0 |
| [Animation checks](animation.json) | 147 | 0 | 0 |
| [Combined integration and navigation](integration.log) | 17 | 0 | 0 |
| [Gameplay](verify.log) | 1,147 | 0 | 0 |
| [Benchmark tests](verify.log) | 32 | 0 | 0 |
| Exact Batch 1 comparison | 1 | 0 | 0 |
| [Visual integration browser](visual.log) | 6 | 1 | 0 |
| [Standalone control checkpoints](standalone.json) | 26 | 0 | 0 |
| Candidate geometry, fit, measure, review, stability and paired benchmark runs | 6 | 0 | 0 |

The current visual integration run reproduced C02's known failure at tests/visual-integration.browser.mjs line 139. In the 390 × 844 portrait fixture the rotateDevice dialog intercepts the tap on startShowcase. Repeated Showcase exit and cleanup therefore remain unverified by this test. Assertions, tolerances and discovery were retained. Dedicated C03 browser runs recorded no page or WebGL errors.

The tip remains in front of the boots in sampled views. The smallest measured margin is at 106%. Projected overlap remains possible between adjacent Soldiers, weapons and banners, especially in [dense tactical movement](../views/tactical-equipped.png), [formation changes](../views/formation.png) and [melee](../views/melee.png). Geometry sweeps and [terrain samples](../views/terrain4.png) cannot exclude contact in every frame, slope, configuration or crowded encounter. No congestion diagnosis or movement changes were made. Performance on physical desktop and mobile GPUs, physical touch controls, live multiplayer and public-network behavior remain untested.

## Build correspondence and reproduction

[Build log](rebuild.log) · [Extracted ZIP launch](launch.jsonl) · [Controls](../views/solo.png). Python 3.12.14, Node v24.22.3, playwright-core 1.62.1, pinned Three.js 0.180.0 and Chromium 156. Both clean worktrees produced identical HTML. The detached equipment rebuild left tracked inputs unchanged. The ZIP holds one HTML using DEFLATE level 9 and fixed timestamp 2026-12-13 00:00. The preview readback, extracted payload and pinned GitHub HTML matched the clean build. The remote ZIP also matched. Only the dedicated builder assembles the experiment.

The unchanged standalone scheduler ran with external network access blocked. The extracted HTML booted on loopback with stable carry and 114% scale and rendered 16 imported Soldiers. Direct file navigation failed before loading with ERR_BLOCKED_BY_ADMINISTRATOR. Use the [verified offline method](../README.md#offline-solo). The other probes instrumented in-memory copies of the same HTML without changing the shipped artifact.

Commands below use the working layout with dependencies under the parent directory. The worktree creation line documents the initial checkout. To recover directly, check out the final implementation commit above. Shared suites ran on the pushed checkpoint. The final commit added only verification code. All dedicated candidate checks used the final commit.

```sh
git status -sb
git rev-parse HEAD HEAD:src
git -C ../rest-delivery rev-parse HEAD HEAD^
(cd ../rest-delivery && sha256sum -c --quiet SHA256SUMS)
git ls-remote origin 'refs/heads/*p-vis-02-p02-c0*'
git worktree add -b experiment/p-vis-02-p02-c03 ../steady c6d67a3323416baa384d17d9700507ae256af10c
cd ../steady
node ../stability/repro.cjs repro ../stability/baseline
python3 -B -m unittest discover -s tests -p 'test_prepare_soldier.py' -v
node tests/individual-animation.mjs
node --test tests/combined-anim-nav-campaign.test.mjs tests/navigation-occupancy.test.mjs
python3 verify.py
node --test tests/visual-integration.browser.mjs
git diff --check c6d67a3
git worktree add --detach ../steady-build HEAD
python3 tools/build_infantry.py ../node_modules/three/build
(cd ../steady-build && python3 tools/prepare_equipment.py && git diff --exit-code && python3 tools/build_infantry.py ../node_modules/three/build)
cmp dist/Veilwards_P-VIS-02-P02-C03_Solo.html ../steady-build/dist/Veilwards_P-VIS-02-P02-C03_Solo.html
node tools/infantry_standby.cjs
node tools/infantry_fit.cjs
node tools/infantry_review.cjs stability ../stability/motion
node tools/infantry_review.cjs measure ../stability/measure
node tools/infantry_smoke.cjs ../stability/smoke
node tools/infantry_review.cjs review ../stability/review
node tools/infantry_review.cjs carrybench ../stability/checks
node ../stability/unaffected.cjs
cd ../stability
python3 -m zipfile -e ../steady-delivery/Veilwards_P-VIS-02-P02-C03_Solo.zip offline
node launch.cjs
python3 controls.py
python3 analyze.py
python3 media.py
python3 clip.py
```

The [baseline probe diff](repro.diff) is relative to the C02 review harness. The [comparison script](controls.py) derives its browser probe from that file. [Camera and state samples](stability.json) use before for C02 and after for C03. The [motion clip](../Vanguard-P02-C03.mp4) contains 146 paired frames at 1020 × 560, H.264, 12 fps. See [SHA256SUMS](../SHA256SUMS) for the hashes of all evidence files.
