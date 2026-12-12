# Veilwards · ENV-01-P02-C02

[Standalone Solo HTML](Veilwards_ENV-01-P02-C02_Solo.html) · [Checksums](SHA256SUMS) · [Imported asset hashes](../../src/experiments/nature/meshy/manifest.json) · [Local asset hashes](../../src/experiments/nature/library/manifest.json)

Download the HTML and open the saved file in a WebGL 2 browser. Three.js, the scene and all geometry are embedded. This is a detached Solo experiment. All units are invulnerable. The changes do not integrate with a production build or an accepted integration branch.

Open **Environment** with **N**. Rock and tree sources switch independently. **Expanded** is the corrected tree, **Narrow** the original silhouette. Use **1**, **2**, **3** for Low, Medium and High, or **Source geometry** for the full imported triangle counts. Local comparisons and the constructed bushes use High in that mode. **Defaults** restores the environment. **Performance** exposes frame, draw, shadow, terrain, resolution and resource controls. **Unbatched**, **Batched** and **Painted** retain C01's terrain comparisons.

## Visual review

![Default view with 100 models and 155 props](views/overview.png)

| Original narrow canopy | Expanded branches and foliage |
|---|---|
| ![Original, reference](views/narrow.png) | ![Expanded, reference](views/woodland.png) |
| **Reverse view at High** | **Environment controls** |
| ![Reverse woodland view](views/reverse.png) | ![Environment panel](views/panel.png) |
| **Imported rocks and tree at Medium** | **Local studies at the same camera** |
| ![Imported rocks](views/boulders.png) | ![Local rocks](views/local.png) |

The matched reference views show fuller crowns, especially along the former shallow axis. Depth increases from 1.35801 to 2.43188 tiles at the same 2.65-tile height. The reverse angle shows the lower branches and trunk bases. The three rocks read as darker, irregular silhouettes against the cliff faces. Some neighboring crowns overlap at full density. No missing surfaces or detached crowns were apparent in these views. Captures use the clean build at 1280 × 800 with seed 12. The woodland views use camera X 7.45, Z −5.95, span 7.3 and yaw −0.45 or 2.27 radians. The cliff comparison uses X −6.7, Z −4.8, span 7.3 and yaw 1.55.

## Recovery and build identity

| Item | Identity |
|---|---|
| Repository and isolated branch | `dorgesilas/Veilwards` · `experiment/env-01-natural-assets-c02` |
| Verified bundle ref | `refs/heads/experiment/env-01-natural-assets` |
| Bundle prerequisite | `9fe67ebcac4db05f931b13b3433c0988d2d8976b` |
| Recovered C01 | `6b57926ab10a351f6895a0d8a5877b34b595e7d7` |
| C01 tree / src | `2b10f0563838cf4a92a46a4e10aa0bb5239e1c14` / `1264b99e139a1e5cf49c432ae29799213358e471` |
| C02 build commit, direct child of C01 | `b31bc80238b04ee951f01d0f73512ff32cab7fd1` |
| C02 tree / src | `d37843da6cfb39c25a6f75d48785a54a413f5a1a` / `aef3f0c964110b5dbb9e46262cd8ba1618f34744` |
| C01 HTML SHA-256 | `b0d83ef3f0043e0352b06e33971127b7b8b9cbf6ed81757b94a210940c67c33d` |
| C02 HTML SHA-256 | `b30e20687454eaf1690b5811d6c46236a7f7eb4452efe2ec7c0eed4ad4e55c6f` |

Both builds report clean source trees. The C02 artifact is 2,277,607 bytes, up from 1,883,366. A fresh GitHub clone reproduced it byte-for-byte. The later evidence commit contains this directory. To reproduce the embedded revision, use the exact source commit in a clean checkout. The build needs Python 3 and the hash-pinned Three.js 0.180.0 package including its license. All prepared GLBs needed by the builder are tracked.

```sh
git clone -b experiment/env-01-natural-assets-c02 --single-branch https://github.com/dorgesilas/Veilwards.git
cd Veilwards
git switch --detach b31bc80238b04ee951f01d0f73512ff32cab7fd1
npm install --prefix ../env-three --no-save --ignore-scripts three@0.180.0
python3 tools/build_terrain.py --three-build-dir ../env-three/node_modules/three/build
sha256sum dist/Veilwards_ENV-01-P02-C02_Solo.html
```

## Source inputs and compatibility

| Input | SHA-256 |
|---|---|
| ENV-01-P02.bundle | `f8435f2e433dd57a88b52e7cc82bac9191b59821a959c9aae5a5b8dfeb8a1f5b` |
| Veilwards_ENV-01-P02_Source_Assets.zip | `c4371ca1a3ee8e8a0c578446bfd0e6170fd875aa8eb196e9b1d0ff29c139064b` |
| Veilwards_ENV-01-P02-C02_Prepared_Assets.zip | `23bd96e388e618a008f074469ecd02defac06b4f03847032eded7eb675b5802a` |
| Meshy_AI_LowPolyFantasyBoulder_20261212_texture.glb | `55ebe3668919e94ab5b3b4c17b5e41114932d6ef09c38a7ecd0622b677cf322e` |
| Meshy_AI_Volumetric_Low_Poly_Tree_3D_20261212_texture.glb | `f1002bae5526ab8bc8c00c01cbef9583ed8939879668c39a28b79c104eb9ffc3` |
| Meshy_AI_Low_Poly_Bush_MultiView_20261212_texture.glb, excluded | `42997d0787fd52d23232342d4af94c269626d6633ac236ef230ba27538ce7e6a` |
| Imported manifest | `91f8d9af10e36ec277074b95ce282e8d2d73654e25e49010bb2aec946b9c8ca1` |
| Unchanged local manifest | `3012c8a68632cc9f0b3f7d6256e08c15c846a8cd586c02c7e0cfafb9e2765c66` |

The prepared set already separated the 876 source rock faces by connected formation, ordered by source X, baked vertex colors and expanded the tree above the lower trunk. The [adapter](../../tools/import_nature_variants.py) reused those results. The earlier files used RGB and source units. C01's packer reads opaque RGBA with a fixed byte layout and tile scale. The adapter applied C01's grounding and encoding, reducing only inputs above the relevant budget. Missing comparison tiers derive from the corresponding prepared full mesh. No new texture sampling or second canopy deformation was applied.

| Triangles per model | Low | Medium | High | Reference |
|---|---:|---:|---:|---:|
| Rock 1 | 80 | 200 | 394 | 394 |
| Rock 2 | 42 | 80 | 134 | 134 |
| Rock 3 | 80 | 200 | 348 | 348 |
| Expanded tree | 149 | 400 | 999 | 1,016 |
| Narrow tree | 150 | 399 | 999 | 1,016 |
| Constructed bush | 100 | 300 | 800 | High |

[Geometry checks](geometry.json) cover all 20 imported files, their hashes, triangle budgets, grounded pivots, connected components, opaque flat colors and absence of images. Each rock has one connected component. Both tree forms preserve three components at every tier. The lowest quarter tile of the reference tree matches the original positions. [The synthetic pipeline test](import-test.txt) ran separately. Its fixture identities do not describe the supplied assets.

## Performance and stability

[Raw C01 matrix](matrix-c01.jsonl) · [Raw C02 matrix](matrix-c02.jsonl) · [Browser checks](verify-c02.json)

Chromium 156 with SwiftShader, 800 × 500, device scale 1, fixed 1/30 s simulation steps, three rendered warmups and eight measured frames per row. Times include a synchronous one-pixel readback. Software rendering and shared-host variability limit timing comparisons. A separate capture overlapped part of the C01 run. These short samples cannot establish hardware frame rates or a speedup.

| Painted, all props, shadows on | C01 mean ms | C02 mean ms |
|---|---:|---:|
| Empty field, medium | 137.6 | 138.5 |
| 100 stationary, medium | 267.4 | 260.2 |
| 100 moving, medium | 265.9 | 266.2 |
| 200 combat, low | 377.2 | 350.8 |
| 200 combat, medium | 415.5 | 423.1 |
| 200 combat, high | 476.0 | 461.4 |
| 200 combat, reference | — | 444.4 |

The default 155 props comprise 28 trees, 53 rocks and 74 bushes. Five instanced draws cover them per pass. At full density, Low / Medium / High prop triangles changed from 15,942 / 42,062 / 102,770 to 15,128 / 41,840 / 102,592. Reference uses 103,068. Medium at 50% density has 78 props and 21,740 triangles. The unchanged bush contributes 22,200 triangles at full Medium.

Keeping both libraries available raises decoded geometry buffers from 480,168 to 1,092,690 bytes. Single-run prop initialization was 35.0 vs 78.1 ms. Over 1,200 CPU quality changes and 24 rendered quality switches the instance transforms stayed fixed. After warmup and another 36 rendered mixed changes, C02 held at 203 geometries, two textures, 16 programs, four visible materials and 606 scene nodes. Uncollected JS heap grew about 2.8 MB in both runs. In a separate four-cycle check with forced collection every 24 changes, used heap went from 9,670,800 to 9,701,576 bytes. Backing storage stayed at 6,801,676 bytes. These checks cover repeated switching, with no long-duration soak.

## Behavior checks

- All 28 common scenarios matched C01 on simulation digest, hit counts, instance counts, proximity, draws, shadows and texture counts. C02 added two reference rows. Engine, terrain, battle, viewer and local library files are unchanged.
- The [browser check](verify.cjs) matched all nine C01 local-study framebuffer hashes, covering three terrain modes and three geometry tiers. All 32 source, crown and quality combinations selected the intended buffers without transform uploads. Density, dimensions, palette, seed and reset passed.
- At 50, 100 and 200 models, each 12-second simulated combat run registered hits while all 18, 36 and 72 simulation units retained full locked health and squad counts. The live panel reported 720 × 450 at reduced resolution with zero shadow draws when disabled.
- Chromium loaded the single HTML from an intercepted document with no additional network requests or browser errors. The normal animation loop and deterministic test mode were both exercised. Direct opening through the device's file manager and hardware GPU performance remain untested.
- To rerun, use each revision's [matrix runner](../../tools/nature_matrix.cjs) with its Solo URL, JSONL output path and 8 frames. Run `node verify.cjs <C01.html> <C02.html>` from this directory with Playwright and Chromium, and `python3 geometry.py` with NumPy and SciPy. The checks target this laboratory. No release, live multiplayer or production validation is implied.
