# P-VIS-03-P02-C03 · Organic formation movement

[Download standalone Solo](https://raw.githubusercontent.com/dorgesilas/Veilwards/01222dc03c1c30601b71b42be39ecf185eee6054/artifacts/P-VIS-03-P02-C03/Veilwards_P-VIS-03-P02-C03_Organic_Formation_Movement_Solo.html) · [Source](https://github.com/dorgesilas/Veilwards/commit/a003db759a10b2cf6a07015bd6d6ea122701a697) · [Evidence](https://github.com/dorgesilas/Veilwards/tree/1478fc74f21a8fc87406562c5ba70bb67c43c2c1/evidence/P-VIS-03-P02-C03) · [Authorized scope](https://github.com/dorgesilas/Veilwards/blob/0451ec56fe0c653ed84820027354b0014fee77be/scrolls/P-VIS-03/P02-C03/IMPLEMENTATION.md)

**Awaiting owner playtest.** Select Vanguard or Spearman. Try Attack followed by Break away during the stroke, then March and Reverse. For a second hit during retreat, use Targets, click the ground one square short of the enemy, then order a retreat down that lane shortly after arrival. Timing matters because the old two-second cooldown and detachment range still decide whether the hit happens. Use Reset between roles.

The Training lab still has one five-member Alpha per role, one independent pole each and the original touch and mouse controls. The new builder layers checked single replacements over C02. Only these two Training Regiment types use the new movement path. No merge, numbered release or subsequent art work.

## What to look for

All strips read left to right with C02 above C03. Labels give command ticks, frame ticks and simulation seconds. Each pair uses identical simulator inputs, fixed camera and 40 ms steps. Screenshots are native crops from a 960 × 720 offline Chromium viewport at span 16.6 or 4.8. Some close crops cut off flag tops. Use the full-size links for small movements.

| Item and owner symptom | What C02 did and why | C03 result in the paired run | Frames and cases |
|---|---|---|---|
| AN-R07 · Hits while running away | The simulator issued action 2 with velocity above zero. Occupation discarded the main cue on travel. The old finish path only kept a previous stroke. | Two nearby members turn or stay facing the enemy. Free figures leave. One genuine cue can feed two staggered visuals. A lethal action has no new stroke. | Vanguard order 69, hit 89, peaks 97 and 101 [RTS](vanguard-late-RTS.png) [close](vanguard-late-detail.png). Lancer order 60, hit 78, peaks 86 and 90 [RTS](lancer-late-RTS.png) [close](lancer-late-detail.png). |
| AN-R08 · No crowding while passing | The route bypassed continuous targeting in all 967 eligible travel samples. | Target retained in 967/967. The two closest members on average came from .875 to .794 tiles on the sword pass, 1.062 to .932 on the spear pass. A facing pair within cosine .97 appeared on 45/47 and 64/65 frames, respectively, up from zero. | Lancer passes alongside, second hit 84, out of range 99 [RTS](lancer-pass-RTS.png) [close](lancer-pass-detail.png). See both pass, repeat, switch and kill traces. |
| AN-R09 · Solid pivot | Equal heading steps caused 18 shared yaw advances in the reversal window and 12 on a quarter turn. Neither build showed a shared orbit of the offsets. | Zero common yaw advances in both windows for both roles. Station matching uses displayed positions and reach. The symmetric reversal required zero local travel. | Reverse 39 [RTS](vanguard-reverse-RTS.png) [close](vanguard-reverse-detail.png). Quarter turn 101 [RTS](lancer-quarter-RTS.png) [close](lancer-quarter-detail.png). |
| AN-R10 · Uniform correction | Common blend and yaw rate gave all five identical turn onset and finish. | Distance, station and role profile bound the correction. Individual local travel on the Vanguard reissue ranged from zero to .551 tiles. Rear members recovered independently. | Reissue 31, 37, 43 [RTS](vanguard-oblique-RTS.png) [close](vanguard-oblique-detail.png). Also see late, right, ridge, near and choke. |

![Vanguard retreat](vanguard-late-RTS.png)
![Lancer thrusts on departure](lancer-late-detail.png)
![Staggered reversal](vanguard-reverse-RTS.png)

## Attack and movement evidence

[Before](before.json.gz) and [after](after.json.gz) contain 6,955 paired frames each across 25 cases. [Checks](verified.log) and [per-member diagnostics](details.log) use the [verifier](verify.py) and [detail script](details.py). [Before events](before.log) and [after events](after.log) summarize commands' consequences. The browser recorder extends the C02 probe with hit IDs, target HP and damage, the cue before preparation, eligible IDs, both squads and enemy state, member timing and rendered transforms. Each case starts with a real reset. The command strings and ticks are in the traces. Weapon matrices are column-major in tile space. The observer records actual hit resolution without generating attacks.

- All sampled camera-independent gameplay records, commands, timers, routes, root turns, HP, hit transitions, casualty fields and flag coordinates compared exactly. Of 33 main actions, 23 occurred at positive velocity. All 32 with surviving targets had a corresponding strong visual, compared with two under the same strict C02 measure. This measure requires the same cue timestamp and target, swing above .8 and, for spears, readiness above .95. It excludes cosmetic openings, weak gestures and upright responses. Each of 64 member starts matched a live in-range action exactly once. Three Lancer actions had only one fully extended member. No surviving eligible action lacked a visible representative in this set.
- The simulator's main cue kind is stab for both roles. The sword kit still slashes. At the second late hits the roots moved at .416 and .208 tiles/s. The enemy IDs were 1 and 2. The invincible dummy kept 55 HP while hit count advanced and 31.48 damage was reported. In kill, removing invincibility gave 55 → 23.52 → 0, with no new swing at tick 78. In switch the marked target changed 1 → 2 → 1. The two repeat cases produced five actual actions apiece. Route presence can include a stationary pivot, so velocity is recorded separately. Neutral movement and manual target orders were tested. There was no separate attack-move policy change or test.
- The first two nominal delays are 40 and 200 ms. A member waits for facing and positive sequence progress. In early, member 4 stayed planted on ticks 51–54 for the sword and 41–43 for the spear. Both left range before a second hit. A started stroke can finish after range loss. A dead target cancels presentation. Old gestures decay through the inherited filter. A late observation over .25 s old, unsafe ground, blocked lane, failure to face in time or an extreme gap can shorten or suppress a visual. No additional damage or pursuit follows.
- In late, Vanguard members 0 and 3 released at 101 and 105 and came within .01 of home for good at 120 and 123. Members 1 and 2 already held their stations. Lancers 3 and 4 released at 90 and 94 and settled at 113 and 114. Peak catch-up was 2.498 and 2.495 tiles/s versus ordinary travel of 1.16 and 1.276. The .082 local reach can add transient visible speed. No final drift or stride remained.
- On reversal all five previously started at 39 and ended at 55. In slot order the new Vanguard starts were 39/43/41/44/42, ends 47/49/48/49/48. Lancer starts were 41/44/42/39/43. The largest simultaneous yaw difference reached 1.76 radians. For the stationary quarter turn, Vanguard translation began at ticks 104/102/105/103 for outer members. The center held. The reissue tests kept outer members at least .480 tiles from center. The detector counts common nonzero yaw increments within .00001 rad and common polar increments within .01 rad above .015 for at least three noncentral offsets. Exhaustive offline checks confirmed 149 minimum-cost bijections including initial placements and both roles. Runtime matching stayed event driven.

## Continuity, controls and remaining limits

The C02 .19 within-group minimum, 1.45 leash and banner limits of .10 horizontal and .08 vertical per tick were retained. Nominal correction is bounded by available speed up to 2.5 tiles/s and the existing profile. At 40 ms this gives .10 base travel. For the rendered step the review envelope was .16, allowing another .06 for the short reach changing during a stroke. C02 peaked at .133. This is a sampled safety check, not a global velocity guarantee. Extreme blocked steps retain a local plant or tuck fallback.

| Sampled quantity in tiles | C02 | C03 |
|---|---:|---:|
| Minimum within formation | .2158 | .2223 |
| Minimum between detachments | .1403 | .1410 |
| Greatest displayed offset | 1.042 | 1.154 |
| Greatest base / rendered step | .120 / .133 | .100 / .138 |
| Maximum banner horizontal / vertical step | .05104 / .080 | .05104 / .080 |
| Closest sword / shaft to teammate axis in body height | .00046 / .00619 | .07594 / .08581 |
| Closest fully lowered shaft to teammate axis | .06068 | .15111 |

The .141 between groups is the close Lancer turn by Vanguard in right. That is still tight. Distances to weapon axes are within the same detachment and do not prove full mesh clearance in every view. The added check watches the changing shaft lane during locked motion and permits an upright response. A development pass had only .011 clearance during recovery. The final traces include this case. Grip-relative sword edge alignment was 1.000 on ticks 94–96, world tangent above .999. There were no blocked displayed samples. Ridge reached banner heights .58 and .34. Choke and near reached their final goals on ticks 243 and 328.

[Paired browser checks](regression.log) used the prior assertions with new input and output paths. [Probe results](after/trace.json) include 13,360 model samples and 13,280 phase checks, under .00000047 grip/elbow error and .061 blade-to-forearm clearance. The motion run separately checked 34,510 stride transitions and 133 duplicate renders. Unchanged capsule batches, alternating .054 stride, banner and health counts, five per living full role, casualty pruning, surviving role selection, both down, Reset and Ridge passed. [Mouse and touch sequences](manual.json) used real ground clicks/taps at z=7 and z=3 followed in a fresh fixture by a target at z=8. Both versions accepted identical orders. Both roles showed the C03 post-order stroke. See [portrait](portrait.png) and [input log](manual.log).

[March](live0.png), [Reverse](live1.png), [Reset](live2.png), [Attack](live3.png), [Break away](live4.png) and [Stop](live5.png) are uninstrumented real-time browser samples. Their wall-clock spacing depends on software rendering. The strips and quantitative results are from the separate deterministic browser run. The [download smoke](smoke.log) used offline Playwright set_content on the unmodified downloaded bytes. Direct file navigation, physical phones, hardware GPU performance, host/guest play, packet transport and subjective visual acceptance are unverified. Portrait touch is emulated at 390 × 844. The comparison targets this Solo lab only.

## Performance

Chromium 156, ANGLE SwiftShader, 640 × 360 at DPR 1, offline. Each workload uses paired pages, real .04 s updates and render, then a one-pixel GPU readback. After scenario setup and two warm frames, each entry shows the median of 12 samples in ms (C02 → C03). Simulation and render submission exclude the readback wait. Total includes it. The repeat alternated page order after warm-up. [Raw run](performance.json) · [run log](performance.log) · [repeat](repeat.json) · [repeat log](repeat.log)

| Figures / workload | Calls | Triangles | Sim | Render submission | Total | Repeat total |
|---|---:|---:|---:|---:|---:|---:|
| 5-idle | 16 | 14650 | 0.30 → 0.40 | 4.15 → 5.35 | 136.80 → 207.20 | 89.45 → 114.40 |
| 5-march | 16 | 14650 | 0.50 → 0.30 | 2.70 → 3.35 | 91.70 → 208.35 | 98.80 → 50.40 |
| 5-pivot | 16 | 14650 | 0.45 → 0.50 | 2.40 → 3.75 | 116.70 → 152.95 | 70.35 → 90.20 |
| 5-fighting | 37–41 | 21178–21242 | 0.50 → 0.55 | 3.65 → 4.55 | 124.90 → 202.00 | 139.40 → 151.15 |
| 5-congestion | 37 | 21178 | 0.50 → 0.30 | 4.10 → 4.15 | 110.75 → 214.20 | 102.80 → 91.95 |
| 10-idle | 20 | 18980 | 0.40 → 0.45 | 3.30 → 6.15 | 88.60 → 175.65 | 71.40 → 118.20 |
| 10-march | 20 | 18980 | 0.40 → 0.35 | 3.25 → 3.50 | 89.85 → 176.00 | 65.90 → 77.85 |
| 10-pivot | 20 | 18980 | 0.40 → 0.60 | 2.45 → 3.35 | 160.15 → 137.55 | 67.80 → 95.35 |
| 10-fighting | 41–45 | 25508–25572 | 0.60 → 0.45 | 4.60 → 3.30 | 148.45 → 124.20 | 103.95 → 100.20 |
| 10-congestion | 41–45 | 25508–25572 | 0.55 → 0.40 | 4.05 → 5.85 | 135.90 → 139.15 | 87.55 → 66.15 |

Draw calls and triangles matched per paired frame, including effects. The five-figure pass removes the other role only in the test. The ten-figure pass uses both. Congestion is a close-contact breakaway pivot at the target lanes. Fighting spans the first moving hit. The readback times are noisy. **Performance remains an open concern.** Idle and ten-figure march totals were materially slower on both runs, including 71.4 → 118.2 ms at ten idle in the repeat. Some other differences reversed. The small samples and software GPU wait do not isolate a cause or establish real-device performance.

The counters record grid builds, occupation plans and station assignments. During 12 fighting frames C03 recorded 5/2/0 at five and 6/5/1 at ten versus 0/0/0 and 0/0/1 previously. Other timed windows recorded zero. These are viewer queries, not navigation. C03 reuses members, existing plans and the instanced batches. Tail choice scans the existing five members with scalar temporaries. The inherited target and planner paths still allocate objects and arrays. Counts measure calls, not heap bytes or GC pauses.

The [large CPU check](controller.log) reuses the ANIM-01 size and turn schedule on the built controllers with 40 test-only Regiment records, 200 stations and 100 enemy candidates. It toggles route presence with velocity, warms 600 frames and measures 3 × 600. C02 averaged .270 ms and C03 .335 ms per preparation, an increase of .065 ms (24%). This is synthetic CPU work without WebGL or hits. The [original ANIM-01 benchmark](animation.log) also ran unchanged. Neither is a 200-figure playable or a phone FPS estimate.

## Revisions and reproduction

Branch `experiment/p-vis-03-p02-c03-organic-movement` began at clean C02 delivery 4710264db89a83d23f3798e6f69a74b24999dc38. That tip and source 9de01bd778b37d90b8e4e429b7e8312cf29828d4 have src 11b77a88741dfc154fb6fd73daf023d4edb9f1e1. The C02 rebuild equaled the tracked f69a0a86d5faac41a9990ba4175d9e2769e9f091 HTML, 2,589,840 bytes, SHA-256 cba62826a5524d6bbcde46cc9f18e0ffc436e34a79f3e03460c96d63be760eee.

- C03 source a003db759a10b2cf6a07015bd6d6ea122701a697, src 92c9d78b777f73eb5e015424331eaf528b52601f. Artifact 01222dc03c1c30601b71b42be39ecf185eee6054. The downloaded 2,596,118 bytes have SHA-256 `08d2c0e9ba5b497d217d8fca8edccd76ca0d4ab63dbef363cef7046c93a405d0`. [Clean builds](build.log) matched byte for byte.
- Frozen reference 599dfb95df4176e5a1529eaa05e3831b18d1af09, src 8d3e413cd1d8fa447cb97eb1c0f528b2cb68d543. All retain engine 637ba67b4e661681a80891a4956c9a92c4e7f53a and infantry 4c5b19ca58414ba68aa473d036081b85669ccad7. Protocol 438 and Wire v10 remain unchanged. All seven ordinary products matched the starting tree after expanding ZIPs and ignoring only BENCHMARK_BUILD. Prior builders and evidence, warbands, mounted work, rules, navigation, inputs and default build sources are unchanged.
- [28 selected regressions](targeted.log), [147 ANIM-01 checks](animation.log), [7 Training containment tests](containment.log), [historical C02 assertions](historical.log) and final C03 checks exited 0. The historical run used saved C02 traces. The new paired browser schedule and verifier cover the superseding moving-attack behavior. Two draft verifier runs exited 1. The first miscounted the decaying .013 and .002 recovery samples as new starts. It now checks strict decay separately. The second assumed every soldier had to leave its station. An already-settled member now records the initial tick. Neither required a gameplay change.

Run builds at their stated source commits to retain provenance. Use the same installed Three.js 0.180.0 build directory and Chromium with Python Playwright. The existing browser module also reads P-VIS-02 C02 and C01 Slim from dist. Build the infantry reference with `python3 tools/build_infantry.py "$B"` in a clean 599dfb95 worktree. Copy the resulting HTML and the tracked C01 Slim artifact into dist before running the probes. See [reference digests](provenance.log). The test commands below are from the repository root with the evidence scripts available. The tagged source build in dist is used throughout.

```sh
B=/workspace/node_modules/three/build
E=evidence/P-VIS-03-P02-C03
T=tests/miniature/organic
# In the 9de01bd worktree
python3 tools/build_miniature_parity.py "$B"
# In the 4710264 and clean a003db7 worktrees
python3 build.py
# At a003db7 in clean and working checkouts
python3 tools/build_miniature_organic.py "$B"
cmp ../org/clean/dist/*Organic* dist/*Organic*
(cd ../org && python3 ../Veilwards/evidence/P-VIS-03-P02-C01/normal.py)
python3 verify.py --test-name-pattern='Training Ground|formation|individual animation|occupancy|march speed|attack cadence|manual target|movement continuity|ordinary attack|regiment.*movement|lancer'
node tests/individual-animation.mjs
THREE_BUILD_DIR="$B" node --test tests/training-damage-containment.browser.mjs
(cd evidence/P-VIS-03-P02-C02 && python3 verify_motion.py && python3 gait.py && python3 clearance.py)
python3 "$T/run.py" before after
python3 "$T/regression.py" compare controls live
python3 "$T/manual.py"
python3 "$T/strips.py"
python3 "$T/performance.py"
python3 "$E/repeat.py"
python3 "$E/controller.py"
(cd "$E" && python3 verify.py && python3 details.py)
A=artifacts/P-VIS-03-P02-C03
curl -fsSL https://raw.githubusercontent.com/dorgesilas/Veilwards/01222dc03c1c30601b71b42be39ecf185eee6054/$(echo "$A"/*html) -o ../org/download.html
cmp "$A"/*html ../org/download.html
sha256sum ../org/download.html
wc -c ../org/download.html
python3 tests/miniature/smoke.py ../org/download.html
```

The final candidate trace was rerun with `run.py after` and compared with the earlier run. The C03 strip rows were recaptured from the clean build with the same capture function, reusing the C02 rows. [File checksums](SHA256SUMS) cover the evidence payload. Stop here for owner review.
