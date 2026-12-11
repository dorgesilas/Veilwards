# OPT-01 implementation and verification

## Shadow correction

C04 sent only the enemy rigid torso to the directional shadow map. The receiver architecture draws cast shadows over terrain and eligible large objects while unlit figure paint stays separate. Checkpoint A adds the two existing instanced leg sections to the same caster set, using the same world transforms as the visible feet. Arms and the Wisp sword remain outside the caster set. The change keeps the existing receiver policy, bias, render passes, mobile shadow budget and shadow toggle.

Matched standing, elevation and collapse captures show the effect of the new casters. They preserve full pose matrices, rendered geometry and authority. The shadow toggle disables the enemy caster submissions. In the primary combat scenes, the shadow draw average rises by six, two batches per visible archetype, while the main draw count stays fixed. Example shadows-on triangle cost is about 4,045 additional submitted triangles in the 25-army combat workload. [Comparison images](shadow-comparison.png)

## Controller and allocation

The controller skips the final offset commit when the request and carried velocity are both zero. Terrain tests reuse the same rounded tile height for a short step that remains in one cell. Crossings keep the blocker, height and corner tests. Station planning reuses the current heading basis, while the preparation path shares its observed target distance between commitment, planning and attack anticipation. Cadence, target gates, deadlines, clearance limits and station reassignment remain those of C04.

The neighbor grid was already lazy and tick-scoped. Extending it across ticks could leave positions stale during congestion. Broader station caches and replanning throttles add invalidation work around formation changes, terrain recovery and combat commitments. OPT-01 keeps those paths live. The renderer already filters visible groups. Adaptive cadence, distance-based pose changes and geometry LOD were reviewed as future possibilities. The delivered changes keep full pose updates and the accepted silhouettes.

## Geometry and instance buffers

The importer keys each vertex on exact Float32 position, source color and source normal within its section. Distinct color and normal values keep hard edges intact. Face order and winding are preserved, and Wisp's sword retains its own authored face records. The runtime keeps baked directional shading and the singular red eyes. A separate importer check expands the indices and compares every source normal, position and vertex color bit. All 15 expanded runtime position and baked color arrays match Checkpoint A, as do the resulting index-expanded triangle streams and the deterministic canvas capture.

| Meshy model | Vertex records before → after | Indices before → after | Triangles | Active geometry bytes before → after |
| --- | ---: | ---: | ---: | ---: |
| Swift | 1,362 → 1,362 | 0 → 0 | 454 | 32,688 → 32,688 |
| Wisp, including sword | 2,328 → 732 | 0 → 2,328 | 776 | 55,872 → 22,224 |
| Brute | 2,808 → 2,808 | 0 → 0 | 936 | 67,392 → 67,392 |
| Roster | 6,498 → 4,902 | 0 → 2,328 | 2,166 | 155,952 → 122,304 |

Uploaded geometry storage includes Float32 XYZ, Float32 RGB and 16-bit indices. Source normals feed baked shading. The storage estimate excludes driver overhead and render targets. Wisp geometry storage falls 60.2%, and shared roster geometry storage falls 21.6%. Wisp's supplied mesh accounts for 740 triangles and the existing sword adds 36. The initial experiment forcing indexing across all five sections would have increased Swift's upload storage by 2,028 bytes and Brute's by 4,488. The importer now retains expanded records when an index would cost more than it saves.

Enemy paint uses the existing vertex colors directly, omitting the white per-instance color attribute. Each rigid section now needs 64 bytes of instance data instead of 76, cutting active range size and instance capacity storage 15.8%. A five-section figure uses 320 rather than 380 bytes. The matrix stays dynamic for movement, strikes and casualties. Shared geometries and material reuse remain in place. The shared batch allocator still supplies per-instance color for allied rendering.

## Visual and gameplay verification

The exact browser regression compared 162 cases across the three occupation presets. It included three visual sizes, three allied opponent types, cardinal and diagonal placement and every enemy archetype. Nine mixed pose traces compare displayed trajectories and authority at each sample. The live paired replay sends 13 Kael movement orders through the normal solo controls against Swift, Wisp and Brute, including direction reversals, mixed pursuit and withdrawal. The close-up replay tests real Allied hits on Swift from diagonal and cardinal positions, sustained passive retaliation, then release outside reach. Swift retained the C04 maximum measured local station speed of 1.08 tiles per second in those replays. The live runs have distinct simulation input sampling, so event counts can legitimately differ. The matched conditions establish authoritative and attack-ledger equivalence.

The accepted scope includes uneven-terrain recovery, individual attack anticipation and facing, casualty transforms, scale controls, and the original and basic presentations. Exact comparisons cover the redesigned occupation paths. The ordinary laboratory replay still shows momentary differences between rendered body contact and anchor eligibility around the reach boundary at its recorded render rate. The same effect appears in C04. The previous C04 occupation rules govern the resulting commitments.

The repository passed 1,147 gameplay checks, 32 benchmark checks and the exact Batch 1 numerical comparison. A disconnected Chromium context loaded the self-contained HTML, booted the Training Ground and made zero external requests. The cloud browser's administrator policy blocks direct file-URL navigation. Use the downloaded standalone HTML on the target device for the final file-opening and visual acceptance review. [Live footage](live-regression.mp4) · [Original captures and test traces](Veilwards_EN-VIS-01-OPT-01_Evidence.zip)

## Performance interpretation

In the 50-army dense test with shadows on, the optimized controller averaged 0.284 ms per simulation step versus 0.421 ms in C04. Submission P95 improved from 530.0 to 493.8 ms. The more heavily instrumented profiles showed higher congestion timings in some runs, so the controller was timed again with a single probe and rendering disabled. Its median run mean was 0.330 ms versus 0.342 for C04 in the 100-army dense workload, and 0.155 ms versus 0.167 in the 50-army mixed workload. The ranges overlap. The optimization benefit varies with the workload and is smaller in the isolated controller reruns.

The single-window idle and 200-army march checks showed lower submission rates for OPT-01 in some settings. No draw or triangle changes occurred with shadows off. These short windows verify workload coverage and leave the size of any frame-rate change uncertain. In the interleaved 25-army, shadows-on recheck, OPT-01 had faster medians but P99 of 639–644 ms versus 530–601 ms for C04 and 434–460 ms for Checkpoint A. With 63 intervals per run, P99 is the single longest interval. The original 1,890 ms outlier did not recur. The recheck establishes a remaining worst-frame concern in this software workload, with insufficient evidence to assign it to an individual optimization. [Benchmark](benchmark.md)

## Review limits

The additional selective shadow casting has a real batch and triangle cost. Headless SwiftShader frame rates and frame-time tails vary with software workload and scheduling. Indexed geometry savings follow from the measured buffers, but these captures cannot establish physical GPU throughput, shader power cost, garbage collection time or thermal behavior. No hardware-accelerated browser or physical mobile performance was measured. Use the same device and comparison settings to validate performance before considering adoption. [Benchmark](benchmark.md) · [Physical mobile verification](physical-mobile-verification.md)
