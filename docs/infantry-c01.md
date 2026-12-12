# P-VIS-02-P01-C01 · Infantry review build

The experimental builder uses the exact INT-NAV-01-C01 engine. Its parent is `9fe67ebcac4db05f931b13b3433c0988d2d8976b`, with source tree `542c451773b8e002089c3cc347b7d170a481160f`. Protocol 438 and wire v10 remain unchanged. Only the dedicated Solo builder inserts the presentation hooks. Neither the standard build nor any published game uses them.

## Reproduce

Use Python 3.12, NumPy 2.3.5 and Pillow 13.0.0 for rebaking. The checked-in texture-free data is sufficient to build the playable. Keep the original Meshy GLB with the owner. Its name may contain a download suffix. The reader verifies bytes and digest before conversion.

```sh
python3 -B -m unittest discover -s tests -p 'test_prepare_soldier.py'
python3 tools/bake_infantry.py /path/to/Meshy_AI_medieval_infantry_soldier_3d_20261212_texture.glb
git diff --exit-code -- src/experiments/infantry
# Use Three.js 0.180.0 from npm. The builder checks both module hashes.
python3 tools/build_infantry.py /path/to/node_modules/three/build
# Playwright Core and Chromium with WebGL 2. Set CHROMIUM_PATH if needed.
node tools/infantry_review.cjs review
node tools/infantry_review.cjs bench
node tools/infantry_review.cjs motion
```

Check the printed HTML digest and the BENCHMARK_BUILD identity from a clean checkout. The in-memory Playwright fixture substitutes a fixed clock for scheduling, uses the existing update and render paths, and records renderer counters. Its diagnostic probes and reduced 512 shadow map are absent from the shipped HTML. The normal graphics options remain available.

## Preparation decisions

The reader and synthetic tests come from `ec54e1da592833ac8d499f6f5574bd23d3b6e60a`. The dedicated recipe uses the two disconnected shoulder islands and the closed connected body. It follows the original edge rings at the shoulder and just below the hem. It keeps the tunic and shoulder panels on the torso. No hem alteration or decimation was needed. Both sides of each joint get a tapered overlap and end cap. The script validates opposite edges in position space at 1e-5 precision. UV splits remain wherever colors, roles or normals differ.

Positions are normalized to a unit crown above the sole, Y up, Z forward and negative X on the character's right. The torso translates with breathing and hinges around hip height. Shoulder and leg swings read the accepted local phase, gait and attack gesture. The lowest rotated sole sets a cosmetic height offset at the existing station. This is rigid foot placement, with no inverse kinematics. The model uses the ordinary .515 scale. The enlarged center member of a Regiment (slot zero) stays on the original path, as do Heroes, Lone Heroes, Backup Archers, non-Infantry classes and enemies.

The approved handle concealed the original right hand. The recipe expands only mitt vertices and their common cuff, with inverse-scaled normals. Right XYZ factors are 1.85, 1.40, 1.75 and left factors 1.18, 1.15, 1.18. The right hand socket in the manifest is in arm-local coordinates. The existing refined sword origin and the lance's local .485 height meet the transformed socket. Legacy Showcase swords use their existing .655 handle center. Class-specific angles are cosmetic. All equipment geometry and palette definitions remain separate.

## Color and renderer contract

The recipe lists the section, role and shade for every original face. Four interior texture probes produce median linear RGB. Neutral luminance ratios are clamped to 0.70–1.25 and rounded to .05 steps for recolorable regions. Fixed RGB rounds to .005 steps. The original image and UVs are absent from the runtime asset.

| Region | Behavior |
| --- | --- |
| Tunic and sleeves | Main uniform, dark trim and light shoulder shades use the existing per-archetype HSL resolver. Painted shading uses the existing four sun bands on transformed normals. Matte cloth uses Lambert lighting. |
| Head | Exposed head treatment, face kept blank. |
| Mitts | Main and dark mitt channels with fallback to the head palette. |
| Helmet | No new headwear. Override remains available on original figures. |
| Belt, trousers, boots | Fixed sampled RGB. No full-body multiplier. |
| Remote preview | Existing team tint and viewer-local palette rules, simulated by squad ID only during preview. |
| Equipment | Existing original, legacy and global palettes. The lab forwards the first weapon edit through setRenderWeaponPalette so lazy slots exist before painting. |

Five shared indexed geometries use one region byte per record and a seven-color material palette per visible style. Each style batches by section. Only torso and legs cast directional shadows. Outline submission reuses the same section transforms and geometry. The shader computes paint per transformed vertex to avoid generating a geometry copy for every heading. The C02 Campaign reference changed overlay input gates, battle identity, rings and route feedback. Those changes were inspected only. No campaign, simulation, network, enemy or controller edits were imported.
