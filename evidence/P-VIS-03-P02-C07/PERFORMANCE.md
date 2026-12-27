# Cost of turning and recovery

**Keep the performance gate open.** I reproduced the preparation allocation signal. I also found a separate, phase-specific recovery cost that needs investigation. I would retain C06 for visual comparison and C05 as the technical checkpoint. These samples do not establish an Android budget or retained memory.

## Workload and sampling

[Runner](../../tests/miniature/recovery/cost.py) · [first pass](cpu.log) · [repeat](repeat.log) · [readback](render.log) · [GC](gc.json) · [hot paths](hot.log)

Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, 320 × 240, seed 51, 40 ms simulation. Two displayed Alphas, five bodies each, the actual maximum of the playground's batches. Traffic sends both to (8,8) with a hostile dummy. Fight uses both target lanes. The supplemental order fixtures add larger simulation rosters separately. No extra displayed bodies were synthesized.

Each build warmed for 20 measured-path ticks per job before interleaving. Per reset, steady, reversal and fight start after 38 ticks, traffic after 60. Arrival samples diagonal approaches from tick 97 through 176 including quiet, rematch and the end of recovery. Idle starts after 450 ticks. CPU tests use three blocks per build, 192 frames per workload or 240 for arrival. The second series ran with reduced concurrent work. Viewer wraps individual preparation and squad drawing. Tick includes update and viewer submission to the CPU batches. The quantized timer can round short calls to zero.

### First CPU run 

[Frames](cpu.json) in milliseconds, median/p95.

| Job | C05 viewer | C06 viewer | C07 viewer | C05 tick | C06 tick | C07 tick |
|---|---:|---:|---:|---:|---:|---:|
| steady | 0.100/0.300 | 0.100/0.245 | 0.100/0.245 | 0.200/4.070 | 0.100/0.445 | 0.100/0.400 |
| arrival | 0.100/0.400 | 0.100/0.305 | 0.100/0.620 | 0.200/0.910 | 0.100/0.705 | 0.100/1.200 |
| idle | 0.100/0.300 | 0.100/0.200 | 0.100/0.245 | 0.100/0.445 | 0.100/0.300 | 0.100/0.400 |
| reverse | 0.100/0.300 | 0.100/0.490 | 0.100/3.400 | 0.100/0.645 | 0.200/1.845 | 0.100/5.480 |
| fight | 0.200/3.235 | 0.200/1.900 | 0.200/3.190 | 0.400/4.140 | 0.400/4.105 | 0.300/7.095 |
| traffic | 0.200/1.445 | 0.200/1.545 | 0.200/2.505 | 0.300/3.160 | 0.500/3.470 | 0.300/5.235 |

### Repeated CPU run 

[Frames](repeat/cpu.json) in milliseconds, median/p95.

| Job | C05 viewer | C06 viewer | C07 viewer | C05 tick | C06 tick | C07 tick |
|---|---:|---:|---:|---:|---:|---:|
| steady | 0.000/0.200 | 0.100/0.300 | 0.100/0.300 | 0.100/0.400 | 0.100/0.500 | 0.100/0.600 |
| arrival | 0.000/0.200 | 0.100/0.500 | 0.100/0.400 | 0.100/0.300 | 0.200/0.915 | 0.200/0.700 |
| idle | 0.100/0.345 | 0.100/0.200 | 0.000/0.100 | 0.100/0.500 | 0.100/0.300 | 0.100/0.200 |
| reverse | 0.100/0.200 | 0.100/0.200 | 0.100/0.245 | 0.100/0.300 | 0.100/0.200 | 0.100/0.300 |
| fight | 0.100/0.400 | 0.100/0.400 | 0.100/0.400 | 0.200/0.600 | 0.200/0.590 | 0.200/0.600 |
| traffic | 0.100/0.300 | 0.100/0.345 | 0.100/0.300 | 0.200/0.500 | 0.200/0.445 | 0.200/0.500 |

### Full render with synchronous pixel readback 

[Frames](render.json) in milliseconds, median/p95.

Two runs of eight frames per build in forward then reverse order. Arrival here covers just ticks 97–104. The complete tick includes software rendering and readback. Other concurrent jobs varied during collection. Calls, triangles, geometries, textures, actor counts and route lengths matched frame by frame.

| Job | C05 viewer | C06 viewer | C07 viewer | C05 tick | C06 tick | C07 tick | Median calls / triangles |
|---|---:|---:|---:|---:|---:|---:|---:|
| steady | 0.450/2.800 | 0.400/3.200 | 0.400/11.625 | 726.400/1118.300 | 594.550/822.925 | 461.650/848.300 | 20 / 18980 |
| arrival | 0.250/4.225 | 0.200/0.450 | 0.450/0.925 | 656.850/1478.750 | 527.100/902.650 | 458.350/692.600 | 20 / 18980 |
| idle | 0.200/0.450 | 0.200/0.525 | 0.350/7.700 | 417.700/894.950 | 347.450/663.875 | 382.200/599.450 | 20 / 18980 |
| reverse | 0.200/0.775 | 0.300/4.450 | 0.400/1.275 | 428.900/543.450 | 400.800/641.400 | 400.350/755.825 | 20 / 18980 |
| fight | 0.550/6.025 | 0.500/6.925 | 0.500/6.150 | 409.150/953.975 | 552.350/1692.325 | 305.450/695.475 | 45 / 25572 |
| traffic | 0.400/2.150 | 0.400/27.500 | 0.350/3.900 | 336.950/818.525 | 418.800/674.900 | 223.800/314.725 | 39 / 22308 |

## Sampled allocations and garbage collections

Separate Chromium heap sampling at 512-byte intervals includes collected objects. Four resets per job include warm-in, 20 further ticks or 72 for arrival. Each cell gives first and repeated estimates in decimal kB. C06 self sums observePlant, pivotRoom and turningStep on C06. C07 self sums observeArrival, settleMiniature and applySettlePose on C07. The GC column counts timeline MinorGC and MajorGC events in another four-reset workload for each build.

| Job | C05 total | C06 total | C07 total | C06 self | C07 self | GC 5 / 6 / 7 |
|---|---:|---:|---:|---:|---:|---:|
| steady | 7889.6/7936.4 | 8026.3/8032.7 | 7416.5/7949.9 | 77.2/63.8 | 0.0/0.0 | 1 / 0 / 1 |
| arrival | 15968.6/16191.7 | 16668.6/16435.3 | 17209.2/18344.8 | 78.3/68.4 | 629.2/625.4 | 1 / 1 / 1 |
| idle | 31203.5/31244.2 | 31292.5/31435.2 | 32132.8/32330.4 | 18.7/16.6 | 205.7/186.8 | 3 / 3 / 4 |
| reverse | 5432.9/5506.3 | 7062.1/7068.2 | 7384.3/7638.9 | 490.9/467.8 | 0.0/0.0 | 1 / 1 / 0 |
| fight | 9946.9/10272.4 | 10194.1/10213.6 | 10302.1/10370.1 | 71.0/64.3 | 0.0/0.0 | 1 / 1 / 1 |
| traffic | 11138.8/11373.1 | 10921.0/10914.5 | 11244.4/11401.5 | 65.8/61.1 | 0.0/0.0 | 2 / 1 / 1 |

[Heap attribution](heap.json) · [repeat](repeat/heap.json) · [GC timing](gc.log). Full sampled profiles sit beside each summary.

- **C05 → C06.** Reversal readback viewer median rose from 0.20 to 0.30 ms. The original 0.10 → 0.30 ms CPU-only result did not repeat here. Both CPU runs gave 0.10 → 0.10 ms. The heap signal was clearer, with 491 and 468 kB directly sampled under preparation functions. The original hot test, 20,000 evaluations of one active C06 pose after warmup, attributed about 955 kB to observation, 751 kB to turning and 242 kB to hypot. Resets alone cannot explain this.
- **C06 → C07.** Arrival CPU medians matched at 0.10 ms. First viewer p95 doubled, then fell below C06 on repeat. Full-render arrival viewer median rose 0.20 → 0.45 ms over 16 samples. Arrival heap self estimates of 629 and 625 kB, mostly in settleMiniature, justify keeping the gate open. The idle jobs also include the approach. In a separate 500 already-planted tick sample after 500 warm ticks, none of the named functions attracted direct samples. The extra transforms still run on each submission.
- **C05 → C07.** Reversal readback viewer median doubled from 0.20 to 0.40 ms. Without readback the median stayed 0.10 ms. Combined reversal and arrival heap totals increased in both series. C07 added no direct sampled recovery allocation in the reversal window, although preparation attribution varied between builds. There is no basis to assume those differences cancel. Timing tails changed considerably when concurrent work declined.

Before considering adoption, isolate numeric boxing and JIT effects in scalar history writes and distance math, and compare a preinitialized fixed history layout against these exact pose traces. Sampling cannot identify an exact allocation count or prove a leak. No C06 optimization or diagnostic substitution is in the playable. Physical Android and live co-op remain outstanding.
