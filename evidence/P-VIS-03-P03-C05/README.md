# P03-C05 · Unified Training Ground

**Owner playtest only.** [Download the offline Solo HTML](../../artifacts/P-VIS-03-P03-C05/Veilwards_P-VIS-03-P03-C05_Unified_Occupation_Solo.html?raw=true) and open locally. No production integration or release.

[Shared field](field1024.png) · [Portrait](field390.png) · [Landscape](field844.png) · [Engagement comparison](range.mp4) · [Carry](hand1.png) · [Lift](hand8.png) · [Lower](hand18.png) · [RTS](rts.png)

The field images are offline Chromium screenshots. The 9.28 s comparison and wand images are CPU reconstructions from actual Three meshes, camera and submissions. C04 left, C05 right. Archer then Mira, 40 ms steps, one frame per two steps, 12.5 fps at normal speed. Shadows, antialiasing and texture detail can differ. Both sides use the same focused roster. The close view moves Vanguard to x=6.35 for visibility.

## Try it

Press 1 and March, 4 and Wound left, 3 and Attack, then 2 and 1. Watch the units continue their earlier orders. Switch back to 4 to move the ally, wound the captain, cycle Additional or use Focused Mend. Reset restores the four groups and six dummies. Reset + ridge uses the existing obstacle course. The Training upgrade persists across resets.

Vanguard, Spearman, Archer and Mira start at x=7, 10, 4 and 8 respectively, all at z=5. Each occupies its own legal lane. We kept the normal six targets and moved the healer drill's Archer from (8,3) to its normal (4,5). Mira is the actual healer hero with four followers and captain slot 4. Only the selected role's controls change. Enemy taps are ignored for Mira.

## Scope and provenance

The isolated branch experiment/p-vis-03-p03-c05-occupation began on the destination at the exact C04 delivery. Verified before editing.

| Revision | Commit | Tree |
|---|---|---|
| C04 executable | c83ff881fcb6fc8f8480930f5bfc931c50c816b2 | 8d3f7ce0b1a8520c9c87eacd37dcefc945fa8586 |
| C04 delivery | 315651d8597c8f6973c55496100825a2799a9af1 | 14356e64a6671f4cc3ffaf40a31907ea9f769c61 |
| C05 executable | f41f6d2ab27a4f6941036e30459901beb485887f | 7fb43d4df24aeaf2f4302b943b08d2a02bd2f8ad |

C04 clean source rebuilt to SHA-256 `21e68392ce31146090ea2a597673f8028e9110f523a958cdb4aa96aa5cd36d8c`. Two clean C05 builds produced 2,663,356 bytes, SHA-256 `864cdd0fa133d409c81c383c55f972395f1887ba6cc947045c060ad47183c617`. The [branch receipt](RECEIPT.md) records the immutable delivery identity and remote download comparison.

Only the new opt-in builder and station part affect the candidate. No simulation, root, pathfinding, network, event, damage, upgrade or release changes. C04 supportArrival, gait, C03 movement gate, melee, C02 bow and emitted streak code are inherited. The wand follows secondGrip after palm capture with the original tilt reflected outward. Geometry and palette are unchanged.

## Range and occupation

The start and emission predicates use 0.80 times runtime s.range, from the displayed center, without tolerance. Archer 3.4 becomes 2.72 and Mira 3 becomes 2.40. Existing snapshots and sensing drive the approach. The ranged planner adapts melee's 1.20 advance, full/.67/.33 fractions, midpoint and endpoint ground tests, reserved goals and 1.25 station bound. The shared fluidStep retains .85 catch-up and 1.35 hard motion limits. Projected frontage and home depth stagger the posts. Alternatives test swept rank gaps and banner clearance. Only the local group is scanned. March homes remain separate and orders take priority.

40 ms replay, straight-line displacement in tiles from 0.04 through 2.44 s. Rear and front pairs follow slot order. Peak radius and minimum pair gap cover sampled frames over 4.6 s.

| Role and root distance | C04 rear / front | C05 rear / front | C05 center or captain | Peak radius / min gap |
|---|---|---|---|---|
| Archer 3.39 | .343 .346 / 0 0 | 1.298 1.265 / .684 .716 | .725 | 1.228 / .305 |
| Archer 2.72 | 0 0 / 0 0 | .722 .750 / 0 0 | .045 | .896 / .394 |
| Mira 2.99 | .330 .330 / 0 0 | 1.169 1.225 / .656 .589 | .682 | 1.218 / .344 |
| Mira 2.40 | 0 0 / 0 0 | .589 .615 / 0 0 | 0 | .721 / .347 |

At near max, both first volleys were suppressed. Archer first released at 2.40 s and again at 4.40 s. Mira first emitted at 2.20 s. All five participated in the second action at 40 ms. Archer held posts through the last sample. Mira can regroup after healing ends. At 20 ms Mira emitted 12 of 15 second-action lines. No forced catch-up or replay. Moving and departing targets can legitimately suppress every member.

**Packed example** in the all-out start, Mira follower 3 advanced but missed action 3 at 2.12 s in C04 (3.0767 > 3). C05 reached 2.3366, passed 2.40 and emitted at 2.24, 2.32 and 2.36 s. This is an intentionally packed initial arrangement. The obstruction case keeps the blocked rank suppressed. There is no guarantee of routing around an impassable strip.

[40 ms C04](P03-C0440.json) · [40 ms C05](focused540.json) · [20 ms](focused520.json) · [Irregular](focused59.json). Decision rows contain scenario, role, time, action or cue time, target, slot, start/emit, x, z, distance, threshold and pass. False means outside range. Observations include sampled positions, cancellations, drops, duplicate and range counts. All 48 paired cases matched authoritative traces across boundary, 80%, closer, all-out, exit, wall, moving and beyond. No out-of-range emission or unaccounted release in these trials.

## Verification

- [Comparisons](comparison.txt) and [checks](checks.txt). 84 motion trials, all 31,584 frames identical, including both boots. Matched C04 arrival, reverse, Hold and reissue traces. 45 drill digests and actions matched, including 30 unchanged melee pose hashes. Background Archer shots changed in the Vanguard close drill.
- 39 Archer trials matched gameplay, paths, orders and cues. 834 → 766 releases. No duplicate or phantom shots. Halfway checks .499/.500/.501 passed. Max bow seam 0.00000573. [39 paired heal runs](heals.jsonl) matched gameplay and event files. 978 → 969 pairs. Moving ally lost one three-line gesture per clock to range, with every denial independently counted. Surviving line times and target data matched. Max palm error 0.000000133. Self, captain only, casualty/revival, Mend, additional healing, switching, redraw and [edge cases](edges.txt) exercised. The forced saturation check intentionally exhausts the bow pool.
- [Shared replay](P03-C05-field.json) and [fixture-only reference](reference4-field.json). Matched 180 authoritative frames and combat events. Immediate selections checked ID and object continuity, orders, paths, coordinates, HP, upgrade, camera, event count and cue counters, including 1→4→3→2→1. Reset and ridge passed. All five lifted fully, with zero translation mismatch across 900 wand/palm samples.
- Offline Chromium 156 with SwiftShader passed keyboard, buttons and taps at 1024×768, 390×844 and 844×390. Three simulated pinch sizes had no unintended orders. Seven production Training containment tests passed. Physical touch, hardware WebGL performance and owner visual acceptance remain open.
- Standard verification passed 1,145 of 1,147. Only known RES-01 tests 1095 and 1096 failed. Ran all 32 benchmarks and exact Batch 1 separately, both passed. [Individual controller](individual.json) passed. Inherited A10 Spearman readiness 570 ms versus 450 ms remains open.

## 200 displayed figures

[Raw measurements](stress.jsonl) · [Pending arrows](pending.jsonl) · [Median and p95 by mode](comparison.txt). The final run repeated the harness after the other suites finished. Each row compares C04, C05, C05, C04. All 40 cases kept 200 visible, identical submissions and triangles, zero added paths and zero pool drops. C05 peaks were 193 arrows flying, 200 pending, 600 active line pairs and 600 pending. The mixed Warband run suppressed 119 arrows and 1,548 lines by range per pass.

| Active scene | C04 CPU median/p95 ms, two runs | C05 CPU median/p95 ms, two runs | Calls / triangles |
|---|---|---|---|
| Archer | 1.48/2.95, 1.54/3.41 | 1.10/2.56, 1.16/2.27 | 89 / 175420 |
| Mira | 1.58/3.78, 1.24/2.37 | 1.32/2.78, 1.71/4.17 | 131 / 284860 |
| Mixed | 1.39/3.15, 2.44/7.28 | 1.51/3.19, 2.64/6.61 | 114 / 230140 |

Mixed CPU medians increased on both passes. Mira and frame tails varied substantially. The software raster times in the comparison are CPU reconstruction costs. Hardware frame budget remains unverified. Heap snapshots and post-GC samples are proxies for allocation pressure. No per-allocation profiler was run. Pools and instanced geometry are unchanged.

## Reproduction

Use a clean delivery checkout with Node 24, Python 3, Playwright, Chromium, ImageMagick and ffmpeg. Build in the pinned source worktree because the HTML embeds the Git revision. Run checks from the delivery root. The evidence scripts overwrite their local measurements.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
git worktree add --detach ../c05-source f41f6d2ab27a4f6941036e30459901beb485887f
three="$PWD/dist/three"
(cd ../c05-source && python3 -B tools/build_miniature_unified.py "$three")
cmp ../c05-source/dist/*P03-C05*html artifacts/P-VIS-03-P03-C05/*html
sha256sum ../c05-source/dist/*P03-C05*html
U=tests/miniature/unified
python3 -B $U/prepare.py
bash $U/check.sh
python3 $U/boundary.py
bash $U/replay.sh
bash $U/film.sh
python3 $U/browser.py
bash $U/stress.sh
python3 $U/compare.py
node tests/individual-animation.mjs
python3 verify.py
# Run separately after the two known failures
node --test-reporter=tap tests/benchmark.test.mjs
node tests/compare_batch1.mjs tests/fixtures/v4451 >dist/batch.json
python3 -c 'import json; assert json.load(open("dist/batch.json"))==json.load(open("tests/fixtures/batch1-comparison.json"))'
THREE_BUILD_DIR="$three" node --test tests/training-damage-containment.browser.mjs
```
