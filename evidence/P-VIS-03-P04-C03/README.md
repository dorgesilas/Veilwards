# P04-C03 · Compact captain poses

**Training Solo · owner review** &nbsp; [Offline HTML](../../artifacts/P-VIS-03-P04-C03/Veilwards_P-VIS-03-P04-C03_Compact_Poses_Solo.html) · [Captain comparison, 23.68 s](captains.mp4) · [Follower 3, 5.20 s](scanning.mp4)

Open the downloaded file offline. Keys 1–4 select Bran, Kael, Wren and Mira. Use Attack, let two attack ticks play, then try March and Stop. The review controls show static mounted pairs. RTS returns to field scale.

## Delivery status

**Ready for owner review.** The playable is unchanged. This receipt adds evidence only. The three revised silhouettes, between-strike preference and static mounted previews remain open for owner judgment. No acceptance or freeze has been recorded.

| Evidence source | Scope and result |
|---|---|
| Recovered from the original execution | The stamped builds, replay, clearance sweeps, comparison sheets, clips, browser and touch runs, engine checks and both performance runs below were completed before the interruption. Their logs and measurements are preserved here. |
| Checked during delivery recovery | Fetched the [original assignment](https://github.com/dorgesilas/Veilwards/blob/bc09d582b4df8a8f531e31a11412f336754426aa/scrolls/P-VIS-03/P04-C03/README.md) and the remote delivery independently. Confirmed parentage, source stamp, build ID, byte count and SHA-256. The remote HTML, local artifact, browser-tested build and independent clean rebuild are byte-identical. Both recovered source inputs for the new fitter and builder match the fetched executable revision. |
| Evidence integrity checked during recovery | Compared all nine compressed trace files with their original raw files. Rechecked the six gameplay outputs against C10, C01 and C02, Kael and focus parity, both stress logs, the Batch 1 fixture, 147 animation entries, video metadata and report links. No expensive test suite or build was repeated. |
| Remaining limits | Scoped gameplay has two inherited RES-01 failures. Firing took longer in the repeated C03 software timing run. Hardware impact remains unresolved. The full gameplay suite, physical mobile performance and exact alignment to the private recording were outside the completed verification. No new functional defect was identified during recovery. |

[Playable at its delivery commit](https://github.com/dorgesilas/Veilwards/blob/0c296c0f7dc7e40499522e6970f7e02156041f38/artifacts/P-VIS-03-P04-C03/Veilwards_P-VIS-03-P04-C03_Compact_Poses_Solo.html) · [Executable revision](https://github.com/dorgesilas/Veilwards/commit/281b941c62938365108a8502f72baedb9e3f2e05) · [Build identities and reproduction](#provenance-and-replay)

## Owner checklist

- [Bran](Bran.png) — Does the shield still read at rest? Check the downward cut, then the separate thrust and the feet.
- [Wren](Wren.png) — Check the relaxed carry from both sides and the elbow as the hand meets the string. The support arm opens farther at carry.
- [Mira](Mira.png) — Check the free side against the skirt and the forward wand lift, especially during the fast return.
- [Kael](Kael.png) — Compare the heavy thrust and two quick jabs. Check all four at [field scale](Field.png).
- [Two targets](scanning.mp4) — Watch the lower right follower while Bran looks left. Decide whether an idle swordsman should still look around between attacks. The current rule permits this.

Every pair shows C02 left and C03 right at the same simulation time. [Capture code](capture.sh) reads submitted Three instances with the test CPU raster, no shadows or postprocessing. Films run at 25 fps, one frame per 40 ms step. Captain clips start at 0, 5.92, 11.84 and 17.76 s in sheet order above. Same oblique camera, no time warp. The close sheets use front, left profile, oblique and right profile views. The field sheet uses matched native crops from a 400 × 300 field view at span 17. At that scale some differences are only a pixel. Close framing can crop a weapon tip. These are geometry views with other squads and enemies suppressed for the captain comparison. The follower film retains the group and targets.

[Frame log](P04-C03-frames.jsonl) records role, index, yaw, load, extension, pull, gait, stance, variant and support lift/cue time. [Extra frames](P04-C03-extra.jsonl) catch Mira's first lift and interrupt Wren's second draw. [Sheet keys](review.js) and [overrides](extra.js) are zero based. Mira uses 0/3/6/8/10/12 for the first six rows and Wren uses 68 after March at 67. Other March rows use 110 after the order at 109. The captions describe the phase nearest the sample, not damage events. Both frame logs match C02 exactly.

## What changed

The [C02 fitter](../../src/experiments/miniature/correction/arms.part) replaced caller elbows with an outward pole on a fixed-radius circle. Bringing the grip closer could push the elbow farther out. I retained the existing grip tracks, then authored [role and side guides](../../src/experiments/miniature/compact/pose.part) in coat space using lift, extension and draw. Each guide is projected perpendicular to the shoulder–grip axis. A bounded displacement along the axis allows unequal links. The bend stays at least .019 off the axis on the tested paths. Wren's bow shoulder moves inward and slightly up at carry, easing back with forward travel. The grip never moves to satisfy the fit. No previous frame, new mesh, smoothing, clock or allocation in the fitter. Cuffs, palm, cloth and ordinary troop code are inherited.

[Pre-scoring bounds](../../tests/miniature/compact/bounds.md) were committed at 259f096 before the implementation. [Measurements by phase, side and worst frame](shape.md) · [Bend direction](continuity.txt) · [C02 submissions](P04-C02-points.gz) · [C03 submissions](P04-C03-points.gz)

| Captain | Peak protrusion L / R, C02 → C03 | Peak elbow height L / R relative to shoulder, C02 → C03 | C03 link range | Largest link step | Max reach |
|---|---|---|---|---:|---:|
| Bran | .07445 / .07480 → .02366 / .04557 | −.02707 / −.02386 → −.06755 / −.03605 | .07400–.09800 | .01700 | .184215 |
| Wren | .02332 / .05305 → .02400 / .03863 | −.02753 / +.04290 → −.03403 / +.02668 | .07400–.09800 | .01603 | .177755 |
| Mira | .06457 / .07463 → .02700 / .04422 | −.04856 / −.01735 → −.06334 / −.02470 | .07400–.09800 | .02339 | .154030 |
| Kael | .07225 / −.02012 unchanged | −.02969 / −.03960 unchanged | .09400 | <.000002 | .180008 |

Each side has 2,790 submissions including redraws across balanced, spear and shield, with 40 ms, 20 ms and irregular steps. Each role has 22,320 clearance samples including interpolation. Width is absolute elbow x minus half coat width (.063 melee, .053 Wren, .056 Mira). Height is elbow y minus shoulder y. Peaks are independent. Durations sum step lengths across nine passes, 72 s per role. Redraws add zero. Pass and time identify extrema. The raw triples a/b/c are submitted shoulder, elbow and grip. The caller column measures departure from the old pre-fit elbow, which is not an acceptance target. [Phase definitions](../../tests/miniature/compact/poses.js) use the cue and pose state. The sweep spends little time at true carry, so the stills start without an enemy.

* **Bran.** Shield-side time beyond .040 fell from 72 s to zero. Sword side fell from 70.636 to .700 s. The tighter guard retains extra room for the loaded sword. The first chop and next drive use separate beats with the original leg and return curves.
* **Wren.** The support bend at carry opens from 76.13° to 115.61°. Its elbow is .00764 farther out there and the overall lateral peak increases .00068. This trade reduces the tight triangle. The other side goes from 6.801 s beyond .040 to zero. The upright bow stays at x −.120. [C02](P04-C02-wood.jsonl) and [C03](P04-C03-wood.jsonl) match through 560 carry, shot, turn, interrupt and ridge steps. The [box sweep](span.js) includes the ridge redraw, 3,366 spans, 32 slabs per span and every overlapping tile. Wood and string clear the bounding plane of the hood, hair and head by .0066715 and .0141715 coat units. Ground minimum including thickness is .0131337 tile. Conservative radius checks give .002971/.012921 and centerline ground .025. The coat is inside the lateral envelope. [Hand checks](P04-C03-contact.jsonl) give <.00000037 error at the support grip and both string ends at the nock over 218 fully raised samples, including the draw sequence. The drawing hand approaches and leaves the nock when lowering. These tests sample transitions and do not prove collision freedom at every intermediate time.
* **Mira.** The free arm stays within .027 beyond the coat. Wand-side time over .040 fell from 72 to 3.452 s. The peak cast is .03781 beyond the coat. The largest link step in the entire set occurs during her rapid gesture. Review it in motion. The existing palm drives the wand and outgoing staggered streaks. Friendly focus and healing are unchanged.
* **Kael.** [C02](P04-C02-kael.gz) and [C03](P04-C03-kael.gz) decompressed records match byte for byte, including both arms in the tilted frame, shaft, legs and boots. [Separate wrist matrix comparison](wrists.log) also matches. The [on-shaft socket probe](performance.jsonl) retains the sliding pair .060 apart, heavy and double attacks and interrupted recovery.

**Historical control.** All 44,640 C02 links and all 11,160 C03 Kael links meet .094 ± .000002. All 33,480 changed C03 links fall outside that historical tolerance. They pass the declared .074–.098 bounds and .188 reach with the original .000002 tolerance. Actual reach also stays below .186. Maximum matched grip difference is .000000364. [C02 clearance](P04-C02-arms.jsonl) and [C03 clearance](P04-C03-arms.jsonl) passed the existing embed, front, cuff, hand, inter-arm, redraw, paint and palm tests. Maximum successive bend direction changes were 31.95°, 26.93° and 44.57° for Bran, Wren and Mira. No sampled pole reversal. Visual acceptance remains open.

## Why the lower right sword turns

**The reproduced look to the right is an idle scan.** The return to the left begins when the next attack takes ownership. No facing change. This reproduces the described pattern without the private recording. It cannot establish the original recording's exact target IDs or frame alignment.

[Boundary excerpts and controls](turns.md) · [C02 log](P04-C02-watch.gz) · [C03 log](P04-C03-watch.gz) · [Mixed regiment](mixed5-watch.gz) · [Replay source](watch.js)

On a fresh flat Training boot select Vanguard, retain squad 0 at (7,5), place A = 1 at (6.28,5.62) and B = 2 at (7.76,5.62), clear the spatial grid, issue Hold and advance until 5.19 s or later. No forced target or gesture. The first 40 ms sample puts slot 3 near (7.29,5.27). Slot 4 is Bran. The logs include the seed (2944197943 at frame zero) on every row, frame, time, dt, command history, attack ledger, slot, body position, action and scan [ID,x,z,bearing,valid], cue age, response, swing, phase, focus, retained bearing, heading, pivot if present, join, yaw, submitted body and blade directions, guard, gait, local hand and tip. Radians use +z as zero. The head is part of the body mesh. The sword angle uses the weapon's long axis. The neutral test reconstructs a zero-stroke grip and .306 blade from guard and lane opening, then compares them with actual submissions transformed back into the member frame. It does not use the lock to construct the reference.

| Step | Last recovery | First neutral | Next preparation | First / second idle interval |
|---|---:|---:|---:|---:|
| 50 ms, 20 Hz | .550 | .600 | 2.050 | 1.450 / 1.400 s |
| 25 ms, 40 Hz | .700 | .725 | 2.025 | 1.300 / 1.250 s |
| 9/31/27/13/16/24/33/7 ms | .680 | .707 | 2.016 | 1.309 / 1.249 s |
| 40 ms, film | .640 | .680 | 2.040 | 1.360 / 1.320 s |

At .640 s the scanner already sees B and base heading is −.727. The old A stroke still has .002039 swing. Body yaw is −1.607 and blade yaw −1.427. Hand and tip miss neutral by .000219 and .000535. At .680 s those errors fall to about .0000001 and the first join step brings the body to −1.167 toward base −.287. By 1.000 s the body is at +1.19. Bran stays left. At 2.040 s preparation takes A again, turning from +1.19 to +.515 while still at guard. At 2.080 the body faces left and by 2.200 it has reached −1.61 as the stroke starts. There is no intervening free frame during visible recovery. This repeats at 2.720 and 4.720 s. Across both-target free/completion rows the largest tip departure was below .00000029.

The occupation heading runs in parallel. After turning and anchor placement, [actionFacing](../../src/experiments/miniature/correction/facing.part) gives response or residual swing with strokeCue the final yaw, then joinScan approaches the base at 11 rad/s. Guard/gait and preparation update the local pose. The submitted body confirms yaw within .000000051 rad. No pivot took control in this example. The melee captain uses its own beat and residual load/extension cancellation gate. Bow pending/pull and Mira's active cue have separate branches. [All-role audit](audit.txt) covers 16,980 cross, loss, order and reverse rows with 1,626 other scans, 212 stroke returns and 295 bow returns. The C02 and C03 focus files match exactly. No focus/aim or turn-rate mismatch.

The 35,100 rows per build cover Vanguard and Lancers, all members, five setups and four clocks. C02 and C03 differ only in reconstructed hand endpoints on 3,510 Bran rows at submission precision. With A alone or mirrored to the right, slot 3 stays with A in the film clock. In shield congestion B moves to (7.28,5.73) and attacks select B while the scan sees A. The ordinary mixed regiment's corresponding right member is slot 4. Its idle window is 1.36 s on the first film-clock cycle. The initial diagnostic omitted integer destination tiles and its attack orders were rejected. The linked replay uses enemyGroundTile and checks all three acceptances. At 0, 1.84 and 3.64 s it actually orders A, B, A and the response changes with them. This separate control distinguishes retargeting from the stationary case. No grace timer or permanent alignment was added.

## Regression and containment

[Regression log with hashes](suite6.log) · [Recovery](recovery.jsonl) · [Mixed guards](mixed5-guards.txt) · [Ranks](ranks.jsonl) · [Ranged](ranged.jsonl) · [Lifecycle](lifecycle.jsonl)

- The six files authority10, sim, rows.json, motion.json, field.json and authority.ndjson match C10, C01 and C02 byte for byte. Across 9,860 C02/C03 Warband rows there are zero changes in station, root, translation, swing, target, readiness or yaw. 8,420 rows also retain identical arm and weapon records. The inherited mixed10 → mixed5 facing comparison covers 10,100 rows with 403 historical yaw changes and no station, root, translation, swing, readiness or target changes. All eight mixed guard drills match C02. The 12 C10 recovery rows match exactly. Maximum angle 36.928°, step .12129, return .84970 s, late drift zero. Movement onset, March/Stop, interrupted action, retarget, loss and regroup checks remain in the replay.
- [147 individual animation checks](anim6.json), [Batch 1](batch6.json) exact fixture equality, [Training containment 7/7](contain6.log) and [benchmarks 32/32](bench6.log). [Scoped gameplay 29/31](scope6.log) retains the two RES-01 failures, 15/16 in this selection and 1095/1096 in the historical full suite. They cover rescue priority on arrival and completion of an en-route attack. No new scoped failures. The full gameplay suite was not rerun.
- Inherited issues remain open. Spearman readiness is 570 ms against 450 ms expected. Kael's heavy contact trails damage by 240–247 ms and the light peaks by 104–120 and 264–280 ms. Boots can intersect ridge edges. Mira targeting policy is separate.

[Offline Chromium](browser6.log) used the exact HTML with offline contexts and SwiftShader. [Desktop](field1024.png) 1024 × 768, [portrait](field390.png) 390 × 844 and [landscape](field844.png) 844 × 390. Keys 1–4, Attack, RTS, orbit, preview toggles, both groups, 3 → 2 → 1 → 0 → 3 cycles, bow swap and selection retention passed without captured page errors or external HTTP requests. [Touch run](touch.log) tapped all four Warbands and orbit in [portrait](touch390.png) and [landscape](touch844.png). Pointer harness checks covered 15 pairs per viewport with zero pinch orders. These were emulated layouts, without physical mobile or hardware GPU testing.

[Alpha](alpha1024.png) · [Orbit](angle1024.png) · [Bravo](bravo1024.png) · [Last rider](last1024.png) · [Portrait](alpha390.png) · [Landscape](bravo844.png) · [64-state check](slots.json)

Both three-slot previews remain static. The 64-state result matches C02 byte for byte, including pool and isolation checks. No mounted animation or acceptance is implied.

### Cost at 200 visible infantry

[Full table with CPU median/p95, calls, triangles and allocations](cost.md) · [Raw counts](stress.jsonl) · [Repeated timing table](repeat.md) · [Repeat data](repeat.jsonl)

Same 40 captains and 160 followers with zero or six additional static pairs. Node CPU update and submission measurements use 45 warmups then 150 samples per condition, in forward and reverse order. Calls and triangles are software scene counts. The separate allocation run sums V8 collection-log allocated bytes per mode, including warmup and test overhead. These are estimates, independent of retained heap. The inherited grid expands melee body and weapon buffers for the stress roster.

Both versions submit 144 calls / 233,160 triangles at idle and in motion and 349 / 306,120 in fire. Six pairs add 16 calls and 5,968 triangles in each case. Sleeves 800/840, palms 160/400 and wrists **80/80** leave no spare wrist capacity. Arrows peaked at 42/400 and lines at 150/2400. No path calls or drops. The first pass shared CPU with browser and replay work. The repeat followed the main browser pass, with some overlap with the separate touch check. In the repeat, C03 firing medians with six pairs were 7.60 and 8.58 ms versus 6.25 and 7.06 ms for C02. Corresponding p95s were 70.17 and 27.03 ms versus 38.47 and 18.52 ms. Firing was also slower with zero pairs in that repeat. Treat this as a performance concern to verify on hardware. Neither run establishes a frame budget or isolates the cause.

## Provenance and replay

[Brief](https://github.com/dorgesilas/Veilwards/tree/bc09d582b4df8a8f531e31a11412f336754426aa/scrolls/P-VIS-03/P04-C03) · [C02 receipt](https://github.com/dorgesilas/Veilwards/blob/49400d04a68b5fcae1155872999cff305d4403d8/evidence/P-VIS-03-P04-C02/README.md) · [C02 contract](https://github.com/dorgesilas/Veilwards/tree/75d2e4c5a848640744edc968b508394411014581/scrolls/P-VIS-03/P04-C02)

The implementation branch `experiment/p-vis-03-p04-c03` starts at the reviewed playable. The C02 receipt was fetched separately. Before editing, the archived stamped C02 build reproduced its 2,701,310 bytes with SHA-256 `7759809fcb3c7ddf264b7363b4c52fbf5bafc47138b094675b57b4b8532661da`. Verified ancestry includes C01 f0ee47a67f13d152adba987fe3befdf04c5315dd and C10 e5426442efa96120b810498126611b2d6eb2ab72.

| Checkpoint | Commit | Tree |
|---|---|---|
| C02 source | 78b3ca5894d66e8163e6584ad37c5805d26f133e | 0a9b72389681a1f88755f45f7fda79aee51e8e96 |
| C02 playable | a57161365454bff784b99f372808516bf1a0913e | 4b2786a5729fa3d7e4c9259284bde1055e669d87 |
| C03 executable | 281b941c62938365108a8502f72baedb9e3f2e05 | 244d31bc55bb74cf9bba31a2d1f014e5afdfd803 |
| C03 playable | 0c296c0f7dc7e40499522e6970f7e02156041f38 | 2b4467aa75d3a77cfe57a53a62b736a39625e6e0 |

**P-VIS-03-P04-C03** · 2,703,175 bytes · SHA-256 `c6ae6c860319721f2cc2c03aa7f81856a753951548289dcd38c86f7311d32a0d`. The tested build, published blob fetched into a separate bare repository and stamped rebuild of that fetched source passed cmp. The evidence receipt is the direct child of the playable. Its immutable SHA is the revision of this file at publication and can be printed with the first Git command below.

```bash
set -eu
D=evidence/P-VIS-03-P04-C03
git log --diff-filter=A -1 --format='%H %T' -- "$D/README.md"
export VEILWARDS_SOURCE_COMMIT=281b941c62938365108a8502f72baedb9e3f2e05
out=$(mktemp -d)
git archive "$VEILWARDS_SOURCE_COMMIT" | tar -x -C "$out"
git show 0c296c0f7dc7e40499522e6970f7e02156041f38:artifacts/P-VIS-03-P04-C03/Veilwards_P-VIS-03-P04-C03_Compact_Poses_Solo.html >"$out/published.html"
cp -r "$D" "$out/evidence/"
cd "$out"
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_compact_poses.py "$PWD/dist/three"
cmp published.html dist/*P04-C03*html
wc -c published.html
sha256sum published.html
```

For regression, use Node, Python, local Chromium with Playwright, Pillow, DejaVu Sans and FFmpeg. Prepare the [C10 replay](https://github.com/dorgesilas/Veilwards/blob/69f8eeb2be0d9fb455f4fd0916b14c037649ddc5/evidence/P-VIS-03-P03-C10/README.md) in a sibling directory named run with its dist files and recovery evidence. The C02 file is copied by preparation. To repeat the pre-edit control, archive the C02 source above separately, stamp with its own SHA and use tools/build_captain_facing.py after the same preparation.

```bash
T=tests/miniature
host(){ node "$T/healer/host.mjs" "$@"; }
cp ../run/dist/mixed10{.html,-recovery} dist/
PYTHONPATH=tools python3 -B - <<'PY'
from pathlib import Path
from build_captain_facing import facing
Path('dist/mixed5.html').write_text(facing(Path('dist/mixed10.html').read_text(),True))
PY
bash "$T/compact/sweep.sh" P04-C02
host P04-C02 "$T/correction/trace.js"
host P04-C02 "$T/articulation/replay.js"
host mixed5 "$T/articulation/replay.js"
bash "$D/check.sh"
bash "$D/wrists.sh"
bash "$D/watch.sh"
for test in shape continuity audit turns; do python3 "$D/$test.py"; done
bash "$D/capture.sh"
python3 "$D/browser.py"
python3 "$D/touch.py"
python3 "$D/cost.py"
python3 "$D/cost_table.py"
python3 "$D/repeat.py"
python3 "$D/repeat_table.py"
```

Run [engine checks](engine.sh) from the repository checkout with dist/three prepared. The script retains the scoped failures in the log before running the other checks. The [corrected watch replay](watch.js) supersedes the missing-tile order control in the original capture probe. The film uses only its Hold scenario.

**Stop for owner review.** No merge, release, production, simulation, balance, pathfinding, networking, multiplayer, roster or CORE changes. Mounted animation and any new between-strike preference remain separate decisions.
