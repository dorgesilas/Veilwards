# Enemy Visual Laboratory · OPT-01

This experiment starts at the accepted C04 movement and combat presentation. The laboratory opens with the three Meshy archetypes, Refined 80%, Experimental 1.42 tiles and Conservative occupation. All original comparisons remain in the laboratory.

## Shadow checkpoint

C04 used the rigid torso as the sole enemy depth caster. The cast silhouette could separate from the visible planted legs. Checkpoint A adds the two leg batches to the same directional shadow map and uses the visible leg transforms. The renderer continues to exclude arms and weapons. Paint remains unlit and the existing terrain and large-object shadow overlays receive the cast silhouette. The shared shadow bias, selective receiver settings and coarse-pointer shadow-map limit are used as before. [C04 checkpoint](https://github.com/dorgesilas/Veilwards/tree/1f1fd7c3a094a8fbfc189a86d2b4f9b2dc6c9742/experimental-delivery/en-vis-01-anim-01-c04) · [Shadow-corrected checkpoint](https://github.com/dorgesilas/Veilwards/tree/17c128b3dc234927c36f4d505d42d31209f6b541/experimental-delivery/en-vis-01-opt-01-a)

## Exact optimizations

- The controller returns early when a member has no requested displacement and no carried velocity. Its gait, anticipation, timing and height still update normally. A cosmetic ground segment contained in one rounded tile reuses the fact that both endpoints have the same height. Crossing segments still check walkability, height and the intermediate corner. Plans reuse their heading basis and observed target distance. Planning deadlines, pursuit, terrain recovery and attack commitments use the accepted C04 rules.
- Meshy import keys each vertex by exact Float32 position, source color and source normal. Indexing keeps winding and every face occurrence. A section retains expanded records when a new index buffer would cost more bytes than the duplicate records it saves. The generated Wisp sword retains its own face records in the weapon section.
- Enemy painted batches use the baked vertex colors directly. They omit the constant white instance-color attribute on creation and capacity growth. Pose transforms still upload to the shared matrix buffers. Allied batches continue to use their authored per-instance color.
- An adaptive cadence, off-screen settling, and geometry LOD were considered for a later experiment. This version preserves every C04 presentation tick and draw-time pose. Full artifact builds use the pinned Three.js renderer and work offline.

## Physical mobile verification

1. Open C04, Checkpoint A and OPT-01 on the same Android or iOS device. Let the device cool between runs. Record the model, operating system, browser, display mode and power state. Keep orientation, resolution and zoom matched.
2. Start an ordinary laboratory scene at 1× with the same quantity, roster, movement, reach and occupation on each build. Use stationary groups at 25, sustained combat or dense mixed at 50, and marching or turns at 100 and 200 where the device can complete the run. Compare shadow settings separately. Watch the formation during turns, pursuit, melee contact, casualties and a close-up zoom. Verify that the shadow stays attached to planted feet as the camera pans and terrain rises.
3. For matched numerical captures, attach your browser's remote inspector to the preview on the physical device and open the artifact URL with `?enemyLabTest=1`. Run the same fixed-step capture for each build. This helper prepares the actual redesigned roster and returns the capture as a JSON object.

```js
const result = await window.__ENEMY_VISUAL_LAB__.measure({
  workload: 'combat',
  quantity: 25,
  mode: 'full',
  swiftModel: 'meshy',
  wispModel: 'meshy',
  bruteModel: 'meshy',
  shadows: true,
  shadowSize: 1024,
  resolution: 'performance',
  frames: 360,
  warmup: 90,
  stepsPerFrame: 1,
  includeAuthority: true
});
console.log(JSON.stringify(result));
```

4. Repeat each setting at least three times with the build order alternated. Keep paired runs close in device temperature. Reopen the ordinary preview without the test flag for live 1× inspection. Compare the frame-time tail, simulation advance, renderer and controller costs, displayed figures, and the visual acceptance footage. The test-mode workload advances a fixed amount per frame; the ordinary mode supplies the device's live responsiveness check.

Desktop software-WebGL results do not establish physical mobile acceptance.
