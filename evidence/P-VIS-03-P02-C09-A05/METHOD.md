# A05 measurement notes

[Assignment](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/tree/71c1dcaac0be9a08099aa605eade0b55fd4f5cbb/scrolls/P-VIS-03/P02-C09-A05) · [Management authorization](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/e140c4681905f926113002f38e4e10a15c8f024a/scrolls/P-VIS-03/P02-C09-A04-M01-MERC/Management_Authorization.md) · [Inspected M01 source](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/tree/942dd8c69052647294cf05c39d82afb78769a464) · [Exact delivery HTML](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/54252f1715188278785e08860c76366df0ff9d88/artifacts/P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html)

Verified before instrumentation with Git object lookup, ancestry, delivery diff and SHA-256.

| Object | Identity |
|---|---|
| C08 ancestor | e440f31b103533fdff2f17d25a8baa36621e1f7c |
| M01 source | 942dd8c69052647294cf05c39d82afb78769a464 |
| Full source tree | 10fa61e4b07416d20ae5b48d5eadfb2b98c1fcd7 |
| Source and delivery src | c9d374b559098d6f1d1dde26d6660c36b363038d |
| Delivery, direct child of source | 54252f1715188278785e08860c76366df0ff9d88 |
| HTML SHA-256 | 084a74f2764720443ea84502a05670c8faa9d9684d8ef22dcd4ca36650b1f1fa |

From this evidence checkout, use Python 3 with Playwright, /usr/bin/chromium and Matplotlib. No rebuild needed. The capture loads the checked file in memory, replaces the final frame scheduler with the existing parity and prep observers plus probe.js, then drives the normal simulation and submitted pose batches. No instrumented playable is written. The RNG is unmodified. The recorder's unused RNG field is null.

```sh
D=evidence/P-VIS-03-P02-C09-A05
python3 -B "$D/capture.py"
python3 -B "$D/measure.py"
python3 -B "$D/figure.py"
```

The eight gzip files contain JSON with 210 samples each, events, ranking inputs, armed delays, individual state transitions, submitted body positions and weapon axes. Replay starts at (7,5) or (10,5), target 1 at (same x,8). The row drill adds 2 and 3 at (x−1,7) and (x+1,7). A preliminary straight line at z=8 left the flanks outside settled range, so only the closer staggered line is tabulated. Withdrawal orders use z=4. IDs are scoped to a drill. The default camera was centered over contact. The screenshots use original WebGL and effects layers. An additional same-time render supplied each crop. The figure labels project member positions at height 0.32. These are handler-driven drills, not a reconstruction of the owner's recording.

## Reading the tables

- **cues.csv** lists all five rank candidates in score order, armed IDs in delay order, then actual started, finished and strong ID sets in slot order. Counts are list lengths. The ledger records action, hit and damage in the same update. Actual HP removed was zero. “Finished” means started and reached normal playEnd without cancellation. Filtered motion can decay afterward. “Strong” follows [C03](../P-VIS-03-P02-C03/REPORT.md#L28) with swing above 0.8 and spear readiness above 0.95 on the same active sample.
- **members.csv** lists all five live slots for each action. Coordinates and yaw use submitted bodies on the cue update, in tiles and radians. preDistance uses the earlier offset at ranking, before fluidStep and separation. Bias, local goal, score and rank explain exclusion. Only the first two enter the pending facing check. Start, expiry and earlyCancel are absolute simulation seconds. Peak readiness covers the first 0.64 s including the cue. reducedSamples counts sampled decreases between sequence output and displayed swing while active.
- **axisGap** measures the smallest planar distance between the struck center and the submitted weapon centerline during positive active swing. Segment limits along weapon-local Y follow the [inherited inspector](../P-VIS-03-P02-C03/verify.py#L28), 0.061 to 0.306 for blade and −0.168 to 0.54 for spear. Blank means no sampled active extension.
- **keyGap** is a geometric estimate for every slot at the cue, using the final [authored key](../../src/experiments/miniature/parity/motion.part#L42) at its measured station and heading with 0.082 local reach, full spear readiness and 0.064 spear grip travel. No counterfactual animation ran. keyPeerGap uses the same projection against other member centers. keyWithinBodyRadius lists projected axes passing within the outer torso radius (0.190 × 1.06 × 0.515 from HTML lines 1491, 9197 and 9262–9268). This is a screening proxy. It ignores height, blade width, limbs, intermediate motion, terrain and swept peer clearance. It neither grants eligibility nor proves a hit or miss. Navigation radii were not used as body geometry.

This small viewer audit did not qualify new poses, devices, performance, crowds, other stances, moving enemies, multiplayer or Campaign.
