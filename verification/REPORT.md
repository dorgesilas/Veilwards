# P-VIS-02-P01-C02 · Technical review

## Provenance and recovery

| Item | Verified identity |
| --- | --- |
| Source | [experiment/p-vis-02-p01-c02](https://github.com/dorgesilas/Veilwards/tree/f7a681a381211eade54a3e9b2a492bec2ceb2c02) · `f7a681a381211eade54a3e9b2a492bec2ceb2c02` |
| Candidate src | `e7d1ff95b341e2ec09b35ff7f69e1bb13446d9b6` |
| Direct parent | C01 implementation `7f61f6aa17b7567e6ae26b1c08303dd7705f2fce` · src `f8dc83c42a524ba7b8e6e06f012b047b5a4fff95` |
| Historical foundation | INT-NAV-01-C01 `9fe67ebcac4db05f931b13b3433c0988d2d8976b` · src `542c451773b8e002089c3cc347b7d170a481160f` · protocol 438 / wire v10 |
| C01 delivery | `14c4cc49df44a68b1557932cf0b92092e32a47d7` · separate history |
| Supplied GLB | 2,382,060 bytes · `0eff72596cb5e235412202879144d9c31b0bc906ff2d8d2d7d3b86b1ea55dc46` |
| [Prepared JSON](../asset/soldier.json) | `2f6d18552d24dbf3e8fa4cf0c24fd31222df0de8989ae7b039f3606c23e18c03` |
| [Face recipe](../asset/recipe.json) | `40481c11c3038ceac702ea35e3e07b4193c4bc713c7bac2f9337c6d14e835ccc` |
| Offline HTML | 2,440,474 bytes · `91bc72fe8a51777a402b8cee778fb452db6804e7203a2f838166e133ab615bb2` |
| ZIP | `457b347c46f1ae797f44552c8dbfcf1e117fdc6ea7957697904fbaf8e14c1a75` |

The recovered C02 branch contained uncommitted changes and a dirty draft HTML based on C01. The existing prepared asset and three scale settings were retained. The final tests use the clean implementation identity embedded in the new HTML. A second detached checkout independently reproduced the model, recipe and manifest in memory from the unchanged upload and built byte-identical HTML. ZIP extraction and the local preview response also matched the HTML digest. [Reproduction instructions and pose constants](https://github.com/dorgesilas/Veilwards/blob/f7a681a381211eade54a3e9b2a492bec2ceb2c02/docs/infantry-c02.md)

## Preparation and pose

The original Meshy_AI_medieval_infantry_lowpoly_3d_20261212_texture.glb has one indexed mesh, 516 vertices with normals and UVs, no vertex colors or rig, and one double-sided nonmetallic rough material with a 2048² base-color PNG. The four welded components contain 372 upper-body triangles, 36 buckle triangles and 100 triangles per leg. No boundary or nonmanifold edges were found. Texture samples supply fixed leather and buckle colors plus neutral shading for the separately mapped 152 uniform, 100 head and 80 mitt source faces. The standalone uses vertex colors and seven palette slots. [Manifest, repair offsets, pivots and sole samples](../asset/manifest.json)

| Section | Source | Closure | Final | Indexed records | Attribute and index bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Torso, head and buckle | 280 | 36 | 316 | 588 | 23,652 |
| Right leg | 100 | 0 | 100 | 179 | 7,223 |
| Right arm | 64 | 18 | 82 | 149 | 6,005 |
| Left leg | 100 | 0 | 100 | 180 | 7,260 |
| Left arm | 64 | 18 | 82 | 152 | 6,116 |
| **Total** | **608** | **72** | **680** | **1,248** | **50,256** |

All source faces and the full hem remain. The new surfaces close both sides of two six-edge shoulder cuts. Each final section passed opposite-edge checks in rounded position space. The original legs are already closed and reach inside the tunic. The original hands keep their size. The free arm rests about 16° outward before pitch. Its pitch is −.077 rad. The bearing arm pitches −.45 for Vanguard and −.39 for Lancer. The sword angles down with roll −.99 and yaw 1.20. The lance leans .055 rad from vertical. The separate .515-scale equipment follows the right palm. Both figures consume existing ANIM-01 movement and attack samples.

| Model | Body | With refined sword (+92) | With lance (+268) |
| --- | ---: | ---: | ---: |
| Original | 1,544 | 1,636 | 1,812 |
| C01 | 672 | 764 | 940 |
| C02 | 680 | 772 | 948 |

## Size and readability

[Measurements and transition traces](measure.json) use the submitted geometry transforms of one ordinary resting figure at heading zero. A separate depth buffer samples 600 points per world unit at the default orthographic yaw atan2(16,20), camera elevation atan2(17,√656), span 16.6 and equivalent height 720 px. Body coverage excludes equipment, adjacent units, shadows and outlines. Uniform is shown before equipment, then after equipment occlusion. Head includes any helmet. The equipment columns are visible areas. All body columns below use Vanguard.

| Model | World height | Width × height, px | Body px² | Uniform px² | Head px² | Sword px² | Lance px² |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | .568 | 11.1 × 23.9 | 187.4 | 102.8 → 72.5 | 70.4 | 34.2 | 39.9 |
| C01 | .515 | 12.5 × 20.7 | 100.7 | 57.7 → 53.8 | 7.7 | 42.2 | 39.7 |
| C02 106% | .546 | 12.2 × 23.9 | 171.6 | 71.9 → 71.8 | 46.4 | 29.9 | 38.5 |
| **C02 114%** | **.587** | **13.2 × 25.8** | **198.6** | **83.1 → 83.1** | **53.8** | **29.3** | **38.5** |
| C02 122% | .628 | 14.0 × 27.6 | 227.5 | 95.3 → 95.2 | 61.6 | 28.8 | 38.2 |

At 114%, Vanguard has 6% more body area than the original and 97% more than C01. Its uniform gains 44% over C01 before equipment. The original still has a larger uninterrupted robe, while C02's lowered sword obscures less of its own tunic in this projection. C02 Lancer covers 198.3 px² with 82.3 px² of visible uniform after equipment, against the original's 91.4. The pale rounded head reads more clearly than C01's small exposed face. The sword is foreshortened at some angles.

The opening field's ordinary stations are .82 apart laterally and .68 in depth within a half. Across the inner seam of adjacent halves, same-row centers can be just .18 apart. C02's frontal body envelope is .330 wide at 114%, compared with .254 for the original Vanguard and .300 for C01. Partial occlusion and contact between neighbors remain visible there and in dense combat. At 122% the width rises to .353. The middle preset restores presence without the largest preset's additional crowding. No station, footprint or reach changed. [Matched images and scale choices](../README.md)

## Verification

The shared engine and C01 asset files match the parent. The dedicated Solo builder gates the new presentation to ordinary friendly Vanguard and Lancer figures in Training and Visual Showcase. The normal game, Campaign, network code and damage rules have no C02 changes.

- The retained [147 individual animation checks](animation.json), [17 integration and navigation tests](integration.txt), [1,147 gameplay tests, 32 benchmark tests and Batch 1 numerical comparison](verify-summary.txt) passed on the unchanged engine. The [seven preparation tests](preparation.txt) passed. These suites are separate from dedicated C02 browser coverage.
- The [unmodified standalone](standalone.json) booted on an intercepted local document route with networking disabled. The only non-blob request was the document itself. The regular scheduler, all three models and scales, stationary views, Tactical, class views, March, Terrain, Melee and Lineup ran without a page or console error. [Opening screenshot](../views/solo.png)
- [Browser review](review.json), [projection](measure.json), [motion](motion.json) and [timing](bench.json) used the same HTML digest in isolated Chromium with a test-only fixed clock. Each test copy replaced scheduling in memory. The shipped file contains no such probes. The [comparison video](../Infantry-C02.mp4) uses five 60 Hz ticks per sample at 12 fps, with short holds at the three standby angles.

| Check | Observed result |
| --- | --- |
| Standby and motion | Slot 1 maintained its resting pitches for 60 ticks. The 640-tick march trace passed through intermediate gait values, reached 1 and settled at zero. Leg pitch spanned ±.365 rad. The bearing arm stayed within ±.087 rad of rest while marching. [Stride](../views/stride.png) |
| Attack and recovery | In a 240-tick melee trace, swing ranged from −.254 to +.816 and returned within 10⁻⁹ of zero. The Vanguard arm returned to −.45 rad. The largest observed held pitch step was .145 rad in combat. The four-dummy sample had 18 active gestures. [Sword](../views/swing.png) · [Lance](../views/thrust.png) |
| Grips | Across both prepared models, 563 Vanguard and 206 Lancer submissions were checked against the transformed right-arm landmark. Maximum distance was 2.31 × 10⁻⁷ world units. This checks the origin and shaft landmark, without simulating fingers. |
| Closure and clearance | The [32 pose samples](clearance.json) used both classes, four signed gesture values and four gait/phase combinations. A [ray parity check](clearance.cjs) found zero mitt records inside the torso and positive overlap at each shoulder and hip in every sample. The inspected views show no conspicuous open shoulder, thigh breakthrough or severed wrist. [Front](../views/front-c02.png) · [Side](../views/side-c02.png) · [Rear](../views/rear-c02.png) · [Detail](../views/detail.png) |
| Feet and terrain | 16 figures in motion and seven terrain samples of 16 figures each. Maximum lowest-sole error against station height was 3.04 × 10⁻⁸ world units. Heights included 0, .34 and .58. [Terrain](../views/terrain4.png) |
| March, turn and disengagement | Four moving detachments and 20 gait-active members. In a separate withdrawal drill three squads turned from 0 to π/2 and moved 1.96 to 2.13 tiles along X. The animation suite also covers individual facing and coordinated station assignment. [March](../views/march.png) · [Disengage](../views/disengage.png) |
| Formation and casualties | [Shieldwall](../views/formation.png) retained four Warband followers. The lineup went from 16 imported Soldiers to [13 after damage](../views/casualty.png) and [16 after restoration](../views/restored.png). |
| Appearance | Regiment uniform #9e44e0, exposed head #f9b852 and mitts #76ffad reached both body palettes. The Warband retained its colors. Sword blade, lance handle and matte controls refreshed the displayed geometry. [Recolor](../views/recolor.png) · [Lance](../views/lance-color.png) · [Cloth](../views/matte.png) |
| Battlefield feedback | Four viewer-relative palette sets in the ownership preview, 24 selection mask parts including the 20 imported sections in one half, four banners and visible HP bars. [Tint](../views/ownership.png) · [Selection](../views/selection.png) |
| Exclusions | The enlarged regiment center and Hero calls stay on the procedural path. The opening field imports 16 of 20 figures. [Showcase](../views/showcase.png) and the unchanged engine regressions cover other models. No separate manual Hero Focus playthrough. |

## Performance

Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader on a shared cloud CPU. Matched 640 × 360 drawing buffers, 512² directional shadow map, seed 438, nine armies, 18 detachments, one selected half and 72 ordinary Infantry. Each workload advances four ticks per sample after initial setup. Four warmups precede 24 measured frames per variant. The marching samples each show 18 moving detachments. The combat samples have identical gesture counts across models, totaling 106 active member-frame observations per variant. Original ran first in the march, C02 first in combat.

Means unless specified. Render calls and submitted triangles include shadow and selection work. Shadow counts accumulate across renderer invocations within a frame. Batch and byte columns count visible scene meshes and their typed arrays, excluding driver overhead, inactive pools, materials and JS objects. The comparison lab holds both prepared geometry sets, totaling 102,018 typed bytes even when one is hidden.

| Workload | Model | Calls | Submitted triangles | Instanced batches | Active / allocated instance bytes | Visible geometry bytes | Shadow calls / triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| March | Original | 329 | 283,902 | 11 | 107,616 / 157,016 | 137,088 | 5 / 119,880 |
| March | C01 | 127 | 163,582 | 17 | 81,408 / 207,704 | 198,786 | 8 / 62,568 |
| March | C02 | 127 | 164,478 | 17 | 81,408 / 207,704 | 197,280 | 8 / 62,856 |
| Combat | Original | 487.6 | 316,686 | 60.8 | 115,976 / 304,861 | 1,257,498 | 47.1 / 134,196 |
| Combat | C01 | 237 | 196,366 | 42 | 89,768 / 253,912 | 702,210 | 26.3 / 76,884 |
| Combat | C02 | 238.1 | 197,262 | 43.1 | 89,768 / 256,851 | 711,468 | 26.3 / 77,172 |

Times below are milliseconds. Controller measures prepareIndividualVisuals. Submission times the render call, synchronization adds a one-pixel readback. Shadow CPU measures time inside shadow submission, including any stalls. P95 uses the 23rd sorted sample of 24. These short software runs cannot predict hardware frame rates.

| Workload | Model | Controller mean | Submit median / p95 | Synchronized median / p95 | Shadow mean / median / p95 |
| --- | --- | ---: | ---: | ---: | ---: |
| March | Original | .104 | 8.5 / 23.7 | 512.4 / 590.3 | .287 / .2 / .6 |
| March | C01 | .038 | 5.1 / 8.1 | 388.5 / 474.8 | .467 / .3 / 1.9 |
| March | C02 | .050 | 8.1 / 39.5 | 385.9 / 474.4 | .458 / .3 / .9 |
| Combat | Original | .083 | 8.5 / 45.7 | 486.2 / 707.8 | 1.063 / .3 / 4.5 |
| Combat | C01 | .083 | 13.1 / 41.4 | 385.5 / 454.7 | .775 / .4 / 1.3 |
| Combat | C02 | .142 | 11.5 / 76.3 | 384.0 / 451.9 | 6.579 / .4 / 37.0 |

C02 preserved five active imported batches. Its eight additional body triangles cost 896 additional submitted triangles versus C01 across the full frame, including 288 in shadows. Geometry storage per prepared body falls by 1,506 bytes. Compared with the procedural army, C02 trades additional marching batch capacity and three extra shadow calls for 61% fewer total marching calls and 42% fewer submitted triangles. The C02 combat shadow mean includes 37.0 and 101.2 ms spikes. Both imported models had a .4 ms median in that drill. Submission p95 was worse for C02 on this pass even though synchronized p95 was similar.

### Timing investigation

A [reverse-order pass](repeat.json) logged active batch names and counts. The additional 1.08 combat calls on average came from the existing appearance-equipment batches. The number of imported body batches and shadow calls stayed constant. The first run's large C02 shadow spikes did not persist. C02 combat shadow p95 was 4.2 ms on repeat, while C01 had one 177.4 ms maximum. Marching submit p95 was 11.9 ms for C01 and 12.5 for C02. Combat submit p95 was 39.6 and 46.4. Synchronized combat p95 diverged to 714.0 and 906.8 ms respectively. The absolute software timing varied enough to warrant a paired check.

The [paired combat check](paired.json) rendered both models at every measured instant, alternating first draw and advancing simulation only once per pair. All 24 pairs matched in time, movement, gait and swing counts. C01 and C02 synchronized medians were 387.2 and 391.2 ms, with p95 of 463.5 and 509.1 ms. The median within-pair difference was +9.1 ms for C02. Submission p95 was 36.5 versus 40.7 ms and shadow p95 was 1.7 versus 27.6 ms. **Combat tail latency remains a risk.** The data support the batch and triangle savings over the original. They do not establish render-time parity with C01. No change to shadow policy or the accepted controller was made.

## Review limits

- Clearance samples test vertices, grip anchors and the lowest sole. They cannot guarantee every surface clears in every interpolated pose. Some sleeve overlap is intentional. Close ranks can obscure hands and equipment. Rigid boots can straddle elevation changes. Feet have no independent terrain solver.
- Owner colors were simulated locally. No live peer test, physical GPU, phone, touch session or direct file-URL launch was verified. Browser coverage used local document interception with all runtime resources embedded.
- The comparison is experimental. Scale, silhouette, color and motion remain subject to owner judgment. The source and evidence branches are separate. No production integration or release was performed.
