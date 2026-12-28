# Repeating the C08 comparison

Use a disposable checkout of the evidence commit with Git history, Python Playwright, Chromium at /usr/bin/chromium, Pillow, DejaVu Sans and FFmpeg. Run from the repository root. The historical preparation script stages ignored modules, replay inputs and Three.js. The C08 comparisons read A from the artifact directory and B from dist. The build proof rebuilds both in fresh worktrees and compares them with the returned bytes.

```sh
python3 -B tests/miniature/recovery/prepare.py
T=tests/miniature/comfort
python3 -B "$T/buildproof.py"
for clock in 40 20 mixed; do
  python3 -B "$T/replay08.py" "$clock"
  python3 -B "$T/replay08.py" "$clock" stockearly stockhold lossFight lossLeave
  python3 -B "$T/check08.py" "$clock"
  python3 -B "$T/interrupt.py" "$clock"
  python3 -B "$T/support.py" "$clock"
done
python3 -B "$T/verify08.py"
python3 -B "$T/defaults.py"
python3 -B "$T/crossing.py"
python3 -B "$T/controls.py" mouse response orders stress embedded
python3 -B "$T/draws.py"
python3 -B "$T/film.py" 0
python3 -B "$T/film.py" 1
python3 -B "$T/film.py"
```

The second replay invocation starts fresh pages for the four additional names per role. Training retains the dummy invincibility setting across resets. The main sequence inherits the attack-move setting. The supplemental default suite starts each clock on fresh pages. All of the above leave the published HTML untouched. For a browser permitting local file navigation, use `controls.py offline` as well. The runner instruments an in-memory copy for access to state, simulated clocks, render submissions and the RNG seed. The embedded control smoke test also opens the actual unmodified HTML offline, independently of instrumentation.

## Reading the records

- The clock names are 40 ms, two 20 ms substeps, and 9, 31, 27, 13, 16, 24, 33, 7 ms repeating. A command interval always totals 40 ms. Target and order delays use simulation time. The interruption probe starts the irregular sequence afresh at the start of its contact window.
- Summary rows give counts and extrema per drill. Distances are tiles. A value of 10 is the untouched minimum when no qualifying pair was observed. Peak steps measure the rendered figure. The station excludes turn and attack reach. The weapon column includes both sampled and swept minima. Sweeps interpolate submitted matrices at one-quarter, one-half, three-quarters and the endpoint on equal-roster intervals touching translated positions. The inherited shaft test clips the weapon segment to peer height. This finite sampling cannot prove continuous collision freedom.
- Timelines contain the quiet edge, commands, hits, rematches and active or translated periods. The pose extracts include both builds at every other tick plus commands, rematches and active contact. The case prefix names the build. Support files measure the original pivot test relative to the drawn station, gait and world-space foot placement. A moving commitment counts in stepIn. Late counts a moving commitment with a positive swing or a zero gait. Unloaded or removed members contribute no samples.
- The interruption files use a trailing 0 for A and 1 for B. Tick is the number of 40 ms intervals before withdrawal. strongTipGap is the largest planar target-to-tip gap at swing above .8 with spear readiness above .95 where applicable. Zero also covers windows with no such stroke. reachShift is the station displacement from the C06 origin on these strokes. movingPlant tests committed zero-gait frames. Full A/B draw digests are computed before any comparisons between different schedules.

## Historical and performance runs

On the clean detached implementation run the following with THREE_BUILD_DIR pointing to the staged Three.js directory above.

```sh
python3 -B verify.py
node tests/individual-animation.mjs
node --require ./tests/miniature/prep/navigation.cjs --test tests/training-damage-containment.browser.mjs
```

Use a separate disposable checkout for the unchanged historical suites because they write their own evidence.

```sh
python3 -B tests/miniature/recovery/prepare.py
for test in momentum/trial momentum/check momentum/extra prep/capture prep/check prep/extra prep/review; do
  python3 -B "tests/miniature/$test.py"
done
```

Run the cost probes after the replay work finishes, one at a time. Save the two CPU runs separately.

```sh
T=tests/miniature/comfort
E=evidence/P-VIS-03-P02-C08/candidate
python3 -B "$T/profile08.py" cpu
cp "$E/cpu.json" dist/comfort/cpu.json
python3 -B "$T/profile08.py" cpu
mv "$E/cpu.json" "$E/repeat.json"
cp dist/comfort/cpu.json "$E/"
python3 -B "$T/profile08.py" heap gc render pace
python3 -B "$T/settled.py"
python3 -B "$T/tables.py"
```
