# Veilwards — Advanced Controls Implementation Plan

Prepared 2026-11-09 against the **v4.41 Complete Recovery Kit**. This is a source investigation and proposed implementation sequence, not approval of unresolved gameplay rules. No gameplay source, protocol, release, or historical document was changed; no build or browser/performance test was run.

Baseline archive: `Veilwards_v441_Complete_Recovery_Kit.zip`, SHA-256 `fe23f863d8c6792d5a30ab87c5d665c963034978ce30c372e2af0e7d29fbb3b8`.

Read `docs/START_HERE_v441.md`, `AI_HANDOFF_v441.md`, `AI_HANDOFF_v440.md`, `CODEX_AUDIT_v438.md`, and `DEFERRED_ADVANCED_RTS_CONTROLS.md` inside the kit for provenance. Historical audit line numbers and test counts are not current instructions. The source navigation below uses **v4.41, 1-based lines**; function names remain the primary anchors after edits.

## 1. Source navigation and established behavior

All part names below are relative to `src/engine/`. The ten parts concatenate into one shared lexical scope through `build.py`; they are not isolated imported modules. Keep that arrangement for these features.

| Alias / file | Relevant functions and current locations | Consequence for implementation |
| --- | --- | --- |
| **02** `02_terrain_state_draft_and_shop.part` | `selected`, `localMoveTargets` 79–81; `owns`, `partnerOf`, `deploymentOf` 82–87; `deploymentRoster`, `slotAssignments`, `regimentHalfForKey` 93–135; `makeState`, `reset`, `recruit`, `startDraft`, `beginWave` 139–156; `enterShop` 219; retirement 289 | Squad IDs index `state.squads`. Never splice/reorder that array for selection. Alpha/Bravo are separate squad IDs and routes, share `groupId`, and consume one deployment together. `owns` excludes retired squads but does not check alive. |
| **03** `03_pathfinding_ai_and_combat.part` | `pf`, `move` 1–2; `stepSquadMovement`, `stepMarchRoute` 17–54; `reactToHit` 64; `closestLivingEnemy` 91; `aiTacticalThink` 109; `change` 141 | Preserve BFS and march controller. Companion AI can issue routes independently; it only handles solo `aiOwners`, not human-owned squads. `reactToHit` turns presentation toward the attacker; it does not create a pursuit order. |
| **03**, combat/order seams | `phase2MarkedTarget`, `phase2CastHeading` 362–367; `phase2StartLoneSkill` 368; `phase2UpdateLoneCast` 409; `phase2MemberCanReach` 455; `coordinateSingleAttack` 480; `phase2UpdateBackupArcher` 520; `skill` 536; `action` 564; `predictGuestOrder` 577; `sendGuestCommand` 601; `applyAction` 609; `update` 632 | Commands enter through `action`; authority mutates through `applyAction`. Basic target selection is inline in `update`, not a shared target-order service. `travel` 623 uses enemy movement profiles: do not reuse it as a friendly chase controller. |
| **03a** `03a_combat_effects_and_upgrade_registry.part` | `beginCombatAction` 51; `resolveCombatEnemyHit` 72; `resolveCombatAllyHit` 92; `dispatchCombatEffects` 31 | An order is not a combat action. Only an actual Main action increments `mainActionCount`; retain Secondary/skill/enemy classifications, budgets, locks and all damage/healing math. |
| **04** `04_world_camera_and_rendering.part` | Camera center/follow 20 onward; `formationLayout` / member offsets 447–537; `drawSquad` 552; `drawSelectedUnitCircle` 642; `drawOwnedPaths` 740; `drawFieldSlotLabels` 773; `render` 954 | Selection outline, circle and destination tint assume one `selected` ID. Outline rendering uses one shared outline color. Formation geometry also affects Kael reach; it is not safe to redesign spacing as a cosmetic change. |
| **05** `05_ui_input_and_screen_flow.part` | `activateUnitSelection` 16; `makeCards` 26; `setSelected` 70; `updateCards` 78; formation hold menu 115; picking helpers 129–198; `commandAt` 199; canvas pointer handlers 222–285; keyboard handler 308; `updateSkillDock` 354; `renderFlow` 536 | Friendly-squad selection precedes ground movement. No enemy command picker exists. `setupHold`/formation hold menu means a held gesture, not the movement Hold action. Keep reward-description helpers outside this feature scope. |
| **06** `06_multiplayer_transport_and_sync.part` | `SQUAD_WIRE_KEYS`, `packRecord`, `packState` 31–57; `rememberGuestMoveAuthority` 78; `discardGuestMove` 82; `useGuestState` 114; `updateGuestPresentation` 193; `updateRosterAfterDeparture` 252; `configureActions` 299; `leaveLocal` 440 | Actual authoritative callback is `acts.cmd.onMessage`; acknowledgment is `acts.orderAck.onMessage`. Snapshots replace guest `state`; never retain squad/enemy object references across hydration. Current snapshots include at most two route waypoints and no tactical-order record. |
| **07** `07_run_controller_and_encounters.part` | `PERSISTENT_SQUAD_FIELDS` 30; `captureRunCheckpoint` 40; `restoreRosterForEncounter` 56; `finishRunEncounter` 103; `beginNextRunEncounter` 120 | Checkpoints deliberately exclude routes, targets and casts. Restoration preserves IDs and progression while reconstructing transient movement state. This is in-memory continuity, not durable saving. |
| **07b** `07b_training_ground.part` | `startTrainingGround` 8; Clear Enemies/Clear All handlers 120–121; `resetTrainingCombatTest` 167 | Clear All recycles IDs. Clear Enemies removes targets immediately. New ID-bearing orders/caches need cleanup here, including reset/revive behavior. Preserve upgrade ranks and separate Clear Log semantics. |
| **08** `08_game_loop_and_boot.part` | Frame loop and host snapshot dispatch, especially 41 | Host simulation and guest presentation remain separate. Host snapshots are currently sent about every 260 ms. Do not move combat decisions into rendering or guest interpolation. |

Other possible edits during implementation: `src/index.template.html` and `src/styles.css` for approved minimal controls/feedback, and `tools/regression.test.mjs` for behavior tests. No transport-library replacement or build-system change is needed merely to organize orders.

**Baseline semantics to freeze:** human squads follow explicit routes and automatically attack eligible enemies in range; they can attack while moving. Ordinary basics choose nearest, except a ready Kael coordination attack chooses the farthest eligible enemy in range. Healers use wounded allies, Backup has independent targeting, and skills retain their own eligibility/area rules. `hold` only empties `s.route`; it neither prohibits automatic attacks nor defines a defensive anchor. `shield`, `balanced`, and `spear` are existing stat/layout formations, not pursuit policies. There is no existing general friendly combat-stop/resume system.

## 2. Minimum shared order contract — proposal

A small shared contract will prevent four separate implementations of cancellation, cleanup and host validation. Introduce it only alongside the first feature needing it, in the existing parts. Do not add a behavior tree, generic command bus, ECS, or broad loop refactor.

Propose one active **host-owned** tactical order per squad, conceptually:

`{ kind, revision, targetId?, destination?, anchor?, engagementTargetId?, stage? }`

Use only fields needed by the implemented kinds. `targetId` is an explicit enemy ID; `engagementTargetId` is a temporary host-selected enemy. `destination` survives an attack-move engagement; `anchor` survives a defensive pursuit. `stage` is only needed to distinguish advancing/engaging/returning when that cannot be derived safely. Treat existing `route` as the current navigation result, not the durable identity of an order. Do not store live object references.

| Feature | Host state and lifetime | Viewer-local state | Completion / invalidation requiring policy |
| --- | --- | --- | --- |
| Manual target | Target ID and order revision until replaced/completed/invalidated | Armed attack input, hovered enemy, pending command and confirmed marker | Target death/removal, out of range, unreachable target, cancellation |
| Multi-selection | None for selection itself; each dispatched squad order is authoritative | Set of squad IDs plus primary `selected` ID | Prune dead/retired/missing/foreign IDs and reconcile phase changes |
| Attack-move | Original destination plus temporary engagement target/stage | Armed location input and pending/confirmed destination visuals | Destination arrival, invalid target, blocked route, replacement |
| Defensive Position | Anchor, temporary retaliatory target, chase/return stage; bounded policy parameters | Armed anchor input and confirmed anchor feedback | Leash violation, invalid target, return arrival/unreachable anchor, replacement |

Add a few narrow helpers: validate an order, replace an order atomically, update its target/navigation on the host, and clear/reconcile transient state. Preserve direct legacy calls to `move` used by AI until deliberately integrated; do not silently give companions the new human-order behavior.

**Recommended replacement rules, subject to designer approval:** a newly validated movement/tactical order replaces the previous one; a rejected request changes neither the authoritative order nor a newer pending visual. Formation and skill commands remain orthogonal. Hold explicitly cancels tactical pursuit/resumption while retaining its established ability to autoattack in range. Deselecting a unit does not cancel its order. Do not reset attack timers, turn progress, speed, or cooldowns when replacing/replanning an order.

Host tick integration belongs near the per-squad navigation and existing basic-target decision in **03:update**, before stepping the route. It must not run for guests. Replan on meaningful target-tile/route changes rather than replacing paths every frame; reuse `pf` and `stepSquadMovement`. Leave the no-new-order branch behavior unchanged. An empty route can mean engagement, arrival, or failure: it is insufficient as an order-completion signal.

### Lifecycle contract to implement and test

- **Target loss:** resolve enemy IDs against living `state.enemies` each decision. Enemy IDs are not array indexes. Define fallback per order; never keep a stale target object or silently turn an invalid manual attack into a ground move.
- **Death, retirement, removal:** clear the affected squad's order, pending intent and selection membership. The remaining selected squads keep their orders. Clear incoming-target references on target invalidation; Training Clear All must prevent recycled IDs inheriting any old order. Revive should not resurrect stale intent.
- **Pause:** freeze host order progression with simulation time. Pending network cleanup already uses wall-clock time and must continue to remove misleading visuals while paused.
- **Wave/shop/reward boundaries:** current `enterShop` does not clear live routes, and squads survive between waves. Decide separately whether new tactical intent persists through these interruptions. Clear obsolete enemy references; do not blanket-clear legacy routes and accidentally change existing wave behavior.
- **New encounter, reset, new draft, leave:** clear tactical transients and viewer intent at the existing 02/06/07/07b seams. Recommend excluding new orders from checkpoints, matching current transient policy. Carrying defensive anchors across encounters would need an explicit map-aware persistence decision, not an incidental added checkpoint field.
- **Hydration:** reconcile selection/markers by IDs after `useGuestState`, never by object identity. Confirmed order metadata must come from the host; visual prediction must not overwrite the authoritative cache.
- **Disconnect/reconnection:** current departure handling removes the player from `state.players`, not its army; host loss ends the room. Reserved slots do not provide secure reconnect identity, state recovery or host migration. Do not promise restoration of selection/orders after reconnect. Parking/cancelling a departed army is a separate product decision, not a prerequisite refactor hidden in these features.

## 3. Feature implementation notes

### Manual targeting

**Touch points:** 05 picking/`commandAt`/input mode; 03 `action`, `applyAction`, `update` and target lookup; 04 target feedback; 06 callback validation and confirmed-order projection; shared lifecycle seams above.

Add an enemy hit-test returning a stable enemy ID, using existing camera projection and terrain/picking conventions. Define friendly/enemy overlap precedence and capture the pressed enemy ID so a moving enemy is not accidentally replaced by whatever is beneath pointer-up. Validate squad ownership, alive/nonretired state, combat phase, command kind and living enemy ID at the host boundary and mutator. Do not trust a client-provided target position, range, damage, owner or path.

Feed an approved explicit target into the existing basic attack pipeline; retain range/cooldown checks and all hit resolution. Decide whether an out-of-range target causes pursuit or waits for range, and what happens when the target dies/is unreachable. These are new order semantics, not existing functionality to infer. Preserve Kael's farthest-target exception until its relationship to explicit targeting is approved. Never redirect Backup, heals, splash or coordinated participants merely because the squad has an order.

`selectedEnemyId` already influences Lone Wide Slash heading/tracking through `phase2MarkedTarget`; it is not an implemented player targeting system. Reusing that field blindly would change skills. Keep a new basic-order target separate unless shared skill targeting is explicitly approved. Preserve ongoing cast timing, queued skills and move-after-cast behavior.

**PC/Android:** prefer an explicit armed attack mode usable from a touch control and an approved PC binding. Final binding is a design choice. Preserve ordinary tap selection, PC right-click force-move and camera gestures until changes are authorized. Show pending versus host-confirmed targeting distinctly; target rejection must restore the prior confirmed presentation without erasing newer orders.

**Minimum tests:** actual host callback accepts owned/living targets and rejects invalid/foreign/dead IDs; target death/removal and unreachable/out-of-range policy; replacement by move/Hold; range/cooldown/Main count unchanged; skill/Kael/Backup/healer rules unchanged except explicitly approved behavior; old rejection cannot erase newer targeting.

### Multi-unit selection

**Touch points:** 02 local selection/roster helpers; 05 `setSelected`, cards, `activateUnitSelection`, keyboard/pointer handlers; 04 selection circle/outline/path highlighting and primary camera focus. 06 needs selection reconciliation after hydration, but no selection packet.

Use a viewer-local `Set<id>` and retain `selected` as the primary ID for legacy camera, details and manual skill actions. Ordinary selection still replaces the selection with one squad. Additive/toggle input is explicit. Do not automatically broadcast skills or formation changes to mixed selections: resolve eligibility and group-action policy first.

Dispatch a snapshot of unique, alive, owned, nonretired squad IDs through the existing per-squad `action` entry point. The host validates every ID independently against the authenticated peer. Do not expand `groupId` as an authority grant: future select-regiment can collect the two valid owned detachment IDs via `deploymentOf`/`partnerOf`, then use exactly the same dispatcher. Preserve independent Alpha/Bravo control and numbering; deployment cost is not the number of selectable squads.

Initially use one existing command per squad for move/Hold. This requires no new batch schema, but acceptance is per squad and is not atomic; feedback should reveal partial rejection. Keep a distinct pending sequence per squad. Shared destination versus distributed destinations/formation spacing needs approval; do not introduce a group formation solver or change collision/pathfinding.

**PC/Android:** reserve modifiers only after checking Shift+digits selects Bravo, Q/E select regiment halves, Q/E/R cast skills otherwise, F follows, Shift+F casts the fourth Lone ability, Z/X/C change formation, H holds, and Space/Escape pause. Drag already pans; Alt/middle drag orbits; touch drag/pinch/twist cancels taps. A touch multi-select toggle plus card/unit taps avoids stealing camera gestures; PC additive clicks can share that model. Box selection is optional, not required for the first increment. Preserve double-activation centering and define which squad becomes primary after toggle/removal.

**Minimum tests:** single selection unchanged; additive/remove/prune and primary fallback; Alpha/Bravo both/independent selection with stable IDs; foreign/dead/retired IDs excluded at client and host; unique per-squad dispatch with partial acceptance; real pointer/keyboard callbacks preserve camera gestures and shortcuts; outline/cards/path feedback reflect all selected IDs without changing Kael geometry.

### Attack-move

**Touch points:** shared 03 order update/basic target integration, `pf`/`move` calls; 05 destination input/group dispatch; 04 durable destination feedback; 06 order validation, acknowledgment and snapshot metadata; shared lifecycle seams.

Keep the original destination in the authoritative order while an engagement uses a temporary target/route. On loss or approved disengagement, recompute a route from the current position toward that destination. Do not save an obsolete pre-combat waypoint array and replay it after combat. Avoid chasing a moving enemy forever; acquisition, pursuit and disengagement policies require approval.

The baseline attacks while walking. Decide what attack-move adds: when to stop, whether ranged units may keep walking, when movement resumes, and whether an enemy outside attack range is acquired/pursued. Use existing acceleration/braking/turning and cast pauses for the approved behavior. Do not increase range, cancel attack windup, reset attack clocks, or add immediate free attacks. Manual targeting may replace attack-move, or temporarily override it and resume later; do not introduce an order stack until the designer chooses the latter.

**PC/Android:** reuse an explicit location-order mode, preview destination and support cancel without issuing a move. Multi-selection uses the same per-squad dispatcher and approved destination-distribution policy.

**Minimum tests:** original destination survives combat and resumes from current position; multiple engagements; target dies/leaves eligibility; no-enemy arrival matches normal movement; blocked/unreachable destination; manual attack/move/Hold replacement; skill cast pause/resume and unchanged cooldowns; authoritative guest markers survive snapshots without client-side enemy acquisition.

### Defensive Position

**Touch points:** 03 order update and `reactToHit`; if needed 03a `resolveCombatAllyHit` for a narrow real incoming-hit notification; 05 anchor input/group dispatch; 04 anchor/return feedback; 06 confirmed state and validation; shared cleanup seams.

Represent the designated anchor independently from current route and retaliation target. Define a finite chase boundary before implementation. Specify the metric and origin: straight-line or path distance, measured from anchor or pursuit start, and whether the whole path or just the target must stay inside. No numeric radius is assumed here.

An actual hostile incoming hit can supply attacker ID/time to order logic; visual facing alone is insufficient evidence of a retaliatory target. Do not generate a new Main/Secondary attack for receiving damage. Define multiple-attacker priority, whether zero-damage hits count, ally protection scope, target loss, return delay, and whether attacks during return may start a new pursuit. Return uses the existing marcher and preserves the anchor if combat temporarily interrupts it; unreachable anchors need a defined fallback without per-frame pathfinding loops.

Keep `formation` separate from posture. Shield does not implicitly enable defense, and defense must not implicitly change formation stats. Ranged squads can retain ordinary in-range attacks without chasing distant enemies; exact retaliation behavior and healer eligibility remain decisions. Group anchors need an approved spacing policy; existing soldier offsets must not be rewritten for this feature.

**PC/Android:** reuse the location-order mode and group dispatcher; distinguish the anchor marker from a temporary pursuit route and attack-move destination. Never imply a confirmed defensive position before host acceptance.

**Minimum tests:** distant enemies do not trigger proactive chase; legitimate incoming attack selects an eligible threat; chase limit is enforced at/beyond boundary; target death/invalidity returns to anchor; return/unreachable/repeated-hit policy; ranged and stationary attacks, casts, formations and movement values unchanged; distinct group orders do not share mutable anchor objects.

## 4. Multiplayer contract and risks

Current baseline is **PROTOCOL 438, wireVersion 10, app ID `io.itch.veilwards.p2p.v438`, checkpoint schema 2**. This planning task changes none of them.

| Feature | Existing command envelope reusable? | Additional authoritative/presentation data needed in a future implementation |
| --- | --- | --- |
| Multi-selection of existing actions | Yes: repeat `{squadId, action, seq}` as applicable; preserve per-squad acknowledgment behavior | None for selection. Group dispatch is local, non-atomic. Avoid a new batch message initially. |
| Manual target | Same transport channel/envelope, but the current action allowlist rejects new kinds | New target-order semantics and `targetId`; confirmation/revision and minimal active-order feedback for guests. |
| Attack-move | Same envelope, new kind with coordinates; ordinary `move` cannot encode engagement/resumption | Durable destination, confirmed kind/revision and enough engagement status for truthful visuals. |
| Defensive Position | Same envelope, new kind with anchor coordinates | Confirmed anchor/kind/revision and necessary return/pursuit status; chase rules are host-owned, not arbitrary client-supplied tuning. |

Only serialize fields guests need for presentation. Internal replan deadlines and decision state can remain host-only. Existing two-waypoint routes cannot communicate a saved attack-move destination or defensive anchor. Decide whether approved fields use a small snapshot side map or explicit squad columns; changing `SQUAD_WIRE_KEYS` shifts the positional route slot and requires matching pack/unpack changes and versioning.

New command semantics are **not automatically compatible** just because the envelope is unchanged. Before implementing them, document the packet diff and choose a deliberate compatibility policy: reject mixed-version sessions, or negotiate support and visibly disable unavailable commands. Version/app-ID changes must follow that decision; wire-version changes must accompany incompatible snapshot layouts. Do not quietly send new commands to a v4.41 host or claim old clients understand tactical markers.

Extend sequencing carefully: current move/Hold sequence matching protects guest visual cleanup, but the host does not reject all stale/replayed commands by a monotonic last-accepted revision, and packets lack a full application snapshot/run epoch check. An old target command must not replace a newer order or attach to a recycled Training ID. Define order revision and encounter/session freshness before new authoritative kinds; test delayed command delivery as well as delayed acknowledgments. Preserve F3's matched cleanup, raw host cache, timeout, Hold, death and phase handling. Initially prefer host-confirmed feedback for new combat orders over speculative guest pursuit. Guests must never acquire authoritative targets, resolve hits, or advance combat-order state.

## 5. Practical sequence and validation gates

Each future increment should have its own reviewed diff and rollback. The following is a proposal, not work performed in this task.

1. **Resolve the decisions blocking the next increment and characterize boundaries.** Add actual callback tests for legacy move/Hold, ownership, phase cleanup, target selection and cast interactions. Specify input-mode arbitration. Do not start with a general refactor.
2. **Multi-selection with legacy move/Hold only.** Add local set/primary reconciliation, feedback and unique per-squad dispatch. Preserve skill/camera behavior and protocol. This validates shared input/distribution before new combat semantics.
3. **Manual targeting, first single squad, then the existing group dispatcher.** Introduce the minimal host order record, replacement/cleanup helpers, target picker and explicit basic-target hook. Agree compatibility policy and packet projection first. Keep unaffected targeting branches verbatim where possible.
4. **Attack-move.** Reuse target validation, order replacement, group input and synchronization; add durable destination and approved engagement/resumption rules. Avoid a command queue unless explicitly required.
5. **Defensive Position.** Reuse anchor/navigation/target lifecycle machinery after chase/retaliation/return decisions are resolved. Add only the incoming-hit context actually required. Test interactions with all prior order kinds.

For each increment run the full existing suite plus new behavior cases with `node --test --test-reporter=tap tools/regression.test.mjs`; report exact pass/fail/skip counts and name newly added tests separately. At a future release gate, follow the then-current handoff for both builds, exact source/artifact verification and recovery validation. **No such build or test execution is part of this planning task.**

### Minimum integration coverage beyond per-feature cases

- Extend `tools/regression.test.mjs:makeHarness` (21) and `guestMovementHarness` (3225). Exercise real `configureActions` callbacks, `packState`, `useGuestState`, `updateGuestPresentation`, `action`, `applyAction`, `update`, and path/marker rendering with controlled clocks. Existing harnesses stub some UI functions including `setSelected`; explicitly load real new selection helpers and cards when testing them. Source-text matches alone are insufficient.
- Test a complete command loop: guest input → actual host callback → authoritative mutation → snapshot → guest hydration → rendered confirmed marker. Include accepted/rejected commands, late acceptance/rejection, timeout with no next snapshot, rapid replacements and mixed per-squad results. Test untrusted peer IDs, foreign squads, malformed target/coordinate/kind fields and freshness boundaries.
- Test cleanup through actual death/removal, retirement, Clear Enemies, Clear All/redeploy, reset/revive, shop/reward/wave transitions, encounter checkpoint/restore, and leave paths. Assert unrelated squads' newer orders survive. New order fields must not leak into checkpoints by accident.
- Compare unchanged legacy movement trajectories/turning/acceleration and combat action logs/cooldowns/ranges/damage/healing across representative hero, Lone, melee/ranged regiment and healer cases. Include Kael coordination, Wren fifth Main, Backup and a skill cast during movement. An order/selection must not itself create combat events or increment Main counters.
- After implementation, short desktop browser checks should cover mouse/keyboard selection, overlap picking, camera gestures and marker cleanup. Physical Android checks must cover touch targets, drag/pinch/twist cancellation and small-screen feedback. Real host/guest WebRTC checks must include rapid orders, induced delay/rejection and departure. Mock callbacks and touch emulation do not replace those sessions.

## 6. Designer Decisions Required

1. **Manual attack:** out-of-range pursuit or wait? Chase limit? On death/loss/unreachable target, stop, resume a prior destination, or return to ordinary autoattack? Does explicit targeting override Kael's farthest-in-range rule? Which units, especially healers, accept attack orders?
2. **Skills and priority:** does manual attack aim skills as well as basics? Do casts finish uninterrupted? Does manual attack replace attack-move/defense or temporarily override them? What exactly does Hold cancel beyond its current route-clearing behavior?
3. **Selection/input:** final PC modifier/bindings and Android multi-select/order-mode controls; toggle/removal primary selection; regiment-pair shortcut; overlap precedence; whether skills/formations ever broadcast to mixed selections. Keep actionable ownership restricted to the issuing player.
4. **Group destinations:** same tile or distributed positions? If distributed, what spacing and blocked-slot fallback? Is partial per-squad acceptance acceptable? No new group formation or squad-ID rearrangement is assumed.
5. **Attack-move:** acquisition distance/eligibility, pursuit bound, stop-to-fight versus moving fire, disengagement/resume timing and behavior at arrival. Preserve existing attack cadence and movement parameters.
6. **Defense:** finite chase radius and metric/origin; retaliation priority and trigger; allied protection scope; return timing and interruption; unreachable anchor fallback; relationship to Hold and the three formations. No unlimited pursuit or implicit shield stance.
7. **Lifetimes and compatibility:** retain or clear new orders between waves/shops? Keep checkpoint restoration transient-only? Approve the feature-version compatibility strategy before packet edits. Reconnect/host migration and departed-army behavior remain separate unresolved capabilities.

## 7. Evidence and handoff limits

Verified for this document: current source paths, command allowlists, authority boundaries, selection/route consumers and lifecycle seams were inspected read-only. The v4.41 kit's recorded suite is **226 passing tests**; it was **not rerun** for this planning task. No proposed tactical feature or new test has been implemented. The original kit remains the rollback baseline.

**The v4.40 multiplayer movement correction still requires real WebRTC and physical Android verification. v4.41 and this planning investigation do not resolve that testing gap.** No browser, physical-device, live-peer, gameplay or performance validation is claimed here. Legacy shop-overlay behavior, broad protocol hardening, AI redesign and durable reconnect remain outside this plan's implementation scope.
