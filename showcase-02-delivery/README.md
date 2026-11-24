# Veilwards Visual Showcase 02

Download the [standalone HTML](Veilwards_Visual_Showcase_02.html) and open it in a current WebGL 2 browser. It embeds Three.js r180 and its MIT license. The build identifies [source `e28bafd9`](https://github.com/dorgesilas/Veilwards/commit/e28bafd94cc63eac2d9882c13e42c07550a5ece0). The original [VIS-01 delivery](../showcase-delivery/README.md) remains available at its existing path.

## Controls and visual identity

- **Uniform** supplies a visual color picker, HSL sliders, editable HEX, and light and muted neutrals plus ivory, warm beige, stone grey, muted olive, slate, and charcoal. Custom dye uses the same reusable cloth materials across ordinary soldiers. Small tonal differences retain the baked cloth shading and trim. Heads, helmets, weapons, banners, terrain, and hero models keep their separate treatments.
- **Regiment banners** uses one horizontal standard per detachment. Class identity, Global experiment, and VIS-01 original offer three comparisons. Width, height, and pole height are independently adjustable. Use VIS-01 proportions keeps the selected artwork and restores the approximate original dimensions. The VIS-01 original mode uses the exact original renderer and dimensions.
- **Warband banners** uses one tall T-top standard on the first ordinary soldier in each Hero + Army formation. Width, hang length, and pole height are independently adjustable. The toggle removes all five Warband standards. The Heroes and Lone Heroes remain bannerless.
- **Banner animation** controls speed and displacement and switches the cloth to a flat static pose. The physical standards rotate with the carrier. Free rotation and zoom, existing terrain layouts, formation movement, and the 50-figure Regiment type combinations remain available.
- **Rendering and Performance Lab** offers VIS-01 original, new static, and new animated starting points. **Export settings** downloads the current population, colors, proportions, and animation settings as JSON. **Reset appearance** restores the VIS-02 defaults.

| Class | Colors | Motif | Regiment silhouette | Warband silhouette |
|---|---|---|---|---|
| Vanguard | Brick and ivory | Chevron | Swallowtail | Fork |
| Lancer | Teal and pale mint | Stripe | Pennant | Pointed hem |
| Archer | Amber and dark ink | Bars | Stepped | Stepped hem |
| Knight | Slate blue and silver | Cross | Rectangle | — |
| Healer | Plum and pale pink | Diamond | — | Fork |

## Animation technique

Each new standard uses eight segments running along the wave axis. Shared 128 × 128 procedural artwork textures carry the silhouette and bold motif with alpha testing. The cloth uses a small indexed mesh and a double-sided material. Each active animated banner updates one existing position buffer with a sinusoidal displacement. The horizontal pole edge and vertical crossbar edge have zero displacement. A shared clock and a deterministic phase offset per carrier keep adjacent standards from moving together. Animation introduces zero additional draw calls between the new static and animated modes.

A texture-only flipbook or painted-fold illusion could suggest movement in a front view. It would keep a rigid projected silhouette at oblique angles and would need either a sequence of textures or additional material logic. The segmented plane supplies physical profiles, keeps the pattern attached through camera rotation, and reuses the existing WebGL scene. The cloth adds no new pass and receives no dedicated cloth shadow.

## Matched Performance Lab results

Each population ran VIS-01 original, new static, and new animated in that order. Each case used a 10-second warmup and a 30-second capture. Camera and selection, open terrain, original uniforms and weapons, 1120 × 690 viewport, 818 × 690 WebGL framebuffer, batched terrain, Fast spheres with selective receivers, and enabled shadows matched within each population. All runs used headless Chromium with ANGLE SwiftShader software WebGL 2.

| Figures | Condition | Regiment + Warband | Submissions | Callback FPS | Render FPS | Render P95 (ms) | Mean Three.js CPU submission (ms) | Draws per render | Mean GPU query (ms) | Resident geometries / textures |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 50 | VIS-01 | 4 + 0 | 63 | 2.10 | 2.10 | 917.5 | 6.87 | 653 | 461.19 | 14 / 1 |
| 50 | Static | 4 + 5 | 62 | 2.07 | 2.07 | 934.4 | 5.96 | 664 | 480.33 | 23 / 7 |
| 50 | Animated | 4 + 5 | 56 | 1.87 | 1.87 | 946.3 | 10.84 | 664 | 534.97 | 23 / 7 |
| 100 | VIS-01 | 14 + 0 | 50 | 1.67 | 1.67 | 1116.4 | 11.27 | 1353 | 595.43 | 14 / 1 |
| 100 | Static | 14 + 5 | 49 | 1.63 | 1.63 | 1100.2 | 12.27 | 1354 | 603.94 | 33 / 9 |
| 100 | Animated | 14 + 5 | 52 | 1.73 | 1.73 | 1131.9 | 9.79 | 1354 | 566.82 | 33 / 9 |
| 200 | VIS-01 | 34 + 0 | 36 | 1.20 | 1.20 | 953.8 | 23.22 | 2673 | 826.92 | 14 / 1 |
| 200 | Static | 34 + 5 | 36 | 1.20 | 1.20 | 925.5 | 20.85 | 2654 | 824.23 | 53 / 9 |
| 200 | Animated | 34 + 5 | 35 | 1.17 | 1.17 | 1129.0 | 20.04 | 2654 | 875.89 | 53 / 9 |

The counts above were exact in every sampled render. Lone Hero standards were zero throughout. Animation and static modes had identical draw-call counts at all three populations. Each window contains 35–63 render submissions. These single, fixed-order software runs can vary with load and shader state. GPU queries here measure the software WebGL backend. Resident geometry and texture counters are object counts from Three.js. Android and physical GPU timing remain unmeasured.

- [50-figure matched JSON](matched-50.json) · [100-figure matched JSON](matched-100.json) · [200-figure matched JSON](matched-200.json)
- [Horizontal Regiment standards](regiment-horizontal.png) · [Vertical Warband standards](warband-vertical.png) · [200-figure mixed lineup](showcase-200.png) · [Rotated 200-figure lineup](showcase-200-rotated.png)

## Verification

- The standalone build embeds the clean source revision and loads in Chromium with auxiliary network requests blocked.
- The browser interaction suite checks exact counts and classes, ordinary-soldier attachment, phase variation, the static pose, live color isolation, independent proportions, mode switching, export, camera near and far views, movement and turning, and compact touch controls.
- The Lab suite downloads reports through the UI. All three JSON files pass the repository schema and match camera, framebuffer, roster, and renderer conditions within each population. The reports record zero enemies, AI owners, queued enemies, and combat windows.
- `python3 verify.py` passed all 1,028 gameplay checks, 18 benchmark checks, and the Batch 1 numerical comparison.
- All 12 existing Chromium renderer regressions passed. A separate 200-figure test rotated the ivory-uniform formation and reached maximum zoom-out with 39 attached animated standards.
- The original VIS-01 deliverables are byte-identical to [`26349504`](https://github.com/dorgesilas/Veilwards/commit/2634950482e36f9d14228adbdc6a5f492a658e20). The accepted development ref remains `d4f94e4869ef0ffbd9f92e23f13652d622703313` and the official `v4.46` tag remains `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347`.

## Limitations

Physical cloth can become narrow edge-on or overlap in dense formations, especially with exaggerated width and at maximum zoom-out. The physical standards remain the default visual reference. The inherited Lone Hero tiers share their original model and weapon. The hanging designs follow the written construction brief. The workspace contained no attached banner reference image.
