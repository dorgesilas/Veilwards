# C07 · Soft Formation Recovery

**Owner playtest only. Retain C06 as the visual reference and C05 as the technical checkpoint.** C07 softens the final step on both roles. The delayed diagonal regroup is still visible. I would judge that pause at normal speed before accepting the change. The [performance gate](PERFORMANCE.md) remains open.

[Download A · C06](https://github.com/dorgesilas/Veilwards/raw/cd34d2055a17726497be3511726ba4e0cdf072a2/artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html) · [Download B · C07](https://github.com/dorgesilas/Veilwards/raw/cd34d2055a17726497be3511726ba4e0cdf072a2/artifacts/P-VIS-03-P02-C07/Veilwards_P-VIS-03-P02-C07_Soft_Formation_Recovery_Solo.html) · [B file page](https://github.com/dorgesilas/Veilwards/blob/cd34d2055a17726497be3511726ba4e0cdf072a2/artifacts/P-VIS-03-P02-C07/Veilwards_P-VIS-03-P02-C07_Soft_Formation_Recovery_Solo.html) · [C05 checkpoint](../../artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html)

[Normal-speed A/B film](arrival.mp4) · [Prolonged idle](idle.jpg) · [Mouse drills](mouse.json) · [Build proof and generated diff](build.log) · [Replay guide and raw schema](../../tests/miniature/recovery/README.md)

## What to look for

1. Reset, choose Vanguard and click three tiles left and three down from the start. Watch at RTS zoom. Does each figure come comfortably inside the group and take a last step without locking to the flag? Repeat with Spearman and a one-tile move.
2. Look again half a second later. Does regrouping still feel mechanical? Does the final arrangement look natural and stay still for 30 seconds?
3. Click away, use Stop, or reverse during the last steps. Does the order win immediately? From cruising speed, does the turn retain the C06 stagger and weight?
4. Add Targets and break away mid-stroke. Check who still fights, spear clearance and feet on the ridge. Compare both versions, particularly near plateau edges.

## Stage 1 · Why the lock was visible

Before runtime edits I traced rest, ordinary forward motion, diagonals, reversal and both mouse and scripted destinations in the returned builds. A real Chromium pointer click went through the lab panel, pickTile and the ordinary tactical order handler. The browser harness advanced controlled 40 ms ticks with a fixed camera. Both C05 and C06 reproduced two distinct stops.

| Empty diagonal at 40 ms | Vanguard | Spearman |
|---|---:|---:|
| Destination from (7,5) or (10,5) | (4,8) | (7,8) |
| Root arrival from order | 4.16 s | 3.88 s |
| Last root and flag displacement | 0.01810 | 0.02042 |
| Time until one quiet rematch | 0.60 s | 0.64 s |
| Last four outer movements after arrival, C06 | 2.36, 2.28, 2.20, 2.16 s | 2.40, 2.32, 2.24, 2.20 s |
| Largest outer terminal step, C06 → C07 | .00766 → .000262 | .00766 → .000524 |

- In the [rebuilt A](../../artifacts/P-VIS-03-P02-C06/Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html), stepMarchRoute at line 3516 consumes a waypoint inside .025 tile exactly. Scalar velocity then brakes without further root travel. The flag follows that same last displacement. The camera was fixed. All five bases stop together, heading stays constant, stride decays at the fixed beat. There was no preparatory pivot on the arrival. The active-prior-route guard remains intact.
- [fluidRest and fluidStep](../../src/experiments/miniature/fluid/motion.part) and the [C04 insertion](../../tools/build_miniature_fluid.py) explain the second stop. The station basis stays fixed in travel. At line 10528 the first quiet edge triggers one nearest-permutation assignment at the resting heading. The .60 s timer starts from the last moving, contact or displacement tick. Residual speed over .09 can keep it active another tick. The four corners acquire about .408 tile of new home error on the diagonal. Their physical offsets do not jump at assignment. The center needs no correction. On straight and symmetric about-face controls the corners can already be home.
- Travel allows .10 tile error. Rest requires zero. At .22 + .01 × slot tiles/s, the remaining-distance and velocity limits in fluidStep finish the shuffle exactly. The ends are close but staggered. sampleMiniature at line 24666 advances beat above .14 tile/s and smooths gait even after the base stops. A full-looking stride during the slow shuffle and a final exact geometric finish make the lock conspicuous. Neither a mass teleport nor a new C06 maneuver explains these traces. A perceptual contrast with smoother turns is plausible, but the measured stop predates them. Rounding affects destination and terrain queries. The sub-tile bases are continuous up to Float32 submission.
- organicContact at line 10187 ranks by distance using m.off with a .12 contact preference. Moving that offset could change the next fighters. The safe correction belongs after all scoring, holds, lane checks and C06 preparation. No authoritative change was needed.

[Mouse inputs C05 and C06](mouse.log) · [C07](mouse7.log) · [last steps](mousecheck.log) · [C05 detail](vanguard-rest45-5-5.jpg) · [C06 detail](vanguard-rest45-5-6.jpg) · [C07 detail](vanguard-rest45-5-7.jpg) · [Spearman C05](lancer-rest45-5-5.jpg) · [C06](lancer-rest45-5-6.jpg) · [C07](lancer-rest45-5-7.jpg)

![C06 Vanguard RTS](vanguard-rest45-16.6-6.jpg)
![C07 Vanguard RTS](vanguard-rest45-16.6-7.jpg)

[Spearman A at RTS scale](lancer-rest45-16.6-6.jpg) · [Spearman B](lancer-rest45-16.6-7.jpg) · [A reversal](vanguard-reverse-5-6.jpg) · [B reversal](vanguard-reverse-5-7.jpg) · [A mixed contact](lancer-mixed-5-6.jpg) · [B mixed contact](lancer-mixed-5-7.jpg)

The 25 fps film shows 90 successive 40 ms ticks per side. The 640 × 480 WebGL captures use native crops, fixed yaw .15, RTS span 16.6 or detail span 5. The film and strips check submitted body matrices against the sealed traces. The idle sheet samples 7, 10, 20 and 40 seconds from order.

## Stage 2 · What B changes

Only the [opt-in builder](../../tools/build_miniature_recovery.py) and [presentation fragment](../../src/experiments/miniature/recovery/settle.part) implement C07. The normal build and the C06 builder remain unchanged. There are no new actors, geometry, paths, game fields or RNG draws.

The existing five-member footprint has a center and corners at ±.41 and ±.34 before rotation. Local steps use the 1.35 tile leash and walkable rounded terrain with height difference at most .65. The baseline separateMarch yields toward .28 peer spacing within the 1.45 loose-regiment limit. Finite committed holds use 1.29. Existing catch-up outside .85, blocked-ground plant/tuck, contact clearances and release still run. None of those numbers is a new gameplay radius. A corner may naturally cross the root cell boundary.

C07 observes a real last route displacement to an integer destination, at most .10 tile, with no obstruction, conflicting contact, turn or slot change. In the two-Alpha fixture it skips a close peer at arrival. Each eligible member must already be within the travel tolerance of its previous home and pass the existing pivotRoom flat-ground, spacing and weapon-lane test once. This deliberately declines uncertain recoveries. The original finite return handles combat excursions. The implementation uses the existing history record and checks ground and the 1.35 leash while applying the shift. A planted pose reuses its cached transform.

The first movement eases out over .12–.26 s by stable slot, starting at .26 tile/s, the top measured rest shuffle rate. It carries .0156–.0338 tile, about the scale of the verified final root adjustment. The existing gait fades with it. A later rematch blends this carry away. The last 2r of the shuffle decelerates to displayed error r + d²/(4r), where d is remaining C06 station error. The radius r ranges from .028 to .056 tile, capped at 30% of the starting error. This leaves several former last-frame steps of slack below the existing .10 travel tolerance. The slow shuffle uses up to 36% stride and lift and fades with the derivative of the curve. The logical beat, facing, home and scoring station do not change. The one-shot arrival and planted latch avoid further corrections.

An order or Hold invalidates the arrival through route replacement. A free residual blends out at .36 tile/s while the new movement runs. Combat, pivot and weapon reservations immediately recover the exact C06 pose. Loss and reset use the existing history lifecycle. A direct protected handoff can remain perceptible. The largest sampled interrupt step in the dedicated drills was .02822 tile or less. The optional pre-arrival recovery remains the existing stable-leg drift. The diagonal debt appears only at rematch, so advancing it would require anticipating another heading or assignment.

**Intentional expectation difference.** On B the display can remain imperfect indefinitely. All original zero-home checks still apply to C05 and C06. On a straight 40 ms drill the five visible finishes spread across .12–.28 s, with a fixed .0247 tile forward centroid offset. Diagonal final centroid distances were .00722 and .00498. The four outer figures still begin regrouping together after the inherited pause. Maximum post-arrival step on the two mouse diagonals rose slightly from .01040 to .01159/.01170 tile as the initial carry fades. Final outer steps fell by over 90%. The long drills showed no change in any member record over the last 600 frames, 24 seconds. No measured empty arrival spent time outside the leash.

## Verification and limits

| Clock | C05/C06 pairs | C06/C07 pairs including extensions | Changed display frames | Hits / starts in original 66 |
|---|---:|---:|---:|---:|
| [40 ms](40.json) | 24,925 | 31,189 | 10,269 | 93 / 176 |
| [20 ms](20.json) | 49,758 | 58,270 | 17,150 | 94 / 178 |
| [Irregular](mixed.json) | 49,758 | 58,270 | 17,202 | 94 / 178 |

[Inherited checks](legacy.log) · [C05 analysis](momcheck.log) · [C05 orders](momextra.log) · [Turn measurements](inherited.log) · [Additional parity](orders.log) · [Interruptions](edges.log) · [Terrain](terrain.log)

The original C04/C05 momentum schedules ran 94,043 pairs with no inspector failures. Those two march policies can differ. The original C05/C06 preparation suite passed all 124,441 paired samples. C06/C07 passed **147,729** matched samples, including resets, at seed 51. Both preserved canonical state and event records on their respective runs. The comparison includes ownership, mode, random state, commands, route and movement history, caps, physical resolutions, HP, actions, cooldowns, target eligibility and hit ledger. The new checks also compare all non-pose fields per figure, including assignments, facing, beat, cue owner, activation and target. Reserved figures and pivots must retain exact matrices and boots. The original inspector still checks submitted heading, phase and bounds. The extensions cover short carry reissue, mid-shuffle replacement, Hold, combat entry, damage, post-settle departure and long idle.

The original ten order scenarios per clock and 1,100 excluded probes per clock passed, including queue, attack-move, return, active pursuit, hostile obstruction, crossing, group caps and larger mixed rosters with Knights. Normal, repeated, skipped and absent draws include pause, resume, Hold, death and reset. All 38 decompressed records per clock matched between inherited and candidate order ZIPs. The extended order fixtures are simulation probes. They do not display a larger army.

C06 reversal onsets remain 80/80/73 ms on 40/20/irregular clocks for both roles. At 40 ms the root first travels at 280/320 ms respectively. The initial support, roll-out, cancellation, both sides of the activation threshold and standing controls retained C06 poses. Open support drift remained under .0031 tile. Mixed engagement, lowered spear, attack, loss, withdrawal and release preserved the existing cues. No extra strike or compensation.

Across the original 66 schedules the minimum own gap was .23590 tile. Maximum displayed leash was 1.27359, maximum body step .13793, base step .10000 and pole height step .08000. Blade, spear and lowered spear minima were .07382, .08484 and .15008 or better. On 24,522 changing intervals around C07 differences, quarter-chord samples gave minima of .40964 center, .34799 boot and .25568 weapon to peer axis. These samples omit unchanged intervals and casualty count changes. Chords can miss curved motion and the axis proxy cannot certify mesh clearance. The inherited pivot sweeps ran separately. The near pass stayed at or above .25. The explicit Spearman rest-90 shared tile still reaches zero separation.

**Known terrain limitation.** Ridge and choke boot probes observed no blocked boot centers. At plateau boundaries a boot can straddle a different tile height from the body. The worst sole-to-terrain sample ranged from −.576 to +.5972 tile in both A and B, including moving feet. Every tested changed body on these routes kept the corresponding C06 boot terrain level and at least the .004 ground bias within rounding. This is an inherited cliff-edge issue. C07 does not solve foot placement on steps.

The default-off verification ran at the returned checkpoint and again in the clean implementation checkout. [Gameplay](verify07.log) passed 1,147 tests, 32 benchmarks and exact Batch 1. [Animation](anim07.log) passed 147 checks. [Training containment](training07.log) passed seven tests with the original timeout-only navigation helper. No skipped tests in those suites. The [offline smoke](embedded.log) passed both roles, repeated ground picks and controls on unmodified embedded bytes without HTTP requests. Chromium policy rejected direct file navigation with ERR_BLOCKED_BY_ADMINISTRATOR. Direct file opening remains unverified here. The lab repository and original binary captures were unavailable. Historical provenance scripts requiring their Git objects were replaced by [return-tree verification](setup.log) and two clean builds. No historical test was edited. No physical mobile, multiplayer, Campaign or release acceptance.

### Raw records

The following streams use the historical harness tags A = C05, B = C06, C = C07. The [schema](../../tests/miniature/recovery/README.md) covers unpacking and pair-local order tags.

| Clock | Vanguard | Spearman | Orders |
|---|---|---|---|
| 40 | [trace](40-vanguard.tsv.zst) | [trace](40-lancer.tsv.zst) | [orders](40-orders.zip) |
| 20 | [trace](20-vanguard.tsv.zst) | [trace](20-lancer.tsv.zst) | [orders](20-orders.zip) |
| Mixed | [trace](mixed-vanguard.tsv.zst) | [trace](mixed-lancer.tsv.zst) | [orders](mixed-orders.zip) |

## Provenance

[Assignment](https://github.com/dorgesilas/Veilwards/tree/e62c7af5969de717a6fb2f838c82de2ccb92fbe7/scrolls/P-VIS-03/P02-C07) · Branch `experiment/p-vis-03-p02-c07-soft-formation` in dorgesilas/Veilwards. The isolated work starts at the specified return, with no production or lab history merge.

| Identity | Returned A | Candidate B |
|---|---|---|
| Implementation | 5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a | 5bb8714f0961e9c9a2714e294af32cec565739de |
| Parent | 929b142555c6cf528c5d5d0d38e3112df55eb2f9 | 5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a |
| Full tree | 4cbc0c74d1173f8cd06560e401ebaaad9c564cb9 | f341740f3c5f2b010f6084841bf5ec34e785da98 |
| src | 32d0e48e3ee3af4aec69f187ac02b1f20beed071 | 54676416fababd51fbf85ceac1cfac87937633bf |
| Bytes | 2,606,065 | 2,609,500 |
| SHA-256 | 40813cf2fa6d7e990a885e2f718ad6b2f6476d81f803de901fe9680a12eb9ba2 | 9400a86c06c1fb5470c068b5d4a59f505d4321359ed67379e755b9e5c6f182fe |

The returned implementation 13c2133026cbd5525c1902affdc42523e37ad567 has tree a218e29cb26303a0d179d2afd08ef8ae2358f2cc and the assignment's exact source, tools and tests trees. The C05 diagnostic used a local detached reconstruction from 4ea2bca3ffb0e0ebd7f404a2dadba7d3a309d7ae plus only fluid and momentum additions. Its local commit e819392dfaa26701066cdb531c9aace24bb70a14 has tree dd3ddafd8ed248c1e7e5b59e558c00543b4b4604 and src ea42c4dd1b33310e5a68d0218cfad1854fc10780. The archived C05 has 2,601,325 bytes and SHA-256 87ec610cbb97d57d34e0eb91690fba415df879e159581b18a7b1320ab26268ec. Substituting the historical commit field alone in rebuilt C04, C05 and C06 reproduced all three historical file hashes. The two pinned renderer modules and license were recovered from the existing C03 standalone.

**Touched paths.** The two implementation files linked above are the entire runtime and build diff. The generated diff has five hunks covering title, metadata, arrival observation, fragment and pose hook. Engine, momentum, preparation and original tests are identical. Commit cd34d2055a17726497be3511726ba4e0cdf072a2 adds only the three isolated HTML files under artifacts. New checks live under tests/miniature/recovery. Captures, logs and reports live only under evidence/P-VIS-03-P02-C07. [Evidence snapshot](https://github.com/dorgesilas/Veilwards/tree/0157560b9d6ad0d1d4dcf045c87a6bf5719bf416/evidence/P-VIS-03-P02-C07).

Stop for owner A/B review. No C08, rollout, integration, release, tracker or movement-policy change.
