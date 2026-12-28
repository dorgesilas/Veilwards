# C09 adaptive frontage · stopped at combat parity

Keep [corrected C08](../../artifacts/MOV-02-C08/Veilwards_MOV-02_C08_Continuous_Arrival_Solo.html) for play. The isolated goal adjustment widened the formation, but it changed which soldier led a real attack. The experiment failed the [owner’s protected motion requirement](https://github.com/dorgesilas/Veilwards/tree/d017cbd48e9ab91c5c5ce2ee3c4e648d4fa1725c/scrolls/P-VIS-03/P02-C09). The branch contains the reference and evidence only.

![Matched 3-second views of Vanguard versus five and Spearman versus one](Frontage.png)

## What changed on screen

These are enlarged crops of fixed RTS views at 3 seconds, using Training at speed 1 and 40 ms steps. In A both classes occupied roughly 0.72 tile laterally against either one or five targets. The existing lanes draw the rear pair toward the same target axis. Adjacent enemies constrain clearance but do little to open the ranks. In the diagnostic trial the outside Vanguard supports spread to 1.57 tiles against five targets. The center remained clustered. Spearman spread to 1.21 tiles against one target, still behind the attackers. The wider line is visible. A convincing partial surround is missing.

## Small reproduction

Start Spearman at (10,5), attack one invincible Training wisp at (10,8), issue Break away at 4.8 s, then attack it again at 5.8 s. At 7.12 s in the 40 ms replay both roots were at (10,6.238) targeting enemy 1. A assigned slot 3 the 40 ms lead and slot 0 the 200 ms follow-up. The trial reversed them. At 7.40 s slot 3 was at swing +0.844 in A and −0.215 in the trial. The order difference also appeared at 20 ms and irregular steps. Against five wisps, changing Vanguard's target at 3 seconds shifted a strong swing by 0.0254 tile at 4 seconds.

The in-memory trial adjusted only the rear lane goal after the existing trim and before the travel cap and clearance checks. It used free outside rear members, skipped contact, queued or active strokes, finishing, retraction, spear ranks and anchors. The desired lateral magnitude was 0.86 tile with a neighboring enemy on that side and 0.64 otherwise. It used the existing bounded neighbor list and movement routine. The earlier movement survives into later selection. [organicContact](https://github.com/dorgesilas/Veilwards/blob/e440f31b103533fdff2f17d25a8baa36621e1f7c/src/experiments/miniature/organic/occupation.part#L3-L31) ranks by distance from those same logical offsets. The [C08 anchor handoff](https://github.com/dorgesilas/Veilwards/blob/e440f31b103533fdff2f17d25a8baa36621e1f7c/src/experiments/miniature/arrival/stand.part#L35-L75) converges toward those offsets during contact and cannot recover the original ranking. Free at placement does not guarantee free on the next cue.

## Verification and decision

[Focused comparison](checks.csv) covers nine drills at each of three widths and three clocks in Chromium 156 with SwiftShader. Widths use 0.36 plus the increment on an occupied side and 0.36 plus 56% of it on an open side. Clock suffix 9 means repeating 9, 31, 27, 13, 16, 24, 33, 7 ms. Five targets were placed at lane offsets 0, +1, −1, +2, −2 on row 8. Wide and crowded runs switched to +1 at 3 s. Crowded added a friendly order to the adjacent lane on row 7. Surprise introduced a dummy during march. Vulnerable pairs exercised kill and reacquisition. Standard Training invulnerability kept the other dummies at 55 HP despite registered hits. All runs included withdrawal and reissue when a target survived.

Sampled active squad coordinates, target IDs, hit records and enemy HP matched. Even the 0.12 increment changed crowded Spearman cues at 40 ms and moved strong Vanguard swings on all three clocks. Position deltas compare the same member at A swing ≥0.8, including when the trial had a different swing phase. The drill setup and clock were diagnostic injections. The playable retains the original controls. These failures ended the trial before full canonical/RNG, boot, weapon clearance, ordinary movement, cost or device qualification. The inherited performance gates stay open.

**Owner decision requested.** Retain C08 or separately authorize testing presentation-only support movement with a bounded return to the original fighter position before commitment. Keep selection, strike timing and protected poses fixed. Such a handoff needs its own continuity check under surprise selection. No change to combat rules is recommended.

## Source and build

Clean checkout e440f31b103533fdff2f17d25a8baa36621e1f7c, parent bc24d01a70a1190b415d3e1af3d8c916acdf2c93, tree ea20c45808f5fe5b51d5505cecb6e47feb01b641, src 924d2edd75e3f0795e7ab08ea40e61c132d5f74a. Built using python3 -B tools/build_miniature_arrival.py with the hash-checked Three.js 0.180.0 modules. MOV-02-C08, 2,610,212 bytes, SHA-256 d3b5ec4f877a08ed7296b5833af3d963ae59127137e19882053eaf13ac5edc25. Matches the pinned rebuild. Original owner download unavailable.
