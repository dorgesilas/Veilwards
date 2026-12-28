# P-VIS-03 / P02-C09-A10 · Independent guards

**FAILED DIAGNOSTIC · owner review only.** The swept checks pass. Spearman took 570 ms to reach full guard in the 10 ms approach test, outside the inherited 449–461 ms band. Both classes returned to carry in 350 ms. Vanguard drew in 450 ms. The single correction pass is complete. No merge, integration or release.

[Offline Solo diagnostic](../../artifacts/P-VIS-03-P02-C09-A10/Veilwards_P-VIS-03-P02-C09-A10_FAILED_DIAGNOSTIC_Solo.html) · [22.16 s comparison](guards.mp4) · [Timing failure](poses.log) · [Timing samples](timing.log) · [Swept checks](results.log)

The first build passed the timing check but had 11 spear draw drops over .7 in the inherited sample. The correction added early compaction and retained same-target responses. The requested Spearman draw reaches 1 at 1.07 s. A predicted obstruction during entry holds displayed draw at .38 until 1.01 s, then the 3.4/s reopening cap lasts through 1.19 s. The smallest remaining decision is whether to apply this hold only after an actual shaft obstruction during initial draw. Keep the immediate safety fallback. [First comparison](initial.log)

## Provenance

Read-only source `dorgesilas/Veilwards`, branch `experiment/p-vis-03-p02-c09-a09-melee-polish`. Destination `khunphaengaming001-debug/VEILWARDS-MERC-2-Lab`, baseline `baseline/p-vis-03-p02-c09-a09-review`, delivery `experiment/p-vis-03-p02-c09-a10-independent-guards`. The full 269-commit history passed git fsck. The destination baseline was fetched back and its commit and tree matched before implementation.

| Revision | Commit | Full tree |
|---|---|---|
| A08 | f9ddd5695cff601585859fa1b894496b939cdca6 | f7d1c23220b584c1cfe77628210e31cdcc6fd6b4 |
| A09 source | 97159a1e5f8e25317f68ee3e9fe2f23c08ecbcaf | b51aa826bca6036bdc642806d7929c317bfac389 |
| A09 review | bc7e36c01c62b8513e65952493983b86750db9dd | 8202ad283b4a46590b865946cbb4310c35daf4a1 |
| A10 source | f07ff429237e06d41c1c43528dbb8b4bc0250cbb | 68455a19e3ec63800b23bc5d49f4c73068b35781 |

The opt-in builder composes the A09 sources with four Training Solo parts. Earlier builds and gameplay files are unchanged. A10 runtime tree `5b1e6938dd1aaef48f43e9adee906b42972c70f5`. Clean A09 rebuild SHA-256 matched `ab4918175ac139a155bb685beecc48b4f22c2cab0b896c301e91ff270c14788c`.

## First contact and stance

In the real six-dummy layout approach (8,9) or (10,9), then (9,10). Order Attack on the near side at 5.72 s and switch at 7.12 s. At 10.64 s move to (14,10), attack the front at 15.04 s and switch to a rear dummy at 16.64 s without resetting. Auto-hits can precede clicks. Single and equidistant approaches run separately. The clip pairs 640×480 Chromium draws at span 16.6, with matching camera crops every 80 ms. It includes the two isolated crowded turns. Labels use member ID and pending, active or personal targets. Owner video was unavailable.

* At 5.04 s free Vanguard 4 was 1.613 tiles from dummy 2 and 1.168 from 3. Heading changed from −.947 toward 2 to +.633 toward 3. At the 5.16 s cue, 4 was pending while 2 remained free and watched 3. All five Spearmen were pending at 4.36 s. Free Spearman 2 watched 3 by 5.04 s, with distances 1.601 and 1.378. Both flanks changed before the first click. The centre retained its lock during the final 60 samples of each tie. The single dummy lock stayed stable after acquisition. Spearman can briefly see the pair en route.
* A09 returned immediately on a valid held reference and could overwrite it on response completion. A10 reuses the local cells at .10 s cadence during approach and for .44 s after displacement exceeds .09, requiring a .18 advantage. The 3/3.9 and weapon bands remain. Real pending turns retain their deadline. Completion or cancellation resumes personal awareness. An automatic hit followed by Attack on the same live target keeps its original reservation. That removed six fresh Vanguard cancellations. Changed targets and death still interrupt. No guard creates a cue.
* A09 narrowed at goal assignment before lean. At 5.84 s Vanguard home width was 1.027 across the target axis. Goal width changed .588 → .942, foot and body width .688 → .938 and tip width .465 → 1.081. Spearman foot width changed .783 → .910. A10 preserves up to .14 of lateral offset on viable lanes and accepts a nearby useful position after clearance checks. Organic selection, fluid step, planting and route logic are intact. The rejected lateral step remains off.
* Across fresh clocks, summed inward anchor travel while the root and cue target stayed fixed and the previous anchor was in reach changed 26.68 → 24.20 tiles for Vanguard and 7.94 → 9.94 for Spearman. Goal changes over .035 changed 10 → 6 and 0 → 4 respectively. Spearman convergence remains a risk. Maximum base differences were .2882 inherited and .5023 fresh. These are viewer differences.

[Landmarks](landmarks.log) · [Widths](widths.csv) · [Per-member 40 ms left/right CSV](trace.csv.gz) · [Aggregate data](analysis.log). Distances follow dummy IDs 1–6. Blade request is pitch in radians, spear request is draw fraction. Blocker is the last rejecting probe, including predictive probes. A blank blocker can accompany a held clamp. Travel measures displayed displacement. The hooks run only in the harness.

## Safety, continuity and authority

| Inherited 40 ms pair | A09 start / midpoint / end | A10 midpoint | A10 minimum across drill |
|---|---|---|---|
| Row 5.10 s, 4 vs 0 | .12687 / .03702 / .12930 | .38774 | .11521 |
| Switch 3.54 s, 3 vs 4 | .12609 / .05582 / .15031 | .52221 | .12501 |

Both A09 failures occurred during .68-radian pending turns. Endpoint-only reopening let the blade cross a peer. A10 checks the relative grip and axis at eighths, holds a restricted opening and eases out. Spears separate requested draw from the displayed shaft, anticipate a turn and try grip movement first. Facing and spacing also changed at the landmarks. The inherited quarter-frame tests sample chords and cannot prove continuous clearance.

| Matched set | Updates per build | Paths | Hits with starts A09 → A10 | A10 minimum body / boot / weapon / lowered shaft |
|---|---:|---:|---|---|
| 38 inherited | 7,620 | 72 | 74 → 74 of 74 | .27312 / .18226 / .10745 / .15811 |
| 24 fresh | 13,950 | 120 | 98 → 105 of 105 | .22119 / .15638 / .08137 / .15823 |

All floors (.19 / .05 / .07 / .15) passed with zero ground faults and committed drift. Fresh A09 also failed the mirrored Vanguard sweep at .04426. At 40 ms, 20 ms and irregular substeps, canonical authority digests, roots, events, RNG, damage, hit timing, ownership, path counts and backstep flags matched A09. Inherited fixtures additionally checked M01 and A08. The tests include withdrawal, reversal, loss, death, cancellation, switches, reissue, guard-only and neutral march. Each recorded start matched a genuine hit and enemy.

| Inherited | Starts | Full strokes | Compact bashes | Pitch reversals | Worst pitch step (rad) |
|---|---|---|---|---|---|
| Vanguard | 176 → 179 | 160 → 166 | 0 → 0 | 750 → 150 | 1.116 → .863 |
| Spearman | 134 → 157 | 122 → 149 | 2 → 3 | 1,102 → 134 | 1.076 → 1.156 |

The original matrix classifier still finds partial-only cues on Vanguard switch at 1.56 s and Spearman cancellation at 3.12 s. At 40 ms direct and Move first Spearman participation changed 5/4/4/4 → 5/5/5/5 and 5/3/3/3 → 5/3/5/5. Outside active strokes, count changes of sign between pitch steps above .025 rad, resetting at a stroke. Fresh reversals fell 1,320 → 429 for Vanguard and 2,436 → 547 for Spearman. Fresh worst steps were 1.028 → 1.153 and 1.23 → 1.23 rad. Abrupt safety folds persist. Spear draw drops over .7 outside strokes fell 7 → 3 inherited and 42 → 8 fresh. Including active strokes, the inherited total remained seven.

[Actions](actions.csv) · [Inherited summary](summary.csv) · [Stations](stations.csv) · [Per-drill checks](check10.log)

## Verification and replay

[Standard results](standard.log) show 1,145/1,147 gameplay passes. Both RES-01 rescue assertions also failed on untouched A09 review. All 32 benchmarks, exact Batch 1, individual animation and seven Training damage browser cases passed. [Controls](controls.log) cover both keys, all six targets per class, reset, ridge, focus, casualty, pan, wheel and simulated pinch (16.6 → 9.96 → 24.9, zero orders). Chromium coalesced back-to-back touch moves in two runs, so the harness allows 150 ms for delivery. No hardware test. Managed Chromium blocked file URLs. [Offline](offline.log) loaded the unmodified bytes using set_content with networking disabled. [Cost](cost.log) lists 77 draw calls, 128 grids, and 1,580 → 2,686 observability checks in software Chromium under load. Device performance remains unqualified.

Clean source worktree at f07ff429237e06d41c1c43528dbb8b4bc0250cbb, from repository root

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_miniature_guards.py dist/three
sha256sum dist/*A10*html
```

At delivery revision copy A09 and the renamed A10 diagnostic from artifacts into dist alongside the pinned A08 and M01 HTMLs listed in the [A09 replay](../P-VIS-03-P02-C09-A09/README.md). Use Python with Playwright, Pillow, /usr/bin/chromium, DejaVu Sans and ffmpeg. The inherited reducer keeps the old base equality between A09 and M01. A10 offsets are measured separately.

```sh
export PYTHONDONTWRITEBYTECODE=1
E=evidence/P-VIS-03-P02-C09-A09
N=evidence/P-VIS-03-P02-C09-A10
python3 "$E/check.py" A09 >dist/check9.log
python3 "$E/turns.py"
python3 "$N/paired.py" >dist/check10.log
for tag in A09 A10; do
  for clock in 40 20 mix; do python3 "$N/replay.py" "$tag" "$clock"; done
  python3 "$N/capture.py" "$tag"
done
for test in reduce turns controls cost; do python3 "$N/inherit.py" "$test"; done
for test in report landmarks timing offline film; do python3 "$N/$test.py"; done
python3 "$N/inherit.py" poses  # expected Spearman entry failure
```

## Destination verification

[Delivery d8bd0545b0a3d42f1538d9257a98bdbd6ee44da0](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/commit/d8bd0545b0a3d42f1538d9257a98bdbd6ee44da0) has full tree `270819725fa7bc10a5c0f08772837efbde18bfa3`. A second repository seeded only with the baseline fetched the destination branch, verified ancestry and passed git fsck. The three downloaded files matched byte for byte. A second clean build from the fetched source reproduced the same HTML. This receipt changes documentation only.

| Pinned file | SHA-256 |
|---|---|
| [Failed Solo diagnostic](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/d8bd0545b0a3d42f1538d9257a98bdbd6ee44da0/artifacts/P-VIS-03-P02-C09-A10/Veilwards_P-VIS-03-P02-C09-A10_FAILED_DIAGNOSTIC_Solo.html) | c79dcd74ec9446240ca186993d94229bfe4598271d7e1d373f20031e0b8d8792 |
| [Matched clip](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/d8bd0545b0a3d42f1538d9257a98bdbd6ee44da0/evidence/P-VIS-03-P02-C09-A10/guards.mp4) | 8cec298c13576a2e6ca442ee15907d042244631ce75b599ac0fa96377f19effc |
| [Compressed trace](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/d8bd0545b0a3d42f1538d9257a98bdbd6ee44da0/evidence/P-VIS-03-P02-C09-A10/trace.csv.gz) | f16d2540b184712e7ea98eb14b4fce555d8d7f7ac7c58afe126aa73db27b4f59 |
