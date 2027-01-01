# VEILWARDS — P-VIS-03 / P06-HEALER
## Mira & Acolytes — Deliberate Casting, Contextual Wand Standby and Recovery

**Recipient:** Antigravity (AGY) implementation department  
**Authority:** Owner-authorized isolated visual experiment, 1 January 2027. Deliver for owner review only.  
**Purpose:** Adapt the accepted role-specific animation language to healer Warbands. Make casting look intentional and alive without changing support movement, authoritative healing, recipient selection or gameplay timing. This is not a production integration or a gameplay redesign.

## 0. Exact accepted foundation and preflight

Repository: https://github.com/dorgesilas/Veilwards

P05 Archer was delivered and accepted by the owner for progression (“pretty good”; micro-tuning deferred). C10 melee was previously accepted for progression. Preserve both, including all prior experiments, source/build/test files and delivered artifacts. This is not a claim of production acceptance or physical-device validation.

| Identity | Value |
|---|---|
| P05 branch | `experiment/p-vis-03-p05-archer` |
| Executable source commit | `7e1c491fd2a5e65b41f8e73041668831fe9bb833` |
| Executable tree | `150a1edde211486e5f154455bbbcba7bb492a597` |
| Playable commit | `6abaab426e05b3d3e82a602c020394afc3692d0d` |
| Playable tree | `4249a9d69676464ab9dd8a3ae2c1ac663dbb48d7` |
| Receipt / branch tip | `a9ceeee49da038e98d477220062d45a4f6f6e258` |
| Receipt tree | `9942e4b3ebea461c32f30b6062ebbfa278755781` |
| P05 artifact | `artifacts/P-VIS-03-P05/Veilwards_P-VIS-03-P05_Archer_Solo.html` |
| P05 reported SHA-256 | `6b3de7cd6a5dac5027f6e1cc2d2613cee17ddecbb381b42a278562a296af77ca` |
| P05 reported bytes | 3,156,340 |

[Immutable P05 playable](https://raw.githubusercontent.com/dorgesilas/Veilwards/6abaab426e05b3d3e82a602c020394afc3692d0d/artifacts/P-VIS-03-P05/Veilwards_P-VIS-03-P05_Archer_Solo.html) · [P05 evidence and receipt](https://github.com/dorgesilas/Veilwards/blob/a9ceeee49da038e98d477220062d45a4f6f6e258/evidence/P-VIS-03-P05/README.md) · [P05 assignment](https://github.com/dorgesilas/Veilwards/blob/7e7b32ad9e76d599569bea8ac10bb9b2f578b648/scrolls/P-VIS-03/P05-ARCHER/README.md).

Management independently retrieved the exact Git commit/tree/parent chain and P05 tip, receipt and relevant source files at the executable revision. P05 test results, artifact bytes/hash and clean rebuild are reported by AGY; they have not been independently rerun in this room. Receipt reports P05 A/B/C authority parity, C10 preservation and 84/84 scoped engine checks, offline software-rendered browser checks. Do not mistake these for physical mobile performance.

This scroll-only branch is `scroll/p-vis-03-p06-healer`, created from the P05 receipt tip. Create implementation branch `experiment/p-vis-03-p06-healer` from **exactly** `a9ceeee49da038e98d477220062d45a4f6f6e258`. Verify ancestry, cleanliness, prior artifact hash and actual baseline build before writing. If the branch already exists, inspect its identity, preserve any work, and stop on ambiguity; do not overwrite. Do not develop on the scroll branch or on P05/main.

Read `AGENTS.md`, `docs/current-state.md`, `docs/architecture.md`, `docs/development.md`, applicable DEV-EFF-01 guidance, the contract map and relevant healing/lifecycle contracts, the P05 receipt and relevant existing tests. Use narrow source searches and current test discovery; never sweep archived experiments or generated files indiscriminately.

### Inherited code — inspected starting points, not a mandate to edit them

- P05 wrapper: `tools/build_small_duel_p05.py` composes C10, C09, and `build_dueling`; its comparison panel presently spawns archers/Wren and active enemy fixtures. P05 archer logic is explicitly gated to archer units and must remain intact. New P06 should extend the composed P05 builder with new isolated source, build and test files.
- `src/experiments/miniature/healer/{casting,movement,model,fixture}.part`: original Mira queue, support motion, rig and fixture. Do not mistake these older fragments for the final assembled behavior. The compiled chain applies later replacements.
- `tools/build_miniature_healer.py` hooks `authorizeMira` to actual positive healing actions (`healer-basic`, `focused-mend`), suppresses duplicate generic heal effects, trims casualties and draws existing pooled lines. `tools/build_miniature_ranged.py` adds support stations, personal visual range checks and wand meshes; `tools/build_miniature_unified.py` moves the wand grip to `secondGrip`. `src/experiments/miniature/ranged/{stations,wands}.part` contains the existing station and batched wand pieces.
- `tools/build_miniature_eligibility.py` introduces genuine cue live-recipient identity/eligibility; `tools/build_miniature_shared_motion.py` and `src/experiments/miniature/shared_motion/{friends,cohesion}.part` preserve C07 support awareness, station seeking, blocked alternate gaze and cohesion. Existing stable fighting ally awareness is a preview, not authority. Preserve the root eligibility and personal visual range checks exactly as assembled (historical handoff notes describe .8 personal range; do not hard-code a replacement from that note).
- `tools/build_miniature_captains.py`, `tools/build_miniature_stability.py`, `tools/build_miniature_articulation.py`, `tools/build_captain_facing.py` and `src/experiments/miniature/correction/facing.part` apply captain articulation, palms and final display facing. Inspect the **fully composed P05** definitions of `prepareMira`, `authorizeMira`, `nextGesture`, `releaseMira`, `drawMiraLines`, `equipMira`, `actionFacing`, `sampleMiniature`, captain pose/leg/arm and support arrival paths before changing anything. Confirm later hooks and actual drawn wand grip/origin; do not introduce duplicate palms or replace the rig.
- Original casting source reserves four reusable cues per figure, five figures per Warband, queues staggered per action, .46s cue window, three release thresholds at .15/.204/.258s, and pooled line snapshots with .21s rise, .025s handoff, .21s fall. Confirm these values in the composed baseline. Existing heal happens authoritatively before the cosmetic gesture; do not confuse visual release with healing application or hold a real heal until animation completes.

If the composed baseline differs materially from these observations, preserve actual baseline gameplay and report the discrepancy. Stop before changing a disputed rule. No production-source edits or prior-builder edits for this experiment; use narrow guarded hooks and existing pooled/batched geometry.

## 1. Approved visual contract — ten owner decisions

| Decision | Approved |
|---|---|
| P06-D01 B | Deliberate casting posture: gentle anticipation, purposeful compact casting, subtle weight shift and relaxed recovery. |
| P06-D02 C | Contextual standby: genuinely lowered wand out of combat, partially raised when observing a fighting ally, fully raised only for real cast. **Lowered is literally pointing down beside the body, never held horizontally across the waist.** |
| P06-D03 C | Compact **vertical** sweep from lowered position upward and a little forward, then gradual return. Not horizontal, no sideways flourish or torso twist. |
| P06-D04 A | Planted casting: feet stationary, subtle knee bend/weight shift while stationary. No cosmetic sidestep or backstep. |
| P06-D05 B | Complete compact upper-body gesture when movement begins; reduce body lean, knee bend, wand excursion. Locomotion/commands win lower-body and facing. |
| P06-D06 B | Mira slightly more pronounced wand lift, weight shift, recovery; acolytes smaller/simpler. Same mechanism, parameter variants only. |
| P06-D07 C | Smooth visual tracking before release; commit release direction throughout recovery; movement orders override. |
| P06-D08 A + spacing | Preserve three thin white streaks per eligible casting figure, increase horizontal footprint only, no change in streak count/length/thickness/color/lifetime or healing radius. |
| P06-D09 B | Brief raised hold immediately after release, then gradual lowering. Interruptible by movement and subsequent cast. |
| P06-D10 approved | Playable A/B healer comparison and adjustable streak-spacing slider, default proposal +20% for B. |

### 1.1 Standby and anticipation

- Maintain the existing rounded purple/cream acolyte and Mira identities, body proportions, wand asset, batched kit, captain + four follower representation and existing hand articulation. Preserve weapon handedness in the final composed baseline, grip, correct arm attachment and body proportions.
- Neutral: rotate the held wand/rod so its visible tip points genuinely downward at a relaxed diagonal beside the body. Elbow relaxed; not a horizontally held wand, raised upright wand or across-waist pose. Inspect both captain and follower from front/side at RTS scale and close view. Avoid intersection with robe/boots/terrain.
- Alert: consume existing valid awareness of the fighting ally/preview; lift partway, still clearly below casting pose. No new target queries. Do not enter a complete gesture or emit lines from awareness alone. Loss of valid focus returns smoothly toward neutral.
- Cast anticipation: drive from genuine eligible existing queued cue/spawned reservation; no prediction that fabricates a heal. Raise smoothly in compact vertical arc, with a slight forward reach toward actual recipient. Never make it a weapon swing or horizontal sweep. Restrained upper-body effort; reuse existing torso/arm pivots and feet.
- Use purposeful, eased gesture transitions; no new skeleton, IK, per-frame scan, scripted idle casting or continuously waving wand. Keep baseline staggered timing; captain parameter amplitude slightly higher than acolytes, not a synchronized captain-led animation. No arbitrary new visual RNG or gameplay RNG.

### 1.2 Actual release, hold and recovery

- Retain existing authorizations, cue identities and participant snapshot, queue capacity, range gates, line release schedule and exact valid/suppressed emission behavior. A visual raise can be aligned with the real cue without changing the heal timestamp. Keep the wand-grip-based visual origin consistent with the new pose (reuse existing transform/batch; do not duplicate palms). Streaks must never imply an unauthorized recipient or attack.
- Preserve the same three release thresholds for an eligible cast. Treat the first release as the visual commitment point; keep the direction locked through the remaining releases and the short post-release hold/lowering. For suppressed/invalid/dead cues, quietly settle without fabricating emissions. Existing personal-range authority and suppression are unchanged. Preserve line world snapshots once emitted (existing drops/cancellations must not be hidden by weakened gates).
- After the final release, momentarily hold the raised wand, then ease down toward contextual standby. Select small provisional hold/lower timing from the existing .46s visual envelope; preferably fit the existing cue lifetime. If extra cosmetic recovery is needed, keep it outside the queue reservation, immediately preemptible by the next genuine cue or movement. Do not extend `q.end`, consume additional cue slots, delay `nextGesture`, change line release timestamps, or delay authority. Report chosen timing and parameters in receipt; these are tuning candidates, not frozen values.
- Use existing gait/feet; no new action-triggered footSpace/bowFooting, step reservation, lateral displacement, hop, extra lunge, root-height snap or collision claim. Planted casting does **not** mean heroes may not move: preserve organic support station movement, legal repositioning, slot recovery, banner, actual root movement and existing perception. Do not disable a required baseline support reposition path under the guise of “planted”.
- If the unit is moving during a true cue, complete the original release sequence in compact upper-body pose with reduced excursion/lean/dip. Walk/turn animation and route/orders have immediate priority. Blend back to the appropriate standby/recovery without abrupt pose snaps; never hold the legs/root to finish a cast.

### 1.3 Direction and identity

- Use the existing current cue/actual patient identity (including valid live reference) and existing awareness for pre-release tracking, not an unrelated preview. Smoothly track a moving genuine patient if valid, preserving root movement and authoritative target choice. No snap, no new scan.
- Lock the actual displayed release bearing with first committed release. Maintain through recovery; a changed next preview must not cause mid-recovery twisting. Route/retreat overrides the display lock immediately using existing movement-facing behavior; finish remaining valid visual emissions from the moving compact pose. Rejoin normal facing smoothly when action ends. A new genuine cue may preempt recovery.
- Bind visual storage to actor, member identity and cue action ID, not a reusable queue object alone; reset on replay, death/retirement, casualty/remap and cue completion. No post-death releases, ghost particles, stale recycled IDs, fake casting or recipient redirection. Existing in-flight line snapshots remain independent.
- Render multiple times at the same simulation time without advancing transitions or duplicating releases. Keep changes in presentation only: do not feed display yaw into occupation, reach, targeting, direction/trajectory of real effects, navigation or authority.

## 2. Healing effects — exact preservation except wider footprint

In the existing `releaseMira`, falling streak coordinates use horizontal offsets relative to the committed recipient's recorded point (original x offset .056*(index-1)+.019*(slot-2), z offset .03*(slot-2); confirm assembled source). Preserve original distribution, world center/recipient and three streaks; multiply only recipient-relative horizontal offsets by visual spacing factor. Default B **1.20×** (120% of prior spacing). This spreads the landing footprint to cover a slightly larger area around the same patient. Keep rising streaks originating at the actual displayed casting wand/grip, not unrelated positions. Do not enlarge, duplicate, recolor or lengthen any streak or change rise/fall/handoff, opacity, linewidth, pool capacity, number of batches, healing range, area/target set or actual application. No purple color, additional tip glow, extra particles, trails or impact burst.

For viewer B, expose live spacing slider, proposed moderate range 80–150%, initial 120%, clearly labeled relative to old spacing and with 100% obtainable. The precise slider range is a viewer engineering choice, not gameplay or a final VFX spec. Do not retarget already emitted world snapshots when adjusting it. A always uses original 100% spacing and old pose; disable or hide slider in A. Replay preserves chosen settings and camera. If the original offsets are asymmetric, scale the existing offsets around the original recorded patient center; do not invent an elaborate circular emission pattern. No new rendering pass or material.

## 3. Isolated playable A/B experiment

Use a new P06 builder wrapping the already composed P05 output; introduce new P06 controls and minimal guarded substitutions. Use existing supported fixture spawn/selection/wound mechanisms and real active imported enemies. The P05 Archer lab is currently archer-specific, so do not simply rename an archer to healer; create an actual `hero:healer` Mira + four acolytes and actual friendly combat recipients (e.g. existing melee Warband/archer). At least two patient candidates, one able to fight while wounded, including position change and range boundaries. Reuse existing drill `spawnMira`, `woundRole`, `moveFriend` or equivalent existing Training helper where compatible. Use real ordinary heal and Focused Mend, not scripted visual emissions or fake healing. Put player control of Mira and at least two friendly patient candidates within reach. Use the normal real enemy AI and genuine wound controls, with invulnerability optional and clearly labeled. Ensure healable damage is possible even with default protection controls; include lethal/protection-off scenario. Do not replace support combat or gameplay with test-only logic.

| Mode | Behavior |
|---|---|
| A — Previous healer | Exact inherited P05-composed support visuals, animation and 100% line spacing in same fixture. |
| B — New healer (default) | All approved P06 casting changes, adjustable spacing default 120%; no attack footwork. |

Same fixture geometry, seed, orders, authority and time window across modes. P05 archer mode C behavior remains accepted and unmodified when archers are present; if inherited lab-activation gates are involved, explicitly preserve the same archer behavior in both modes and test P05 separately. C10 melee preserved; no other modes/feature redesign. Keep normal camera, desktop/touch input, selection and order controls, HP visibility, invincibility options and deterministic replay where feasible. Keep panel collapsible and unintrusive on portrait/landscape. Provide clear wound/selection/move/focused-mend controls using existing gameplay APIs, not a new combat mechanic.

## 4. Verification and acceptance gates

1. **Identity and preservation:** Verify actual branch parent and pinned tree, P05 artifact hash and compile. Do not edit P05/C10 prior sources, tests, evidence or artifact; compare path diff and preserve baseline. Build exact candidate from clean executable commit twice in independent clean archives; byte equality, complete commit stamp/dirty=false and unique buildId plus SHA-256, byte count. If legacy stamp limitations occur, disclose and use existing deterministic stamp tooling rather than change shared build system.
2. **A/B parity:** Actual stamped artifact. For identical seed/orders and simulation horizon, compare authoritative action IDs/source (ordinary vs Focused Mend), heal recipient IDs, effective/restored HP, amount, application timestamps, cooldown/cadence, eligibility/distance, casualty participants, root position/path/navigation requests, unit/target state, damage, ability and move/stop behavior. Include multiple wounded allies, full-health ally, self heal if existing, moving caster and patient, near/outside root eligibility, local visual personal range boundary, death/retirement and casualties. Mode B must preserve authority and inherited support movement/eligibility; spacing at min/default/max changes only position of falling VFX. No new recipient preference policy. Report exact diff on failures, do not reduce test coverage or change baseline to pass.
3. **Cue & effects:** Include counters and trace by actor/action/member/index for eligible, suppressed, cancelled, emitted and landing effects; preserve timing/order/count, immutable recipient center, release origin from actual displayed grip, visual range gating and existing pool/drop behavior. Prove no duplicate, phantom or post-death lines; no new effect on preview alone. Verify widths/length/lifetime/colors and 1.0 vs 1.2 horizontal offset ratio. Verify no gameplay change when slider modified mid-flight. Confirm genuine recipient changes and moving patient do not redirect previously emitted lines.
4. **Animation:** Exercise neutral (tip down, not horizontal), contextual partial raise, real vertical sweep, release, brief hold and gradual lower. Compare actual wand tip angle/path, grip attachment, captain/follower amplitude, foot grounding and movement-override behavior; inspect stationary, walking, successive cues, blocked support post, target loss/change, cast while moving, Move/Stop/retreat at each phase. Confirm no attack step/backstep/lunge; preserve natural support station movement. Pre-release smooth tracking; release-facing lock across recovery except movement override. No phantom anticipation/pose sticking, abrupt snap, excessive dip/twitch, robe intersections or floating. Confirm several members stagger rather than all gesture at once. Render idempotence at unchanged time and replay/reset. Normal RTS zoom is primary; close-up is diagnostic only.
5. **Preserved tests:** rerun relevant P05 archer suite against its pinned artifact and C10/C09 preserved suites as applicable using existing test commands; rerun scoped engine checks selected via current test inventory covering healer/healing, restoration, ability, targeting, movement, damage/casualty/lifecycle and orders. Report exact commands, counts and any inherited failures separately with reproduction; do not assert a check passed unless run. If baseline failure blocks attribution, compare baseline and candidate same fixture before reporting.
6. **Performance:** matched A/B small support battle benchmark with moving, stationary and combat/casting portions; same scenario/time/seed/settings, warmup/repetitions. Report median/p95 CPU, allocation traffic, draw calls, triangles, particle peak, nav requests and any hot-path cost including support scans; zero new joints, solver requests, gameplay RNG, networking and per-frame allocations attributable to pose feature where feasible. Keep batching, shared geometry and pooled lines. If meaningful regression, narrow source and tune once; report remaining limitations honestly. Small software measurements are not real phone performance; 50/100/200 active figure large-battle/regiment validation is later, not a release gate claimed here.
7. **Offline browser:** current stamped Solo HTML on desktop and emulated touch portrait/landscape. Verify A/B switch, slider, wound/selected patient, camera, replay, real orders, no console/page errors or network runtime dependencies and no UI clipping. Show normal-speed synchronized A/B video/screenshots using active enemies and actual Mira + acolytes supporting allies; include patient-wound/heal, walking cast, directional change and a close-up diagnostic of grip/tip/lowering. Label settings. Distinguish software renderer vs hardware and do not claim physical Android or public-network multiplayer verification.

One reasonable visual/technical tuning pass permitted within this contract. If changes would require broader authority, rig or support-motion refactor, stop and report; do not extend the assignment.

## 5. Delivery and stop condition

Publish only on `experiment/p-vis-03-p06-healer`:
- New isolated source, e.g. `src/experiments/miniature/small_duel_p06/`, `tools/build_small_duel_p06.py`, `tests/miniature/small_duel_p06/`, unique artifact `artifacts/P-VIS-03-P06/Veilwards_P-VIS-03-P06_Healer_Solo.html` and unique buildId `P-VIS-03-P06-HEALER`.
- Exact immutable raw and GitHub blob URLs; executable commit/tree, playable commit/tree, final receipt commit/tip, byte size, SHA-256, clean independent rebuild evidence, stamp and source-to-artifact correspondence. Commit executable source first, artifact from that exact clean commit second, evidence/receipt last; no generated artifact masquerading as source.
- `evidence/P-VIS-03-P06/README.md`: concise completion report including A/B demo, normal-speed video/keyframes, deterministic traces, performance comparison, offline browser logs, known inherited/deferred limitations, chosen tentative timing/spacing and any trade-offs. State actual tests and environments; distinguish technical verification vs owner review. Deliver direct playable HTML, not just video or code.
- Do not modify main, integrate production, claim owner acceptance, freeze P06, extend to regiments or mounted Knights, redesign healing logic (including designated patient/sticky selection), adjust healing amount/range/target/cadence, introduce new networking or physics, or reopen accepted P05/C10. No sound work, HP/death presentation redesign or new VFX system.

**Owner review question:** Do Mira and the acolytes look like deliberate, calm healers — wand truly down in standby, modest vertical lift, actual white healing streaks spreading slightly wider over their patient, brief raised hold and relaxed lowering — while moving fluidly on command and healing exactly as before? Stop at owner review. 
