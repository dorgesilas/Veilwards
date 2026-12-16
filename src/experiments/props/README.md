# Veilwards · Field library
## PROP-01-P01-C01 · Experimental review

Open `Veilwards_PROP-01-P01-C01_Solo.html` in a WebGL 2 browser. The file embeds the models, Three.js, styles and scripts. If local files are disabled, serve the extracted directory with `python3 -m http.server 8765 --bind 127.0.0.1` and open the HTML from localhost. No backend or internet connection is needed for review.

Pick an item in **Library**. Drag to orbit, pinch or scroll to zoom, and use arrows to change items. **Close** restores framing. **RTS** sets the ENV orthographic span of 16.6 tiles, camera elevation atan(17 / hypot(16,20)) and yaw atan2(16,20). **Reverse** turns 180°. **Compare** offers three geometry tiers, three palettes or two placements. **Stress** uses a fixed grid for matched measurements. **Settings** opens the controls on narrow screens. Every control is local. Amber outlines are proposed solids, blue boxes are the selected mesh bounds. Yaw inspection orbits the camera. The slope check rotates the entire display by 5°.

### Build and check

Use Node 24 and npm. Work from this README's source directory (`source/` inside the transfer ZIP or `src/experiments/props/` in Git). Use fresh output folders. The lockfile pins Three r180, glTF Validator, esbuild and Playwright. Install once before taking the build machine offline. Building and replacing models then use only local files.

```sh
npm ci
node build.cjs ./out
node check.cjs ./checks
CHROMIUM=/usr/bin/chromium node review.cjs ./checks ./screens
CHROMIUM=/usr/bin/chromium node review.cjs ./checks ./timings bench
```

The Git build reads the authorized ENV kit and exact, unedited soldier geometry and pose functions at build time. The portable build uses the extracted data in `source/references.json` instead. The figure is the standard healer at rest with the original 0.515 scale, default materials and no outline. The optional watchtower uses the source kit's medium foot, one floor and lookout with 0.78 uniform scale. The lightweight display stand, lighting and grass are local. This is an independent Three.js inspection surface. It does not run the game.

### Registry v1

1. Resolve `manifest.assets[id]`. Keys are stable within this proposed revision. Each record declares a role, category, revision, source path and SHA-256, variant, material, anchors, passability, visibility, effect and shadows. File paths are relative to the package root. Apply the registry's units, axes, origin, scale, rotation, palette and encoding to all entries.
2. Map a tier through `tiers[tier]` on the asset, then select that key in its `geometry`. Equal keys share the exact GLB. Each record includes bytes, SHA-256, vertex, triangle, material and primitive counts, pigment slots and bounds. Group draws by geometry key and material. Instances share a geometry buffer. A model definition does not imply a draw call per placement.
3. `bounds` is [minimum XYZ, maximum XYZ] in tiles. Per-asset bounds cover all static tiers. `dimensions` is XYZ size, `visual` the conservative XZ projection. Effects are excluded. A footprint is an array of local [xmin,zmin,xmax,zmax] rectangles, empty for passable props. Keep it unchanged at every quality. Transform its corners and anchors by the same uniform scale, positive Y yaw in degrees and translation as the model. Never infer collision from a mesh. Root is [0,0,0] with local minimum Y zero. Fence and stake sockets join end to end.
4. The GLB has one nonindexed triangle list, flat normals and normalized linear RGBA8 colors baked from Vale. No images. `pigments.json` maps geometry keys to one pigment and one effect code per triangle in stored order. Codes 0, 1, 2 and 3 mean static, horizontal cloth, flame and hanging cloth. Smoke is viewer-only. The viewer uses full precision linear palette colors. It selects colors by a per-instance palette index with one shared material. Only accent slot 13 changes team-like trim. The three full palettes are ENV regional samples. Identity and ownership stay separate.
5. Reuse the geometry and palette keys. Keep `mustShow` models visible, including when density drops. Low detail disables motion and smoke. Static flame and cloth remain. Ground shadows are projected batches without a shadow map. Bounds overlays use separate lines and should be off for timing. The model files contain static geometry only.

### Offline crate replacement

Open `example/banded-crate.glb` in a DCC application or author a new crate. The included independent example is built from six indexed boxes by Three's GLTFExporter in `example.cjs`. It uses a different topology and material layout from the procedural crate. No paid service or runtime importer is involved.

* In exported glTF coordinates use +Y up, +Z front, X and Z from −0.2 to +0.2, Y from 0 to 0.34. Apply transforms, bake all vertex positions, triangulate and orient outward. Use the DCC's Y-up conversion. Keep an identity node hierarchy and one scene. Export a binary glTF 2.0 file with tightly packed float32 positions, optional normals and optional unsigned indices. Omit UVs, textures, vertex colors, compression, skins, animation and extensions. Keep the example within 5,000 triangles.
* Reuse the example's named opaque single-sided matte materials or exact pigment names in `manifest.json`. Use linear equivalents of the Vale hex colors, metallic 0 and roughness 1. Apply scale and rotation before export. Remove even identity transform properties if the exporter writes them. A DCC that emits extra attributes or changes material names may need an offline cleanup step.
* Run `node build.cjs ./custom ../example/banded-crate.glb` from the portable source folder, or give your own path. In Git use `node build.cjs ./custom ./out/example/banded-crate.glb` after the normal build. The importer validates, expands indexed faces, maps exact pigments and rebuilds flat normals. Scale, orientation transforms, unsupported materials and envelope mismatches fail the build. The tolerance is 0.00001 tile per bound. The lowest face is snapped to zero for sub-microtile roundoff.
* Open the rebuilt HTML, select **Supply crate → Compare → Two placements**. Confirm the banded model at both angles. All three tiers point to the same replacement file. Manually inspect facing and winding. A baked 180° rotation of a symmetric shape cannot be detected by bounds alone. This example authorizes no replacement in an accepted package. Other roles need an explicit adapter and envelope check.

### Attribution and scope

Original procedural props for Veilwards. Existing soldier geometry, kit modules and the first eleven color slots derive from dorgesilas/Veilwards at the commit recorded in the manifest. Project rights remain with their holders. No third-party art was imported. See THREE-LICENSE.txt for the embedded Three.js MIT notice. Development dependencies retain their respective licenses. No permission for redistribution outside the project is implied. Campaign compatibility, composition, navigation, owner acceptance and release remain separate.
