# Enemy Visual Laboratory · MESHY-03

The complete Meshy roster starts from the [MESHY-02 source](https://github.com/dorgesilas/Veilwards/commit/40b7996fa17bcfaf03e0c7b6be45a5731a73b3d0). The [MESHY-02 delivery](https://github.com/dorgesilas/Veilwards/tree/delivery/en-vis-01-meshy-02) remains available as a recoverable checkpoint.

## Using the laboratory

Training Ground opens immediately. **Swift model**, **Wisp model**, and **Brute model** each default to Meshy and independently switch to C02 procedural in either redesigned presentation mode. Original uses the historical placeholders and their authored sizes. The controls for invincibility, retaliation, health, enemy spawning, and fixed scenarios are available from the same panel.

**Scale calibration → Load scale lineup** places an ordinary allied soldier and allied hero beside the three enemy archetypes on flat ground. The 110% / 150% / 180% starting sizes and the previous 90% / 120% / 150% preset remain available. Crown height refers to the top of the head, excluding horns and weapons. The presets preserve your model selections.

| Model | C02 triangles per figure | Meshy triangles per figure | Figures per full-health entity |
| --- | ---: | ---: | ---: |
| Swift | 228 | 454 | 3 |
| Wisp | 324 | 776 | 2 |
| Brute | 312 | 936 | 1 |

The Wisp totals include its 36-triangle sword. Brute and Swift are unarmed. The Brute import preserves its supplied geometry, native vertex colors, joint pivots, and single red eye. All three use the existing five-section instancing path with a shared painted material. The Brute uses a slower visual turn, shorter cosmetic lunge, and asymmetric bare-handed strike. The game uses the same unit, collision and navigation data in every presentation mode.

The Meshy Swift's rear figure sits farther behind its front pair. The Meshy Wisp pair is staggered in depth so its inside sword passes forward of its partner. The Brute's arms span about 1.12 tiles at rest at the experimental scale. Packed units can still overlap at that scale, and rigid caps can show seams in some poses. Placement and foot support are cosmetic, including on uneven ground.

## Reproduce and measure

Use the pinned Three.js package and build commands in the [MESHY-02 importer guide](enemy-visual-meshy-02.md#reusing-the-import). The standalone output is `dist/Veilwards_EN-VIS-01-MESHY-03_Solo.html`. Serve `dist` on port 3000 for the scripted checks and install Playwright Core with Chromium available.

```sh
node tools/meshy_roster_smoke.cjs http://localhost:3000/Veilwards_EN-VIS-01-MESHY-03_Solo.html
node tools/enemy_visual_benchmark.cjs http://localhost:3000/Veilwards_EN-VIS-01-MESHY-03_Solo.html test-results/meshy-03-benchmark.json --compare-roster
```

The capture separates enemy draw preparation, enemy batch finalization, and Three.js scene submission. Enemy draw preparation includes pose and transform writes. Batch finalization includes marking instance buffers for upload. Three.js submission is measured on the CPU. The WebGL timer reports its own result or unavailability.

An offline count of identical position, normal and color tuples per rigid section found 624 unique vertices among 2,220 expanded Wisp vertices before the sword. The equivalent counts were 1,331 of 1,362 for Swift and 2,756 of 2,808 for Brute. Exact indexing may therefore help the Wisp much more than the other two assets. The all-white instance tint also gets rewritten each frame and could be initialized on allocation or growth. The larger meshes share the same batch count under either redesigned roster. This experiment keeps the supplied triangle counts, upload path and level-of-detail policy.

Owner approval of size, visual presentation, animation and performance, including physical mobile testing, is pending.
