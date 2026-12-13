# Veilwards · ENV-01-V01-C01

[Open the field atlas](index.html) · [Standalone Solo](Veilwards_ENV-01-V01-C01_Solo.html) · [Measurements](performance.csv) · [Audit](audit.txt)

This Tier 3 detached Wilderness pilot is ready for owner review. It retains Beachhead as the default and Eastern Front as the other expedition. The four 55 × 25 Wilderness plans are fixed. The original Wilderness remains in the frozen P05-C02 build. No changes were made to production NAV, progression, Campaign, multiplayer or release branches.

Choose a field to redeploy. Random starts a Wilderness run using one unsigned 32-bit browser crypto draw modulo four. Immediate repeats are allowed. The selected ID is shown in the selector, with the draw in Performance and the tooltip. Replay by opening the standalone with ?seed=7 for W04, or ?variant=W02 to select directly. Valid explicit IDs take precedence. No map uses the seed to generate terrain. Cosmetic controls persist independently. A new Wilderness run restores that plan's authored sizes. Reset keeps the current field. B and N open architecture and nature. Click a formation and right-click the ground or a target. Right-drag rotates, the wheel zooms and Space pauses.

## Authored layouts


### W01 · Woodland Crossing

Follow the winding center path, climb through the cloister arch or turn south along the wood line. The original road and ruin clusters anchor the new wooded shelves.

[![W01 overhead](views/W01-top.png)](views/W01-top.png)

[Connected area](views/W01-nav.svg) · [Gameplay](views/W01-play.png) · [Landmark](views/W01-landmark.png) · [March trace](W01-march.json)

### W02 · Broken Highlands

Two high rock masses divide the valley. The north shelf reaches 2.81 tiles above datum. Use the central saddle to switch between the upper trail and the valley floor.

[![W02 overhead](views/W02-top.png)](views/W02-top.png)

[Connected area](views/W02-nav.svg) · [Gameplay](views/W02-play.png) · [Landmark](views/W02-landmark.png) · [March trace](W02-march.json)

### W03 · Forgotten Settlement

The paved street takes the direct line through two gates. The orchard and lower courts give formations room to regroup on either side of the settlement.

[![W03 overhead](views/W03-top.png)](views/W03-top.png)

[Connected area](views/W03-nav.svg) · [Gameplay](views/W03-play.png) · [Landmark](views/W03-landmark.png) · [March trace](W03-march.json)

### W04 · Deepwood

Opposing wooded ridges bend the main approach into an S. Shortcuts cut across the north of the first ridge and south of the second.

[![W04 overhead](views/W04-top.png)](views/W04-top.png)

[Connected area](views/W04-nav.svg) · [Gameplay](views/W04-play.png) · [Landmark](views/W04-landmark.png) · [March trace](W04-march.json)

## Reachable ground

One sample per tile center across the full 1,375-cell rectangle. Terrain excludes cliffs. Eligible also excludes solid centers with the existing 0.13-tile margin. Connected subtracts pockets outside the deployment component. Percent uses all 1,375 cells as denominator. This measures orderable grid area, not continuous surface area. The independent flood checks actual segment intersections and diagonal corner clearance. The viewer’s A* reached all 3,133 open nodes from their respective central clearings. Each deployment had a clear position and a connected nearest node. [Coordinates, restricted cells, routes and pockets](survey.json)

| Field | Terrain | Eligible | Pockets | Connected | Share | Height range |
|---|---|---|---|---|---|---|
| W01 | 885 | 843 | 10 | 833 | 60.6% | 0.00–1.06 |
| W02 | 845 | 810 | 4 | 806 | 58.6% | 0.04–2.81 |
| W03 | 809 | 751 | 2 | 749 | 54.5% | 0.00–0.98 |
| W04 | 776 | 747 | 2 | 745 | 54.2% | 0.05–0.83 |

The annotated maps share the vertical camera footprint. Primary and branch lines are A* legs through selected waypoints, not scripted gameplay paths. Rings mark clearing samples. Blue and red points mark deployments. Crosses are excluded pockets. Dark dots locate the cross-sections below. The authoritative movement grid includes diagonal masks beyond the orthogonal edge marks drawn in the atlas. Raised wooded shelves use the ordinary cliff obstacle, wall geometry and optional turf colors. Reducing density leaves the banks. No canopy blocks a move.

## March and attack tests

The measured maximum separation between two friendly roots in one stationary formation was 1.065 tiles. The inherited regiment occupancy diameter is 0.88. The table gives contiguous north–south runs of open, vertically connected centers at selected crossings, rather than a guaranteed physical clearance along an entire path. Each entry is (x,z) followed by the number of cells. The one-cell Orchard gate is intentional. The three-cell Deepwood shortcuts are optional. The ordinary sampled approaches provide wider alternatives.

| Field | Sample widths | Arrived | Time s | Slowed ticks¹ | Peak contact² | Root samples |
|---|---|---|---|---|---|---|
| W01 | (14,11) 7 · (38,14) 10 · (21,14) 17 | 24 | 29.04 | 4044 | 0 | 2800 |
| W02 | (14,16) 5 · (14,5) 6 · (41,18) 6 | 24 | 31.98 | 6996 | 1 | 3000 |
| W03 | (16,12) 1 · (15,4) 5 · (14,21) 5 | 24 | 35.04 | 10137 | 2 | 3000 |
| W04 | (12,16) 6 · (14,4) 3 · (40,8) 5 · (40,20) 3 | 24 | 36.39 | 9870 | 3 | 3200 |

¹ Formation-ticks with occupancy multiplier below 0.999 during the converging order. ² Maximum friendly groups in one sampled frame with a root within a 0.005-tile axial probe of a solid. This is a compression indicator. It does not measure limb overlap.

[Movement evidence](move.json) uses default deployments, four repetitions of the six-group friendly roster and 48 hostile groups, with 16 each of Swift, Wisp and Brute. That gives 104 friendly and 96 hostile visible models. At 50 models one selected group followed a waypoint itinerary. At 200, all 24 friendly formations received one spaced order toward (6,12). Each reached its assigned goal. No route failed and no recorded blocked timer exceeded 0.5 s. The Orchard gate registered 19 friendly centers within the crossing window. Five used other paths. The other intact arches and the Deepwood broken entry were checked directly with A*. The replay shows actual sampled centers every ten 30 ms steps plus final goals.

For a separate targeted order, one hostile was placed at (6,12) and the first friendly group attacked from deployment. Each field registered a hit. Normal marching ran for 18 simulated seconds and combat for 45 per field. Health, unit counts and center clearance were checked during motion. Ground-root samples cover the mass march, attack and normal activity at selected frames, totaling 12,000 roots. No sampled penetration or casualties occurred. This is not exhaustive mesh or per-frame verification. Narrow entries can bunch models. Arms, equipment and upper bodies can overlap scenery.

## Switching, rendering and controls

[Controls](controls.json) covers five real draws, equal bins for the first 65,536 integer seeds, 18 field changes with a pending order, identical authored, placement and navigation hashes on re-entry, and matching renderer resource counts between the last two cycles. Low with no visible props or buildings, high at half density with building shadows, and medium at full density retained routes to all open nodes. [Dimension checks](edits.json) exercised 36 Wilderness size controls at their extremes. The inherited Beachhead transaction rejected occupied and goal-conflicting growth, recalculated a live route, reopened a shortened route and delivered the group to its destination after re-extension.

The [rotation check](turn.json) sampled one projected tower-cap or roof point per field at 15-degree steps through 360 degrees, medium geometry, isolated batches and shadows off. Each red-channel range was zero. The atlas adds ordinary views and opposite landmark angles with building shadows enabled. Kit and assembly sources are byte-identical to P05-C02. This does not exclude all angle-dependent artifacts. The existing cliff fade can soften a whole bank. The deferred policy still permits hidden solid trunks, boulders or buildings. Visibility does not alter collision. Bridges are cosmetic.

[Beachhead and Front](legacy.json) retained their field source, terrain heights, controls, movement and invulnerability in smoke tests. [Live viewer](live.json) tested the standalone bytes offline without test hooks, camera and panel inputs, both URL selection modes and nine header widths from 320 to 1,440 pixels. Chromium policy blocked direct file URL navigation. The ordinary viewer was loaded from bytes and query tests used locally intercepted documents. No external requests were observed. No physical device, desktop GPU or mobile acceptance is claimed. [Regression results](regression.txt) contain 21 passing scoped checks.

## Performance

Chromium 156.0.8078.79 on x86-64 Linux in a two-CPU-quota Cloud environment used ANGLE Vulkan SwiftShader. All fields used 576 × 360 pixels, medium models, full density, master and nature shadows on, building shadows off and the authored palettes. Camera span was 21 with yaw −0.39. The same [profile script](profile.cjs) ran on the accepted P05-C02 standalone and this build. Field CPU measures an empty selection. Ready includes its first render and synchronous readback. Geometry estimates include shared libraries, instances and current terrain buffers. Ground textures remain 2255 × 1025, 12,321,736 bytes or 11.75 MiB including RGBA8 mipmaps, within the 2304 cap.

| Field | Props | Modules | Cliffs | CPU ms | Ready ms | Geometry bytes |
|---|---|---|---|---|---|---|
| wild | 409 | 61 | 142 | 349 | 1579 | 2437482 |
| W01 | 458 | 61 | 490 | 403 | 2454 | 2775354 |
| W02 | 317 | 32 | 530 | 490 | 1289 | 2820930 |
| W03 | 310 | 223 | 566 | 344 | 1334 | 2818554 |
| W04 | 563 | 24 | 599 | 293 | 1632 | 2875902 |

The baseline is labelled wild. Frame times include one 1/30 s simulation update, rendering and synchronous readback. We measured four frames after 30 simulation steps (600 for combat) and one warm frame. Tick time excludes rendering, with three 300-step blocks after a warm block and 60 lead-in steps per block. Parentheses show observed minima and maxima. Values rounded to 0.000 are below useful timing precision. [Frame samples](profile.json) · [P05 frames](base-profile.json) · [Tick samples](ticks.json) · [P05 ticks](base-ticks.json)

| Field | Load | Draws | Triangles | Mean frame ms | Median tick ms |
|---|---|---|---|---|---|
| wild | 0 idle | 63 | 278162 | 748 (715–774) | 0.004 (0.004–0.011) |
| wild | 100 idle | 401.25 | 489889 | 1227 (1119–1393) | 0.573 (0.367–0.658) |
| wild | 200 march | 749 | 700704 | 2152 (1543–3526) | 1.669 (1.444–1.849) |
| wild | 200 combat | 770.5 | 701992 | 3185 (2960–3534) | 2.048 (1.705–2.633) |
| W01 | 0 idle | 72 | 329008 | 1820 (1143–3155) | 0.002 (0.001–0.008) |
| W01 | 100 idle | 408.25 | 539561 | 2842 (2103–4283) | 0.284 (0.264–0.305) |
| W01 | 200 march | 758 | 750928 | 1726 (1637–1808) | 1.337 (1.048–1.764) |
| W01 | 200 combat | 778 | 751669 | 1996 (1696–2417) | 0.640 (0.607–0.702) |
| W02 | 0 idle | 62 | 225682 | 677 (646–737) | 0.000 (0.000–0.000) |
| W02 | 100 idle | 398.25 | 436995 | 1197 (1078–1310) | 0.141 (0.096–0.217) |
| W02 | 200 march | 770 | 648692 | 1574 (1480–1715) | 0.511 (0.490–0.733) |
| W02 | 200 combat | 762 | 649527 | 1747 (1484–2027) | 0.604 (0.575–0.632) |
| W03 | 0 idle | 76 | 243972 | 743 (652–803) | 0.000 (0.000–0.000) |
| W03 | 100 idle | 412.25 | 453747 | 1159 (1122–1182) | 0.130 (0.125–0.157) |
| W03 | 200 march | 764 | 665444 | 1503 (1444–1563) | 0.517 (0.456–0.824) |
| W03 | 200 combat | 782 | 665855 | 1512 (1408–1588) | 0.613 (0.603–1.173) |
| W04 | 0 idle | 66 | 419772 | 1192 (1006–1460) | 0.000 (0.000–0.001) |
| W04 | 100 idle | 402.25 | 629907 | 1724 (1559–1850) | 0.128 (0.110–0.129) |
| W04 | 200 march | 765 | 841604 | 2918 (2394–3694) | 0.501 (0.467–0.503) |
| W04 | 200 combat | 761 | 841995 | 2061 (1911–2292) | 0.613 (0.606–0.642) |

### Performance follow-up

W01 and W04 were the most expensive empty fields. Relative to P05, W04 submitted 141,610 extra triangles at full density. Of those, 125,720 came from vegetation and rock instances including their shadow work. W01 added 50,846 triangles with 36,400 from those instances. The remaining cost includes the larger cliff footprints. The table isolates the change by setting density to zero without changing collision or the camera. Each pair uses a warm draw and three timed readbacks. The second run reverses variant order. Times are mean milliseconds. [First comparison](recheck.json) · [Reverse order](reverse.json) · [P05](base-recheck.json) · [P05 repeat](base-repeat.json)

| Field | Full tris | Zero tris | Full ms A · B | Zero ms A · B |
|---|---|---|---|---|
| wild | 278162 | 22002 | 1208 · 655 | 329 · 146 |
| W01 | 329008 | 36448 | 1572 · 1068 | 414 · 353 |
| W02 | 225682 | 34482 | 639 · 574 | 349 · 275 |
| W03 | 243972 | 45412 | 850 · 1141 | 330 · 433 |
| W04 | 419772 | 37892 | 1012 · 1017 | 258 · 321 |

Some initial measurements overlapped other browser work, including the first baseline follow-up. Software timing varied markedly with load and test order. The geometry increase and extra work on the wooded layouts are real. The frame data do not establish a hardware speedup or a stable FPS estimate. The paired runs also include extra simulation timings for march and combat. The larger wooded fields remain the principal hardware review item. No physical hardware figures are inferred.

## Recovery and scope

[Source and rebuild guide](README.md) · [Clean clone result](rebuild.txt) · [Incremental Git bundle](ENV-01-V01-C01.bundle) · [Checksums](SHA256SUMS)

The next Act's preceding finale should retain space for broad maneuvering. No finale was implemented. Authoritative placement, navigation versioning, objective accessibility and multiplayer synchronization remain future integration decisions. No owner acceptance, merge or production release is implied.
