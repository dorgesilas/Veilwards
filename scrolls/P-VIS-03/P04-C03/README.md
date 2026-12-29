# P-VIS-03 / P04-C03 — Compact captain poses and between-strike facing

GPT2, existing Silas implementation room. Scope is isolated Training Solo visual correction for owner review. Follow repository README, AGENTS.md, DEV-EFF-01 and applicable visual contracts. C02 is the reviewed starting point. Owner likes Kael’s articulation. Bran, Wren and Mira need a silhouette correction. Investigate the repeated look-away independently and change visual facing only for a demonstrated breach of the committed-action rule.

## 0. Reproduce the reviewed build

In dorgesilas/Veilwards create experiment/p-vis-03-p04-c03 at the **C02 playable delivery**. This brief’s branch is documentation only. Do not start from main, a floating tip, the receipt, or superseded da81182.

| C02 identity | Commit | Tree |
|---|---|---|
| Executable | 78b3ca5894d66e8163e6584ad37c5805d26f133e | 0a9b72389681a1f88755f45f7fda79aee51e8e96 |
| Playable | a57161365454bff784b99f372808516bf1a0913e | 4b2786a5729fa3d7e4c9259284bde1055e669d87 |

Read the [C02 receipt and reproduction commands](https://github.com/dorgesilas/Veilwards/blob/49400d04a68b5fcae1155872999cff305d4403d8/evidence/P-VIS-03-P04-C02/README.md) and [C02 contract](https://github.com/dorgesilas/Veilwards/tree/75d2e4c5a848640744edc968b508394411014581/scrolls/P-VIS-03/P04-C02). Fetch evidence separately. Verify trees and ancestry. Rebuild the stamped executable from a clean archive outside Git using the receipt preparation and tools/build_captain_facing.py. Compare bytes with the pinned playable’s artifacts/P-VIS-03-P04-C02/Veilwards_P-VIS-03-P04-C02_Captain_Facing_Mounted_Solo.html. Expect 2,701,310 bytes and SHA-256 7759809fcb3c7ddf264b7363b4c52fbf5bafc47138b094675b57b4b8532661da. Resolve any mismatch before editing. Preserve older builders and artifacts. C01 delivery f0ee47a67f13d152adba987fe3befdf04c5315dd and C10 delivery e5426442efa96120b810498126611b2d6eb2ab72 are regression references.

## 1. Author the pose before fitting the arm

The owner’s close-ups show Wren’s pronounced angular elbow triangle with the vertical bow at rest and during draw, Bran’s upper arms spreading sideways from the coat toward sword and shield, and Mira’s raised wand paired with an awkward outward bend on the free side. Inspect rest, movement, action and return. The desired read is a small stylized figure with an intentional gesture. Keep the exaggerated hands and current body proportions.

Inspect src/experiments/miniature/correction/arms.part and its callers. C02 replaces the supplied elbow with a midpoint plus projected pole, using two .094 coat-unit links. Shortening socket-to-hand distance can increase the bend offset. Check actual output against authored elbows, socket and grip through the cycle. Capture C02 first. Establish pleasing hand paths and elbow silhouettes at key phases, then fit the existing two segments. Prefer compact downward bends near the coat, with elbows rising or opening only when the role needs it. Allow the shoulder to rotate around the front/side and disappear into matching cloth. Keep the hand visible in front or beside the body, with no through-body shortcut, crossed arms, exposed gaps, pole flips or detached grips. Preserve cuff, palm and cloth treatment.

Use mild bounded shortening or length variation where needed for these three roles. Document bounds in coat units before scoring, report achieved extrema and changes between frames, and keep reach bounded. Avoid stretching for weapon reach, collapsing segments, hiding hands, shrinking the whole character or adding temporal smoothing. Keep existing shared infrastructure. No general rig rewrite.

- **Bran** — Close sword guard and shield with elbows down. Keep the shield readable and blade clear. Preserve the downward cut and separate thrust on different attack ticks, including leg work and recovery. No broad sideways sweep.
- **Wren** — Relax the arms beside the coat at carry. Keep the longbow upright, its grip attached and the drawing hand tracking the nock through draw and release. Allow a purposeful draw elbow. Check the complete bow arc against head, hood/hair, hand, string, coat and terrain through transitions. Recheck the C02 .120 bow grip and measured wood/string/ground margins (.00667/.01417 coat units and .01313 tile respectively) with the same geometry and sample definitions. Report minima and investigate any loss. No head strike or ground clipping.
- **Mira** — Relax the free arm near her side. The wand hand rises forward and slightly outward so the silhouette reads. Keep wand, grip and outgoing staggered streak origin together. Preserve the existing cast, return and friendly focus rules.
- **Kael** — Freeze his local articulation. Preserve shoulder travel, shaft slide, .060 grip spacing, heavy stab and later two quick jabs. Use matched inputs and compare chest-local sockets, elbows, wrists, shaft and leg transforms through all phases. A world yaw correction must leave this pose intact. Do not copy his spear pose onto other roles.

Keep ordinary troops’ arm art unchanged. Check the actual submitted geometry at close range and regular RTS zoom, front, profile and oblique, including reverse side. Compare synchronized C02/C03 rest, march, anticipation, peak, release, follow-through, recovery and interrupts. Measure lateral elbow protrusion relative to coat width and elbow height relative to shoulder by phase and side, including worst frames and duration. Show the change at the same grip/phase where possible. No improvement by camera selection. Include normal-speed footage and paired sheets. A numerical pass alone cannot approve the silhouette.

Retain C02’s original fixed-link check as a historical control and report its result separately. C02 sampled 2,790 poses per role. Repeat equivalent coverage. Only the three changed poses may supersede strict equal-length expectations with explicit bounded pose checks. Preserve Kael’s tolerance, all unrelated clearance, grip, continuity and regression checks. Do not increase epsilon to manufacture a pass.

## 2. Trace the soldier who looks away

Owner recording 20261229-1735-10.2550485.mp4, 4.7 s at 30 fps. The private clip is described here so work can proceed without attachments. Recreate stationary Bran with two red training targets on opposite sides. Watch the **lower/front-right sword follower** nearest the camera. Bran remains oriented left. Follow the same member throughout, keeping the other followers as controls.

| Approximate time | Visible sword direction |
|---|---|
| 0.0 | left |
| 0.5–1.0 | right |
| 1.5–2.0 | turns back, left by 2.0 |
| 2.5–3.0 | right again |
| 3.5–4.0 | returns left |
| 4.5 | right again |

These are screen observations. A sword held out at guard does not prove an active strike, and the clip cannot identify internal target IDs. Reproduce natural repeated attacks against A with B available for awareness, then mirror the setup and compare one-target, genuine alternating orders, congested contact and mixed regiment controls. Record positions, seed, commands, member IDs and exact replay steps. Start with the actual C02 playable. Keep instrumented replays separate.

Trace src/experiments/miniature/correction/facing.part, its callers, final rendering and tests/miniature/correction/trace.js. Check follower response versus gesture.swing/strokeCue, captain beat and residual load/extend gates, ranged pending/draw and support cues. Inspect actionFacing, the base heading updated in parallel, joinScan, pivot, guard/gait and final draw order. These are leads. Do not assume the captain’s gate explains a follower.

For each reversal log frame/time/dt, member, order, action and scan target IDs and bearings, target validity, cue age and phase, response/gesture, last bearing, base m.heading, p.yaw, faceReason, joinScan, final displayed body/head and weapon directions. Compare the last active frame, first free frame and next wind-up to actual submitted hand and weapon motion relative to that member’s neutral guard. Use an independent rendered-phase check rather than asserting the same predicate used by the lock. Identify which writer wins and why. Check for a one-frame gap, premature completion, a queued scan surfacing on release, real retarget or valid idle. Test 20/40 Hz and irregular frame steps across repeated cycles.

- During committed wind-up, strike, follow-through and visible recovery, keep the individual facing the action recipient. Preserve existing invalidation, cancellation and command interruption behavior. If a scan overrides an active gesture or the lock releases early, correct the proven visual ownership error at its source and show failing-before/passing-after traces.
- Once genuinely idle, preserve lively independent scanning. No permanent target lock, arbitrary grace timer, smoothing, squad pivot or forced captain alignment. If the whole A–B–A turn is legal idle, report the measured idle window and show the footage. Leave any new between-attacks preference to the owner. If inconclusive, report that explicitly.
- Check captain and follower, ordinary Vanguard and Lancers, archers and Mira’s support actions wherever the path is shared. Preserve instant movement from rest, March/Stop, retarget, loss of target, C09 movement, C10 twitch recovery and no-snap regroup. Compare identical-input movement and gameplay traces. Keep action timing, range, targeting, healing, damage, projectiles and destinations unchanged.

## 3. Isolation, verification and delivery

C03 now takes this correction pass. Mounted animation moves to a later decision. Carry the C02 static mounted preview unchanged, with acceptance still open. No CORE REG-MEMBER-01, production, multiplayer authority, networking, simulation, balance, pathfinding, new units, merge or release. Preserve batching, geometry reuse and selection. No raw owner media in the repository.

Run the C02 relevant regression and containment checks with exact counts, including individual animation, Batch 1, Training containment, RES-01 scope and benchmarks. Compare inherited exceptions separately (1095/1096 and scoped 29/31 where applicable, Spearman 570 vs 450 ms, Kael contact lag and ridge boots). Do not silently waive new failures. Exercise the actual offline Solo in a browser, desktop and portrait/landscape mobile viewports, touch selection, camera, 1–4 and static preview controls. Retain paired preview coverage, no simulation leakage and pool checks including wrists at 80/80. Match 200 infantry alone and with six static pairs against C02. Report median/p95 CPU, calls, triangles, pool high-water and allocations. Label software rendering, emulation, hardware and untested conditions accurately.

Deliver on the isolated experiment branch with a unique P-VIS-03-P04-C03 build ID.

- artifacts/P-VIS-03-P04-C03/Veilwards_P-VIS-03-P04-C03_Compact_Poses_Solo.html
- evidence/P-VIS-03-P04-C03/README.md with linked before/after sheets, normal-speed clips, trace excerpts, test commands, results, limits, replay instructions and a short owner checklist.

Record the executable and delivery commit/tree pairs, receipt commit, byte count and SHA-256. Rebuild cleanly with the correct source stamp. Fetch from the remote independently and verify published HTML, tested bytes and clean rebuild agree. Provide pinned playable and evidence links. Report each pose, Kael parity, facing diagnosis and any remaining policy decision separately. Proceed with independent pose work if facing is unresolved. Stop for owner review.
