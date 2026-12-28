# A07 · Melee presentation recovery

**Unaccepted. Owner playtest and design decision required.** Training Solo only, Vanguard and Spearman Alpha. One pass and one tuning round are complete. No merge, promotion or release.

[Download A07](https://github.com/dorgesilas/Veilwards/blob/088702a769d30298ce3e6ae09c0c484bd36a724e/artifacts/P-VIS-03-P02-C09-A07/Veilwards_P-VIS-03-P02-C09-A07_Melee_Presentation_Recovery_Solo.html) · [M01](https://github.com/dorgesilas/Veilwards/blob/54252f1715188278785e08860c76366df0ff9d88/artifacts/P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html) · [CP1](https://github.com/dorgesilas/Veilwards/blob/7d7d32e20f3c02670b6a751508575ab08a0074a1/artifacts/P-VIS-03-P02-C09-A06/Veilwards_P-VIS-03-P02-C09-A06_CP1_Readiness_Solo.html) · [CP2 evidence](https://github.com/dorgesilas/Veilwards/tree/7d7d32e20f3c02670b6a751508575ab08a0074a1/evidence/P-VIS-03-P02-C09-A06/CP2)

Open the downloaded HTML locally. Use RTS, standard speed and Reset between drills. Compare [guard](trial1.mp4), [side view](trial3.mp4) and [attack](trial2.mp4). Left is M01, right is A07. Each panel crops the default span 16.6 at 640×480, with one frame every 80 ms of simulated time at 12.5 fps. Guard fixtures move the dummies in and out without issuing attacks. The attack fixture orders Vanguard directly and issues Spearman Attack after Move at 3.40 s.

## What changed on screen

[All cues](A07/actions.csv) · [paired checks](A07/summary.csv) · [lock history](A07/locks.csv) · [weapon matrices reduced to pitch and height](A07/bands.log)

Across 74 deliberately repeated hits, M01 started two actors on every hit regardless of reach. CP2 started at least one on 37 hits. A07 recovered 14 previously silent hits and retained all 37. **23 hits still had no stroke**, all rejected for reach. These include 21 openings and two returns after reissuing orders. The sample does not estimate a gameplay rate. There were 136 starts, 130 normal expiries, six interrupted by target death, and 128 strong strokes (swing above .8 and spear readiness above .95 where applicable). Conservative profile checks confirmed 71 strokes on 34 cues.

| 40 ms drill | Hit times in seconds | A07 starts by hit | Actors with measured contact by hit |
|---|---|---|---|
| Vanguard direct | 1.56, 3.56, 5.56, 7.56 | 0, 3, 3, 3 | 0, 3, 3, 3 |
| Vanguard close | 1.56, 3.56, 5.56, 7.56 | 0, 3, 3, 3 | 0, 3, 3, 3 |
| Spearman direct | 1.12, 3.12, 5.12, 7.12 | 0, 3, 3, 3 | 0, 2, 2, 2 |
| Spearman close | 1.12, 3.12, 5.12, 7.12 | 0, 3, 2, 2 | 0, 3, 0, 0 |

The [A05 traces](https://github.com/dorgesilas/Veilwards/blob/398fabbe81931dadb09bf1e3318d04e9331fd712/evidence/P-VIS-03-P02-C09-A05/members.csv) and replay agree. Against z=8, Spearman stops at z=6.2552 directly and 6.28 after stepping back. The nearest displayed member is .8011 versus .9940 tiles from the target. Slot 0 is farther back at .9348 versus 1.0478. Front slots 3/4 can now thrust after the backstep. Their tips still end visibly short in projection (.2761–.2782 to target center). At the opening the nearest Spearman is 1.5987 away and Vanguard 1.1649. A stroke there would swing into empty space. Rear members hold guard or carry. No approach, range, weapon length, formation or stop distance was changed.

In the 1× footage, the weapons lift and hold without extra actions. The side view shows the sword angle more clearly. Flags, small silhouettes and health bars make the default view harder to read. The opening damage is still silent. At 5.12 s the spear response is brief and the tip gap can read as a miss. No claim of universal legibility. A decision on whether to revisit opening timing or spacing is needed before any further work.

## Criteria and tuning

CP2 already rechecks the same strikeFit function at reservation and playback. That made it the smallest base and retained stagger, turn budget, target validation, cancellation and recovery. CP1 threat acquisition remains 360° within 3, with retention to 3.9. A separate per-member lock uses displayed distance, entering at 2/3 and exiting beyond 2.3/3.3 for sword/spear. Guard blends in at 6 per second and out at 10. A clear lane points the weapon forward, a crowded lane holds it high. Committed strokes override guard. The band drill measured held pitch from vertical changing from .44 to 1.19 radians and .22 to 1.45, with no hit or swing. Facing persisted beyond the weapon thresholds.

The .86 filtered beat preview keeps the torso height check. Subtract the scaled .081 sword or .086 spear target radius from planar blade/head distance, flooring at zero. Permit at most .12 or .20 extra tiles respectively, roughly a fifth to a quarter of the modeled forward reach. The longer allowance covers the observed .19 post-step shortfall while excluding the center and rear positions. These are experimental visual limits. Rank by turn radians plus six times shortfall, reserving actual turn time separately. Every accepted near miss still passes all three friendly lane samples, body and terrain checks, plus spear revalidation. No quota, artificial cue or support gesture.

[First pass](first-pass.csv) admitted a center spear on the cold short drill that ended .3572 from center. The one tune excludes positive shortfalls before a previous guard update and runs both original spear obstruction probes for guard before shaft clearance. The two reachable opening actors remain. Final maximum measured planar distances were .0985 sword and .2848 spear. The preview tolerance applies at the two decision points, not as a guarantee about later animated geometry.

In actions.csv, nearest is member-to-target distance at the cue. M01 lists started slots and CP2 lists slot@time from the pinned comparison. The A07 columns record reservations, starts, normal expiry, strength, contact and reasons by slot. Gaps are minimum planar axis-to-center distances during positive strokes, restricted to blade or spearhead (first pass retained A06's full shaft diagnostic). Only the separate 33-point inscribed robe/shoulder test with ±.004 bob counts as confirmed contact. It can miss grazes and does not test individual triangles. A07 replaces the strict preview intersection expectation only. Original tests and safety limits remain unchanged.

## Verification and limits

Tier 2 local viewer experiment. [Checks](A07/checks.log) cover 38 drills, 7,620 updates per build, 40 ms, paired 20 ms and irregular 9/31, 27/13, 16/24, 33/7 ms. Exact serialized authority digests include state, ownership, RNG, events, physical resolution and marcher history. M01, CP2 and A07 matched, including roots, paths (72 total per build), backstep state and hit ledger. M01 member base drift was zero. Neutral march matrices matched. Tests include lock retention/change/loss, withdrawal, hold, reissue, switch, target death and three survivors after 50% damage. Ground failures and committed plant drift were zero. Sampled minima were .27914 body, .17720 boots, .11849 weapon and .15726 lowered shaft against .19/.05/.07/.15 limits. Chord samples cannot prove continuous clearance.

[Smoke](A07/smoke.log) passed offline for both roles. [178 targeted tests](A07/regression.log) passed. [Cost](A07/cost.log) on Debian 13 x86-64, Chromium 156 SwiftShader, 120 steps and eight rendered samples gave 77 calls each, 128 neighbor grids each and 1,580 A07 observability checks. Median viewer time was .1/.2 ms and sampled software frame time 171/261 ms M01/A07. Heap deltas 3.29/4.55 MB include transient browser work. No stable device or allocation inference. Existing spatial cells, per-member scalar/reference fields, same-group lane loops and at most five actors keep the work bounded. No new render batches or pathfinding. Full legacy, Campaign, crowds, physical desktop/mobile and multiplayer qualification remain deferred.

## Provenance

| Revision | Commit | Full tree | src |
|---|---|---|---|
| M01 | 942dd8c69052647294cf05c39d82afb78769a464 | 10fa61e4b07416d20ae5b48d5eadfb2b98c1fcd7 | c9d374b559098d6f1d1dde26d6660c36b363038d |
| CP1 | ed374726d6558d964e6a3631b443318e01f3ceae | 06d81c4fd3c42ee99d9ebd98f280db91970ecdd0 | 821e62d71985610bf092567cdccabe96626b099a |
| CP2 base | 07e0efc6b29574ec56d76ed0fe99ebf6bf2ff511 | d10619dd9bbb08b5a511e709dc7bef5b39921936 | 1f38780eb9184453f9a86013caabf9b4ff697865 |
| First pass | 42ba898091ad1697aa8a1623fa93e4daa9148f2a | ccecb8a40b384891099ef4a44eb363a5f496471c | f5082c483fe936185b016fa993469d20375563e7 |
| Tuned source | 71ab20660d4d6581bee8073daead17c7d830bde4 | 3e5366c945145df6c002ef0eb1b5c0565efcac49 | dd30c2c97ff3ae348e97c36c09ea0c23d4884dc1 |
| Artifact and evidence | 088702a769d30298ce3e6ae09c0c484bd36a724e | 96df071cb94bbe5b4a953e4b5b437e00f2e1fbd5 | dd30c2c97ff3ae348e97c36c09ea0c23d4884dc1 |

A07 SHA-256 **95120d41332a8e64ac32e679047e65935dafed3e263d6bb323214d1570deec17**. Clean source, independent detached rebuild and fresh remote fetch matched byte for byte. This receipt follows the artifact commit so it can name that commit. The three reference rebuilds matched all hashes in the [authorization](https://github.com/dorgesilas/Veilwards/blob/135e21e3d8c686941fbf0aac0643e8939b65c2bf/scrolls/P-VIS-03/P02-C09-A07-CODEX/MANAGEMENT-AUTHORIZATION.md).

Use separate clean worktrees at the source commits because HEAD is embedded. Stage pinned Three.js with the first 21 lines of tests/miniature/recovery/prepare.py. Run python3 -B tools/build_miniature_melee_recovery.py dist/three at the tuned source. For M01, CP1 and CP2 use the engagement, readiness and adaptive builders at their own pins. Place M01, CP2 and A07 HTML in dist at this report revision, with the A06 delivery available in Git. From repository root run this directory's check.py A07 redirecting stdout to A07/checks.log under this directory, then verify.py A07, bands.py, cost.py A07, smoke.py and film.py A07 with a final argument of 1, 2 or 3. Browser evidence uses Playwright, system Chromium, Pillow and ffmpeg. The selected verify.py gameplay pattern was v4.4[2345]|NAV-01|MOV-02|[Hh]ostile block.
