# Veilwards · P-VIS-02-P01-C01 · Independent asset preparation

**Blocked before Soldier conversion and runtime implementation.** This orphan branch contains only offline tooling and synthetic checks. It has no game parent or runtime tree. Keep it separate from production. Once the source is authorized, start the runtime branch at that exact commit and copy the reviewed tools selectively.

## Source and asset status

- Central Management's explicit C01 baseline is outstanding. The historical integration commit `9fe67ebcac4db05f931b13b3433c0988d2d8976b` resolves to `src` tree `542c451773b8e002089c3cc347b7d170a481160f` as expected. A later descendant on `feature/cam-route-01-expedition-branching`, `a07c118d46bd81a7a70a0b14b8a1b4f84dcd0069`, has `src` tree `e760e588a0c1e6b330b04f543de01b65fca63764` and changes the world renderer. Neither is selected.
- Expected original `Meshy_AI_medieval_infantry_soldier_3d_20261212_texture.glb`, 2,075,244 bytes, SHA-256 `279307f8f920986f56c433900f7d7e7429468bfa6419be85da2848c1f01a1110`. These values and the 464 vertices and 564 triangles come from the assignment. No original was available for verification.
- Reviewed the historical AGENTS.md, development tiers, contracts map, appearance and rendering paths, and EN-VIS-01 at `ea294180f8c1d72a1840f66da04243eea1ff74a5`. Its importer already requires rigid nodes and vertex colors and rejects images. Reuse the axis convention, section order, pivot-relative data, sole samples and exact vertex splits. The frozen implementation remains untouched.

## Reproducible inspection

Tested with Python 3.12.14, NumPy 2.3.5 and Pillow 13.0.0. The script reads the original and only creates fresh output directories.

```sh
python3 -B -m unittest discover -s tests -v
asset=Meshy_AI_medieval_infantry_soldier_3d_20261212_texture.glb
python3 tools/prepare_soldier.py "$asset" inspection
cp inspection/recipe.json reviewed.json
# Complete reviewed.json from geometric and color inspection before baking.
python3 tools/prepare_soldier.py "$asset" bake --recipe reviewed.json
```

The first run checks the file identity, GLB chunks, mesh counts, attributes and material. It currently expects one triangle primitive, embedded PNG base color, TEXCOORD_0, ordinary transforms and uncompressed accessors. Confirm these assumptions on receipt. A rejected format requires review of the reader. Keep the original unchanged.

The inventory lists scene-space vertices and zero-based triangle IDs in source order. Adjacency uses coincident positions to cross UV seams. Each face has median linear RGB from four interior samples and the largest within-face channel spread. Inspect high-spread faces for boundaries across cloth and accessories. A single triangle cannot carry two distinct roles in this draft.

In the recipe, supply orthogonal unit vectors for up and forward in scene coordinates. Place groundOrigin beneath the body center at sole level. Enter all five pivots and rightHandGrip in that same space. Give each source triangle a three-entry label, for example `["body","uniform","main"]`. Inspect the skirt from both sides before assigning thigh faces. No automatic anatomical thresholds are assumed.

The bake converts to unit crown height, +X character left, +Y up, +Z forward. Positions, sole samples below 7.5% of height and the right-hand point are relative to their section pivots. Each part has indices and records ordered as XYZ, normal XYZ, RGB, role ID, shade ID. IDs index the included arrays. Normals follow the inverse-transpose transform, with flat face normals when absent. Exact float32 records share indices inside one section. This intermediate retains every face and adds no caps or overlap. Review each edge pair in joint-review.json under motion, inspect original open edges separately, and record any seam repairs, tunic edits and final triangle deltas before runtime use. The manifest hashes the source, script, input recipe when supplied, and generated files.

## Proposed appearance mapping

| Label | Intended resolver and review |
| --- | --- |
| uniform | Keep tunic and sleeves broadly recolorable. Resolve main, dark and light through the existing archetype palette. Preserve original colors, cloth mode, flash and viewer-relative ownership rules. |
| head | Exposed skin uses the existing exposed channel. Keep the face featureless. |
| mitts | Use the override where active, otherwise the head palette. |
| helmet | Reserved for existing helmet overrides, with head fallback. Leave inactive without headwear. |
| fixed | Preserve authored linear RGB on boots, belt and unrelated details. |
| Equipment | Reuse separate Vanguard and Lancer equipment and existing legacy and global palette paths. Both use the same Infantry body. The grip is a local landmark only. Class-specific alignment remains uncalibrated. |

For recolorable faces the intermediate replaces hue with a neutral luminance ratio relative to the median for each role and shade, clamped to 0.70–1.25. These provisional limits require visual inspection. Fixed colors retain their sampled RGB. Keep labels separate from saved Color Suite data. Compare shared section buffers and palette updates with the existing multi-region equipment path. Verify that both ownership and local presets remain legible without tinting the entire figure.

## Verification boundary

Seven synthetic tests pass on a six-triangle strip. They cover byte and hash rejection, damaged inputs, UV-seam adjacency, transforms, normalized geometry, winding reconstruction, sole and grip coordinates, color boundaries, section labels, output hashes and overwrite prevention. The writer test substitutes synthetic identities only inside the test process.

**All assignment section 13 checks remain unrun.** No Soldier preparation, geometry acceptance, model comparison, gameplay, browser or performance result is implied. No build, footage, screenshots or playable are included.

For the authorized Tier 3 experiment, recheck the selected revision's contracts and source map. Use the existing Training Ground or Showcase. Preserve the viewer-local controller, original officer and Hero paths, standards, HP, masks, selective shadows and gameplay. Compare both models on identical seeded moving and fighting workloads, holding camera, resolution, graphics settings, roster, simulation ticks and warmup constant. Record renderer and device, geometry counts and bytes, active and allocated instance bytes, calls and batches by pass, controller time, frame percentiles and any measurable shadow cost. Report software, hardware and physical mobile evidence separately. Verify the final artifact against the committed source and runtime tree before review.
