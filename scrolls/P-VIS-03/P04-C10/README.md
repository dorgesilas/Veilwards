# VEILWARDS — P-VIS-03 / P04-C10
## Combat Recovery, Transitional Guard, Compact Sidestep & Facing Response

**Recipient:** Antigravity (AGY) implementation department  
**Authority:** Owner-authorized isolated visual experiment. Deliver for owner review only. No production integration, default-branch changes, acceptance/freeze, or release.  
**Purpose:** Refine the promising C09 combat presentation. Preserve its successful attack spread and reduced-cost planted mode while making recovery feel alive, replacing the excessive hop with a compact sidestep, making combat stance transitional rather than permanently held, smoothing visual target-facing, and diagnosing the Lancer/Spear failure.

## 0. Exact source identity and preflight

Repository: https://github.com/dorgesilas/Veilwards

C09 was delivered and evidence-receipted on `experiment/p-vis-03-p04-c09`.

| Identity | Value |
|---|---|
| C09 executable source commit | `7d65a71e212be6b96412802df9ab980290b542bf` |
| C09 executable source tree | `6bedc5a032961e646646887c1f449603eaf9de40` |
| C09 delivered playable commit | `ddeedc7b0f4dda4e7c043fbffe82bf2c11f69a83` |
| C09 delivered playable tree | `af04edfdd9530e021450d8d0cb7795cad5906c0f` |
| C09 evidence/receipt branch tip (C10 branch base) | `7c66caad3367ac18f2a28816a59398b048606086` |
| C09 artifact | `artifacts/P-VIS-03-P04-C09/Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html` |
| C09 artifact SHA-256 | `89fe8179f6a4cf3f3c4375eecfc1dddc1158488bf86d0a9260765b83b68564d3` |
| C09 artifact size | `3,103,373` bytes |

C10 documentation branch was created from the exact C09 evidence/receipt tip above. Before edits, read the C09 receipt at `evidence/P-VIS-03-P04-C09/REPORT.md`, its linked verification/performance JSON, the exact C09 source/build/test files, repository `AGENTS.md`, DEV-EFF-01, and relevant visual/animation contracts. Independently verify the identities, artifact hash and clean rebuild. C09 receipt reports 102/102 C09 checks, C08 preservation 83/83, and engine sanity 84/84; it reports Node software-host performance improvements but explicitly does **not** establish physical Snapdragon performance. Treat those as reported evidence until you reproduce relevant checks.

Create isolated implementation branch `experiment/p-vis-03-p04-c10` from the C09 delivered/evidence state, preserving C09 source, tests, videos and artifact unchanged. Use new C10 source/build/test paths and unique artifact names. Stop and report if provenance or branch ancestry is not as specified. Do not modify production engine, shared production animation architecture, prior experiment builders, or old artifacts unless a narrowly scoped adapter is unavoidable and explicitly justified.

## 1. C09 facts to preserve

C09 successfully established:
- Staggered follower attack Spread is visually effective. Preserve it exactly unless a demonstrated defect requires a narrowly scoped fix.
- Physical enemy flinch is disabled for the tested melee presentation; do not reintroduce repeated enemy staggering.
- One aggregate contact cue remains synchronized to the contact marker.
- Distributed visual strike contact across the visible enemy footprint is shared across modes and should remain stable during each committed strike.
- C09 Mode B/C bypasses cinematic footwork and idle weapon corridor work; this is the principal cost-reduction result. Preserve the bypass.
- C09 combat-ready stance improves silhouettes, especially leveled Lancer spear presentation, but owner now finds it too continuously active.
- C09 Mode C micro-hop is too high/visually jump-like. Owner wants a much shorter, lower sidestep-like movement.
- C09's Lancer/Spear still appears not to attack enemies directly in front, while Vanguard/Swordsman appears to work reliably. This is a specific unresolved defect; do not assume it is a model-detection issue.
- Owner likes the fact that units naturally change targets, but visual rotation currently snaps too instantly. Preserve immediate gameplay target changes while smoothing presentation.

## 2. Scope and explicit exclusions

Scope: existing Small Duel offline playable, primarily friendly melee Vanguard/Swordsman, Lancer/Spearman, and captains where applicable, against existing Swift, Wisp and Brute enemies. Reuse the C09 viewer, seed/replay, protection toggles, camera modes and touch/desktop controls.

No change to authoritative target IDs, attack eligibility, attack range, damage, cooldowns, attack spread, navigation, pathfinding, network authority, formation ownership, enemy AI, enemy models, ranged units, Mira, mounted units, skills, recruitment, or gameplay collision/hitboxes. Do not add per-model damage, physical enemy flinch, a tag/swap system, new enemy reactions, new sound/VFX, new joints, physics, per-frame world scans, or a new movement/occupation solver.

## 3. Required comparative modes

Provide a clear A/B/C comparison, same seed, matchup, camera, formation, HP/protection and combat conditions. Retain a historical C09 reference link/artifact.

| Mode | Presentation |
|---|---|
| A — C09 baseline | C09 Mode B planted ready stance (no hop), unchanged |
| B — Recovery guard | C09 planted bypass + new transitional combat stance + weapon recovery/standby + smoothed visual facing; no sidestep |
| C — Recovery + sidestep | Identical to B plus compact optional post-attack sidestep |

Use actual enemies fighting back. Invincible Allies and Invincible Enemies default ON independently; HP display and replay retained. Modes B/C must not call the old cinematic footwork solver. C09 A/B/C is preserved as a historical reference, not silently rewritten.

## 4. Spear/Lancer: diagnose before correcting

The owner reports that Lancers sometimes fail to attack an enemy directly in front of them, while swordsmen work reliably. The visible symptom could arise from detection/eligibility, target point, range, facing, spear shaft guard, or animation/weapon rig. Do not guess.

For matched Vanguard and Lancer trials, instrument and report:
- authoritative target ID and target position;
- visual target footprint/contact point selected;
- attack eligibility result and rejection reason;
- range/engagement test inputs and result;
- attack event/beat scheduled, committed, cancelled, and completed;
- body facing and spear bearing at selection, wind-up, active strike and recovery;
- shaft/weapon guard result, if applicable;
- whether the rendered spear tip/shaft reaches the intended visible target envelope.

Test an enemy centered directly in front, slightly offset left/right, and at near/far valid engagement distances; include single-model Brute and multi-model Swift/Wisp where supported. Compare Vanguard and Lancer under equivalent seed, range, orientation and orders.

First determine which layer fails. If the target is not selected or attack eligibility rejects it, report the exact reason and propose the smallest correction. If authority selects and commits correctly but the spear misses visually, correct only the Lancer visual aim/shaft pose or relevant cosmetic guard. Do not widen gameplay hitboxes/range or weaken committed-strike safety to hide a detection problem. Preserve committed attack facing and existing strike priority. Add regression coverage for the reproduced front-facing case and nearby offsets. If the issue cannot be reproduced, provide traces and say so; do not invent a fix.

## 5. Recovery animation: fill the in-between without extra movement intelligence

Owner approved **C — one deliberate recovery gesture, then subtle standby movement if recovery continues**, at moderate intensity, with two or three simple per-weapon gesture variations chosen once per recovery. This is a proposed visual language to test, not a demand for a complex new animation framework.

### 5.1 Event sequence
- The committed attack remains unchanged.
- At actual attack recovery, blend out of the strike into a short weapon-specific settling gesture.
- If the recovery interval continues after that gesture, use restrained slow standby movement until the next attack/transition.
- New committed attack takes priority immediately and blends from the current weapon pose without snapping.
- On target change, transition gradually toward the new target's ready orientation; do not restart random recovery choices every frame.
- If recovery is short or the next attack is imminent, skip standby rather than compressing several motions into a twitch.

### 5.2 Weapon-specific language
- **Vanguard sword:** subtle lateral settling left/right or a small retraction into guard. This is a ready position, not a repeated slash.
- **Lancer spear:** slight tip lift followed by lowering into guard, or a modest pullback/retraction. Never raise the spear vertically or near 90 degrees. Avoid exaggerated shaft rotations and preserve plausible hand/shaft alignment.
- **Captains:** slower, weightier recovery and smaller standby variation, using existing articulation. Captains do not perform the follower sidestep.
- Do not apply this new melee recovery to ranged, healer or mounted roles.

### 5.3 Variation and cost
- Select one of two or three authored scalar gesture variants per eligible recovery event, per soldier, not per frame. Prefer deterministic variation from existing unit/event identity.
- Moderate intensity: visible in close view, restrained at RTS zoom. Slow, small standby motion; no regiment-wide synchronization.
- Reuse existing joints, weapon attachment and interpolation. No added joints, animation entities, draw calls, physics, or allocation-heavy per-frame objects.
- Keep weapon attached to the hand; no detached, stretched, behind-body or clipping pose beyond modest intentional transient overlap already accepted.
- Do not create an independent always-running animation loop. Recovery/standby is bounded by existing attack recovery/engagement state and yields to movement, death, disengagement and new attacks.

## 6. Combat stance: transitional, never an empty frame

C09's battle-ready stance improved combat readability, but holding it constantly is too static. Integrate it into the attack/recovery sequence rather than leaving all engaged soldiers permanently crouched.

- Blend from ordinary movement/neutral posture into a modest ready posture during anticipation before a committed attack.
- Maintain the appropriate portion through the attack where the existing strike pose permits.
- Blend through recovery toward a less compressed but still engaged guard posture.
- A planted soldier must remain visibly engaged: weapon recovery/standby and a readable guard pose fill the interval. No empty rigid frame.
- A soldier who sidesteps can blend the body movement with weapon recovery; the two may overlap with varied timing.
- Release toward ordinary movement posture on disengagement, movement orders or loss of combat state. Do not snap.
- Keep Vanguard shield/sword and Lancer spear silhouettes distinct. Captains remain taller and planted.
- No idle oscillation, permanent crouch, extra active guard loop, or twitching. Preserve C09's compact arm/shoulder cheat, attached weapons, armpit rotation and current attack strings.
- Verify the stance transition at normal RTS zoom; close-up-only changes are insufficient.

## 7. Compact sidestep: replace the excessive hop

Owner wants to bring sidestepping back, but not the old two-joint leg footwork. C09's hop is too high. Replace it with one short, compact lateral impulse that reads as a quick weight shift/mini-hop rather than a jump.

- Followers only; captains do not sidestep.
- Trigger only after an eligible individual follower attack, during recovery. Suggested starting probability 50% per eligible completed attack; the other recoveries remain planted with the active ready stance and weapon recovery.
- Primary directions left/right relative to the committed engagement bearing; occasional backward step may be tested only if it remains compact and doesn't retreat out of engagement. No forward leap.
- One compact body displacement driven by the existing root/body presentation or a single existing articulation control. Do not create a two-joint leg gait or revive the old footwork/neighbor solver.
- Very low vertical lift, substantially lower than C09's 0.085-tile hop. Treat vertical movement as a tiny visual accent, not the primary motion. Choose and report one value after inspecting the C09 clips; the owner described it as “jumping, but much shorter.”
- Movement speed should be around C09 hop speed or slightly slower. One brief impulse with smooth acceleration/deceleration and grounded-looking landing; no dash, bounce chain or exaggerated airtime.
- Suggested first horizontal displacement 0.15–0.22 tile; duration approximately 0.25–0.35 s. These are starting values, not final requirements. The visible result must be a compact sidestep at RTS zoom.
- Sidestep is optional, not mandatory. No continuous shuffling. Use the same stable tether principle as C09, measured from the unhopped local occupation station, with no cumulative drift. A blocked candidate is skipped once; no retries, ranked searches, reservations, neighbour pushing, tag/swap, nav request or new occupancy solver.
- The sidestep may overlap weapon recovery with varied timing. A planted recovery remains active and visually meaningful.
- Movement/Stop/retarget orders take gameplay priority immediately. If a cosmetic sidestep is underway, finish or blend it out without delaying authority, snapping, teleporting or holding the squad. Use existing bounded catch-up only where already established and necessary.
- Do not claim rear-fighter participation as a guaranteed outcome. Observe whether the compact step opens space naturally under existing occupation. Record it, but do not add a tag system.

## 8. Visual facing: immediate target change, gradual body/weapon response

Owner explicitly likes the natural target switching seen in the C09 clips. Preserve target selection and authoritative target changes. The problem is the visual rotation snapping instantly.

- Keep target selection, retarget timing, attack eligibility and attack authority immediate and unchanged.
- For non-committed visual poses, smoothly rotate body facing toward the latest selected target using bounded angular acceleration/deceleration or an equivalent low-cost eased turn. Avoid a single constant slow lerp that feels sluggish; rotation should respond promptly, then settle.
- Weapon/ready orientation follows the body gradually, while preserving role-specific guard and hand attachment.
- During a committed strike, lock the strike's visual facing/contact bearing through the attack phase. Do not let target scanning redirect a weapon mid-swing.
- After the committed strike, blend toward the latest current target, not a stale one.
- Target changes during recovery should smoothly retarget the ready pose. Do not restart the recovery gesture, change its chosen variant every frame, or add a target search.
- Preserve current attack-over-idle-facing priority. Idle scan must never override an active attack.
- Keep existing movement responsiveness and instant authoritative order execution. No authority delay, new targeting system, per-frame all-target scan, or new pathfinding.

## 9. Verification and evidence

Use the real stamped C10 standalone HTML in the browser renderer, at normal speed and RTS zoom, with close diagnostics only as supplementary evidence.

1. **Provenance/build:** unique C10 builder, source, tests and artifact; executable implementation commit first; two independent clean-archive builds byte-identical; full source stamp, dirty=false, runtime tree where supported; exact SHA-256 and bytes. Preserve C09 artifact and receipt.
2. **Lancer regression:** matched Lancer/Spear and Vanguard/Sword direct-front tests, offset tests and valid near/far engagement. Provide traces for target, eligibility, rejection, attack scheduling/commit, facing and shaft guard. Confirm the smallest fix is applied only if root cause is proven.
3. **Recovery:** show Vanguard and Lancer in actual attack → recovery gesture → standby → next attack sequences, with two/three deterministic variants. Confirm no repeated slash-like movement, excessive spear lift, synchronization, twitch or pose discontinuity. Include captains' heavier recovery.
4. **Stance:** show anticipation, strike, recovery, planted standby, sidestep and disengagement transitions. Ensure planted soldiers do not look frozen and stance is not held as a permanent crouch.
5. **Sidestep:** compare B (no sidestep) vs C (compact sidestep) with same seed. Report probability, attempted/accepted/blocked counts, horizontal displacement, vertical lift, duration, tether maximum, direction, no drift, no solver calls, and whether rear participation changed. Captains must never sidestep.
6. **Facing:** show target switches in idle/ready, during recovery, and during a committed strike. Target ID changes immediately; visual body/weapon rotates smoothly; committed strike remains locked; no snapping or attack interruption.
7. **Gameplay parity:** same seed/orders, compare action IDs/timestamps, target IDs, damage, HP, cooldown, attack spread, range, route/nav traces and death outcomes against C09. Test movement/Stop/retarget during recovery and sidestep; no cosmetic action may delay authority.
8. **Cost:** use the existing C09 matched benchmark harness for A/B/C if compatible, reporting median/p95 CPU, allocation traffic, draw calls, triangles, nav requests and recovery/sidestep event counts. No claims about physical mobile performance from Node/software WebGL. Physical Snapdragon verification remains deferred unless actually performed.
9. **Playable smoke:** no console/page errors, external runtime dependencies, missing assets or touch-control obstruction. Desktop, portrait and landscape. Actual two-way enemy combat; independent invincibility controls ON/ON by default; replay resets all cosmetic state cleanly.

One concise normal-speed synchronized A/B/C comparison video is required, including Vanguard vs Wisp and Lancer/Spear vs Brute or Swift. Provide short close-up diagnostics for spear targeting, weapon recovery and facing, but judge success at RTS zoom. Do one reasonable tuning pass for obvious visual defects; then report honestly and stop for owner review.

## 10. Deliverables and stop condition

Publish on isolated branch `experiment/p-vis-03-p04-c10`:
- `artifacts/P-VIS-03-P04-C10/Veilwards_P-VIS-03-P04-C10_Small_Duel_Solo.html`
- concise receipt and verification/performance evidence under `evidence/P-VIS-03-P04-C10/`
- direct immutable raw HTML URL and GitHub fallback
- synchronized comparison video(s), keyframes, test results, perf report, known limits and deferred work
- exact source/executable/delivery commit and tree identities, build commands, bytes/hash and source-to-artifact correspondence.

Do not overwrite C09, move branches, modify default branch, integrate into production, freeze the design, or claim owner acceptance. Stop when the playable and evidence are delivered.

**Owner review question:** Does C10 retain C09's improved combat weight and cost reduction while making recovery, target changes and short sidesteps feel natural at normal RTS zoom? Does the Lancer front-target issue have a proven and corrected root cause?
