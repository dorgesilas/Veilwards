# Veilwards Visual Showcase 04

Download the standalone HTML and open it in a current WebGL 2 browser. It embeds Three.js r180. The build and captures identify source commit [`31573902`](https://github.com/dorgesilas/Veilwards/commit/31573902fd8b7ac41684d667b35a2507c4495be9). [Standalone HTML](Veilwards_Visual_Showcase_04.html)

VIS-04 continues from the verified VIS-03 delivery. The [VIS-01](../showcase-delivery/README.md), [VIS-02](../showcase-02-delivery/README.md), and [VIS-03](../showcase-03-delivery/README.md) deliverables are byte-identical. The accepted development branch still points to `d4f94e4869ef0ffbd9f92e23f13652d622703313` and `v4.46` still points to `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347`.

## Weapons and appearance library

The Weapons tab has one family selector and 13 independent global channels. Use a picker, HEX, or HSL for each channel. Restore region returns its authored paint. Original weapon colors is a comparison mode. The Color Suite retains Uniform and Head, helmet and mitts with the five existing archetype targets.

| Family | Channels |
|---|---|
| Lance | Handle along the lower 65% of the shaft, pre-tip along the next 25%, and tip along the final 10% plus the spearhead |
| Sword | Grip, crossguard and pommel, and blade |
| Bow | Body and string. Arrow and quiver retain authored colors in Global mode. |
| Staff | Handle, orb fitting and ornaments, and orb |
| Shield | Outer and inner shield. The Knight's auxiliary weapon retains authored colors in Global mode. |

Presets saves the lineup, world, character palettes, weapon palettes, banners, and animation settings. Save as new creates a named design. Load, Update, Rename, Duplicate, and confirmed Delete operate on the selected design. An imported library merges with existing entries. Case-insensitive name conflicts receive a numbered suffix. Loading an imported design is a separate action.

The live appearance and the named library use browser-local storage when supported. Export a standalone appearance, one named preset, or the full library to keep a portable backup. Camera pose and current movement are outside the appearance schema.

- [Weapons tab](weapons-tab.png) · [Presets tab](presets-tab.png)
- [Example named preset](example-preset.json) · [Example preset library](example-library.json)

## Schema and migration

The data envelopes are `veilwards-appearance`, `veilwards-appearance-preset`, and `veilwards-appearance-library`, each with `schemaVersion: 1`. An appearance contains version information, figure preset and regiment pair, the original-material preview flag, world and banner settings, archetype uniform and head palettes, and a weapon palette. Each edited weapon region stores its HEX and HSL channels and uses `null` for authored paint. A named preset wraps one appearance. A library contains an ordered array of named presets. These files contain declarative values and are independent of GPU buffers, scene objects, or mesh IDs.

The existing VIS-03 appearance file imports all three archetype weapon tritones into the Imported VIS-03 colors mode. This mode renders the original per-archetype colors, shade offsets, and authored fallbacks, including the old treatment of arrow and quiver pieces. The Global and Original weapon modes are explicit choices. The imported tritones remain available when switching modes or exporting again. Their compatibility data is read-only in the editor. Imports validate all entries before applying an appearance or appending a library.

## Matched 200-figure measurements

Each Quick case used a 10-second warmup and 30-second capture in headless Chromium using ANGLE SwiftShader software WebGL 2. Both cases used the same camera, open terrain, 1120 × 690 viewport, 818 × 690 framebuffer, batched terrain, Fast spheres with selective receivers, enabled shadows, and 39 animated standards. All 13 global color regions were set in the second case.

| Weapons | Submissions | Render FPS | Render P95 (ms) | Mean scene prep (ms) | Mean Three.js submission (ms) | Draws / render | Triangles / render | Mean GPU query (ms) | Resident geometries / textures | Weapon slots | Shaft facings |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Authored weapons | 36 | 1.20 | 1068.50 | 6.34 | 15.48 | 2654 | 626396 | 835.18 | 53 / 9 | 13 | 0 |
| Global weapon palettes | 35 | 1.17 | 1696.70 | 11.59 | 25.09 | 2654 | 627116 | 854.00 | 54 / 9 | 13 | 1 |

Both cases submitted the same draw-call count. The 45 lance shafts accounted for the additional 720 triangles, and the fixed camera and facing used one additional resident geometry. Each timed submission contained 200 figures and 39 animated standards. The captures recorded zero enemies, queued enemies, AI owners, and battle windows. GPU queries describe the software backend. Geometry and texture counters report resident Three.js objects. The FPS values describe one window per condition. Physical GPU and Android performance remain unmeasured.

- [Original weapon JSON](performance-original.json) · [Global weapon JSON](performance-global.json)

## Optimization Foundations handoff

- **Geometry** — `weapon-palettes.part` derives one showcase-only lance shaft from the existing cube face triangles. Its extents remain −0.5 to +0.5 on each axis, with vertices at 65% and 90% of shaft height. The 28 triangles comprise 24 side triangles and four original cap triangles. The legacy cube has 12 triangles. Internal cuts have no caps. Existing shaft transforms, bounding shape, spearhead, bodies, heads, hats, capes, and non-lance equipment retain their geometry.
- **Material roles and resolution** — `04_world_camera_and_rendering.part` assigns weapon regions at the existing figure-part calls. The optional showcase resolver receives archetype, class, region, prior shade role, and authored color. It supplies a stable global slot or preserves the authored color. The compatibility path reuses the VIS-03 tritone math. Uniform and head resolution remains separate. The shaft uses a white material with colored baked vertices. Staff materials retain the existing lighting and emission behavior.
- **Baked directional shading** — `01_scene_assets_and_unit_meshes.part::paintedUnitGeometry` adds one optional geometry-preparation callback, after baking the facing-specific light bands and before caching the clone. Only the showcase lance uses it. Each facing stores its neutral shading factors and a region per vertex. Palette edits multiply the three base colors by those factors and update the existing color attribute. The ordinary cube and the uncolored direction-bake path keep their existing color data.
- **Cache and submission** — `weapon-palettes.part` holds 13 stable global material slots. Imports can initialize three finite, read-only legacy tritone palettes and lazy slots keyed to fixed authored colors. The shaft has at most 16 baked facing variants, allocated when used. Slider changes mutate existing colors and attribute data without keying caches to user HEX values. The existing mesh pool, Fast sphere instance path, shadow policy, and outline pass submit the scene. The split shaft replaces one ordinary shaft draw. The benchmark hook flushes any pending working appearance before the scenario starts and reports weapon slots and facing variants.
- **OPT-04C integration** — Opaque ceramic body, head, hat, and cape geometry can retain its directional vertex shades and use independent instance base colors. Resolve palette and temporary hit-flash colors before recording each component's draw or instance. A transient flash needs a per-submission color value because mutating a shared palette slot affects every instance using it. An instanced batch should distinguish geometry, directional bake, and incompatible material behavior such as matte cloth or transparency. The lance's three baked region colors are global for a given facing. Per-instance multicolor shafts would need separate region parameters or ordinary meshes. A shared global shaft can use a neutral instance color so its baked channel colors stay intact. Keep their multi-region color attribute distinct from the single-base-color silhouette case. Reconcile the shared `soldier` and `paintedUnitGeometry` changes when coordinating a future integration. VIS-04 contains no OPT-04C implementation or branch integration.

## Verification and limits

- All 1,028 gameplay checks, 18 benchmark checks, the Batch 1 numerical comparison, and 12 existing renderer browser checks passed.
- Browser checks covered all 13 channels, global scope across applicable archetypes, exact lance regions, independent color changes, VIS-03 import and switching, the character Color Suite, the three lineups, pinned animated standards, camera and movement, and touch landscape controls.
- Save, update, rename, duplicate, both delete responses, individual and library round trips, reload restoration, malformed-library rejection, and storage fallback were exercised. The accelerated matched-banner smoke run restored the exact global weapon settings after all three banner cases. A 120-change weapon picker run held at 22 weapon slots, 69 mesh pools, and one shaft facing after the legacy import.
- The standalone HTML ran in Chromium with auxiliary network requests blocked. Storage sharing depends on browser origin and standalone-file behavior. JSON is the portable recovery mechanism. The imported VIS-03 palette is available for comparison and remains independent of global color edits.
