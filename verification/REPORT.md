# C02 • Warband parity and Captain arrival

Isolated equipped Training candidate for artistic review. C01 remains unaccepted. C05 is the frozen Soldier reference. No merge, release or later appearance work.

|Question|Verdict|
|---|---|
|Wren's four followers|Pass in the sampled spawns, Captain drill, Battle, heal and switching tests. All four use C05 Archer geometry, hood, rigid bow and string. The central Light Captain retains her prototype helmet.|
|Boots|Pass. The old Vanguard and Lancer legs and procedural Archer feet were on the followers. All five Captain profiles/kit combinations already used the accepted legs. C02 reuses those parts without another size adjustment.|
|Relative size|Pass against the default reference. Ordinary followers are now 100%, with 115% Captains. The separation naturally decreases at larger Soldier settings.|
|Residual Captain snap|A last-step phase error was reproduced and corrected. **Visual closure remains open.** The replay did not show the entire Captain jumping to the destination. The banner traverses the larger final anchor step and the foot can still move sharply across slower frames.|

## What changed

The experiment's builder now admits ordinary friendly Warband Archers to equipped Training. The palette selects the accepted final lower body, class torso, scale and Archer mounting options for ordinary Vanguard, Lancer and Archer followers. The existing Warband Healer path remains intact. The ordinary-slot gate still excludes Archer Backup. Kit selection never changes squad type, attack, order, ownership, planning, stations or count. Lancer followers use the existing Warband gesture and the upright spear with the compact strike. No Regiment-only thrust planner or lanes were copied. Heavy Knight is a second Bran with Vanguard followers. No new kit, rig or per-unit geometry.

The local Captain stride record now accounts for how far the carried station actually travels. On the transition from travel to ANIM-01 Warband recovery, it subtracts the untraveled part of the final anchor step from the articulated phase at eight radians per tile. As the offset catches up, the stride consumes the remainder. The balance clears at rest or on invalidation. The previous gait release, input response and engine carry gates remain in control. Phase adjustment applies to the C02 finish only. C01, P01 and C05 are still selectable. No shared engine edits, simulation or banner changes.

## Geometry and size

[Reference results](parity.log) · [Weapon and landmark dimensions](comparison.txt) · [Profile checks](profile.txt)

The matched-pose probe applies identical translation, heading, gesture, phase and readiness inputs to the render function in the test pages. It compares each of 20 follower slots with an actual C05 Regiment counterpart or Mira's C05 Healer. All 120 comparisons across standing and moving poses at three scales matched on five part fingerprints, instance matrices, pivots, sole arrays and mounted prop dimensions/transforms. The comparison also checks every Captain's local boot data. Both lower-leg meshes measure 0.126574 wide × 0.307767 tall × 0.135154 deep in local units. Pivots are (±0.080039, 0.270888, 0), 16 sole points each. Live positions remain the Warband's own.

|Soldier setting|Ordinary head top above root|Captain body advantage|
|---|---:|---:|
|100%|.501610|15.00%|
|106%|.531707|8.49%|
|114%|.571835|0.88%|

Standing anatomical head tops exclude hats. Standard .576851, Light .575383, Heavy .578687 at every setting. Matching Vanguard kit reaches .566500 and .651475. The independent weapon comparison checks all nonzero axes of 16 pieces at the default setting. Captain equipment is 1.2075× the corresponding default (1.15 × 1.05), with the existing Soldier factor included once. For example the main sword axes are (.20507, .41808, .05892) and (.24763, .50483, .07114). The ordinary Archer bow spans (.13790, .47478, .03098). Hats, stance and the banner can affect apparent height.

The profile test covers 57 matched cases, 203 Captain submissions and 1,145 other submissions including the newly eligible slots. It checks profile defaults and overrides, same-faction copies, mixed profile batches, tint/flash, mounted grips, clearance, grounding, expiration, Lone Hero, Backup and actual Regiment matrices. The Backup test now precedes the historical switch so that it runs in C02. Unchanged roles retain exact comparison. New followers have position/gesture equality checks and separate reference pose assertions. Switching C02 → C01 → P01 → C05 → C02 produced 25 figures throughout, with 125, 105, 105, 80 and 125 imported section instances. The number of imported Archer followers was 4, 0, 0, 0 and 4. Pending matrices are read back after rendering to catch stale writes. Wren's four hooded models and both bow components were present through 71 manual samples including Training heal, 5 Captains and 25 Battle samples.

## Full stop replay

[Raw traces and CSVs](traces.tar.gz) · [Scenario summary](summary.txt) · [Worst steps](comparison.txt) · [Interactive review](../compare.html)

2,669 C01/C02 pairs matched on packed state plus strikes, HP, attack and heal timing, targets, roster, order path, speed, heading, offsets, recovery, terrain, hop, lunge, gait, original walk phase, root, nearby follower root and banner anchor. 186 additional frames reproduced historical C01's leaders and state exactly. No changed host/guest or Protocol 438 / Wire v10 code. No WAN or live guest session.

The numeric replay uses actual Training spawns, default 100%, stable carry, warband-anchoring, fixed camera, local squad actions, seed 438 plus simulation tick per segment and 1/60 s updates. Numerical sampling ends after scene preparation, before GPU submission. Each 60 Hz transition is measured. Separate display schedules sample once per two updates and at uneven intervals of one to four updates without intervening renders. Queued move orders enter at the next sampled boundary in the slower schedules. These are matched within each cadence. The viewer uses separately rendered frames and normal gameplay zoom. A fixed 549 × 460 drawing buffer at span 7.9 is used for trace projections.

|Role|Arrival / end of group recovery|Phase step C01 → C02|Root step, both|Larger sole step C01 → C02|
|---|---|---|---:|---|
|Bran|125 / 143|.17261 → .02526|.00316|.01190 → .00437|
|Kael|120 / 138|.18484 → .02648|.00331|.00788 → .00402|
|Wren|119 / 136|.16478 → .02448|.00306|.01241 → .00442|
|Bran, Heavy study|125 / 143|.17261 → .02526|.00316|.00493 → .00350|
|Mira|120 / 138|.18484 → .02648|.00331|.01418 → .00487|

The first observed anomaly is phase advance at the exact route end. For Kael, the prior phase increment was .03876. The final .023105 anchor displacement advanced the old pose by .18484 even though the displayed station advanced only .003311. C02 gives .02648. The banner base still advances .023105 and a nearby follower advances .00688. At this camera the banner's step projects to .74 pixels versus .11 for the Captain root. The largest straight arrival head step was .00397 → .00333. Ground, heading and lunge did not explain the effect. Releasing the gait still takes eight 60 Hz ticks. Captain offsets return to zero at ticks 135, 131, 129, 135 and 131 in lineup order, before all follower recovery ends.

|Window|Largest tracked sole step, C01 → C02|Largest root step, both|
|---|---:|---:|
|60 Hz, exact route end|.01418 → .00487|.00331|
|60 Hz, prior nine ticks after arrival|.01091 → .01040|.00298|
|60 Hz, arrival through recovery and idle|.01418 → .01040|.00331|
|30 Hz, full|.02121 → .02052|.00759|
|Uneven, full|.03170 → .03050|.00911|

C02's largest straight full-window sole step is the Heavy release at 126, .33 pixels. At uneven cadence it is .03050 at 131, about .98 pixels. Do not use the exact-tick improvement alone as proof of a smooth stop. Three short moves, long and diagonal approaches and stepped terrain also completed. Repeat at tick 123 redirected the recovering leaders immediately. The interrupted run reverses at 26, holds at 68, damages at 90, heals at 112 and reorders at 125. The pursuit retarget at 166 and lunge around 175 produce a .02488 root step and .06077 grip step in the full window. These are combat transitions. The terrain case includes a .34 height change on approach. Abrupt height and turn-hop transitions are outside this fix.

Trace keys use centered world coordinates for displayed landmarks and tile coordinates for anchors. Head tracks a fixed head-region vertex. Soles track the lowest authored sole point on each leg. The distal weapon sample is the farthest submitted vertex from the grip on the main piece, spearhead or staff orb, so symmetric ends can tie. Peer and flag use a nearby follower's root and the banner ground anchor. The steps file gives signed forward, lateral and vertical travel, 3D and projected distance, and displacement relative to follower and flag. Peaks report the transition, old nine-sample window and full recovery separately. In comparison.txt numeric columns are root, torso, head, larger foot, grip, weapon, peer and flag. Entries give world distance / projected maximum @ role and tick. Pixels and world maxima need not coincide.

## Recovered verification and delivery

[Build and replay commands, full source and artifact identities](BUILD.md) · [Clean rebuild and download receipt](recovery.log) · [Final launch](final-launch.jsonl)

Both fetched branch heads were the pinned commits. Source 19095b3c565be643043bf654e3c6f7ee1514eb0e is a direct child of C01 c623334f09ab56ea6d919817bef90f0bf0b944eb. The delivery history starts separately at 9b4e21f8438cd21766bef86261e7e20110ca96f7. Only the two playable files were present in that commit. The report, images, probe data, timings and browser frames were recovered from the worktrees. No source edits were necessary on resumption.

- [Gameplay](game.log) passed 13 focused cases. [ANIM-01](animation.log) passed 147 checks. [Original fit](fit.log), [rounded fit](fit--round.log), [lane planner](lanes.log), [Archer carry](archer.log) and [spear](spear.log) passed. These are targeted checks.
- [Standalone UI](standalone.json) recorded 59 events including the historical modes, settings, Captains, Profiles and Battle, one local request and no recorded errors. The precommit sweep and final delivery differ only in [embedded build metadata](precommit.log).
- [Downloaded game](launch.jsonl) started with parity-c02, 100% scale, stable carry and 25 imported figures. The repeated clean build matched the published HTML, the extracted ZIP entry and the preview over the workspace network. Loopback HTTP worked offline with no external asset requests. Chromium policy blocked direct file navigation. The workspace preview requires signed-in access.

## Browser movement and timing

[Previous browser capture](../views/live-c01.mp4) · [Candidate browser capture](../views/live-c02.mp4) · [Matched game-time clip](../views/arrival.mp4) · [C01 frame data](live-c01.json) · [C02 frame data](live-c02.json)

The browser recorder selected Wren and used a normal right-click move to tile (9, 8) at span 7.9 in the default Training scene. Both captures contain 38 submitted frames. At zero-based frame 31 the route ended. The anchor moved .01620 and the displayed root .00943 in both. C01 advanced .12960 radians while C02 advanced .07546. Both reached zero offset by frame 33 and zero gait by frame 34. The last movement is visible against the flag. The matched replay shows a smaller change in the marching pose and no obvious relocation of the full Captain at gameplay zoom. This remains a visual judgment at the tested resolution.

The live recordings preserve wall-clock frame intervals rounded to 1/30 s. Software rendering was severely constrained, with median frame intervals of 1.842 s in C01 and 1.717 s in C02. The engine capped updates at .06 s. These captures show actual input and the normal browser loop but cannot certify smooth real-device playback. The paired clip plays ticks 104–144 at simulation speed with the preceding frame held where captures are two ticks apart. Ticks 116–128 are consecutive. The frame stepper permits inspection through recovery.

## Mixed scene performance

[All medians and counts](performance.txt) · [Desktop samples](desktop.json) · [Touch emulation](mobile.json) · [CPU breakdown](cpu.txt) · [CPU pairs](cpu.json)

Chromium on Linux with SwiftShader. Desktop 1024 × 600, drawing buffer 723 × 600. Touch emulation 844 × 390, buffer 543 × 390. Five Warbands with four Regiment detachments in congestion, movement and combat. A separate Soldier control has eight Regiment detachments. Each phase has three measured pairs with alternating run order after warmup. Other verification processes shared the host. Times below are synchronized frame medians in milliseconds.

|Scene|Calls C01 → C02|Triangles|Batches|Materials|Instance capacity, bytes|Desktop ms|Touch emulation ms|
|---|---:|---:|---:|---:|---:|---:|---:|
|Mixed combat|290 → 250|106126 → 101478|76 → 75|40 → 35|121920 → 109888|6698 → 5171|1557 → 1315|
|Mixed movement|238 → 206|92918 → 88294|65 → 67|32 → 27|95168 → 90432|3580 → 2651|2844 → 1944|
|Soldier combat|190 unchanged|102540|38|27|92224|1673 → 1437|1807 → 1622|
|Soldier movement|124 unchanged|76300|32|20|77632|1876 → 2186|1893 → 1725|

The extra four imported Archers replace procedural submissions. Mixed shadow calls changed from 50 to 43 in combat and 41 to 37 during movement. Geometry buffer bytes changed from 761554 to 595403 and 505090 to 430091 respectively. Instancing and selective shadows remain in use. These are measured buffer allocations, without heap profiling. Movement batches increased by two. Sampled desktop movement submission alone rose from 63.7 to 202 ms, despite the lower synchronized time. No hardware speedup is established.

The separate preparation probe compared 200 state and banner cloth/transform pairs, retaining 40 per phase after warmup. Mixed combat medians were 10.55 → 10.45 ms and movement 14.50 → 15.10 ms. Soldier control combat was 16.40 → 18.55 ms and movement 6.45 → 6.65 ms. Prior preparation variance remains unresolved.

The existing portrait Showcase, mixed-geometry and terrain limits remain open. No physical phone, hardware GPU or WAN tests. Combined enemy aim and frontage remain deferred to the designated integration review. No P02 art, P03 animation, Hero or enemy work, acceptance or production release.

### Additional same-class and respawn check

The [mixed class probe](mixed.json) compared the published frozen C05 and clean C02 builds in two complete spawn cycles. Each cycle had simultaneous Vanguard, Lancer and Archer Regiments alongside their Warbands, the Heavy study and Mira. All 30 Regiment figures matched exactly on slots, headings, motions, geometry fingerprints, part matrices and mounted props through idle, combat, cleanup, order, march and stop. Both cycles started with 55 distinct friendly figures and 275 unique section slots. Post-casualty samples contained 52 figures and 260 slots. All four Wren followers kept the correct head/body fingerprint and two bow pieces in every sample. The state hashes matched in all 12 pairs. This checks a fresh Training repopulation as well as the separate heal drill.

[Gallery checks](gallery.log) passed at 1200 and 390 pixels, including all capture indices, the Wren frame selector, back/next, image decoding, clip metadata and horizontal fit. The browser captures and the synchronized pair are linked above. The public preview gateway may require workspace sign-in. The [repository copy](../README.md) and pinned offline downloads remain available separately.

### Browser reversal and synchronized playback

[Forward order](../views/live-pair.mp4) · [Reversal](../views/redirect-pair.mp4) · [C01 log](redirect-c01.json) · [C02 log](redirect-c02.json) · [Frame indices](pairs.txt)

Each pair shows C01 left and C02 right. A second right click redirected Wren from (9, 8) toward (9, 5) during travel. Both builds reported warband-anchoring, equipped, 100%, stable and speed 1. The new target registered in captured frame 5 in C01 and 8 in C02. Both turned through 180° and reached the new tile with no remaining offset or gait. The turnaround and initial pause are visible. The browser input timing differed, so this clip is qualitative. It starts both runs at their first moving frame and holds the last frame of the shorter run. Use the seeded interrupt replay for equal-tick comparisons. The frame pairs are encoded at .06 seconds per captured frame, matching game time. No motion interpolation was added.

The recovered evidence checkpoint is [a47f3aa102f702f2a563629e8ac653064131050d](https://github.com/dorgesilas/Veilwards/tree/a47f3aa102f702f2a563629e8ac653064131050d). Its direct delivery follow-up adds the browser-order pairs and redirect traces. The standalone HTML and ZIP remain unchanged from the original artifact commit. This is a candidate for owner review only.
