# P03-C06 · Engagement eligibility

**Isolated Training Solo for owner playtest.** [Download the offline HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/17b9d41466d3423685744416f98097a2a7977c71/artifacts/P-VIS-03-P03-C06/Veilwards_P-VIS-03-P03-C06_Engagement_Eligibility_Solo.html) and open locally. No production integration, merge or release.

[Normal-speed comparison](https://raw.githubusercontent.com/dorgesilas/Veilwards/17b9d41466d3423685744416f98097a2a7977c71/evidence/P-VIS-03-P03-C06/park.mp4) · [C05 trace](https://github.com/dorgesilas/Veilwards/blob/17b9d41466d3423685744416f98097a2a7977c71/evidence/P-VIS-03-P03-C06/P03-C05-park.json) · [C06 trace](https://github.com/dorgesilas/Veilwards/blob/17b9d41466d3423685744416f98097a2a7977c71/evidence/P-VIS-03-P03-C06/P03-C06-park.json) · [Boundary and exit checks](limits.txt)

## Owner case

C05 let sensed enemies and patients authorize individual station movement before the group could act. C06 checks the live target's identity in the existing local neighbor grid and tests root reach before reserving a post. It clears obsolete claims before any peer plans. Figures can still face a sensed target. The existing fluid controller handles return. Mira's awareness alone no longer blocks settling. A queued primary can finish after healing to full. Self-heals never cause pursuit.

Only the new opt-in builder and viewer part affect the executable. No changes to gameplay, paths, fixture layout, controls, sensing cadence, station geometry, models, cue timing, arrival or production. Cue coordinates still gate individual starts and emissions at exactly 0.8 times runtime range (2.72 Archer, 2.40 Mira). Live references are only for movement. [Real scheduler trials](limits.txt) passed at 3.401 for Archer and 3.000 for Mira and rejected a further 0.00001 tile for each.

The clip shows C05 left, C06 right, Archer first and Mira from 17.16 s. CPU reconstruction from the Training scene buffers and camera, default RTS span 16.6, 40 ms steps sampled every third frame. Shadows and effects can differ from live Chromium. In each half the group holds for 5 s, moves from z=5 to 6 by normal order, holds again at 8.4 s, then the test moves the target beyond range at 9.6 s and back near maximum at 14 s. Each run uses the same four groups, input, clock and seed across versions. Only harness target positions and wounds are staged.

| 40 ms trial | Archer | Mira |
|---|---:|---:|
| Initial root distance | 3.46 | 3.06 |
| C05 maximum forward advance beyond home | 1.228 | 1.156 |
| C05 member frames with reservation outside | 187 | 199 |
| C06 outside reservations / advance / emissions | 0 / 0 / 0 | 0 / 0 / 0 |
| Root distance after Move | 2.46 | 2.06 |
| First C06 emission from trial start | 7.56 s | 7.36 s |
| C05 → C06 total arrows or line pairs over 17.2 s | 22 → 15 | 56 → 30 |

Earlier C05 positioning could qualify more figures at the first cue during travel. C06 correctly missed that opportunity in these runs. Real impacts and heals were identical. The next eligible scheduled cues fired. At 20 ms Mira delivered 27 pairs, versus 30 at 40 ms and irregular timing. All three clocks had zero outside claims on the initial Hold. At live exit an already authorized arrow can still release at its old snapshot.

A separate sustained 5 s near-limit engagement reached 1.242 and 1.067 tiles of forward displacement respectively. After target exit both returned to their own homes with zero final error and largest 40 ms steps of .0745 and .068 tiles. Both reclaimed posts on re-entry and dropped them on Move. Two simultaneous targets, replacement, removed identity, death, retirement, healthy engaged ally then wound and invalidation passed. Moving the target out at .20 s allowed all five authorized arrows and 15 healing pairs to complete.

## Evidence and limits

- [Comparison results](comparison.txt) and [verification](checks.txt). The parked runs compared per-step authoritative traces byte for byte, including position, heading, velocity, routes, orders, ownership, lifecycle, path count, RNG, HP, effects and event history. Frame rows give elapsed ms, root z, target z, distance, spatial eligibility, HP, member rows and cumulative emissions. Member rows give slot, x/z offsets, reservation, C06 live engagement ID and displacement from home. Gates give time, target, action or shot time, slot, stage, distance, personal limit and decision. A false gate means range suppression.
- [40 ms C05](focused540.json) · [40 ms C06](focused640.json) · [20 ms](focused620.json) · [Irregular](focused69.json). The 48 paired focused trials matched authoritative rows. At 40 ms near max, 9 arrows and 15 pairs emitted. The obstructed strip reduced this to 6 and 9. Blocked members keep the ordinary suppression rules. No added routings or expired cue replay.
- 84 motion trials and 31,584 frames matched exactly. Arrival and Vanguard replays matched. All 45 drill digests, actions and shots matched, including all 30 melee pose hashes. Archer flank poses changed with eligibility. 39 Archer trials retained 766 releases with the same interruptions, including .499/.500/.501 draw tests. [39 paired heal cases](heals.jsonl) matched gameplay, 969 line pairs and their timing and targets, including self, Mend, full heals, captain-only, additional healing and revival. Maximum palm error 0.000000133.
- [Shared field](field1024.png) · [Switch](switch1024.png) · [Portrait](switch390.png) · [Landscape](switch844.png) · [Continuity](P03-C06-field.json). Chromium with SwiftShader tested offline March, wound, 1→4→3→2→1, buttons and touch-sized views. Simulated pinch issued no orders. Paired shared replay matched 180 frames with selection continuity, camera, HP, IDs, orders, upgrades, cue counters, Reset and ridge. All five lifted, zero wand/palm separation in 900 samples, 30 rises and falls.
- [200 visible figures](stress.jsonl), C05/C06/C06/C05 order. Active Archer C06 median/p95 viewer CPU 1.15/2.45 and 1.08/1.88 ms. Mira 1.07/2.09 and 1.57/3.42. Mixed 1.62/4.09 and 1.55/2.83. Outside Mira rose from .98/2.28 and .92/1.96 to 1.35/2.68 and 1.31/2.80. Outside Archer and Mira reservation samples fell from 6,556 and 5,700 to zero. Matching calls and triangles throughout, no path calls or pool drops. The synthetic mixed stress injects heals across 3.36 tiles, outside healer reach. All 2,400 lines were range-suppressed in C06 versus 1,548 in C05. The in-range Mira load retained all 4,800 rises. CPU reconstruction and software WebGL do not establish physical mobile performance.
- [Individual animation](individual.json) and seven Chromium Training containment cases passed. Standard verification had only inherited RES-01 failures 1095/1096, 1,145 of 1,147 passed. All 32 benchmarks and the exact Batch 1 comparison passed separately. A10 Spearman readiness remains open at 570 ms versus 450 ms. Owner playtest and device performance remain open.

## Provenance

| Stage | Commit | Tree |
|---|---|---|
| C05 executable | f41f6d2ab27a4f6941036e30459901beb485887f | 7fb43d4df24aeaf2f4302b943b08d2a02bd2f8ad |
| C05 delivery and branch base | 34c41af43a4eb1903696d378a97a6cbede5d215e | 4c31e0a49dd564bfffbdf3602dfbf8028339a79a |
| C06 clean executable | a10cbd2c4bad563f2cc3bc5c486a77e3420991ea | 21699b750e91a2cde334919cee3ce8b45149f7f6 |
| C06 delivery | 17b9d41466d3423685744416f98097a2a7977c71 | d1e3449775b6983401070563c6aeb3067121c218 |

Before edits, the clean C05 build matched 2,663,356 bytes and SHA-256 `864cdd0fa133d409c81c383c55f972395f1887ba6cc947045c060ad47183c617`. Both clean C06 builds yielded 2,664,261 bytes and SHA-256 `75d61ce64d1a8f65600196949754e08aed9ced3aaf0ef83162eb2496b649e067`. Fetched the published delivery into an independent empty Git repository and compared its HTML byte for byte against the clean source build. This README follows as a documentation-only receipt.

## Replay from the delivery checkout

Use Python 3 with Playwright, Chromium, Node 24 with playwright-core and ffmpeg with drawtext. Evidence scripts replace local measurements.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
git worktree add --detach ../c06-source a10cbd2c4bad563f2cc3bc5c486a77e3420991ea
three="$PWD/dist/three"
(cd ../c06-source && python3 -B tools/build_miniature_eligibility.py "$three")
cmp ../c06-source/dist/*P03-C06*html artifacts/P-VIS-03-P03-C06/*html
U=tests/miniature/engagement
bash $U/check.sh
bash $U/film.sh
python3 $U/browser.py
python3 $U/stress.py
python3 $U/compare.py
node tests/individual-animation.mjs
python3 verify.py
# Run separately after the inherited failures
node --test-reporter=tap tests/benchmark.test.mjs
node tests/compare_batch1.mjs tests/fixtures/v4451 >dist/batch06.json
python3 -c 'import json; assert json.load(open("dist/batch06.json"))==json.load(open("tests/fixtures/batch1-comparison.json"))'
THREE_BUILD_DIR="$three" node --test tests/training-damage-containment.browser.mjs
```
