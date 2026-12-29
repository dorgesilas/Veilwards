# P04-C01 · Wren and mounted Knight review

[Download Training Solo](../../artifacts/P-VIS-03-P04-C01/Veilwards_P-VIS-03-P04-C01_Mounted_Review_Solo.html) · [Wren before and after at 1×](wren.mp4) · [Field](field1024.png) · [Alpha](alpha1024.png) · [Orbit](angle1024.png) · [Bravo](bravo1024.png) · [Last survivor](last1024.png)

**Owner review pending.** The owner no longer saw the C10 twitch. Wren’s bow still contacted the head in that build. This experiment changes Training Solo visuals only. No integration or release.

## Review in the downloaded HTML

1. Start at field scale. Select **3 Wren** and try March, Reverse, Stop and Attack. Watch the inside of the hood as he draws, turns and lowers the bow. Keys 1–4 keep all Warbands available.
2. **Alpha** focuses cyan and **Bravo** focuses orange. Orbit for a second angle. **RTS** returns to field scale. The preview toggle hides both groups without changing the selected Warband.
3. Use each group's numbered button independently. Three shows front slots 0 and 1 and rear 2. Two keeps 0 and 2. One keeps 2. Zero clears the group. Press again to restore all three. **Bow** replaces the rear lance with Archer Backup. Bravo starts with it enabled. Each horse and rider goes away and returns together.

## Provenance

Branch `experiment/p-vis-03-p04-c01` starts at the exact C10 playable. The [brief](https://github.com/dorgesilas/Veilwards/tree/21b57de6be46f4f38cd851d252ae7ddef5a93297/scrolls/P-VIS-03/P04-C01) provided direction only.

| Checkpoint | Commit | Tree |
|---|---|---|
| C10 source | 43bd31d8e472fb84302c3e7b2eb5b940d442f243 | 66cdb941685314170cad274b8b18dfdcad0978fe |
| C10 playable | e5426442efa96120b810498126611b2d6eb2ab72 | c6d9e8c5deee0bbc9616825efb9c78373cd32eaf |
| Wren carry | c31c64103626fd2b980437db8c69f15393a4d4fa | 78285c4fc056c47ac56c3fd6c2cc569aed46988a |
| Wren sockets | a74620a36cc4c113eec4cee67d48c2bbf3257814 | 27f7af3873ac82b148e84276caa95a889dab71c9 |
| Mounted executable | e03d581d2279dc4a61119b798a6b52357dcb16cb | 9ab827bab3e9f90158f841bca962db379afc4c94 |
| Playable only | f0ee47a67f13d152adba987fe3befdf04c5315dd | 57ac145d6fefe42f7af7869e6193121b2cd5585c |

C10 matched its [receipt](https://github.com/dorgesilas/Veilwards/blob/69f8eeb2be0d9fb455f4fd0916b14c037649ddc5/evidence/P-VIS-03-P03-C10/README.md) at 2,685,355 bytes and SHA-256 `4d7d72b39f6c4ced7e751f343af087e3e4de4c653003411a15a6220d73cbe198`.

P04-C01 is **2,697,274 bytes** with SHA-256 `3dcaedfcd954cd77ab65574fac192e7bbc6647321e9b4ba06a413f21ebfad66c`. The GitHub branch was fetched into a separate bare repository. The delivered blob compared equal to the tested archive output. A second build from the fetched source with the exact stamp also compared equal. Omitting the stamp changes the bytes.

Run from a repository containing the delivery, using an empty directory outside Git.

```bash
set -eu
rev=e03d581d2279dc4a61119b798a6b52357dcb16cb
out=$(mktemp -d)
git archive "$rev" | tar -x -C "$out"
git show f0ee47a67f13d152adba987fe3befdf04c5315dd:artifacts/P-VIS-03-P04-C01/Veilwards_P-VIS-03-P04-C01_Mounted_Review_Solo.html > "$out/published.html"
cd "$out"
export VEILWARDS_SOURCE_COMMIT="$rev"
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_mounted_review.py "$PWD/dist/three"
cmp published.html dist/*P04-C01*html
sha256sum dist/*P04-C01*html
```

## Wren

[Probe](../../tests/miniature/mounted/wren.js) · [Measurements](wren.jsonl) · [Arms and materials](arms.jsonl)

C10 wood and cord centerlines struck head triangles on the first idle frame. Negative bounding margins alone would not establish penetration. The old lower joint also dipped under ridge terrain even when the tip cleared. The revised composed grip holds the bow at local x −0.120. The nearest extent of the full head, hood and hair is −0.102828. After allowing for thickness the smallest separating margins were **0.002971 wood and 0.012921 string** in coat space. Straight segment extrema occur at the ends, so these lateral bounds cover the spans at the sampled poses.

The 560 steps at 40 ms covered 320 flat and 240 ridge samples with idle carry, march, abrupt reversals, draw to 1, release, interruption and recovery. The lowest sampled endpoint was 0.022 tile above terrain. Terrain checks include the low joint and tip. This samples steps and does not prove every intervening terrain edge. The film uses 125 actual poses at 25 fps in a software rasterizer with staged targets. The bow retains its upright curved limbs, grip-based arrow origin and C10 clock. Elbow and drawing hand follow the adjusted grip. Wren’s sampled arm separation reached a minimum of 0.03269. All four captains passed 22,320 paired samples each with the existing material and grip checks.

## Static formation

[Historical art](https://github.com/dorgesilas/Veilwards/tree/c7eaf6883bcf5b66f2cb415ef811c2529fdd85e9/src/experiments/infantry) and reviews 6dade1e and 36d62da informed the horse mesh, sockets, team cloth and reins. The viewer, orders and sword were left behind. The rigid neck and uniform coat use the balanced horse with two pivots per leg, rigid hooves and a seated rider at 0.80 scale. Front centers are 1.18 tiles apart and the rear is 1.10 tiles behind. Those distances have no gameplay meaning.

[Expanded geometry test](clearance.js) · [Results and instance limits](slots.json)

All 64 combinations of independent counts and roles preserved seed, paths, selection, slot, squads, enemies, strikes, effects and combat events. No simulation entity is created. Minimum world box gaps were 0.3411 tile between figures and 0.4458 to a preview pennant. Hooves cleared the flat staging surface by 0.002. Lance center x −0.212 and radius at most 0.035 put it at least 0.0504 tile outside the rider head envelope at this scale. Weapon boxes also cleared the horse head and neck. Shadows are excluded. A projected overlap is possible at oblique angles. Live infantry can walk through this stationary display.

## Checks and limits

[Offline Chromium log](browser4.log) · [Portrait field](field390.png) · [Portrait close](alpha390.png) · [Landscape field](field844.png) · [Landscape close](bravo844.png) · [Backup alone](last844.png)

Chromium with SwiftShader ran the standalone payload offline at 1024×768, 390×844 and 844×390. Clicks and emulated taps exercised both count cycles, role switches, visibility, camera focus and return to RTS. Wren stayed selected through preview edits. All four roles and Attack remained accessible. Portrait focus crops the flanking infantry. Use RTS or landscape to compare scale. These are software results without a physical phone, touch digitizer or hardware GPU test.

[Checks and hashes](check4.log) · [Rank comparison](compare.txt) · [Mixed guard drills](mixed10-guards.txt) · [Recovery](recovery.jsonl) · [Timing](performance.jsonl) · [Ranks](ranks.jsonl) · [Ranged](ranged.jsonl) · [Lifecycle](lifecycle.jsonl)

* Six C10 outputs matched byte for byte on the same inputs, covering combat authority, simulation, movement rows, motion, simultaneous field and action records. All twelve exit records matched too. Rank replay kept roots, stations, displays, swings, targets, phases and unaffected grips. Wren’s adjusted grips were measured separately. Across 3,700 frames there were 66 attacks, 383 opens, 346 folds and zero redraw error, rebound or shaft failures. Late Bran pitch stayed above 1.23 on all three clocks. Kael still folded at 360–400 ms and stayed at or below 0.38 at 440–600 ms.
* The separate historical C10 mixed viewer rebuilt identically. Its eight fresh 40 ms guard drills matched the previous file and passed original separation, step, ground and planting limits. P04-C01 itself uses the Warband replay. Simulated pinch/reset checks passed all three sizes.
* [Benchmark tests](bench4.log) passed 32/32. [Animation](anim4.json) recorded 147 checks. [Batch](batch4.json) matched C10. [Scoped engine run](scoped4.log) passed 20/22. RES-01 1095/1096 remain open (6/7 in this subset), covering rescue priority on arrival and an attack committed en route. The full engine suite was not repeated.
* The historical Spearman readiness measurement remains 570 ms against 450 ms expected. Kael's heavy contact trails damage by 240–247 ms and the two light peaks by 104–120 and 264–280 ms. Ridge boot clipping remains possible. No combat, readiness or locomotion retiming was attempted.

To repeat, copy this evidence directory into the clean executable archive after building. Put the C10 replay archive from the linked C10 procedure in a sibling directory named C10. Run `bash evidence/P-VIS-03-P04-C01/check.sh`, `python3 tests/miniature/mounted/browser.py` and `python3 evidence/P-VIS-03-P04-C01/cost.py`. The material test substitutes the new build identifier only. For film frames add `FILM=1` and load healer/raster.js before mounted/wren.js in the Node host. For mixed guards use the C10 receipt procedure with the C10 stamp.

## Software workload

[Harness](cost.py) · [Samples, heaps and allocation trace totals](stress.jsonl)

The matched cases use 200 visible infantry (40 captains and 160 followers). The preview adds six mounted pairs to that same load. Two passes ran in reverse order relative to each other. Each cell gives median / p95 milliseconds for the visual update over 150 steps after 45 warmup steps. Calls and triangles are software submission medians from three frames per mode. The allocation column sums V8 GC trace bytes in a separate 195-step run including warmup and raster samples. It approximates allocation traffic, not retained heap.

| Build | Mode | Pass 1 | Pass 2 | Calls | Triangles | MiB |
|---|---|---:|---:|---:|---:|---:|
| C10 | Idle | 10.19 / 48.85 | 3.98 / 18.59 | 144 | 233160 | 245.2 |
| C01 off | Idle | 4.44 / 25.34 | 3.77 / 38.63 | 144 | 233160 | 190.7 |
| C01 +6 | Idle | 6.47 / 40.51 | 8.11 / 33.36 | 160 | 239532 | 186.7 |
| C10 | Motion | 4.85 / 36.73 | 3.79 / 19.76 | 144 | 233160 | 190.7 |
| C01 off | Motion | 3.39 / 13.17 | 3.43 / 34.19 | 144 | 233160 | 187.2 |
| C01 +6 | Motion | 9.54 / 51.12 | 4.97 / 25.00 | 160 | 239532 | 190.5 |
| C10 | Fire | 13.14 / 61.98 | 9.21 / 71.38 | 349 | 306120 | 275.7 |
| C01 off | Fire | 8.76 / 35.93 | 13.48 / 77.70 | 349 | 306120 | 289.4 |
| C01 +6 | Fire | 10.04 / 42.60 | 7.47 / 35.30 | 365 | 312492 | 238.7 |

The six pairs add 16 calls and 6,372 triangles. Shared CPU contention and concurrent software rendering make the timing spread too large for a speed claim. The grid scripts motion and fire without pathfinding and expands melee body and weapon buffers in the test host. Sleeves used 800/840, palms 160/400 and wrists **80/80**. Arrow and line peaks were 42/400 and 150/2400 without drops. The static fixture has six horse slots, 24 hooves, two pennants, six lance and two bow slots. It does not test live capacity.

## Handoff

Stop for owner review. P04-C02 retains the planned per-horse offsets, speed-blended gait, restrained pitch and bounce, adaptive seat, rigid neck, cosmetic turn steps, bounded occupation, combat adjustment, braced guard and coordinated thrust. Turning radius stays deferred until later. Mira targeting remains a separate discussion.

CORE remains deferred until Props and RTS Controls are accepted and Management authorizes an exact downstream baseline and owner. The local slot controls never infer survivors from HP or hide live soldiers. Existing five-member mechanics, AI, reach, restoration, Campaign and multiplayer are untouched. The brief’s dependency audit and future boundary, attrition, restoration, upgrade, save and admission tests still apply at that baseline.
