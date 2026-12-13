# Veilwards · P-VIS-02-P04

**Infantry cosmetic refinement · Isolated Solo experiment · Owner artistic review pending**

[Play and inspect](../README.md) · [Matched close views](../look-P04.png) · [Matched formations](../field-P04.png) · [Motion](../Infantry-P04.mp4)

## Artistic outcome

Both helmets now have one dominant metal color. The Vanguard guard and Lancer brim are still legible through the silhouette and lighting. The larger change to the lower body is visible from the front, where a little more ground shows between the boots. The profile keeps the original sole length for the planted stance.

**The tunic is unchanged.** Narrowing the exposed lower leg and lowering the top of each boot left enough visual separation under the accepted hem. The side view shows the same hem height and a shallower upper shoe. No clothing adjustment was needed.

The lower leg and foot still read as a single dark, faceted shape at some angles. The ankle break and toe planes can look flat at high zoom. The difference in leg width is deliberately subtle at tactical distance. Finer surface modeling, additional color bands and clothing edits are deferred. P03's occasional overlap during close regrouping or combat remains outside this pass.

## Provenance and scope

Source and delivery reside in [dorgesilas/Veilwards](https://github.com/dorgesilas/Veilwards). Protocol 438 / Wire v10 is unchanged. The source worktree was created directly from P03. The P03 evidence commit is the first child of its artifact. The existing branches and their delivery files were preserved.

| Identity | Git object |
| --- | --- |
| P03 implementation | `4a398b4b777f2db54e3079f93be7513d44497dea` |
| P03 src | `325fafc9a035851c9606e44e2a5d0041bec81a9a` |
| P03 artifact | `b50662e75c5cb77457f057e35dd6267eec81fc86` |
| P03 evidence | `4d1dddcad8ccbec1a094b4693a47708af67740b3` |
| [P04 implementation](https://github.com/dorgesilas/Veilwards/tree/df417aaab03349b756581f787a5f34e7a728dc8d) | `df417aaab03349b756581f787a5f34e7a728dc8d` |
| P04 src | `797c473ebcc275086b8077a9815b2adb19cf634a` |
| Both src/engine trees | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| [P04 artifact](https://github.com/dorgesilas/Veilwards/tree/159c21355ae9dcd24f0bacb7822e274ddc86c33e) | `159c21355ae9dcd24f0bacb7822e274ddc86c33e` |
| P04 evidence | First child of the P04 artifact on [delivery/p-vis-02-p04](https://github.com/dorgesilas/Veilwards/commits/delivery/p-vis-02-p04). Full revision in the handoff. |

[Source checks](correspondence.log) · [Nine-file diff](https://github.com/dorgesilas/Veilwards/compare/4a398b4b777f2db54e3079f93be7513d44497dea...df417aaab03349b756581f787a5f34e7a728dc8d). This local feature follows DEV-EFF-01 Tier 2. The dedicated builder includes the new cosmetic helper only in the Infantry Solo experiment. Finish is a local selector in Training and Visual Showcase. P03 remains available in the same scene with the same camera and animation sample. Earlier model options retain their own geometry.

The engine and the entire C02, P02 and P03 asset and pose directories are byte-identical to the baseline. There are no changes to head or helmet shape, tunic, grips, sword rest, ANIM-01, formation offsets, navigation, combat, wire data, Captain, Hero, Warband calibration, classes, enemies, Campaign or production builds.

## Exact refinements

[Runtime helper](https://github.com/dorgesilas/Veilwards/blob/df417aaab03349b756581f787a5f34e7a728dc8d/src/experiments/infantry/p04/refinement.part) · [Measured geometry](refinement.json)

**Helmet B.** Retain the resolved main metal. In linear RGB, blend 84% of that color with 16% of each prior dark or light shade. The mix follows the existing color resolver, including owner appearance, head inheritance and the helmet override. The shader, lighting, normals and helmet meshes are unchanged. The following values describe palette inputs before directional shading.

| Setting | Main, both | Dark, P03 → P04 | Light, P03 → P04 |
| --- | --- | --- | --- |
| Default | #91a6b2 | #516776 → #899eaa | #c3d2d6 → #9aaeb8 |
| Inherited head | #f9b852 | #f79c0d → #f9b44c | #fbd08d → #f9bc5f |
| Helmet override | #3354d9 | #1f3aa6 → #3050d2 | #677fe3 → #3f5ddb |

[Default](../views/afterkit-front.png) · [Inherited](../views/afterpalette.png) · [Override](../views/afteroverride.png) · [Matte cloth](../views/aftermatte.png). The unchanged main override and separate face color were checked in Showcase.

**Lower body.** Each leg is a single rigid part. The transform works in local coordinates around its existing hip pivot. Both sides use the same factors. Height bands below are measured in model units from the sole.

| Region | P04 adjustment |
| --- | --- |
| Lower leg from .09 up to .20 | 9% narrower and 6% shallower. Width .13874 → .12625. Depth .14802 → .13914. |
| Boot below .09 | 12% narrower across both rings. Width .18613 → .16379. |
| Upper shoe ring from .03 up to .09 | Depth coordinates reduced 8%. Top lowered .005, reducing maximum boot height .07474 → .06974. |
| Sole below .03 | Height and fore-aft coordinates preserved. Overall sole depth stays .24084. |
| Hip from .20 upward | Unchanged. Total leg height stays .30777. |

Normals on the changed rings are normalized after inverse scaling. Pivots, vertex color data and indices are retained. Both legs still have 100 triangles apiece with 179 and 180 color-split records. The complete body is 680 triangles with its five rigid parts. The same 112-triangle nasal helmet or 100-triangle brim is folded into the torso. **No geometry count changed.**

The two replacement limb buffers are prepared once and reuse the same instance pools. This retains the P03 limbs in memory for comparison. The extra typed geometry arrays cost 14,483 bytes before object overhead (359 × 37 attribute bytes and 600 × 2 index bytes). Only one pair is drawn at a time.

## Grounding and fit

[Mesh checks](refinement.json) · [Fit sweep](fit.json) · [Standby sweep](standby.json). All faces retained orientation, with minimum normal dot product .974. At 731 pitch samples per leg from −.365 to +.365 radians, the minimum pitched vertex height equaled P03 exactly. The largest support sample discrepancy was below 1.63 × 10⁻⁸ model units.

The full three-scale fit sweep covered 2,016 poses across both classes. At 106%, 114% and 122%, the tunic slice showed zero measured leg overhang, sole error stayed below 1.03 × 10⁻⁸ and both attachments cleared the ground. All 31 tested upper head records were inside each helmet crown. The 16,812-pose standby sweep retained positive blade clearance. Sampling cannot exclude every possible triangle intersection.

## Rendering cost

[Paired benchmark data](bench.json) · [Summary](statistics.txt). The comparison alternated which finish rendered first in each pair, with four paired warmups and 24 measured pairs per scene. Chromium 156 used ANGLE SwiftShader at 640 × 360 with 72 imported Soldiers. All 84 pairs retained identical draw totals, shadow submissions, triangle counts, visible geometry bytes, instance counts, palette material identities and shader program counts. The dense scenes used five Infantry batches and 61,029 visible Infantry geometry bytes on both finishes. A mixed 16-Soldier lineup used ten batches, 94,494 visible Infantry geometry bytes, 65 calls and 50,116 scene triangles for both.

| Scene | Calls, both | Scene triangles, both | Median submit ms, P03 → P04 | Median including readback ms, P03 → P04 |
| --- | --- | --- | --- | --- |
| Idle | 126 | 181,054 | 2.80 → 3.15 | 141.35 → 149.70 |
| March | 126 | 181,054 | 2.95 → 2.85 | 169.85 → 165.25 |
| Battle | 229–303 | 213,694–214,846 | 4.00 → 3.15 | 157.70 → 159.05 |

These are local software-renderer timings with instrumentation and a forced pixel readback. The modest timing differences run in both directions. The evidence supports equal rendering work counts. It does not establish hardware GPU frame rates or mobile performance.

## Browser evidence and regression results

[Gallery measurements](gallery.json) · [Historical P03 measurements](history.json) · [Image hashes](match.txt) · [Motion measurements](film.json) · [Test harness](presentation.cjs)

The **P03 · Original** selector reproduced the actual accepted HTML in all 27 matched views. All 27 PNG files were byte-identical under controlled clocks. Rendered positions, palettes, triangle and draw totals, active Infantry bytes and instance counts also matched the historical capture. The P03 HTML SHA-256 was `ddd715ecbcb111537a0bdeaab9d76c42a9d4bedd2803b0831cdd0b3dfb178bb4`.

Across the 27 paired gallery views, 84 matched frames in the seven-second movie and 84 benchmark pairs, both finishes retained identical packed gameplay state, sampled visual controller values, rendered member coordinates, headings, motion, instance counts and non-helmet colors. The gallery covers the bare head, both helmets, three scales, lineup, tactical distance, dense march, turn, regroup, arrival, combat, terrain, color inheritance, override and matte cloth. Paired captures use an instrumented in-memory copy. The gallery clock is held fixed between captures, so only the benchmark timings are meaningful.

| Check | Result |
| --- | --- |
| [C03 stability](stability.json) and [transitions](measure.json) | 167 paired poses comparing the earlier front rest to C03 on P04. Lateral grip and tip spread at zero swing stayed below 5 × 10⁻¹⁶ per scale in the Soldier frame. Start, stop, turn, attack, recovery and gait samples passed. |
| [Dedicated review](review.json) | 82 browser samples. Across 693 Vanguard and 264 Lancer attachment checks the maximum socket error was 2.22 × 10⁻⁷ or less. Seven terrain samples had maximum support error below 3.04 × 10⁻⁸. March, combat, casualties, restoration, recoloring and headwear changes passed. |
| [Solo controls](standalone.json) | 32 UI states on the unmodified candidate. Only the HTML was requested. The default finish, scale and carry were exercised alongside prior models, both finishes, head controls, footprint, drills and inspection views. |
| [Landscape Showcase](landscape.json) | Three successful touch entry and exit cycles at 1060 × 620 on the extracted game. Both finishes selected in each cycle. The panel was removed on exit. No external requests or page errors. |
| [Preparation](prepare.log), [individual animation](animation.json), [integration and navigation](integration.log) | 7 preparation tests, 147 animation checks and 17 integration tests passed. |
| [Standard verification](verify.log) | 1,147 gameplay and 32 benchmark tests passed. Exact Batch 1 comparison passed. |
| [Shared visual integration](visual.log) | 6 passed and 1 failed. The 390 × 844 portrait rotation prompt intercepts the Showcase tap at tests/visual-integration.browser.mjs line 139. [P03 documented the same failure](https://github.com/dorgesilas/Veilwards/blob/4d1dddcad8ccbec1a094b4693a47708af67740b3/verification/REPORT.md). No shared assertions were changed. |

The shared browser suite exercises the standard build. The supplemental landscape check verifies entry, controls and panel removal on P04. The blocked portrait test's detailed resource cleanup assertions remain unverified.

## Artifact correspondence

[Rebuild instructions](REBUILD.md) · [Build output](rebuild.log) · [Source and artifact checks](correspondence.log) · [Offline launch](launch.jsonl) · [Checksums](../SHA256SUMS)

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Veilwards_P-VIS-02-P04_Solo.html | 2,518,947 | `12bc78e8bec9f25b4b5a447ccec46df09994432762cd0c7008d7a0f0ac484e01` |
| Veilwards_P-VIS-02-P04_Solo.zip | 681,036 | `cf62c55be7ba01453190992d1ffa8f41701166dbeade0500681f2129382dd755` |

Independent clean worktrees produced identical HTML. Regeneration of the inherited equipment and roundness data left no tracked differences. The single extracted HTML, local preview and pinned GitHub downloads matched the corresponding build outputs. The extracted game rendered 16 imported Soldiers over loopback with external requests blocked. This browser blocked direct file navigation before loading the page. Use the [offline instructions](../README.md#offline-solo).

This is an isolated experiment on `experiment/p-vis-02-p04` and `delivery/p-vis-02-p04`. Artistic review is pending. No production integration, release or freeze has taken place.
