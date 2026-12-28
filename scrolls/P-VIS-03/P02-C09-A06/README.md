# VEILWARDS — P-VIS-03-P02-C09-A06
## Central Management authorization request: Adaptive Engagement & Readiness
**Date:** 28 December 2026
**From:** Player Visual / Animation department
**To:** Central Management
**Status:** Owner-approved design direction; implementation, production integration and release NOT yet authorized.

### 1. Decision requested

Authorize one isolated, early Training Solo A/B experiment from M01, changing viewer-local attack actor assignment/count and individual threat-readiness policy. Replace the arbitrary two-actor ceiling with maximum credible participation, while non-attacking soldiers visibly guard nearby threats. Preserve regiment-level authoritative combat, damage, actual targets, movement and player agency. This is a targeted presentation contract exception, not independent soldier combat or a new combat planner.

The owner explicitly chose adaptive participation over rotating a fixed pair, shared 360-degree readiness acquisition, persistent extended retention, readiness while marching without pursuit, full threat-facing during march, preferentially select already-aligned fighters, and retain a completed attack's target. The owner approved the design; Management should authorize, amend or reject the isolated implementation. Do not treat this request as permission to code.

### 2. Exact baseline and evidence

MERC is the current execution repository: https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab. GPT3 Codex has access to MERC only.

| Identity | Pin |
|---|---|
| Corrected C08 ancestor | e440f31b103533fdff2f17d25a8baa36621e1f7c |
| M01 source (owner playtested spacing positively) | 942dd8c69052647294cf05c39d82afb78769a464 |
| M01 full tree | 10fa61e4b07416d20ae5b48d5eadfb2b98c1fcd7 |
| M01 src tree | c9d374b559098d6f1d1dde26d6660c36b363038d |
| M01 delivery / A | 54252f1715188278785e08860c76366df0ff9d88 |
| M01 HTML SHA-256 (report-declared) | 084a74f2764720443ea84502a05670c8faa9d9684d8ef22dcd4ca36650b1f1fa |
| A05 investigation | 398fabbe81931dadb09bf1e3318d04e9331fd712 |

- [M01 report and playable](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/tree/54252f1715188278785e08860c76366df0ff9d88/evidence/P-VIS-03-P02-C09-A04-M01)
- [A05 report, method, CSVs, screenshots and probes](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/tree/398fabbe81931dadb09bf1e3318d04e9331fd712/evidence/P-VIS-03-P02-C09-A05)
- [M01 Management authorization (copy in MERC)](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/e140c4681905f926113002f38e4e10a15c8f024a/scrolls/P-VIS-03/P02-C09-A04-M01-MERC/Management_Authorization.md)

A05 is one evidence-only commit on top of M01 delivery; the department verified its file comparison. M01 delivery adds only evidence, artifacts and diagnostic tests over its source. No integration or Campaign acceptance is implied. The original C08 and M01 artifacts remain immutable.

A05 reproduced the symptom in eight flat Training drills, both roles, 28 genuine attack cues, 140 soldier observations, 56 starts, 54 strong completions, all 54 by slots 3 and 4. Slot 0 started twice but did not complete strongly; slots 1 and 2 were never armed. Each genuine action produced one hit of 31.48148 damage in those fixtures. These are reported test results, not independent runtime reproduction by the department.

The code in src/experiments/miniature/organic/occupation.part ranks members by distance with -0.12 incumbent bias; only first and second are armed per consumed cue. Later fluid builder narrows actual contact to selected/still-cued members. The department read the source and CSV. At close Spearman t=3.12, excluded slot 0 was closer (0.60380 tile) than slots 3/4 (0.62277/0.62362); incumbent bias kept it third. Its projected spear key target-axis gap was 0.03088, peer gap 0.23543. This suggests a credible extra participant but does not establish real swept mesh contact. Existing strong Spearman strokes sometimes also read short after M01 backstep (reported axis gaps 0.277/0.275 vs approximately 0.104 torso radius). Do not equate distance or animation progress with contact. A05 recommended conservative rotation; owner instead chose flexible participation plus readiness. This request supersedes the proposed previous next experiment, not its findings.

### 3. Requested presentation contract

Scope: opt-in Training Solo full-strength and casualty Vanguard/Spearman Alpha regiment detachments, using actual role/owner identity, existing M01 source/build chain, no changes to other modes or classes.

**A. Independent readiness (viewer-only)**

- Each living soldier may acquire the nearest valid, visible/known eligible enemy in 360 degrees from its displayed position, using the existing shared detection-radius basis, not weapon range. Same acquisition radius for Vanguard and Spearman. Reuse existing authorized detection/visibility and local enemy candidate queries; do not expose enemies hidden by fog or expand gameplay detection/aggro. If current query cannot admit a required candidate, explain the limitation rather than changing gameplay detection.
- Lock one readiness target. While valid, keep it even if a nearer enemy enters. Release if invalid/dead/retired/no longer observable or outside the extended retention radius. Then reacquire closest valid enemy within acquisition radius or smoothly return to normal carry/facing.
- Retention > acquisition. Recommended initial 1.30x is a provisional tuning value, not owner-frozen balance. Report actual radius, source and chosen multiplier. The extension only retains already acquired readiness targets; never acquires a new enemy in the extra band or grants additional attack reach.
- Face the locked threat and present the appropriate weapon in ready/guard stance, respecting existing grounding, separation and safe pose clearance. No attack stroke, hit, damage, aggro or order merely because a guarded enemy gets close. At most one readiness target per soldier. No arbitrary switches, repeated scanning churn or phantom threats.
- Readiness remains active while marching, including retreat. Full threat-facing even toward behind or flank; adapt existing grounded gait to forward/side/backward travel and smooth turning. Movement continues on the regiment's prescribed route/velocity. Weapon may draw, but readiness must not create any additional forward movement toward the enemy, local pursuit, station advancement, orbit, stopping, or steering. Ordinary no-threat march remains as M01. Committed genuine attack, safety/terrain and existing locomotion constraints take priority where applicable; no snap or forced backwards skating. Never override commands to maintain guard.

**B. Adaptive genuine engagement (viewer-only)**

- On each genuine authoritative attack cue, allow all credible living fighters (up to actual member count) to participate in staggered visual strokes against that exact cue target, subject to individual reachable, facing-ready, terrain-grounded and weapon/body clearance eligibility, and compatible timing. Zero is permitted if no safe credible stroke; report such cases, do not force fake contact or suppress the real hit. No hard two-actor ceiling, no arbitrary rotation quota, no requirement that all five always attack or strike simultaneously.
- Prefer already-aligned, credible fighters if scheduling or clearance requires priority. Do not redirect every guard toward the attack target. A soldier may release/temporarily override its guard to perform a genuine cue only if it can smoothly face and credibly strike within the safe cue window. Unassigned soldiers retain own readiness locks. Keep committed stroke identity/target intact until completion or accepted cancellation condition. No arbitrary late strokes, cue replay, fabricated attack, or stretching an action to cover a later one.
- On completed stroke, keep the attacked target as the soldier's readiness lock if valid and inside retention radius. If invalid, reacquire normally. Interrupted strokes use existing cancellation and smooth recovery: no snap-back.
- Opportunities arise from actual available position and clearance, not slot number. Do not make physically blocked rear soldiers attack, fake weapon contact, walk them through the target, or implement new fighting-spot planner. If larger frontage is needed to materially improve participation, report that as separate scope. Evaluate apparent short weapons separately: no weapon length/range changes or raised damage to fix visual misses.
- Readiness may face secondary enemies; **actual visual strikes only represent genuine authoritative actions targeting those enemies**. If a pre-existing multi-target perk generates genuine secondary target cues, existing semantics may be represented accurately. Do not implement/enable a new perk or infer a secondary hit from mere proximity. No new actual target authorization, duplicate hit/damage, cadence or targeting changes.

**C. Explicit protected-contract exception requested**

Allow changed viewer-local actor identities/count, stagger scheduling within the genuine cue window, readiness heading/weapon poses and associated grounded gait. Do not demand exact prior selected slot count, heading or weapon pose matrices in the intentionally changed windows; record the differences and replace only those specific comparison expectations with meaningful contact, clearance, cadence, cue and continuity checks. Preserve original tests/fixtures, genuine action/target/timing/damage/RNG and all existing authoritative rules. No global clearance waiver (including inherited weapon-peer 0.07 and lowered-shaft 0.15 where applicable), no silent threshold changes, no instantaneous facing or positional jumps, no new hard collision/path requests. If the prototype cannot meet genuine contact or existing safety requirements, show the blocker; do not spend hours micro-tuning or claim a passing playable by weakening checks.

### 4. Boundaries and performance

Follow AGENTS.md, DEV-EFF-01 and repo contract map. Extend established viewer-local per-member state, reuse nearby-enemy spatial candidates, bounded scans and inexpensive validation/refresh; no every-frame member-by-all-enemies loop, new sim entities, authoritative reservations, new wire fields, movement/path changes, grid changes, individual path search, or excessive allocations. Preserve batching/instancing. No parity relaxation beyond the specified viewer contract exception. Preserve M01 deliberate backstep conditions, exact C08 arrival and all C05/C06 responsiveness; no new automatic retreat or side switching. Keep other modes, heroes/warbands, AI and classes untouched. A03 not accepted; do not port it. No production changes.

### 5. Proposed execution and early verification

Once Management authorizes, dispatch GPT3 Codex with a separate implementation assignment in MERC at exact M01 source. Keep A pinned; use a new isolated branch and uniquely named A06 B standalone Training Solo HTML and clean rebuild correspondence. Scope work in two small checkpoints (readiness first, adaptive actor assignment second), reuse A05 fixtures, stop for evidence if the core requirement cannot pass. No broad suite or prolonged clearance micro-tuning before showing decisive results.

- Both roles: no enemies / ordinary march, enemy front/flank/rear during march and withdrawal, closer threat enters existing lock, lock leaves acquisition but remains inside retention, beyond retention/death/invalid, reacquisition. Show held facing, draw/return, grounded movement, no pursuit, no phantom hit. Include reissue/stop and M01 backstep; exact authoritative trajectories/actions preserved.
- Direct and close-reissue attacks against single narrow target and broad valid enemy arrangement; demonstrate at least one credible >2-participant cue if space actually permits it (no fabricated target or allowed geometry violation), plus fewer participants in constrained space. Show actual armed, started and completed actors, IDs, cue target, reasons, credible weapon contact and peer clearance; other soldiers guard local threats. Compare at normal RTS zoom and speed. Test same-lock ordinary/secondary threat, new genuine target while guarding, attack completion, withdrawal/re-engage and casualties. Do not confuse projected center gap with mesh contact.
- Paired authoritative updates: exact commands, movement, hit IDs/targets, timing, damage, RNG and state; no new authority actions or paths. Check relevant cue/pose safety, grounded gait, arrivals and containment on representative 20/40ms/irregular updates. Small targeted performance comparison with realistic several detachments/enemies and repeated acquisition, bounded cost, allocation, frame-time/draws where feasible; no physical device or multiplayer claim without testing.
- Publish B only if targeted safety/authority checks pass; if visual benefit is weak or reach/clearance fails, report and stop, do not restart formation work. Pinned A/B links, source SHA/full/runtime trees, checksum and clean build verification, concise report, normal-speed visual evidence and known gaps. Separate reported vs reproduced results. Full campaign, crowds, hardware and multiplayer qualification and production integration deferred.

### 6. Management response requested

Approve, amend or reject this narrow viewer-local experiment, in particular the actor-count/assignment and readiness/gait pose exceptions. Confirm the protected authority and clearance boundaries above. If approved, issue an explicit authorization for an isolated trial in MERC to the existing Player Visual / Animation department; the department will then dispatch GPT3 Codex. No merge, release or wider integration decision is sought.

**END OF REQUEST**
