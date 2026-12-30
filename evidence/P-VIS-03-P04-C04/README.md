# P04-C04 · Cinematic combat footwork

**Isolated Training Solo candidate for owner review.** [Download the pinned HTML](https://github.com/dorgesilas/Veilwards/blob/6b756a76f62f3fa6c0b26268a5b09f71d932afb0/artifacts/P-VIS-03-P04-C04/Veilwards_P-VIS-03-P04-C04_Cinematic_Footwork_Solo.html) · [Brief](https://github.com/dorgesilas/Veilwards/tree/e688790c1616b65ca155d0dcc06853b054f4477a/scrolls/P-VIS-03/P04-C04) · [Timing and aim](metrics.md) · [Performance](cost.md) · [Build proof](identity.log)

The matched combat runs produced 114 starts from 923 opportunities. Readiness, recipients, shot launches and gameplay matched the control. The provisional 2× finish handed control back in 75 ms at the median and 100 ms at worst. Please judge the pace, the turns into and out of guard and how often a packed formation stays still. **Review risks** include extra small changes of direction, Wren’s arm silhouette and higher software firing cost in both runs without riders. Two inherited RES-01 checks still fail. No acceptance, freeze, enemy rollout, CORE change, integration or release.

## Five-minute review

1. Download the raw HTML and open it offline. Toggle Preview off. Select **3 Wren**, keep Targets 1/3 and press **Attack**. Zoom in and watch the same yellow follower through several releases. A bowman can stay where the last step ended.
2. Reset, choose **1 Bran** or **2 Kael**, cycle to Targets 2/3 and Attack. Watch a single guard between strikes, then compare at RTS zoom. Try Stop, March, Reverse and a new target while someone is stepping. The HUD has no forced step. Use the clips for repeatable timing.
3. Select **4 Mira** as a support control. Switch Preview back on, cycle Alpha and Bravo counts and Bow, then return to the field. Mounted figures are static.

### Normal-speed comparisons

C03 on the left, C04 on the right. Software renders use the HTML’s Three geometry and camera. Times below use the simulation clock, one update ahead of video time. A gold mark identifies the tracked member in close views. [Frame records](P04-C04-film.jsonl) · [C03](P04-C03-film.jsonl) · [Order views](P04-C04-angles.jsonl) · [Regiment](mixed7-film.jsonl)

| Clip | Where to look |
|---|---|
| [Field, 6 s](field.mp4) | RTS span 16.6. Wren, Bran and Kael engage together across three cycles. |
| [Bowman, 6 s](bow.mp4) | Wren’s slot 1 moves sideways at 0.76–0.92 s. He retains the position through draws at 2.04 and 4.04 s and steps the other way at 4.68–4.84 s. |
| [Double jab, 6 s](double.mp4) | Kael, slot 4. After the opening heavy attack, look for two extensions around 2.16 and 2.32 s. One completion at 2.48 s, no step between jabs. |
| [Crowded guard, 3.2 s](guard.mp4) | The mark follows sword 3 scanning between opponents. The captain in the middle has a blocked lateral claim at about 0.5 s. Slot 3 misses its roll. Both hold their ground. |
| [Ordinary regiment, 6 s](regiment.mp4) | Mixed harness. Sword 4 steps at 0.68–0.84 s and retains the new station into the second and third attacks. |
| [Finish on March, 2 s](march.mp4) | Reduced Bran group, slot 4. March at 0.475 s, step ends at 0.575 s and forward travel follows. |
| [Plant on preparation, 2 s](plant.mp4) | Same setup with a faster attack cycle. Attack at 0.475 s. At 0.575 s the new preparation takes the remaining 0.06027 tile away from the step. |

The field and close combat clips use ordinary cosmetic selection at 25 fps. The last two use a directed test key and reversed camera at 40 fps. These are deterministic comparisons, independent of real-time rendering throughput.

## Movement and action ownership

The [before-edit recording](baseline.jsonl) covers 960 submissions from slots 3 and 4 of three roles. [Trace hook](../../tests/miniature/footwork/trace.js) · [C04 station logic](../../src/experiments/miniature/footwork/station.part) · [Builder and insertion points](../../tools/build_footwork.py)

| State | Owner and transition |
|---|---|
| Root, path, order and combat | Simulation owns squad position, route, tactical target, cooldown, ledger, damage and RNG. The viewer observes accepted orders separately from C03’s non-Attack interruption hook. |
| Occupation and readiness | prepareOccupation runs the existing formation, response, separation and anchor logic. fluidStep and walkAnchors own member offsets and ordinary anchors. The canonical off, heading, readyLock, choice and response delay still determine rangefinding and timing. |
| Follower | assignResponses and playResponse select and start a real response. A nonzero swing must return to rest. The remaining stroke cue keeps the recipient through recovery. |
| Captain | captainBeats owns the target, time and variant. Bran’s chop and drive and Kael’s heavy and two-jab sequence each have one recovery boundary. A closed wind-up cannot score. |
| Bowman | prepareBows owns the pending shot, point and pull. Launch records which shot released. Both canonical and displayed range checks apply. The opportunity waits for pull to return to zero. A guard scan alone does not replace the committed point. |
| Station, gait and terrain | combatFootwork supplies one optional combat anchor before sampleMiniature measures displacement. advanceFormationOffset consumes travel at the member’s ordinary profile speed, 2.25 / 2.05 / 1.85 tiles per second for sword / spear / bow. The existing ground, stride and guardGait path consumes the displayed displacement. Chase and regroup keep their controllers. |
| Facing and submission | After anchor and pivot placement, actionFacing uses the displayed origin and authored strike offsets. Committed turns retain 17 rad/s for melee, 15 for bow and 19 for support. The guard can rejoin the independent threat scan between cues. The final yaw, gait and pose feed the existing body, weapon and limb batches. |

For an eligible friendly infantry action the viewer mixes squad ID, slot, role, member lifetime and individual preparation sequence. It tests one 0.40 chance, then one opponent-relative direction and one 0.25–0.40 tile length. No gameplay RNG, frame polling of damage, backlog or fallback direction. The destination stays fixed in world space. The code checks the original .85 radius and 1.25 forward sector within 37.5°, terrain, body and local claims, swept melee clearance, other reservations and displayed reach. A failed check leaves the guard in place. Active travel is checked again. Preparation plants immediately. A safe accepted-order remainder uses **finishStepSpeed = 2** once. A real change of occupation can reclaim the station. The viewer state belongs to the member and group, with no new navigation, actor or UI.

Only friendly eligible infantry in Training Solo participate. The Warband captain is eligible with the unit. Lone heroes, backups, banners, healers, riders and enemies are outside this behavior. [Probes](probes.jsonl) found no step state on four support members or six enemies, four replacement followers reused no old station and death cleared the group.

## Matched evidence

The [three-way controls](control.sh) use pinned C03, C04 with combatFootwork disabled in the host and the delivered C04 logic. Mixed5 and mixed7 use the existing ordinary-regiment harness separately. Each build and roster covers 6,846 updates with boot seed 51. Pair, edge and fast runs use 50 ms, 25 ms and a repeating 9/31/27/13/16/24/33/7 ms sequence. Other cases use 40 ms. Every thirteenth update gets a same-time redraw. Scenarios include mirrored Hold, real alternating Attack recipients, reduced and crowded ranks, edge, ridge, loss and rapid reorders.

[Hashes and byte comparisons](m7b.log) cover ordered squad and enemy state, acceptance, paths, RNG, strikes, effects, damage ledger, per-member readiness, heading, recipients, delays, cue times, poses and launches. All three authority streams agree within each roster. Disabled visuals equal C03 byte for byte. Enabled display translation changes in 3,341 Warband and 6,050 regiment samples. No observed valid attack lost or delayed, no extra release or duplicated opportunity. At the bow edge the target moves from 3.19 to 3.21 tiles. Three range rejections per roster appear before travel. [Warband control](P04-C03ref.gz) · [Enabled](P04-C04on.gz) · [Regiment control](mixed5ref.gz) · [Enabled](mixed7on.gz)

### Opportunities and travel

[Counts and rejection details](report.txt) · [Per-role distances and separation check](outcomes.txt) · [Matched input](../../tests/miniature/footwork/matched.js)

Completed counts fired cues observed ending with a live recipient, excluding cancelled or invalid actions. A settled eligible completion gets exactly one roll. Success precedes space validation. Plant means a new preparation cut travel short. Halt means another interruption. Each start is accounted for.

| Roster | Role | Completed | Eligible / rolls | Success | Miss | Start | Finish | Plant | Halt | Rejections after success |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Warband | Sword | 164 | 148 | 68 | 80 | 5 | 2 | 3 | 0 | 55 claim, 7 body, 1 height |
| Warband | Spear | 152 | 138 | 58 | 80 | 5 | 5 | 0 | 0 | 40 claim, 7 lunge, 3 sector, 3 enemy |
| Warband | Bow | 218 | 218 | 62 | 156 | 37 | 22 | 14 | 1 | 20 claim, 1 body, 3 range, 1 ground |
| Regiment | Sword | 125 | 103 | 42 | 61 | 15 | 12 | 2 | 1 | 9 lunge, 7 sector, 8 body, 2 claim, 1 enemy |
| Regiment | Spear | 122 | 104 | 64 | 40 | 20 | 13 | 7 | 0 | 20 sector, 5 claim, 4 body, 15 lunge |
| Regiment | Bow | 212 | 212 | 64 | 148 | 32 | 15 | 17 | 0 | 17 claim, 6 body, 5 sector, 3 range, 1 ground |

Unforced results were 358/923 (38.79%) before validation. These repeat identities across scenarios and clocks. All 249 Warband and 197 regiment cross-clock comparisons agreed on miss or direction and distance. The ordinary two-target run alone produced 15 and 23 starts respectively, all finished. An independent [fixed-geometry sweep](probes.js) used lifetimes 1–4096 per role. Sword 1,585, spear 1,623 and bow 1,670 give **4,878/12,288 (39.70%)** with no change in gameplay seed. Both lateral directions, back and forward were sampled for melee. Bow had zero forward samples. Repeated same-side requests stopped at the sector after 2, 3 and 2 starts. An initial conflicting melee route failed on lunge clearance before reaching the reservation check, so a second geometry exercises reservation rejection separately.

Unforced requests spanned .25125–.39650 tile. In stationary scenarios finished net travel ranged from .25125 to .39161, plants from zero to .39405. Two halts ended at .074 and .270. Moving-root cases are omitted from local net distances. Maximum displayed movement per sampled update touching a station was .148 / .12307 tile. Minimum submitted same-unit center spacing with a placed member was .34609 / .33295 tile, above the .28 check. These sampled bounds cannot exclude every mesh intersection.

During development a scan reclaimed a bow station prematurely and simultaneous regiment lunges reached .2663 spacing. The final source distinguishes shot commitment from guard awareness and reserves lunge space. The final bow and separation evidence above supersedes those runs.

## Orders, preparation and turns

[All 19 trials with timestamps](metrics.md#command-handoff-in-ms) · [Raw timelines](P04-C04-extended.jsonl) · [Three-way commands](commands.jsonl) · [Longer equality run](extra7.log)

The directed command exercise uses cosmetic key 17 for a .39777 tile lateral step and a reduced Bran group. The simulation seed remains 51. March, Reverse (the lab’s retreat to z = 2) and a new Attack on B are issued at .475, .550 and .625 s with .39777, .22902 and .06027 tile remaining. Acceptance is synchronous. The first changed root position follows after 25 ms for March or Attack and 125 ms for Reverse, including the original pivot. Control and candidate have identical authoritative responses. Reverse exercises the playable retreat command. An independently forced AI retreat flag was not timed.

- Across those nine cases, handoff at 100 / 75 / 25 ms by issue point gives **median 75, p95 100, worst 100 ms**. First movement along the order follows at 125 / 100 / 50 ms for March and Attack and 125 / 125 / 125 ms for Reverse. Across all nine this gives **median 125, p95 125, worst 125 ms**. The short log’s “next visible motion” measures any motion after the step. The longer table measures progress along the order. From idle, root and visible forward movement both start on the first 25 ms update.
- Preparation at .575 s immediately plants with .22902 tile left at ordinary speed, .06027 while accelerated and .22902 when Attack and preparation share an update. [Before and after remainder](outcomes.txt) is unchanged on that update. The same-frame case is issued at .550 s. Step completion never gates attack onset.
- Three rapid reorders still finish in 100 ms. The rejected move and a waiting queued move leave the ordinary 200 ms finish intact. Stop, loss and an injected obstruction end activity on the next sample. The obstruction is a directed endpoint injection and is excluded from command byte parity because its location depends on the candidate. All other command cases match, including the longer onset window.

**Awareness.** In the 20 Hz two-target Hold replay, follower 3 strikes target 1 while tracking 2. The stroke ends at .60 s. Yaw reaches 1.201 rad by .95 s and remains there at 2.00 s. Preparation returns toward target 1 at 2.05 s, reaching −1.609 by 2.20 s. Mirrored and retarget cases are in the same trace. The [focus audit](audit.log) covers 16,980 rows, including 1,626 with a competing scan, 410 changed display angles and no measured target, turn-rate or timing mismatch.

**Independent aim.** [Matrix probe](bearings.js) reads submitted chest axes, blade and shaft endpoints and bow grip relative to nock, without the facing predicate. The [160 samples per build](metrics.md) agree on role, member, time, recipient and variant. C04 has 26 samples at placed stations. Captain body and bow release errors round to 0°. The largest ordinary sword body offset is 19.65° and spear weapon offset is 21.95°. The double jab’s partly raised shaft projects as far as 49.27° in both builds. Horizontal projection is less informative for near-vertical poses. The [larger sample](report.txt) also measures ordinary stroke orientation, including authored offsets.

**Twitching remains open.** The C03 loss case shows both Bran and Kael reversing from +.420 to −.680 rad per update at .92 s, frame 22 at 40 ms. The cause of the owner’s observation remains undetermined. Counting consecutive opposite yaw changes each above .025 rad gives 45 → 52 Warband and 46 → 54 regiment. [New cases](reversals.txt) include 14 free-guard corrections as bearing changes and one sword preparation at 4.05 s, slot 0, fast 50 ms replay (+.143 to −.300 rad). No new reversal at committed stroke or release was identified. The small corrections and preparation turn can still read as twitching. No smoothing or rig correction was added.

## Regression and runtime evidence

- [Replay](suite7b.log) and [guard audit](guard7.log) cover 3,700 updates and 66 attacks per articulation run, with zero redraw change, rebound or shaft count errors. The six C10 authority and motion outputs and [12 recovery cases](recovery.jsonl) match byte for byte. The latter reach 36.928°, .12129 tile per sample and .84970 s return with zero late drift. [Six rank](ranks.jsonl), [eight ranged](ranged.jsonl), [six lifecycle](lifecycle.jsonl) and [24 socket and attack](performance.jsonl) records are included.
- [Historical comparison](compare.log) preserves exact C03 station and translation equality on disabled replay. Applying that equality to enabled movement fails as expected. Enabled checks count the intended differences separately and retain root, target, swing, readiness and [eight guard thresholds](mixed7-guards.txt). Of 9,860 Warband rows, 415 change station and translation and 410 change yaw. Eleven Bran rows change idle stance and readyDraw at .56–.96 s with load and extension zero. Of 10,100 regiment rows, 851 change station and translation and 804 change yaw. The guard drills measure a different peer clearance statistic from the placed center check above.
- [Limb sweep](P04-C04-arms.jsonl) covers 22,320 interpolation samples per role. [Dimensions](audit.log) stay within the existing limits. [Bow checks](wood.jsonl) cover 560 frames and 3,366 spans. Minimum wood, string and ground margins are .00667, .01417 and .01313. Wren’s upright bow clears these probes. Her arm silhouette still needs owner review. [Static previews](slots.json) cover 64 combinations, minimum hoof margin .002. No mounted animation or rider work.
- [Individual animation](anim7.json) 147 checks, [benchmarks](bench7.log) 32/32, [Batch 1](batch7.json) exact fixture equality and [Training containment](contain7.log) 7/7. **[Scoped gameplay](scope7.log) 29/31.** RES-01 cases 15 and 16 still fail on rescue priority on arrival and completion of an ordinary attack committed en route. These are historical 1095 and 1096. No new scoped failure. The full gameplay suite was not run.
- The [C03 receipt](https://github.com/dorgesilas/Veilwards/blob/28f1b0ae2bfb1b7374c84ceb870677c3bb35b3bb/evidence/P-VIS-03-P04-C03/README.md) and [turn evidence](https://github.com/dorgesilas/Veilwards/blob/28f1b0ae2bfb1b7374c84ceb870677c3bb35b3bb/evidence/P-VIS-03-P04-C03/turns.md) supply inherited exceptions. Spearman readiness was 570 ms against 450 expected. Kael’s heavy contact trails damage by 240–247 ms and light peaks by 104–120 and 264–280 ms. Ridge edges can intersect boots. No claim of fixing these or Mira’s targeting policy.
- [Offline Chromium 156 / SwiftShader](browser7b.log) loaded the delivered HTML content with network disabled at [1024×768](field1024.png), [390×844](field390.png) and [844×390](field844.png). Keyboard, mobile touch selection, camera orbit, RTS, Attack, Alpha and Bravo count cycles, Bow and preview toggle ran without observed page, console or HTTP errors. [Portrait](alpha390.png) · [Landscape](bravo844.png) · [Orbit](angle1024.png). Simulated pointer handlers also exercised pinch without orders, heal, march and reset in three layouts. Quantitative combat and ordinary regiment evidence uses the deterministic Node host. No physical mobile device or hardware GPU test.

## Cost and headroom

[All median and p95 times, calls, triangles and allocations](cost.md) · [48 raw records](stress.jsonl) · [Runner](cost.py)

Each grid projects 200 infantry (40 captains, 160 followers) with zero or six static mounted pairs. Test-only melee batch capacity accommodates the grid. Idle, scripted movement, repeated attacks and healing every 25 updates, and compressed alternating columns use the same inputs. AI and navigation are outside this viewer test. Two sequential passes in reverse order use 45 warmups and 150 timed updates per case. CPU time includes update and submission. Three separate software raster samples per case give a coarse rendering comparison. A separate V8 GC trace estimates total allocations across the whole case including warmup and instrumentation.

Without riders, firing median / p95 went from 4.97 / 11.68 to 7.04 / 17.72 ms and from 6.64 / 21.14 to 7.48 / 18.59 ms. Allocation rose from 271.3 to 289.5 MiB. With six pairs, firing was 5.55 / 14.44 → 6.30 / 16.70 and 6.02 / 18.13 → 5.16 / 13.83 ms. Allocation went from 270.3 to 278.4 MiB. **The no-rider firing increase warrants follow-up.** Repeats vary and the software timings do not establish a device frame budget.

Firing and congestion produced 67 and 38 active step samples respectively. Firing uses 349 calls and 306,120 triangles, or 365 and 312,088 with six pairs, unchanged across builds. Full infantry occupancy uses 800/840 sleeves, 160/400 palms and **80/80 wrists with no spare capacity**. Observed peaks were 42 arrows, 130 rising and 130 falling lines separately, 150 concurrent and 150 pending. No logged drops, duplicate effects or path requests.

## Provenance and replay

Branch `experiment/p-vis-03-p04-c04` starts at the reviewed C03 playable. The brief and C03 evidence commits were read separately. [Commit chain and comparisons](identity.log) · [Local clean build](build7b.log) · [Separate remote fetch and rebuild](remote7.log)

| Identity | Commit | Tree |
|---|---|---|
| C03 executable | `281b941c62938365108a8502f72baedb9e3f2e05` | `244d31bc55bb74cf9bba31a2d1f014e5afdfd803` |
| C03 playable | `0c296c0f7dc7e40499522e6970f7e02156041f38` | `2b4467aa75d3a77cfe57a53a62b736a39625e6e0` |
| [C04 executable](https://github.com/dorgesilas/Veilwards/commit/7462fbf37c0253c4014c66b2201855d08a8b9e2f) | `7462fbf37c0253c4014c66b2201855d08a8b9e2f` | `dab410bc09a7a6662ff388ef8909265e82950f80` |
| [C04 playable](https://github.com/dorgesilas/Veilwards/commit/6b756a76f62f3fa6c0b26268a5b09f71d932afb0) | `6b756a76f62f3fa6c0b26268a5b09f71d932afb0` | `f036f417e8242d8a2975ed00294c426ab8d4318c` |

The receipt is the evidence-only child of the playable that adds this file. The first command below resolves its exact commit and tree from the branch. The pinned delivery message records both.

- Before edits, the stamped C03 archive rebuilt to 2,703,175 bytes and SHA-256 `c6ae6c860319721f2cc2c03aa7f81856a753951548289dcd38c86f7311d32a0d`, equal to the reviewed artifact.
- **P-VIS-03-P04-C04** is **2,711,272 bytes**. SHA-256 `5d84a0e2c5ad36e7e06c82f57fe6037f862644d14deae1a81cdcd58f9f99e8cb`. The clean stamped build, tested file, checked-in HTML, separately fetched GitHub blob and rebuild from its fetched source parent agree byte for byte. The playable commit adds only the new HTML.

### Build from a clean archive

Use Bash, Python 3.12, Node 24, Chromium with Playwright and FFmpeg. Run from the experiment branch. Keep output outside Git. Repeat with the C03 executable and tools/build_compact_poses.py for the reviewed build. Preparation extracts Three from the preserved organic artifact. The historical replay checkout portion is unnecessary for the standalone build.

```bash
D=evidence/P-VIS-03-P04-C04
git log -1 --diff-filter=A --format='%H %T' -- "$D/README.md"
repo=$PWD
out=$(mktemp -d)
export VEILWARDS_SOURCE_COMMIT=7462fbf37c0253c4014c66b2201855d08a8b9e2f
git archive "$VEILWARDS_SOURCE_COMMIT" | tar -x -C "$out"
cd "$out"
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_footwork.py "$PWD/dist/three"
sha256sum dist/*P04-C04*html
cmp dist/*P04-C04*html "$repo"/artifacts/P-VIS-03-P04-C04/*.html
```

### Reproduce the checks

Use a dedicated scratch parent with the [C10 replay](https://github.com/dorgesilas/Veilwards/blob/69f8eeb2be0d9fb455f4fd0916b14c037649ddc5/evidence/P-VIS-03-P03-C10/README.md) prepared in a sibling named run, including its six output streams, recovery.jsonl and mixed10.html. For the audit, extract the C03 evidence directory from its receipt into the sibling c03e. Run the engine checks from a clean Git checkout of the executable with prepared dist/three using `bash tests/miniature/footwork/engine.sh`. It writes the five engine logs to the parent and continues past the known scoped failures. The following commands operate on the scratch build. Host overrides and directed examples remain outside shipped behavior.

```bash
T=tests/miniature
U=$T/footwork
cp -R "$repo/$D" "$D"
cp ../run/dist/mixed10.html dist/
PYTHONPATH=tools python3 -B - <<'PY'
from pathlib import Path
from build_captain_facing import facing
from build_footwork import footwork
p=Path('dist')
v=facing((p/'mixed10.html').read_text(),True)
(p/'mixed5.html').write_text(v)
(p/'mixed7.html').write_text(footwork(v))
PY
node "$T/healer/host.mjs" P04-C03 "$U/trace.js" >"$D/baseline.jsonl"
for tag in P04-C03 mixed5; do
  node "$T/healer/host.mjs" "$tag" "$T/articulation/replay.js"
done
bash "$D/run.sh"
bash "$D/guard-audit.sh"
python3 "$D/compare.py"
python3 "$D/audit.py" ../c03e/evidence/P-VIS-03-P04-C03
bash "$D/control.sh"
node "$T/healer/host.mjs" P04-C04 "$D/probes.js" >"$D/probes.jsonl"
bash "$D/extras.sh"
python3 "$D/report.py"
python3 "$D/outcomes.py"
python3 "$D/reversals.py"
python3 "$D/metrics.py"
python3 "$D/browser.py"
bash "$D/film.sh"
bash "$D/angles.sh"
python3 "$D/encode.py"
python3 "$D/cost.py"
python3 "$D/cost_table.py"
```

Stop for owner review.
