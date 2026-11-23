# OPT-03C figure sphere instancing

The starting revision is `d3bc1108f6c033e14d8b06af41efaf21d4325760`, the accepted OPT-03B merge.

## Renderer inspection

`drawSquad` and `drawEnemy` call `soldier`. Its part helper calculates world position, yaw and scale from the formation station, turn hop, walking bob and attack lunge, then calls `draw` with a final painted color. A squad's owner gets the ordinary class palette on their client. The other viewers use the cached team tint. Hit flash changes the color passed for affected figures. Both viewer roles use this same rendering path.

The painted sphere parts use `ball` with 120 triangles per sphere. All 16 yaw buckets reuse the same vertex positions and normals with separate baked vertex-color shading. The ordinary render pool is keyed by shape, color and painted status. Each used slot receives its geometry, transform, material and shadow state again on every draw. Undrawn slots are hidden at the end of the frame. Defeated enemies, retired squads and removed members stop calling the figure renderer. Reset Combat and Training respawn use the same draw path to restore visible figure parts.

The opaque sphere material is untinted by scene lighting. Its double-sided MeshBasicMaterial multiplies the baked vertex colors by the cached material's linear RGB color. A separate child supplies a double-sided transparent ShadowMaterial overlay and the opaque parent casts depth into the directional shadow map. Sphere Fast suppresses the figure overlays, and Sphere Full restores them. Performance Lab owns this policy during its captures. The selected outline mask is separately populated from body, cape, head, hat and shoulder calls. It uses no sphere pool identities.

Opaque painted spheres with identical baked geometry and caster state can share the same neutral painted material when the final RGB travels with each instance. Sphere Full uses the existing meshes and receiver children. Other geometries, environmental spheres and diagnostic caster or general overlay changes use their existing paths.

## Implementation

Sphere Fast collects the current frame's opaque painted sphere parts into a dense prefix per cached geometry. The existing presentation code supplies each part's inputs. The instance writer composes a world matrix and copies the cached linear color into an RGB attribute. The neutral, double-sided painted material uses Three.js r180's built-in instance-color support. Each batch takes the frame's cast-shadow flag and submits the same geometry and instances into the normal directional shadow pass. Faded or non-positive-scale inputs use the ordinary mesh path.

Both the batch counts and ordinary pool usage reset on every draw. The batch owns no unit IDs or unit objects. A dead or removed figure stops contributing slots immediately. A revived or newly spawned figure writes all its own attributes. Full mode fills the ordinary pools and hides empty batches before main rendering. Fast mode hides unused ordinary members in the same frame. Using the original no-culling policy for the batch also avoids stale bounds as figures move, including for the shadow camera.

Capacity doubles on demand and old instance buffers are disposed on replacement. The current capacity is reused across frames and mode switches. At most 16 batch objects are retained, with one per facing geometry. Each steady-state upload covers the active prefix of the matrix and RGB buffers. Scene preparation includes the composition and CPU-side writes. Three.js submission includes GPU upload calls.

## Matched fixed-step captures

Each pair recorded eight game renders with 20 ms callback steps in a 180 ms capture window. Draw, triangle and registered geometry counts are means per game render. Main materials count distinct material objects submitted in the instrumented main-scene frame. A single value applies to both builds. Main draws include transparent receivers.

| Scenario | Shadows | Sphere | Main draws | Shadow draws | Outline mask + composite | Triangles | Geometries | Main materials |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Companions opening | On | Fast | 2,318 → 2,134.375 | 424 → 240.375 | 20 + 1 | 104,228 | 33.75 | 109 → 106 |
| Companions opening | On | Full | 2,690 | 424 | 20 + 1 | 148,868 | 33.75 | 109 |
| Companions opening | Off | Fast | 1,522 → 1,338.375 | 0 | 20 + 1 | 55,804 | 33.75 | 108 → 105 |
| Companions opening | Off | Full | 1,522 | 0 | 20 + 1 | 55,804 | 33.75 | 108 |
| Training 50 Idle | On | Fast | 1,713 → 1,356 | 508 → 151 | 20 + 1 | 175,342 | 15 | 29 → 28 |
| Training 50 Idle | On | Full | 2,429 | 508 | 20 + 1 | 261,262 | 15 | 29 |
| Training 50 Idle | Off | Fast | 1,143 → 786 | 0 | 20 + 1 | 96,142 | 15 | 28 → 27 |
| Training 50 Idle | Off | Full | 1,143 | 0 | 20 + 1 | 96,142 | 15 | 28 |
| Training 100 Active | On | Fast | 2,627 → 1,913 | 1,036 → 322 | 20 + 1 | 337,694 | 107 | 31 → 30 |
| Training 100 Active | On | Full | 4,063 | 1,036 | 20 + 1 | 510,014 | 107 | 31 |
| Training 100 Active | Off | Fast | 2,021 → 1,307 | 0 | 20 + 1 | 185,030 | 107 | 30 → 29 |
| Training 100 Active | Off | Full | 2,021 | 0 | 20 + 1 | 185,030 | 107 | 30 |
| Training 200 Active | On | Fast | 4,407 → 2,973 | 2,076 → 642 | 20 + 1 | 661,374 | 107 | 30 → 29 |
| Training 200 Active | On | Full | 7,283 | 2,076 | 20 + 1 | 1,006,494 | 107 | 30 |
| Training 200 Active | Off | Fast | 3,761 → 2,327 | 0 | 20 + 1 | 362,550 | 107 | 29 → 28 |
| Training 200 Active | Off | Full | 3,761 | 0 | 20 + 1 | 362,550 | 107 | 29 |

The frame inventory counted actual opaque draws and expanded each instanced submission by its instance count. In the table below, sphere pass draws describe the instrumented frame and slots are the maximum retained capacity in the capture. The last column is the mean total draw reduction across the window.

| Scenario | Shadows | Active instances | Sphere main draws | Sphere shadow draws | Slots retained | Mean total draw reduction |
| --- | --- | --- | --- | --- | --- | --- |
| Companions opening | On | 186 | 186 → 1 | 186 → 1 | 512 | 367.25 |
| Companions opening | Off | 186 | 186 → 1 | 0 | 512 | 183.625 |
| Training 50 Idle | On | 358 | 358 → 1 | 358 → 1 | 512 | 714 |
| Training 50 Idle | Off | 358 | 358 → 1 | 0 | 512 | 357 |
| Training 100 Active | On | 718 | 718 → 4 | 718 → 4 | 4,352 | 1,428 |
| Training 100 Active | Off | 718 | 718 → 4 | 0 | 4,352 | 714 |
| Training 200 Active | On | 1,438 | 1,438 → 4 | 1,438 → 4 | 8,704 | 2,868 |
| Training 200 Active | Off | 1,438 | 1,438 → 4 | 0 | 8,704 | 1,434 |

The pairs matched simulation progression, population, submitted triangles, outline draws and texture counts. Each changed draw family was an opaque sphere family in the main scene or directional shadow map. Fast Off retained the same 186–1,438 spheres with zero shadow draws. All eight Full controls matched the baseline. The checkerboard browser test confirmed all 285 Training tiles still submit one opaque draw apiece, with two receiver draws per tile only when shadows are enabled.

At Training 200, the steady-state active-prefix payload is 109,288 bytes per game render. The fixed run retained at most 8,704 slots, about 646 KiB of CPU typed arrays and corresponding GPU attribute capacity, before driver overhead. These are attribute sizes. Process heap and driver allocation telemetry were unavailable. Fresh Fast scenes also avoid creating the ordinary sphere meshes and their receiver children. A live transition from Full retains its existing ordinary pool for reuse.

## Native-clock observations

Each cell is a mean from one 4.5-second capture after a 1.8-second warmup. The Three.js CPU measurement includes shadow-map and main-scene submission. The WebGL timer covers main, shadow and outline. Submits/s counts game render invocations. Native callbacks can advance simulation by different amounts, so the fixed-step results establish draw attribution.

| Scenario | Shadows | Sphere | Scene preparation ms | Three.js submission ms | WebGL timer ms (samples) | Submits/s |
| --- | --- | --- | --- | --- | --- | --- |
| Companions opening | On | Full | 5.8 → 2.9 | 65.2 → 115.5 | 353.6 (6) → 305.4 (5) | 2.4 → 2.7 |
| Companions opening | On | Fast | 3.0 → 2.6 | 257.1 → 38.6 | 249.5 (7) → 239.3 (7) | 3.6 → 3.6 |
| Companions opening | Off | Full | 4.5 → 4.2 | 12.5 → 9.4 | 144.3 (7) → 156.4 (7) | 5.1 → 4.9 |
| Companions opening | Off | Fast | 4.3 → 2.3 | 12.8 → 6.0 | 158.3 (7) → 136.0 (7) | 4.7 → 5.1 |
| Training 50 Idle | On | Full | 3.1 → 2.1 | 65.1 → 62.0 | 373.1 (5) → 361.8 (5) | 2.4 → 2.4 |
| Training 50 Idle | On | Fast | 1.3 → 1.7 | 23.0 → 25.0 | 230.9 (6) → 263.7 (6) | 3.3 → 3.3 |
| Training 50 Idle | Off | Full | 2.9 → 1.5 | 9.4 → 6.6 | 146.2 (6) → 156.2 (7) | 4.4 → 4.7 |
| Training 50 Idle | Off | Fast | 2.0 → 2.3 | 7.3 → 4.6 | 180.6 (7) → 154.3 (6) | 4.4 → 4.7 |
| Training 100 Active | On | Full | 9.1 → 4.0 | 666.3 → 661.2 | 635.5 (6) → 616.5 (6) | 1.6 → 1.6 |
| Training 100 Active | On | Fast | 5.2 → 3.8 | 48.9 → 29.0 | 384.9 (5) → 366.9 (5) | 2.2 → 2.4 |
| Training 100 Active | Off | Full | 4.4 → 9.6 | 15.2 → 11.3 | 282.7 (6) → 246.5 (6) | 3.1 → 3.1 |
| Training 100 Active | Off | Fast | 2.2 → 4.1 | 8.7 → 7.9 | 249.9 (6) → 248.9 (6) | 3.1 → 3.3 |
| Training 200 Active | On | Full | 7.2 → 7.6 | 1205.7 → 1142.2 | 1124.3 (3) → 1071.5 (3) | 0.9 → 0.9 |
| Training 200 Active | On | Fast | 11.4 → 5.7 | 67.2 → 46.5 | 657.2 (5) → 614.1 (6) | 1.3 → 1.6 |
| Training 200 Active | Off | Full | 6.5 → 14.0 | 21.1 → 24.3 | 457.2 (6) → 476.8 (6) | 2.0 → 2.0 |
| Training 200 Active | Off | Fast | 5.7 → 7.8 | 13.6 → 12.4 | 452.8 (6) → 468.7 (6) | 2.0 → 2.0 |

Three.js CPU submission time fell in seven of eight Fast runs. Submission cadence improved in five and tied in three. WebGL timer means fell in six. Training 50 Idle with shadows on recorded higher CPU and timer means at the same cadence. Training 200 Active with shadows off also tied on cadence and recorded a higher timer mean. Scene preparation rose in four Fast runs. These short SwiftShader runs also showed timing variation in Full controls. They establish the observed software-renderer costs, with physical GPU timing and sustained thermal behavior open.

## Visual and lifecycle evidence

All 14 matched Training framebuffers were pixel-identical at 640 × 360. The browser regression also compared each sphere's baked color geometry, transform and tint and checked submitted triangle and shadow counts. It exercised selection and deselection, local hit flash, a viewer tint change, moving and turning figures, camera rotation and zoom, defeat, Reset Combat resurrection, Clear All, respawn, buffer growth and live Fast/Full and shadow switches. Moving Training 200 combat went from 6,352 to 3,484 draws at the visual checkpoint. Defeat and Reset Combat moved the Fast submission count from 1,430 back to 1,530. Both clear checkpoints fell to terrain-only rendering with zero sphere instances.

![Matched accepted and candidate Training framebuffers](opt-03c-visual-comparison.jpg)

The two-page host/guest test verified the remote owner's robe color on each viewer, local Fast/Full switches, and unchanged synchronized game snapshots. It uses an in-browser transport for repeatability. All compared frames returned zero WebGL errors.

## Verification and recommendation

- 1,028 gameplay regressions, 17 benchmark regressions and the seven Batch 1 numerical comparisons passed.
- The Chromium suite passed all 11 cases, including the checkerboard, touch, multiplayer ownership, outline recovery and instancing lifecycle cases.
- Solo and Multiplayer builds passed. The JavaScript modules passed syntax checks, and the Multiplayer ZIP and Git-revision Recovery Kit passed archive and checksum verification.

**CONDITIONAL PASS.** The matched frames establish a 44.1% total draw reduction for Training 200 Active in Sphere Fast with shadows on. Framebuffer comparisons and lifecycle verification support the candidate. Physical desktop and mobile GPU results, sustained thermal behavior, and live WebRTC remain for independent evaluation. Retained capacity across facing changes and the added instance uploads are the main costs to observe on those devices.

## Reproduce

Use Chromium 156 with WebGL 2 and ANGLE/SwiftShader, the pinned Three.js r180 npm package and Playwright Core. The capture runner uses a fresh 640 × 400 page at DPR 1 for each case. The shadow map is 2048². The served build uses a fixed gameplay random stream independent of renderer UUID generation. Test-only instrumentation applies the same Fast policy during rendering for the Companions and Shadows Off cases, which the Lab's ordinary selective diagnostic excludes.

```sh
git worktree add --detach /tmp/veilwards-opt03c-base d3bc1108f6c033e14d8b06af41efaf21d4325760
(cd /tmp/veilwards-opt03c-base && python3 build.py)
python3 build.py
npm install --prefix /tmp/veilwards-opt03c-tools --no-save playwright-core@1.65.1 three@0.180.0
export NODE_PATH=/tmp/veilwards-opt03c-tools/node_modules
for mode in inventory offstep wall; do
  node tools/opt-03b-lab.mjs /tmp/veilwards-opt03c-base "$mode" "/tmp/opt03c-baseline-$mode.json" --figure-instances
  node tools/opt-03b-lab.mjs . "$mode" "/tmp/opt03c-candidate-$mode.json" --figure-instances
done
python3 verify.py
OPT03C_BASELINE_DIR=/tmp/veilwards-opt03c-base OPT03C_VISUAL_DIR=/tmp/opt03c-visual \
  node --test tests/outline-recovery.browser.mjs
python3 tools/package_release.py --ref HEAD --output /tmp/veilwards-opt03c-recovery.zip
```
