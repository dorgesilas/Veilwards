# VEILWARDS — C09-A04-M01
## Central Management authorization request: deliberate melee engagement spacing
**From:** Player Visual / Animation department
**To:** Central Management
**Date:** 28 December 2026
**Status:** Recommended design for Management decision; not implementation authorization.

### 1. Decision requested

Authorize (or amend/reject) a small isolated experiment in **player-issued explicit Attack from excessively close range** for Vanguard and Spearman regiment detachments. Preserve ground Move semantics, normal direct Attack approach and all existing attack range, damage and timing rules. A deliberate Attack issued too close may request a short, grounded outward reposition toward a comfortable engagement band while maintaining combat-facing presentation. Enemy approach alone must never cause such retreat.

This is proposed option C (hybrid), selected as the departmental recommendation after the owner asked for the best fit for the project's organic, miniature-soldier combat direction. Earlier option A (no movement changes) was accepted before the independent Claude audit prompted reconsideration; do not interpret either the earlier choice or this request as authorization to edit shared gameplay. The owner remains final authority. Codex implements; Claude is an independent auditor, not the implementer.

### 2. Evidence and exact source identities

- [R01 engagement position report and traces](https://github.com/dorgesilas/Veilwards/tree/f4749b50bd013453caf87dbcdb871a8405c47a92/evidence/P-VIS-03-P02-C09-A04-R01), published `f4749b50bd013453caf87dbcdb871a8405c47a92`. Read README.md; this is the primary technical evidence.
- Corrected C08 accepted movement reference: `e440f31b103533fdff2f17d25a8baa36621e1f7c`, src tree `924d2edd75e3f0795e7ab08ea40e61c132d5f74a`; [pinned playable](https://github.com/dorgesilas/Veilwards/raw/0a6e55becb6ae12489e3e7f8be2c591b756b1dc1/artifacts/MOV-02-C08/Veilwards_MOV-02_C08_Continuous_Arrival_Solo.html). SHA256 reported `d3b5ec4f877a08ed7296b5833af3d963ae59127137e19882053eaf13ac5edc25`. MOV-02 draft PR #21 remains separate; no merge requested.
- A03 unaccepted presentation reference: implementation `d7c70fc57ad13464438ffe1a2b9ac1e6a88e4c6b`; [evidence/playable](https://github.com/dorgesilas/Veilwards/tree/6e19a8102f02fbf805859078f6240a8bb39131a6/evidence/P-VIS-03-P02-C09-A03), review commit `6e19a8102f02fbf805859078f6240a8bb39131a6`; reported SHA256 `7d83ce60b86e5fe5f0147dbd5d4e2fb6252bb27021211de0142312a5d3118cfa`. A03 has unresolved weapon clearance/visual reach findings; do not promote it as the accepted baseline.
- Repository: dorgesilas/Veilwards. Applicable contracts include v4.43 tactical order intent, v4.45 multi-selection and established movement/navigation/host authority contracts. Management should reconcile with its current accepted integration baseline before authorizing; neither latest main nor a docs branch is automatically the accepted runtime.

R01 reported the following paired measurements for a single stationary Training wisp, flat terrain, 40ms updates, 14 paired C08/A03 cases:

| Centre-to-centre distance, tiles | Vanguard | Spearman |
|---|---:|---:|
| Existing legal attack range | 1.45 | 1.90 |
| Nominal direct-approach settle distance (range minus 0.12) | 1.33 | 1.78 |
| Measured direct Attack stop (four cardinal directions) | 1.316 | 1.745 |
| Measured Attack-Move stop (one direction) | 1.316 | 1.757 |
| Ground Move to occupied tile, followed by Attack | 0.760 | 0.760 |

Roots never crossed to the far side or reached the enemy centre in the measured cases. Existing footprint collision stopped ground Move at 0.44 + 0.32 tile. Attack accepts any distance inside legal range; it does not impose a minimum. The original owner input sequence is unknown: close-start appearance reproduced, not proof of the cause of every observed overlap. The displayed Vanguard member came within 0.327 tile of the wisp centre (navigation radius 0.32); navigation radius is not mesh clearance. Flag is separately offset from authoritative root. No evidence justifies increasing normal approach distance. The department read the report/source patch but has not independently rerun simulations.

Source analysis in R01 locates `manualTargetRoute` and `pursueTacticalTarget` in shared tactical movement/combat, existing range checks and collision substeps; reuse established mechanisms. A03's local formation arc uses home-relative offsets, claimed goals and clearance, but does not reserve persistent fighting spots or move authoritative roots. The reported A03 2,000 paired updates at 40ms are not full qualification.

### 3. Proposed narrow contract (for Management approval)

- **Ordinary Move:** unchanged, including deliberate close positioning. Do not silently convert a ground Move on an occupied tile into Attack. Preserve order queue, formation marching, navigation, capture/hold and existing collision rules.
- **Ordinary Attack from outside range / Attack-Move / autonomous combat:** unchanged. No continuous minimum-range rule; no automatic retreat when enemies approach, when targets move closer or when a target is acquired passively. No kiting assistance or range buff.
- **Fresh explicit player Attack against a valid enemy from materially too close:** a melee detachment may initiate one bounded, safe outward step along its existing approach/contact side, toward a comfortable band within actual legal weapon range. Use configured role/stat range and the existing settle inset, not hardcoded observed 1.316/1.745 values. Proposed nominal targets for current configurations are 1.33 and 1.78 tiles. For a first isolated stationary-target experiment only, a possible inner trigger is nominal target minus 0.18 tile (1.15 and 1.60), with a small settle tolerance around the nominal target (suggest +/-0.06, clamped within legal range). These are **proposed tuning choices, not existing mechanics or approved balance values**; Management may choose different thresholds or delegate tuning to the experiment. Need enough hysteresis to avoid repeated movement from insignificant distance differences; no re-trigger while already executing or satisfactorily settled. Not mandatory to hit an exact decimal.
- **Player agency and safety:** explicit new Move/Hold/withdrawal, order replacement, target loss or unsafe movement cancel the adjustment promptly. Remain on same contact side, no orbit or side swapping solely to find a retreat path. If behind is blocked, unsafe, would violate hold/capture/order constraints or leave legal engagement range, hold and fight rather than detour or stall. During the initially authorized stationary-target experiment, a moving target during the step should cancel the adjustment and return to ordinary pursuit/attack (no automatic repeated backstep). Preserve existing attack eligibility/scheduler; do not suspend damage, add bonuses or extend range to disguise movement. Actual attack opportunities may legitimately differ through movement and must be measured, not called parity.
- **Presentation:** grounded short backward walk at believable bounded pace, maintaining enemy-facing presentation and weapon readiness where feasible, with no instant flip, teleport, slide or new snapping. Existing committed strokes/target cues and relative weapon motion respected. Do not introduce a new global retreat mechanic, individual pathfinding/rigid-body collision, or overhaul C05–C08. Visual representation stays viewer-local; authoritative step is host-owned through existing route/order/position replication. If additional proof or narrow animation contract change is required, state it explicitly.
- Initially isolate Vanguard and Spearman Alpha in Training Solo, stationary enemy, explicit target order only; other regiments/warbands, heroes, enemies, ranged/healer/Knights, Campaign, normal pursuit, autonomous engagement and multiplayer rollout excluded until separately qualified. Determine whether the production class profile and eligibility guards align with source contracts rather than hardcode by UI label.

### 4. Risks and scope limits

The change is genuine tactical movement, not pure presentation. From 0.76 to nominal settle distance means about 0.57 tile travel for Vanguard or 1.02 for Spearman. These are geometric estimates, not measured time or legal routes. It may alter hit timing, incoming damage, pursuit, capture occupancy and congestion. A deliberate single adjustment is less risky than continuous retreat or changing Move semantics, but may still feel unresponsive. Management should explicitly decide if the tradeoff warrants a short playtest. No changing universal collision, range formulas, attack eligibility or networking to force success. No per-frame expensive path search, member path requests or repeated retries; use existing order/replan constraints and local clearance. No production integration/release.

### 5. If authorized: proposed execution and acceptance order

1. Separate opt-in experiment on exact approved corrected C08 source, preserve original artifacts. Prefer testing movement independently first rather than bundling A03's unaccepted arc. A03 may be shown as a separate visual reference. Use existing corrected C08 build chain and pin clean-build source identity. No need to reopen C04–C08 arrival/turning or solve A03 weapon issues in this stage.
2. Small decisive A/B Training playable early: ordinary Attack from four directions both classes must remain unchanged; Move then explicit Attack too close shows a single, grounded, facing-preserving step; enemy closing without explicit command still fights in place. Include blocked rear, repeated Attack, target moving/lost, player interruption, close-start with multiple allies/narrow space, capture/hold context. Separate expected changed traces from unchanged scenarios. Report root travel, first hit and damage opportunities, cue count, ground/weapon/body presentation, path requests, responsiveness. Test varied timing with targeted checks; no full expensive qualification before owner agrees it is worthwhile. Do not relax unchanged gameplay or animation tests. Existing A03 experimental clearance warning exception is not a release waiver and does not silently extend to this new candidate.
3. Deliver standalone uniquely named A/B playable, short matched normal-speed RTS view, tests/limitations, exact source commit/tree, SHA256 and clean build correspondence, pushed isolated GitHub branch with evidence and pinned links (not local-only). Stop for owner/Management review. Later full applicable regression, representative crowd and physical Android, actual co-op/host-client verification and integration decision needed.
4. **Defer individual fighting-spot experiment** (one free soldier per useful nearby spot, persistent while usable, cohesion limit, role-dependent support/flank) until this movement trial is accepted or explicitly abandoned. No new formation planner or C10 in this assignment. If Management rejects the authoritative change, preserve corrected C08 movement and return to the viewer-local fighting-spot experiment without further movement investigation.

### 6. Requested response from Central Management

Please return a short authorization or rejection scroll explicitly stating:
- Approve hybrid C for an isolated prototype, amend its scope/trigger/band, or retain existing movement.
- Exact source baseline and ownership boundary; whether the test uses the proposed nominal targets/trigger or another band; treatment of active combat cues, blocked paths, reclicks, move/hold/capture and moving-target cancellation.
- Explicit acceptable intentional deltas vs protected invariants and required verification/acceptance gates.
- Whether Codex may implement directly after this decision. No production merge or release authorization requested.

The goal is a convincing organic melee engagement in Veilwards while preserving player control and mobile performance. We are not recreating another game's exact mechanics. Avoid further research unless a concrete contract conflict requires resolution.

**END OF MANAGEMENT REQUEST**
