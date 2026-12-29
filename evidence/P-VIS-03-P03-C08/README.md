# P-VIS-03 · P03-C08 · Captain combat articulation

**Diagnostic Training Solo for owner review.** Kael's second visual contact follows the damage event. The inherited Spearman readiness and RES-01 gates remain open. No freeze, production integration, healing policy change or release.

[Download the offline Solo](https://raw.githubusercontent.com/dorgesilas/Veilwards/d068d888ca3ffc20a6df093fe5827aec091055cc/artifacts/P-VIS-03-P03-C08/Veilwards_P-VIS-03-P03-C08_Captain_Combat_Articulation_Solo.html) · [Normal-speed comparison](https://raw.githubusercontent.com/dorgesilas/Veilwards/d068d888ca3ffc20a6df093fe5827aec091055cc/evidence/P-VIS-03-P03-C08/captains.mp4) · [Pinned evidence](https://github.com/dorgesilas/Veilwards/tree/d068d888ca3ffc20a6df093fe5827aec091055cc/evidence/P-VIS-03-P03-C08) · [Changes](https://github.com/dorgesilas/Veilwards/compare/202aa65bc3cd416df103f123e0ddbb6ae24161cf...d068d888ca3ffc20a6df093fe5827aec091055cc)

## Playtest

Save the HTML and open it locally. The four buttons or keys select live Warbands. Reset restores all four. Drag to pan, use + or pinch for detail, and turn the view for a profile. Formation cycles balanced, spear and shield through the existing action. Each lane below assumes a fresh Reset.

1. **Bran** — Press 1 and Attack in lane 1. Watch the raised chop, then the straight drive two seconds later. Try Stop or Reverse during the next attack.
2. **Kael** — Press 2, cycle Formation once to spear, advance Targets to 2/3 and Attack. Compare a heavy stab with the next pair of jabs. In shield formation the front rank can force a compact carry.
3. **Wren** — Press 3. March, Reverse and Stop to see the upright carry beside short bows. Attack in lane 1. Break away early in the draw and again after halfway.
4. **Mira** — Press 4, Wound left and watch the knee dip and three lines per eligible caster. Try Move ally, Wound right, Focused Mend, Additional and Captain only. Use Reset + ridge to inspect foot placement. Changing selection leaves the drill running.

The 28-second film uses real submitted Three.js geometry, camera matrices and FX strokes in the existing CPU raster harness. Each seven-second segment starts with a tactical comparison, then shows two close angles and returns to tactical scale. The left view stays close. Scene clocks restart at each role. The targets are staged, the actions come from the live scheduler. These are 25 simulated frames per second played at 1×. Shader, shadow and post passes differ from Chromium. The per-attack numbers identify actions.

## Scope and mechanics

- [Builder](../../tools/build_miniature_captains.py) composes C07 in memory. [field.part](../../src/experiments/miniature/captains/field.part) supplies narrowly scoped viewer predicates and per-actor action state. [pose.part](../../src/experiments/miniature/captains/pose.part) supplies shared hip, knee, boot and torso transforms. [kit.part](../../src/experiments/miniature/captains/kit.part) supplies baked miniature heads, coats, longbow, shield, grips and swept lane checks. [Tests](../../tests/miniature/captains), the single offline artifact and this evidence directory complete the change. No prior candidate, builder or production file changed.
- The same Training lanes at x 7, 10, 4 and 8, z 5 now spawn actual heroes. The original mixed field remains available by opening the [accepted C07 playable directory](https://github.com/dorgesilas/Veilwards/tree/202aa65bc3cd416df103f123e0ddbb6ae24161cf/artifacts/P-VIS-03-P03-C07) or calling `captains(three,mixed=True)`. That path returns the unmodified shared_motion output with the current checkout's build stamp. Use the pinned source below for the exact C07 bytes.
- Each new viewer layout reserves slot 4 for the captain and 0–3 for ordinary soldiers. The leader participates in local station, guard, awareness, clearance, landing and banner computations, stays outside interchangeable follower matching, and bypasses legacy leader submission. Mira retains her separate captain station. Body scales are 80% and 130%. Batch writes check capacity. Limbs, coats, rigid boots and accessories use instancing and scratch transforms. Peer sweep history is cached by member. No scene nodes are created for a pose.
- The three new heroes use ordinary hero movement. They do not inherit the C03 Alpha momentum or Archer supportMarch branch. Mira retains supportMarch. C07 cohesion, braking, obstacle tuck, .85 rest circle, 75° forward sector, 1.25 goal radius, 1.35 leash, 1.65× local pursuit and awareness rules stay in place. A captain can still walk into position during the first response. Only an already planted action has stationary feet.
- The generated Solo passes the existing basic action to the strike observer at the two ordinary attack call sites. Identity and time come from that action and the original strike. The count advances once even when the pose is interrupted. It cannot be advanced by secondary hits, a selection change, a redraw, a scan or an uncommitted order. Arm and weight curves replace the inherited captain lunge. The existing ordinary decision, scheduling and hit resolution all run in one update. There is no earlier frame on which to animate a committed two-beat windup.
- Wren uses the same start and emission gates at exactly 80% of runtime range, shot snapshots, rank staggering and interruption rule. The ordinary white streak starts at the transformed grip. Piercing replaces a fifth primary and keeps the original effect. Coordinated arrows and skills retain their existing effects. No additional ordinary draw is issued for those paths. Mira's dip uses only her authorized gesture. The same transformed second grip feeds hand, staff and original effect release. No change to targeting, ties, self-heal, Mend, additional healing or follow behavior.

## Measurements

[Authority and field checks](checks.txt) · [Shared selection](P03-C08-field.json) · [Movement](P03-C08-motion.json) · [Awareness](P03-C08-locks.json) · [Blocked fallback](P03-C08-blocked.json)

The identical four-hero reference disables the new local pose submission. Over 648 frames the full squad and enemy records, ownership, lifecycle, orders, routes, velocities, cooldowns, RNG, path counts, combat ledger, secondary queues, strikes, effects, release times and destinations serialized identically. Player controls, skill hits, piercing, coordinated actions, casualties, restoration and upgrades were exercised. No cross-roster damage comparison was used. The separate 180-frame test retained identity, camera, path, upgrades, HP and pending cues through 1→4→3→2→1. Peak normal submission was 20 figures. The two matched comparisons also passed the original parked range and blocked fallback scenarios.

### Timing and clearance

[Per-action measurements](performance.jsonl) · [Full-rank sweeps](ranks.jsonl) · [Ridge and lifecycle](P03-C08-ridge.jsonl) · [Reference ridge](ref8-ridge.jsonl)

Four consecutive real primary actions per captain at 20 ms, 40 ms and an irregular 9/31/27/13/16/24/33/7 ms clock were repeated at the normal interval and the existing 500 ms minimum using harness-only attack speed. All 48 clear-lane actions logged one attack, hit and damage each. The captain-only drill uses Training damage to remove followers. Full ranks were also exercised in all three formations. At 40 ms in the normal captain-only drill, Kael's times in milliseconds were as follows. Peaks are sampled pose extension maxima with submitted tip and grip positions recorded alongside. Recovery is the first sample at or beyond the common 440 ms response end.

| Action | Damage and cue | First peak | Second peak | Recovered | Hits |
|---|---:|---:|---:|---:|---:|
| 2 heavy | 40 | 280 | — | 480 | 1 |
| 3 light | 2040 | 2160 | 2320 | 2480 | 1 |
| 4 heavy | 4040 | 4280 | — | 4480 | 1 |
| 5 light | 6040 | 6160 | 6320 | 6480 | 1 |

**Owner timing decision remains open.** The light peaks were 104–120 ms and 264–280 ms after damage across clocks. Only the second extension gets full visual emphasis. The first creates no extra gameplay or impact event. Exact simulation-frame synchronization was not achieved. Bran alternated chop and drive with 280 and 240 ms offsets at 40 ms. Same-time redraws, target loss and change, Hold, movement at 60/240/340 ms, soldier loss and regrowth, captain alone, lethal retirement and fresh Reset passed. The existing drill retires defeated units, so revival of a defeated captain in place is outside this fixture.

Eight substeps between successive submitted weapon segments gave minimum in-band centerline distances of .1463 for Bran and .1900 for Kael over six 310-frame lane runs. Kael shortened or tucked on 27 balanced and 233 shield samples and stayed open in spear. The narrowest shield poses suppress nearly the whole reach. This test checks peer centers and weapon spans, not every coat triangle or neighboring Warband. The largest sampled 40 ms clear-lane boot displacement while moving was .0926 tile, with zero observed drift once fully planted. Maximum tip displacement was .465 tile on the fast chop arc. Planted sole error and measured hand seams were under .000002 tile.

Ridge checks exposed the underlying stepped terrain. The first build's lower longbow tip crossed the high tile on two descending frames ([initial record](pre-adjustment.jsonl)). Matching the relaxed grip depth to both limb setbacks removed both crossings in the repeat. The reference short bow crossed twice. Both builds still sample one height per station. On a cliff edge a boot can overhang or intersect the adjacent tile by up to .58 tile. There were 12, 12, 11 and 5 such boot samples for Bran, Kael, Wren and Mira across 240 frames each in both builds. No station, terrain query or obstacle fallback was moved to mask that limitation.

### Ranged and browser checks

[Ranged cases](ranged.jsonl) · [Range history](P03-C08-park.json) · [Chromium](browser.txt) · [Desktop](field1024.png) · [Portrait](switch390.png) · [Landscape ridge](ridge844.png)

Wren's two limbs total .570 local units against .402 for a follower, 1.418× after scale normalization. The relaxed projected height was .654 tile at captain scale. Minimum flat lower-tip clearance was .03579 tile. Upper and lower tips stayed vertically aligned. Grip, nock, string and link tests passed. All three clocks canceled at .499 and released quickly at .500 and .501. Outside Hold, one tile inward, exit, re-entry, simultaneous targets, blocked stations and exact range boundaries were checked for both ranged roles. A live target exiting at .20 s preserved five committed shots or 15 lines in the dedicated snapshot drill.

Mira's blocked case healed the actual recipient but withheld all 15 ineligible visual lines. Her eligible moving cast emitted at .22, .28 and .32 s while the station moved. Captain-only self-heal yielded three rises and descents. Competing wounds, full completion, additional heal and Focused Mend ran with original authority. The separate field drill measured zero wand seam over 900 samples, 33 rises and 33 falls. No cast dip appeared during idle awareness.

The exact offline document and both embedded Three.js modules passed Chromium SwiftShader checks at 1024×768, 390×844 and 844×390. The tests used keyboard, clicks and simulated taps for movement, attack, stance, selection, wound tools, Mend, reset and ridge. The Node pointer harness separately exercised three pinch sizes. Physical touch, mobile GPU performance and hardware FPS remain unverified.

### Costs and regression gates

[Matched samples](stress.jsonl) · [Checks and costs](audit.txt) · [C07 replay](c07.txt) · [C07 comparisons](comparison.txt) · [Readiness](readiness.txt) · [Individual animation](individual.json) · [Standard verification](standard.txt)

The stress grid uses ten Warbands of each role, 40 captains and 160 followers visible in both C08 variants. Only the harness enlarges the melee body and weapon matrix buffers from five to 200 per class. Motion and repeated action inputs are scripted. The attack fixture calls the existing action and strike observers with real tokens, outside the timed section. Each run measures 150 viewer updates after warmup, with three separate scene samples. Calls and triangles are CPU scene counts excluding shader and shadow passes. They are not GPU counters.

The entries below are viewer CPU median/p95 pairs in milliseconds for each of two runs, ordered reference, articulated, articulated, reference.

| Workload | Reference runs | Articulated runs | Calls, off → on | Triangles, off → on |
|---|---|---|---|---|
| Idle | 1.796/4.875, 1.544/2.960 | 1.770/3.401, 2.136/5.388 | 138 → 143 | 201,740 → 237,400 |
| Motion | 2.134/4.729, 1.727/4.379 | 2.616/8.082, 2.023/5.744 | 138 → 143 | 201,740 → 237,400 |
| Attacks | 2.390/6.714, 2.636/5.078 | 3.138/7.279, 3.094/6.465 | 343 → 348 | 274,700 → 310,360 |

The articulated scene adds five batches and 35,660 triangles at this mix. Motion tails and active median costs increased. The separate 200-Spearman recovery replay measured C06 p95 of 2.595 and 2.019 ms versus C07 3.355 and 2.024 ms. This remains noisy. Peak sampled heap was 44.40 MB, maximum post-GC heap 27.05 MB. Observed concurrency reached 42 arrows and 150 lines. No paths, pool drops or batch overruns occurred. The harness samples heap, not allocation counts. The 400-flight and 2,400-line pools are unchanged.

The unmodified C07 mixed checks ran from the delivery checkout in a separate worktree. Motion, guard sweeps, return, awareness, Archer and Mira checks retained their existing assertions. The C07 comparison script also consumes its archived C06/C07 stress and priority files. Fresh recovery costs are reported above. The legacy replay compared 31,584 movement frames and 39 heal cases with 969 line pairs. The new hero movement trials reached 36.93° maximum off-axis, .1213 tile maximum sampled step and .8497 maximum settled radius. The inherited obstacle fallback can still tuck offsets or collapse to the root under obstruction.

The 10 ms C07 approach diagnostic reproduced **570 ms Spearman readiness against 450 ms expected**. Vanguard entered in 450 ms. Both returned to carry in 350 ms. Standard verification passed 1,145 of 1,147. The two inherited RES-01 failures were 1095 (arrival rescue priority) and 1096 (committed en-route attack before rescue). All 32 benchmarks, the exact Batch 1 comparison, individual animation and seven Training containment tests passed separately. No thresholds were relaxed.

## Provenance

| Stage | Commit | Tree |
|---|---|---|
| C07 executable | 11de45ebadee6a18aef32938fc1a9d0972313eb9 | c672aff4a5737dd4cff7d3a7de7ac557079149d9 |
| C07 delivery and C08 base | 202aa65bc3cd416df103f123e0ddbb6ae24161cf | ad0a40c4be2d8b7fe1c354f0662612ff248095d3 |
| C08 executable | 34043b36f3e9b51ab2c6fe6fb4bba845c9987508 | 90c1f95ec449e337bcb8eeaf32c846ef3680c071 |
| C08 delivery | d068d888ca3ffc20a6df093fe5827aec091055cc | 98cf96ecdf5f28873ef508e07b83afc91656079e |

The clean C07 build matched 2,669,971 bytes and SHA-256 `3a54c76223edb9913bad65fb6d44fba7647c30e9b61330f058088984fd0f8c4d`. Two builds in the clean detached C08 executable worktree returned 2,682,383 bytes and SHA-256 `153a5fea810b5695baab0867dff96b6a3ae3b8540ded2052d30fbe014dbed76c`. An independent empty Git repository fetched the published branch with depth 1 and blob filtering. Its FETCH_HEAD commit and tree matched the delivery above. Extracting both files with git show and comparing with cmp confirmed byte equality against the clean HTML and local MP4. This README follows the delivery as a documentation-only receipt on `experiment/p-vis-03-p03-c08-captain-articulation`.

## Replay

Use the delivery checkout, Node 24, Python 3, Playwright, Chromium, ffmpeg with libass and the repository's pinned Three modules. Evidence commands replace local measurements. The raw movie inputs use about 2 GB.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
three="$PWD/dist/three"
git worktree add --detach ../c07-source 11de45ebadee6a18aef32938fc1a9d0972313eb9
git worktree add --detach ../c08-source 34043b36f3e9b51ab2c6fe6fb4bba845c9987508
(cd ../c07-source && python3 -B tools/build_miniature_shared_motion.py "$three")
cmp ../c07-source/dist/*P03-C07*html artifacts/P-VIS-03-P03-C07/*html
(cd ../c08-source && for n in 1 2; do python3 -B tools/build_miniature_captains.py "$three" || exit; done)
cmp ../c08-source/dist/*P03-C08*html artifacts/P-VIS-03-P03-C08/*html
T=tests/miniature/healer
U=tests/miniature/captains
D=evidence/P-VIS-03-P03-C08
git worktree add --detach ../c07-delivery 202aa65bc3cd416df103f123e0ddbb6ae24161cf
(cd ../c07-delivery && mkdir -p dist && cp -r "$three" dist/ && cp "$three/../LICENSE" dist/ &&
 cp artifacts/*/*P03-C0[4567]*html dist/ && V=tests/miniature/shared_motion &&
 bash "$V/check.sh" && node $T/host.mjs P03-C07 $V/more.js &&
 node $T/host.mjs P03-C07 $V/blocked.js && python3 -B $V/guards.py P03-C07 40) >$D/c07.txt
(cd ../c07-delivery && python3 tests/miniature/shared_motion/compare.py) >$D/comparison.txt
bash $U/check.sh >$D/checks.txt
python3 -B $U/timing.py >$D/readiness.txt
python3 $U/browser.py >$D/browser.txt
node $T/host.mjs P03-C08 $T/raster.js $U/film.js
python3 $U/encode.py
python3 $U/stress.py
python3 $U/audit.py >$D/audit.txt
node tests/individual-animation.mjs
python3 verify.py
# After the inherited failures
node --test-reporter=tap tests/benchmark.test.mjs
node tests/compare_batch1.mjs tests/fixtures/v4451 >dist/batch8.json
python3 -c 'import json; assert json.load(open("dist/batch8.json"))==json.load(open("tests/fixtures/batch1-comparison.json"))'
THREE_BUILD_DIR="$three" node --test tests/training-damage-containment.browser.mjs
```
