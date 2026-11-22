# OPT-03B render batching

**22 November 2026 · CONDITIONAL PASS for independent acceptance**

The remote `dev/optimization-foundations` baseline was verified at `729e71aeba429898f2ac97d37362fe1561b1080c`. The renderer and regression changes are in `59f7c87e94e97f2e2c4686109f63a98d62ccb6d5`, whose sole parent is the accepted baseline. The experiment removes **1,295 actual draw calls per rendered normal-map frame** and **1,425 per Training frame** across both Sphere modes and both shadow settings.

## Rendering bottleneck inventory

The table attributes every draw in one selected, Shadows ON baseline frame per case. The family observer wrapped Three.js r180's draw and shadow-pass hooks during a Performance Lab capture and reconciled its sum against `renderer.info.render.calls`. The normal-map case is the stock Companions opening, with 26 figures and one selected regiment detachment in the sampled frame. Training 100 and 200 are synthetic scale tests.

| Draw family and pass | Normal | Training 50 | Training 100 | Training 200 |
| --- | ---: | ---: | ---: | ---: |
| Main · checkerboard opaque | 1,554 | 1,710 | 1,710 | 1,710 |
| Main · checkerboard receivers | 518 | 570 | 570 | 570 |
| Main · other painted terrain geometry | 822 | 0 | 0 | 0 |
| Main · other painted terrain receivers | 274 | 0 | 0 | 0 |
| Main · figure bodies | 26 | 50 | 100 | 200 |
| Main · figure heads | 26 | 50 | 100 | 200 |
| Main · figure hats | 26 | 50 | 100 | 200 |
| Main · hero capes | 2 | 0 | 0 | 0 |
| Main · figure spheres | 186 | 358 | 718 | 1,438 |
| Main · other figure accessories | 153 | 314 | 644 | 1,304 |
| Main · figure sphere overlays, Fast / Full | 0 / 372 | 0 / 716 | 0 / 1,436 | 0 / 2,876 |
| Shadow map · figure spheres | 186 | 358 | 718 | 1,438 |
| Shadow map · figure bodies, heads, hats and capes | 80 | 150 | 300 | 600 |
| Shadow map · scenery and effects | 158 | 0 | 18 | 38 |
| Outline · mask / composite | 20 / 1 | 20 / 1 | 20 / 1 | 20 / 1 |
| Other main-scene draws | 26 | 36 | 110 | 210 |
| **Draws, Fast / Full** | **4,058 / 4,430** | **3,667 / 4,383** | **5,109 / 6,545** | **7,929 / 10,805** |

Full-mode sphere receiver calls are in the main scene. Each double-sided transparent overlay uses two draws. Sphere Fast suppresses those figure overlays and keeps figure casters. Canvas 2D combat effects, markers and paths are outside the WebGL draw counts. WebGL scene effects such as the cones in active Training appear in the remaining draws.

### Ranked opportunities

The ranking reflects normal-play impact and implementation risk.

1. **Opaque checkerboard ground.** Six opaque draws per tile come from the six material groups on the same 12-triangle geometry. This is the largest recurring family in the normal opening and is present before the first spawn. Its six face colors can be expressed with one vertex-colored material. Instancing is also feasible for the opaque tiles if individual height compression is maintained in their matrices. It would also require handling the existing separate receiver meshes.
2. **Remaining painted scenery.** The normal map still submits 822 opaque or faded draws, 274 receiver draws and 156 shadow-map draws from other painted terrain in this frame. Static opaque accents are better candidates for grouping than tall, individually faded obstacles. Transparent fade overrides, receiver blending and shadow participation require their own treatment.
3. **Opaque figure accessories, then body, head and hat.** Figures dominate at 200 Active. Figure balls alone contribute 1,438 opaque and 1,438 depth draws there, plus 2,876 overlay draws in Full. Instancing the opaque and depth paths is feasible for compatible geometry and material buckets. The renderer caches up to 16 baked facing variants per shape. A future batch has to retain that geometry choice and each figure's transform, animation, team tint, flash and lifetime. Sphere Full's sorted transparent overlays require a separate design. The same constraints apply to body, head and hat, with additional geometry differences across parts.
4. **Selection mask.** Its unlit, opaque, depth-free silhouette parts could be instanced by shape while retaining per-part transforms. The sampled selected detachment adds 20 mask calls and one full-screen composite. The mask cost is lower than terrain or formation rendering in the normal opening.

The existing dynamic pools already reuse meshes by shape, color and paint mode. Painted unit geometry and materials are also cached. The pools retain hidden slots for reuse, and the selected mask has its own pool. They can supply lifecycle and transform data to future batching work. Individual pooled meshes still submit individually.

## Implementation

The two opaque checkerboard colors now use the existing vertex-color material cache. A shared cube color attribute carries the six existing face multipliers, so Three.js submits the entire cube in one draw. The low ground keeps its existing pool keys, transforms, compression and ShadowMaterial receiver children. Faded scenery retains its grouped materials. This production change is independently reversible as one commit.

This adds a 432-byte RGB Float32 cube attribute and removes ten of the checkerboard's twelve cached materials. The number of registered WebGL geometries and textures matched across all fixed-step pairs. The vertex shader inputs changed for these opaque tiles, with the same submitted triangles and shadow work.

## Matched frames

Chromium 156, Three.js r180, WebGL 2 over ANGLE/SwiftShader, 640 × 400 at DPR 1, with a 2048² shadow map on desktop settings. Each case started on a fresh page with the same random seed, camera, selection and layout. The fixed-step Lab clock advanced 20 ms per callback. Each pair submitted 15 measured game frames in the same 320 ms capture window.

| Scenario | Shadows | Sphere | Total draws | Main draws | Shadow draws | Mask + composite | Triangles | Geometries / textures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal · Companions | On | Fast | 4,058 → 2,763 | 3,613 → 2,318 | 424 | 20 + 1 | 104,228 | 50.1 / 3 |
| Normal · Companions | On | Full | 4,430 → 3,135 | 3,985 → 2,690 | 424 | 20 + 1 | 148,868 | 50.1 / 3 |
| Normal · Companions | Off | Fast | 2,838 → 1,543 | 2,817 → 1,522 | 0 | 20 + 1 | 55,804 | 50.1 / 2 |
| Normal · Companions | Off | Full | 2,838 → 1,543 | 2,817 → 1,522 | 0 | 20 + 1 | 55,804 | 50.1 / 2 |
| Training 50 Idle | On | Fast | 3,667 → 2,242 | 3,138 → 1,713 | 508 | 20 + 1 | 175,342 | 15 / 2 |
| Training 50 Idle | On | Full | 4,383 → 2,958 | 3,854 → 2,429 | 508 | 20 + 1 | 261,262 | 15 / 2 |
| Training 50 Idle | Off | Fast | 2,589 → 1,164 | 2,568 → 1,143 | 0 | 20 + 1 | 96,142 | 15 / 1 |
| Training 50 Idle | Off | Full | 2,589 → 1,164 | 2,568 → 1,143 | 0 | 20 + 1 | 96,142 | 15 / 1 |
| Training 100 Active | On | Fast | 5,070.6 → 3,645.6 | 4,023.2 → 2,598.2 | 1,026.4 | 20 + 1 | 337,079.6 | 126.4 / 2 |
| Training 100 Active | On | Full | 6,506.6 → 5,081.6 | 5,459.2 → 4,034.2 | 1,026.4 | 20 + 1 | 509,399.6 | 126.4 / 2 |
| Training 100 Active | Off | Fast | 3,457.4 → 2,032.4 | 3,436.4 → 2,011.4 | 0 | 20 + 1 | 184,876.4 | 126.4 / 1 |
| Training 100 Active | Off | Full | 3,457.4 → 2,032.4 | 3,436.4 → 2,011.4 | 0 | 20 + 1 | 184,876.4 | 126.4 / 1 |
| Training 200 Active | On | Fast | 7,847.9 → 6,422.9 | 5,771.2 → 4,346.2 | 2,055.7 | 20 + 1 | 660,076.9 | 126.4 / 2 |
| Training 200 Active | On | Full | 10,723.9 → 9,298.9 | 8,647.2 → 7,222.2 | 2,055.7 | 20 + 1 | 1,005,196.9 | 126.4 / 2 |
| Training 200 Active | Off | Fast | 5,186.7 → 3,761.7 | 5,165.7 → 3,740.7 | 0 | 20 + 1 | 362,225.7 | 126.4 / 1 |
| Training 200 Active | Off | Full | 5,186.7 → 3,761.7 | 5,165.7 → 3,740.7 | 0 | 20 + 1 | 362,225.7 | 126.4 / 1 |

The game render gate and frame callback were identical across the two builds. The fixed clock is for draw and geometry attribution. Native-clock timings and submission rates follow.

## Native-clock timing

| Scenario | Shadows | Sphere | Three.js CPU ms/frame | Game submits/s | WebGL timer ms/frame (samples) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal · Companions | On | Fast | 101.2 → 129.8 | 5.33 → 5.33 | 172.2 → 156.5 (8 → 7) |
| Normal · Companions | On | Full | 95.9 → 73 | 4.44 → 4.67 | 180.6 → 178.1 (6 → 7) |
| Normal · Companions | Off | Fast | 8.4 → 14.6 | 7.56 → 8.22 | 103.7 → 85.5 (8 → 8) |
| Normal · Companions | Off | Full | 12.9 → 16 | 7.33 → 8 | 104.7 → 80.9 (8 → 8) |
| Training 50 Idle | On | Fast | 149.6 → 22.4 | 5.11 → 5.33 | 166.9 → 128.8 (7 → 7) |
| Training 50 Idle | On | Full | 54 → 109.9 | 3.78 → 4.44 | 218.7 → 222.9 (8 → 7) |
| Training 50 Idle | Off | Fast | 8.5 → 5.1 | 6.89 → 7.33 | 103.9 → 103.4 (7 → 8) |
| Training 50 Idle | Off | Full | 8.1 → 6.1 | 6.89 → 7.56 | 110.8 → 92.9 (7 → 8) |
| Training 100 Active | On | Fast | 102.7 → 151.7 | 3.78 → 4 | 226.3 → 216.9 (6 → 7) |
| Training 100 Active | On | Full | 390.9 → 359.7 | 2.67 → 2.67 | 345.7 → 332.6 (6 → 6) |
| Training 100 Active | Off | Fast | 19.7 → 7.7 | 4.89 → 5.33 | 143.8 → 129.3 (7 → 7) |
| Training 100 Active | Off | Full | 8.9 → 8.6 | 5.11 → 5.33 | 150.4 → 140.2 (7 → 7) |
| Training 200 Active | On | Fast | 410.5 → 91.2 | 2.44 → 2.67 | 380.4 → 358.7 (5 → 5) |
| Training 200 Active | On | Full | 637.4 → 615.1 | 1.56 → 1.78 | 597.7 → 561.8 (6 → 7) |
| Training 200 Active | Off | Fast | 230.7 → 20.2 | 3.56 → 3.56 | 273 → 236.1 (6 → 7) |
| Training 200 Active | Off | Full | 225.4 → 14.1 | 3.33 → 3.56 | 259.8 → 241.2 (7 → 7) |

Three.js CPU submission time fell in 11 of 16 cases. Game submission cadence rose in 13 and matched in three. The WebGL timer mean fell in 15. In the production-default normal Fast/On case, cadence matched at 5.33 submits/s, with CPU submission time at 101.2 → 129.8 ms and the WebGL timer at 172.2 → 156.5 ms.

These are short, single-run software-renderer observations. Game progress per wall second can differ during live cases. The matched-frame table controls for the resulting differences in gameplay state. Three.js CPU submission includes the shadow map and excludes the separate outline and Canvas 2D work. The WebGL timer covers the main scene, shadow map and outline. Submission cadence counts game render invocations.

## Visual and regression evidence

All 11 matched captures were **pixel-identical** in both the 640 × 400 WebGL framebuffer and the separate Canvas 2D effects layer. The fixtures exercised selection and deselection, camera rotation and zoom, an advancing Solo squad, active tile compression, shadows and sphere mode switches, allied defeat, dummy removal, Reset Combat resurrection, Clear All and reseeding. The reseed recovered the same visible pooled figure mesh IDs. Simulation snapshots, WebGL geometry and texture counts, and triangle totals matched at each checkpoint.

The screenshot harness seeded gameplay randomness independently of Three.js object ID generation so the comparison used the same enemy spawn positions.

![Matched baseline and candidate frames on the normal map and Training Ground](opt-03b-visual-comparison.jpg)

<details>
<summary>Draw counts at each visual checkpoint</summary>

| View | Total draws |
| --- | ---: |
| normal selected fast on | 3,496 → 2,201 |
| normal selected full on | 3,566 → 2,271 |
| normal rotated moving full on | 3,607 → 2,312 |
| normal terrain compression full on | 3,607 → 2,312 |
| normal moving full off | 2,508 → 1,213 |
| normal unselected full off | 2,486 → 1,191 |
| training selected alive fast on | 3,667 → 2,242 |
| training defeated fast on | 3,483 → 2,058 |
| training reset resurrected fast on | 3,667 → 2,242 |
| training cleared fast on | 2,280 → 855 |
| training reseeded fast on | 3,667 → 2,242 |

</details>

The focused browser regression checks all 285 Training tiles. Each submits one opaque 12-triangle draw, and its receiver submits two draws and 24 triangles when shadows are on and zero when shadows are off. The full verification passed 1,028 game regressions, 17 benchmark tests, the Batch 1 numerical comparison and all 10 Chromium browser tests. The browser suite includes touch layouts, outline fault recovery and two-page multiplayer snapshots over a local test transport.

## Reproduce

Build both worktrees and run the same capture tool from this branch. The script serves the pinned Three.js npm copy under the normal import URL and instruments only the served HTML. In `inventory` and `offstep`, it uses the short fixed-step Lab clock. In `wall`, it uses native frame callbacks, a 1.8-second warmup and a 4.5-second capture per row. It applies the actual Sphere Fast policy during the normal-map Fast/On capture through a test-only override because the Lab UI exposes the selective diagnostic only in Training. The case's `sphere` field records the effective selection.

```sh
git worktree add --detach /tmp/veilwards-opt03b-base 729e71aeba429898f2ac97d37362fe1561b1080c
(cd /tmp/veilwards-opt03b-base && python3 build.py)
python3 build.py
npm install --prefix /tmp/veilwards-opt03b-tools --no-save playwright-core@1.65.1 three@0.180.0
export NODE_PATH=/tmp/veilwards-opt03b-tools/node_modules
for mode in inventory offstep wall; do
  node tools/opt-03b-lab.mjs /tmp/veilwards-opt03b-base "$mode" "/tmp/opt03b-baseline-$mode.json"
  node tools/opt-03b-lab.mjs . "$mode" "/tmp/opt03b-candidate-$mode.json"
done
python3 verify.py
node --test tests/outline-recovery.browser.mjs
```

## Remaining limitations

The draw reduction and visual checks support independent acceptance. Physical desktop and mobile GPU timing, sustained thermal behavior and live WebRTC remain open. Figure batching, transparent receiver batching and the synthetic high-population bottleneck remain separate opportunities. The release version remains v4.46.
