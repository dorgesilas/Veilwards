# VEILWARDS — P-VIS-03-P02-C09
## Adaptive Combat Frontage — isolated visual experiment
**Recipient:** Codex · 28 December 2026  
**Authorization:** Initial, narrowly scoped viewer-local experiment for owner A/B playtest. No integration or release.

### 1. Purpose and accepted reference

The owner likes the corrected movement and the post-MOV-02 formation review. Organic marching is already sufficiently close; it is not a new milestone. Do not reopen arrival, turning, comfortable rest or spacing recovery. Small marching polish can be proposed separately only if a concrete, cheap improvement is evident.

The next owner-approved visual direction is **adaptive combat frontage**: soldiers should occupy useful available space at contact rather than concentrate unnecessarily toward the target center. Against a broad enemy group, a loose near-side frontline and supporting rear ranks should emerge. Against a lone or depleted enemy, nearby available side positions can naturally create a partial surround. This is not an encirclement or flanking gameplay mechanic.

Work only in **dorgesilas/Veilwards**. Follow AGENTS.md, DEV-EFF-01, the source map and relevant contracts. Use the exact isolated corrected C08 reference, not main, uncorrected C08, C06 or the integration branch alone.

| Reference | Identity |
|---|---|
| A — latest owner-preferred visual baseline | `e440f31b103533fdff2f17d25a8baa36621e1f7c`, branch `experiment/mov-02-c08-playtest`, src tree `924d2edd75e3f0795e7ab08ea40e61c132d5f74a` |
| Rebuilt A | `Veilwards_MOV-02_C08_Continuous_Arrival_Solo.html`, 2,610,212 bytes, SHA-256 `d3b5ec4f877a08ed7296b5833af3d963ae59127137e19882053eaf13ac5edc25` as reported in latest review; verify clean build and explain any genuine provenance-only difference. The original owner-played bytes were unavailable. |
| Accepted formation review | [Post-MOV-02 review](https://github.com/dorgesilas/Veilwards/blob/c993b50fb58c09419bc1a9292c6d14466eb7f59d/docs/P-VIS-03/POST-MOV-02-REVIEW/README.md), commit `c993b50fb58c09419bc1a9292c6d14466eb7f59d` (documentation only). |
| Arrival fix, integration candidate | [Draft PR #21](https://github.com/dorgesilas/Veilwards/pull/21), head `a3931c40f97ef2715cefbfc5565e116be39b83db`, open/draft/unmerged when checked. Keep pending integration separate. |
| Historical C08 evidence | [Candidate report](https://github.com/dorgesilas/Veilwards/blob/b824f8354e3dceafd9237a91f6ad2ba985a365db/evidence/P-VIS-03-P02-C08/candidate/REPORT.md), PERFORMANCE.md and RUN.md in that directory. |

Branch C09 from pinned A, preserving the A source/builder and artifacts. Read the brief post-MOV-02 review, C08 pertinent combat/cue limitations and the actual generated runtime. Existing C04–C08 opt-in builders progressively amend original source; do not infer lab behavior from unmodified engine alone. Use `tools/build_miniature_arrival.py` and pinned Three.js modules per RUN.md. The corrected A already includes MOV-02; do not reapply the fix. No requirement to rebuild all historical milestones.

### 2. Short preflight — prove the remaining problem first

Do not repeat the C08 failure of solving a proxy. At normal RTS zoom and speed, inspect corrected A using a small set of genuine combat orders, both Vanguard and Spearman:
- Several nearby enemies forming a plausible wide frontage.
- One enemy and a small/depleted cluster.
- Contact near terrain or friendly bodies; change of target, a kill and brief withdrawal/reissue.

Use existing Training controls and/or minimal isolated, repeatable Training-only setup fixtures for these cases. Make the same target layout, HP/invulnerability, role, commands, camera and cadence available in A and B. No new enemy production model, combat logic, balance, map, authority or additional simulation entity type. If the existing fixture cannot show the intended difference, disclose it and build only the smallest setup needed for a fair A/B, with a clear distinction between playable controls and diagnostic injection. Confirm that dummy invulnerability explains non-decreasing HP if relevant; do not change combat to address that.

Trace root and displayed member positions, goals, actual target/cue owners, available lateral space, peer/target distance and weapon lanes around approach and contact. Inspect the existing near-side `occupationGoal` / `planOccupation` in `src/engine/04_world_camera_and_rendering.part`, `organicContact` / `organicStroke` in `src/experiments/miniature/organic/occupation.part`, C04 `fluidStep` and C06/C08 plant/anchor hooks. The original planner already computes a target axis, lateral positions, spear rear ranks and claimed/nearby clearance; organicContact ranks first/second/third from logical offsets and only arms the first two on a fresh real cue. Establish what is already present in the generated corrected build.

If the relevant cases already look good, deliver the evidence and recommend no work. If the problem is a small existing goal/clearance issue, correct only that. Do not erect a new planner just because this is a new milestone. For a concrete visible deficit, proceed within the approved limits below. If the cause cannot be explained or a safe narrow correction is not possible, stop for owner review with a short diagnosis instead of spending another full usage window.

### 3. Approved behavior contract

**Adapt to space, not a prescribed shape.**

- Prefer a nearby, compatible and legally reachable visual engagement position, retaining stable member identity. Distribute along the enemy-facing edge where room permits; preserve an understandable frontline and support behind. Do not force a perfectly straight line, equal spacing or assigned polar ring.
- When the near side is crowded, free figures may take an available adjacent lateral position using a small, continuous local step. A lone or few enemies may naturally acquire a partial surround if they can be approached safely from nearby positions. Let a battlefront contract after enemy losses. **No deliberate circling around the rear, no path search or mandatory full ring, no long detour just to fill a slot.** Surrounding is an emergent visual result, not a requirement when the local envelope or terrain makes it impossible.
- Keep target identities and actual combat cue ownership. A group may visually occupy space adjacent to a broad contact, but may not show a damaging strike at an enemy other than the target of the represented real action. Non-selected soldiers may hold an appropriate weapon-ready/support stance instead of fake extra strikes. Do not imply that every visible figure attacks on every cue. Preserve existing spear front/rear readiness and reach.
- Prefer moving genuinely free, unreserved members. Respect selected/queued, committed, held, finishing and retracting cues, spear shaft lanes, C06 grounded pivot and C08 anchor transitions. A free soldier must not have to teleport if selected unexpectedly. Keep existing logical positions/assignment and ranking dependencies stable or demonstrate exact cue owner/timing parity. Avoid new state duplications or a second increasingly complex correction layer.
- Reuse the existing occupation goal, bounded local movement, peer links, terrain tests and clearance mechanisms where suitable. Stable positions, small hysteresis and finite candidate work; no unnecessary reassignment every update, oscillation, clumping through a target, crossovers or idle shuffle. Adapt only to meaningful changes (contact, local opening, target motion/loss, roster change). Movement, Hold, withdrawal and reissues take priority. Allow temporary visual compression when constrained rather than block a detachment, force pathfinding or break its cohesion.
- Maintain actual terrain/grounding, visual bounds/leash, existing safe target and weapon clearances, readable flag and unit identity. Keep limited displacement and controlled support-foot/gait transitions. No mechanical change to spacing or root collision. No added attack bonuses, flanking rules, reach, attack eligibility, new attacks, combat damage or chase/retreat penalties.

**Important guardrail:** this assignment does not relax protected-pose contracts beyond the already authorized C08 viewer-local anchor handoff. Active attacks must retain relative weapon/boot motion, cue target, timing, facing and credible reach; preserve the existing exact strong-swing/world-position checks where applicable. Prefer placing free figures and using the existing safe handoff unchanged. If the intended frontage requires changing fighter selection/eligibility, attack cue timing, committed absolute poses outside the C08 exception, authoritative positions, combat scoring or reach, stop and report that exact conflict with a short example. Request separate owner/Management decision; do not introduce an unrestricted visual or mechanical exception to make the test pass.

### 4. Scope and implementation boundaries

One reversible default-off viewer-local candidate on a separate experimental branch, corrected Training Solo Vanguard and Spearman Alpha initially. Use the existing C08 opt-in build chain and the smallest compatible source amendment. Preserve baseline behavior outside actual contact and return cleanly to existing travel/rest. No MOV-02 or C05 policy changes; no changes to host authority, navigation, destination distribution, collision, network/save fields, player controls, capture, hero, ranged, healer, Knight, enemy or Campaign runtime. No wider roster rollout, new individual pathfinding, rigid-body collision, global all-pairs scans, unbounded retries, or heavy per-frame allocation. Reuse bounded local neighbor/claim data. A broad organic-movement redesign is deferred.

Organic marching polish, retreat timing/penalties, hit reactions, VFX, shield models and idle shuffles are **not** part of this candidate. Do not bundle them. If a minor trimming opportunity is obvious, simply record it separately.

### 5. Lean verification, then owner review

**Stage 1: smallest safe playable first.** Reuse existing A, use a narrowly targeted runtime change, build early. Compare A/B at normal speed/RTS zoom with camera fixed for useful evidence. Include both roles, equal/broad vs single/small opposition, casualty contraction, constrained space, target change, surprise contact, withdrawal, and an ordinary empty move/reversal/stop to show no movement regression. A few reproducible cases are preferable to hundreds of thousands of unrelated samples. Add a targeted deterministic parity check for the chosen cases across 20 ms, 40 ms and irregular ticks: commands, root motion, canonical gameplay/RNG/events, fighter selection, real cue target/order/timing, hits/damage, protected animation motion and appropriate world-position/reach, local/peer/weapon/terrain bounds. Check no new snap, prolonged shuffling, artificial strike, loss of responsiveness or path request. Sampled clearance is not proof of collision-free motion. Reuse exact-valid prior results only; do not lower tests or claim unrun checks.

Provide lightweight cost evidence (actual changed code, bounded work, no new per-frame containers, relevant matched CPU if practical) and carry forward the open C06/C08 performance gate; no claim that ten figures or software Chromium qualifies 400 models/Android. Do not begin a separate optimization campaign.

Owner visual acceptance is the next gate, not a comprehensive release qualification. A technically valid candidate that does not visibly improve the combat frontage is insufficient. **Stop before expensive full historical/regression/performance campaigns until the owner has compared the playable and confirmed improvement.** For wider adoption later run the applicable full suites, larger representative crowd workloads, physical Android, co-op, excluded roles and integration review under separate authorization. No silent closure of inherited caveats.

### 6. Delivery

Publish A and B as verified, accessible uniquely named standalone offline Solo playables (B name `Veilwards_P-VIS-03-P02-C09_Adaptive_Combat_Frontage_Solo.html`), exact runtime source/build/parent/tree and SHA-256, clean-build correspondence, pinned GitHub download/file links. If A must be rebuilt, verify the above baseline and publish its identity; do not overwrite old artifacts. Candidate-only build, fixture and report changes on isolated branch only. Provide a short normal-speed matched combat clip and owner checklist, concise explanation of what actually changed, tests run and limitations, and explicit assessment of whether the broad front and natural partial surround read better. Report performance/authority risks still open. Do not publish a failed or unsafe candidate as successful; retain A and report blocker with minimal evidence.

**Stop for owner A/B review. No C10, integration, production merge, release or tracker edits authorized.**

**END OF ASSIGNMENT**
