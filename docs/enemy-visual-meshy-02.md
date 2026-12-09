# Enemy Visual Laboratory · MESHY-02

The experiment starts from [MESHY-01 source](https://github.com/dorgesilas/Veilwards/commit/8128bb42f9d70d5cc44a984e72f2477ec479e8c7). The [MESHY-01 delivery branch](https://github.com/dorgesilas/Veilwards/tree/delivery/en-vis-01-meshy-01) remains a recoverable checkpoint.

## Using the laboratory

- Open the standalone Solo HTML in a WebGL-capable browser. The build packages its renderer and models and opens directly into Training Ground.
- Use **Swift model** and **Wisp model** to switch between Meshy and C02 procedural on the current field. Both default to Meshy. **Redesigned · Individual** is Full. **Redesigned · Basic** and **Original** remain available. Original uses the archival presentation. Brute uses the C02 mesh in both redesigned modes.
- Open **Scale calibration**, then choose **Load scale lineup**. This replaces the field with ordinary allied soldier, allied hero, Swift, Wisp and Brute arranged across one flat row. The two allied references use the regular vanguard renderer. They are display figures.
- Use the sliders to adjust redesigned enemy crown heights from 60% to 220% of ordinary allied crown height. **Experimental** restores 110% / 150% / 180%. **Previous sizes** restores 90% / 120% / 150%. Each preset keeps the current model selections. Scales also apply elsewhere in Training Ground. Changes reset when the page reloads.
- Use **Close-up** and **Set health** to inspect motion or preview a casualty. **Invincible testing** protects both sides from regular combat damage. With enemy aggression off, an enemy retaliates against a recent attacker in reach.

## Scale basis and spacing

The ordinary allied soldier renderer scales its body by 0.515. The head crown is 0.49955 world units high and the equipped helmet reaches approximately 0.58556. The former Wisp target of 0.59946 measured to the imported crown leaves only 0.01391 world units between the Wisp crown and the equipped soldier helmet. Swift and Wisp have horns that extend past the crown. The lineup shows all equipment and horns alongside the allied hero at the same terrain elevation and camera depth.

| Archetype | Previous target crown | Experimental target crown | Models at full health |
| --- | ---: | ---: | ---: |
| Swift | 0.450 | 0.550 | 3 |
| Wisp | 0.599 | 0.749 | 2 |
| Brute | 0.749 | 0.899 | 1 |

Each redesigned model uses a uniform transform for geometry, pivots and fitted equipment. Display stations, turns, attack offsets and collapse offsets follow the size change. The renderer samples terrain at each display station. Simulation footprints, attack range, movement, damage and health are retained.

Spacing is cosmetic. Attack poses, turns, terrain boundaries and adjacent formations can produce silhouette overlap, especially above the suggested starting sizes. Swift uses five rigid pieces with shared matrices and colored geometry, a short arm strike and a sample-based foot-height correction. Limbs have no independent collision or inverse kinematics. Physical mobile acceptance is pending.

## Reusing the import

1. Keep the supplied GLB and matching JSON in the lab asset directory. Check the section map, mesh count, vertex colors, documented +Y up and +Z forward convention, and crown reference. Use the preview to review silhouette and joints.
2. Register the asset in `tools/build_enemy_visual.py`. Use the documented right-hand grip only for models that require a sword. Swift imports 454 triangles and stays unarmed. Wisp keeps its original 740-triangle asset plus the existing 36-triangle sword.
3. The preprocessor expands indexed triangles, converts vertices to crown-normalized pivot space, packs original vertex colors and normals, and records leg samples for the foot-height pass. Runtime geometry creation applies the same baked directional shading and shares one painted material across batches. Asset loading at runtime is unnecessary.
4. Verify all five parts in the same pose and prefab layout where possible. Check front and side silhouettes, turn follow-through, ground contact, attack path, cosmetic casualties, and batch disposal. Use the identical fixed-step workloads to compare submissions, frame-time percentiles, draw calls, triangles and pose/upload CPU cost.

From a clean checkout, use Three.js 0.180.0 from its npm package. The builder verifies the hashes of both renderer modules.

```sh
npm pack three@0.180.0
tar -xzf three-0.180.0.tgz
python3 tools/build_enemy_visual.py --three-build-dir package/build
python3 -m http.server --directory dist 3000
```

With Playwright Core installed and Chromium available, run the checks from another shell. Set `CHROMIUM_PATH` if Chromium is installed outside `/usr/bin/chromium`.

```sh
node tools/meshy_swift_smoke.cjs http://localhost:3000/Veilwards_EN-VIS-01-MESHY-02_Solo.html
node tools/enemy_visual_benchmark.cjs http://localhost:3000/Veilwards_EN-VIS-01-MESHY-02_Solo.html test-results/meshy-02-benchmark.json --compare-models
```
