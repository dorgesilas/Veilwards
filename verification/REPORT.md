# C01 · Verification and measurements

## Provenance

| Item | Verified identity |
| --- | --- |
| Base | `integration/act-i-foundations` and peeled `checkpoint/int-nav-01-c01` both at `9fe67ebcac4db05f931b13b3433c0988d2d8976b` |
| Base src | `542c451773b8e002089c3cc347b7d170a481160f` |
| Implementation | [7f61f6aa17b7567e6ae26b1c08303dd7705f2fce](https://github.com/dorgesilas/Veilwards/commit/7f61f6aa17b7567e6ae26b1c08303dd7705f2fce) on `experiment/p-vis-02-p01-c01` |
| Candidate src | `f8dc83c42a524ba7b8e6e06f012b047b5a4fff95` |
| Uploaded original | 2,075,244 bytes · SHA-256 `279307f8f920986f56c433900f7d7e7429468bfa6419be85da2848c1f01a1110` |
| Prepared JSON | SHA-256 `88d77cded592a306da8cfd98b3a84b358d19b34cf96203cfe6013299bb704d5c` |
| Standalone Solo | 2,323,481 bytes · SHA-256 `d0f7f9a53d001cc82dd7b7f28148cc2fc689e326b1f099477a7a37429b76851b` |

The clean checkout's embedded build identity and src tree match the implementation. A separate detached checkout regenerated the model from the original upload with no Git changes. Building with Three.js 0.180.0 there produced byte-identical HTML. Extraction from the ZIP and an HTTP readback from the preview matched the same hash. The offline browser loaded the unchanged document through a local Playwright route with networking disabled. There were no additional network resources or browser errors. Direct file URL navigation was blocked by the managed browser. [Boot and controls](standalone.json)

## Geometry

The original GLB contained one indexed mesh, 464 vertices, 564 triangles, one connected figure and two separate shoulder islands. The prepared asset retains all of them. The per-section counts include every face occurrence and both sides of each repaired joint.

| Section | Original triangles | Added | Final triangles | Indexed vertex records |
| --- | ---: | ---: | ---: | ---: |
| Torso and head | 220 | 54 | 274 | 552 |
| Right leg | 105 | 15 | 120 | 215 |
| Right arm | 68 | 12 | 80 | 151 |
| Left leg | 103 | 15 | 118 | 218 |
| Left arm | 68 | 12 | 80 | 154 |
| Total | 564 | 108 | 672 | 1,290 |

The five shared geometries occupy 51,762 bytes of typed positions, normals, linear RGB, region bytes and 16-bit indices. This excludes JSON, JavaScript and driver overhead. The equivalent expanded attributes alone would require 74,592 bytes. The original procedural Soldier submits 1,544 body triangles including the grip mitt. The unchanged refined sword adds 92 and the production lance adds 268 including its collar. C01 totals are 764 for Vanguard and 940 for Lancer, before shadows, outlines and banners. [Recipe, channel mapping and joint repairs](../asset/README.md)

## Checks and observations

- [7 preparation checks](preparation.txt) passed. The real model also passed per-section geometric edge closure and reproducible rebaking.
- [147 individual animation checks](animation.json), [17 combined integration and navigation tests](integration.txt), [1,147 gameplay and 32 benchmark tests](verify-summary.txt) passed. The Batch 1 numerical comparison passed. These suites cover the unchanged shared engine. The dedicated Solo was checked separately.
- [Browser measurements and evidence](review.json) came from a fixed-step in-memory test copy of the exact HTML, with the scheduler replaced by a driver and observations added at the arm and equipment transforms. [Motion samples](motion.json) are taken at four 60 Hz simulation ticks per frame. The on-disk artifact uses the regular frame scheduler.

| Test | Observed result | Evidence |
| --- | --- | --- |
| Idle and tunic | Closed surfaces with overlapping cuffs. No exposed hole or conspicuous thigh breakthrough in the inspected views. The original hem is unchanged. | [Detail](../views/detail.png) |
| Walking and marching | All four detachments moved. Twenty controller members showed gait activity. Arms and legs followed phase changes. | [Stride](../views/stride.png), [clip](../Infantry-march-and-melee.mp4) |
| Turning and disengagement | Three engaged squads changed heading from 0 to 1.571 radians and moved 1.96 to 2.13 tiles along X after the order. Independent heading and continuity are also covered by controller checks. | [Withdrawal](../views/disengage.png) |
| Melee | The four-dummy engagement produced staggered gestures in both classes. Some figures and equipment overlap at close spacing. | [Fight](../views/melee.png) |
| Vanguard and Lancer | Compared transformed hand landmarks against 229 refined sword and 160 lance submissions. Maximum discrepancy was 1.78 × 10⁻⁷ world units. This measures anchor agreement, not finger contact. | [Sword](../views/swing.png), [lance](../views/thrust.png) |
| Formation | Switched the Warband from Spearhead to Shieldwall with four imported followers. Command, station and interruption behavior also passed engine tests. | [Transition](../views/formation.png) |
| Terrain | Checked 16 imported figures at seven instants over terrain with 0, 0.34 and 0.58 height samples. Largest lowest-sole error relative to station height was 3.49 × 10⁻⁸ world units. | [Terrain](../views/terrain4.png) |
| Casualties and restoration | The existing damage and heal actions reduced imported models from 16 to 13 and restored all 16. | [Damage](../views/casualty.png), [restored](../views/restored.png) |
| Color Suite | Regiment uniform changed to #9e44e0, exposed head to #f9b852 and mitts to #76ffad. Warband values stayed unchanged. Tested first edits to both weapon palettes and matte cloth. | [Custom](../views/recolor.png), [lance](../views/lance-color.png), [matte](../views/matte.png) |
| Ownership | Four distinct viewer-relative palette sets in the simulated comparison. No live second client. | [Tint preview](../views/ownership.png) |
| Selection, banners and HP | The selected half submitted 24 mask parts, including 20 imported sections. The lineup retained four animated cloth uploads and the original HP indicators. | [Selection](../views/selection.png) |
| Regression | Original switch, unchanged regiment leaders, Hero and other classes visible. Hero Focus and Campaign behavior covered by shared regression tests. No separate manual Hero Focus playthrough. | [Showcase](../views/showcase.png) |

## Matched rendering costs

**Software only.** Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, 640 × 360 drawing buffer, DPR 1, 512 × 512 directional shadow map and one selected detachment. These are short repeatable renderer samples. They cannot establish GPU or mobile acceptance.

The existing Training benchmark placed nine Vanguard regiments, or 18 detachments with 90 figures. The redesign replaced 72 ordinary bodies and retained 18 center leaders. March removed dummies and issued normal movement commands. Combat kept ten invulnerable dummies. The controller reported all 18 detachments moving in every recorded march frame. Both combat runs recorded the same sequence of 106 active swing observations, including time between strikes.

Each variant used the same seed, camera, fixed steps and orders. Four warm-up samples were excluded, then 24 samples were measured at four simulation ticks per render. March measured original first and combat measured C01 first. The renderer counters include all actual passes, including shadows and the selection mask. Non-shadow totals include outline work and do not estimate pixel visibility. Values are means unless otherwise indicated.

| Metric | March original | March C01 | Combat original | Combat C01 |
| --- | ---: | ---: | ---: | ---: |
| Submitted triangles | 283,902 | 163,582 | 316,686 | 196,366 |
| Non-shadow triangles | 164,022 | 101,014 | 182,490 | 119,482 |
| Draw calls | 329 | 127 | 487.6 | 237 |
| Active instanced batches | 11 | 17 | 60.8 | 42 |
| Active instances | 1,506 | 1,218 | 1,616 | 1,328 |
| Active instance bytes | 107,616 | 81,408 | 115,976 | 89,768 |
| Allocated bytes in active batches | 157,016 | 207,704 | 304,861 | 261,208 |
| Active geometry bytes | 137,088 | 198,786 | 1,257,498 | 702,210 |
| Controller CPU, ms | 0.046 | 0.063 | 0.071 | 0.212 |
| Shadow calls | 5 | 8 | 47.1 | 26.3 |
| Shadow triangles | 119,880 | 62,568 | 134,196 | 76,884 |
| Shadow submission wall time, ms | 0.22 | 1.55 | 0.68 | 4.39 |
| Render submission median, ms | 5.80 | 4.25 | 11.95 | 7.80 |
| Synchronized render median, ms | 491.05 | 385.85 | 452.75 | 382.40 |
| Synchronized render p95, ms | 523.8 | 560.6 | 475.8 | 426.5 |

The lower median times came with a higher marching p95, more marching batches and more reserved marching buffer capacity. Arm and equipment casters are excluded from the new body path. The added three shadow batches in the marching case use the existing light. Controller timing is near browser timer resolution and susceptible to scheduling noise. No controller change was made. The experiment does not establish a controller speed difference.

Instance bytes count matrix and color arrays in active scene batches. Geometry bytes sum unique visible scene attributes and indices, separate from the mask scene. The cost depends on heading variety and palette usage. The frame interval covers render plus a one-pixel synchronous readback to drain submitted work. It excludes simulation advance and PNG encoding. Shadow submission measures CPU wall time inside the Three.js shadow hook and may include driver waits. No hardware GPU timestamps were available.

[Raw measurements](bench.json) · [Corrected probe](infantry_review.cjs). From the delivery root, run `node verification/infantry_review.cjs bench test-results` with Playwright Core and Chromium. This probe adds the counter deltas from all shadow hook invocations. The initial implementation's test driver overwrote the first invocation when the selection mask ran. The table uses the corrected rerun. For selected frames in the separate review and motion logs, disregard the shadow-only fields. The actual HTML never includes the probe.

## Limits for owner review

This iteration tests one body only. The first model keeps the supplied proportions and featureless face. Rigid shoulders and hips cannot reproduce bent elbows or knees. Dense ranks can overlap, with silhouettes and equipment sometimes obscuring one another. The foot correction aligns the lowest sample with the station tile. A boot straddling a step can still overhang or intersect its neighbor. No continuous collision or exhaustive pose sweep was performed. Live networking, physical phones, hardware acceleration, final art acceptance, official Campaign integration and release are outside these results.
