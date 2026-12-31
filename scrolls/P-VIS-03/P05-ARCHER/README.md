# VEILWARDS — P-VIS-03 / P05
## Archer Animation Adaptation — Elevated Bow Preparation, Deliberate Recovery & Compact Sidestep

**Recipient:** Antigravity (AGY) implementation department  
**Authority:** Owner-authorized isolated visual experiment. Deliver for owner review only. No production integration, default-branch changes, design freeze, or release.  
**Purpose:** Adapt the accepted C10 animation language to ranged archers without copying melee footwork or changing authoritative ranged combat. Make the archer visually prepare, draw, release, recover and wait in a readable rhythm, with a simple optional sidestep.

## 0. Source identity, preflight and boundaries

Repository: https://github.com/dorgesilas/Veilwards

Use the latest delivered C10 implementation as the accepted visual reference for this assignment. C10 has been delivered on isolated branch `experiment/p-vis-03-p04-c10`; its evidence receipt reports 157/157 C10 checks, 102/102 preserved C09 checks, and 84/84 scoped engine sanity checks. Owner has tested the build and reported that the Spearman now works well. This is sufficient to proceed with Archer adaptation; do not reopen C10 or modify it.

| Identity | Value |
|---|---|
| C10 executable source commit | `921f047d77c64c9d30c045af456460f5964db94f` |
| C10 executable source tree | `714ed6eacf6cdaa3e25d0b4ab94929946a14ec9b` |
| C10 delivered playable commit | `bb37e9ee7b356504a5a6ddcc7a24ec7720a2ca4a` |
| C10 delivered playable tree | `e0a8c49d4bb1e847b1fa42e2b3ae77e61712560e` |
| C10 evidence/receipt branch tip | `4b06a101898b33c15dc1814e2141f3f796eebc6e` |
| C10 artifact | `artifacts/P-VIS-03-P04-C10/Veilwards_P-VIS-03-P04-C10_Small_Duel_Solo.html` |
| C10 artifact SHA-256 | `9b0d89f1e8b31b23717b6e5ba92a77ce319c98809479dca6b7121ac3b457adb8` |
| C10 artifact size | `3,119,801` bytes |

This documentation branch is based on the C10 evidence tip above. Create a separate implementation branch `experiment/p-vis-03-p05-archer` from that exact tip. Verify ancestry and source identities. Read repository `AGENTS.md`, `docs/current-state.md`, `docs/architecture.md`, the relevant ranged/archer contracts from `docs/contracts/README.md`, applicable development guidance including DEV-EFF-01 if present in the repository, the C10 receipt, and the exact archer attack/animation/visual source and tests. Find the existing archer model rig, bow/string hand articulation, firing/release event, projectile spawn, ranged cadence, target-facing and current movement/occupation behavior before changing anything. Do not assume the C10 melee implementation is directly reusable for ranged units.

Preserve C10 and all previous sources, tests, artifacts and branches unchanged. Build P05 in isolated new source/build/test/artifact paths using the narrowest supported extension of the current Small Duel laboratory. If no Archer-capable Small Duel fixture exists, add only the minimum isolated viewer coverage needed; do not refactor shared production architecture to create one. Stop and report if the pinned source or relevant archer contract is ambiguous.

## 1. Approved Archer visual language

The owner has approved the following design direction through discussion. Implement it as a lightweight, role-specific adaptation of the C10 principles: anticipation, attack, recovery, ready posture, smooth facing and controlled variation.

### 1.1 Standby — relaxed, bow lowered

- The bow rests diagonally lowered, not permanently aimed or held at the elevated firing angle.
- The drawing hand gradually approaches the string/ready grip in a restrained preparation gesture.
- Standby motion is subtle and slow, moderate intensity: readable at close view but restrained at normal RTS zoom.
- Do not repeatedly draw the string fully, mime continuous firing, or run an exaggerated idle loop.
- Standby is bounded by the existing ranged engagement/attack state and yields to movement, disengagement, target loss, death, and other higher-priority actions.

### 1.2 Early anticipation — raise the bow

- Begin gradual visual preparation early as the next ranged attack becomes available under the existing cadence; do not wait until the firing instant.
- The bow presentation rises toward a restrained **25–30 degree elevated visual aiming pose** before release.
- This is a visual pose only. Do not alter projectile direction, ballistic arc, target point, hit registration, range, damage, cooldown, or firing cadence to match the visible angle.
- Avoid an impossible visual contradiction: use the existing shoulder/arm/torso articulation and target-relative presentation so the bow remains plausibly oriented toward the engaged target. If the existing rig cannot visually show the requested elevation while retaining plausible target alignment, report the rig limitation and propose the smallest cosmetic compromise rather than changing projectile trajectory.
- If the target changes during anticipation, retain immediate authoritative target selection but gradually rotate the body and bow presentation toward the current target. Do not snap.

### 1.3 Draw — compact rear-hand pull

- Use a compact but readable rear-hand pull to communicate string tension.
- The drawing hand moves backward moderately; it does not need to reach the face.
- Keep the bow hand, string hand and weapon attachment plausible. No stretching, detached hand, excessive shoulder rotation or new joints.
- Draw timing must fit the existing authoritative ranged attack event. The visual may begin early, but projectile creation remains on its existing event/timestamp.

### 1.4 Release — preserve existing ranged combat

- Preserve the existing authoritative projectile creation, shot count, attack IDs/timestamps, damage, target selection, range, cadence, cooldown and cancellation behavior exactly.
- The visible release should coincide with the existing shot event as closely as the current rig allows.
- Do not delay projectile spawn until the visual draw reaches its endpoint.
- Do not spawn additional cosmetic projectiles, duplicate the shot, or change the arrow's trajectory to make the elevated bow pose appear mechanically accurate.
- If the existing attack is cancelled, do not leave a phantom release or continue a full draw/release sequence.

### 1.5 Deliberate recovery — approved B

After the shot:
1. Bow gradually lowers from the elevated firing pose.
2. Drawing hand relaxes from the string.
3. Both return toward the lowered standby/preparation pose.
4. If there is a long enough interval before the next shot, subtle standby preparation resumes: the drawing hand slowly approaches the string while the bow remains lowered.
5. The next anticipation phase gradually raises the bow again.

Recovery is deliberate rather than a quick snap. It must fit the actual existing attack cadence; do not add a fixed global delay or change attack cadence to make room for animation. If a next shot is already due, blend or abbreviate the visual recovery without delaying the authoritative shot.

## 2. Archer movement — compact one-joint sidestep, not a hop

The owner explicitly does **not** want Archer hopping. Adapt the C10 compact movement idea, but simplify the leg articulation further.

- Optional sidestep chance: **25% per eligible completed shot** as the starting default. The other 75% remain planted and continue their bow recovery/standby.
- Followers only; do not apply this to captains, heroes, healers or mounted roles unless the existing archer composition specifically identifies an ordinary archer follower. Scope is the ordinary archer regiment/followers in the experiment.
- Use one existing leg articulation/control for the visible step, not a two-joint leg gait. Let the existing robe/tunic silhouette conceal the simplified leg mechanics naturally. Do not add skeleton joints or a new leg rig.
- The body performs a short lateral shift, primarily left/right relative to the current engagement orientation. No jump, no deliberate vertical lift, no exaggerated dash, no continuous shuffle, and no mandatory movement after every shot.
- Keep displacement compact and comparable in horizontal scale to C10's accepted sidestep (roughly 0.16–0.20 tile as an initial visual reference), but tune to the archer's existing body/formation scale. Duration should be brief and controlled, not faster than a visual snap.
- While sidestepping, bring the bow slightly closer to the body in a subtle protective carry. The drawing hand stays near the bow. This is not a dramatic defensive pose and must not interfere with recovery articulation.
- Return smoothly to the lowered standby pose after the movement. Weapon recovery and sidestep may overlap where the existing pose allows, but do not introduce a new scheduler.
- Reuse existing occupation/tether/terrain safety where possible. Do not add a new position search, neighbor solver, reservations, tag/swap system, nav request, all-pairs scan or per-frame collision solver. A blocked sidestep is skipped once; no repeated retries.
- No cumulative drift. Preserve ordinary formation boundaries, movement orders and authority. The cosmetic sidestep cannot displace another squad or block the archer's next attack.
- Movement/Stop/retarget orders take priority immediately. If a cosmetic step is underway, blend it out or finish the short movement without delaying authoritative orders, teleporting or snapping.

## 3. Posture and target facing

- Archer anticipation uses a **slight forward-ready lean**, not the melee crouch/battle stance. The archer should look composed and prepared to shoot, not like a melee fighter.
- The lean blends in during anticipation, is retained as appropriate during draw/release, then eases out through recovery toward relaxed standby.
- Do not hold a permanent crouch or continuously bob the torso.
- Preserve the owner's preferred target-switch behavior: authoritative target selection changes immediately. Visual body and bow rotation respond smoothly with bounded acceleration/deceleration or an equivalent low-cost eased turn, not a one-frame snap.
- During a committed shot, preserve the shot's locked visual bearing through release. A new target may be selected immediately by gameplay, but must not redirect a committed bow/arrow pose mid-release.
- After release, gradually transition toward the latest selected target and the appropriate next ready pose. Do not restart recovery or randomly select a new gesture every frame.
- Existing movement and order responsiveness remain unchanged.

## 4. Variation and implementation cost

- Avoid regiment-wide synchronization. Stagger visual preparation/recovery naturally using existing per-unit timing/phase data where available.
- Any variation choice must be made once per eligible attack/recovery event, not every frame. Prefer deterministic variation based on existing unit/event identity.
- Keep the bow recovery gesture deliberately simple. Do not create a library of many bespoke animations for this experiment.
- Reuse the current bow, hand, arm and body joints. No additional joints, physics, render instances, draw calls, sound or VFX.
- Keep animation state bounded and viewer-local where the existing architecture supports it. Do not introduce gameplay RNG or authoritative simulation state for cosmetic variation.
- No expensive per-frame target search, raycasts, world scans or new movement/occupation solver.
- The robe may visually conceal the simplified one-joint leg motion, but it must not cause obvious foot sliding, floating or severe mesh intersections.

## 5. Comparative Small Duel / playable experiment

Provide a clear A/B comparison where the existing viewer architecture permits:

| Mode | Behavior |
|---|---|
| A — Existing archer | Current accepted Archer presentation, unchanged |
| B — Archer preparation | New standby, elevated anticipation, compact draw, deliberate recovery, slight forward-ready lean and smooth facing |
| C — Preparation + sidestep | Identical to B plus optional 25% compact one-joint sidestep (default) |

All modes use identical authoritative ranged combat. Use actual enemy models fighting back, not stationary targets only. Preserve the existing enemy protection controls, HP visibility, replay and touch/desktop controls. If a clean A/B/C viewer would require broad changes, prefer A/B/C through a narrow viewer-only switch. Do not change the C10 artifact or its modes.

If the Small Duel harness cannot represent an actual archer regiment accurately, report the limitation and provide a focused archer-versus-enemy playable scenario with clear camera and formation controls. Do not claim regiment-scale validation from a tiny duel.

## 6. Required verification

Use the stamped standalone HTML in the actual browser renderer at normal speed and RTS zoom. Close-up inspection is supplementary.

1. **Provenance/build:** new isolated P05 source, builder, tests and artifact. Commit executable implementation first. Build twice from independent clean archives of the exact executable commit and verify byte equality, embedded full commit stamp/dirty=false, SHA-256, bytes and source-to-artifact mapping. Preserve C10 and all prior artifacts.
2. **Gameplay authority parity:** same seed, orders, target and time window across A/B/C. Compare authoritative attack IDs/timestamps, projectile count/spawn, target IDs, projectile direction/trajectory, damage, HP, cooldown, range, cancellation and navigation traces. All must match existing archer behavior.
3. **Animation phase evidence:** show standby, early anticipation, elevated 25–30° bow presentation, compact draw, release, deliberate lowering recovery, hand relaxation and return to standby. Confirm visual phases do not delay projectile creation or alter projectile trajectory.
4. **Target switching/interruption:** switch target during standby, anticipation, draw, release and recovery; issue Move/Stop; remove target; defeat unit; replay/reset. Gameplay target/order behavior is immediate and unchanged, committed release remains locked, visual rotation is smooth, no phantom shot or stuck pose.
5. **Sidestep:** compare B and C at the default 25% chance, plus 0%/100% diagnostic controls if practical. Report attempted/accepted/blocked/skipped counts, direction, displacement, duration, tether maximum and no accumulated drift. Verify one-joint leg motion, no vertical hop, bow protective carry, no captain movement and no authority/nav side effects.
6. **Regiment readability:** use multiple archers firing at varied times. Check no synchronized bow raising, draw/release, recovery or sidestep; no constant raised bow, repetitive full draw, twitch, bow/string clipping, foot sliding or visual noise. Include normal RTS zoom.
7. **Cost:** use an existing compatible matched benchmark if available. Report median/p95 CPU, allocation traffic, draw calls, triangles, navigation requests and any new per-frame work. Do not claim physical Snapdragon performance from Node or software WebGL. Real device and 100/200-unit tests remain deferred unless actually run.
8. **Playable smoke:** no console/page errors, missing assets, external runtime dependency or touch UI obstruction. Test desktop, portrait and landscape as appropriate. Clearly distinguish software-rendered/emulated testing from physical device testing.

Provide one concise normal-speed A/B/C comparison video (or A/B if C cannot be isolated cleanly) showing a group of archers against active enemies, with at least one close-up diagnostic of bow hand/weapon articulation. Judge success at normal RTS zoom, not only close view. One reasonable tuning pass is permitted; then report honestly and stop for owner review.

## 7. Deliverables and stop condition

Publish on isolated branch `experiment/p-vis-03-p05-archer`:
- `artifacts/P-VIS-03-P05/Veilwards_P-VIS-03-P05_Archer_Solo.html`
- concise receipt and evidence under `evidence/P-VIS-03-P05/`
- direct immutable raw HTML URL and GitHub fallback
- comparison video(s), keyframes, test and performance reports
- exact source/executable/delivery commit and tree identities, build commands, bytes/hash, clean-build evidence and source-to-artifact correspondence
- known limitations and explicitly deferred physical-device/regiment-scale checks.

Do not overwrite C10, change default branch, integrate into production, freeze the design or claim owner acceptance. Stop at owner review.

**Owner review question:** Does the archer look composed and alive between shots, visibly prepare and release without changing the real shot, recover deliberately, and occasionally reposition with a tiny one-joint sidestep — while preserving ranged combat behavior and avoiding unnecessary animation cost?
