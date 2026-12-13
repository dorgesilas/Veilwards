# P-VIS-02-P03 · Technical review

**13 December 2026 · Isolated Solo experiment · Owner artistic review pending**

[Review gallery and playable](../README.md) · [Head profiles](../head-P03.png) · [Formations](../field-P03.png) · [Motion](../Formations-P03.mp4)

**Both the head and helmet contributed to the elongated profile.** The revised bare head has nearly equal height and depth. Both crowns sit lower, with a rounder plan and the existing colors and facets.

**The congestion is primarily a presentation issue at the detachment boundary.** The formation still crowds during some returns and close combat. The local correction makes the clustered march easier to read without changing destinations, occupancy, movement authority or the animation controller. No movement defect was demonstrated by these scenes.

## Source and recovery

All revisions are in [dorgesilas/Veilwards](https://github.com/dorgesilas/Veilwards), Protocol 438 / Wire v10.

| Identity | Commit or tree |
| --- | --- |
| Accepted P02 C03 | `3202d7a576ce0d6fa010dfa39277f405505877fb` |
| Accepted src | `7618c98caf897067e7e7fee53194fe295b0c1248` |
| C03 artifact | `13d6eaa093ed8c17cb49b8efd164f0e5f9ffe0a4` |
| C03 evidence | `2b6e946e1638b626505090dd798a47ac8a4769c8` |
| P03 checkpoint | `ccfd99739c17cd47b7927e6f8a9d82878d246433` |
| [P03 implementation](https://github.com/dorgesilas/Veilwards/tree/4a398b4b777f2db54e3079f93be7513d44497dea) | `4a398b4b777f2db54e3079f93be7513d44497dea` |
| P03 src | `325fafc9a035851c9606e44e2a5d0041bec81a9a` |
| Both src/engine trees | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| [P03 artifact](https://github.com/dorgesilas/Veilwards/tree/b50662e75c5cb77457f057e35dd6267eec81fc86) | `b50662e75c5cb77457f057e35dd6267eec81fc86` |
| P03 evidence | First child of the artifact on [delivery/p-vis-02-p03](https://github.com/dorgesilas/Veilwards/commits/delivery/p-vis-02-p03). The handoff records its full hash. |

[Correspondence checks](correspondence.log) cover ancestry, file scope, the unchanged carry implementation, C03 delivery checksums, clean builds and readbacks. The worktree began directly at the accepted commit. Both prior refs remain intact. The [implementation diff](https://github.com/dorgesilas/Veilwards/compare/3202d7a576ce0d6fa010dfa39277f405505877fb...4a398b4b777f2db54e3079f93be7513d44497dea) is confined to Infantry experimental sources and tools. The dedicated builder injects local presentation hooks into the standalone HTML. Standard production builds receive none of them.

## Silhouette and fit

The original bare profile was 21% taller than deep. It had near-vertical sides, a small flat crown and a narrow front-to-back section. The old nasal dome repeated the shallow shape and raised the top to 1.072 body units. The brimmed shell showed a similar bias. Identical camera, lighting and materials isolate geometry as the primary cause. Angle and shading make the facets more apparent. At tactical distance the silhouette difference is subtle.

| Mesh bounds in model units | C03 width × height × depth | P03 width × height × depth |
| --- | --- | --- |
| Bare head including neck seam | .3073 × .3034 × .2501 | .3120 × .2774 × .2779 |
| Nasal crown excluding guard | .3700 × .2140 × .3081 | .3660 × .1750 × .3443 |
| Brimmed helmet | .4460 × .2000 × .3766 | .4320 × .1750 × .4052 |

The [generator](https://github.com/dorgesilas/Veilwards/blob/4a398b4b777f2db54e3079f93be7513d44497dea/tools/prepare_roundness.py) verifies the two source digests and changes positions and normals only. It retains all ten welded neck points, five upper rings, the original indices, color roles and featureless face. The head is slightly wider than deep. The helmet tops finish at 1.023 and 1.018. The nasal guard ends higher and clears the front of the face by .01497 model units. The [manifest](manifest.json) records 316 torso, 112 nasal and 100 brim triangles, unchanged. Helmet geometry remains in the cached torso batch. Toggling profiles can retain additional cached variants.

[Bounds](shapes.txt) · [C03 fit](fit.json) · [P03 fit](roundfit.json). Directed mesh edges paired correctly. All 31 above-rim head records tested inside each closed crown. The 672 poses per scale at 106%, 114% and 122% had zero measured leg overhang and sole error below 0.000000011. No severe new penetration was visible in the front, side, rear or oblique views. Vertex containment and sampled views cannot rule out every triangle intersection.

## Where the crowding came from

At rest, a typical regiment places four Soldiers at (±.41, ±.34) around its Captain. The closest internal Soldier centers are .68 apart. Two centers one tile apart leave only .18 between their nearest members. The [procedural silhouette](../views/vanguard-original.png) already exhibits this effect. Broader uniforms, contrasting helmet rims and [long vertical shafts](../views/lancer-head-only.png) make the overlap more obvious. Replacing only the head left that boundary crowded.

A [C03 trace](base.json) and [trial calculation](screen.py) showed that uniformly shrinking all offsets also compressed open melee positions. P03 instead applies a smooth component-wise inset to the final drawn position relative to the current center member. The strength rises between .28 and .41 units, up to 20% with a .11 cap on each axis. The effect eases out as the center member moves .055 to .20 from the squad origin. The typical offsets become (±.328, ±.310). The largest displacement measured in the film was .1061. The terrain and occlusion samples follow the adjusted offset. The Captain, backup, banner, attack lunge and underlying station records stay in place relative to their original animation.

The change applies to equipped Vanguard and Lancer regiments in the Infantry lab contexts when the visual group exists. It introduces no neighbor search or collisions. Position, heading, gait, gesture and station assignments remain under ANIM-01. No pathfinding, right-of-way, occupancy, combat, multiplayer, Campaign, enemy, Captain, Hero or Warband implementation changed. The tunic, boots, weapon attachments, carry behavior, helmet palette, materials and classes remain as accepted.

### Measured separation

Each cell gives C03 → P03. Distances are minima between rendered ground-plane centers in the same sampled phase. The last column counts pairs across different detachments closer than .30 per frame, summed over the phase. This is a visual crowding indicator. It does not measure physical collisions, screen-space intersections or unique incidents.

| Phase and samples | Soldiers in same detachment | Captain to own Soldier | Between detachments | Close pair observations |
| --- | --- | --- | --- | --- |
| Idle · 6 | .680 → .620 | .533 → .451 | .180 → .344 | 24 → 0 |
| March · 34 | .680 → .620 | .533 → .451 | .180 → .344 | 136 → 0 |
| Turn · 33 | .680 → .620 | .530 → .443 | .220 → .366 | 20 → 0 |
| Regroup · 33 | .628 → .506 | .492 → .400 | .085 → .181 | 71 → 39 |
| Dense march · 24 | .680 → .620 | .533 → .451 | .180 → .344 | 432 → 0 |
| Battle · 24 | .290 → .290 | .251 → .251 | .249 → .249 | 216 → 216 |

[Statistics](statistics.txt) · [Film samples](film.json) · [Gallery samples](gallery.json) · [Dense samples](bench.json). The film follows four detachments every five simulation ticks at 12 fps. The gallery includes a later [settled frame](../views/aftervanguard-settled.png). The tradeoff is less room around the Captain. No intra-detachment pair fell below .30 during the film. The closest groups still overlap during diagonal returns. Some Lancer shafts cross neighboring figures in projection. The dense battle retained its close spacing when the center moved out. The foot positions can visually differ slightly from the logical stations.

**Warbands.** A bounded display offset around a verified visual anchor is a reasonable design to test later. The five-member constants assume a centered leader and this footprint. Hero size, noncentral leadership, member loss, backup slots, banners, terrain and turning envelopes require separate checks. There is no Warband calibration or claim of Warband coverage here.

## Verification

[Browser harness](presentation.cjs) · [Historical C03 run](history.json) · [Image comparison](match.txt). The C03 HTML hash was `c324f9c59e1a4190efdffabff5b89dc852fa68aa146c794f88aa59ff99b542bb`. With both P03 comparison switches set to Original, 21 of 25 corresponding PNGs were byte-identical to C03. The other four differed by seven pixels in total. All close head studies matched. The gallery and film use the candidate's two switches at the same simulation instant. They freeze wall time for capture. Their timing fields are unsuitable for performance analysis.

All 215 paired comparisons across gallery, film and benchmark retained the same serialized gameplay state, sampled controller records, Captain coordinates, instance counts and active batch material assignments. The original engine and controller source were unchanged.

| Check | Outcome |
| --- | --- |
| [Sword stability](stability.json) and [pose transitions](measure.json) | 167 paired C02 front-rest and C03 stable-rest samples on P03. Across zero-swing samples within each scale, lateral grip and tip spread stayed below 5 × 10⁻¹⁶ in the Soldier frame. Attack endpoints, recovery and full gait passed. |
| [Standby sweep](standby.json) | 16,812 poses. Minimum tested clearance .00660. |
| [Browser review](review.json) | 82 samples, including colors, headwear, scales, movement and combat. Across 693 Vanguard and 264 Lancer socket checks the worst error was 2.22 × 10⁻⁷ or less. Seven terrain samples had worst foot error below 3.1 × 10⁻⁸. |
| [Unmodified Solo smoke](standalone.json) | All 30 recorded UI states completed with no console or page errors and only the HTML requested. Both new controls, earlier models, scales, views and scenarios exercised. |
| [Preparation](prepare.log), [animation](animation.json), [navigation and integration](integration.log) | 7 tests, 147 checks and 17 tests passed respectively. |
| [Gameplay and benchmarks](verify.log) | 1,147 gameplay tests and 32 benchmark tests passed. Exact Batch 1 comparison passed. |
| [Shared browser suite](visual.log) | 6 passed, 1 failed. In the 390 × 844 portrait fixture the rotation dialog intercepts the Showcase tap at tests/visual-integration.browser.mjs line 139. [C03 recorded the same failure](https://github.com/dorgesilas/Veilwards/blob/2b6e946e1638b626505090dd798a47ac8a4769c8/verification/REPORT.md). Repeated exit cleanup in this case remains unverified. No assertion was relaxed. |

The shared suites ran at the P03 checkpoint. Final edits changed only the standalone experiment calibration, generator and builder. All dedicated candidate checks used the final implementation. Browser comparisons instrumented in-memory copies for timing and pose access. The independent smoke and extracted launch used the unmodified artifact.

### Rendering cost

Chromium 156, ANGLE SwiftShader, 640 × 360, 72 imported Soldiers. Alternating order, four paired warmups and 24 measured pairs per scene. All 84 pairs had equal renderer calls, triangles, shadow calls, shadow triangles, visible geometry bytes, material count and shader program count. Each active Infantry set used 5 batches and 61,029 visible geometry bytes in these scenes. The paired lineup used 94,494 bytes with both classes. No new draw call was required.

| Scene | Calls, both | Triangles, both | Median submit ms, C03 → P03 | Median readback-inclusive ms, C03 → P03 |
| --- | --- | --- | --- | --- |
| Idle | 126 | 181,054 | 2.30 → 2.80 | 154.30 → 151.95 |
| March | 126 | 181,054 | 2.70 → 2.80 | 170.35 → 159.75 |
| Battle | 229–303 | 213,694–214,846 | 4.05 → 3.65 | 163.00 → 167.65 |

The benchmark switches presentation profiles within the same build. Instrumentation, software rendering and forced pixel readback affect timing. These numbers establish draw parity and provide a local timing sample. Hardware frame rates and mobile GPU performance remain unmeasured.

## Rebuild and offline verification

[Build log](rebuild.log) · [Delivery checks](correspondence.log) · [ZIP launch](launch.jsonl) · [File checksums](../SHA256SUMS)

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Veilwards_P-VIS-02-P03_Solo.html | 2,517,117 | `ddd715ecbcb111537a0bdeaab9d76c42a9d4bedd2803b0831cdd0b3dfb178bb4` |
| Veilwards_P-VIS-02-P03_Solo.zip | 680,366 | `b33128b91dbffe87edf6758959619bd76cbd3201bdca50d4b5d7276e6fc0b7a5` |

Both clean worktrees produced identical HTML. Regenerating equipment and P03 geometry in the detached checkout left no tracked differences. The ZIP contains that single HTML with DEFLATE level 9 and a fixed 2026-12-13 00:00 timestamp. The local preview, extracted file and both GitHub downloads matched. The extracted game rendered 16 imported Soldiers at 114% with C03 stable rest over loopback. Direct file navigation was blocked by this browser before load. See [offline instructions](../README.md#offline-solo).

To reproduce, use Python 3.12, Node 24 and Three.js 0.180.0 installed in the parent directory. The builder checks the renderer hashes. For browser checks install playwright-core 1.62.1 alongside Three.js and provide Chromium at /usr/bin/chromium. Use a fresh checkout of the repository and a separate checkout of the delivery branch.

```sh
git worktree add --detach ../round-build 4a398b4b777f2db54e3079f93be7513d44497dea
git worktree add --detach ../steady-delivery 2b6e946e1638b626505090dd798a47ac8a4769c8
git worktree add --detach ../round-delivery origin/delivery/p-vis-02-p03
cd ../round-build
python3 -B tools/prepare_equipment.py
python3 -B tools/prepare_roundness.py
git diff --exit-code
python3 tools/build_infantry.py ../node_modules/three/build
cmp dist/Veilwards_P-VIS-02-P03_Solo.html ../round-delivery/Veilwards_P-VIS-02-P03_Solo.html
(cd ../round-delivery && sha256sum -c --quiet SHA256SUMS)
node tools/infantry_fit.cjs --round
node tools/infantry_standby.cjs
mkdir -p ../p03
cp ../round-delivery/verification/{presentation.cjs,match.py,stats.py} ../p03/
node ../p03/presentation.cjs bench ../p03
node ../p03/presentation.cjs history ../p03/history
node ../p03/presentation.cjs gallery ../p03/finalgallery
node ../p03/presentation.cjs film ../p03/film
node tools/infantry_review.cjs stability ../p03/sword
node tools/infantry_review.cjs measure ../p03/measure
node tools/infantry_smoke.cjs ../p03/smoke
node tools/infantry_review.cjs review ../p03/review
cd ../p03
cp finalgallery/gallery.json film/film.json sword/stability.json .
python3 match.py
python3 stats.py
```

[Stats script](stats.py) prints minima for own Soldiers, Captain to own Soldier and cross-detachment pairs, then the three corresponding counts below .30. The historical trace and trial use [diagnose.cjs](diagnose.cjs) and NumPy. Published separation figures come from the browser's final drawn positions. The original evidence run used [these workspace checks](correspondence.sh). Gallery sheets use ImageMagick and the motion comparison uses FFmpeg.

This candidate remains isolated on `experiment/p-vis-02-p03` and `delivery/p-vis-02-p03`. No production integration, release, freeze or artistic approval has occurred.
