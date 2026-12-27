# VEILWARDS — P-VIS-03-P02-C06
## Staggered Turning Preparation — Codex implementation assignment

**Date:** 26 December 2026  
**Issuer:** Player Visual III department, following owner approval  
**Recipient:** Existing MERC-2 Codex room  
**Authority:** Isolated, viewer-local visual experiment for Training Solo Vanguard and Spearman/Lancer regiments only.  
**Status:** Ready for experimental implementation. No integration, release, production policy change or wider rollout.

## 1. Purpose

The owner playtested C05 Mid-Weight Momentum and judged it the closest animation feel so far. Preserve that movement policy, including the meaningful 180° reversal cost. The owner wants free individual soldiers to visibly respond during the reversal preparation window: turn progressively, take small grounded steps within their allowed local space, and flow into walking when the detachment actually moves. Fighting soldiers must retain their legitimate combat behavior.

The completed reassessment recommends combining staggered preparation, grounded turning footwork and continuous handoff into travel. This is the approved C06 experiment. Do not repeat the completed C04/C05 investigations or implement the remaining visual ideas yet.

Reported moving reversals in C05: the first physical reverse displacement occurred at 0.24–0.32 s, while the first changed member yaw occurred at 0.42–0.44 s across the three clocks and both roles. At 40 ms, Vanguard root travel was still zero at 0.24 s, 0.00058 tile at 0.28 s and 0.00924 tile at 0.40 s; two figures began turning at 0.44 s. All five relative offsets stayed fixed during this interval. The goal is to communicate order acceptance earlier, not to shorten the underlying plant or increase gameplay mobility.

## 2. Exact baseline and references

Repository: https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab

| Identity | Value |
|---|---|
| A: C05 Mid-Weight Momentum implementation / C06 source parent | e88f03cbe05199eb09282ac14ea72283eb34e203 |
| C05 full tree (report-declared) | a099508ebfb406d32cdb2edcb22e2706cc95e2ad |
| C05 runtime src tree (report-declared) | ea42c4dd1b33310e5a68d0218cfad1854fc10780 |
| C05 playable artifact commit | 113ac81bc08732d2c976f3a430304a48ff0ea20a |
| C05 verification report commit | 05c979f2b6b88c76337b0e4e899beae5eebcf4d6 |
| C05 visual reassessment commit | 38ab18e5d5bb932b3d7debc092f6265e178a5ad9 |
| C05 test harness/raw pairs commit | dcfa23358f5408adc03281b081fd2cd6c56ce096 |
| C05 HTML bytes / SHA-256 (reported) | 2,601,325 / eaef9e38baa07349eb61c91d4d7935c5dbe0206cee49478ced25be86e6fd585c |
| C04 historical review checkpoint (preserve) | 8b54fe21f86834b1655090ca82bbe713039f64aa |

- [C05 exact source](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/tree/e88f03cbe05199eb09282ac14ea72283eb34e203)
- [C05 A playable](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/raw/113ac81bc08732d2c976f3a430304a48ff0ea20a/artifacts/P-VIS-03-P02-C05/Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html)
- [C05 verification report](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/05c979f2b6b88c76337b0e4e899beae5eebcf4d6/evidence/P-VIS-03-P02-C05/REPORT.md)
- [C05 visual reassessment / C06 recommendation — read in full](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/38ab18e5d5bb932b3d7debc092f6265e178a5ad9/docs/P-VIS-03-P02-C05-VISUAL-REASSESSMENT/README.md)
- [C05 implementation assignment and authoritative containment](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/185397fe4bf650e7a5467bd7dd654b25bf8eaa03/scrolls/P-VIS-03/P02-C05/IMPLEMENTATION.md)

Read AGENTS.md, DEV-EFF-01 and relevant local contracts. Independently verify exact source and clean-build correspondence with the pinned C05 artifact before editing. Stop and report mismatches. Branch directly from the exact C05 implementation commit, NOT from the assessment or scroll branch; suggested branch: experiment/p-vis-03-p02-c06-staggered-turning-preparation (unique suffix if occupied). Recover only pinned test/evidence material as necessary and record provenance. Do not rewrite or advance C05/C04 branches, merge unrelated work, or alter main/handoff/production.

## 3. Approved scope and behavior

Implement the smallest useful A/B comparison. A is unchanged C05. B uses C05 authoritative machinery unchanged, with an isolated default-off viewer-local refinement only for the two eligible Training Solo regiment roles. Prefer an experimental fragment/builder or equally contained mechanism compatible with existing C05 construction. Ordinary builds and every excluded path remain unchanged. No new authoritative fields, network state, physical soldier entities, per-member pathfinding or permanent general contracts.

### A. Recognize a legitimate sharp reversal

Start with clear near-opposite moving orders where C05 enters its deliberate plant. Use current accepted next nonzero route leg, recent actual travel, valid advancing turn/heading and near-stationary state; the C05 sharp reversal threshold is a starting filter, not a new gameplay constant. Do not aim through corners at a final click, use stale intent, or trigger on mere combat facing, pending/rejected commands, congestion, idle or blocked route. Skip ambiguous cases. Standing reversals are initially a comparison/control: extend only if the same bounded cue demonstrably helps without broadening policy; report separately. Ordinary bends stay as C05.

### B. Reserve fighting figures individually

Resolve existing contact selection first. Protect figures that are target-facing, queued, striking, committed, finishing, held, releasing or supporting combat (including lowered spears). Checking only the committed-action flag is insufficient; in the lancer-edge example ID 3 retained combat facing despite not being committed at tick 82. Non-fighting peers may prepare if safe even while another member remains engaged. No blanket whole-detachment release on a movement order.

Do not change striker scoring or selection by feeding decorative offsets into its inputs. Keep presentation-only preparation separate from the coordinates used for cue ownership, target selection and any gameplay logic. Preserve actual action identity, timings, target eligibility, weapon orientation/holds and finite releases. Recheck eligibility every viewer update including when stationary; a genuine combat requirement wins immediately without invented hits or a new combat delay.

### C. One grounded staggered turning step

Communicate response before the flag starts visibly translating. Trial a readable first response in roughly 80–120 ms after accepted clear reversal input in unobstructed conditions. This is a hypothesis, not authority to force unsafe changes or an acceptance metric independent of perceptual quality.

Use stable per-member phase and safe available space to stagger individual heading changes. Take a single small turning/weight-transfer step with a support foot and bounded lateral placement. Begin with the reassessment's proposed 0.04-tile cosmetic step cap and preserve the existing 1.35-tile leash; shrink or skip when necessary. Treat these as experiment tuning limits: do not enlarge the existing movement envelope or collision footprint. No rank swapping, orbiting the root, collective rigid rotation, marching in place, sustained decorative drift, crossing peers, sliding/teleporting feet or moving the flag anchor. Balance step directions so the displayed unit does not appear to relocate while stationary. Respect terrain, actual support/ground contact, peers, weapon sweeps, and existing clearance. Prefer no cue over misleading or unsafe motion.

### D. Continuous handoff

When actual travel becomes available, blend preparation into the real displacement-driven gait immediately. Carry current yaw and support-foot phase through the transition; count actual movement once, do not use decorative step as authoritative displacement or gait speed, restart a fresh stride timer, add another wait, or make root wait for the last soldier. Avoid repeated shuffles on rapid commands. Revalidate on direction change, route loss, rejected input, target acquisition, Hold, casualty, reset and death; drop obsolete aim and settle residual pose safely without blocking combat or movement.

If the step is imperceptible at normal zoom, a facing-only diagnostic may be used for analysis, not as an excuse for permanent spinning on planted feet. If the combined cue makes soldiers look like they leave before movement is legal, or cannot be grounded safely within the envelope, retain C05 and report the blocker. No gameplay-side workaround.

## 4. Explicit exclusions

- C05 authoritative marcher, reversal threshold/cost, speed availability curve, heading, profiles, velocity, acceleration/braking, pathfinding, occupancy, collision, group caps, destination and order handling, combat, stats, objectives and RNG remain **exactly unchanged**.
- No changes to heroes, enemies, mounted Knights, other regiment types, warbands, normal modes, live Campaign or multiplayer. Do not extend the C05 experiment's scope.
- Do not correct shared-destination overlap, short-order rounding, route-time estimator bias, C05 combat/balance differences versus C04 or temporary asymmetry with enemies.
- Leave leading/trailing motion, early/continuous regrouping, wider travel variation, general ordinary-bend anticipation, successive combat arrivals, rematching and unrelated jog/weapon polish for separate decisions. Keep existing combat choreography and formation recovery.
- No asset redesign; use original Veilwards assets and animation principles. The reference footage is for general motion observations only.
- Owner authorization covers this isolated viewer-local trial. It does not replace Central Management's restrictions on authoritative movement or broader adoption. If repository contracts conflict, or a new authoritative signal, shared gameplay modification, new network behavior or frozen subsystem change is necessary, stop and request a focused decision; do not silently expand the experiment.

## 5. Verification and acceptance

Follow existing repository verification rules. Do not edit or weaken historical tests. Run original gameplay, ANIM-01 and Training containment suites as available, and add focused candidate checks. Reuse C05 schedules and evidence with matched seeds, order boundaries and clocks (20 ms, 40 ms, irregular substeps). Record the exact test workload and skipped or failed cases.

**Mandatory exact A/B gameplay parity against C05, not C04.** Compare canonical authoritative state and event streams at each matched sim step: RNG, orders/queues, paths, root positions, authoritative headings and velocities, occupancy/collision results, group caps, targets/eligibility, actions/cooldowns, hit and damage events, deaths, outcomes and relevant mode/ownership flags. Include repeated draws, skipped renders, pause/resume and normal viewer schedules to expose render-dependent state leaks. Reject any mismatch; visual-only outputs are allowed to differ, but existing cue owners, action IDs and timing must match separately. Do not merely compare summary outcomes. Prove C05 engine/marcher source and default/excluded behavior remain unchanged; report exact source-to-generated-HTML differences.

Visual and scenario coverage:
- Both roles, moving 180° and near-threshold hard turns, either turn side, stationary reversal control, ordinary diagonals and 90° unchanged, natural phase handoff during the plant and early drift, arrival and rest.
- Rapid alternating/reissued, rejected/rounded, cancelled and Hold orders, waypoint/blocked turns and repeated reversals, no cue from stale route.
- Real attacks, attack-move, stationary combat, mixed free/committed/held and supporting spear members, withdrawal, retarget/release, range exit/reentry, target loss, casualties on ridge, death and reset. Demonstrate fighting figures remain protected while eligible free peers can prepare.
- Peer/weapon and support-foot swept clearance, local envelope/leash, flag stability, no phase restart, clipping or formation drift, near pass, choke and shared-destination baseline exception. Distinguish sampled gaps from continuous guarantees. Use measured world-space planted foot displacement where possible, not just heading-lag proxies; report maximum offsets and unsupported/skipped steps.
- Compare time to first visible member response, stagger distribution, yaw progression, root first travel/0.1-tile time (must match A exactly), step magnitude, handoff continuity, combat cues, settled home/grounding. Include fixed-camera normal RTS zoom video or sequences at identical speed/camera, plus useful closeups. Show A and B using the same maneuver.
- Performance: reuse current transforms/instancing/batches and bounded checks. No geometry additions, per-frame allocations, global scans, simulation RNG or pathfinding. Profile matched busy and idle loads, including multiple eligible/excluded detachments, movement/combat and congestion where fixtures permit. Report draw calls, triangles, allocations, median/p95 viewer and frame time, workload/browser/backend and repeatable regressions. Software/emulated testing is not physical Android or co-op acceptance. Do not claim a device-level improvement from noisy samples.

Accept technically only if parity, containment, old regression expectations and clearance/grounding checks hold and an early cue can transition smoothly without compromising combat or creating a second pause. If only a subset of figures can safely prepare, preserve those constraints and explain. The owner must judge perception at normal speed/zoom later; automated passes are not owner acceptance.

## 6. Delivery and stop

Return:
1. Unchanged pinned A playable and verified C05 identity. B uniquely named clean-built standalone Training Solo HTML: Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html, verified against its exact implementation tree, with size/SHA-256, pinned private GitHub download and file page. Preserve A and B separately.
2. Exact branch, implementation commit/parent, full tree/source tree identities, touched-file map, generated HTML differences and containment proof. Reproducible original and new tests, raw paired parity traces, visual evidence and profile logs with pinned GitHub access. Keep documentation/evidence separate from runtime changes.
3. Brief report comparing A vs B with actual measurements, screenshots/short clips, limitations, failed/skipped tests, tuning decisions, and recommendation. Distinguish exact parity from visual differences and physical device/network verification still outstanding.
4. Owner checklist: Is the new order legible before the flag moves? Do soldiers turn individually with believable grounded steps? Does the reversal still feel weighty? Can the player see who remains fighting? Is there a smooth departure without skating, twitching, second pause or extra strike? Compare Vanguard and Spearman at normal RTS zoom.

Stop for owner A/B review. No C07, progressive regrouping, integration, merge, release, tracker changes or production adoption. Broader adoption and all authoritative movement decisions remain under existing Central Management gates.

**END OF CODEX ASSIGNMENT**
