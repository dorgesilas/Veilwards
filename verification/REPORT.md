# P-VIS-02-P06-C05 · Melee attack spacing

[Play and compare](../README.md) · [Source and artifact correspondence](correspondence.log) · [Per-member trace](frontage.csv)

## Reproduction and correction

In the original C04 equipped Training scene, a straight Vanguard engagement took the right front station from +.410 to a requested and accepted +.123. The center requested +.217, accepted +.145 after fallback, and came to the right of that front member. The first loss of width occurred when depth order assigned a synthetic lateral coordinate. Individual steps then followed those goals. The compact inset already narrowed idle width from .820 to .656 and relaxed as the center advanced. The final render preserved the convergence. [Original sample](base.log)

The C05 lab builder changes the approach preference for equipped native Vanguard, Lancer and Knight Regiment members. It uses .8 times the assigned home's lateral projection in the target frame. At default .7 reaction strength the requested offset is .86 of home before travel caps and clearance. The center follows the same rule. Using a uniform proportion preserves order and keeps a centered station centered even when depth sorting changes. Front and rear depth requests, committed targets, attack sequencing, travel cap, safety tests, fractional fallback, motion and remapping are inherited. A weak set remembers which active groups used the new preference so changing the finish can trigger the existing planner at a stationary target.

In the first trial, the diagonal half could still step across the straight half, taking their closest Vanguard torso distance to .011. The final rule projects the proposed endpoint into the current formation frame and limits its lateral component to ±.38. At one unit between anchors this leaves .24 between nominal parallel fronts, just beyond the existing .22 neighbor clearance. Straight lanes at ±.3526 remain untouched. This can shorten diagonal advances. Travel caps, fractional fallback and later motion still apply, so the limit is not a guarantee of final separation.

There is no post-planning position correction. Inset, lunge, terrain, occlusion, banner tracking, C04 spear logic, armor and other poses are unchanged. Archer, Backup, Warband, Hero, Healer and enemy presentation remain outside the hook. Other members may still influence clearance. No new actor scans, weapon collision, hitbox, networking or pathfinding logic was added.

## Build provenance

| Reference | Identity |
|---|---|
| C04 source | `24e8c34cbcd2dead6ecf3577d65383722f510287` |
| C04 src | `a98a4c0937092a206efc261168ab57ccaf2214e3` |
| C04 artifact | `1a76b3bb77b808e27a1ee830e227c9f53ee22beb` |
| C04 evidence | `6b1ce1a055b7d1f57a6b97eab1330dcd56997ec9` |
| [C05 source](https://github.com/dorgesilas/Veilwards/commit/d9968809ae3ca7f658c64331844f1f7edb8df755) | `d9968809ae3ca7f658c64331844f1f7edb8df755` |
| C05 src | `ea0cb23b2a119084fcafe36c9a4849835b9c249b` |
| Shared engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C05 artifact | `286ace050242339eccec8d01c2c69403d33fc9b1` |

Source branch `experiment/p-vis-02-p06-c05`. Evidence follows the artifact on `delivery/p-vis-02-p06-c05`. The handoff gives its exact commit. Protocol 438 / Wire v10. Tier 2 isolated presentation only.

| Artifact at delivery root | Bytes | SHA-256 |
|---|---:|---|
| Veilwards_P-VIS-02-P06-C05_Solo.html | 2,544,817 | `42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f` |
| Veilwards_P-VIS-02-P06-C05_Solo.zip | 692,763 | `c1fc5c0ebcd5f86385bbf2c605a603d2ce2f13bbe0128fde27be5f4c2b601e77` |

Two clean worktrees built the same HTML with `python3 tools/build_infantry.py ../node_modules/three/build` using Three.js 0.180.0. The ZIP contains that one HTML. Both pinned GitHub files were read back and matched the local artifacts.

## What moved

The original C04 replay used automatic acquisition. For the paired primary tests, the first half of each equipped Regiment received a direct attack order against one dummy straight ahead. Its adjacent half could acquire the same dummy independently. Both versions used seed 438, the same 60 Hz steps, the current warband-anchoring mode, compact spacing, 100% body scale, unchanged camera and identical inputs. A Hold order and withdrawing the target tested recovery separately from ordinary manual pursuit. C04 and C05 both returned to .656 compact width and .451 nearest-peer distance by tick 306.

The table uses the straight-on detachment and means of samples from ticks 76–186. It measures submitted torso translations in the engagement frame. Width is max minus min lateral position. Nearest spacing is the minimum pairwise ground-plane distance each sample. Outer advance is the four outer stations' average forward displacement from home. A lateral inversion counts a pair in reverse order relative to distinct assigned lanes. This is an ordering measure, not proof of physical contact.

| Class | Torso width C04 → C05 | Nearest spacing | Outer advance | Mean inversions |
|---|---:|---:|---:|---:|
| Vanguard | .637 → .709 | .279 → .369 | .361 → .404 | 1 → 0 |
| Lancer | .589 → .721 | .312 → .376 | .142 → .166 | 0 → 0 |
| Knight | .638 → .711 | .261 → .369 | .304 → .343 | .931 → 0 |

The planned width was .6304 → .7052 for each class. The number of torsos within .20 of the centerline went from two to one. C04 Lancers already preserved lateral order here. All five members had matched peak swings, including center and rear members. Multiple cycles were sampled, with first contact and sustained means recorded separately in [phase measurements](primary-results.txt). Each trace row gives class, phase, tick, build (a = C04, b = C05), detachment ID, slot, assigned station, home, requested and accepted goals, controller offset, lunge, final root, submitted torso, heading, swing and local coordinates. The empty request cells are unengaged samples. Positions are in world units and headings are radians.

## C04 behavior

The 648 paired spear checkpoints covered both footprint settings at 100%, 106% and 114%. The two versions classified the same members on the same sampled ticks, with 1,684 choices each. C04 made 817 blocked choices and C05 made 837. The change follows the new peer positions. C05 had 42 sampled center bash poses with swing above .3 and tilt under .08 rad. The probe recomputed the corridor from final roots and headings. All 1,529 C05 classifications outside the hysteresis band agreed with the reconstructed positions. The other 155 were within the .16–.19 band where previous state matters. No adjacent active-stroke switches were found in consecutive samples. The new planner does not invoke the classifier. [Classifier checks](latch.log)

The shared engine, wire, scale presets, 1.10 equipment emphasis, .85 bow factor, C04 spear and banner algorithms were retained. The earlier C04 findings on neighboring high tiles and cross-detachment weapon overlap remain limitations. C05 does not attempt terrain or weapon collision correction. The historical [portrait Showcase dialog](P05-portrait.log) and [mixed-geometry assertion](C01-gallery.log) failures remain open. These two were carried forward, not rerun.

## Commands

- `node tests/test_inventory.mjs --names "$pattern"` found [eight names](test-names.txt) using the [stored pattern](test-pattern.txt). `python3 verify.py --test-name-pattern="$pattern"` passed [all eight](regression.log).
- `node tests/individual-animation.mjs` completed [147 controller checks](animation.log). `node tools/infantry_archer.cjs`, `node tools/infantry_spear.cjs`, `node tools/infantry_lanes.cjs` and `node tools/infantry_fit.cjs --round --refined --compact --p05` passed. [Archer](archer.log) · [Spear](spear.log) · [Assembled planner](lanes.log) · [Historical fit](fit.json)
- `node tools/infantry_smoke.cjs ../p6c5lab/log` passed [53 UI checks](standalone.json) on the final standalone with a single request.

## Matched play and scope

Playwright used Debian Chromium 156.0.8078.79 with SwiftShader on Linux, Node 24.22.3 and a two-CPU quota. [Paired captures](../README.md) use the same scene and camera in both versions. For fast numeric runs the lab probe stops after draw submission and instance preparation. It reads the matrix of the submitted torso, rather than estimating spacing from a plan. Captures and timed frames include actual WebGL rendering. Identical fixed game time within samples keeps animation comparisons deterministic.

The [comparison harness](check.cjs) checks packed game state, strikes, committed targets, individual gestures, projectiles, enemy records, body scale, geometry batch data and roster parity. See [sample hashes, enemy records, targets and obstruction decisions](state-checks.json). Tests include the mixed front, controlled damage and healing, a moving dummy, death, retarget, marching, reversal, stop, obstructions, a finish switch and adjacent detachments. Damage, relocation of dummies and changes to training obstacles are controlled fixture actions. These are Solo checks. No live multiplayer, WAN or physical phone test was performed.

The old finish in the new build also ran against the pinned C04 standalone. The historical and Archer-only replays require identical recorded transforms, cloth and occlusion. The bow check compares each part in grip space. The other probes compare banner cloth orientation and styling while allowing translation and terrain-dependent pole length to track the changed formation. The source diff leaves the shared engine and its ownership code untouched.

## Reproducing the extra probes

Place the linked C04 HTML in a sibling directory named `p6c4-delivery`. Use a sibling `p6c5lab` with the scripts from this verification folder, subfolders `log`, `views` and `offline`, the extracted C05 HTML in `offline` and Playwright Core available from the parent. Build C05 as above. From its checkout run the following commands.

```sh
for mode in primary controls kit history photos
do
  node ../p6c5lab/check.cjs "$mode" || exit 1
done
for mode in desktop mobile
do
  node ../p6c5lab/perf.cjs "$mode" || exit 1
done
cd ../p6c5lab
node launch.cjs
python3 metrics.py primary
python3 metrics.py suite
python3 verify.py
python3 proximity.py
python3 perfmetrics.py
```

Here [verify.py](verify.py) reconstructs the spear corridor. The repository's separate root verify.py runs the regression tests. [Correspondence script](correspondence.sh) also expects the named clean worktrees and remote.

## Results across fixtures

All 1,210 paired snapshots passed the state comparisons, including 92 historical, 233 transition and control, 648 spear and 237 direct attack samples. The initial target-facing residual for individual approaches settles to effectively zero in the measured C05 straight sustained samples. The pivot fixture had a higher largest sampled controller offset rate (.07565 → .1106 per tick across a sample interval, at tick 507 during roster restoration). These samples cannot rule out every short transition artifact. At the default scale, upper sampled step rates in direct attacks stayed at or below C04 levels. The controller and recovery functions are unchanged.

[Proximity results](proximity.txt) count cross-detachment torso pairs at each sample below .10, .14, .16, .18, .20 and .22 times scale. These are indicators of crowding, not mesh intersections or unique collisions. At .22, direct Vanguard and Knight each went from 2 to 1 close readings, Lancer from 0 to 0. The mixed front went from 4 to 0, the moving diagonal from 1 to 0, and the crowded fixture from 5 to 3. The six spear trials went from 68 to 76 among 16,200 pair samples. Of the 52 C05 readings below .18 in these trials, 37 occurred during reset, 8 on loss, 6 at idle and 1 during engagement. Clipping is still possible. The crowded run retained 72 reduced goal samples, and the mixed run retained 450 including 54 returns to home. [Suite detail](suite.txt) includes home, fallback and same-group counts. Its combat and lance rows pool historical runs with corrected-mode runs, while proximity.txt separates out the historical replay.

The C05 spear spans measured .68106, .72192 and .77640 at the three sizes. Sampled standby clearances were .00891, .00945 and .01016. Grip error stayed under .0000001. Both thrust and bash occurred at each setting. The classification schedule matched on all primary samples and 226 of 233 controls. Only the deliberate finish switch, which resets presentation caches and triggers replanning, changed the schedule. At most four peers were tested per choice and 17 per sampled detachment, within the inherited limit of 20. The total number of tested peers varies because blocked checks can stop early.

The [C04 reference](https://raw.githubusercontent.com/dorgesilas/Veilwards/1a76b3bb77b808e27a1ee830e227c9f53ee22beb/Veilwards_P-VIS-02-P06-C04_Solo.html) remains available separately. The preview requires workspace authentication. The preview origin served bytes matching the downloaded HTML. A signed-out request to the external route returned HTTP 401.

## Final launch and performance

The [downloaded ZIP launch](launch.jsonl) used the unmodified extracted HTML over loopback HTTP. Chromium made one request, selected lanes-c05, stable carry and scale 1, then rendered 10 imported models at 58 calls and 35,188 triangles. Managed browser policy blocked file URLs before execution, so direct double-click launch remains unverified.

[Raw desktop](desktop.json) · [First mobile run](mobile1.json) · [Second](mobile2.json) · [Third](mobile3.json) · [First paired run](performance.txt) · [Pooled mobile results](repeat.txt)

The isolated software benchmark uses nine active Lancer Regiments, 90 Soldiers, with movement orders during ongoing combat. The two pages alternate measurement order. After one excluded cold sample the probe advances three ticks and times render through a one-pixel synchronized readback, four times per phase per run. FPS is 1,000 divided by median frame milliseconds. These are instrumented SwiftShader throughput estimates with a forced GPU wait. They cannot predict physical mobile or desktop frame rates.

Both viewports used 1,346 instances, five Infantry batches, 15–16 materials and the same triangle counts (212,402–213,554). Seven of eight paired frames matched draw counts. At the fourth fight frame, C05 used 243 calls versus 240, including one extra shadow call, 33 versus 31 active batches and 28,944 more counted geometry bytes. This is a difference in active batches with unchanged instance and triangle counts. The source adds no geometry types or render passes. In each initial run the 63 combat decisions used 187 → 190 peer tests and the 12 movement decisions used 32 → 39. No new scans were scheduled.

All 18 detachments planned in the first sample (desktop 3.0 → 3.1 ms, first mobile 8.9 → 3.4 ms). The remaining timed frames reused goals. For a separate CPU estimate the probe replays the captured planner calls against the post-run groups, 50 sets per batch, discards four warm-up batches and takes the median of 11 batches. Desktop time per set was .500 → .304 ms. These wall-clock measurements include instrumentation and scheduling noise. The earlier concurrent trace collection times in suite.txt are not used as a performance comparison. Repeat the mobile command three times saving each log/mobile.json as log/mobile1.json through log/mobile3.json before running [repeat.py](repeat.py).

| View and phase | C04 median ms / FPS | C05 median ms / FPS |
|---|---:|---:|
| Desktop 1024 × 600 fight | 1991.9 / .502 | 1732.7 / .577 |
| Desktop move | 1943.6 / .515 | 1867.4 / .535 |
| Emulated mobile 844 × 390 fight | 1116.4 / .896 | 1019.6 / .981 |
| Emulated mobile move | 1338.4 / .747 | 1036.9 / .964 |

Mobile results pool 12 frames per phase per build, with warm planner medians of .314 → .210 ms per set. The first mobile combat run regressed from 1627.2 to 2022.1 ms, then both repeats favored C05. The samples show no consistent material slowdown. Wide variation and the small sample prevent a reliable speedup claim. Physical mobile visual acceptance remains with the owner.

**Disposition** — Isolated candidate for owner review. No integration, release or freeze.
