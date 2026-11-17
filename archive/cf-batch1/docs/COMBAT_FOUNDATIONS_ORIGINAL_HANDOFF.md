# VEILWARDS — COMBAT FOUNDATIONS
## Post-v4.45.1 Integration Audit & Controlled Implementation Handoff

### MISSION

We have completed the design review for Veilwards' core combat mathematics, shared HP, healing, casualty mechanics, resurrection, respawning, and combat lifecycle.

These decisions have been consolidated following a read-only technical evaluation of Veilwards v4.44 and 31 subsequent design corrections.

**I want to begin preparing their implementation, but not through a massive, uncontrolled rewrite.**

The immediate objective is to examine the completed v4.45.1 codebase, identify the smallest safe implementation batches, and prepare the first Combat Foundations integration plan.

**Do not modify combat code until I explicitly approve the first batch.**

---

# 1. VERSION BASELINE — CRITICAL

The next scheduled release is:

**Veilwards v4.45.1 — Eight Groups & Smart Roster Insertion**

It builds upon v4.45 — Multi-Selection & Persistent Control Groups.

A separate specification for v4.45.1 has already been prepared.

That release is focused on control groups, deployment-card organization, and preserving player selections.

It is NOT a Combat Foundations release.

### Release sequencing

If v4.45.1 has not yet been completed, do not interrupt or replace its existing development plan.

Finish and verify v4.45.1 under its original scope.

Once v4.45.1 is completed and its source is available, use that version—not v4.44—as the new baseline for Combat Foundations work.

Do not merge the full combat overhaul into v4.45.1.

Do not automatically label the following release v4.46 or begin creating it without my approval.

### Reference material

Shared Google Drive project folder:

https://drive.google.com/drive/folders/1tLL84up5GFKArqhYDqkRfKX9WV-6rNbN

Previous Combat Foundations technical evaluation:

https://drive.google.com/file/d/1DGay5EPVcergKQvawoIBQ500_N2Wpf1L/view

I will also provide these supporting documents:

- Veilwards Combat Foundations — Consolidated Design Draft v0.3.
- Veilwards v4.45.1 — Eight Groups & Smart Roster Insertion specification.

Read the latest AI handoff, architecture documentation, relevant source files, changelogs, and regression tests.

If you cannot access any required document or source archive, say so rather than assuming its contents.

Do not treat the old v4.44 analysis as proof that the same code is still present in v4.45.1.

---

# 2. PRESERVE THE v4.45.1 CONTROL SYSTEM

This is especially important because Combat Foundations introduces new unit lifecycle states, which may affect selection and player controls.

The following v4.45.1 behaviors must remain intact.

## Eight numbered control groups

Support numbered control groups 1–8.

Preserve the intended keyboard controls:

| Input | Action |
|---|---|
| 1–8 | Recall corresponding group |
| Ctrl + 1–8 | Replace group with current selection |
| Shift + 1–8 | Add current selection to group |
| Ctrl + A | Select all commandable owned squads |
| Shift + Click | Add/remove a squad from selection |

Preserve working on-screen controls and any documented browser-shortcut alternatives.

A squad belongs to no more than one numbered group at a time.

Multiple squads can share one group.

Group buttons appear only for occupied groups, in ascending numeric order. A group that is temporarily non-commandable because its units are downed is not genuinely empty.

## Automatic group assignment

New recruits receive the lowest genuinely unoccupied control-group number.

A Regiment consists of two independently commandable detachments, Alpha and Bravo, each receiving its own available number.

If no number is available, the recruit remains unassigned rather than overwriting another group.

**Eight control groups do not mean eight deployment-capacity slots.**

Keep the existing four-capacity-slot system.

## Smart roster insertion

The roster uses an explicit persistent card order.

Newly recruited deployment cards are inserted according to their automatically assigned group-number references.

Existing cards retain their relative order.

There must be no permanent numeric sorting after recruitment.

Manual control-group changes must not continuously reorder roster cards.

A Regiment remains one deployment card even when Alpha and Bravo have different group numbers.

Roster positions, control-group numbers, and squad IDs are separate concepts.

## Persistence through combat lifecycle

The new DBNO and respawn systems must not destroy the control organization introduced in v4.45.1.

Specifically:

- A downed unit retains its original squad identity.
- Its control-group membership persists through DBNO and ordinary respawning.
- Its deployment card retains its position.
- A temporarily unavailable group must not become automatically available for a new recruit.
- Resurrection must not create a new squad identity.
- LAST STAND must not reshuffle roster cards or renumber groups.
- Stage transitions must preserve existing organization.
- Permanently retired units follow established removal and cleanup rules.

The existing Select All command should continue selecting commandable owned squads, not units currently unavailable because of DBNO or respawn.

For multiplayer, player-specific groups and roster organization must survive appropriate host snapshots and guest-state reconstruction.

**Do not let Combat Foundations accidentally undo the work completed in v4.45.1.**

---

# 3. COMBAT FOUNDATION DESIGN PRINCIPLES

Veilwards is an RTS roguelite.

It should feature understandable combat mathematics, meaningful positioning, and significant variety through upgrade combinations.

We do not want a complicated RPG resistance system or individual soldier damage simulation.

The main archetypes remain:

**Lone Hero:** Concentrated individual strength, mobility, and personal abilities.

**Warband:** A hero leading four soldiers, with coordinated group identity and member-based combat contributions.

**Regiment:** One recruitment-capacity slot containing two independently commandable five-model detachments, specializing in battlefield control and reinforcement.

For equivalent two-capacity-slot comparisons:

- One Lone Hero.
- Two Warbands.
- Four Regiment detachments.

Do not force these archetypes to have equal DPS or identical gameplay.

The current 20–30-second small-encounter reference is experimental, not a mandatory time-to-kill rule.

Do not add artificial damage bonuses or forced vulnerability mechanics to prevent naturally occurring stalemates.

---

# 4. UNIFIED DAMAGE MATHEMATICS

## Universal damage

All ordinary damage uses the same fundamental HP damage system.

There is no baseline physical-versus-magical resistance calculation.

Attack types may differ in range, targeting, projectiles, area effects, status effects, and other mechanical behavior.

No innate critical chance or random base-damage roll.

No baseline armor or damage reduction.

## Consolidated combat actions

A multi-model unit uses one consolidated attack-power value.

Individual animated soldiers do not independently resolve ordinary combat actions.

Preserve the existing distinctions between:

- Main Attacks.
- Secondary Attacks.
- Actions.
- Hits.
- Damage instances.

Secondary effects must retain their existing recursion protections.

Do not inadvertently turn one consolidated action into several separate attack events.

## Regent and enemy squad ATK

For ordinary Regiment detachments and multi-model enemy squads:

`CombinedATK = (BaseATK + EffectiveFlatATK) × (LivingModels / MaximumModels) × (1 + EffectivePercentageATK)`

Flat bonuses apply before casualty scaling.

At zero living models, the unit cannot attack.

Ordinary enemy squads follow the same proportional casualty scaling.

A single-model enemy retains its full attack contribution while alive.

## Warband ATK

Initially, every standard Warband uses these contribution weights:

- Hero: 60%.
- Soldier 1: 10%.
- Soldier 2: 10%.
- Soldier 3: 10%.
- Soldier 4: 10%.

General flat ATK bonuses are distributed through these contributions before casualty scaling.

For example:

100 base ATK + 20 flat ATK, with two soldiers remaining:

`120 × (0.60 + 0.10 + 0.10) = 96 ATK`

Hero-specific bonuses are separate from general group bonuses.

HP distribution and ATK distribution must remain independently configurable even though their initial percentages happen to match.

## Damage precision

Preserve fractional precision internally.

Do not round damage, healing, attack power, maximum HP, or current HP during calculations.

Round only the values displayed in the UI.

Do not use displayed, rounded values as authoritative combat state.

## Attack timing

The proposed ordinary attack interval is approximately two simulation seconds, subject to balancing.

Attack-speed upgrades may shorten the interval.

Do not introduce arbitrary hard attack-speed caps or new global proc restrictions.

## Projectiles and delayed attacks

Snapshot offensive power when an attack is committed or a projectile is released.

Evaluate the target's current defenses when the hit lands.

Preserve existing impact-triggered effects, particularly Kael's Coordinated Attack behavior.

Resolve damage and healing sequentially in deterministic host order.

Do not replace the existing combat loop with simultaneous batch damage resolution.

---

# 5. DAMAGE REDUCTION AND STAT UPGRADES

## Duplicate stat upgrades

Repeated copies of the same stat-modifying upgrade use diminishing returns.

The current proposed retention factor is 75%.

A repeated +20% modifier contributes:

- First copy: 20%.
- Second copy: 15%.
- Third copy: 11.25%.
- Fourth copy: 8.4375%.

The factor should remain configurable.

Use existing stable upgrade IDs and owner-wide progression records, including upgrades that affect future recruits.

Do not create a duplicate progression or inventory system.

Effect-mechanic upgrades such as additional attacks, extra targets, or special piercing behavior do not automatically follow the generic stat formula.

The final grouping rule for different percentage-ATK upgrade families remains an explicitly open specification item.

## Damage reduction

Independent defensive sources stack multiplicatively:

`IncomingDamage = RawDamage × Product(1 - DR_source)`

Repeated copies of the same defensive stat item first combine into one effective source after diminishing returns.

Different sources then multiply.

**Total ordinary effective damage reduction is capped at 95%.**

Ordinary DR cannot produce negative damage.

Future explicit invulnerability mechanics are separate and are not authorized here.

## Existing Knight support

Preserve the existing Knight support mechanic:

- 13% DR per nearby supporting Knight.
- Maximum 45% from the aggregate Knight aura.
- The aggregate counts as one DR source.
- This source multiplies with independent defenses.
- The overall 95% ordinary DR limit still applies.

Do not apply duplicate-item diminishing returns to Knight aura participants.

---

# 6. SHARED HP AND CASUALTIES

All multi-model combat groups use one shared HP pool.

Do not introduce independent soldier HP objects.

Maintain the authoritative living-model count.

## Regiment thresholds

For a five-model Regiment with 400 maximum HP, each model represents an 80-HP capacity.

Damage and recovery use different transitions.

**Damage:** Survivors may remain alive with partially depleted HP.

**Healing:** A lost soldier returns only after its full model capacity has been restored.

For example, a Regiment at 150/400 HP with two surviving soldiers:

- At 200 HP: still two soldiers.
- At 240 HP: three soldiers.
- At 320 HP: four soldiers.
- At 400 HP: five soldiers.

Use stateful threshold transitions, not unconditional model-count recalculation every frame.

Regiment casualty loss can use the appropriately bounded ceiling rule.

Regiment model restoration uses completed HP capacities, with the appropriately bounded floor rule.

## Warband thresholds

Warbands initially use a universal HP distribution:

- Hero reserve: 60% maximum HP.
- Four soldiers: 10% maximum HP each.

Soldiers are lost before the hero.

The hero survives with any positive Warband HP, even if every soldier has fallen.

Missing soldiers return only when their complete recovery thresholds are reached.

For example, a 500-HP Warband:

- 300 HP: hero only.
- 350 HP: hero + one restored soldier.
- 400 HP: hero + two.
- 450 HP: hero + three.
- 500 HP: full group.

## Maximum HP changes

Maximum-HP upgrades preserve current HP percentage.

`NewCurrentHP = OldCurrentHP × (NewMaximumHP / OldMaximumHP)`

For example:

50/100 becomes 75/150 after a 50% max-HP increase.

Living-model count remains unchanged when the maximum-HP modifier is applied.

DBNO units remain downed.

This replaces the older maximum-HP-only rule that left current HP unchanged.

---

# 7. HEALING AND REGENERATION

Independent healing sources stack additively.

Healing is clamped at maximum HP.

Ordinary healing cannot resurrect a DBNO unit.

## Recovery zones

Recovery zones restore **5% of the target's maximum HP per simulation second**.

They may function during combat.

The recovery-zone mechanic is separate from the Primary Respawn Point, even if the current crystal provides both functions.

## Mira and healer-role units

All approved healing abilities use:

`Healing = CurrentCombinedATK × AbilityCoefficient`

Each healing ability has its own configurable coefficient.

Mira must have a usable combined ATK value despite not performing ordinary offensive attacks.

Preserve her existing healing triggers, cooldowns, targeting behavior, and action classifications.

Do not finalize new healing coefficients without review.

## Regiment passive regeneration

Regiments regenerate **0.5% maximum HP per simulation second** after five seconds without combat activity.

Combat activity means the Regiment performs a hostile action or receives enemy damage.

Enemy proximity alone does not prevent regeneration.

A new hostile action or received enemy damage resets the five-second delay.

Passive regeneration uses ordinary shared-HP model-recovery thresholds and does not work during DBNO.

It can coexist with external healing.

No separate baseline manpower resource is required.

## Shop healing

Preserve the existing shop healing benefit for surviving units.

However, model restoration must follow the same shared-HP recovery thresholds.

Do not independently restore arbitrary soldier counts.

Hope of the World is a separate deferred mechanic, not baseline regeneration.

---

# 8. DBNO AND RESURRECTION

## DBNO

When a player-controlled allied combat unit reaches zero HP, it enters DBNO for 20 simulation seconds.

The player may skip DBNO to begin ordinary respawn cooldown immediately.

Ordinary enemies do not use DBNO or standard resurrection.

DBNO units are normally untargetable and cannot receive additional ordinary HP damage.

Higher-difficulty enemy mechanics that can attack downed units may be designed later, but are not authorized for the current implementation.

## Resurrection area

Use a **3×3-tile resurrection zone** centered on the downed unit.

Do not implement the previously considered four-cardinal-tile system.

There are no reserved resurrection positions.

Normal movement and occupancy rules remain valid.

## Automatic eligibility

A genuinely idle allied unit inside the zone may automatically begin participating.

It must have no active incompatible tactical order or combat action.

A completed one-time movement command does not prevent eligibility.

An ally walking through the zone or holding an active defensive order must not automatically abandon that task.

When several downed allies are eligible, choose the one with the least DBNO time remaining.

One rescuer may participate in only one resurrection at a time.

Once assigned, its target remains locked until completion or interruption.

## Participation and interruption

Ordinary rescuers stop moving, attacking, and initiating active abilities.

Taking damage alone does not interrupt resurrection.

A replacement player order, forced displacement outside the eligible area, or the rescuer being defeated ends its participation.

Previously committed projectiles and compatible passive effects may continue resolving.

### Healer-role exception

Healers such as Mira may continue normal healing and stationary healing skills while resurrecting.

Healing uses normal cooldowns, ranges, and combined-ATK calculations.

It does not interrupt resurrection.

Healers still cannot move or initiate offensive actions while participating.

The exception should be based on role/capability rather than hardcoding Mira's name.

## Resurrection speed

Each participating combat unit or independent detachment counts as one rescuer.

Individual animated soldiers do not count separately.

Use one normalized progress value per downed target.

The full-duration formula is:

`Duration = max(2 seconds, 10 seconds - 2 seconds × ActiveRescuers)`

Thus:

- 1 rescuer: 8 seconds.
- 2 rescuers: 6 seconds.
- 3 rescuers: 4 seconds.
- 4 or more: 2 seconds.

Progress advances according to the current participant count.

Adding or removing rescuers changes only future speed.

Already accumulated progress does not jump or decrease.

**If the final rescuer leaves, progress immediately resets to zero.**

The DBNO countdown pauses while at least one rescuer is actively participating.

If new resurrection participation begins on the exact simulation update that DBNO would expire, resurrection wins that tie.

## Successful resurrection

A successful battlefield resurrection returns the unit at its downed location with **50% maximum HP**.

Initialize restored models using fully completed HP recovery thresholds.

Example:

A five-model Regiment at 200/400 HP returns with **two soldiers**, not three.

A Warband at 250/500 HP under the initial HP distribution returns with its hero only.

Do not use damage-side casualty thresholds to initialize resurrection.

---

# 9. ORDINARY RESPAWNING

If DBNO expires or is deliberately skipped, begin the appropriate cooldown.

- Lone Hero: 15 seconds.
- Warband: 10 seconds.
- Regiment: 5 seconds per independent detachment.

The ordinary respawn occurs at a configurable Primary Respawn Point (PRP).

Do not hardcode the crystal as the only possible PRP.

## Respawn recovery

Ordinary respawning restores **75% maximum HP by default**.

Restore models according to complete recovery capacities.

Examples:

- Lone Hero: 562.5/750 HP.
- Warband: 375/500 HP, hero + one soldier.
- Regiment: 300/400 HP, three soldiers.

Future roguelite upgrades may increase respawn recovery or improve regeneration.

Do not implement new recovery upgrades unless separately approved.

## Spawn placement

Units must be placed immediately in suitable available positions around the PRP.

Simultaneous respawns should use the existing movement and occupancy constraints.

Reuse appropriate placement infrastructure.

If no legal placement position exists at all, report a proposed deterministic fallback for approval rather than silently stacking units unpredictably.

## Stage transitions

When a new combat stage begins, units still in DBNO or waiting for respawn automatically complete ordinary respawning at their applicable recovery percentage.

Existing unfinished lifecycle timers are cleared.

Surviving units retain the existing shop healing behavior under the new shared-HP rules.

Purchases and acquired upgrades persist.

Control-group assignments and roster order from v4.45.1 must remain unchanged.

---

# 10. LAST STAND

Introduce the team-wide **LAST STAND** recovery resource.

Use the exact on-screen wording:

**LAST STAND**

No apostrophe.

The resource is available once per Act.

The Act system itself is not yet defined.

Until Acts are introduced, use a clearly documented temporary one-charge-per-run rule.

Do not automatically replenish the charge every stage.

## First complete team wipe

When no player-controlled allied combat units remain active, begin a five-simulation-second LAST STAND countdown if the resource is still available.

Ordinary DBNO and respawn timers continue during the countdown.

If any allied unit returns to active status before the countdown finishes, cancel it immediately and preserve the charge.

If another complete wipe occurs later, begin a new five-second countdown.

## LAST STAND activation

If the countdown finishes with no living allied units:

- Consume the charge.
- Restore every recruited, non-retired allied combat unit.
- Restore 100% maximum HP and every model.
- Return the army together around the PRP.
- Preserve all recruited units and upgrades.
- Preserve enemies, enemy HP, objectives, and stage progress.
- Preserve control groups and deployment-card order.
- Display the LAST STAND cue.

This is not a stage restart.

## Subsequent complete team wipe

If the charge has already been consumed and the entire team is wiped again, the run ends.

A confirmed stage victory takes priority over a pending LAST STAND countdown, canceling the countdown without consuming the resource.

Objective-specific failure conditions remain independent.

Host-authoritative event ordering must cover exact timing ties, including ordinary respawn completion on the same update as LAST STAND expiry.

---

# 11. PRESERVE EXISTING SKILLS AND SPECIAL ATTACKS

Do not change existing skill behaviors simply because their numerical calculations are being unified.

Specifically preserve:

**Kael:** Coordinated Attack readiness, spear-impact activation, delayed supporting attacks, and nonrecursive Secondary behavior.

**Wren:** Piercing Strike remains a replacement of the appropriate Main Attack.

**Archer Backup:** Uses 50% of the current combined detachment ATK, including surviving models and approved stat modifiers. Preserve its existing trigger and action classification.

**Inspired Strike and Veterancy:** Preserve approved targeting, hit counts, coefficients, and Secondary effect rules.

**Mira:** Preserve healing targets and ability behavior while migrating healing power to combined ATK.

Existing movement physics, formation behavior, tactical orders, attack-move, defensive positions, manual targeting, and control-group mechanics must remain operational.

Do not implement advanced Q/E skill routing as part of the Combat Foundations migration unless separately authorized.

---

# 12. PROVISIONAL BALANCE VALUES

These are test references, NOT mandatory release values.

| Unit | Example HP | Example ATK |
|---|---:|---:|
| Lone Hero | 750 | 150 |
| Offensive Warband | 500 | 100 |
| Regiment detachment | 400 | 50 |
| Small enemy squad | 300 | 36 |

The provisional ordinary attack interval is two seconds.

Ordinary enemy squads may contain three models; medium squads may contain five.

Larger and elite enemies may use different explicitly designed formations.

Do not treat these examples as an instruction to immediately overwrite the entire existing roster or redesign enemy encounters.

Enemy multi-model formation support should be planned as a separately testable integration step.

Do not expand the existing playable unit roster before the initial release.

---

# 13. TECHNICAL INTEGRATION REQUIREMENTS

The current game already has:

- Shared squad HP.
- Consolidated combat actions.
- Main/Secondary action distinctions.
- Independent Regiment detachments.
- An upgrade registry.
- Host-authoritative combat.
- A growing movement and control system.

Reuse these systems wherever practical.

The older Codex audit found important inconsistencies, particularly ordinary attacks not respecting casualties, premature numerical rounding, disconnected healing operations, and absent DBNO/respawn lifecycle infrastructure.

Verify each finding against v4.45.1 before planning a change.

## Prefer incremental integration

Separate the work into controlled stages:

**Batch 1 — Core attack/stat mathematics**

Shared combined-ATK calculations, member contributions, offensive precision, and compatible action integration.

**Batch 2 — HP and casualty operations**

Shared damage/healing operations, casualty transitions, model recovery, and percentage-preserving maximum HP changes.

**Batch 3 — Upgrades and damage reduction**

Stat diminishing returns, defensives, DR ceiling, numerical UI previews, and appropriate owner-wide caches.

**Batch 4 — Healing and regeneration**

Recovery zones, Mira's combined-ATK healing integration, Regiment passive regeneration, and shop healing consistency.

**Batch 5 — Combat lifecycle**

DBNO, ordinary respawning, Primary Respawn Point, LAST STAND, stage integration, persistence, and multiplayer synchronization.

**Batch 6 — Battlefield resurrection**

Automatic idle-unit participation, 3×3 zones, cooperative progress, interruption rules, healer multitasking, and movement-order integration.

**Batch 7 — Enemy formations and balance testing**

Enemy casualty scaling, experimental encounter configurations, and controlled balancing.

These are proposed boundaries, not authorization to implement all seven batches immediately.

If code dependencies require a different sequence, explain the reasons.

## Performance

Avoid per-model combat simulation.

Do not introduce unnecessary per-frame scans, redundant timers, or large caching systems without a clear invalidation model.

Keep HP and combat authority on the host.

Existing v4.44 historical performance evidence suggests significant rendering/shadow costs. Do not assume the new mathematical formulas are responsible for low FPS without profiling.

Preserve PC and Android compatibility throughout.

---

# 14. REQUIRED TESTING

Every future implementation batch needs focused regression tests alongside the existing project suite.

The test plan must cover:

**Combat math:** Fractional damage, casualty-based ATK, flat bonuses, percentage modifiers, DR stacking, the 95% cap, and action classifications.

**Shared HP:** Exact casualty boundaries, damage/healing hysteresis, maximum HP scaling, Warband reserves, and model recovery.

**Healing:** Additive sources, Mira scaling, shop healing, crystal recovery, and Regiment regeneration.

**Lifecycle:** DBNO entry, skip, expiration, resurrection completion, ordinary respawn, PRP placement, stage transitions, and LAST STAND.

**Multiplayer:** Host authority, valid player ownership, resurrection synchronization, snapshots, lifecycle transitions, and guest reconnect/state replacement where supported.

**v4.45.1 controls:** All eight control groups, lowest-free-number assignment, Regiment Alpha/Bravo groups, persistent roster insertion order, selection, movement, and temporary unavailability.

**Existing skills:** Kael, Wren, Archer Backup, Mira, Lone Hero skills, and Secondary Attack recursion protections.

**Performance:** Large Regiment-heavy battles, shadow settings, simulation/frame timing, PC, and Android.

Do not claim physical Android testing or live WebRTC testing unless those tests were genuinely performed.

Do not bypass regression failures by deleting unrelated tests.

---

# 15. WHAT I WANT YOU TO DO FIRST

**This is the immediate authorized task.**

After the v4.45.1 release source is available, conduct a read-only integration audit against that exact version.

Do not edit source code during this first task.

Please deliver:

### A. Verified baseline

Identify the exact source archive, version, and development documentation inspected.

Confirm whether v4.45.1 is complete and whether the expected source and regression records are available.

### B. v4.44-to-v4.45.1 change assessment

Identify which control, selection, movement, roster, and simulation functions have changed since the earlier Combat Foundations evaluation.

Do not repeat the entire v4.44 audit unnecessarily.

Focus on changes that could affect Combat Foundations integration.

### C. Updated compatibility matrix

For each Combat Foundations mechanic, identify whether it is:

- Already compatible.
- Partially implemented.
- Missing.
- Conflicting.
- Unable to verify.

Provide exact source locations.

### D. v4.45.1 preservation audit

Explain how future DBNO, resurrection, respawn, and LAST STAND implementations can preserve:

- Eight persistent control groups.
- Temporarily unavailable membership.
- Independent Regiment detachments.
- Smart roster insertion order.
- Stable squad IDs.
- Four-slot deployment capacity.
- Player-specific multiplayer organization.
- Existing movement and tactical commands.

### E. First implementation proposal

Prepare a detailed plan for **Batch 1 only: Core attack/stat mathematics**.

Identify:

- Exact functions and files to change.
- Existing helpers to reuse.
- Proposed minimal interfaces.
- Mathematical edge cases.
- Regression tests to add.
- Potential numerical behavior changes.
- Multiplayer implications.
- Likely performance impact.
- Rollback strategy.

Do not implement Batch 1 yet.

### F. Remaining blockers

Separate genuinely unresolved design questions from routine engineering decisions.

Do not reopen settled corrections unless there is an actual contradiction or implementation impossibility.

For any blocker, explain the smallest decision needed to proceed.

---

# 16. STRICT SCOPE AND FINAL INSTRUCTIONS

This work is not permission for a full engine rewrite.

Do not change the v4.45.1 control-group behavior.

Do not redesign the roster.

Do not introduce additional playable units, unrelated skills, new maps, or new stages.

Do not introduce the Grand Expedition concept or expand the release roadmap.

Do not automatically rebalance every unit using the experimental numbers.

Do not invent new combat mechanics to resolve hypothetical balance concerns.

Do not begin implementing DBNO, resurrection, LAST STAND, or Batch 1 simply because they are described here.

**The current assignment is to prepare a safe, precise integration plan using v4.45.1 as the baseline.**

After producing the report, stop and request my explicit approval before modifying any source files.

I want this project developed carefully, in small, independently testable batches, without sacrificing the movement controls, multiplayer behavior, or roster organization that we already have.

The objective is to make Veilwards' combat foundation consistent, expandable, and maintainable—not to rebuild a functioning game from scratch.