# Captain compatibility • P07-P01-C01

**Owner review only.** The reproduced arrival defect is a real displacement of the submitted body and equipment. The old ANIM-01 destination carry is intact. This Tier 2 change affects equipped Training Captains in the new arrival finish with movement continuity active. P01 remains selectable. No acceptance, production integration or P02/P03 work is implied.

## Where the discontinuity starts

In [the consecutive frames](../compare.html), step from 120 to 121. Kael's final route step is 0.02311 world units. His normal moving root step is 0.01929. Carry limits his last root step to 0.00331 and the next step to 0.00298, still forward. The route is empty, the ground is level, heading is steady and there is no lunge or turn hop. In P01 the leader's binary walking signal drops the entire pose weight in that next tick. Lean drops from 0.056 to zero. Pivot and sole compensation pull the torso back 0.00462 and down 0.00613 even as its root advances. The spear mount shifts 0.03886 and a sole point moves 0.05893. The old C05 leader also stops its bob abruptly (Kael rises 0.02019), but continues forward. Its procedural feet have no equivalent articulated sole sample.

C01 feeds the existing stepOccupationGait into the Captain pose. The same transition now advances Kael's torso 0.00197 with 0.00032 vertical change. Release takes eight ticks at 60 Hz, overlapping station recovery. The existing gait rates are 10/s up and 8/s down. A weakly keyed record per eligible leader resets on group replacement, backwards time, a gap over 250 ms or a one-unit jump. The update caps elapsed time at 60 ms. No root interpolation, timer hold, extra route or change to phase, station, banner, follower, terrain or simulation logic.

|Leader|Route ends|Station restored in all builds|Peak sole step P01 → C01|Peak prop step P01 → C01|
|---|---:|---:|---:|---:|
|Bran|125|135|.03137 → .00670|.01152 → .00157|
|Kael|120|131|.05893 → .01048|.03886 → .00497|
|Wren|119|129|.01678 → .00464|.01214 → .00123|
|Bran in Knight study|125|135|.06281 → .01091|.01062 → .00186|
|Mira|120|131|.00409 → .00313|.00879 → .00141|

Straight path, maximum 3D step over nine ticks following route completion. Sole tracks a vertex on each articulated foot, prop tracks the first mounted piece's origin. These are world distances, not pixel estimates or weapon-tip distances. Peak torso step falls from .00767 to .00199. All five torsos advance during that window (minimum .00045). Across 40 ordinary carry stops including three short moves, long, diagonal, stepped ground and reorders after recovery, maximum sole step falls from about .0630 to .0111. Five interrupted Hold stops did not invoke destination carry. Reversal at tick 26, Hold at 68, ally damage at 90, Training heal at 112 and move at 125 exercise roster changes and renewed movement. In pursuit, retarget at 166 leads into attack. A deliberate lunge remains visible. Peak foot step there changes from .0278 to .0259 and prop step from .0585 to .0603. The repair does not suppress attack motion or remove abrupt terrain changes.

[Arrival series](arrival.csv) • [All stops](stops.csv) • [Measurements](results.txt) • [Station and Archer checks](compare.txt) • [Full traces](traces.tar.gz). Root and submitted mesh coordinates are centered on the board. The anchor is in map coordinates. Empty or zero unavailable legacy samples (including C05 Vanguard prop and procedural soles) are not measurements of stillness. The forward column gives the minimum signed increment.

## Size and role audit

**Option B applied.** No authorization for A was supplied. Existing followers and all approved scale factors remain unchanged. At 100% the comparable Regiment head surface is .501610 above the root, excluding headwear. At 106% and 114% it reaches .531707 and .571835. Matching anatomical scale for Bran versus a legacy follower is 1.15 / 1.14, only **0.88%** larger. Apparent separation needs later silhouette review. No scale increase or new art was applied.

|Displayed leader|Profile|Leader mesh / geometry|Bare head top|Follower mesh / geometry|Follower scale at 100 / 106 / 114|
|---|---|---|---:|---|---|
|Bran • Vanguard|Standard|577 / 43|.576851|571 / 50|114 / 114 / 114%|
|Kael • Lancer|Standard|588 / 43|.576851|582 / 57|114 / 114 / 114%|
|Wren • Archer|Light|559 / 44|.575383|procedural head 11|fixed .515 base, head ≈ .49968 with bob|
|Bran • Knight study|Heavy|595 / 47|.578687|571 / 50|114 / 114 / 114%|
|Mira • Healer|Light|606 / 44|.575383|600 / 76|100 / 106 / 114%|

IDs are local to the size replay. The four ordinary Regiment reference meshes / geometries are Vanguard 667 / 43, Lancer 682 / 57, Archer 699 / 72 and Knight 735 / 50 in their own run. IDs can change across loads. Captain bodies stay at 115% on all settings. The matching Vanguard top including kit measures .651475 versus .566500. Different helmets and profile shapes affect total height. Every one of 16 mounted pieces measures 1.2075× its default counterpart on the tested axes (1.15 × 1.05 with the existing equipment factor applied once). [Dimensions and attachment data](profile.txt)

### Why the Archer looks familiar

A normal Training spawn, Captains and Battle each submit friendly Archer leader Wren with null follower slot, Light geometry 44 and body mesh 559. The attack replay includes a Training heal/rebuild at tick 42. Her four followers still use the old procedural body. Wren still wears the common provisional Vanguard-style helmet. Both are expected. The Knight study uses a second Vanguard with Heavy geometry and Knight equipment only. Four true Warband specs remain.

Across 71 manual, five Captains and 25 Battle samples, Archer body matrices, rigid bow and string transforms, hand, heading and draw match P01 exactly. Draw reaches .99887. Maximum hand error is below 3.22e-8 and bow offset variation below 3.56e-8. The carry test exercises 1,001 aim and 1,124 offset samples. No new bow behavior or dispatch fix was necessary. The shared helmet and class distinction remain for P02.

## Verification coverage

- [Controller](animation.log) passed 147 checks. [Gameplay](regression.log) passed 13 focused cases ([selection](pattern.txt)). [Lanes](lanes.log), [spear](spear.log) and [Archer carry](archer.log) passed. This is targeted coverage, not the full production suite.
- The C05 versus C01 profile replay covers 57 matched samples, 203 Captain submissions and 1,145 excluded submissions. It checks four specs plus the study, repeated and mixed profiles of the same class and faction, shared geometry, batch slots, tint and flash, scale choices, historical finishes, damage/recovery, cleanup, Lone Hero, ordinary followers and Regiments. Each profile has 1,521 vertices and 792 triangles. Minimum gap .004498, maximum grip error below 2.4e-7 and maximum sole residual after hop below 2.51e-8.
- The new replay instruments the assembled games in memory. It uses real Training spawns and local squad orders with the default warband-anchoring mode, 100% scale, fixed camera per comparison, one simulation tick per sampled render at 60 Hz and deterministic command segments seeded at 438 plus simulation tick. Numerical traces stop before GPU submission, measuring the final matrices used by the batches. Separate rendered PNGs cover ticks 118–123. The [gallery test](gallery.log) exercises both camera sequences and all three lineup tabs at 1200 and 390 pixels.
- Packed state hashes, anchors, routes, speed, heading, ground, carry, recovery, offsets, roots, lunge, hop and phase agree for 2,174 P01/C01 frame pairs. Of those, 2,144 also match C05, which has no Captain drills. Another 186 straight-path frames reproduce P01 via the historical selector. Combat includes target changes, attack and damage, health, roster recovery and unchanged order timing. No changes to gameplay range calculations, targeting, damage, host/guest code, tests or shared engine. Protocol 438 / Wire v10. No live multiplayer session tested.

### Renderer and timing limits

Chromium 156 on Linux, software WebGL via SwiftShader. Desktop viewport 1024×600 (buffer 723×600), mobile-like touch emulation 844×390 (543×390). Five Warbands plus two Regiments split into four detachments, crowded during engagement and ordered movement. Medians over four alternating-order paired samples per phase. Two initial combat samples excluded. See [timings and ranges](performance.txt), [desktop](desktop.json) and [mobile](mobile.json). Build index 0 is P01, 1 is C01.

|Phase|Submit ms P01 → C01|Synchronized ms P01 → C01|
|---|---:|---:|
|Desktop combat|65.2 → 47.4|1916 → 1324|
|Desktop movement|56.25 → 83.95|1936 → 2356|
|Mobile-like combat|110.65 → 65.85|1477 → 992|
|Mobile-like movement|26.5 → 46.0|901 → 1224|

Movement was slower in both small software samples. Combat was faster. The samples are noisy and do not establish hardware FPS or a speedup. No physical mobile or hardware GPU run. Median render counters agree across builds and viewports.

|Phase|Calls / shadow|Triangles|Instances|Batches / infantry|Materials|Geometry bytes|Instance capacity bytes|
|---|---:|---:|---:|---:|---:|---:|---:|
|Combat|288 / 49.5|106100|915|75.5 / 50|39.5|756586|123264|
|Movement|242 / 42|92918|871|68 / 50|32|542242|105024|

Infantry geometry is 274474 bytes in both. No extra render pass, rig, material, global scan or per-actor geometry. A weak map holds one small gait record per active eligible Captain, replaced at discontinuities. These measurements cover buffer capacity and geometry, not a complete heap allocation profile.

[CPU samples](cpu.txt) • [Raw data](cpu.json). The separate desktop probe alternates order and clocks render preparation through finishDraw, excluding GPU submission. It compares 200 frame pairs, discarding the first ten in each group for timing (40 kept per row). State, banner transforms and cloth vertices match for every pair. These are elapsed wall times with browser scheduling noise.

|Preparation ms|P01 median / p90|C01 median / p90|
|---|---:|---:|
|Mixed combat|17.90 / 43.9|14.95 / 33.6|
|Mixed movement|16.90 / 64.0|22.30 / 55.9|
|Regiments combat|10.70 / 30.6|7.75 / 25.2|
|Regiments movement|6.10 / 12.9|7.30 / 23.1|

The movement median increases even in the Regiment control where no Captain gait is evaluated. The cause is unresolved. Hardware profiling is still warranted before acceptance.

## Delivery and reproducibility

[58 UI checks](standalone.json) on the standalone passed with one local request and no browser errors. [Downloaded ZIP launch](launch.jsonl) used the unmodified extracted file over loopback HTTP. Default arrival-c01, stable carry and 100% scale, 158 calls and 21 imported figures. [Launch screenshot](solo.png). Direct file navigation was blocked by this browser's administrative policy. The preview served identical bytes on the workspace network. Anonymous external access returned 401, so use the GitHub downloads outside the signed-in review workspace.

[Source receipt](source.log) · [Download receipt](artifact.log) · [All checksums](../SHA256SUMS)

|Revision|Implementation|Runtime src tree|Artifact|Evidence|
|---|---|---|---|---|
|Frozen C05|[d996880](https://github.com/dorgesilas/Veilwards/tree/d9968809ae3ca7f658c64331844f1f7edb8df755)|ea0cb23b2a119084fcafe36c9a4849835b9c249b|[286ace0](https://github.com/dorgesilas/Veilwards/tree/286ace050242339eccec8d01c2c69403d33fc9b1)|[3cbe5ab](https://github.com/dorgesilas/Veilwards/tree/3cbe5abf8f65b2e84f9191ea4ff516ebe4427bf1)|
|P01 parent|[2215a34](https://github.com/dorgesilas/Veilwards/tree/2215a34be75fa4c82857acd8bd936047885035f6)|e80f994e811e4d4957e20423f78c4204ebb9a460|[bc258be](https://github.com/dorgesilas/Veilwards/tree/bc258be2fc7de8bde722a07c495857df63e0e878)|[830950a](https://github.com/dorgesilas/Veilwards/tree/830950a420e5f7b31dae6dd67987fe407db834c9)|
|C01|[c623334](https://github.com/dorgesilas/Veilwards/tree/c623334f09ab56ea6d919817bef90f0bf0b944eb)|1ff08a67dfd891ea13c684be628663421c254904|[815e1fa](https://github.com/dorgesilas/Veilwards/tree/815e1fa6dc118de51137a665fcf0a6007b16e57a)|This report's commit on delivery/p-vis-02-p07-p01-c01|

Shared engine 637ba67b4e661681a80891a4956c9a92c4e7f53a. Source branch experiment/p-vis-02-p07-p01-c01. Only the experiment's captains and lab parts changed under src. The remaining changes are isolated tools.

|File|Bytes|SHA-256|
|---|---:|---|
|Veilwards_P-VIS-02-P07-P01-C01_Solo.html|2551834|fcf4263856ff0a3d81c061e3c0d1a1a56e0a343a809c273f73c3a97cb2368bfd|
|Veilwards_P-VIS-02-P07-P01-C01_Solo.zip|694931|9613752b7200836dec853e0680dc5a28d1705f565228a7d6404ca601af66150c|

Clean build from a fresh parent directory, with Node/npm and Python 3 available. ZIP creation uses Info-ZIP with extra fields disabled. File timestamps may change the ZIP checksum on repack. Both downloads were compared byte for byte with the published artifacts and the extracted HTML matched a separate clean detached build.

```sh
git clone --branch experiment/p-vis-02-p07-p01-c01 https://github.com/dorgesilas/Veilwards.git source
npm install --no-save three@0.180.0 playwright-core@1.62.1
cd source
git switch --detach c623334f09ab56ea6d919817bef90f0bf0b944eb
git rev-parse HEAD HEAD:src HEAD:src/engine
python3 tools/build_infantry.py ../node_modules/three/build
sha256sum dist/Veilwards_P-VIS-02-P07-P01-C01_Solo.html
(cd dist && zip -Xq Veilwards_P-VIS-02-P07-P01-C01_Solo.zip Veilwards_P-VIS-02-P07-P01-C01_Solo.html)
```

Replay from source with Chromium at /usr/bin/chromium. Use the full evidence SHA in the delivery note to pin the delivery checkout. The analysis scripts also work with the supplied logs and extracted traces.

```sh
git worktree add --detach ../p6c5-delivery 3cbe5abf8f65b2e84f9191ea4ff516ebe4427bf1
git worktree add --detach ../p7-delivery 830950a420e5f7b31dae6dd67987fe407db834c9
git worktree add --detach ../delivery origin/delivery/p-vis-02-p07-p01-c01
mkdir -p ../compat/log ../compat/views
cp ../delivery/verification/*.py ../compat/
node tools/captain_probe.cjs check ../compat
for b in c05 p01 c01
do
  node tools/arrival.cjs "$b" all
  node tools/arrival.cjs "$b" photos
done
python3 ../compat/wide.py
for b in c05 p01 c01
do
  node ../compat/wide.cjs "$b" lineup
done
python3 ../compat/pair.py
python3 ../compat/cpu.py
for m in desktop mobile
do
  node ../compat/pair.cjs "$m" ../compat
done
node ../compat/cpu.cjs cpu ../compat
(cd ../compat && python3 metrics.py && python3 compare.py && python3 profile.py check && python3 perf.py perf && python3 cpu_stats.py)
node tools/infantry_smoke.cjs ../compat/log
node tools/infantry_lanes.cjs
node tools/infantry_spear.cjs
node tools/infantry_archer.cjs
node tests/individual-animation.mjs
python3 build.py
node --test --test-name-pattern="$(cat ../delivery/verification/pattern.txt)" tests/regression.test.mjs
```

### Open review items

P01 Soldier-only preparation variance remains unresolved. Retain the older C05 portrait Showcase, mixed geometry and stepped terrain limitations. The slope case traverses heights 0 and .34 and cannot establish clearance on every terrain transition. Combined enemy visual aim/frontage remains for its later integration review. No new enemy visuals, Hero art, campaign work, P02 headwear or P03 polish. No merge or production release.
