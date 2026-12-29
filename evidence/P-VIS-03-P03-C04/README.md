# P03-C04 · Ranged occupation · owner playtest

Isolated Training Solo on `experiment/p-vis-03-p03-c04-ranged`. No integration, release or acceptance. [Download the offline HTML](../../artifacts/P-VIS-03-P03-C04/Veilwards_P-VIS-03-P03-C04_Ranged_Occupation_Solo.html?raw=true). Save locally and open in a browser. In Archer try Attack, switch targets and Move during draw. In Mira try Wound left, move during healing, reverse and reissue after arrival. Check the grip, station spacing and stop on your device.

- [Range and wands](range.mp4) shows C03 left and C04 right, Archer then Mira. [Close](close.png) and [RTS](rts.png) use the same order.
- [RTS arrival](arrival.mp4) and [enlarged crop](feet.mp4) show C03 Mira, C04 Mira and the Vanguard reference left to right. March, reverse, Hold and short reissue. All footage uses 40 ms updates, every second frame at 12.5 fps, 1× time.
- CPU reconstruction from actual Training scene submissions, Three camera, matrices, meshes and projected strokes. No GPU, browser layout, shadows, postprocessing or device timing. Fine lines, textures and antialiasing can differ. Chromium's launcher could not find /usr/lib/chromium/chromium. All seven browser containment cases blocked at launch. Browser smoke, touch feel and hardware performance remain open.

## Scope and provenance

Verified C03 source 385ac14f13c281c6f15a1ffd8397fe5b5b3cfaa8 / tree 9757470b3b2d40d67998a3fa18680c88d1a8bfd8 and its delivery 74925e500935e20f6a16eb56a8b143615b71bc4a / tree fbbb9663aba39b45fad90b492e1a8519c8aacd90. C04 source c83ff881fcb6fc8f8480930f5bfc931c50c816b2 / tree 8d3f7ce0b1a8520c9c87eacd37dcefc945fa8586 / src 7a25570d112627cb020121740934ca18a06933bd. Only a new opt-in builder and two viewer parts. Existing source, builds, controller, dispatch, RNG, events and production entry points untouched.

Two builds of the clean sparse source checkout yielded 2,662,166 bytes, SHA-256 `21e68392ce31146090ea2a597673f8028e9110f523a958cdb4aa96aa5cd36d8c`. The checkout used the GitHub manifest with verified input blobs, commit and tree, empty status and matching index. Delivery identity and independent fetch go in the branch receipt.

## What changed

- Existing watch targets guide stationary figures. The current shot or queued primary's world snapshot overrides awareness. Each member uses s.range (3.4 Archer Alpha, 3 Mira) and its own planar center after separation, including anchored offsets. At each release the gate reads submitted p.x/z in world coordinates. No swing displacement on these rigs. No range tolerance. Local probes up to .09 tile use existing ground tests and fluidStep acceleration, front or oblique, within .85 of the root. Member clearance .28, captain .32 and banner probe .15. Keep the reached station. This is local steering with no guarantee of finding a path through a packed rank. A root order takes priority. An out-of-range start consumes that visual reservation. An out-of-range release consumes just that emission. Existing flights, jitter, early/late Move, self and fatal snapshots, bow links, impact ring, healing effect, streaks and secondary feedback retain their implementations.
- C03 follower yield accumulated displacement that was paid back at rest. Removed that lag from Mira. A view of survivors plus captain slot 4 feeds fluidRest, keepFormation, fluidStep, walkAnchors and placeAnchor. Retained separate captain clearance, follower separation and independent banner. Remap or engagement frees anchors at their displayed position. Melee eligibility unchanged. Safe anchoring still depends on terrain, idle state and the inherited clearance checks.
- Original miraStaff wood #925735 and crystal #58c8be, follower cube, ball, two exposed fittings and ceramicRidge in original ivory tones. Omitted two enclosed pieces (trim and center fitting) inside the opaque orb. Bake cloned meshes once around the legacy .545 grip, .27 local scale before 80/130 body scale. Passive palm carries the wand with .24/.13 radians outward tilt for hair/hood clearance. Active palm still supplies the original streak origin before wand submission.

## Verification

[Paired checks](checks.txt) used 20, 40 and repeating 9/31/27/13/16/24/33/7 ms. 84 movement comparisons, 31,584 samples matched for roots, heading, velocity, turn, route length and occupancy. Orders, accepted legs, paths, profile, speed, ownership, seed, root onset and boot onset matched. Aligned Mira and Archer begin on the first update. Mira body timing now follows actual translation during redirect and Hold. For example the 20 ms redirect had follower motion at 20 ms in C03 from drift, now at root start 300 ms. Turning feet still respond at 20 ms. All 45 drill state digests, orders and selected pose hashes matched, including 30 melee. Three Vanguard close records differ only in background Archer shots.

[Arrival data](arrival.json) rows give time, root x/z, velocity, remaining route count, adapter anchor flag, then body x/z, left boot x/z and gait for slot 0 and, where present, captain. Root stopped at 2.84 s in both Mira cases, Vanguard at 3.24 s. Slot 0 residual axial motion through 4.8 s fell from .10047 to zero. C04 anchored at 3.44 s. Captain z stayed at 1 scene unit after stopping. Left boot z from 2.84 to 3.04 s went .713 to .736 for the follower and 1.045 to 1.011 for Mira as gait faded. Ridge peak step .0286 with zero blocked samples. Dense idle settled with zero later drift.

- 39 Archer trials matched full state, paths, orders, RNG, ownership and ledger hashes. 849 to 834 visual releases. [Every omitted arrow](arrows.json) matches a denied member on solo (2) or switch (3) per clock. Retained releases match original cue, slot, time, quick flag and recipient. No duplicates or unauthorized releases. Max link seam .00000556. Early/late, .499/.500/.501, kill, loss and redraw checks passed.
- 39 healer state/event traces byte matched, including ordinary, self, captain only, moving ally, switches, Focused Mend, Additional 1/2, busy, casualties and recovery. 351 gestures, 978 paired lines, 75 casualty/lifecycle cancellations, identical starts, release times and endpoints. Maximum palm gap .000000133. Edge checks cover duplicates, zero heal, death, movement during casting, formations, reset and reused IDs. Deliberate 410-arrow saturation separately rejected ten at capacity 400.
- [C03 placement](P03-C03.json) and [C04 decisions](P03-C04.json) cover 1,610 paired samples. Decision rows give case, role, time, cue ID or shot time, target ID, slot, phase, world x/z, distance, limit and allowed. Frames give 40 ms index, slot/x/z/distance lists, arrows, rises, falls, ring calls and effect count. Targets placed 3.39 and 2.99 ahead. Three figures acted first, then all five. Rear slots reached 3.399/3.395 and 2.998/2.999. Minimum sampled spacing .327/.293. Last .56 s stable. The last Archer volley has one pending at capture end. All-in first cue gave five arrows or 15 rises. Forced rear placement gave zero on the first cue with ring calls and existing heal effect still present. Forced exit denied two arrow and nine line emissions after valid starts. Moving and beyond shift targets, exit shifts the viewer fixture, wall injects a blocked strip. Beyond and exit hold simulation after authorization and advance viewer time. No synthetic authorization or replacement casts.
- Full verification 1,145/1,147 with inherited RES-01 failures 1095/1096. A10 Spearman 570 ms vs 450 ms stays an inherited diagnostic. Individual animation 147 checks, infantry Archer 1,001 aim and 1,124 offset samples, navigation 22/22, benchmark 32/32, exact Batch 1 matched. Node handlers covered roles, targets, selection, reset, pan, zoom and pinch at 800×600 and simulated touch 390×844.

## Cost

[Stress runs](stress.jsonl) and [pending arrows](pending.jsonl). C03/C04/C04/C03, both grids, idle, motion, crowd, fire and mixed, all 200 centers visible. 45 warm-up and 150 timed updates per scene, software frames sampled every 17 updates. Below are means of the two run medians/p95 in ms. Calls and triangles are submitted scene counts. Shared host noise affects tails.

| Scene | C03 viewer | C04 viewer | C03 CPU raster | C04 CPU raster | Calls | Triangles |
|---|---|---|---|---|---|---|
| Archer fire | 1.01/1.69 | .98/1.66 | 61/65 | 65/75 | 89 → 89 | 175420 → 175420 |
| Mira fire | .92/1.72 | .88/1.52 | 75/86 | 85/108 | 129 → 131 | 203900 → 284860 |
| Mira motion | .70/1.28 | .69/2.59 | 79/97 | 84/100 | 129 → 131 | 203900 → 284860 |
| Mira crowd | .78/1.32 | .75/1.38 | 69/81 | 89/111 | 129 → 131 | 203900 → 284860 |
| Mixed fire | .99/2.12 | .93/1.65 | 72/78 | 75/83 | 112 → 114 | 189660 → 230140 |

Two instanced batches add 80,960 triangles for 40 captains and 160 followers. This increases software raster cost. Mixed has 20 bands plus 100 Archers. Peaks 193 flying/200 pending arrows, 600 active/600 pending line pairs. Mixed stress scripted distant recipients suppressed 1,578 lines per C04 run. Zero drops or paths. Fixed 400 flight and 2,400 pair pools, four reservations per identity. Sampled heap maximum 45.0 MB and final post-GC maximum 27.9 MB across runs. No added path or network calls.

## Replay

Use a clean C04 source checkout for the build. In the delivery checkout repeat the preparation line to stage both playables. Use Python 3, Node 24, ImageMagick and ffmpeg with drawtext. Run from repository root. Generated evidence replaces local measurements when rerun.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_miniature_ranged.py dist/three
sha256sum dist/*P03-C04*html
# In delivery after staging
T=tests/miniature/healer
R=tests/miniature/ranged
D=evidence/P-VIS-03-P03-C04
bash $R/check.sh
bash $R/film.sh
for v in 3 4; do node $T/host.mjs P03-C0$v $R/boundary.js; done
node $T/host.mjs P03-C04 evidence/P-VIS-03-P03-C02/trials.js $R/arrows.js >$D/arrows.json
for k in archer healer; do KIND=$k node --expose-gc $T/host.mjs P03-C04 $T/raster.js $R/pending.js $T/stress.js; done >$D/pending.jsonl
python3 $R/compare.py
```
