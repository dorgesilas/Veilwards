# A06 · Adaptive engagement and readiness

Owner review only · Training Solo · Vanguard and Spearman Alpha

[Download A, M01](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/54252f1715188278785e08860c76366df0ff9d88/artifacts/P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html) · [Readiness only](../../artifacts/P-VIS-03-P02-C09-A06/Veilwards_P-VIS-03-P02-C09-A06_CP1_Readiness_Solo.html) · [Download B](../../artifacts/P-VIS-03-P02-C09-A06/Veilwards_P-VIS-03-P02-C09-A06_Adaptive_Engagement_Readiness_Solo.html)

[CP1 results](CP1/README.md) · [1× guard](CP1/trial.mp4) · [1× attack](CP2/trial.mp4) · [Paired motion](CP2/summary.csv) · [Cues and members](CP2/actions.csv) · [Locks](CP2/locks.csv) · [Performance](CP2/cost.log)

**Recommendation — amend before any promotion.** Both checkpoints passed focused parity and safety gates. A third soldier can credibly join a real hit. The tradeoff is conspicuous inactivity in some matchups. Of 74 sample hits, 37 had zero visual starts, including initial approach hits and repeated Spearman hits after stepping back. These are deliberately varied, repeated fixtures, so this fraction does not estimate typical play. Assess whether the guard reads clearly enough at RTS scale. Keep M01 available. Any change to reach, attack geometry or spacing needs a separate decision.

## Owner playtest

Download the raw HTML files and open separately. Use RTS, normal speed and Reset between cases. Movies crop the center of a 640×480 render at default span 16.6, sampling every other 40 ms update at 12.5 fps. They show simulated time. The small figures and overlapping flags can make individual strokes hard to distinguish.

1. March with no targets. Reset, place Targets, then March past a lane or tap empty ground just beside and beyond the target. Watch the closest figures turn sideways and back as they pass. Stop, Reverse or Break away. Look for grounded retreat, no chasing and a return to carry.
2. Move between the two lane targets after approaching one from outside. Watch a locked soldier keep the first enemy even as another comes closer, then turn as the first leaves 3.9 tiles. Exact distances, death and retirement are scripted in the lock drill.
3. Reset, select Vanguard, Attack and watch the second beat. Repeat with Spearman. Compare the isolated lane with approaching between lanes. The scripted row adds two flanking enemies around one target. The panel only places two lane targets.
4. For close Attack, March toward the targets and issue Attack when close alongside, with clear ground behind. Watch for the single M01 step. Timing matters. Tapping an occupied tile issues Attack. The exact close drill sends Move to the enemy tile, then Attack at 3.40 s. Use the movie or harness for that sequence.

## What changed

CP1 uses a 3-tile acquisition radius and 1.30× retention. See its separate report. CP2 keeps the original plant schedule for formation movement. For eligible units only, the visible sequencer takes a separate response bound to one genuine cue and target. It previews the existing filtered weapon keys, ground and lanes, orders by angle, budgets turning at 17 rad/s and assigns delays within 40–200 ms. The first sample strictly after the delay starts the stroke if still valid. Playback lasts to delay plus 420 ms. No replay. A valid completed target becomes the retained lock. A dead target or changed active target interrupts playback.

The permitted visual differences are guard yaw, raised weapons, directional gait, response identities, counts, stagger and resulting poses. The previous two-actor visual expectation cannot apply to B. The original builders, tests, movement, attack rules, weapon dimensions and batching remain intact. A05's reported 54 strong responses from slots 3/4 informed these drills. These are fresh paired measurements with different coverage.

## Checkpoint 2 observations

* At 40 ms, direct Vanguard action 2 at 3.56 s hit target 1 once for 31.48148 damage. Slots 3, 0 and 4 started at 3.64, 3.72 and 3.80 s. Close Spearman action 2 at 3.12 s started slots 4, 3 and 0 at 3.20, 3.28 and 3.36 s. All six entered the target profile and completed. Direct Spearman admitted only 3 and 4. Neither role brought rear slots 1/2 into reach. Row drills changed actual hit target from 2 to 1. Guards never added hits.
* Across 38 pairs and 7,620 updates, 92 starts yielded 87 normal expiries. Killing the target mid-stroke interrupted five. 85 reached the strong threshold, including 71 with conservative 3D evidence. Thirteen cues showed three profile intersections. The other 14 strong strokes remain unconfirmed, especially short Vanguard and close variable-step cases. Some may fall short. No credit for a projected gap alone.
* In actions.csv, armed records reservations, started gives slot@seconds, ended records normal window expiry, strong means swing above .8 and spear readiness above .95 where applicable. Contact independently samples 33 blade or spearhead axis points using submitted matrices against inscribed robe and shoulder profiles over ±.004 bob on flat ground. It can miss grazing contact and does not resolve triangle collisions. Gaps are planar diagnostics only. All observed initial exclusions were reach. After the close Spearman step even the front keys can end short. The simulation hit remains authoritative.
* Exact paired state digests include RNG, events, physical movement and march history. Root trajectories, paths, hit ledger, spacing activity and local base offsets matched. No-threat submitted poses matched through arrival. Front, rear, flank and lock drills produced zero attacks. Casualties left three soldiers. Minimum body, boot, weapon and lowered shaft separations were .27914, .17720, .11849 and .15906 tiles against .19, .05, .07 and .15. Peak displayed step .09996 or less. Zero ground faults or committed drift. A 10 in the tables is an unused minimum. These are sampled within-detachment checks using the existing sweep, not exhaustive collision proofs.
* 40 ms covers all drills including hold, reversal, reissue, target switch, death and return. 20 ms and irregular 9/31, 27/13, 16/24, 33/7 ms pairs repeat flank, close and short. [Selected regressions](CP2/regression.log) passed 178 tests plus individual animation. No full legacy visual suite, Campaign, crowds, hardware desktop/mobile, multiplayer or release verification.

## Cost and recovery

Linux Chromium 156 SwiftShader, two detachments and eight repeatedly relocated enemies. Across 120 viewer samples plus eight renders, B made 1,580 eligibility checks including retained references. Both made 128 grid calls and 77 draws per measured frame. Searches reuse at most 4×4 cells per acquisition, with a 0.10 s empty retry interval. Per-cue ranking scans at most five members repeatedly. Added state lives on existing viewer objects. Median viewer time A/B was 0.2/0.3 ms. Median synchronized render after warmup was 419/369 ms. Heap change was −0.33/+4.21 MB with harness and GC included. Neither speedup nor allocation rate can be inferred from this small sample. No allocation profiling or physical FPS claim.

Verified corrected ancestor e440f31b103533fdff2f17d25a8baa36621e1f7c. Branched from exact M01. No A05 merge. Each line below gives commit, full tree and src tree.

~~~
A    942dd8c69052647294cf05c39d82afb78769a464 10fa61e4b07416d20ae5b48d5eadfb2b98c1fcd7 c9d374b559098d6f1d1dde26d6660c36b363038d
Aout 54252f1715188278785e08860c76366df0ff9d88 473da3ea9188575e94a4b0c5da485963474702b0 c9d374b559098d6f1d1dde26d6660c36b363038d
CP1  ed374726d6558d964e6a3631b443318e01f3ceae 06d81c4fd3c42ee99d9ebd98f280db91970ecdd0 821e62d71985610bf092567cdccabe96626b099a
CP1e e042bf704211bb82182bb5de2f42c47ab1e42ba2 b2c893c93d3bed0e8afe66b3d7c4361f369bd806 821e62d71985610bf092567cdccabe96626b099a
B    07e0efc6b29574ec56d76ed0fe99ebf6bf2ff511 d10619dd9bbb08b5a511e709dc7bef5b39921936 1f38780eb9184453f9a86013caabf9b4ff697865
~~~

SHA-256 in A, CP1, B order. A matched the immutable delivery. Both new files matched independent clean rebuilds byte for byte.

~~~
084a74f2764720443ea84502a05670c8faa9d9684d8ef22dcd4ca36650b1f1fa
8f2e265fca758359b181c57579294867c7e3a12d38cdb6b8ee26cf6dbc5e65c0
2277ad8fd46492a2f77ed6b0390b2b20628596dd834f6df4bf39cc086c20796a
~~~

Build in separate clean worktrees at the implementation pins. HEAD is embedded. For each run the staging command and only its corresponding builder.

~~~sh
head -21 tests/miniature/recovery/prepare.py | python3 -B
python3 -B tools/build_miniature_engagement.py dist/three
python3 -B tools/build_miniature_readiness.py dist/three
python3 -B tools/build_miniature_adaptive.py dist/three
~~~

Copy the three resulting HTML files into dist in a delivery checkout. Use Python with Playwright, /usr/bin/chromium, Pillow, DejaVu Sans and ffmpeg. Run from repository root. To reproduce the original CP1 tables exactly use the CP1e harness, which predates the extra contact column and next-update expiry check. Four representative gzip JSON pairs are included for B. Each contains A and B digest bytes and tick rows. The scripts inject diagnostics in memory only.

~~~sh
D=evidence/P-VIS-03-P02-C09-A06
for tag in CP1 CP2; do
  python3 -B "$D/check.py" "$tag" > "$D/$tag/checks.log"
  python3 -B "$D/verify.py" "$tag"
  python3 -B "$D/film.py" "$tag"
  python3 -B "$D/cost.py" "$tag"
done
python3 -B "$D/smoke.py"
THREE_BUILD_DIR=$PWD/dist/three python3 -B verify.py --test-name-pattern='v4.4[2345]|NAV-01|MOV-02|[Hh]ostile block'
node tests/individual-animation.mjs
~~~

[Unmodified A and B smoke](CP2/smoke.log) passed role selection, Targets, Attack, Break away, March, Stop and Reset with no page errors or external requests. The browser received the HTML bytes via an intercepted localhost route with everything else blocked. Direct file opening was unavailable under browser policy.
