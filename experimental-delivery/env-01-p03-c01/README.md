# Veilwards · ENV-01-P03-C01

[Standalone Solo](Veilwards_ENV-01-P03-C01_Solo.html) · [Visual and performance review](index.html) · [40 measurements](measurements.csv) · [Asset identities](asset-hashes.txt) · [Checksums](SHA256SUMS)

Download the Solo file and open it with a WebGL 2 browser. If local file URLs are blocked, serve this directory over HTTP. The HTML embeds Three.js, the atlas and all geometry. The report works with its companion views directory. The field opens with 100 stationary models. Press Space to pause the simulation, V to alternate P02 and P03, and N for Environment. The keyboard shortcuts 1, 2 and 3 switch geometry tiers. Original unbatched and batched views are still available. Environment retains both libraries, narrow and expanded forms, source geometry, independent shadows, tint, density, seed and proportions.

## Visual review

| P02 published | P03 candidate |
|---|---|
| ![C02 field](views/p02-field.png) | ![P03 field](views/p03-field.png) |
| ![C02 earth](views/p02-track.png) | ![P03 earth](views/p03-track.png) |
| ![C02 junction](views/p02-crossing.png) | ![P03 junction](views/p03-crossing.png) |
| ![C02 rise](views/p02-rise.png) | ![P03 rise](views/p03-rise.png) |
| ![C02 cliff](views/p02-cliff.png) | ![P03 cliff](views/p03-cliff.png) |
| ![C02 corner](views/p02-ledge.png) | ![P03 corner](views/p03-ledge.png) |
| ![C02 expanded](views/p02-reverse.png) | ![P03 softer crown](views/p03-reverse.png) |
| ![C02 reduced](views/p02-reduced.png) | ![P03 reduced](views/p03-reduced.png) |
| ![C02 battle](views/p02-battle.png) | ![P03 battle](views/p03-battle.png) |

[Local oak](views/local-woods.png) · [Expanded Meshy](views/p02-woods.png) · [P03 correction](views/p03-woods.png) · [Local reverse](views/local-reverse.png) · [UI at 390 px](views/mobile-layout.png)

The matched renders use two independent HTML files and identical camera rigs, framebuffer sizes, army states and placement matrices. Seed 12 and Medium geometry are fixed. See [scene digests](scenes.json). The atlas adds worn tracks and irregular broad paving. Its larger gaps repeat along the route. The adaptive cliff shoulders soften the outline, with occasional angular spurs and jagged shadow edges. Tree crowns use the original trunk and two separately tapered foliage components. Medium depth changes from 2.44813 to 2.00024 tiles. The local tree remains available. Imported Source geometry uses the full C02 meshes.

## Runtime cost

| Workload | Shadows | P02 ms | P03 ms | P03 FPS | Calls, both | P02 tris | P03 tris |
|---|---|---|---|---|---|---|---|
| 0 idle | on | 191.3 | 205.3 | 4.87 | 34 | 89,000 | 90,680 |
| 0 idle | off | 123.0 | 116.7 | 8.57 | 12 | 43,764 | 44,184 |
| 100 idle | on | 467.8 | 480.1 | 2.08 | 371.88 | 300,586.5 | 302,136.5 |
| 100 idle | off | 308.8 | 317.9 | 3.15 | 288.88 | 165,222.5 | 165,642.5 |
| 200 march | on | 669.3 | 724.1 | 1.38 | 749.62 | 511,552 | 512,574 |
| 200 march | off | 567.8 | 491.4 | 2.03 | 585.62 | 286,612 | 287,032 |
| 200 combat | on | 710.5 | 713.5 | 1.40 | 756.12 | 512,738 | 514,288 |
| 200 combat | off | 505.0 | 507.1 | 1.97 | 606.12 | 287,086 | 287,506 |

Compared with the published C02, earth and paving each add zero draws and zero triangles. The five outcrops add 420 unique triangles, 45,360 bytes of geometry, and up to 1,680 additional rendered triangles across passes. All 40 samples use 155 props, five color draws, and 41,840 prop triangles at Medium. One ground texture at 2,208 × 1,632 still uses approximately 18.33 MiB including mipmaps. The 512 × 512 brush sheet stays off the GPU material. The CPU map copy is transient. Corrected variants add 125,388 bytes of runtime geometry buffers. Cold terrain build times were 54.6 / 116.3 / 110.4 / 25.1 / 157.2 ms for C02, earth only, paving only, cliffs only and combined. PNG decode and first GPU upload are outside the terrain timer.

Measurements use Playwright 1.62.1, headless Chromium 156, SwiftShader, 720 × 450, DPR 1 and a 1/30 s step. Advance 30 steps or 300 for combat. Warm three frames and measure eight, including blocking pixel readback. Counts are means including shadow passes. See [raw records](matrix.jsonl) and [isolated repeat](recheck.json). The stone-only combat sample without shadows averaged 865 ms while other work ran on the host. A separate stone / C02 / C02 / stone repeat averaged 500 ms for stone and 494 ms for C02. The original 865 ms entry is retained in the table and raw results. No physical GPU, phone or long-run throughput claim follows from these short samples.

## Integration checks

Tier 3 detached presentation work. The frozen engine and battle loop, placement coordinates and P02 libraries are unchanged. [Checks](checks.json) cover all 391 cell values, 40 blocked centers, route and targeting behavior, 64 comparison combinations, 30 s of marching and 180 s of combat at 200 models. Recorded movement and combat digests matched the exact C02, including 1,770 / 360 / 7,317 attack events. No HP loss or casualties occurred. Four 16-switch cycles ended at 194 geometries, two textures, 19 programs and four visible materials each. Post-collection JS heap ranged from 10.66 to 10.68 MB. Backing storage stayed constant. This bounds the observed run only. [Mesh and pan sampling](surface.json) found no above-ground holes or extensions beyond the blocked shapes. Light changes along slab edges were larger than in dirt. [Live controls](live.json) ran without external requests. [All 18 scoped checks](navigation.txt) passed. Production release verification and physical devices are outside this experiment.

## Identities and recovery

* Isolated branch [`experiment/env-01-road-cliff-p03-c01`](https://github.com/dorgesilas/Veilwards/tree/experiment/env-01-road-cliff-p03-c01)
* C02 source `b31bc80238b04ee951f01d0f73512ff32cab7fd1`
* C02 published parent `222c7b22bf23789095378dcec4695aa66a310d25`
* C02 Solo SHA-256 `b30e20687454eaf1690b5811d6c46236a7f7eb4452efe2ec7c0eed4ad4e55c6f`
* P03 implementation [`069dcf0e105dc6a2eb04ebfe145ff479740e2afb`](https://github.com/dorgesilas/Veilwards/commit/069dcf0e105dc6a2eb04ebfe145ff479740e2afb)
* P03 src tree `b076ba3c207b6fee56878d3bfc6c4a69e2d0f885`
* P03 Solo SHA-256 `1f534b6def25f9e37918207c6127c75d02edb34a9f122cdec54210d91e30bb84` (2,686,214 bytes)

A fresh GitHub clone at the implementation commit reproduced the standalone byte for byte. The subsequent delivery commit adds this folder. Rebuild from the implementation for matching embedded identity. Put the Three.js 0.180.0 npm package in a separate directory. Both pinned modules and the adjacent license are required.

```sh
git clone -b experiment/env-01-road-cliff-p03-c01 --single-branch https://github.com/dorgesilas/Veilwards.git
cd Veilwards
git switch --detach 069dcf0e105dc6a2eb04ebfe145ff479740e2afb
git status --porcelain
python3 tools/build_terrain.py --three-build-dir /path/to/three/build
sha256sum dist/Veilwards_ENV-01-P03-C01_Solo.html
git status --porcelain
```

## Asset preparation

The build reads checked-in derivatives. To reproduce them, use the same Chromium and Playwright for the atlas, or keep the checked-in PNG across browser versions. The procedural pigment, seams, paving and wear recipe is [atlas.part](../../src/experiments/terrain/atlas.part). The [road sampler](../../src/experiments/terrain/roads.part) maps repeated strips by arc length onto the existing field canvas. [Outcrop generation](../../src/experiments/terrain/outcrop.part) shares rim columns within each footprint. [Tree preparation](../../tools/refine_crowns.py) reads the C02 derivative hashes and writes separate GLBs. The corrected full-detail reference is for offline inspection. No owner originals need reprocessing. Tree preparation was checked with Python 3.12, NumPy 2.3.5 and SciPy 1.17.0.

```sh
node tools/paint_roads.cjs
python3 tools/refine_crowns.py
git status --porcelain
```

Run checks from a checkout of the published delivery with Node 24 and Playwright, using CHROMIUM to override /usr/bin/chromium. Store new evidence outside the checkout.

```sh
P02=experimental-delivery/env-01-p02-c02/Veilwards_ENV-01-P02-C02_Solo.html
D=experimental-delivery/env-01-p03-c01
P03=$D/Veilwards_ENV-01-P03-C01_Solo.html
node "$D/profile.cjs" "$P02" "$P03" > ../profile.jsonl
node "$D/recheck.cjs" "$P02" "$P03" > ../repeat.json
node "$D/verify.cjs" "$P02" "$P03" ../evidence
node "$D/surface.cjs" "$P03" > ../surface.json
node --test tests/navigation-occupancy.test.mjs tests/combined-anim-nav-campaign.test.mjs
node --test --test-name-pattern='pathfinder avoids blocked terrain' tests/regression.test.mjs
```

This candidate is for owner review only. No production integration or release.
