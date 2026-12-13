# P-VIS-02-P02-C01 · Verification and measurements

**Scope** — Tier 3 experimental Solo presentation for ordinary friendly Vanguard and Lancer Soldiers. The existing five-section figurine is the shared body. The dedicated builder adds controls to Training and Visual Showcase. Its gating excludes leaders, Heroes, enemies and other classes. The shared engine, campaign, authority, animation controller and networking files are unchanged. No production integration or release.

## Identity

| Item | Verified value |
| --- | --- |
| Implementation | [experiment/p-vis-02-p02-c01](https://github.com/dorgesilas/Veilwards/tree/c8ed785544a495984aeb584c19beec63a4fa11cf) · `c8ed785544a495984aeb584c19beec63a4fa11cf` |
| Implementation checkpoint | `5394a016c0045bd65ba71325d61b71eadde43236` |
| Runtime src tree | `c347343cfd6d6cf632ae321778498dec9397b687` |
| C02 parent of checkpoint | `f7a681a381211eade54a3e9b2a492bec2ceb2c02` · src `e7d1ff95b341e2ec09b35ff7f69e1bb13446d9b6` |
| C02 delivery | `e2a8885c829aa71d3ff6930cc05d4216c3fb1399` |
| Foundation | `9fe67ebcac4db05f931b13b3433c0988d2d8976b` · INT-NAV-01-C01 · protocol 438 / wire v10 |
| C02 prepared body | SHA-256 `2f6d18552d24dbf3e8fa4cf0c24fd31222df0de8989ae7b039f3606c23e18c03` |
| P02 equipment data | SHA-256 `0514db004fe7e46251bbd2ef541cdae53b70834eb0819f39daa440ff6b938153` |
| Solo HTML | 2,482,508 bytes · SHA-256 `f217178c564daf494531117d0c7c6bbd03ea7e48a0b9963b971c00fca6e56ebb` |
| ZIP | SHA-256 `f07a3d40b250844a0973966cdec5e11af7a18331493d7e66701d7fd45651058c` |

Verified a clean worktree at the exact C02 source before editing. The first checkpoint was pushed before the long checks. A second detached clean checkout reproduced the final [equipment data](../asset/equipment.json) and [manifest](../asset/manifest.json) without Git changes. Two independent builds using hash-pinned Three.js 0.180.0, ZIP extraction and local HTTP readback produced identical HTML. The original GLB was neither modified nor required to generate this extension. The [base manifest](../asset/c02-manifest.json), [prepared body](../asset/soldier.json) and [face recipe](../asset/recipe.json) retain C02 provenance. [Rebuild instructions](https://github.com/dorgesilas/Veilwards/blob/c8ed785544a495984aeb584c19beec63a4fa11cf/docs/infantry-p02-c01.md)

## Geometry

The original hem lies near .2415 above the soles and the upper boot ring near .1855 in normalized body units. The .028 drop halves this exposed .056 span. At 114% it lowers the rim by .01644 world units. The base body remains .5871 world units tall. There is no change to the shoulders, upper tunic, belt, hands, legs, boots or animations driving them. The ten-position rim has 2.5% more lateral extent and 5% more depth. Squaring its diagonal corners locally cleared the passing boot collar without increasing overall width beyond the mitts. Normals rotate with affected triangles. Color roles and indices are retained.

Each helmet uses a closed ten-sided crown with five profile rings and two caps. The dark nasal rim sits at .858 and the short central guard ends at .761. The brim sits at .852 and spans .446 across, below the body's .562 frontal width. The original head is retained. A tapered guard accounts for the nasal's 12 triangles beyond the provisional 100-triangle budget. No texture or extra rigid section is required.

| Mesh | Triangles | Indexed records | Typed bytes |
| --- | ---: | ---: | ---: |
| Extended torso including head | 316 | 588 | 23,652 |
| Both unmodified arms | 164 | 301 | 12,121 |
| Both unmodified legs | 200 | 359 | 14,483 |
| Shared body without helmet | 680 | 1,248 | 50,256 |
| Nasal helmet alone | 112 | 273 | 10,773 |
| Brimmed helmet alone | 100 | 249 | 9,813 |
| Vanguard with helmet | 792 | 1,521 | 61,029 |
| Lancer with helmet | 780 | 1,497 | 60,069 |

The existing refined sword adds 92 triangles for **884** total on Vanguard. The existing lance adds 268 for **1,048** on Lancer. These are single-pass counts before shadow, mask or banner work. Static headwear is combined with the torso on demand. One shared pair of arms and legs plus both torso variants occupies 94,494 typed bytes in a mixed equipped field. Each material style retains five instanced batches. The helmet participates in the torso's shadow and selection pass. The lab also retains historical geometry and caches up to five alternate torsos as the owner switches options. Typed byte counts exclude JavaScript, JSON, driver and material overhead.

## Carry and fit

The original procedural model carries its blade down from a higher hand. C02 keeps its hand lower and angles the blade diagonally. The new pose raises the bearing hand forward while keeping the free side relaxed. Refined geometry and weapon palettes are unchanged. All angles below are radians.

- Vanguard palm landmark in arm-local space is (−.136, −.232, .023). Resting arm pitch is −1.095. Sword roll is −.21 with yaw .18 at 114% and 122%. At 106% roll is −.45 for ground clearance. The original gesture drives the transition toward the C02 attack endpoint.
- Lancer uses (−.175, −.237, .011) toward the outer edge of the same unmodified hand. The shaft's .322 height meets that point. Its resting tilt stays .055. Moving the contact away from the middle of the visible palm avoids the earlier central crossing. The closed mitt partly overlaps the shaft to imply a grasp. There is no modeled finger articulation.

The [fit sweep](fit.json) sampled both classes at three scales, three gait values, 16 phases and seven swing levels including full load and reach. The first pass exposed a collar corner and a low lance butt at 106%. The final 2,016 samples showed no measured overhang at tested leg vertices or edge crossings of the hem. Minimum flat-ground sword-tip and lance-butt center heights were .01618 and .01042. Maximum sole discrepancy was below 1.1 × 10⁻⁸. All 31 tested upper-head records were inside each crown. The checks use the shared body-relative transform, so scale and rotation move helmet and head together. The [fit script](https://github.com/dorgesilas/Veilwards/blob/c8ed785544a495984aeb584c19beec63a4fa11cf/tools/infantry_fit.cjs) supplements the [visual inspection](../README.md).

## Final verification · 13 December 2026

The implementation worktree and detached rebuild were both clean at the same checkpoint on recovery. The remote experimental branch also pointed to that commit. The implementation has two commits above C02. Its immediate parent is the first P02 checkpoint shown above. C02 descends from P01-C01 `7f61f6aa17b7567e6ae26b1c08303dd7705f2fce`, then the historical foundation with src tree `542c451773b8e002089c3cc347b7d170a481160f`. The delivery branch has separate history. The original GLB still hashes to `0eff72596cb5e235412202879144d9c31b0bc906ff2d8d2d7d3b86b1ea55dc46`.

The completed verification was recovered without changing the candidate. Smoke, measurements, review, bench and motion each recorded the same SHA-256 as the final HTML. All four instrumented runs recorded the clean source commit and runtime tree with zero WebGL errors and empty error lists. The fit sweep ran on the final local geometry and pose files just before the final commit. The regression suites cover the unchanged engine and base preparation pipeline. They are separate from the dedicated HTML tests.

| Evidence | Result |
| --- | --- |
| [Regular-scheduler smoke](standalone.json) | Chromium requested only the locally intercepted document with networking disabled. The unmodified HTML booted and handled 23 recorded states, covering all four models, all helmet and tunic choices, all scales, Front, Side, Rear, Tactical, class inspection and the four drills. No page or console errors. |
| [Browser review](review.json) | 82 observations. [Front](../views/front-equipped.png), [side](../views/side-equipped.png), [rear](../views/rear-equipped.png), [three-quarter](../views/oblique-equipped.png) and [full stride](../views/stride-side.png) show the original face, visible guard, distinct brim, stable helmet and continuous tunic. No conspicuous collar breakthrough appeared in the reviewed poses. |
| [Vanguard](../views/vanguard-close-oblique.png) and [Lancer](../views/lancer-close-oblique.png) | The blade hangs downward with daylight below its tip. The shaft contacts the outside of the mitt and can obscure its edge in projection. Reviewed standby, [march](../views/stride.png), [sword gesture](../views/swing.png), [thrust](../views/thrust.png) and [extended poses](../views/reach.png). Across imported modes, 693 sword and 264 lance anchor checks had a maximum discrepancy of 2.31 × 10⁻⁷ world units. |
| [ANIM-01 traces](measure.json) | 60 stable rest ticks, 640 walking ticks including gait ramp and return to rest, 240 melee ticks with preparation, reach and recovery. The march sample showed four moving detachments and 20 gait-active members. The melee sample had 18 active gestures. Three [disengaging squads](../views/disengage.png) turned π/2 and moved 1.96–2.13 tiles. |
| [Terrain](../views/terrain4.png) | Checked 16 imported figures while marching and at seven terrain instants. Maximum lowest-sole error relative to station height was 3.04 × 10⁻⁸ world units. |
| [Formation](../views/formation.png) and [casualties](../views/casualty.png) | The shield formation kept four imported followers. Damage reduced 16 figures to 13, then [restoration](../views/restored.png) returned the count to 16. |
| [Color Suite](../views/recolor.png) | The helmet inherited head color #f9b852. A [helmet override](../views/helmet-override.png) then changed it to #3354d9 while the face, #9e44e0 uniform and #76ffad mitts retained their settings. Reviewed the weapon palettes, [matte cloth](../views/matte.png) and [four simulated owner palettes](../views/ownership.png). |
| [Selection](../views/selection.png) | 24 mask parts, four banner uploads and visible HP indicators. [Opening lineup](../views/solo.png) shows 16 imported figures alongside four original leaders. [Showcase](../views/showcase.png) retains the original Heroes. |
| [Motion samples](motion.json) and [film](../Infantry-P02-C01.mp4) | All 121 frame positions per model match on simulation time, dimensions, movement, gait and gesture counts. The 12.83 s video uses 12 fps with five simulation ticks per captured frame and brief holds on the three standby angles. |
| Regression | [Seven preparation tests](preparation.txt), [147 animation checks](animation.json), [17 combined integration and navigation tests](integration.txt), [1,147 gameplay tests, 32 benchmark tests and the Batch 1 numerical comparison](verify-summary.txt) passed. |

### Tactical readability

The [projection test](measure.json) samples an isolated, forward-facing Soldier at default tactical yaw, elevation and span 16.6, converted to an equivalent 720 px viewport height. The depth buffer uses 600 samples per world unit. Body area includes the helmet where fitted. Uniform area excludes equipment occlusion. Weapon area counts the visible equipment after depth testing. All areas are in equivalent square pixels.

| Class | Model | Body | Uniform | Visible weapon |
| --- | --- | ---: | ---: | ---: |
| Vanguard | Original | 187.4 | 102.8 | 34.2 |
| Vanguard | C02 114% | 198.6 | 83.1 | 29.3 |
| Vanguard | Equipped 114% | 213.6 | 91.0 | 39.4 |
| Lancer | Original | 187.9 | 105.6 | 39.9 |
| Lancer | C02 114% | 198.3 | 82.9 | 38.5 |
| Lancer | Equipped 114% | 219.2 | 91.9 | 40.7 |

The body height without headwear remains unchanged. At 114%, the crown increases overall displayed height to .629 for Vanguard and .618 for Lancer. The [matched tactical views](../README.md) use the live field. At normal zoom, the broader brim and upright lance are easier to distinguish than the fine nasal guard.

## Performance and limitations

[Raw observations](bench.json) · Chromium 156.0.8078.79 with ANGLE Vulkan SwiftShader, 640 × 360, 512² shadow map, seed 438, nine Vanguard armies split into 18 detachments with one selected half. The imported modes have 72 ordinary Soldiers. Four warmups and 24 measured frames per mode per workload, every four 60 Hz ticks. Order reverses for combat. All modes matched per frame on simulation time, movement, gait, swing counts and buffer dimensions. Marching had 18 moving detachments per frame. Combat had 106 active member-frame observations per mode. Off means the extended tunic and revised carry with headwear disabled. Class means the same model wearing the nasal helmet in this stress scenario.

Mean counters include secondary passes. Storage counts visible geometry and active instanced meshes. Allocation includes spare capacity in those batches. Numbers exclude inactive geometry caches, materials and driver overhead.

| Drill | Model | Calls | Submitted triangles | Instanced batches | Active / allocated instance bytes | Geometry bytes | Shadow calls / triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| March | Original | 329 | 283,902 | 11 | 107,616 / 157,016 | 137,088 | 5 / 119,880 |
| March | C02 | 127 | 164,478 | 17 | 81,408 / 207,704 | 197,280 | 8 / 62,856 |
| March | Off | 126 | 164,478 | 16 | 81,408 / 197,976 | 187,344 | 8 / 62,856 |
| March | Class | 126 | 181,054 | 16 | 81,408 / 197,976 | 198,117 | 8 / 70,920 |
| Combat | Original | 487.6 | 316,686 | 60.8 | 115,976 / 304,861 | 1,257,498 | 47.1 / 134,196 |
| Combat | C02 | 238.1 | 197,262 | 43.1 | 89,768 / 256,547 | 711,468 | 26.3 / 77,172 |
| Combat | Off | 238.2 | 197,262 | 43.2 | 89,768 / 264,147 | 712,710 | 26.3 / 77,172 |
| Combat | Class | 238.2 | 213,838 | 43.2 | 89,768 / 264,147 | 723,483 | 26.3 / 85,236 |

Times are milliseconds on a shared software renderer. Submit measures the render call. Synchronized adds a one-pixel readback. Shadow CPU includes time blocked during shadow submission. P95 is the 23rd sorted sample of 24.

| Drill | Model | Controller mean | Submit median / p95 | Synchronized median / p95 | Shadow CPU mean / median |
| --- | --- | ---: | ---: | ---: | ---: |
| March | Original | .079 | 8.25 / 52.0 | 483.45 / 618.9 | .417 / .2 |
| March | C02 | .046 | 6.35 / 29.2 | 406.3 / 586.7 | .471 / .3 |
| March | Off | .063 | 9.7 / 14.3 | 391.35 / 453.0 | .662 / .3 |
| March | Class | .396 | 6.65 / 16.8 | 492.35 / 714.3 | .342 / .3 |
| Combat | Original | .079 | 14.0 / 53.3 | 584.6 / 747.3 | .508 / .3 |
| Combat | C02 | .054 | 11.95 / 44.1 | 384.7 / 417.6 | 1.004 / .4 |
| Combat | Off | .075 | 8.55 / 41.2 | 387.5 / 395.5 | 1.767 / .3 |
| Combat | Class | .142 | 7.2 / 18.1 | 409.6 / 526.5 | 4.421 / .4 |

**Cost of headwear.** Off and Class have identical draw calls, instance storage and shadow batch counts. The extra 16,576 triangles are fully accounted for by 72 nasal helmets in the color pass, 72 in the shadow pass and four selected masks, each with 112 triangles. The additional visible geometry is 10,773 bytes. The mixed Vanguard and Lancer field retained ten imported batches and 11 shadow calls, with 50,116 submitted triangles versus 46,724 in C02. Its extra 3,392 triangles equal eight of each helmet in two passes.

**Timing risk.** The equipped run had slower synchronized medians and p95 than C02 in both workloads. The marching controller mean includes an 8.4 ms sample. Combat shadow submission had a 93.4 ms spike on frame 21 despite a .4 ms median. The data show higher geometry load and occasional stalls. These short sequential samples cannot isolate their relative contribution or establish hardware performance parity.

**Outstanding review.** Neighboring figures and equipment can overlap at the inner formation seam or in dense combat. Limited grip overlap remains intentional. Projection can obscure a hand or adjacent face. Sampled clearance cannot exclude every interpolated contact, particularly at terrain edges. Direct file-URL navigation, a live multiplayer peer, physical GPUs, phones and touch controls were outside the verified coverage. The regular-scheduler smoke used an intercepted local document with networking disabled. The default scale remains provisional. Artistic acceptance is pending owner review.
