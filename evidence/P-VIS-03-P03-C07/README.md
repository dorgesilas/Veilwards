# P03-C07 · Shared movement and Mira awareness

**Training Solo candidate for owner playtest.** [Download the offline HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/202aa65bc3cd416df103f123e0ddbb6ae24161cf/artifacts/P-VIS-03-P03-C07/Veilwards_P-VIS-03-P03-C07_Shared_Movement_Awareness_Solo.html) and open it locally. [Watch the comparison](https://raw.githubusercontent.com/dorgesilas/Veilwards/202aa65bc3cd416df103f123e0ddbb6ae24161cf/evidence/P-VIS-03-P03-C07/shared.mp4) · [Paired checks](comparison.txt) · [Chromium field](field1024.png) · [Portrait](switch390.png) · [Landscape](switch844.png).

Try March, Stop, reverse, and Attack in each of the three infantry lanes. Select 4 while the others are fighting. Wound left, then wound right again to give another patient a lower HP percentage. Watch the casting hand finish before the next patient takes priority. The four groups share the same Training field. C08 designation, healing policy, campaign integration and release remain outside this work.

The comparison uses C06 left and C07 right. Vanguard starts at 0 s, Spearman at 9.36, Archer at 18.72, Mira at 28.08 and alternating ally activity at 37.44 followed by wounds at 43.44. Each role shows changing combat bearings, then cuts to a controlled 1.18-tile displacement after a march and Hold. The displacement is injected to reproduce the edge case. The ensuing recovery is the controller's. Footage is normal-speed CPU reconstruction from actual scene submissions and Three camera, RTS span 16.6, 40 ms steps sampled every third frame. Lighting and strokes can differ from WebGL. The field stills are live offline Chromium.

## Movement results

The new opt-in builder composes C06 with two local viewer parts. All four groups, including Mira slot 4, use the shared signed fluid controller. No changes to production inputs, roots, combat decisions, healing, scheduler, RNG, paths, geometry, banners, equipment, markers or UI. [C06 traces](P03-C06-motion.json) and [C07 traces](P03-C07-motion.json) use 20 ms, 40 ms and irregular clocks. Summaries below take the worst sampled value across clocks. Angles are for accepted expanded goals relative to the live group axis. A figure can cross the boundary during a smooth turn or return.

| Group | C06 → C07 maximum angle | C07 final max radius | C07 largest world step | Min displayed spacing |
|---|---:|---:|---:|---:|
| Vanguard | 23.68° → 23.68° | .84969 | .11464 | .211 |
| Spearman | 26.16° → 26.16° | .84969 | .12054 | .267 |
| Archer | 102.46° → 36.13° | .84980 | .08832 | .272 |
| Mira and four acolytes | 72.67° → 34.96° | .84927 | .06800 | .280 |

The circle is the existing .85 rest threshold. Only expanded goals use the 75° sector, including melee lateral correction. Planning keeps the 1.25 station radius and 1.35 motion leash. Ranged members keep their individual live eligibility and a common retained group bearing. Steering changes goals without projecting figures. No measured step exceeded the inherited .16 check. The largest melee steps occurred during initial combat acceleration and weapon motion at .28 s. The test injection itself is excluded. Raw rows contain time in ms, root x/z, basis in radians and member arrays of slot, displayed x/z relative to root, combat flag, goal x/z, radius, angle in degrees, landing flag, landing x/z, velocity x/z and anchor state. Inactive goal fields are historical.

[Matched clear leg C06](P03-C06-speed.jsonl) · [C07](P03-C07-speed.jsonl). With fixed root, 20 ms steps and a clear local target from z offset −.58 toward 1.15, measured inner speeds changed from 1.25 to 2.0625 tiles/s for both melee roles and .56 to .924 for Archer, Mira and acolyte. Time to reach z ≥1.11 changed from 1.48 to 1.08 s melee, 2.88 to 1.88 s Archer and acolyte, and 2.84 to 1.82 s captain. The 1.65 multiplier applies to pursuit caps including outside catch-up and movement headroom. Signed acceleration, braking and remaining distance still limit short legs.

[Before](P03-C06-probe.txt) · [After](P03-C07-probe.txt) · [Recovery, wall and immediate engagement](return.txt). C06 could keep the visible anchor at 1.18 while the hidden offset settled. Archer instead returned to its old .533 slot. C07 takes the displayed anchor on release, tries a radial free landing and bounded lateral alternatives, including one clear sidestep around a packed rank. Blocked figures wait and retry. Legal figures can keep their current location. The measured near/far return peaks were .305 and 1.16036 tiles/s at .89 and 1.25. The blocked 1.15 position stayed put until cleared, then reached .845. Combat superseded recovery in all groups without a trip through center. All 12 motion trials had zero late displacement over the last 4.8 seconds. The inherited root-obstacle tuck and last-resort root fallback remain in fluidStep. No new clamp or teleport was added.

## Awareness and cues

[Alternating C06](P03-C06-locks.json) · [C07](P03-C07-locks.json). Across six seconds of staged distance crossings and alternating attack pulses, each of the five members changed gaze target nine times in C06 and zero times in C07. Total heading direction reversals fell from 47 to 34. Small turns following a moving ally remain. The captain went from 11 reversals to zero. Scans retain the original stagger, 3.55 acquisition and 4 retention distances. A live fighter stays relevant over its ordinary action interval and the next scan. The member rows record slot, focus, watch, preview, fighter, pursuit, cue action, cue recipient, heading and lift.

[Real-order tie trial](priority7.json) · [Reference](priority6.json). Two real attack orders produced gaps between attacks. A staged equal-HP tie retained preview ID 1 across all figures. The existing scheduler picked ID 0, and all five faced that genuine cue. All 51 event entries matched. Wound ratio changes during a gesture did not replace its snapshot. Death, retirement, range exit and re-entry were exercised. [Blocked patient](blocked.json) forced a local wall, then removed it. All five looked toward the fighter between attempts while engagement remained on the patient. Nine line pairs emitted, 36 suppressed, zero drops and duplicates. No alternate heal or manual designation.

[Boundary checks](limits.txt) · [Parked C06](P03-C06-park.json) · [Parked C07](P03-C07-park.json) · [40 ms gate detail](focused740.json) · [Heal traces](heals.jsonl). Root cutoffs remain 3.401 and 3, personal gates .8 times runtime range at start and emission. Zero outside claims during the initial five-second Hold. One tile inward enabled real actions. Five committed arrows and 15 line pairs survived a target exit. The C06 re-entry check now accepts an already personally eligible member engaged with that same live target. Requiring another reservation would force an unnecessary move after free landing. In that Mira case three members were already in range and two had no useful legal post.

## Regression and cost

- [Checks](checks.txt) · [Individual controller](individual.json) · [A10 C06](guard6.log) · [A10 C07](guard7.log). Eight 40 ms guard drills per revision passed swept clearance and motion thresholds. 31,584 movement frames matched authoritative fields. 60 of 84 pose trials matched exactly, including all Mira travel trials. The other 24 first differed with the route empty at Hold or settling. Archer can stop local drift during Hold. Move onset, reissue and root measurements matched. All 45 drill digests and actions matched. One irregular close Vanguard drill showed 11 background shots versus 10. All 39 Archer trials matched cue identities, orders, interruptions and gameplay. Personal eligibility changed 766 releases to 763, with per-case counts in the comparison. Half-draw, geometry and duplicate checks passed. All 39 heal trials matched gameplay and 969 pairs with original timing and recipients.
- [Shared fixture](P03-C07-field.json) matched C06 authoritative history through 180 frames and 1→4→3→2→1 switching, including ongoing orders, camera, upgrades, HP and identity. Zero wand seam across 900 samples, 30 rises and falls. Chromium SwiftShader passed desktop and two mobile dimensions. Three simulated pinch sizes and seven Training containment tests passed. Physical touch and hardware frame rates remain unverified.
- [Stress samples](stress.jsonl) and [CPU median/p95](comparison.txt) in C06, C07, C07, C06 order. All 68 runs kept 200 visible and identical calls/triangles, no added path requests or pool drops. The original Training melee batches hold five figures. Only the test harness expands their matrix buffers to 200 before timing. Three raster samples per run, 150 timed viewer updates. Mira made 7,280 awareness scans per full run and 3,640 mixed in both revisions. C07 peak sampled heap 44.45 MB, post-GC 25.84 MB. Representative C07 active CPU median/p95 in ms across the two runs was 1.24/2.21 and 1.22/2.34 Archer, 1.35/2.89 and 1.30/2.62 Mira, 2.27/4.36 and 1.74/3.65 Vanguard, 2.23/5.97 and 2.30/6.07 Spearman. Spearman recovery p95 rose to 4.15 and 3.77 from 1.50 and 2.47. Some early runs overlapped other checks. CPU times are noisy and do not establish device performance.
- Standard verify passed 1,145/1,147. Only known RES-01 failures 1095/1096 remained. All 32 benchmarks and exact Batch 1 passed separately. Inherited A10 Spearman readiness 570 ms versus 450 ms remains open.

## Provenance

| Stage | Commit | Tree |
|---|---|---|
| C06 executable | a10cbd2c4bad563f2cc3bc5c486a77e3420991ea | 21699b750e91a2cde334919cee3ce8b45149f7f6 |
| C06 delivery and C07 base | 17b9d41466d3423685744416f98097a2a7977c71 | d1e3449775b6983401070563c6aeb3067121c218 |
| C07 clean executable | 11de45ebadee6a18aef32938fc1a9d0972313eb9 | c672aff4a5737dd4cff7d3a7de7ac557079149d9 |
| C07 delivery | 202aa65bc3cd416df103f123e0ddbb6ae24161cf | ad0a40c4be2d8b7fe1c354f0662612ff248095d3 |

The clean C06 build matched 2,664,261 bytes and SHA-256 `75d61ce64d1a8f65600196949754e08aed9ced3aaf0ef83162eb2496b649e067`. Two clean C07 builds yielded 2,669,971 bytes and SHA-256 `3a54c76223edb9913bad65fb6d44fba7647c30e9b61330f058088984fd0f8c4d`. An independent empty Git repository fetched the published delivery from dorgesilas/Veilwards. Its commit and tree matched, and git show extracted byte-identical HTML. This README is a subsequent documentation-only receipt.

## Replay

From the delivery checkout with Python 3, Playwright, Chromium, Node 24 with playwright-core, and ffmpeg with drawtext. Evidence commands replace local measurements.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
git worktree add --detach ../c07-source 11de45ebadee6a18aef32938fc1a9d0972313eb9
three="$PWD/dist/three"
(cd ../c07-source && python3 -B tools/build_miniature_shared_motion.py "$three")
cmp ../c07-source/dist/*P03-C07*html artifacts/P-VIS-03-P03-C07/*html
U=tests/miniature/shared_motion
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C07
bash $U/check.sh
node $T/host.mjs P03-C07 $U/more.js >$D/return.txt
node $T/host.mjs P03-C07 $U/blocked.js >$D/blocked.json
for n in 6 7; do
 node $T/host.mjs P03-C0$n $U/priority.js >$D/priority$n.json
 python3 -B $U/guards.py P03-C0$n 40 >$D/guard$n.log
done
bash $U/film.sh
sed s/P03-C06/P03-C07/g tests/miniature/engagement/browser.py >dist/browser7.py
python3 dist/browser7.py
python3 $U/stress.py
python3 $U/compare.py
node tests/individual-animation.mjs
python3 verify.py
# Run separately after the inherited failures
node --test-reporter=tap tests/benchmark.test.mjs
node tests/compare_batch1.mjs tests/fixtures/v4451 >dist/batch7.json
python3 -c 'import json; assert json.load(open("dist/batch7.json"))==json.load(open("tests/fixtures/batch1-comparison.json"))'
THREE_BUILD_DIR="$three" node --test tests/training-damage-containment.browser.mjs
```
