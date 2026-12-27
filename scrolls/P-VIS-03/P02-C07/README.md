# VEILWARDS — P-VIS-03-P02-C07 — Soft Formation Recovery
## Fresh Codex room — original repository return, 27 December 2026

Owner authorized returning the isolated experiment to dorgesilas/Veilwards because the new room cannot access MERC-2. Work ONLY in dorgesilas/Veilwards. No production integration. This supersedes the lab repository instructions. C06 is visually preferred, performance gate open; C05 remains technical checkpoint. Read AGENTS.md, DEV-EFF-01 and applicable contracts.

## Exact returned baseline
- Original Stage 1 parent: 4ea2bca3ffb0e0ebd7f404a2dadba7d3a309d7ae.
- Returned C04–C06 implementation: 13c2133026cbd5525c1902affdc42523e37ad567, tree a218e29cb26303a0d179d2afd08ef8ae2358f2cc.
- Source tree 32d0e48e3ee3af4aec69f187ac02b1f20beed071; tools 68f202316829cb99d94b599c4099d114b3e4eded; implementation tests 1cbdb8e5c4224c811b99c2ee8e16864bf70c4d6e. All three verified identical to lab C06 implementation b54575f6c6822c97be064a220763ccceb95a2bd0.
- Return branch experiment/p-vis-03-p02-c06-return. Additional replay harnesses and reports are at 5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a. Branch C07 from this pinned return checkpoint (source and tools unchanged), not current production or scroll branch. Verify source trees and clean build first. Original C06 artifact reported 2606065 bytes SHA256 df3a6f556733305da66753efcba4780d098e82c65458752ba1aca644ac43ecef. Build stamps differ after return, so do not demand original lab byte hash from rebuilt original-repo artifact. Verify normalized generated runtime equivalence and new exact build provenance. Original lab HTML and binary traces/captures are NOT transferred; owner can supply original C06 HTML if needed. Do not attempt inaccessible lab links or claim to have inspected missing evidence. Regenerate required traces using returned harnesses; adapt only new runners for local paths/build stamps, preserve original tests. If required reference inputs are missing, report the blocker and ask owner rather than weaken checks.

## Read local returned records
- evidence/P-VIS-03-P02-C06/REPORT.md
- evidence/P-VIS-03-P02-C05/REPORT.md
- docs/P-VIS-03-P02-C05-VISUAL-REASSESSMENT/README.md
- evidence/P-VIS-03-P02-C04/MOVEMENT-ASSESSMENT.md
- scrolls/P-VIS-03/P02-C06/README.md (historical only)
- tests/miniature/prep and tests/miniature/momentum

Historical links in these records may refer to inaccessible lab files. The source transfer is verified by tree identity, not by executing tests. Rebuild C06 A using returned source. For C05 diagnostic/technical comparison, reconstruct an isolated baseline from original Stage 1 plus the returned C04 and C05 additions (exclude preparation fragment/builder and later evidence); verify against reported C05 src tree ea42c4dd1b33310e5a68d0218cfad1854fc10780. No production changes. Do not merge lab histories.

## 3. Stage 1 — Diagnose actual arrival snap (before editing)

Owner report: after ordering a party to an empty destination (no enemies), all soldiers attempt to regroup as intended, then visibly lock into position. The owner dislikes the rigid final snap. C06's increased fluidity otherwise looks great. This is not a request to remove authoritative arrival or change the underlying movement.

Reproduce ordinary empty-tile destination movement in the actual delivered C06 Training Solo build, both roles, natural mouse orders as well as scripted controls. Compare C05, C06 and if useful C04 (diagnostic controls, not replacement baselines). Capture normal RTS zoom, fixed world camera, closeup and full frame-by-frame traces from before arrival through initial regrouping and several seconds of idle. Include straight, diagonal, reversal-to-arrival, short moves and multiple headings. Distinguish:
- Authoritative final root snap/arrival tolerance and stop; camera or flag movement.
- Viewer local offset correction/rematch, target-slot assignment, rest/quiet delay, final home clamp and rounding.
- Gait fade/phase, facing freeze, sudden position correction, C06 pivot roll-out or cancellation/re-entry.
- Simultaneous vs staggered member transitions, whether the defect predates C06, and what made it noticeable now.

Prior research found existing drift corrected beyond 0.10 tile and resting rematch waited 0.60 s quiet; in C05 rest45 one soldier moved 0.408 tile from its original offset during post-arrival recovery. These are useful leads, not a diagnosis of this owner report. Review C06's report of a pilot false pivot trigger around final tile snap, already guarded by an active prior route. Do not remove that guard or assume C06 introduced the current issue. Record actual code path and causal trace. If the root itself is responsible, preserve exact movement and determine whether the viewer can address the visible consequence honestly and safely without moving the flag/center or hiding an authority defect. Stop and request separate permission for any required authoritative change.

Proceed to Stage 2 only when the viewer-local mechanism and a narrow correction are justified. No need to ask for another owner approval for the already approved viewer-local contract below; ask if diagnosis requires crossing it. If the issue cannot be reproduced or separated reliably, deliver the evidence and blocker rather than inventing a fix.

## 4. Stage 2 — Approved soft formation contract

**Arrival and formation completion are independent. Containment is mandatory; perfection is not.**

A = unchanged C06. B = C07 viewer-local candidate for the same Training Solo Vanguard and Spearman/Lancer regiment roles. C05 authoritative policy and C06 preparation must remain unchanged in both.

- First prioritize safe individual containment within the existing detachment's legal local visual movement area (owner describes this as entering the circle). Identify the actual existing envelope/leash, terrain constraints, gaps and footprint from code; do not invent a larger circle, redefine a tile, create a new gameplay radius or require every visual figure to occupy the exact root grid cell. Avoid figures straying or lingering visibly in an unrelated tile. Keep existing legal temporary combat/contact excursions and their finite release; bring released figures safely back within bounds. If a stronger spatial guarantee requires changing authority or the accepted envelope, escalate rather than force it.
- As the shared center arrives, free figures should continue natural individual steps until safely contained. No lock, teleport, sudden root-relative placement, abrupt heading/gait cutoff, rigid simultaneous snap or forced last jump into a perfect formation. Existing exact authoritative destination and flag remain unchanged. Show small residual motion through a believable grounded step or settling transition; no idle sliding or jogging on the spot.
- Once comfortably contained, sufficiently spaced and safe, accept imperfect resting arrangements indefinitely. No time limit requiring perfect geometric symmetry, no endless micro-adjustments, no repeated rank rematching or jitter. A safe resting preference may gradually attract figures to compatible nearby positions over time, but it must not override containment, clearance, responsiveness or comfort. Use stable slot identity and finite tolerances/hysteresis; retain existing bounded movement. Avoid crossovers, unnecessary rank swapping and drift of the displayed group.
- Allow gradual recovery during ordinary stable travel when useful and safe, rather than accumulating a positional debt to be paid at the destination. Restrict this to compatible nearby visual slots on stable legs; no forced recovery on a turn, in congestion, during pursuit, or during active combat preparation. Do not introduce leading/trailing drift or broad new marching choreography. If the arrival defect is resolved by a smaller intervention, prefer it and document whether pre-arrival recovery remains useful instead of layering unnecessary motion.
- New orders, Hold, route cancellation/replacement, combat eligibility, committed/held/releasing actions, casualty and reset take priority over optional recovery immediately. Never delay authoritative movement, attacks, cue ownership or targeting while characters settle. Protect C06 individual combat reservation (not only currently striking) and staggered preparatory pivot, including support-foot and roll-out behavior. No extra strike or late hit. The ability to stay imperfect while safe must apply across long idle periods and rapid reissues.
- Keep cosmetic offsets separate from gameplay and combat-selection scoring coordinates; inspect any shared viewer cue-selection dependencies and preserve original cue owners and timing exactly. If this conflicts with recovery that uses those offsets, isolate the presentation or decline the unsafe correction.

Use the smallest compatible extension of existing viewer-local motion/rest and C06 builder. Default-off opt-in C07 candidate only. Tune bounded rates/tolerances from traces, not arbitrary hard geometry requirements. No need for new geometry, pathfinding, physics or per-member authority. Report the chosen tolerances, settling conditions and reasons, especially the distinction between valid containment and optional home error.

## 5. Scope, regression and acceptance

No changes to C05 marcher/turn cost, speeds, acceleration/braking, root headings/positions, navigation/route estimation, pass-through/collision, group caps, destination quantization, combat mechanics/stats/actions, capture, rewards, RNG, network state, heroes, enemies, Knights, other roles, warbands, Campaign or production. Shared-destination overlap remains a documented baseline exception. Do not reopen earlier work or implement broad future visual improvements. The owner authorized only a viewer-local experiment; any scope conflict or change to frozen authoritative systems must be escalated.

**Mandatory exact authoritative A/B parity with C06 and verify inherited C05 parity holds.** Match existing schedules/seeds and 20 ms, 40 ms, irregular clocks; compare canonical state and event streams every sim step (orders, routes, RNG, root, heading, velocities, collisions, group caps, eligibility, action IDs, cooldowns, hits, damage, deaths, outcomes, mode/ownership). Include normal, repeated, skipped and absent draws; pause/resume, reset. Preserve combat cue owner, activation, timing, target and protected pose/weapon behavior. Report separately what is allowed to differ in display-only recovery. No artificial combat compensation. Preserve unchanged original suites and historical expectations on A/default-off and original builds. Add C07-specific tests for safe settled positions: do not require zero final visual home error on B if a stable legal imperfect pose is the approved behavior; do NOT weaken existing tests to obtain a pass. Explicitly identify the candidate-only expectation difference and retain all nonconflicting bounds.

Required matched comparisons:
- C06 vs C07 empty-tile straight/diagonal/short/reversal arrivals, root vs each member trajectory, facing, gait, local offsets, slot assignments, final containment, maximum discontinuity, settle time and time spent outside legal envelope. Measure and show early quiet/idle plus long idle with imperfect but safe positions; no further shuffling when comfortable. Test stopping during recovery and new orders before or during settling.
- Stable travel recovery, ordinary bends, sharp moving reversal including first response, roll-out and planted foot, interrupted pivot, rapid contradictory orders, standing controls. Preserve C06 preparation benefit and existing weight. A/B root timing must remain exact.
- Formation identity/clearance, casualties, weapon sweeps and lowered spears, peer gaps, ground/feet on slopes/ridge, mixed free/reserved contact, attack-move, stationary combat, withdrawal, target loss, attack/release/return, narrow passage, opposing/allied traffic, excluded roles and shared-destination case. Do not use optional recovery as justification for illegal weapon clearance or crossing. Report limitations of sampled swept checks.
- Fixed camera at normal RTS zoom and speed, with detail video/strips; show arrival before, during, after and prolonged idle, as well as retained C06 turning and combat protection. Owner must judge that a formation is no longer abruptly locking.

Run original gameplay (previously 1,147 tests, 32 benchmarks), animation (147 checks), Training containment and C05/C06 paired suites as applicable. Repeat existing useful stress workloads; document failed/skipped tests and actual environments. Build and smoke-test the intended standalone Training Solo artifact. No desktop/emulated or software-rendered test may be reported as physical mobile or multiplayer acceptance.

## 6. Carry-forward performance gate — do not lose it

C06's report explicitly left the performance gate open: in two-alpha SwiftShader workloads, reversal viewer median .50 → .85 ms and without GPU readback .10 → .30 ms across 192 frames; noisy frame tails, unchanged geometry/calls, sampled heap activity directly attributed to new functions despite no explicit per-frame object/array creation. These are reported measurements, not exact allocated bytes, retained memory, physical-phone results or proof of a production bottleneck.

Separate comparisons: C05 vs C06 (inherited preparation cost), C06 vs C07 (incremental recovery cost), and C05 vs C07 (combined cost). Profile matched steady, arrival, long idle, reversal, combat and multi-detachment congestion workloads with warmup, repeat runs and allocation/GC evidence, CPU viewer/update time median/p95, render calls/triangles and actual workload. Use representative displayed member counts, clearly distinguish fixtures from real playable population. Reuse bounded stores, transforms and batches, avoid new per-frame allocations/scans/pathfinding and repeated work after a pose settles.

Investigate whether the C06 allocation/time signal is reproducible; report its source/limits and opportunities for a separate targeted optimization if unresolved. Do not silently rewrite the liked C06 preparation or mask C06's inherited cost with unrelated optimizations. If a minimal implementation-local allocation avoidance is necessary for C07, isolate the diff and prove identical C06 behavior on out-of-scope maneuvers. If C07 introduces a repeatable material regression, correct within scope or retain C06 for visual review and report a blocker. No claim of technical closure unless the outstanding gate is supported by evidence. Physical Android and actual co-op testing remain required before wider adoption.

## 7. Deliverables and stop

1. Stage 1 diagnosis with pinned trace/visual evidence and exact causal code path; report whether C05/C06 both reproduce.
2. Preserve C06 A playable and C05 technical checkpoint. B unique standalone clean-built Training Solo HTML: Veilwards_P-VIS-03-P02-C07_Soft_Formation_Recovery_Solo.html. Pinned accessible GitHub download and file page (not merely workspace-local paths), byte size, SHA-256 and verified clean-build correspondence from its exact implementation tree.
3. Exact branch/commit/parent/full tree/runtime src tree, touched-file map, generated HTML diff and containment evidence; original and candidate test results, raw matched parity traces, visual evidence and performance comparisons. Keep runtime/build implementation separate from artifacts and evidence.
4. Report approved intentional visual differences, unresolved defects/gates, limits, and owner review checklist: do the troops enter their safe circle, stop without snapping, remain comfortably imperfect, obey new commands immediately, preserve fluid C06 turns and combat, and avoid endless idle corrections? Recommend accept visually, revise or retain C06.
5. Publish only on isolated lab branch. Stop for owner A/B playtest; no C08, broader rollout, integration, production merge, release, tracker changes or new movement policy. Central Management gates for broader adoption remain in effect.

**END OF ASSIGNMENT**
