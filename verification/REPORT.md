# P-VIS-02-P02-C02 · Vanguard sword standby

**13 December 2026 · Isolated Solo candidate for artistic review.** [Matched views](../README.md) · [Comparison sheet](../Vanguard-P02-C02.png) · [Motion clip](../Vanguard-P02-C02.mp4) · [Checksums](../SHA256SUMS)

The equipped Vanguard now rests the blade down in front of the body. The hand stays on its original side. Compare the Soldier with the unchanged Captain in the center of the [old](../views/line-before.png) and [new](../views/line-after.png) lineups. The separate owner screenshot was unavailable with the scroll. The visual reference was the [published C01 Vanguard lineup](https://github.com/dorgesilas/Veilwards/blob/75ac8add1f094daeb3716c33c0a41162d2778962/views/vanguard-equipped.png) and the same Captain in the verified C01 playable. Owner approval of the calibration is pending.

## Provenance

| Item | Identity |
| --- | --- |
| Repository | [dorgesilas/Veilwards](https://github.com/dorgesilas/Veilwards) |
| Immediate base | experiment/p-vis-02-p02-c01 · `c8ed785544a495984aeb584c19beec63a4fa11cf` · src `c347343cfd6d6cf632ae321778498dec9397b687` |
| Previous delivery | delivery/p-vis-02-p02-c01 · `75ac8add1f094daeb3716c33c0a41162d2778962` · Solo SHA-256 `f217178c564daf494531117d0c7c6bbd03ea7e48a0b9963b971c00fca6e56ebb` |
| Inherited foundation | integration/act-i-foundations and peeled checkpoint/int-nav-01-c01 · `9fe67ebcac4db05f931b13b3433c0988d2d8976b` · src `542c451773b8e002089c3cc347b7d170a481160f` · INT-NAV-01-C01 · Protocol 438 / Wire v10 |
| New source | [experiment/p-vis-02-p02-c02](https://github.com/dorgesilas/Veilwards/tree/c6d67a3323416baa384d17d9700507ae256af10c) · `c6d67a3323416baa384d17d9700507ae256af10c` |
| New runtime src | `a81d943c9e0912f222b56625400bc773a3195af8` · clean |
| First committed checkpoint | `07197248717a0a1754425bf23b406bf645002f28` before lengthy verification |
| Artifact delivery | [delivery/p-vis-02-p02-c02](https://github.com/dorgesilas/Veilwards/tree/0c4c7a3b0c9e8b67971b7787642f8ee8cf5eaf1b) · `0c4c7a3b0c9e8b67971b7787642f8ee8cf5eaf1b` · immutable HTML and ZIP. The evidence commit follows this commit without replacing either file. |
| Veilwards_P-VIS-02-P02-C02_Solo.html | 2,483,411 bytes · SHA-256 `e8b7ab89d8d7c6c26856cb4ce2359f59d92b8bed4cddae4481f748d69c5c3e94` |
| Veilwards_P-VIS-02-P02-C02_Solo.zip | 674,362 bytes · SHA-256 `2f41fa7067e1db45e333d3e426bb5681191a6f8b90ad70112250ac33ad9f3348` |

Local refs, remote refs, previous artifact and ancestor were checked before editing. The new worktree started clean at the specified immediate base. The old experimental and delivery branches are preserved. No merge, freeze, promotion or release. DEV-EFF-01 Tier 2 with broader verification requested by the assignment.

## Scope and calibration

[Six changed files](https://github.com/dorgesilas/Veilwards/compare/c8ed785544a495984aeb584c19beec63a4fa11cf...c6d67a3323416baa384d17d9700507ae256af10c) cover the local cosmetic pose in `src/experiments/infantry/p02/equipped.part`, the comparison selector in `src/experiments/infantry/lab.part`, build name in `tools/build_infantry.py`, browser evidence in `tools/infantry_review.cjs`, controls in `tools/infantry_smoke.cjs` and the new `tools/infantry_standby.cjs` geometry regression. No asset edits. No new materials, meshes, per-Soldier render objects, timers, animation states or serialized fields.

- The procedural Captain uses swordAttachment, with positive local X .165, forward Z .105 plus the adjusted offset .09 and refined grip height .625 before scaling. The refined blade extends along negative Y. The imported figure carries on the opposite side. Its existing arm-local grip stays at (−.136, −.232, .023). Local +Z follows the Soldier, Y points up and the existing YXZ rotation order and pivots remain intact.
- At 114%, resting arm pitch and roll change from −1.095 and .237 to −1.345 and .427 radians. Sword roll changes from −.21 to +.15, about 8.6° inward from vertical. Sword yaw remains .18 to retain the existing painted facing. The hand moves from (−.13198, .31033, .14054) to (−.10261, .34556, .15608) in world units relative to the feet, with the blade tip at (−.05839, .04818, .14804). These are visual choices.
- The offset fades out with a smoothstep of the larger of gait and absolute gesture swing divided by .7, clamped to [0,1]. It blends through partial movement, windup and recovery. At full gait or |swing| ≥ .7 the old pose is exact. Timing, peak reach, controller outputs, free arm, legs and lean remain unchanged. Lancers return before this adjustment. The inherited build restricts imported figures to ordinary friendly Vanguard and Lancer slots in Training and Showcase. The procedural Captain, Heroes, enemies and other classes remain on their existing paths.
- The first draft lowered the 106% tip slightly. An additional .05 rad of arm lift resolved that. An edge test also found crossguard contact at .18 station spacing in an intermediate build. A .14 rad yaw adjustment removed that contact but the unchanged paired benchmark failed on visible geometry bytes. Inspection found one extra 92-triangle painted geometry variant (9,936 bytes) and one extra call. The 16-direction paint cache had separated 18 Captain swords and 72 Soldier swords into two batches. The final calibration uses roll alone for the guard correction and restores the shared yaw. No formation or collision change.

## Clearance and animation

| Scale | Prior tip height | New tip height | Minimum blade lead over torso and boots at rest | Lowest sampled sword point across motion |
| --- | ---: | ---: | ---: | ---: |
| 106% | .01774 | .02393 | .03957 | .00660 |
| 114% | .01618 | .04818 | .04378 | .01624 |
| 122% | .03796 | .07243 | .04798 | .03802 |

[Standby regression](standby.json) used the production five-section transform and 92-triangle refined sword. It checked eight headings, all scales, 7,734 Vanguard evaluations including controls and repeats, unchanged Lancer transforms, full gait and stroke, blade placement and positive ground height. Worst socket discrepancy was 5.44 × 10⁻¹⁶ against 10⁻⁵ tolerance. The closest same-facing adjacent pair has .00432 world units of conservative sword separation at rest. [Additional edge tests](edges.json) use the observed station offsets and both directions at .18. At each preset the only self-intersection was with the intended holding-arm section. No neighbor sword or body triangle crossings were found for those samples. [Fit sweep](fit.json) covered 2,016 poses, zero measured leg overhang and zero uncovered crown records. These are sampled flat-ground bounds.

[Controller traces](measure.json) contain 64 projection cases and 60 stationary, 640 walk and 240 fight ticks. Each trace row contains tick, gait, swing, heading, leg pitch, underlying figurine held pitch, free pitch, previous equipped held pitch, new held pitch and new sword roll. Gait ramps to 1 and returns to 0. Combat spans swing −.25408 to .81557 and changing headings. Both walk and fight end within 10⁻⁵ of the new standby pitch. The camera rotation sequence and rotated pair test local facing independently. [Motion](../Vanguard-P02-C02.mp4) pairs 84 frames per side at 12 fps, sampled every five 60 Hz steps. The clip shows standby, march and combat. The longer trace covers the return to rest.

## Browser evidence and limitations

The [regular scheduler smoke test](standalone.json) launched the unchanged Solo artifact in an offline Chromium context, provided the main document locally and observed only that request outside blob data. All 25 checkpoints passed, including both sword carries, all four models, scales, headwear, tunic, camera and live drill controls. [Loopback test](launch.jsonl) ran the extracted file through a local HTTP server with external requests blocked. It verified the 114% front-rest default and rendered 16 imported Soldiers after selecting Vanguard. Direct file navigation ended with ERR_BLOCKED_BY_ADMINISTRATOR before page load. Use the [offline launch instructions](../README.md#offline-solo). Direct disk opening remains unverified outside this environment.

Other browser probes replaced the final scheduling call in memory, leaving the distributed HTML intact. They drove the real renderer and Training simulation. Studio inspection poses use explicit inputs. March, combat, terrain and casualty events use live scenarios. The [review](review.json) covered 82 samples. Actual rendered arm and weapon transforms matched in 693 Vanguard and 264 Lancer checks with maximum error 2.31 × 10⁻⁷ or less. Sole error stayed below 3.1 × 10⁻⁸ across march and seven terrain samples with 16 imported Soldiers and terrain up to .58. Casualties changed the count from 16 to 13 and restoration returned it to 16. Selection, disengagement, shield formation, four ownership palettes, head and helmet inheritance and override, mitts, tunic, weapon color editing and matte cloth checks passed.

[March](../views/march.png) · [Terrain](../views/terrain4.png) · [Melee](../views/swing.png) · [Formation](../views/formation.png) · [Casualty](../views/casualty.png) · [Restored](../views/restored.png) · [Colors](../views/recolor.png) · [Helmet override](../views/helmet-override.png) · [Lancer](../views/lancer-equipped.png)

[Pixel comparisons](matches.json) use identical seed, model, lighting, scale, camera and pose. We also held the wall clock fixed for the gallery to remove banner animation and overlay drift between captures. The 12 previous-carry captures in C02 matched the independently rendered C01 artifact in RGB. The Captain region in the frontal lineup and the Lancer half of six stationary pair comparisons were identical between carries. These images use no timing data. The motion clip retains normal banner updates.

Visually the hand stays on the weapon side and the tip projects over the boot in front view. The side view shows the space between them. At tactical zoom the direction change is subtle. Adjacent silhouettes still overlap in the dense lineup and side projections, particularly the two central files. Weapons and bodies can visually cross in melee and during formation changes. The tests do not guarantee clearance for all relative facings, slope discontinuities, individual strike frames, custom configurations or nearby enemies. No physical desktop or mobile GPU, real touch device, live multiplayer or public-network certification was performed.

## Regression results

| Run | Pass | Fail | Skip |
| --- | ---: | ---: | ---: |
| [Preparation](prepare.log) | 7 | 0 | 0 |
| [ANIM-01 checks](animation.json) | 147 | 0 | 0 |
| [Combined integration and navigation](integration.log) | 17 | 0 | 0 |
| [Gameplay](verify.log) | 1,147 | 0 | 0 |
| [Benchmark](verify.log) | 32 | 0 | 0 |
| Exact Batch 1 comparison | 1 | 0 | 0 |
| [Visual integration browser](visual.log) | 6 | 1 | 0 |
| [Same browser suite on untouched C01](inherited.log) | 6 | 1 | 0 |

The inherited failure is “independent Showcase mounts only in its own mode and cleans every banner and batch on repeated exit”. At the 390 × 844 mobile viewport, the rotateDevice dialog intercepts the tap on startShowcase at tests/visual-integration.browser.mjs line 139. This blocks the test before it reaches the repeated exit assertions. The other six cases pass. No assertion, tolerance, test discovery or orientation policy was relaxed.

The shared-engine suites ran on this assignment at checkpoint `23cc9d702f34d1f1167911cf95d192627e370536` before the final guard refinements. The [comparison](core.log) verified the base, that checkpoint and the final detached build produce identical regular Solo, JS and transport bytes after excluding only the build identity line. The engine tree is unchanged at `637ba67b4e661681a80891a4956c9a92c4e7f53a`. The regular builder does not include the experiment. All dedicated pose, equipment and candidate browser checks below were run on the final source or HTML.

## Matched rendering work

[Raw paired timings](carrybench.json) · Chromium 156.0.8078.79 · ANGLE Vulkan SwiftShader software renderer · 640 × 360 · 512² shadows · seed 438. Nine Vanguard armies in 18 detachments with 72 imported Soldiers. The control uses the prior C01 pose within the same final artifact. This avoids changing the browser, simulation, frame, shader cache or equipment pool between poses. Timing measures render submission and a one-pixel synchronized readback, excluding fixed-step advancement. It cannot establish physical GPU performance.

After three initialization renders, four paired warmups and 24 measured pairs per scenario, each redraw had the same serialized packState output and the same infantry batch, geometry and material IDs. The paired order alternated each frame. The initial draft had compared cold shader compilation on the first frame and seen 12 versus 14 programs. The test now primes the renderer before the unchanged equality checks. In the final run, all 84 pairs including warmups passed. The measured pairs had identical calls, submitted triangles, shadow work, used instance bytes and visible geometry bytes. March used all 18 moving detachments and combat had 99 active swing observations per carry.

| Workload | Calls, both | Triangles, both | Shadow calls / triangles | Materials | Visible geometry bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standby | 126 | 181,054 | 8 / 70,920 | 11 | 198,117 |
| March | 126 | 181,054 | 8 / 70,920 | 11 | 198,117 |
| Combat | 229–303 | 213,694–214,846 | 24–42 / 85,200–85,488 | 17–18 | 721,269–742,293 |

Infantry used five active batches and 61,029 geometry bytes throughout. Total used instance data stayed at 81,408 bytes in standby and march and 89,768 bytes in combat. Shadow figures are part of the render totals. Visible geometry counts shared attributes once and excludes driver memory.

| Time in ms | C01 submission median | C02 submission median | C01 synchronized median / p95 | C02 synchronized median / p95 |
| --- | ---: | ---: | ---: | ---: |
| Standby | 2.60 | 2.80 | 157.15 / 178.60 | 159.65 / 179.20 |
| March | 2.80 | 2.75 | 175.30 / 205.10 | 182.85 / 240.70 |
| Combat | 3.55 | 3.60 | 166.90 / 219.60 | 169.25 / 198.60 |

Because the first march median increased 7.55 ms, a [second run](reverse.json) reversed the starting order while retaining every assertion ([harness diff](reverse.diff), command `node reverse.cjs carrybench reverse`). C01 / C02 synchronized medians were 132.60 / 156.50 ms idle, 164.60 / 161.85 ms marching and 178.95 / 182.30 ms in combat. The march increase did not repeat. Across 48 pairs per workload, median within-pair C02 minus C01 differences were +3.15, +5.95 and +2.05 ms respectively. Single-pair differences ranged from −82.6 to +205.7 ms across the runs. No extra work appeared in the geometry, material, instance or call counters. Timing remains noisy and a small slowdown cannot be excluded. The p95 estimator uses the 23rd sorted value of 24.

The ordinary Solo smoke, fixed-clock gallery, free-clock comparison, 64 projection samples, 82 review samples, 168 movie frames and both 168-render benchmark runs passed. All instrumented candidate sessions reported zero WebGL errors and no recorded console or page errors. No skipped candidate modes in this set. Earlier draft failures described above were resolved before these final runs.

## Published evidence

| File | SHA-256 |
| --- | --- |
| [Vanguard-P02-C02.png](../Vanguard-P02-C02.png) | `eb26628d26f70fdc0404e49481060ddd9d9e9b5a90ac99e717d56f6c4e2fc7ce` |
| [Vanguard-P02-C02.mp4](../Vanguard-P02-C02.mp4) | `31783481884d048bb2dd187054fdfe33af0eee06c2b1b72868cdde161ab5ac23` |

[Gallery render records](gallery.json) · [C01 source records](historical.json) · [Free-clock comparison](compare.json) · [Clip frames](carryfilm.json) · [Playable controls](../views/solo.png)

## Rebuild and verify

[Rebuild record](rebuild.log) · [Evidence manifest](../SHA256SUMS). The clean source worktree and an independent detached checkout produced identical HTML. Rebuilding the equipment in the detached checkout left no tracked changes. The prepared body and kit hashes match C01. ZIP extraction, loopback preview readback, HTML downloaded from the pinned GitHub artifact commit and the locally rebuilt HTML matched byte for byte. The published ZIP also matched. The dedicated browser logs include the candidate digest. The ZIP contains just the HTML, DEFLATE level 9 with a fixed 2026-12-13 00:00 timestamp.

Used Python 3.12.14, Node v24.22.3, playwright-core 1.62.1, Chromium 156 and pinned Three.js 0.180.0. The following commands use the working layout with the Three.js npm package under the parent directory. The preparation and standard suites use the repository dependencies. Paths for output logs are omitted where only redirection was used.

```sh
git ls-remote origin 'refs/heads/experiment/p-vis-02-p02-c0*' 'refs/heads/delivery/p-vis-02-p02-c0*' 'refs/heads/integration/act-i-foundations' '*checkpoint/int-nav-01-c01*'
git worktree add -b experiment/p-vis-02-p02-c02 ../rest c8ed785544a495984aeb584c19beec63a4fa11cf
# After the implementation commits, from the final source checkout
git status -sb
git rev-parse HEAD HEAD:src
git diff --check c8ed785
python3 tools/build_infantry.py ../node_modules/three/build
git worktree add --detach ../roll-rebuild HEAD
(cd ../roll-rebuild && python3 tools/prepare_equipment.py && git diff --exit-code && python3 tools/build_infantry.py ../node_modules/three/build)
cmp dist/Veilwards_P-VIS-02-P02-C02_Solo.html ../roll-rebuild/dist/Veilwards_P-VIS-02-P02-C02_Solo.html
node tools/infantry_standby.cjs
node tools/infantry_fit.cjs
node tools/infantry_smoke.cjs ../standby/smoke
node tools/infantry_review.cjs measure ../standby/measure
node tools/infantry_review.cjs review ../standby/review
node tools/infantry_review.cjs compare ../standby/compare
node tools/infantry_review.cjs carryfilm ../standby/carryfilm
node tools/infantry_review.cjs carrybench ../standby/final
node ../standby/edges.cjs ../standby/measure/measure.json
# Shared-engine verification on the C02 checkpoint described above
python3 -B -m unittest discover -s tests -p 'test_prepare_soldier.py' -v
node tests/individual-animation.mjs
node --test tests/combined-anim-nav-campaign.test.mjs tests/navigation-occupancy.test.mjs
python3 verify.py
node --test tests/visual-integration.browser.mjs
# Untouched baseline in a separate detached checkout
(cd ../rest-base && python3 build.py && node --test tests/visual-integration.browser.mjs)
```

For recovery, check out the final source SHA above directly and run the dedicated builder from the clean checkout. The worktree creation command documents the original starting point. The normal build alone does not include the lab. Additional evidence tooling includes [neighbor checks](edges.cjs), [fixed-clock comparison harness changes](gallery.diff), [historical C01 harness changes](historical.diff), [pixel checks](matches.py), [loopback launch](launch.cjs) and [timing summary](stats.py). The gallery and movie were assembled from the captured frames with ImageMagick and FFmpeg.
