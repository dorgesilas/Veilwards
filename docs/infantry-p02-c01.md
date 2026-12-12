# P-VIS-02-P02-C01 · Equipped Infantry

Tier 3 experimental Solo presentation. Parent f7a681a381211eade54a3e9b2a492bec2ceb2c02, C02 src e7d1ff95b341e2ec09b35ff7f69e1bb13446d9b6. Accept for review when the extended uniform, class helmets and corrected equipment work across ANIM-01 gestures, scales and Color Suite, with the original modes available and no shared engine change. Historical [C02 instructions](infantry-c02.md) describe the base preparation and the builder at the parent revision.

## Reproduction

Use Python 3.12 for the deterministic equipment generator. It reads the pinned prepared C02 body. The owner GLB and image processing dependencies are unnecessary for P02. The dedicated builder checks the base, equipment and Three.js 0.180.0 hashes. Use a clean checkout, Node with three and playwright-core on its search path, and Chromium with WebGL 2. Set CHROMIUM_PATH if needed.

```sh
python3 tools/prepare_equipment.py
git diff --exit-code -- src/experiments/infantry
node tools/infantry_fit.cjs
python3 tools/build_infantry.py /path/to/node_modules/three/build
node tools/infantry_smoke.cjs
node tools/infantry_review.cjs measure
node tools/infantry_review.cjs review
node tools/infantry_review.cjs bench
node tools/infantry_review.cjs motion
```

The smoke test uses the regular scheduler with network disabled. Other modes instrument only an in-memory copy. Measure traces include the prior C02 held pitch and the new held pitch as the final column. The fixed pose photos use synthetic inputs to the actual renderer. March, terrain and combat sequences use live controller samples. Bench compares procedural, C02, equipped with headwear off and equipped by class on the existing Vanguard stress scenario. The mixed field and standby pair exercise both helmet types.

## Mesh and rendering

The normalized trouser span from the C02 rim to the top boot ring is about .056. Lower only the ten rim positions by .028. Flatten the diagonal corners to clear the passing boot collar, retaining the original belt, indices, colors, hand and leg records. Rotate affected normals by the change in the local triangle normals. The manifest and sparse edits live under src/experiments/infantry/p02. The fit tool checks swept vertices and edge crossings against horizontal tunic slices, tests crown coverage, and samples flat-ground sole and equipment heights.

Each closed helmet has a ten-sided profile, five rings and two caps in body-local coordinates. The nasal adds a closed tapered block. The original head stays inside. Combine static geometry on demand per hem and helmet choice. The original limbs remain shared. At most five extra torso geometries can be cached. Each style reuses its torso instance buffer when selection changes. The torso casts the same selective shadow and provides the selection mask. Helmet main, dark and light slots use the existing helmet palette, then the head palette and finally tinted authored colors. The matte cloth mask stays on uniform slots.

The unchanged 114% default and 106% and 122% alternatives affect body and headwear. Equipment remains at original scale. The Vanguard palm moves forward to clear the downward blade. Pitch −1.095, yaw .18 and roll −.21 radians at default rest. The 106% preset adds .24 rad of outward clearance. Positive gesture weight blends toward the C02 stroke endpoint. The Lancer retains the C02 upright .055 tilt. The shaft's .322 landmark sits toward the outside of the original mitt. Both offsets are arm-local in equipped.part. No follower, simulation, controller, save or wire fields are added.
