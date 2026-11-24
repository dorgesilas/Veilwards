# Veilwards Visual Showcase 03

Download the [standalone HTML](Veilwards_Visual_Showcase_03.html) and open it in a current WebGL 2 browser. It bundles Three.js r180. The build and Performance Lab exports identify source commit [`453c3cc0`](https://github.com/dorgesilas/Veilwards/commit/453c3cc0190c1e8fb34eb5bdcd072f030e98741c). The experimental branch continues directly from the verified VIS-02 delivery. Its [VIS-01](../showcase-delivery/README.md) and [VIS-02](../showcase-02-delivery/README.md) deliverables are byte-identical.

## Color Suite

Choose one target in the Color Suite tab. Regiments, Warbands, and Lone Heroes hold their own settings. Warbands include both their leaders and soldiers. Everyone selects all three palettes. Everyone except Lone Heroes selects Regiments and Warbands. Changing the target only reads those palettes. A shared control displays Mixed when the selected values differ. Setting a HEX color edits the full master color. An HSL slider edits only its own channel. Shade sliders edit only their own offset.

Every group derives its shades from one master hue and saturation. Darker and lighter offsets add or subtract HSL lightness points, clamped at 0 and 100. The exposed head uses its own signed lightness offset. With a master set, the default offsets are −14 and +12 points and the exposed head starts at zero. With the original palette active, an explicit offset shifts the matching authored part color. The figures keep the existing meshes and baked light bands. The optional Lit matte finish applies to cloth.

| Group | Existing parts |
|---|---|
| Uniform | Main robe, upper sleeves, and leader cape. Dark skirt trim. Light shoulder cloth and front detail. |
| Weapons | Sword, spear, bow, shield, and staff surfaces. Dark grips, fittings, inset shields, and quivers. Light guards, tips, strings, and other small details. |
| Head, helmet and mitts | Helmet and primary mitt, with darker gripping details and small lighter mitt accents. The exposed head uses its separate signed offset. |

**Preview original materials** compares the authored palette while keeping edited settings. **Reset material** applies to one group. **Reset target materials** applies to all groups for the current target. **Reset appearance** restores the global defaults. Export and Import round-trip the appearance and lineup using VIS-03 JSON. An invalid file leaves the current appearance intact.

The Lineup, World, Color Suite, Banners, and Performance tabs share one scrollable sidebar. Landscape mode keeps the battlefield alongside it. Banner silhouettes, identity palette, animation, and controls carry forward from VIS-02.

## Screenshots

- [Independent uniform palettes](archetypes.png)
- [Weapons tritone controls](weapons.png)
- [Helmet, mitts, and exposed head](head-helmet-mitts.png)

## Performance observations

Each Quick capture used a 10-second warmup and a 30-second timed window in Chromium with ANGLE SwiftShader software WebGL 2. Both used the same 200-figure lineup, camera, open terrain, 1120 × 690 viewport, 818 × 690 framebuffer, batched terrain, Fast spheres with selective receivers, shadows, and all 39 animated standards. The original-material case used Preview original materials with the same custom palettes stored behind it.

| Materials | Submissions | Render FPS | Render P95 (ms) | Mean scene prep (ms) | Mean Three.js CPU submission (ms) | Draws per render | Mean GPU query (ms) | Geometries / textures | Color slots |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Authored materials | 33 | 1.10 | 1165.60 | 6.82 | 17.83 | 2654 | 904.00 | 53 / 9 | 30 |
| Edited materials | 25 | 0.83 | 3597.20 | 9.12 | 22.20 | 2654 | 1230.76 | 53 / 9 | 30 |

The existing mesh pool and sphere instance paths submit the same geometry and passes in both cases. A fixed set of material slots holds each archetype, group, and shade. An offset against an authored color can reuse a slot keyed to that finite original palette. The slider stress test issued 120 hue updates and prepared a frame for each one. All measured counts stayed fixed at 31 Color Suite slots, 72 mesh pools, 41 painted color cache entries, and 8 shared material cache entries. A separate 120-update native color-picker stress test held at 30 slots, 41 mesh pools, 41 painted color cache entries, and 8 shared material cache entries.

- [Original materials JSON](performance-original.json) · [Edited materials JSON](performance-edited.json)

## Verification

- `python3 verify.py` passed all 1,028 gameplay checks, 18 benchmark checks, and the Batch 1 numerical comparison.
- Chromium verified all five editing targets, leader and soldier recoloring, all three material groups and all five weapon variants, HSL and HEX editing, signed head offsets, shade isolation, mixed-field edits, resets, and appearance round-trip.
- Chromium verified the 50, 100, and 200 lineups, animated banner counts and identities, placement, camera and movement controls, and the 844 × 390 touch landscape layout.
- All 12 existing Chromium renderer regressions passed. An accelerated matched-banner smoke test ran the legacy, static, and animated cases and restored the exact custom material state.
- Both Performance Lab JSON exports passed schema validation. Every sampled submission contained 200 figures and 39 animated standards. Both captures recorded zero enemies, queued enemies, AI owners, and battle windows.
- The accepted development branch still points to `d4f94e4869ef0ffbd9f92e23f13652d622703313` and the `v4.46` tag still points to `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347`.

## Limits

The performance table describes one software capture per condition. Software WebGL timings depend on this machine and browser. Physical GPU and Android performance remain unmeasured. Chromium loaded the standalone HTML with auxiliary network requests blocked. Older VIS-01 and VIS-02 builds remain available alongside the VIS-03 importer. The figure geometry limits where material accents can appear. Original paints remain class-specific until a master color is chosen.
