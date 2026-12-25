# P-VIS-03-P02-C04-I01 · Fluid formation investigation

**Stage 1 only · awaiting owner authorization.** Both complaints reproduced in the published C03 Solo. My recommendation is to **let the soldiers keep their current spacing through a turn or short probe, then recover the formation as they travel**. Make a regular array the resting result. Keep the existing simulation, cue authority and safety rules. No movement change, candidate build or release was made.

[Existing C03 Solo](https://raw.githubusercontent.com/dorgesilas/Veilwards/01222dc03c1c30601b71b42be39ecf185eee6054/artifacts/P-VIS-03-P02-C03/Veilwards_P-VIS-03-P02-C03_Organic_Formation_Movement_Solo.html) · [Evidence](https://github.com/dorgesilas/Veilwards/tree/0693734f08eb5dbd139fd3b6aefb3d6d60a849cc/evidence/P-VIS-03-P02-C04-I01) · [Probes and reproduction](https://github.com/dorgesilas/Veilwards/tree/0693734f08eb5dbd139fd3b6aefb3d6d60a849cc/tests/miniature/audit) · [Assignment](https://github.com/dorgesilas/Veilwards/blob/009f9f2640a4439b5be895f7f0c3eff38590b9bc/scrolls/P-VIS-03/P02-C04/INVESTIGATION.md)

**Start with two sequences.** In [the probe](vanguard-jog-detail.jpg), watch the two back figures advance, withdraw and advance again around ticks 55–133. The opponent stays put. In [the diagonal turn](vanguard-march45-detail.jpg), watch the four corners change places around the middle at ticks 28–37 while the banner stays put. A small step on every frame can still add up to an unwanted sweep.

## Reference study

I opened both hash-verified sheets before proposing changes. I inspected all 15 [overview frames](https://github.com/dorgesilas/Veilwards/blob/009f9f2640a4439b5be895f7f0c3eff38590b9bc/scrolls/P-VIS-03/P02-C04/reference/overview.jpg) at 0–42 s every 3 s and all 16 [detail frames](https://github.com/dorgesilas/Veilwards/blob/009f9f2640a4439b5be895f7f0c3eff38590b9bc/scrolls/P-VIS-03/P02-C04/reference/contact-33-40.jpg) at 33–40.5 s every .5 s. Credit to Bad North by Plausible Concept and the creator of the [owner-linked Short](https://youtube.com/shorts/stBp0zIDSIs?is=Z-1mP-JmPI_pc46p). The sheets show a MOAD GAME watermark. I could not verify the channel or play the Short. Both connection attempts returned HTTP 403 and the repository contains stills only.

| Sample time | What is visible | Possible implication | Confidence and limit |
|---|---|---|---|
| 0–12 s | Several small, distinct clusters beside houses and the shore. Different flags are visible above them. A group turns magenta at 9 s. | A readable banner and nearby companions can carry identity. | High for grouping. Highlight and camera changes obscure paths. |
| 15–30 s | Dark figures and hit marks near boats. At 21–24 s the yellow-banner shield group is compact on a narrow shore. At 27–30 s another shore view shows a tight cluster. | A regular shape is useful while waiting. | Medium. Views change and individual continuity is uncertain. |
| 33–34.5 s | Compact body near the landing. Orange highlighting comes and goes. Dark figures appear beside the boats. | Keep readiness readable before contact. | High for the silhouette. No command timing can be recovered. |
| 35–36.5 s | As the camera shifts, blue figures occupy different depths across the shoreline. Some overlap opponents at the left while others remain closer to the yellow flag on the right. | Let the engaged edge spread without pulling everyone into the same row. | Medium. Effects, occlusion and camera movement preclude exact distances. |
| 37–39 s | Contact shifts toward the left point. Fighters span the rocks and open ground, with gaps back to the flag. The flag remains conspicuous. | Permit temporary separation while different members finish. | Medium. Casualties or pursuit could explain some gaps. Individual intent is unknown. |
| 39.5–42 s | At 39.5 s a few figures are still up-left of the pole. At 40 s visible figures are closer together. At 40.5 s the view changes to a compact group on a ledge. | Regrouping can plausibly emerge after action. | Limited. No continuous path across the cut, no proof of required pre-move shape or clean reversal. |

The useful contrast is the duration of readable irregular spacing. C03 repeatedly pulls its back row into a recognizable rectangle during the same engagement. The stills cannot establish a velocity curve, exact attack cadence, reversal algorithm or hidden implementation. All turn claims below concern Veilwards.

## 1 · Why the rear row springs back

The clearest isolation is **jog**. One live dummy at (7,8) or (10,8) and neutral ground orders along z=7. First move to the lane at tick 1, then issue right, center, left, center, right at 66, 81, 88, 105 and 119. These are the first affected ticks. Commands are issued immediately before them. Multiply ticks by .04 for simulation seconds.

![Contact handoffs and measured motion](pull.png)

From tick 65 to 133 (2.60–5.32 s) the center traveled **.02496 tile** sideways and **zero** in depth. Soldier 1 traveled **1.897 tiles** in accumulated local depth for Vanguard and **1.516** for Lancer. Neither had a stroke, planted hold, peer yield or velocity reset in that window. Including the initial approach from tick 51, each had six substantial opposing legs and five sign changes. The orders explain the sideways intent. They do not account for the repeated depth excursion.

| First affected tick | C03 decision | Vanguard 1, relative z | Lancer 1, relative z |
|---|---|---:|---:|
| 66 / 2.64 s | Route starts. All five contacts become 3 and 4 only. | +.140 at 65 → −.396 at 80 | −.053 → −.406 |
| 81 / 3.24 s | Same rounded tile clears the route. All five resume contact. | −.396 → −.112 at 87 | −.406 → −.157 |
| 88 / 3.52 s | New route, same enemy. Rear pair goes home. | −.112 → −.410 at 101 | −.157 → −.404 |
| 105 and 119 / 4.20 and 4.76 s | Repeat the two handoffs. | −.410 → −.019 → −.408 | −.404 → −.079 → −.408 |

**Ranked causes**

1. **Demonstrated primary cause.** [organicContact and organicStep](../../src/experiments/miniature/organic/occupation.part#L3) change who follows an enemy goal when route presence changes. A stationary group gives all five a contact goal. A traveling group usually keeps two. At tick 81 Vanguard 1 keeps station 2 but its goal jumps .396 tile. By tick 87 its distance to the enemy falls from 1.432 to 1.152. It returns to 1.445 at tick 101. This cycle needs neither a new enemy nor a new slot. The scalar speed state can survive a goal reversal while the direction instantly comes from the new error vector. That makes the pull brisk.
2. **Demonstrated amplifier.** Departure, arrival, resolved direction, loss of contact and periodic travel replans can change the projection of homes and the order in which melee goals are claimed. Genuine exits add a different discontinuity. Vanguard edge loses contact at 100, 186 and 268 and regains it at 137, 214 and 311. Lancer stays in range longer, exits at 277 and returns at 301. On Lancer re-entry a goal changes .696 tile in one sample while the largest base step is only .021. This explains why the previous step limit alone was insufficient.
3. **Weaker explanations.** Of 443 timer-driven rank checks only three changed the contact set. Event checks changed it 123 times and cue checks 29 times. All 109 positive-to-zero speed resets coincided with a held stroke. No terrain fallback or rejected correction was logged. These mechanisms can matter elsewhere. They did not cause the isolated soldier's oscillation. Across pocket ticks 72–369, root distance varied .989–1.285 tiles, both roles stayed eligible, and each kept one contact pair through 12 assignments. Reassignment alone does not establish rubber-banding.

[Decision ledger](events.csv) · [Excursions](legs.csv) · [Goal, distance and release diagnostics](diagnostics.log) · [World and local components](motion.csv.gz)

## 2 · What actually rotates

![Stable member tracks in three different turns](paths.png)

[stepMarchRoute](../../src/engine/03_pathfinding_ai_and_combat.part#L937) stops translation while an authoritative hard turn resolves, even when the speed field is still positive. The [C03 assembly](../../tools/build_miniature_organic.py#L31) selects the final bearing for [planning](../../src/engine/04_world_camera_and_rendering.part#L1328) and [nearest assignment](../../src/engine/04_world_camera_and_rendering.part#L2032). During the two diagonal pauses the destination changes **once**. The members then take short paths to the new array. A rotating parent or a station goal spinning each tick is unnecessary to produce the visual result.

The fit below rotates the initial displayed offsets about the squad center to best match the same IDs at the last stationary sample. It includes weapon reach, allows no scale, and reports the fraction of squared displacement explained. It measures the resemblance of the endpoints. The plotted intermediate steps reveal the paths.

| Window | Root angle change V / L | Best offset rotation V / L | Explained V / L | Interpretation |
|---|---:|---:|---:|---|
| Rest diagonal 0–9 | −44.2° / −44.2° | −37.7° / −37.9° | 99.4% / 99.2% | Corners sweep together before the first root step at 10. |
| March diagonal 28–37 | −45.4° / −46.9° | +36.9° / +35.7° | 94.4% / 93.0% | Slots 01234 → 03142. Nearest assignment makes the shape turn opposite the bodies. |
| Rest quarter turn 100–112 | −89.8° / −89.8° | 0° / 0° | 0% / 0% | Small symmetric spacing changes. Facing supplies the shared turn. |
| Combat 74–86 | −89.8° / −89.8° | +1.5° / −3.0° | .1% / .7% | The previously occupied shape separates unevenly. Home pull dominates here. |
| March reverse 38–55 | +179.5° / +179.5° | No positional change | Undefined | Symmetry allows everyone to stand still. Only facing turns. |

![Vanguard reversal](yaw.png)

In both reversals all five advance yaw in the same direction for four ticks, despite zero identical five-way increments. They start on ticks 39–44, finish on 47–49, then wait for translation at 56. In rapid, four orders at 36, 45, 51 and 61 defer translation until 76, a **1.60 s** root pause. The visual layer can avoid staging a collective pivot. Changing when the center can translate would require separate management approval for gameplay and order semantics.

[Angle and fit series](turns.csv) · [Onsets and overlap](analysis.log) · [Raw diagonal trace](vanguard-march45.json.gz)

## 3 · Reproduction and scope

| Test and first affected ticks | Vanguard · RTS / detail | Lancer · RTS / detail |
|---|---|---|
| Lateral jog 66, 81, 88, 105, 119, departure 213 | [RTS](vanguard-jog-RTS.jpg) / [close](vanguard-jog-detail.jpg) | [RTS](lancer-jog-RTS.jpg) / [close](lancer-jog-detail.jpg) |
| Sustained in-range probe 72–369, repeated approach and withdrawal | [RTS](vanguard-pocket-RTS.jpg) / [close](vanguard-pocket-detail.jpg) | [RTS](lancer-pocket-RTS.jpg) / [close](lancer-pocket-detail.jpg) |
| Actual exits and re-entry, first withdrawal 69 | [RTS](vanguard-edge-RTS.jpg) / [close](vanguard-edge-detail.jpg) | [RTS](lancer-edge-RTS.jpg) / [close](lancer-edge-detail.jpg) |
| Diagonal from march 29 | [RTS](vanguard-march45-RTS.jpg) / [close](vanguard-march45-detail.jpg) | [RTS](lancer-march45-RTS.jpg) / [close](lancer-march45-detail.jpg) |
| Symmetric reversal 39 | [RTS](vanguard-reverse-RTS.jpg) / [close](vanguard-reverse-detail.jpg) | [RTS](lancer-reverse-RTS.jpg) / [close](lancer-reverse-detail.jpg) |
| Turn from asymmetric combat 75, reissue 91, 100, 116, 131 | [RTS](vanguard-combat-RTS.jpg) / [close](vanguard-combat-detail.jpg) | [RTS](lancer-combat-RTS.jpg) / [close](lancer-combat-detail.jpg) |

I reviewed the unmodified real-time Training page at default RTS span 16.6 through ordered pointer-driven screenshots for [Vanguard](live-Vanguard.png) and [Spearman](live-Spearman.png). The group tightens and opens near the dummy and visibly waits through direction changes. These samples are too sparse to attribute a particular change to a tick. [Setup](live-setup.png) and [live log](live.log) show the independently selected roles and calibration. At this zoom a tile-center click can select the opponent. The [first controlled attempt](center-pick.log) issued a manual target order instead of ground movement. I retained that failure and picked verified ground pixels within the same tiles. [Mouse and emulated portrait touch](manual.log) matched all six checkpoints per role for root position, heading, hit count and every member's offset, heading, swing and station. Reset cleared enemies and action cache and restored ten members.

The [54-case matrix](cases.csv) includes both roles for 27 schedules. Small reissue changes the heading by 16.5° without a hard pause. The named shallow destination actually produces a 54–57° first turn. Other controls cover rest and moving 90°/180°, interrupted turns, stop, passing, varying departure phases, repeated commands, Ridge with damage, choke, allied proximity, changing marked targets and defeat. Full health gives just Vanguard Alpha and Lancer Alpha, five each, distinct IDs and two independent banners. No Bravo. Each case ended without travel, residual offset or stride. Worst horizontal leash 1.2074 tiles, minimum same-group separation .23447, maximum rendered step .138 and zero blocked body samples. The tight .141 **between** groups remains a separate concern. These results cover sampled points, not every mesh or terrain interaction.

**Moving attacks are an important constraint.** Of 97 real actions, two killed their target. Of 95 with surviving targets, 62 coincided with actual root displacement. 93 had a matching strong stroke, including 60 of those 62. The C03 measure requires the same cue time and target, swing above .8 and spear readiness above .95. Genuine rear hits in late at ticks 89 and 78 left the two members independently recovering to within .01 tile by 120/123 and 113/114 respectively. Peak catch-up was about 2.5 tiles/s. Preserve this behavior.

Two new boundary cases explain missing visuals. In [Vanguard inside](vanguard-inside.json.gz) at 418 and [Lancer feint](lancer-feint.json.gz) at 228 the hits happened at distances 1.41376 and 1.88064. One tick later the distances were 1.46016 and 1.93168, outside the allowed 1.451 and 1.901. C03 armed both members but the positive-progress test had not started a stroke. Both canceled correctly on lost eligibility. This does not invalidate the prior 32/32 on a narrower sample. Test immediate target-facing acknowledgement on the genuine cue if safe. Never backfill a swing after validity is lost.

## 4 · Recommended Stage 2 design B, pending approval

**One movement rule, with an optional contact position and a resting destination.** Keep each member's displayed position and signed local velocity. Carry actual root displacement once. Apply the smallest safe correction needed to stay together, keep a useful combat position or return to rest. Preserve the existing short attack reach as a separately measured visual offset. Avoid feeding that reach into the next translation.

| Situation | Authoritative behavior retained | Proposed viewer behavior |
|---|---|---|
| Move or reissue | Same route, center, speed, turn and arrival | Keep the current shape. Face actual individual travel. Allow irregular spacing inside a soft cohesion band. During sustained travel remove drift slowly, with bounded vector acceleration and no overshoot. |
| Hard turn | Center remains still as required | No heading-triggered rematch, no projected array to chase. Brake residual corrections. Preserve stance where there is no useful step. Turn locally as travel becomes possible, without forcing all five to complete yaw before movement. |
| Same eligible target | Same ID, range and real actions | Keep safe enemy-side positions across a short stop or route change. Separate who can show a strike from who has to move. Keep the two nearby representatives when possible. Let others retain current depth unless safety or cohesion requires movement. |
| Retreat, exit, change, death | Simulator alone authorizes a strike | Free members go with the root. Keep finite committed holds and safe catch-up. Immediately clear permission for new attacks on range loss. Ease away from the old spacing without continuing to track the enemy. New target or death invalidates old claims. Reset discards all history. |
| Sustained quiet or roster change | No order delay | Once settled outside contact, assign nearest compatible resting slots once from displayed positions. Close remaining distance slowly and stop. Preserve surviving identities on casualty. A new command interrupts settling immediately. |

**Initial test values, subject to owner viewing.** Ignore ordinary slot error inside about .10 tile during travel, close to the .099 quarter-turn station adjustment. Start testing a .40–.60 s quiet period before restoring the resting array. This spans the observed 7–14 tick false stops. During motion, try roughly .15–.25 tile/s for optional drift correction, so a .4-tile error can fade over about 1.6–2.7 s. These values never gate an order, combat permission, safety response or committed catch-up. Keep clearance and the existing 1.29 hold cutoff, 1.35 ordinary correction bound and 1.45 hard leash. In a choke, yield or plant locally and postpone the optional correction. Use elapsed simulation time, cap each correction by remaining distance and avoid advancing on duplicate render times.

**Smallest surface.** In a future isolated lab builder and viewer fragment, replace the C03 per-heading assignment trigger, all-five versus two contact switch, scalar goal chase and slot-timed yaw sweep. Reuse the cached members, existing target query, real cue sequencer, safe lanes, weapon and terrain checks, separation, assignment solver, gait, banner and render batches. Replan an occupation when its target or safety actually changes. This supersedes the visual turn-time assignment requirement in AN-R09. Retain its nearest compatible bijection for genuine settlement and membership events. No new pathfinder, flock simulation, random delays, gameplay actors or navigation queries.

**Proposed acceptance gate**

- Repeat the same 54 cases and matched normal/close views at 20 and 40 ms, then irregular frame intervals. Compare input outcomes, routes, turns, IDs, timers, HP, hit records and damage with C03 at the same clock. Check every valid cue, both boundary cases, reset/death and no invented, duplicate or late strikes.
- In jog, seek at most one substantial depth reversal per unengaged rear member across 51–134, versus five for ID 1. Require a clear reduction in total local travel. Keep the stable pair through pocket when safe. Verify true exits release without a home-and-back cycle. Review commanded turns, holds, yields and reach separately.
- In the open diagonals, aim for less than .10 tile RMS pre-translation station travel versus about .30 now. Inspect signed rotation fit and yaw overlap together. A motionless member can pass. Reject a visible five-person windup, sliding or post-turn snap even if mathematical checks pass.
- Keep 1.45 leash, existing .19 within-group floor, terrain and peer safety. Check the .141 allied pass separately. Preserve spear clearance and grip, blade edge, individual alternating short steps, no body wobble, independent smooth flag, silhouettes, colors, toggles, health, counts and touch controls. Verify reformation after travel, including interrupted recovery.
- Count allocation events and planning calls against these 366 assignments and 607 plans, including initial placements. Seek fewer unnecessary calls and no geometry increase. Repeat paired five/ten-figure and 200-station costs. The prior [.270 → .335 ms CPU result](../P-VIS-03-P02-C03/controller.log) and noisy GPU timings remain open risks. No new performance claim here.

## 5 · Verification record and boundary

The clean audit branch `experiment/p-vis-03-p02-c04-i01-fluid-audit` began at 5d4ac5e2173ba2e5ab71c28df6055b56a4e0fb9f. [Identity checks](check.log) cover implementation a003db759a10b2cf6a07015bd6d6ea122701a697, artifact 01222dc03c1c30601b71b42be39ecf185eee6054 and shared C03 src 92c9d78b777f73eb5e015424331eaf528b52601f. Shared engine 637ba67b4e661681a80891a4956c9a92c4e7f53a and infantry 4c5b19ca58414ba68aa473d036081b85669ccad7 match 599dfb95df4176e5a1529eaa05e3831b18d1af09. Protocol 438 / Wire v10 unchanged. [In-memory clean rebuild](build.log), tracked file and fresh pinned download matched at 2,596,118 bytes, SHA-256 `08d2c0e9ba5b497d217d8fca8edccd76ca0d4ab63dbef363cef7046c93a405d0`.

Source landmarks in the [pinned HTML](../../artifacts/P-VIS-03-P02-C03/Veilwards_P-VIS-03-P02-C03_Organic_Formation_Movement_Solo.html) are 3479 and 4765 for [movement and ordinary action](../../src/engine/03_pathfinding_ai_and_combat.part#L2223), 9655 and 9776 for occupation and sequence, 10135–10259 for organic behavior, 10397–10468 for events and dispatch, 10533 for matching, 24389–24442 for banner, separation, spear readiness and body sampling. The ordinary threshold and priority belong to the simulator. See the [tactical contract](../../docs/contracts/ADVANCED_CONTROLS_PHASE2_v443.md) and [cadence](../../docs/contracts/combat-foundations-ii.md#batch-2e--ordinary-attack-cadence).

[Exact commands and field definitions](../../tests/miniature/audit/README.md) · [Primary run](record.log) · [Sustained contacts](pocket.log) · [Small and 90° controls](small.log) · [Capture counts](frames.log) · [Checksums](SHA256SUMS)

Chromium 156, Playwright offline set_content and SwiftShader. Each fixed-step case ran twice, first with the existing C03 trace and then with read-only decision markers inserted in browser memory. All common fields matched exactly across 16,237 ticks, including simulator state, submitted member and weapon matrices, flag, gait and cues. Eighteen inherited cases also matched the published C03 traces exactly. The 828 labeled game frames rechecked root and body matrices against their ticks. Camera follows the center for these strips. Real-time pages used the original HTML and fixed camera. Those screenshot intervals stretched to seconds on this machine. The real-time sequences establish appearance and controls only. Direct file navigation, physical phones, network sessions and full production regressions were outside this investigation.

All final recording, input, analysis, plotting, verification, frame and rebuild commands exited 0. The first tile-center input comparison exited 1 as explained above. The external Short request failed with curl 56. No runtime, builder, fixture, prior evidence or artifact edits. Only new audit probes and evidence were added.

**Owner decision requested.** Please authorize Stage 2 for the viewer-only fluid approach above, including deferring turn-time matching. If immediate center translation during a hard turn is essential, that needs a separate gameplay decision. Stage 1 stops here.
