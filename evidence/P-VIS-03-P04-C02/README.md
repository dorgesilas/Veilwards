# P04-C02 · Captain reach, committed facing and mounted silhouettes

**Training Solo for owner review.** [Download the offline HTML](../../artifacts/P-VIS-03-P04-C02/Veilwards_P-VIS-03-P04-C02_Captain_Facing_Mounted_Solo.html) · [Normal speed comparison](comparison.mp4) · [Mounted comparison with infantry](Knights.jpg) · [Rider details](Riders.jpg)

Open the downloaded file. Keys 1–4 select Bran, Kael, Wren and Mira. Try Attack, change targets, then interrupt with March or Stop. Watch Kael’s first heavy thrust and the following pair of light jabs. Use Alpha or Bravo to focus the static riders and RTS to return to field scale. Each numbered preview button cycles 3 → 2 → 1 → 0 → 3. Bow replaces slot 2, which survives last. The preview toggle leaves the Warband selected.

## Identity and build

The [pinned brief](https://github.com/dorgesilas/Veilwards/tree/75d2e4c5a848640744edc968b508394411014581/scrolls/P-VIS-03/P04-C02) supplies instructions only. Branch `experiment/p-vis-03-p04-c02` starts at the C01 playable. The clean C01 replay reproduced 2,697,274 bytes and SHA-256 `3dcaedfcd954cd77ab65574fac192e7bbc6647321e9b4ba06a413f21ebfad66c`. C10 source 43bd31d8e472fb84302c3e7b2eb5b940d442f243 and playable e5426442efa96120b810498126611b2d6eb2ab72 remain the regression references.

| Checkpoint | Commit | Tree |
|---|---|---|
| C01 source | e03d581d2279dc4a61119b798a6b52357dcb16cb | 9ab827bab3e9f90158f841bca962db379afc4c94 |
| C01 delivery | f0ee47a67f13d152adba987fe3befdf04c5315dd | 57ac145d6fefe42f7af7869e6193121b2cd5585c |
| Sleeves and grips | 90c499e43dd025cc78a511b253d2689f8f5a6c54 | ffd921c4434512cebb4e800cdfefefc2710a2130 |
| Facing | 795ac5d85f7cbd842868b9c616e95b3ddff6c51d | 79cdbbcaa8b514ff83144d26e045b1113235f769 |
| Mounted | d567d6f4e17da6f1449ee9280d9a3a0d216547bd | a3551b170e6f4d288b597ad577859f9dbdae54a1 |
| Final executable | 78b3ca5894d66e8163e6584ad37c5805d26f133e | 0a9b72389681a1f88755f45f7fda79aee51e8e96 |
| Final delivery | a57161365454bff784b99f372808516bf1a0913e | 4b2786a5729fa3d7e4c9259284bde1055e669d87 |

**P-VIS-03-P04-C02** · 2,701,310 bytes · SHA-256 `7759809fcb3c7ddf264b7363b4c52fbf5bafc47138b094675b57b4b8532661da`. A separate bare repository fetched the GitHub branch. The remote blob and an independent stamped rebuild of that fetched source each passed cmp against the tested file. Earlier C02 staging commit da81182 is superseded. The last change moves the shoulder farther across the chest at peak reach. The original C01 and previous builders and artifacts are intact.

Run in the receipt checkout. The archive must be outside Git. The preparation step copies earlier HTMLs including the superseded candidate, so run the builder before comparing.

```bash
set -eu
export VEILWARDS_SOURCE_COMMIT=78b3ca5894d66e8163e6584ad37c5805d26f133e
out=$(mktemp -d)
D=evidence/P-VIS-03-P04-C02
git archive "$VEILWARDS_SOURCE_COMMIT" | tar -x -C "$out"
git show a57161365454bff784b99f372808516bf1a0913e:artifacts/P-VIS-03-P04-C02/Veilwards_P-VIS-03-P04-C02_Captain_Facing_Mounted_Solo.html >"$out/published.html"
cp -r "$D" "$out/evidence/"
cd "$out"
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_captain_facing.py "$PWD/dist/three"
cmp published.html dist/*P04-C02*html
wc -c dist/*P04-C02*html
sha256sum dist/*P04-C02*html
```

## What changed in the captain poses

[Wren](Wren.jpg) · [Kael](Kael.jpg) · [Bran](Bran.jpg) · [Mira](Mira.jpg) · [Baseline links](P04-C01-links.gz) · [Revised links](P04-C02-links.gz) · [Extrema](audit.txt) · [Seams and materials](arms.jsonl)

Each row pairs C01 and C02 at the same input time in front, side and oblique views. Stills omit opposing meshes and other squads during inspection so they cannot cover the arms. The [film](comparison.mp4) retains the field context. It runs at 25 fps with 40 ms steps, showing Wren, Kael, Bran, Mira and crossing targets in sequence. The software rasterizer consumes actual instance buffers with a simplified material pass. Use the Chromium screens for final team tint and field scale. The capture used the final source with the C01 stamp in the local preview. Substituting only the final source hash produced an exact byte match to the archive build.

C01 moved the socket but independently authored the elbow. At full reach Kael’s front hand could be **0.338** coat units from its shoulder. Wren’s support hand reached **0.268**. A purely rotational shoulder change could not bridge either with compact sleeves. The submitted maximum spans and link lengths below are in the tilted, unscaled coat frame.

| Arm | C01 longest upper / lower | C02 longest shoulder–hand span | C02 bend range, degrees |
|---|---:|---:|---:|
| Bran shield | .107 / .086 | .128 | 82–86 |
| Bran sword | .167 / .078 | .184 | 44–157 |
| Kael rear | .163 / .112 | .137 | 57–93 |
| Kael front | .216 / .241 | .180 | 64–146 |
| Wren support | .164 / .175 | .178 | 76–142 |
| Wren draw | .131 / .226 | .160 | 69–116 |
| Mira left | .085 / .082 | .145 | 101 |
| Mira casting | .099 / .110 | .154 | 75–110 |

The infantry sword rest upper link from (−.036,.305,.012) to (−.036,.211,−.009) is .0963. Its forward elbow-to-grip length at rest is about .090. Mira’s relaxed links measure about .08–.085. I chose **.094 per span**, mathematical reach .188, working limit .186 and numerical tolerance .000002. The same two-link circle construction solves each arm from the grip and a front/side shoulder arc. A projected bend direction keeps the elbow on its side. Wren uses separate support and draw directions. No new clock, motion filter or weapon scaling. The initial Kael result came within 6.3° of straight. Additional cross-body shoulder travel brought his maximum angle to 146.47°.

The trace columns are role, side, sweep index, seconds, upper and lower lengths, angle, then xyz triples for shoulder, elbow and hand. The three formations and 20, 40 and irregular clocks produced 2,790 submitted pairs per captain including redraws and 22,320 clearance samples per captain with interpolation. The nominal-length assertion applies to submitted links. Interpolation checks clearance. Grip seams, coat color, cuff, skin and palm containment used the existing tests. Pre-existing 80% infantry and 130% captains remain.

* Kael slides both hands on the same shaft with .060 between them. The historical performance probe initially rejected the new sockets because it measured the old fixed 0 and .145 points. [The adapter](../../tests/miniature/correction/sockets.py) substitutes the new on-axis coordinates. Contact tolerance and all timing, count, retraction, foot and interruption conditions are unchanged. [Results](performance.jsonl) show maximum measured seam below .00000042 tile. Bran’s sword excursion coefficient decreases from .122 to .081. The shield grip stays fixed. Mira’s smaller casting arc still emits from the actual palm.
* Wren keeps x −.120 and the two .145/.140 wood sections per limb. Full forward travel ends at z .1944 instead of .286. The draw hand approaches on an arc and joins the raised nock. Limb flex and the draw depth are smaller. Launch still uses the transformed grip. Near raised tiles the bow tips back as needed to avoid the previous above-head lift. It stays upright on the flat field.
* [C01](P04-C01-wood.json) and [C02](P04-C02-wood.json) span probes sampled 560 steps across carry, march, sharp turns, full draw, release, interruption, recovery and ridge traversal. Conservative wood/string margins remain .002971/.012921 against the complete hood, hair and head envelope. The centerline terrain minimum improved from .022 to .025 tile. [The additional box sweep](span5.log) measured the submitted corner extrema in 32 slabs per segment against every overlapping tile. It found at least .01313 tile of ground clearance including thickness. The head separating plane cleared the actual wood/string by .00667/.01417 coat units. The 3,366 spans include the initial ridge redraw. Samples cover the tested inputs, without a continuous-time guarantee for every map.

## Facing and authority

[Trace probe](../../tests/miniature/correction/trace.js) · [C10](P03-C10-focus.gz) · [C01](P04-C01-focus.gz) · [C02](P04-C02-focus.gz) · [Mixed before](mixed10-focus.gz) · [Mixed after](mixed5-focus.gz) · [Comparison](audit.txt)

C10 and C01 produced identical facing traces. The harness staged two crossing enemies, a sharp bearing reversal, disappearance and an order change followed by an attack. Training selected and scheduled the actions. The test uses 40, 20 and irregular 9/31/27/13/16/24/33/7 ms clocks. The data records the step start in ms and the sampled time t in seconds. The ledger on slot 4 supplies shared events. The at/start and slot identify staggered member cues. Writers record occupation, scan, response or primary and the resulting member heading. priorAim is the occupation input. aim, reason, focus and yaw show the final decision and displayed angle. Weapon channels in pose are angle, load, extension, guard, swing, pending, pull and raise. The crossing scenario requests the close camera and the other drills request field scale. The trace is a numerical host test. The browser screens cover actual zoom.

* **Follower recovery.** At t .52, 40 ms clock, Bran’s slot 0 still had a residual swing. playResponse had expired and called guardMember again. It chose enemy 2 and submitted .10973 rad although the stroke belonged to enemy 1. C02 retains the original strike bearing .32074 rad. The mixed regiment showed the same path (.11512 to .36677 rad). After commitment, the scanner continues to run independently.
* **Bran.** During ordinary crossing, a different scan alone did not override a valid primary. The owner’s exact clip was unavailable. In the sharp reversal the .09 s/.30 rad error check closed the beat at t .16, even though the recipient remained valid. By t .24 C01 extension was zero and the scan writer had taken over. C02 retains the original station-turn exit separately and plays the primary, reaching .632 extension at t .24. This is an isolated reproduction of premature closure. The .46 expiry alone did not explain the .44 s pose. No claim of a frame match to the owner clip.
* **Bows and support.** prepareBows selected the scanner as soon as pending cleared, with pull still .72, .44 and .16 in the next three 40 ms frames. The final writer now uses the committed shot point through pull recovery. Mira already used the approved cue during her cast. I found no independent heal-selection defect. Her designated recipient, line destination, queue and .8 gate are unchanged.
* **Priority.** [actionFacing](../../src/experiments/miniature/correction/facing.part) resolves after the pivot/anchor writers. It uses the existing bounded turn rates and strike offsets, live melee bearing or stored ranged point. A lost target keeps its last valid bearing through the remaining pose. Accepted movement and cancellation give control back to occupation. There is no timeout added to the cue. The display rejoins current scanning at the existing turn rate without feeding yaw into movement or the command ledger.

Each before/after comparison covers 16,980 member records. The Warbands had 1,626 records with a different scan during commitment and 1,288 changed display angles overall. The mixed test had 1,827 and 1,278 respectively. There were zero mismatches in the recorded targets, roots, stations, scan IDs, ledger excerpts or expected committed turn steps. Idle scans remained present in 10,453 Warband records. The mixed path is a test composition of the existing viewer, separate from the playable.

[Rank and recovery comparison](guard.txt) · [Eight swept guard drills](mixed5-guards.txt) · [Mixed replay](mixed5.log) · [Field and motion hashes](regression5.log) · [Final replay](test5b.log)

The six authority, simulation, row, motion, field and action files compared equal to C10 and C01. Mixed authority, simulation, rows and motion matched mixed10. Across 9,860 Warband and 10,100 mixed rows the guard audit found zero changed roots, stations, translated positions, targets, swings or readiness IDs. It found 7,545 and 9,423 records respectively with unchanged yaw and identical submitted arm and weapon matrices. The 3,700-frame Warband replay produced 66 attacks with zero redraw drift, rebound or shaft failures. The original late windup and compact guard limits, all twelve [recovery records](recovery.jsonl) and eight mixed viewer guard cases passed.

## Mounted review

[Before dimensions](P04-C01-shape.json) · [After dimensions](P04-C02-shape.json) · [64-state checks](P04-C02-slots.json) · [Riders](Riders.jpg) · [Side by side](Knights.jpg)

Dimensions are unscaled local vertex extents. The mounted root and infantry both use 0.80. Surface area includes internal faces and is only a bulk proxy.

| Measurement | C01 | C02 | Infantry where applicable |
|---|---:|---:|---:|
| Barrel width including tack | .280 | .206 | |
| Barrel depth | .501 | .479 | |
| Barrel surface | .651 | .469 | |
| Neck width | .210 | .138 | |
| Thigh / shin width | .112 / .063 | .074 / .044 | |
| Knight torso and shoulder width | .310 | .112 | .114 |
| Helmet width | .211 | .137 | .135 |
| Knight mesh surface | .564 | .337 | .254 |
| Hoof to helmet crest | .823 | .823 | |

The .295 saddle-frame height, leg pivots and longitudinal contact positions are unchanged. The stance narrows to match the barrel. The horse has no plates. The rider has a cloth tunic, belt, compact two-link arms, featureless face and a small helmet or hood. The seat starts at the saddle top. The new reins run around the neck to one hand. The nearest sampled centerline to a neck triangle was .0150, excluding the intended bit attachment, against .004 rein radius. The upward lance and backup bow both cleared the rider head envelope and horse head/neck boxes. Ground, seat, hand and saddle fit were also checked visually. This is not a full triangle collision proof for all clothing contacts.

All 64 combinations preserved gameplay RNG, selection, paths, squads, enemies, effects, strikes and events. Minimum figure box gap was .4342 tile, pennant gap .4828, hoof clearance .002 on the flat display. Alpha and Bravo retain 1.18 lateral and 1.10 depth spacing, stable front slots 0/1 and rear 2. Mounted batches hold six horses, 24 hooves, 24 arm links, 12 mitts, two pennants and up to two backup bows. The display has no live capacity logic. Infantry may walk through it and projected silhouettes can overlap.

## Verification scope

[Browser results](browser5b.log) · [Desktop field](field1024.png) · [Alpha](alpha1024.png) · [Orbit](angle1024.png) · [Bravo](bravo1024.png) · [Last survivor](last1024.png) · [Portrait](alpha390.png) · [Landscape](bravo844.png)

The offline Chromium test loads the delivered HTML with networking disabled. It exercises click and emulated touch, preview visibility, count loss and restoration, both role buttons, focus, Warband selection, RTS and Attack. Desktop is 1024×768, portrait 390×844 and landscape 844×390. Portrait focus crops nearby groups. SwiftShader and host raster results do not establish physical-device or hardware-GPU performance.

This viewer-local change used scoped gameplay coverage. [Benchmarks](bench5.log) passed 32/32, [Batch 1](batch5.json) exactly matched the fixture, [individual animation](anim5.json) recorded 147 checks, and [Training containment](contain52.log) passed 7/7 with local Three modules. [Scoped gameplay](scoped5.log) passed 29/31. The two inherited RES-01 cases 1095/1096 appear as 15/16 here, concerning rescue priority on arrival and an attack committed en route. No full gameplay rerun. [Ranks](ranks.jsonl), [ranged](ranged.jsonl), [lifecycle](lifecycle.jsonl), arm, bow and contact checks completed. Historical Spearman readiness remains 570 ms versus 450 ms expected. Kael’s heavy contact trails damage by 240–247 ms and his paired light peaks by 104–120 and 264–280 ms. Ridge boot intersections remain possible.

## Matched software measurements

[Raw records](stress.jsonl) · [Runner](../../tests/miniature/correction/cost.py)

Each condition submits 200 visible infantry (40 captains and 160 followers), with either zero or six extra static pairs. Each pass measures 150 update steps after 45 warmups. The second reverses condition order. Calls and triangles are median software submission counts across three raster samples per mode. V8 GC trace allocation estimates include warmup and raster work in a separate pass, not just retained heap. Other software tests ran concurrently. The high CPU variance precludes a speed claim.

| Build | Pairs | Mode | First median / p95 ms | Reverse median / p95 ms | Calls | Triangles | Allocation MiB |
|---|---:|---|---:|---:|---:|---:|---:|
| P04-C01 | 0 | idle | 26.29 / 163.58 | 6.63 / 40.70 | 144 | 233160 | 237.9 |
| P04-C01 | 0 | motion | 21.37 / 96.32 | 5.54 / 34.84 | 144 | 233160 | 198.1 |
| P04-C01 | 0 | fire | 17.87 / 116.50 | 10.93 / 93.69 | 349 | 306120 | 273.4 |
| P04-C02 | 0 | idle | 17.75 / 100.89 | 6.72 / 56.73 | 144 | 233160 | 259.1 |
| P04-C02 | 0 | motion | 24.49 / 131.30 | 12.34 / 76.51 | 144 | 233160 | 203.2 |
| P04-C02 | 0 | fire | 38.84 / 167.98 | 7.70 / 48.01 | 349 | 306120 | 277.0 |
| P04-C01 | 6 | idle | 15.39 / 158.72 | 3.18 / 21.96 | 160 | 239532 | 210.3 |
| P04-C01 | 6 | motion | 24.61 / 127.98 | 4.49 / 62.55 | 160 | 239532 | 187.7 |
| P04-C01 | 6 | fire | 26.90 / 152.13 | 19.09 / 91.05 | 365 | 312492 | 283.1 |
| P04-C02 | 6 | idle | 14.25 / 91.88 | 9.60 / 59.63 | 160 | 239128 | 263.9 |
| P04-C02 | 6 | motion | 21.43 / 110.36 | 15.04 / 89.23 | 160 | 239128 | 181.1 |
| P04-C02 | 6 | fire | 11.66 / 71.54 | 21.32 / 130.38 | 365 | 312088 | 322.6 |

Six pairs add 16 calls and 5,968 triangles, 404 fewer triangles than C01 at equal calls. Sleeve, palm and wrist high-water marks were 800/840, 160/400 and **80/80**. There is no wrist headroom at 40 captains. Arrows reached 42/400 and lines 150/2400 with zero drops or path calls. The inherited grid expands melee body and weapon buffers in the harness. The mounted preview does not enter that roster.

## Replay notes

Use the clean archive above with Node, Chromium, Python Playwright, Pillow, FFmpeg and local Three modules. Put the [C10 replay archive](https://github.com/dorgesilas/Veilwards/blob/69f8eeb2be0d9fb455f4fd0916b14c037649ddc5/evidence/P-VIS-03-P03-C10/README.md) in a sibling directory named run with its dist files and recovery evidence. For C01 replace the source stamp and archive revision with e03d581d2279dc4a61119b798a6b52357dcb16cb and invoke tools/build_mounted_review.py. Compare against the C01 artifact in the C02 archive.

```bash
T=tests/miniature
host(){ node "$T/healer/host.mjs" "$@"; }
bash "$D/verify.sh"
bash "$D/regression.sh"
cp ../run/dist/mixed10{.html,-recovery} dist/
PYTHONPATH=tools python3 -B - <<'PY'
from pathlib import Path
from build_captain_facing import facing
Path('dist/mixed5.html').write_text(facing(Path('dist/mixed10.html').read_text(),True))
PY
host P04-C01 "$T/articulation/replay.js"
host mixed5 "$T/articulation/replay.js"
python3 -B "$T/shared_motion/guards.py" mixed5 40 >"$D/mixed5-guards.txt"
python3 "$T/correction/compare.py"
host P04-C01 "$T/correction/links.js" dist/sw.js >dist/beforeLinks
grep '^\[' dist/beforeLinks | gzip >"$D/P04-C01-links.gz"
for tag in P03-C10 P04-C01 P04-C02 mixed10 mixed5; do
  host "$tag" "$T/correction/trace.js" >dist/sample.log
  gzip -c "dist/$tag-focus" >"$D/$tag-focus.gz"
done
python3 "$D/audit.py"
host P04-C02 "$D/span.js" "$T/correction/wood.js"
python3 "$T/correction/browser.py"
python3 "$T/correction/cost.py"
```

[Capture procedure](capture.sh) regenerates the sheets and film. For the engine checks run verify.py with test-name-pattern `RES-01|Archer Backup|Knight Regiment|Knight regiment|Training damage|Warband|Focused Mend`, then the benchmark, individual-animation and compare_batch1 scripts with the v4451 fixture. Set THREE_BUILD_DIR to the absolute dist/three path for training-damage-containment.browser.mjs.

## Handoff

Stop for owner review. No merge, release, production, Campaign, multiplayer, movement rules, roster or targeting changes. C03 retains the mounted animation work (speed-blended walk and gallop, phase offsets, leg pivots and rigid hooves, rigid neck, shared pitch and bounce, adaptive seat, responsive cosmetic turns, bounded occupation and combat movement, braced guard and coordinated thrust). No charge or turning-radius restriction. Live Knights still have five members. CORE capacity, reach, healing, upgrades and multiplayer admission remain separate and deferred under the [C01 dependency audit](https://github.com/dorgesilas/Veilwards/tree/21b57de6be46f4f38cd851d252ae7ddef5a93297/scrolls/P-VIS-03/P04-C01). Mira targeting remains a separate discussion.
