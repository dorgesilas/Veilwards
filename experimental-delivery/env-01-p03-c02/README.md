# Veilwards · ENV-01-P03-C02

[Standalone Solo](Veilwards_ENV-01-P03-C02_Solo.html) · [Interactive comparison](index.html) · [Atlas](road-atlas.png) · [Verification](comparisons.json)

The detached correction reduces dirt streaks and grit, expands 12 paving courses into eight broader courses and lightens the mortar. The outer 34 columns of each side of each strip and the binary alpha silhouette match C01. This candidate keeps the P02/P03 comparison in Solo. Open index.html with its views directory for the C01/C02 slider.

| P03 C01 | P03 C02 |
|---|---|
| ![Original](views/c01-field.png) | ![Corrected](views/c02-field.png) |
| ![Dirt](views/c01-fork.png) | ![Dirt](views/c02-fork.png) |
| ![Paving](views/c01-junction.png) | ![Paving](views/c02-junction.png) |
| ![Combat](views/c01-battle.png) | ![Combat](views/c02-battle.png) |

All seven matched renders retained the same geometry, triangles, draws, textures, unit-state and placement digests. The full field with no armies measured 34 calls and 90,680 submitted triangles in both builds. The 200-model combat capture measured 718 calls and 513,592 triangles after 6 simulated seconds. Chromium 156, SwiftShader, 1280 × 800 and seed 12. See [surface samples](surface.json), [live controls](live.json) and [18 scoped checks](navigation.txt). Software rendering only. No production changes.

## Recovery

* [Experimental branch](https://github.com/dorgesilas/Veilwards/tree/experiment/env-01-road-cliff-p03-c02)
* Published C01 parent `0e38a66f8f864bc7660263e90361fed3f0486eaa`
* [C02 implementation](https://github.com/dorgesilas/Veilwards/commit/fe2b34f8f82cf2c287b50b837c7271687cc75eb3) `fe2b34f8f82cf2c287b50b837c7271687cc75eb3`
* C02 Solo SHA-256 `7c710c8629f866411a68f6f58f80c7b7da3a887d8ce5e5fe3a160cb10e50f4ee`
* C02 atlas SHA-256 `b047f4ac72744887f041c9a384cea6835b467e2af853c62ff6ee5025c6f5b95f`

Build at the clean implementation commit to reproduce the embedded identity. Use the Three.js 0.180.0 npm distribution with its license. The subsequent delivery commit adds review files. The atlas is checked in. Optional regeneration uses tools/paint_roads.cjs, Playwright 1.62.1 and Chromium 156.0.8078.79 with the [source recipe](atlas.part). Independent random sequence checkpoints retain the C01 banks and shoulders.

```sh
git switch --detach fe2b34f8f82cf2c287b50b837c7271687cc75eb3
python3 tools/build_terrain.py --three-build-dir /path/to/three/build
sha256sum dist/Veilwards_ENV-01-P03-C02_Solo.html
```

From the delivery checkout, run the matched captures in a separate output directory.

```sh
D=experimental-delivery/env-01-p03-c02
B=experimental-delivery/env-01-p03-c01
node "$D/compare.cjs" "$B"/Veilwards_ENV-01-P03-C01_Solo.html "$D"/Veilwards_ENV-01-P03-C02_Solo.html ../comparison
node "$B/surface.cjs" "$D"/Veilwards_ENV-01-P03-C02_Solo.html
```
