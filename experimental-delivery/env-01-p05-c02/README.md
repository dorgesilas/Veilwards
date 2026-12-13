# Veilwards · ENV-01-P05-C02

[Standalone Solo](Veilwards_ENV-01-P05-C02_Solo.html) · [Owner review](index.html) · [Performance](performance.csv) · [Placement and navigation notes](survey.md) · [Evidence audit](audit.txt)

This detached Tier 3 candidate preserves the three C01 expeditions, invulnerable armies and comparison tools. There are no production engine changes, Campaign registration, V01 stages, new asset imports or release changes.

| Beachhead · 41 × 21 | Wilderness · 55 × 25 | Eastern Front · 51 × 25 |
|---|---|---|
| ![Beachhead](views/c02-beach.png) | ![Wilderness](views/c02-wild.png) | ![Eastern Front](views/c02-front.png) |

Open the Solo HTML in a WebGL2 browser. Choose a field, army load and activity. Click a unit and right-click a destination or target. Drag to pan, right-drag to rotate, scroll to zoom and press Space to pause. B opens architecture, N opens nature. The Performance panel exposes shadow and rendering controls. Field changes redeploy the workload. Hidden solid objects still block orders.

## Architecture

The eight castellations on the medium and high stone crown put the post tops and differently colored cap tops on the same plane at local height 0.62. The post now ends at the underside of the cap at 0.557. Similar conflicts on battlements, feet, panels and trim were separated within the original envelopes. There is no depth bias workaround or new material pass.

[Plane audit](planes.json) reports 48 flagged variants before and zero after. The scan projects differently colored, co-oriented faces in each module, omits downward horizontal faces, rounds planes to five decimal places and requires overlap area above 1e-7. It checks ports and tier bounds against C01. [Export checks](assembly.txt) covered 33 modules, 99 tier meshes, 233 configurations and 2,859 joins. This scan does not prove absence of every possible overlap between arbitrarily placed buildings.

[Original rotation](rotation-c01.json) and [corrected rotation](rotate.json) track red-channel ranges at eight world points on the Eastern Front north bastion. Both spans, 7.3 and 11, were tested with building shadows off and on. All four C01 medium turns varied by 45 at each point. All 12 C02 turns varied by zero, including low and high tiers. Medium advances by 3 degrees and low and high by 6, including both endpoints. The isolated kit uses its actual instanced batches and a fixed light map refreshed per run. [Live shadow checks](shadows.json) separately exercised casting, receiving, nature independence and master toggles. All three restored the original pixels. The matched tower views show cleaner cap and trim colors with the same silhouette. The results apply to these views and this renderer.

| C01 | C02 |
|---|---|
| ![Tower before](views/c01-tower.png) | ![Tower after](views/c02-tower.png) |
| ![Shadows before](views/c01-shadow.png) | ![Shadows after](views/c02-shadow.png) |

## Static navigation

[Survey rules](survey.md) describe the detached build adapter. Solid buildings, towers and walls use oriented foundations. Jambs leave the opening clear. Trunks use a radius of 0.115 times placement scale. Substantial rocks start at authored size 0.67 and use radius 0.36 times scale. Soldiers receive 0.13 tile clearance. Bushes, grass, small rocks and canopies are passable. Bridges remain cosmetic. The cliff-only terrain set still determines elevation. The second ObstacleSet, edge tests and deployment connectivity determine routable ground.

The original regression suites are unchanged. [21 scoped tests](navigation.txt) passed. The detached terrain check now expects cliffs plus blocked survey samples and tests diagonals and segment clearance. A route that crossed a newly solid object in C01 can change or be refused. Camera occlusion, crowding and strike timing can consequently differ.

| Field | Cliff cells | Connected destinations | Excluded pockets |
|---|---:|---:|---:|
| Beachhead | 77 | 764 | 1 |
| Wilderness | 142 | 1156 | 5 |
| Eastern Front | 88 | 1100 | 2 |

* [Passage](passage.json) tested A* from central deployment to every open node and all four intact gates at both widths. [Clearance](clearance.json) checked every static primitive and rejected orders to every blocked survey node, preserving the existing route. Two circuits reproduced the same masks. Wilderness has 251 open nodes within one tile of a trunk. The nearest node is open for 90 of its 140 surveyed trunks.
* The 200-model gate fixture places 24 friendly groups west of the Eastern Front gate and 48 hostile groups away from the corridor. All 24 reached their goals by the 28.83 s sample. Twenty-one were recorded at the opening and three went around. Occupancy slowdown was active. All 6,200 sampled ground roots cleared the footprints. A separate targeted order crossed the gate and registered 11 hits without health loss. The close-up gallery uses the same starting formation. Full-field renders check all 200 before each close-up because the viewer culls offscreen enemies.
* [Dimension edits](edits.json) covered extremes and restoration of 60 site controls. The initial reroute fixture failed because squad 16 already occupied the extension. After it moved, three member roots from adjacent groups still overlapped it. The final test requires rejection in both cases and moves the groups clear by order. It also checks explicit occupied and goal conflicts, cached and active rerouting, reopening on shrink and arrival at (15, 4) after re-extension. No runtime changes were required for this test correction.
* [Movement and combat](verify.json) ran 30 s of marching and 180 s of combat on each field. All 72 groups retained full health and model counts on every tick. Render samples retained 104 friendly and 96 hostile models. There were no sampled ground-root penetrations. [Stability](stability.json) covered 18 selections. The 33 initial additional geometries correspond to warming all three tiers of 11 further modules. Subsequent equivalent resource counts matched. [Live controls](live.json) cover the standalone without the test hook, including widths from 320 to 1,280 pixels.

| At the approach | In the opening |
|---|---|
| ![Orders](views/gate-1.png) | ![Passage](views/gate-2.png) |

Footprints are static approximations. Groups may compress in narrow gates. Limbs, equipment and roofs have no separate collision. The test checks ground roots, not every vertex or frame. The lab has no new line-of-sight or combat interception rule. Cosmetic controls can leave invisible blockers or reveal purely decorative comparison plants. NAV integration would require agreement on edge and clearance rules, cache versions and occupancy. Campaign would need authoritative placement, spawn, objective and extraction connectivity plus a policy for edits around troops.

## Beach tracks

| C01 | C02 |
|---|---|
| ![Brown road](views/c01-shore.png) | ![Compacted sand](views/c02-shore.png) |
| ![Dirt junction](views/c01-transition.png) | ![Feathered junction](views/c02-transition.png) |

The existing road atlas supplies the alpha, width and broken shoulder. During the Beachhead earth bake, sand pigment in the unpainted surface drives a feathered transition. The sand pass remaps shoulder flecks and restrains interior grain. The older P02 comparison remains available. [Before](before.json) and [after](scenes.json) include camera settings and RGBA hashes. Wilderness and Eastern Front textures match byte for byte. Beachhead remains 2296 × 1176, or 14,399,544 bytes for RGBA8 with mips. The other fields retain 2255 × 1025 and 2295 × 1125. The 2304 limit is unchanged. Temporary sand arrays occupy about 15.45 MiB on the CPU during baking. No new runtime texture, material or draw is needed for sand.

## Performance and limits

[Matched workload CSV](performance.csv) and [review tables](index.html) compare C01 and C02 in Chromium 156 on SwiftShader, 720 × 450. The same settings, camera, loads and simulation steps were used. Two warm frames precede six timed frames per row including GPU readback. Software rasterization dominates. These short samples give no physical GPU or mobile FPS guarantee.

* Mean frame times across fields in ms were 321.5 → 321.8 empty, 573.3 → 616.7 with 100 idle, 796.0 → 834.0 with 200 marching and 826.5 → 824.8 with 200 in combat. Some rows slowed down. Beachhead march rose from 690.7 to 782.2 ms. Eastern Front combat fell from 870.7 to 750.3 ms. Frame timings alone cannot isolate cause.
* [C01](c01-ticks.json) and [C02](c02-ticks.json) simulation-only samples use medians of three 300-tick blocks after a warm run. The paired changes range from −0.002 to +0.052 ms per tick. This excludes visual root placement and GPU work. Workloads match, routes can differ.
* Empty scene calls stay 55 / 63 / 60. Static geometry and instance buffers rose by 3,888 bytes per field. Eastern Front submits 24 more empty-scene triangles. The gameplay sequence ended with five more cached geometry resources. The separate switch test showed stable counts after warming. Wilderness march had 29 visible materials instead of 28. The [matched probe](c02-materials.json) traces the extra transparent land material to the existing cliff fades. [C01](c01-materials.json) had one fewer. The nature and kit counts match. Texture and shadow draw counts matched throughout.
* The original field selection sample measured 140.9 → 385.9 ms of CPU time on Beachhead. A separate diagnostic instrumented an in-memory copy of each HTML, keeping the stored Solo unchanged. Five switches per field after warmup, with no army or rendered frames in the timed section, averaged 212.1 → 329.4 ms. C02 spent 185.2 ms on sand coverage, 85.4 ms on the rest of the road bake, 0.54 ms on footprint creation and refresh overhead, 1.12 ms on indexing and edges, 11.6 ms on connectivity, 0.28 ms on terrain survey, 34.14 ms on other landscape work, 0.16 ms on deployment and 10.88 ms on remaining switch work. The mask dominates the incremental load. Timing noise and different costs elsewhere mean component times need not equal the change between runs. The coverage map is regenerated on relevant repaints. Navigation masks rebuild on field loads and dimensional edits. Neither runs every frame. [Original breakdown](c01-cost.json) · [Corrected breakdown](c02-cost.json)

## ENV-DEV-01 recovery

* [Isolated branch](https://github.com/dorgesilas/Veilwards/tree/experiment/env-01-battlefield-composition-p05-c02)
* C01 implementation `9fac14b5d4cf977156c3616bbf37b4e6a9b4c1a3`, parent delivery `7a55c44439ce94db7b7282c8d2e5fa265363a0fc`
* C01 Solo SHA-256 `82e538d686a7646fa281e2c6c94c1378360bee74060bf43b5eeed0e48ea98e57`
* [C02 implementation](https://github.com/dorgesilas/Veilwards/commit/0485a5b9f54d8ce12fb2b5ace47968ce9bed8d30) `0485a5b9f54d8ce12fb2b5ace47968ce9bed8d30`
* C02 Solo SHA-256 `f10a09e56b858269a2adcc451955252ce8831cf9efb756ca7686e29b9503c56b`
* [Clean clone rebuild](recovery.txt) reproduced the recovered artifact byte for byte. The next commit adds this evidence directory. The build embeds commit and source tree identity, so rebuild at the implementation commit. To recover the implementation from the [incremental bundle](ENV-01-P05-C02.bundle), fetch its branch ref in a clone containing the C01 delivery.

```sh
git clone --single-branch --branch experiment/env-01-battlefield-composition-p05-c02 https://github.com/dorgesilas/Veilwards.git c02
cd c02
git log -1 --format=%H -- experimental-delivery/env-01-p05-c02
(cd experimental-delivery/env-01-p05-c02 && sha256sum -c SHA256SUMS)
git switch --detach 0485a5b9f54d8ce12fb2b5ace47968ce9bed8d30
npm install --prefix ../deps --ignore-scripts three@0.180.0
python3 tools/build_terrain.py --three-build-dir ../deps/node_modules/three/build
sha256sum dist/Veilwards_ENV-01-P05-C02_Solo.html
node --test tests/navigation-occupancy.test.mjs tests/combined-anim-nav-campaign.test.mjs
node --test --test-name-pattern='pathfinder avoids blocked terrain|marching|spaced Defense' tests/regression.test.mjs
node tools/export_architecture.cjs ../kit-export
git show 7a55c44439ce94db7b7282c8d2e5fa265363a0fc:src/experiments/architecture/kit.js > ../old.js
```

Run the evidence scripts in a writable copy of this directory with Node 24, Playwright 1.62.1 and Chromium 156. Set CHROMIUM for another executable. Offline browser scripts intercept the local test document. The live check loads HTML directly. Use Python with numpy, Pillow and Shapely 2 for the two audits. The scoped checks do not constitute a production release suite.

```sh
python3 audit.py
python3 planes.py ../old.js ../c02/src/experiments/architecture/kit.js
for name in verify passage clearance edits rotate scenes shadows stability live profile cost ticks materials
do
  node "$name.cjs" > "new-$name.json"
done
# For baseline comparisons set SOLO to the C01 standalone and run
# rotate, scenes, profile, cost, ticks and materials with that environment.
```
