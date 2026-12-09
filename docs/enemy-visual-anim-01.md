# Enemy Visual Laboratory · ANIM-01

The laboratory starts from the accepted [MESHY-03 source](https://github.com/dorgesilas/Veilwards/commit/3f35dd7247ccdcc0505f73fcf26cd3d4ee71cb3a). The [MESHY-03 Solo and evidence](https://github.com/dorgesilas/Veilwards/tree/935a19588d89387da97506fa60267434178c09ff/experimental-delivery/en-vis-01-meshy-03) remain a recoverable checkpoint. [OPT01-C09 verification](https://github.com/dorgesilas/Veilwards/blob/b199d01/experiments/ANIM-01/Veilwards_ANIM-01-OPT01-C09_Verification.md) describes the accepted allied controller and its baseline.

## Findings

| Observation | MESHY-03 behavior | ANIM-01 change |
| --- | --- | --- |
| Rigid rotation and uneven movement | Every index owned a permanent station. One gradually rotating heading moved all three Swift destinations or both Wisp destinations along arcs about their authority anchor. | Match living figures from their displayed positions to the closest available stations when a direction, lineup, or engagement changes substantially. Preserve identity, strike state and gait independently of the station. |
| Rear Swift can look planted | The rear station has the greatest fore-aft offset. The anchor's forward displacement can be canceled by the rear station's rotation or ground fallback. The old gait then gets very little distance even though the authority moves. A simple flat patrol reproduced travel variation through turns. It did not reproduce a persistent idle rear figure. | Carry the existing world position across anchor steps, then move each figure toward its own destination at bounded speed. Count every accepted displacement in that figure's phase and use separate enter and exit motion thresholds. |
| Stop, group turn, then strike | Cosmetic engagement waited for an attack pulse and a stationary walk classification. One group heading then drove every figure. | Observe the existing combat target on approach, retain valid commitments, let each figure turn toward its own line to the target, and stagger gestures from the actual attack cue. Release combat destinations back to march or recovery. |
| Jitter | Pose progression occurred only when a render consumed the elapsed simulation clock. Sparse renders sampled several simulation steps at once. The ground fallback could overwrite a previously displayed offset, and the walking threshold depended on that sampled movement. | Update on each outer simulation tick. Stable turn goals, station matching on events, bounded accepted ground steps and travel hysteresis remove these causes. Terrain height approaches its sampled step at a bounded speed. The rig's existing boot correction still runs against the resulting pose. |
| Shadows | The shadow issue is separate from movement and remains deferred. | The comparison captures use shadows off for consistency. |

## Shared ANIM-01 code

The enemy adapter calls the integrated allied functions `assignCoordinatedStations`, `carryArrivalOffset`, `advanceFormationOffset`, `occupationGroundOpen`, `stepOccupationGait`, `localOff`, and `stepAngle`. The allied sources are used directly. The enemy variant has at most three members and uses at most three candidate steps per member on a tick. Candidate spots are checked against sibling space and the currently observed target. Actual combat supplies the target and attack cue. The adapter holds its own target and gait state.

The isolated HTML builder adds the observation and update hooks. Enemy records, the allied ANIM-01 implementation, movement authority, hit cadence and replication paths are shared with the source baseline. Meshy GLBs, scales, equipment, part topology, five rigid instance sections and materials are retained. Each archetype retains its own stride, turning speed, reach and strike profile. The live selector exposes **Redesigned · Individual**, **Redesigned · Basic**, and **Original**. The changes apply to Full animation with either C02 or Meshy geometry.

## Reproduction

The [importer guide](enemy-visual-meshy-02.md#reusing-the-import) provides the pinned Three.js package setup. Build from the desired commit with `python3 tools/build_enemy_visual.py --three-build-dir package/build`. Serve the MESHY-03 checkpoint and the new `Veilwards_EN-VIS-01-ANIM-01_Solo.html` as separate local URLs.

```sh
node tools/enemy_animation_evidence.cjs BASELINE_URL ALIGNED_URL test-results/enemy-animation --video
node tools/enemy_animation_benchmark.cjs BASELINE_URL ALIGNED_URL test-results/enemy-animation/benchmark.json
```

The browser trace compares published HTML bytes, authored movement tracks, per-figure stations and phases, and end-state authority. In the aligned build it compares rendering every tick against rendering every seventh tick. The capture tool exports synchronized 12 FPS JPEG sequences for video encoding. The benchmark records enemy controller CPU on simulation steps, enemy draw preparation and batching CPU, scene submission CPU, and frame-interval distributions.

## Limits of the experiment

The authority still has its own stops and turns. Viewer members recover within a local leash and may slow in tight passages. Rigid legs have approximate foot support on raised tiles. Oversized silhouettes can overlap in congested combat. Shadow correction, final visual and animation acceptance, and physical mobile review remain pending.
