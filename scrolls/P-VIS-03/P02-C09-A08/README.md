# VEILWARDS — P-VIS-03 / P02-C09-A08
## Simplified melee presentation and deliberate weapon preparation

**Owner-authorized isolated experiment — GPT2 Codex, original repository dorgesilas/Veilwards.** Owner has expressly directed the department to proceed without another advance Central Management review, recording the changed presentation contract in the subsequent Management handoff. This is not authorization to integrate, release or change gameplay.

### 1. Exact baseline and scope

Use A07 tuned source, not main or an arbitrary latest commit. A07 is an owner-playtested experimental baseline, not a promoted build. Preserve its successful individual threat-facing and weapon readiness, M01 movement/spacing, and the existing corrected arrival and responsiveness.

- A07 source: `71ab20660d4d6581bee8073daead17c7d830bde4`
- Full source tree: `3e5366c945145df6c002ef0eb1b5c0565efcac49`
- Runtime src tree: `dd30c2c97ff3ae348e97c36c09ea0c23d4884dc1`
- Artifact/evidence commit: `088702a769d30298ce3e6ae09c0c484bd36a724e`
- [A07 delivery report](https://github.com/dorgesilas/Veilwards/blob/b136e75249eedac301de33f6c6aac45da649fe15/evidence/P-VIS-03-P02-C09-A07/README.md)
- [A07 comparison playable](https://github.com/dorgesilas/Veilwards/blob/088702a769d30298ce3e6ae09c0c484bd36a724e/artifacts/P-VIS-03-P02-C09-A07/Veilwards_P-VIS-03-P02-C09-A07_Melee_Presentation_Recovery_Solo.html)
- Artifact SHA-256 (delivery-reported): `95120d41332a8e64ac32e679047e65935dafed3e263d6bb323214d1570deec17`
- M01 movement reference source: `942dd8c69052647294cf05c39d82afb78769a464`; [playable](https://github.com/dorgesilas/Veilwards/blob/54252f1715188278785e08860c76366df0ff9d88/artifacts/P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html).
- [Prior A07 authorization](https://github.com/dorgesilas/Veilwards/blob/135e21e3d8c686941fbf0aac0643e8939b65c2bf/scrolls/P-VIS-03/P02-C09-A07-CODEX/MANAGEMENT-AUTHORIZATION.md) remains applicable except where this owner amendment replaces the individual enemy-contact eligibility and readiness pose/timing contract and grants this new bounded experiment.

Verify the source SHA and both trees before editing. Stop if mismatch. Create an isolated branch from exact tuned source (suggested `experiment/p-vis-03-p02-c09-a08-simplified-melee`); keep previous references immutable. Read repository AGENTS.md and DEV-EFF-01. Documentation branch is not a source baseline.

Scope: viewer-local opt-in Training Solo, Vanguard and Spearman Alpha detachments (full-strength and casualties). No other roles/modes.

### 2. Owner feedback and priority

A07's weapons are visibly drawn on enemy approach: keep this. Settled soldiers look like fighting, but participation is still inconsistent (one, two, three, sometimes none while damage occurs). Missing opening attacks can be distracting. Some weapons appear to rise or retract awkwardly when a strike begins.

A07 documented 23 silent hits out of 74 repeated drill hits, 21 of those openings. Those are fixture counts, not gameplay rates. The experiment has established that strict individual weapon reach is fundamentally mismatched with the desired visual representation of detachment-authoritative combat. The owner never asked for per-soldier physical weapon contact as a requirement. Do not spend another session tuning exact tip-to-enemy contact.

### 3. A — Prepared weapon stance, slower deliberate transition

Keep A07's awareness and lock hysteresis: nearest eligible observable enemy within 3 tiles, 360 degrees, retained to 3.9 while valid; awareness facing independent of guard. Preserve displayed-member weapon-readiness enter/exit: Vanguard 2 / 2.3 tiles; Spearman 3 / 3.3 tiles. These are visual values only.

- **Vanguard:** ready at the existing attack's pulled-back anticipation pose, not its maximum extension. Strike from there, recover directly to prepared guard while threat remains.
- **Spearman:** lower and retract along the spear shaft into a forward-oriented, substantially horizontal thrust-ready pose. **Pulled back, not pulled up.** Spear is a thrusting weapon, not an overhead striking weapon. Keep the head pointing toward the facing direction; use existing hand/weapon transforms. Do not make normal anticipation or recovery lift the spear vertically. At genuinely obstructed positions use a safe compact/retracted guard or carry, rather than forcing unsafe shaft placement. Distinguish genuine obstruction/carry fallback from normal idle/attack transition.
- Make carry-to-prepared a deliberate eased transition, initial target **450 ms** for both roles, not the current approximately 167 ms. Initial visual recovery target 200 ms where compatible with the existing stroke duration; prepared-to-carry 350 ms. Smooth interpolation from current displayed pose, including interrupted/reversed blends; no restarting at endpoints or snapping. Preserve existing attack timing, priority, cue windows and cancellation. Genuine cue overrides preparation immediately, even partway through drawing; do not wait 450 ms to attack. Blend naturally from current pose, don't add an artificial raised-weapon reset. Preparation never delays movement or an actual attack. These are proposed initial visual tuning values accepted for this experiment by the owner's go-ahead, not authoritative timings.
- Preserve guard while marching and withdrawing, original gait/facing/lock behavior, and existing safe obstruction handling. No new behavioral rules or automatic attack merely from entering readiness.

### 4. B — Detachment cues drive nearby individual attack animation

Replace individual weapon-to-target intersection/shortfall eligibility with simple **member-to-actual-cue-target proximity**. Retain genuine detachment attack identity, target, timing, and ownership. A nearby valid living member should be eligible to show a strike even if the modeled weapon would not physically touch the target. Render recognizable attacks at RTS zoom, not a miniature collision simulator.

Initial practical participation radius, selected by the department for this first test: reuse the existing readiness-entry distances, 2 tiles Vanguard and 3 tiles Spearman, measured from displayed member to the actual authoritative cue target using the existing distance convention. This is not a new gameplay range or threat acquisition radius. No need to have finished drawing, nor to have a guard lock on that same enemy before a genuine cue. Existing target/turn validity and friendly safety still apply; redirect presentation to the actual cue target using the existing committed facing transition, not a secondary guard target. Do not silently add another restrictive target-distance/angle gate that reproduces the old reach behavior. No false strokes at unrelated threats, no attacks on targets well outside the simple proximity boundary.

**Do not** use exact weapon-tip distance, mesh/torso intersections, positive shortfall-before-guard restrictions, contact certification, or maximum extension as an enemy-contact eligibility veto at assignment or playback. No additional enemy-profile sampling for eligibility; existing diagnostic contact measurements may be retained for historical evidence, but are not a new acceptance gate. Distance may rank nearer participants without excluding other eligible ones. Inspect both assignment and playback revalidation in existing adaptive participation code; separate friendly lane/body/terrain/shaft checks from removed enemy reach vetoes so they still actually execute.

Allow **all eligible living members**, naturally staggered within the existing genuine cue window. No arbitrary two/three-member cap or rotation quota. Preserve cue sequencing, cancellation on target death/invalidity/order, and recovery; don't let readiness restarting or old reach prechecks suppress the opening strike. Do not force blocked soldiers to clip allies; try other safe candidates and use existing safe weapon motion variants where applicable, otherwise guard. No new automatic lunges, support gestures, squad jolts, synthetic cues, ad hoc movement or secondary-target attacks. A real cue may produce several visual strikes but never extra damage. If no safe eligible actor exists, record why; do not disguise missing animation or invent a hit. A visibly imperfect short strike against a nearby enemy is allowed; obvious gross air swings remain an owner visual review issue, not a reason to reinstate exact contact gating.

### 5. Protected systems

Preserve exact authoritative inputs, motion, roots, navigation/path requests, orders, actual enemy/hit/timing/damage, ownership, RNG, shared detachment HP/casualty behavior. No change to M01 close-range Attack backstep, normal Move, formation, arrival, turning, collision, stop distance, combat reach, weapon mesh dimensions or real enemy profile. Keep established grounding, body and friendly weapon/shaft clearance (A07 tested .19 body/.05 boots/.07 weapon/.15 lowered shaft, where applicable). No silent weakening of safety tests. No new pathfinding, reservations, movement positions, individual simulation entities, wire fields, scans across all enemies or rendering batches. Reuse A07/CP1 bounded state and existing builders. No production or Campaign changes.

### 6. Focused delivery, not a new research project

One implementation pass and at most one short targeted tuning round. Test actual normal-speed/zoom appearance early before spending time collecting metrics. Start with the existing A07 harness, source components and runner in the pinned report; adapt only deliberately changed visual criteria in a new fixture/result set, never overwrite old evidence or weaken safety/authority tests. Do not run an extended all-legacy campaign.

- Both roles: no threat to ready at normal movement, hold, withdraw and re-enter; show the slow draw, especially spear horizontal retraction. Check midway-interrupted draw during genuine combat, repeated strikes with direct recovery, loss of target and no idle rise/reset during ordinary strike. Guard alone produces no strike/gameplay hit.
- Both roles direct Attack and Move-then-Attack: opening and at least four actual hits where feasible, settled and post-backstep. Report per-cue living/nearby/safe/reserved/started/completed count and reasons for excluded or missing strokes. Aim for visibly active nearby members and no unexplained silent damage. Check against A07 silent cases specifically. Do not grade by exact enemy mesh contact. Check at RTS scale for obviously distant swings and participation; if genuine proximity and safety cannot produce a credible visual response, report rather than broaden movement or authority scope.
- Representative casualty, obstruction, target death/cancellation, reverse/reissue, no-threat march and variable frame step; exact paired authoritative parity vs A07 and protected M01 movement, existing friendly and ground checks. Brief cost smoke (bounded work, draws, paths); state environment and limitations. No new universal performance claim.
- If safe and authority-preserving, provide one candidate for owner playtest even if visual problems remain; label them candidly. If hard safety or authority gate fails, preserve evidence, no unsafe claimed passing playable. Stop after bounded tuning, no new analysis cycles.

Deliver one clean-built standalone HTML, suggested `artifacts/P-VIS-03-P02-C09-A08/Veilwards_P-VIS-03-P02-C09-A08_Simplified_Melee_Solo.html`. Use existing `tools/build_miniature_melee_recovery.py` workflow or an isolated successor, preserve exact source-to-artifact relationship; no manual generated HTML edits. Publish pinned A08 and A07 comparison links, normal zoom/speed clip and concise report in `evidence/P-VIS-03-P02-C09-A08/README.md` including actual visual timing/eligibility, coverage/exclusions, safety/authority results, performance limitations, chosen source/implementation/delivery SHAs, runtime/full trees and independently cleaned rebuild/download SHA-256. Verify remote publication. Record explicitly that this was the owner's simplification amendment for subsequent Central Management reporting, not a previously approved A07 continuation. No merge, integration or release. Full Campaign, crowd, physical device and multiplayer qualification deferred. Stop for owner review.
