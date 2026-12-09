# EN-VIS-01-MESHY-01

This standalone Enemy Visual Laboratory experiment branches from [C02 at `86d3b9c`](https://github.com/dorgesilas/Veilwards/commit/86d3b9cd7444154c8367d8d086dfe5c74169a815). It opens directly into Training Ground. **Wisp model** switches between **C02 procedural** and **Meshy** in Basic and Full. Original continues to display the original presentation. The switch operates on the existing battle and takes effect on the next draw, including during a turn or casualty. The lab opens with C02 procedural selected.

## Build and reuse the import

1. Prepare a texture-free glTF 2.0 GLB with an identity root and five translated mesh nodes named `body`, `right_leg`, `right_arm`, `left_leg`, and `left_arm`. Use +Y up, +Z forward, and +X for the character's left. The converter supports indexed triangles, normalized surface normals stored as float vectors, and linear RGB float `COLOR_0` on a single neutral material.
2. Supply a matching JSON manifest with `axes`, `ground_y`, `height_excluding_horns`, `height_including_horns`, `total_triangles`, and `right_hand_grip_approx_root_xyz`. A translated node defines its own pivot. To tune a pivot while preserving the rest silhouette, apply the opposite translation to that node's local vertices. Inspect the exporter preview and verify the live silhouette independently.
3. Put the GLB and manifest under `src/experiments/enemy-visual/assets/`. `tools/prepare_enemy_model.py` validates and expands the indexed sections at build time. The Solo builder embeds their local positions, normal vectors and exact native vertex color values. The renderer bakes the existing directional shade into a second set of colors on the shared geometry, with the red eye at its authored intensity.
4. Build the HTML and open it. The existing section order drives the legs and arms. The right arm on −X receives the mirrored C02 sword sweep and exactly one sword, baked into its batch at the supplied grip. The crown sits at 0.59946 tiles above the soles in the rest geometry, or 120% of the allied soldier crown height, excluding horns and sword. The model uses 740 source triangles and 36 sword triangles across five sections.
5. Compare both models in the same seeded workload. Inspect the joint closures, weapon hand, feet, weight shifts and staggered attack or collapse before accepting a replacement.

```sh
python3 tools/prepare_enemy_model.py src/experiments/enemy-visual/assets/Veilwards_Wisp_RigidSections.glb src/experiments/enemy-visual/assets/Veilwards_Wisp_RigidSections.json
python3 tools/build_enemy_visual.py --three-build-dir /path/to/three/build
python3 -m http.server 3000 --directory dist
node tools/meshy_wisp_smoke.cjs http://127.0.0.1:3000/Veilwards_EN-VIS-01-MESHY-01_Solo.html
node tools/enemy_visual_benchmark.cjs http://127.0.0.1:3000/Veilwards_EN-VIS-01-MESHY-01_Solo.html test-results/meshy-wisp-benchmark.json --compare-wisp
```

The build uses Three.js 0.180.0 and its adjoining license. Browser verification uses Chromium and `playwright-core`. The benchmark pairs the two Wisp models in Full mode and compares authoritative snapshots per workload. Existing C02 controls and integration contracts are described in the [laboratory notes](enemy-visual-laboratory.md).

## Animation choices and limits

- The Meshy presentation uses the supplied pivots and joint caps, a reduced rigid-leg swing, and a narrower sword arc. The two models have slightly wider visual spacing, while the shared Wisp entity uses its usual authority and occupancy. The lower boot vertices drive a vertical correction at each model's sampled ground height.
- Foot planting is procedural. Contact can still slide laterally and the feet share one sampled terrain level per model, so boots can cross or clip the edge of an elevation change. Extreme joint rotation and the collapse intentionally allow section boundaries to show. The supplied small eye is clearest in the close-up view.
- Results apply to the browser and software-rendered benchmark configuration used for this experiment. Physical mobile evaluation remains open.
