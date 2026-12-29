# P-VIS-03 · P03-C10 · Post-attack recovery and captain materials

**Training Solo for owner playtest.** The experiment stays separate from production. The two rescue checks and the historical Spearman preparation gate remain open.

[Download the Solo HTML](../../artifacts/P-VIS-03-P03-C10/Veilwards_P-VIS-03-P03-C10_Post_Attack_Materials_Solo.html) · [Before](before.mp4) · [After](after.mp4) · [Verification record](checks.txt)

## Owner playtest

Download the raw HTML and open it locally in Chromium. Use **1–4** or tap a name. Drag to pan, pinch or press **+** to zoom, orbit with the curved arrows and press **RTS** to check the normal scale. Selection leaves the field running. Reset between drills.

1. Select **1 Bran**, then **Attack** on Targets 1/3. Inspect both the rear sword and Bran’s shield arm through two attacks. Try **Stop** or **Break away** during windup, then reissue Attack.
2. Select **2 Kael**, switch Formation from balanced to spear, advance Targets once and attack. Compare shield formation. Watch the rear shafts when a peer lunges and when the rank clears. The two light jabs on the second attack share one damage event.
3. Select **3 Wren** and attack. Interrupt a draw with March. Compare the near and far cuffs and check the bow tips.
4. Select **4 Mira**. Use Wound left, Move ally and Focused Mend, then Captain only. Check both palms, wand, cast dip and healing lines. Try March, Reverse, Stop and a sideways ground order with each band.

The precise crowded arrangements below use the replay harness. The playable keeps the four Warbands and its ordinary target controls.

## Recovery evidence

The clips show submitted geometry at normal speed, 25 frames/s. The left field is the C07-derived regiment viewer and the right is the actual Warband. The first 3.2 s show swords, the next 3.2 s show spears with the simulation clock restarted. The CPU raster uses the scene matrices and camera and omits GPU shadows and postprocessing. Separate WebGL captures below show materials.

[Mixed C09](mixed9.jsonl.gz) · [Mixed C10](mixed10.jsonl.gz) · [Warband C09](P03-C09.jsonl.gz) · [Warband C10](P03-C10.jsonl.gz) · [Replay](../../tests/miniature/articulation/replay.js)

Start in balanced formation with the full squad on Hold and one live enemy one tile ahead. Keep the ordinary scheduler. At 40 ms steps the first attack starts at 40 ms. Read the following times relative to each segment start. Slots are zero-based.

| Subject | Enemy lateral offset | What to watch |
|---|---:|---|
| Mixed Vanguard 2 | +0.25 | At 480, 520, 560 and 600 ms the C09 raw sword pitch goes 1.310, 0.877, 0.083, 1.248 rad. C10 gives 1.515, 1.427, 1.287, 1.248. |
| Bran follower 0 | −0.50 | The C09 raw pitch reaches 0.031 at 520 ms and returns to 1.246 at 560 ms. The peer blocking the blade is slot 2. |
| Mixed Spearman 3 | −0.80 | On attack two, peer 1 closes the preview at 2440 ms. The live full shaft is still safe. C09 drops to 0.46 draw at 2600 ms, then reopens to 1 by 2760 ms. C10 holds 1. |
| Kael follower 3 | 0 | Peer 4 forces a real fold at 360–400 ms. With peer 1 still in the lane, C09 reopens to 0.72 at 480 ms and folds to 0.38 by 560 ms. C10 retains the real fold and limits this recovery to compact guard. |

**Sword.** The shared occupation wave shortened the forward swing below the 0.65 windup reset threshold. The old swordPose recomputed the windup weight from falling reach. That restored the backswing just before playResponse cleared it. The first incompatible angle was already present before protectBlade. C10 consumes the stored windup once using the existing attack progress and peak reach. Negative swing begins a new load. Clearance still applies to the submitted pose.

**Spear.** preparedShaftOpen projected an attacking peer’s transient reach into a future lane, extending the existing crowded period through recovery. The preview now uses that peer’s station while shaftAtPose still checks the live lunge, including the rear grip. After a forced fold, settleShaft stops reopening past compact guard during blocked recovery after the forward peak. A zero-time repeat retains the previous slide when draw is unchanged and still checks clearance. Existing retries, hold durations, real obstruction response and captainLane remain in place.

Each JSONL row identifies role, scenario, clock, elapsed time and step in ms, attack ledger events and remaining strike life. Member rows include root, station, display and yaw, writer, phase, readiness, rejection and opening, grip endpoints in body space, submitted base, four sleeve matrices, world weapon matrix and its local transform. Cue and end times are in seconds. Match mixed actions to the frame ledger by cue time. The bow matrix is the last wood span. The dedicated grip tests cover both limbs and the string. A missing field means that path did not supply it. The first film image corresponds to the 40 ms sample, so add 40 ms to the segment playback timestamp for trace alignment. The saved excerpts cover the first 1.02 s or 2.00–3.02 s for the second mixed spear attack. The replay regenerates the longer records with 20 ms, 40 ms and repeating 9/31/27/13/16/24/33/7 ms steps.

## Captain materials

[Bran](Bran.jpg) · [Kael](Kael.jpg) · [Wren](Wren.jpg) · [Mira](Mira.jpg) · [RTS scale](Tactical.jpg) · [C09 WebGL samples](P03-C09-webgl.jsonl) · [C10 WebGL samples](P03-C10-webgl.jsonl)

Read each close sheet across from idle through load, contact, recovery, interruption and movement. Each pair of rows compares C09 and C10 from one side. The tactical sheet uses the center crop of a 1280-square render at span 16.6. These are matched Chromium WebGL captures with the frame loop advanced by the test, using actual materials, camera and geometry. A stage labels the pose sampling time. The ledger records damage separately.

The upper sleeve was already white vertex paint times the captain's coat color in an unlit vertex-color material. The second segment, including its cap beyond the grip, took the cuff tint along its entire length. Bran, Kael and Wren lacked separate palms. Mira’s existing palms used flat skin while the head mesh baked a normal-dependent multiplier into each vertex. The upper-sleeve tint assertion could not detect those differences.

C10 carries coat cloth along both links, keeps a short open cuff at the wrist and positions an existing palm primitive at each grip. The tip at 1.15 times the forearm length is inside that mesh. The face uses the same flat skin finish (#ffdab3) as the hand. The palm batch keeps a contiguous healer prefix for cast indexing. Other hands stage at the far end and flush after submission. Followers retain their materials. Camera, shoulder construction, weapon scale, leg pivots, clothing silhouettes, hair and featureless faces are unchanged.

[Before geometry](P03-C09-arms.jsonl) · [After geometry](P03-C10-arms.jsonl) · [Rear shield view before](P03-C09-back0.png) · [After](P03-C10-back0.png) · [Shield readings](shield.jsonl)

Each WebGL pass records 48 close views plus four tactical views. The projected sample centers and poses agree across versions. Exact skin pixels appeared at both grips for Kael, Wren and Mira and at Bran’s sword grip in the close views. Bran’s buckler covers the front of his left hand. Three extra rear angles found 36, 36 and 31 skin-colored pixels in the left grip windows, against zero throughout C09. The rear surface still hides most of that hand. Counts are sums within projected windows, not segmentation of every visible polygon. C10 head samples for all four included the same exact skin color.

## Regression coverage

[Audit](audit.py) · [Action timing and bow](performance.jsonl) · [Swept ranks](ranks.jsonl) · [Ranged and healing](ranged.jsonl) · [Lifecycle and ridge](lifecycle.jsonl) · [Recovery bounds](recovery.jsonl)

Each replay path ran 3,700 simulation steps with 66 main attack events per build. The scenarios include repeat attacks, a separate open setup, both formations, losing the target, Hold and march during the attack, bows and healing. The Warband open drill removes followers through Training damage. The regiment open setup keeps its squad. The logger saves all rank clocks and the other scenarios at 40 ms. The audit checks the saved control transforms across all those cases.

| Comparison | Mixed | Warbands |
|---|---:|---:|
| Saved member submissions per build | 10,100 | 9,860 |
| Changed sword submissions | 71 | 78 |
| Changed spear submissions | 265 | 4 |
| Changed captain, bow or support joint and weapon submissions | 0 | 0 |
| Largest repeated-draw matrix difference, C09 → C10 | 0.060418 → 0 | 0 → 0 |
| C10 opening decreases / increases above 0.05 | 349 / 626 | 346 / 383 |

The two C09 sword replays dipped below 0.1 rad before the 40 ms handoff. Mixed also dipped at 20 ms. The irregular clock did not reproduce the same deep dip. All C10 late minima were above 1.23 rad. The observed rebounds are absent from the tested windows. This cannot rule out a different twitch in other arrangements.

The replay authority files matched byte for byte per path, including orders and route state, combat ledger, ownership, strikes, effects, flight and line destinations, RNG and path counts. Both fields retained identical movement samples and order results over 84 trials each, 31,584 samples per path, including planted poses, boots, redirects, full reversal, Hold, ridge and crowd. No movement exception. The C09 stationary guard tests also kept all four watched openings unchanged. Genuine clearance still folds weapons.

The 648-frame simultaneous field and special-action comparison also matched. The 12 combat exit records were byte-identical to clean C09. Maximum angle was 36.928°, maximum step 0.12129 tile and maximum settled radius 0.84970. All 48 isolated melee actions had one attack, hit and damage event. Bran’s chop and drive peaks followed damage by 262–280 and 233–240 ms. **Kael’s heavy contact still trails damage by 240–247 ms** and the two light peaks by 104–120 and 264–280 ms. The upright bow, draw interruption, staff, casting and target-switch tests passed. The closest swept weapon distances were 0.14420 for Bran and 0.19000 for Kael. Ridge boot gaps or intersections persist on 14, 12, 10 and 5 frames respectively for Bran, Kael, Wren and Mira, up to 0.58 tile.

Each captain passed 22,320 paired arm samples including interpolated poses. The material probe checked 89,280 individual hands at submission. Maximum grip error was 0.000000260 tile and minimum signed tip inset was 0.000538 in palm coordinates. Both links use the torso’s exact RGB (Bran e97060, Kael 3eb6bc, Wren edb34b, Mira 8759a1). The unlit palm and face use a single skin color. The close sheets and grip windows supplement the cap-plane and vertex checks. Occlusion by weapons, other figures and clothing remains possible.

The archived [C09 checks](baseline.log.gz), [C10 checks](articulation.log.gz), [C07/C08 runs](history.log.gz) and [extra comparisons](checks.txt) retain the replay results. All eight [C07](P03-C07-guards.txt) and eight [C10 mixed](mixed10-guards.txt) swept guard cases passed the historical thresholds. The original 10 ms approach diagnostic still measures Vanguard readiness at 450 ms and **Spearman at 570 ms against 450 ms expected**. Return was 350 ms for both. This is an open inherited issue.

The [unmodified gameplay suite](regression.tap.gz) passed 1,145/1,147. RES-01 1095 (new rescue available on arrival) and 1096 (attack already committed en route) still failed. The main verifier stops on gameplay failure. All [32 benchmarks](benchmark.tap), exact Batch 1 JSON comparison and [147 individual animation checks](individual.json) passed separately.

[Offline Chromium](browser.txt) passed at [1024×768](field1024.png), [390×844](switch390.png) and [844×390](ridge844.png) with the exact delivered HTML. The browser script drove keyboard selection, pointer or emulated touch, March, Stop, Reverse, formation changes, Attack, target cycling, wounds, healing and resets with no network fetch or page error. The host separately checked pinch input, zero pinch orders and line release. The browser used SwiftShader. No physical phone, native GPU frame rate or owner acceptance is claimed.

The seven [Training containment tests](containment.tap) all passed on a separate run using the original timeouts. The [first setup attempt](training-initial.tap) lacked the Node Three dependency. Setting THREE_BUILD_DIR to the prepared dist/three directory supplied the embedded r180 modules. The [concurrent run](containment-initial.tap) then hit four navigation timeouts under load. No assertions or thresholds changed.

## Workload and timing limits

[Isolated timings](isolated-stress.jsonl) · [GC accounting](isolated-alloc.jsonl) · [Concurrent timings](stress.jsonl) · [Concurrent GC](alloc.jsonl)

Linux cloud VM, AMD EPYC 9V74, quota of four CPUs, Node 24.22.3, Python 3.12.14, Chromium 156.0.8078.79. The same 40 full Warbands gave 200 visible figures. The inherited grid uses scripted movement and strikes without navigation. It records 150 timed viewer steps after 45 warmup steps. Shown below are the two median/p95 pairs in ms for each build, in run order C09, C10, C10, C09, after the browser workloads ended. Draw and triangle counts come from the CPU scene raster.

| Mode | C09 ms | C10 ms | Draws C09 → C10 | Triangles C09 → C10 |
|---|---|---|---|---|
| Idle | 2.85/9.742, 5.543/18.935 | 3.081/9.483, 4.312/16.174 | 143 → 144 | 230,440 → 233,160 |
| March | 2.749/11.153, 3.647/20.252 | 5.118/20.864, 4.285/14.997 | 143 → 144 | 230,440 → 233,160 |
| Attack | 3.994/11.09, 4.098/9.488 | 4.596/10.408, 4.85/10.833 | 348 → 349 | 303,400 → 306,120 |

The extra 60 palms at 24 triangles each and 80 wrist bands at 16 each add 140 instances, 2,720 triangles and one shared draw. Usage was 800/840 sleeve, 160/400 palm and **80/80 wrist** instances. The wrist batch is full at 40 captains. The inherited stress harness expands the two melee body and weapon buffers in the host. No new capacity override was applied to the sleeve, wrist or palm pools. The arrow and line pools remained 400 and 2,400 with peaks of 42 and 150, no drops and no path calls.

Maximum sampled heap was 44.42 MB for C09 and 44.16 MB for C10. Separate V8 allocation totals (decimal MB, idle, moving, attacking) were 205.67, 204.79, 286.92 for C09 and 194.38, 204.78, 268.88 for C10. These include warmup, harness and CPU raster. The first pass competed with Chromium and other tests. Its C10 attack p95 reached 178.321 ms. The separate run reduces that interference. Both isolated C10 attack medians increased, while the two attack p95 comparisons went in opposite directions. The C09 attack p95 concern remains open. These short, noisy cloud runs do not establish stable hardware performance.

## Provenance and rebuild

The source branch was still four commits ahead of C09 delivery, with no subsequent C10 playable or receipt. Git transferred the original connected history to [the Silas transfer ref](https://github.com/dorgesilas/Veilwards/tree/transfer/p-vis-03-p03-c10). The experimental branch began at the same object. Only delivery and verification evidence were added. The existing C10 implementation was retained.

| Checkpoint | Commit | Tree |
|---|---|---|
| C09 executable | cd605cab6b6e0d1dceece0c5453fa226c9551dbb | 3b0ed36c8a29a2359ca4ffd03efa59bf4942db57 |
| C09 delivery | 2da1feda794fabb157b25d27e4a234dbb971e72e | 76b0d522e1cdbd44d220f376b15e18f33f3161f4 |
| Initial replay and footage | b480f1d067a1c18be037bd0dbef3261946d11763 | 5ba2636e5c7c6269a7172da8fd633b037262a227 |
| Sword and spear recovery | 5d9bcc3d51175a155a3fa3fa67167f98ff87343f | ec374e27e37a46ce723a467b4665b166e2d276f4 |
| Captain materials | ba182635a0bd778b528a00418e3252bd298a35a1 | cc34420ebf621e54a2eb19cad30cdf838813541f |
| [Healer indexing, transfer and executable](https://github.com/dorgesilas/Veilwards/commit/43bd31d8e472fb84302c3e7b2eb5b940d442f243) | 43bd31d8e472fb84302c3e7b2eb5b940d442f243 | 66cdb941685314170cad274b8b18dfdcad0978fe |
| [Playable delivery](https://github.com/dorgesilas/Veilwards/commit/e5426442efa96120b810498126611b2d6eb2ab72) | e5426442efa96120b810498126611b2d6eb2ab72 | c6d9e8c5deee0bbc9616825efb9c78373cd32eaf |

Verified ancestors include C07 202aa65bc3cd416df103f123e0ddbb6ae24161cf and C08 d068d888ca3ffc20a6df093fe5827aec091055cc. C09 receipt ff2c9571eb998304f16857ee6955cd39e7e87f10 is a separate report-only child of C09 delivery. Its clean archive procedure and stability checks reproduced the published 2,683,253 bytes, SHA-256 `828d67cc393f1ff8372185dafb910ff2b49b7f6d4e05b9a62ef1a43a25f0acf4`.

C10 is **2,685,355 bytes** with SHA-256 `4d7d72b39f6c4ced7e751f343af087e3e4de4c653003411a15a6220d73cbe198`. An independent empty Git repository fetched the Silas checkpoint and rebuilt the clean executable. The delivery read back from Silas matched that rebuild byte for byte. Archive metadata has dirty=false and runtimeTree=null. A normal worktree stamp can differ.

Run from the receipt checkout. Use an empty directory outside Git for the archive. The extra audit and rear-view script belong to this receipt. The guard files can take several minutes to generate.

```bash
set -eu
rev=43bd31d8e472fb84302c3e7b2eb5b940d442f243
root=$PWD
tmp=$(mktemp -d)
git archive "$rev" | tar -xf - -C "$tmp"
D=evidence/P-VIS-03-P03-C10
cp "$D/audit.py" "$D/shield.py" "$tmp/$D/"
cd "$tmp"
export VEILWARDS_SOURCE_COMMIT="$rev"
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
U=tests/miniature/articulation
bash "$U/check.sh"
cmp dist/*P03-C10*html "$root"/artifacts/P-VIS-03-P03-C10/*.html
sha256sum dist/*P03-C10*html
mkdir -p artifacts/P-VIS-03-P03-C10
cp dist/*P03-C10*html artifacts/P-VIS-03-P03-C10/
sed s/P03-C08/P03-C10/g tests/miniature/captains/browser.py >dist/browser10.py
python3 dist/browser10.py
python3 "$U/screens.py" P03-C09 P03-C10 sheets
python3 "$D/shield.py"
for tag in P03-C07 mixed10; do
  python3 -B tests/miniature/shared_motion/guards.py "$tag" 40 >"$D/$tag-guards.txt"
done
python3 "$D/audit.py"
bash "$U/film.sh" 10
bash "$U/encode.sh"
python3 "$U/cost.py"
```

The imported before clip and traces remain intact. To regenerate the earlier film inputs in the scratch archive, run the same film command with 9. The C07 and C08 check scripts use their own historical artifacts. The C07 comparison also reads existing stress and priority fixtures. Production verification used a disposable archive only. No default branch update, integration, release or freeze.
