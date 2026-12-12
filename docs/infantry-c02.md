# P-VIS-02-P01-C02 · Figurine review

Isolated Solo experiment based on C01 implementation 7f61f6aa17b7567e6ae26b1c08303dd7705f2fce. The shared engine, C01 prepared data, protocol 438 and wire v10 stay unchanged. Use that parent for the historical [C01 builder](infantry-c01.md).

## Inspect

The standalone opens in Training. Pick Original, C01 or C02. Tactical restores the normal camera. Body scale is local to C02, with 106%, provisional 114% and 122%. The side panel also provides Lineup, March, Melee and Terrain. These drills replace the field. Front, Side and Rear replace it with a motionless pair on an empty Training field. Vanguard and Lancer center each example. The pair uses the ordinary Soldier render path without spawning units. Close-up restores both figures. Tactical returns the pair to a live lineup.

The selector also works in Visual Showcase with the existing Color Suite. Use the ordinary regiment channels for the infantry body and equipment. The blue source texture contributes luminance. The color comes from the selected palette or ownership tint. The prepared geometry has neither UVs nor images. This model has no helmet region. Leaders, Heroes, backups, enemies and other classes retain their existing presentation.

## Reproduce

The checked-in prepared data suffices for building. The optional offline bake uses the unchanged owner GLB, Python 3.12, NumPy 2.3.5 and Pillow 13.0.0. The dedicated builder verifies Three.js 0.180.0 module hashes. Use a clean checkout to embed the correct commit and runtime tree.

```sh
python3 tools/bake_figurine.py /path/to/Meshy_AI_medieval_infantry_lowpoly_3d_20261212_texture.glb
git diff --exit-code -- src/experiments/infantry
python3 tools/build_infantry.py /path/to/node_modules/three/build
# With playwright-core and Chromium. Set CHROMIUM_PATH if necessary.
node tools/infantry_review.cjs measure
node tools/infantry_review.cjs review
node tools/infantry_review.cjs bench
node tools/infantry_review.cjs motion
```

## Geometry and animation

The C02 folder contains the recipe, manifest, prepared data and pose. Ground at the lowest boot, Y up, Z forward. The four welded islands comprise the upper body with sleeves, buckle and two intact legs. Separate the sleeves at six-edge rings. Add opposing tapered closures only at the shoulders. Preserve all 608 faces and add 72 closure faces. Reuse C01 texture sampling, indexed weld and edge checks. There is no mitt enlargement, tunic cut or leg reconstruction.

The existing .515 equipment scale is independent of the body multiplier. The bind-space shoulder-to-hand angle is approximately 30° from vertical. Rest rolls of −.254 rad on the free side and +.237 on the held side close it to about 16° and 17° in the frontal plane before pitch. Each shoulder moves .012 outward in normalized body units for belt clearance. Free pitch is −.077, Vanguard −.45 and Lancer −.39. The existing sword uses roll −.99 and yaw 1.20. The lance tilts .055 from vertical with its .355 landmark on the palm. Both attach to the transformed arm-local grip. Gesture recovery follows the existing signed swing. At full gait the legs alternate by up to .365 radians, free arm by .31 and bearing arm by .087. The hip-relative torso lean adds .056 at full gait. The lowest transformed sole follows the existing station. No extra state advances or controls a Soldier.

## Evidence

The Playwright driver uses an in-memory copy with a fixed 60 Hz clock. The measure mode collects actual transforms and rasterizes body then equipment using a 600-sample-per-world-unit orthographic depth buffer at default yaw, elevation and span. Areas are equivalent pixels at 720 px height, without shadows, banners, outlines, other figures or antialiasing. Head includes any helmet. The station list records squad, slot, X and Z. Each transition row records tick, gait, swing, heading, leg pitch, held pitch and free pitch for slot 1 of the first squad. Review mode checks submitted sockets, soles and presentation controls. Bench samples four warmups and 24 measured frames per variant and drill with a 512 square shadow map. Motion outputs frames at five ticks per sample. These probes are absent from the standalone.
