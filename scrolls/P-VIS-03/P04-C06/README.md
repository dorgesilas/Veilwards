# P-VIS-03 / P04-C06 — Dueling footwork

**Recipient** · GPT2 in the existing Silas implementation room. On the owner's execution prompt, implement and verify an isolated Training Solo candidate for review. Follow AGENTS.md, DEV-EFF-01 and applicable P-VIS and ANIM contracts.

## What the owner wants to see

Watch a single fighter through consecutive attacks at normal speed. After recovering, they keep guard, move one foot sideways to find an angle, transfer their weight and gather the other foot. Sometimes they stay there. Sometimes they settle visibly, then take a separate step back to where that maneuver began. A fighter can go either way. Two steps is the absolute maximum for one maneuver. Avoid running, retreating, gliding, restless shuffling and springing back.

The owner’s 09:24 bow recording shows why speed and distance still need work. The 09:25 melee recording illustrates uneven participation in a packed group. Recreate these views with Wren against one target and adjacent sword and spear Warbands against two. Record the actual settings for your captures. The recordings are visual references only.

## Reproduce the reviewed source first

Use **dorgesilas/Veilwards**. Branch `experiment/p-vis-03-p04-c06` from the revised C05 **playable** below. Keep the documentation and receipt commits separate from implementation ancestry. Verify and resume existing C06 work if interrupted. Preserve all earlier candidates, builders and evidence.

| C05 revision | Commit | Tree |
|---|---|---|
| Executable | `22cb9a47096cb6c167906fd55b4ab5f912b0a692` | `f9003bec3553ccdc528375d2f69b9974f613db02` |
| Playable | `429bdc49f92152514efd1a73ef1b8781021a619a` | `8b6ecbb98b6706f1287c18556b3785ec86acf964` |

Read the [C05 assignment](https://github.com/dorgesilas/Veilwards/tree/c68230cb8ada4adec16abed3d4c92805aca198df/scrolls/P-VIS-03/P04-C05) and [revised C05 receipt](https://github.com/dorgesilas/Veilwards/blob/2782c09b0abf7769875d99e164939162e946b0e0/evidence/P-VIS-03-P04-C05/README.md). CF-01 through CF-24 continue wherever unchanged below. Verify ancestry, trees and the clean executable archive outside Git using the receipt's source stamp, Three preparation and `tools/build_refinement.py`. Resolve any mismatch before editing. Compare byte for byte to the pinned playable's `artifacts/P-VIS-03-P04-C05/Veilwards_P-VIS-03-P04-C05_Combat_Footwork_Refinement_Solo.html`. Expect build ID `P-VIS-03-P04-C05`, 2,720,953 bytes and SHA-256 `66e9d551a1dbe35ecb927ff9035a485a51d2fcc7373b8c0998782cfde33a8ee2`.

## Owner decisions

| Decision | Required behavior |
|---|---|
| CF-25 | Each ordinary uninterrupted step takes **1.20 seconds** of advancing visual time, independent of role, distance and walk speed. This replaces the 35% travel rule. |
| CF-26 | Select **50% single** and **50% out and back** per attempted maneuver. A single keeps the new legal station. The double consists of one outward sidestep and one return within the same opportunity. No second attack is required to trigger the return. |
| CF-27 | Only after a complete outward step on a double, plant for **0.40–0.60 seconds**. Sample once. Keep guard alive with no traveling gait or displacement. Then try the return once. |
| CF-28 | Request **0.12–0.18 tile** per initiating step. Enforce a **0.25 tile maximum displacement** from the stable pre-footwork combat station throughout the engagement, including passive shifts and successive maneuvers. Bias toward the inside as space runs out. |
| CF-29 | Both melee and bows step on a short left or right circular arc around their own opponent, preserving engagement radius. This supersedes C05's direction mix. The return reverses the arc. |
| CF-30 | Keep **100%** attempt probability as the adjustable stress default. Eligibility and safety still apply. |
| CF-31 | Retain small, coordinated same-unit yielding on the outward step. Three figures total including the initiator. Keep independent disjoint chains, individual attack protection and the 0.5 s passive cooldown. |
| CF-32 | If the return is obstructed, skip it and hold the current legal station. No pushing on return, alternate destination, second attempt or deferred return. |
| CF-33 | Each moving figure faces its own opponent. Keep the initiator focused throughout both steps and the planted pause. Restore normal awareness outside the maneuver. Actual attack facing always takes priority. |
| CF-34 | **Trial B** · Try a distinct lateral lead-foot step, visible weight transfer and trailing-foot gather. Mirror the lead foot on return. Use existing procedural legs for ordinary infantry and captains. Demonstrate feasibility and identify any unsupported cases. |

## Timing is the first technical question

Trace `src/experiments/miniature/refine/chain.part`, `controls.part`, the inherited station logic, builder substitutions and `tests/miniature/refine`. C05 ties travel duration to distance and walking rate. Its receipt shows Wren yielding in 0.20 s and two spear chains lasting about 0.24 and 0.28 s. This explains how the old speed control could work and still look hurried.

Before tuning any visuals, measure recovery-to-next-preparation windows with ordinary attacks for each role. An uninterrupted return starts **1.60–1.80 s** after the outgoing step starts and finishes at **2.80–3.00 s**. Some C05 attack cycles are about two seconds including the attack itself. A 50/50 choice can therefore produce very few complete returns. Show how often the window exists, how many doubles reach each phase and what interrupted the rest.

Preserve the individual attack schedule. Never delay, suppress or advance attacks, alter readiness, hide an attack, compress normal steps, preselect only long windows, carry unused motion across an attack or manufacture idle time in the playable. If natural returns are rare or absent, report that prominently. Show a full double separately in a directed long-window harness. Leave any change to cadence or the approved timing for owner review.

## Implementation boundaries

### One opportunity and one movement owner

- Keep the existing Training Solo and local ownership gates. Eligible friendly sword, spear and bow infantry include the applicable captains and followers. Exclude Mira and all healers, mounted figures, enemies, lone heroes, backups and banners from initiating or yielding. Other detachments are obstacles even when they share an owner, regiment, type or selection.
- Use the existing per-member action identity and deterministic viewer-local samples. One real fired and recovered individual action supplies at most one opportunity. Kael's two jabs are one string. A cancelled preparation, unlaunched shot, passive yield, idle scan, global tick or redraw cannot trigger one. Consume a conflicting opportunity once. No gameplay RNG, queued retries or chance rerolls.
- Separate outgoing, planted pause and returning phases. Only the initiator owns the latter two. Release passive participants and outgoing reservations when their travel ends. Keep the initiator busy through the pause, with only its occupied space protected. Do not reserve the origin or a return corridor in advance. At departure for the return, validate the entire reverse path from the actual station. A blocked return ends the maneuver there.
- Reuse the existing visual controller and combat offsets. Advance by elapsed visual time, carry legitimate fractional frame time across boundaries and handle pause, redraw and variable frame times without double travel. Never reseed the pose or double-apply ordinary gait at a phase change. Distinguish a deliberate second step from the existing regroup or lost-target path.

### Keep the step small and the line intact

- Keep separate references for the stable station used by the 0.25 cap and the current maneuver's starting point used by its return. The cap measures displacement, not total path length. A sequence of singles or passive pushes must never walk the reference across the field. A genuine new combat station after ordinary movement can establish a new reference. Document the reset conditions. A glance, new attack or completed step cannot reset it.
- Use the member’s displayed ground position and the selected opponent as the initial pivot. Use arc length for requested travel. A fixed pivot for that short path is the suggested implementation. Track the live opponent for facing and recheck actual reach. Never let a moving target drag the member, rotate a reservation by scanning or turn footwork into a chase. End unsafe motion at the last safe point. Handle target loss through existing ordinary behavior.
- Draw either side when space is symmetric. Apply the inward bias before selecting the side. Keep one direction and one distance per attempt. As a proposed safeguard for this trial, a shortened initiating plan must still satisfy the chosen minimum. Reject it if only a tiny shuffle is possible. Passive clearance and interrupted travel may be shorter. Report these separately. Keep existing sector, terrain, ridge, range, individual occupation and unit envelope constraints wherever they are tighter.
- C05 assumes parallel straight paths in propagation and relative clearance. Validate the actual curved sweep including intermediate positions, simultaneous motion, static and moving claims, captain and follower sizes, melee extension, bow clearance and other units. Bound the cost and report the error margin of any approximation. A clear endpoint or straight chord alone is insufficient.
- Plan against one snapshot. Use the smallest safe yielding displacement for the nearest same-unit blocker and propagate only the remaining need to one more. Keep passive travel coordinated with the outward step and retain each passive figure's own valid station afterward. Never recruit outside that exact unit, move a fourth figure or pull neighbors back on return. No extra rolls. Resolve competing reservations deterministically. Reject failed plans atomically. Recheck during travel before committing any displacement. No broad claim bypass or clearance reduction to increase starts.

### Protect attacks and player orders

- Sample every participant's phase before moving anyone. An idle guard or genuine post-contact recovery can yield. Protect preparation through contact, bow draw through release and both peaks of a double jab. Retain recipient-facing through recovery. Keep individual shot range, release origin, contact timing, attack cues and valid targets intact. A yielding member keeps its own cue and facing. Start its 0.5 s passive-only cooldown when actual passive travel ends, including a partial movement. A stationary rejection earns none.
- On preparation plant immediately, even mid-step or in a fast finish. Cancel pending footwork. Stop dependent links safely without blocking other disjoint chains. No snap to either endpoint. A new attack supersedes the cosmetic look direction immediately. Trace the actual rendered body, hands and weapon as well as the stored target. Do not smooth over competing orientation writers.
- Preserve C05 command semantics. An accepted Move, Reverse, Retreat or Attack can finish only a safe remainder of the currently traveling step at the inherited 2× ordinary walking rate. Drop all pending phases immediately. During a planted pause hand control straight back. Stop plants immediately. Preserve rejection and queued-order behavior. Never hold a command to finish a second step. Test these handoffs in both directions. Preserve instant pivots, normal chase, march, arrival and regroup without snapping.
- Release state on cancellation, death, replacement, slot reuse, reset, changed formation, invalid targets or departure. No stale claims, anchors, pose flags or cooldowns. A figure that has planted after interruption must not resume a leftover step.

### Make the feet tell the story

Trace the actual follower and captain leg transforms, short-stride adjustments and stance overrides. Drive one readable lead, weight shift and gather from step progress. Keep the support boot grounded through weight transfer and both feet planted in the pause. A return carries its own second weight transfer. Keep the ready weapon, avoid whole-body bounce and prevent tiny passive yields from looking like lunges. Check left and right leads, slope contact, interruptions and clean blends into attack or march. Measure world-space boot drift during intended support and distinguish normal pose motion from sliding.

Use existing geometry, joints, batches and pools. No new skeleton, physics, per-frame mesh allocation or full gait rewrite. If the existing rig limits the trial, demonstrate the specific failure and clearly label any limited fallback for review. Do not present slowed walking as a successful CF-34 trial. Preserve the outstanding captain twitch and Wren arm or bow silhouette investigations as separate issues. Report any new regression introduced here.

### Live controls in the same viewer

Retain the C05 panel. The proposed UI adaptation replaces relative speed with **seconds per step**. Keep probability, minimum and maximum distance, numerical units and a local reset to 100%, 1.20 s, 0.12 and 0.18 tile. Document the trial duration range. Allow equal distance endpoints, keep them ordered and prevent requests over 0.25. This panel never relaxes the fixed displacement cap. Snapshot settings at selection for the full maneuver. Ordinary reset and battle controls keep their existing meanings. Test keyboard, mouse, touch and narrow viewports.

## Evidence for owner review

1. **Normal play first.** Repeat the matched C05 Warband and ordinary regiment fixtures with the same identities, orders, camera, roster and timings. Separate the shipped Warband Training Solo from the regiment harness. Include Wren against one target, adjacent melee Warbands against two, sustained 45 s pair and crowded shield runs, open flanks and back ranks. The revised C05 receipt reports 124 melee starts without recruitment and 138 with it. The packed Warband shield case had zero across 89 sword and 45 spear opportunities. Trace the first actual blocker and rejection breakdown there. Explain any persistent zero or regression. Never weaken spacing for a favorable count.
2. **Count motion honestly.** Report by role, captain/follower, slot and scenario. Include eligible completions, attempts, single/double selections before validation, reservations, measured outgoing starts and completions, pauses, return starts and completions, skips, interrupts by phase and cause, open records at cutoff, passive moves and chain sizes. Separate actual travel from zero-distance reservations. Compare 0%, 40% and 100%, with and without recruitment at 100%. Verify the 50/50 sampling over enough independent stable keys. Report actual elapsed times, arc distances, peak displacement from the fixed station, radial error, minimum clearance, drift, idle windows and command latency. Show timelines for named members.
3. **Directed checks.** Show an uninterrupted single holding its endpoint, both directions of a full double with a measurable planted interval, and an occupied origin during the pause. Verify a late moving blocker stops the return safely. Exercise repeated same-side steps and passive shifts at the cap, crossing arcs, tight terrain, three links, fourth-link rejection, simultaneous disjoint chains, protected neighbors, same-type adjacent units, targets moving or dying, replacement and reset. Run accepted, rejected and queued orders, Stop and new preparation during each phase. Include the extreme panel settings and same-time redraws. Check 20 Hz, 40 Hz and irregular time steps. Report tolerances and timing differences.
4. **Visual proof.** Supply labeled C05/C06 normal-speed clips at RTS and close zoom with member IDs and timestamps. Include natural bow and melee movement, a passive yield, both planted attacks and an interrupted step. Include a close view of distinct lead and gather on both legs of a double, a blocked return and the crowded case even if nobody moves. Label directed scenes, harnesses and software renders. Compare facing reversals, hand or weapon twitch and boot sliding by phase. No forced demonstration may stand in for normal-play frequency.
5. **Regression and cost.** Compare matched C05 and C06 commands, roots, paths, gameplay RNG, recipients, readiness, attack and launch times, healing and damage. Account for any gained, lost or delayed action. Exercise the actual offline HTML in desktop and emulated mobile portrait and landscape using mouse and touch. Repeat relevant individual animation, movement, Batch 1, Training isolation, scoped gameplay and benchmark checks. Report inherited RES-01, readiness, contact and ridge limitations separately. Keep original tests intact and explain superseded expectations. Distinguish headless, browser, software, physical device and network coverage.
6. **Performance.** Compare 200-infantry idle, firing and congested workloads with zero and six static mounted pairs, including 100% stress. Report median and p95 viewer CPU, allocations, calls, triangles, pool occupancy, drops, path requests and worst bounded sweep work. Check the existing 80/80 wrist pool. Preserve instancing, batching and shadow choices. No new authoritative collision, simulation entities, navigation work or network state.

## Delivery and stop point

This assignment covers viewer-local cosmetic motion in isolated Training Solo only. No gameplay pushes, balance changes, CORE work, production or campaign edits, enemy or mounted animation changes, unrelated model fixes, merge or release.

Publish a uniquely stamped `P-VIS-03-P04-C06` on the experiment branch. Preserve incremental commits and recovery instructions.

- `artifacts/P-VIS-03-P04-C06/Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html`
- `evidence/P-VIS-03-P04-C06/README.md` with owner route, settings, playable and footage links, phase counts, measured trade-offs, limitations, exact test and reproduction commands.

Record executable and playable commits and trees, receipt commit, source stamp, byte count and SHA-256. Compare the tested file, clean stamped rebuild and independently retrieved remote artifact byte for byte. Return pinned HTML and evidence links, the natural double completion rate and the remaining crowded melee constraint. State missing coverage and any unresolved trial behavior. Stop for owner review. Final tuning, acceptance, freeze and integration remain open.
