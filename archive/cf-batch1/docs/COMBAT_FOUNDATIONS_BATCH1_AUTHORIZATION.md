# VEILWARDS — COMBAT FOUNDATIONS
## BATCH 1 IMPLEMENTATION AUTHORIZATION
### Post-v4.45.1 | Core Attack & Stat Mathematics

---

# MISSION

I have reviewed your complete **Veilwards v4.45.1 Combat Foundations Integration Audit**.

Your findings indicate that v4.45.1 is a suitable development baseline, that the existing combat architecture can support incremental mathematical corrections, and that an engine rewrite is unnecessary.

I am now authorizing the first controlled implementation batch.

**BATCH 1 — CORE ATTACK AND STAT MATHEMATICS**

However, this authorization is conditional on successfully reconciling our design documents before making source changes.

The goal is to establish a reliable mathematical foundation while preserving Veilwards' existing combat behavior, multiplayer architecture, movement controls, and newly completed v4.45.1 control-group system.

This is not authorization for a complete Combat Foundations overhaul.

---

# 1. MANDATORY DOCUMENT RECONCILIATION

Before modifying any source files, read and reconcile the following three documents:

1. **Veilwards Combat Foundations — Consolidated Design Draft v0.3**, supplied as an attachment.
2. **The latest Combat Foundations implementation handoff**, containing our approved mechanics and integration requirements.
3. **Veilwards v4.45.1 Combat Foundations Integration Audit**, your completed technical assessment and Batch 1 proposal.

Also consult the latest v4.45.1 architecture documentation, AI handoff, changelog, source code, and relevant regression tests.

The consolidated design reflects our Combat Foundations decisions, including the 31 corrections established during the design review.

The latest handoff specifies how those decisions should integrate with v4.45.1.

The implementation audit identifies existing code behavior, technical risks, recommended changes, and implementation boundaries.

These documents serve different purposes and should be interpreted accordingly.

## 1.1 Mandatory conflict stop rule

**BEFORE MODIFYING ANY SOURCE CODE, reconcile all three documents.**

If the documents contain conflicting requirements that materially affect Batch 1:

**STOP. DO NOT BEGIN IMPLEMENTATION.**

Report:

1. The exact conflicting requirements.
2. The document and section containing each requirement.
3. Which previously approved Combat Foundations decisions are affected.
4. The technical consequences of each possible interpretation.
5. Your recommended resolution and the reasoning supporting it.

**Do not independently select an interpretation, silently prioritize one document, or implement a compromise without my explicit approval.**

This applies to substantive conflicts involving:

- Combat damage formulas.
- Warband or Regiment contribution mathematics.
- Flat or percentage ATK behavior.
- Offensive snapshot timing.
- Combat action classifications.
- Upgrade effects.
- Attack-triggered mechanics.
- Numerical precision.
- Any other approved gameplay behavior that materially affects Batch 1.

A newer document does not automatically override an older one.

Likewise, the absence of a detail from a later summary does not automatically invalidate a previously approved rule.

Distinguish a genuine contradiction from an intentionally incomplete summary.

## 1.2 Existing code differences are not automatically design conflicts

The v4.45.1 source currently contains mathematical behaviors that differ from our finalized Combat Foundations design.

Those differences are the reason Batch 1 exists.

For example, existing casualty-independent ordinary attack power is not itself a conflict requiring approval, because our new design explicitly replaces that behavior.

A conflict requiring approval exists when the approved requirements themselves are materially inconsistent or cannot be implemented together as specified.

## 1.3 Routine engineering decisions

Routine engineering decisions may proceed without additional approval when they do not change gameplay behavior or contradict an approved requirement.

Examples include:

- Helper function placement.
- Internal naming.
- File organization.
- Choosing a simple data structure.
- Refactoring duplicated calculations.
- Test organization.
- Maintaining compatibility wrappers.

If no material conflicts are found and all required documents are available, proceed with the already authorized Batch 1 scope.

If the v0.3 document cannot be accessed or read, report that limitation and stop before editing.

**Document reconciliation is a mandatory pre-implementation gate, not an optional review.**

---

# 2. IMPLEMENTATION AUTHORIZATION

Once Section 1 has been completed successfully:

**I APPROVE IMPLEMENTATION OF BATCH 1 ONLY.**

Proceed with the bounded candidate described in Section E of your v4.45.1 Integration Audit.

### Authorized work

- Unified combined-ATK mathematics.
- Casualty-based attack contributions.
- General flat ATK distribution.
- Fractional offensive calculations.
- Offensive commitment snapshots.
- Numerical integration with existing attacks and effects.
- Archer Backup numerical correction.
- Related offensive UI previews.
- Focused regression testing.

### Not authorized

- Batch 2 or later development.
- The DBNO lifecycle.
- Resurrection.
- Ordinary respawning.
- LAST STAND.
- New enemy formations.
- Full combat balancing.
- New upgrade mechanics.
- New player units.
- New stages or maps.
- Movement-system redesign.
- Control-system redesign.
- Engine rewrite.

Use the verified **v4.45.1 Complete Recovery Kit** as the immutable development baseline.

Create a separate Batch 1 candidate rather than modifying the archived release.

Do not create a new numbered public release without further authorization.

---

# 3. UNIFIED COMBINED-ATK MATHEMATICS

Create a common, precise combined-ATK evaluation mechanism.

Reuse the existing combat architecture and upgrade records wherever practical.

Do not create redundant formula implementations across different attack types.

## 3.1 Regiment contribution

For Regiment detachments:

`CombinedATK = (BaseATK + EffectiveFlatATK) × (LivingModels / MaximumModels) × (1 + EffectivePercentageATK)`

Each Regiment detachment has five models by default.

Living-model contribution is proportional to the number of surviving models.

A detachment with zero living models cannot initiate an ordinary attack.

Do not generate empty Main Attack events or advance attack counters for a zero-model detachment.

### Example

A Regiment has:

- Base ATK: 50.
- General flat ATK bonus: +20.
- Three of five models alive.
- No percentage ATK modifier.

Expected result:

`(50 + 20) × 3/5 = 42 ATK`

## 3.2 Warband contribution

Standard Warbands use the following initial attack contributions:

- Hero: 60%.
- Soldier 1: 10%.
- Soldier 2: 10%.
- Soldier 3: 10%.
- Soldier 4: 10%.

The combined contribution decreases as soldiers are lost.

General flat ATK bonuses are distributed across the member contributions before casualty scaling.

### Example

A Warband has:

- Base ATK: 100.
- General flat ATK bonus: +20.
- Hero alive.
- Two of four soldiers alive.
- No percentage ATK modifier.

Expected result:

`(100 + 20) × (0.60 + 0.10 + 0.10) = 96 ATK`

Do not apply the general flat bonus in full after casualty scaling.

This explicitly implements Combat Foundations Correction #31.

## 3.3 Explicitly hero-targeted modifiers

General Warband bonuses and explicitly hero-targeted bonuses are separate concepts.

Preserve the ability to distinguish them mathematically.

However, do not invent new hero-targeted upgrade items or progression mechanics during Batch 1.

## 3.4 Separate HP and ATK profiles

Warband ATK contribution weights must remain separate from Warband HP distribution weights.

Their initial percentages are similar, but their underlying mechanics are independent.

Batch 1 does not authorize implementing the new Warband HP reserve and model-recovery system.

Those changes belong to Batch 2.

## 3.5 Lone Heroes

Lone Heroes use their applicable full individual attack contribution.

Do not introduce artificial soldier-count dependencies into Lone Hero calculations.

Preserve existing eligibility, attack timing, ability coefficients, and skill behavior.

---

# 4. FRACTIONAL NUMERICAL PRECISION

Remove unnecessary intermediate offensive rounding.

Attack power, offensive modifiers, committed damage values, and actual resolved damage should retain appropriate fractional precision.

**Round for presentation, not for authoritative mathematics.**

For example:

An offensive value of 49 multiplied by 1.16 should produce:

`56.84`

Not:

`57`

Likewise:

`49 × 1.10 = 53.9`

Not:

`54`

Maintain host-authoritative precision.

Do not use rounded client-facing HP values as authoritative combat inputs.

Preserve existing deliberate discrete values, such as model counts, action counters, and integer-based targeting rules.

Do not extend this batch into an unrelated rewrite of every numerical system.

---

# 5. OFFENSIVE COMMITMENT SNAPSHOTS

Implement consistent offensive-value snapshots for committed attacks and delayed effects.

This is a critical part of Batch 1.

## 5.1 Snapshot timing

Capture the attacker's offensive values at the actual authoritative attack commitment or release event.

**Do not confuse pressing a skill button with releasing an attack.**

Some abilities have a windup, animation, or delayed release.

For those abilities, preserve their existing timing behavior while identifying the appropriate point at which the offensive attack becomes committed.

The snapshot must occur before attack-triggered effects can modify the committed attack's power.

## 5.2 Offensive snapshot contents

Capture the appropriate offensive values, potentially including:

- Current combined ATK.
- Relevant general and individual modifiers.
- Approved damage multipliers.
- Applicable offensive bonuses.
- Other offense-side values needed by the existing damage resolver.

The exact internal representation may be determined during implementation.

Do not capture target defenses as permanent offensive properties.

## 5.3 Impact-time defenses

When a committed attack lands:

- Use the attacker's committed offensive values.
- Evaluate the target's currently applicable defenses.
- Preserve the existing target validity rules.
- Preserve the established hit and damage event sequence.
- Apply damage through the authoritative resolution system.

Target defenses are evaluated at impact, not frozen at attack release.

## 5.4 Multi-hit actions

A committed multi-hit action retains its appropriate offensive snapshot throughout that action.

Do not repeatedly recalculate offensive strength merely because the same committed action strikes multiple targets.

Preserve each ability's existing target-rechecking rules where applicable.

## 5.5 Independent attack participants

For Kael's Coordinated Attack:

Each supporting participant uses its own offensive values.

Supporting units must not inherit Kael's ATK or modifiers.

Preserve the existing spear-impact activation and delayed supporting attack semantics.

---

# 6. PRESERVE MAIN AND SECONDARY ATTACK RULES

Veilwards already distinguishes:

- Main Attacks.
- Secondary Attacks.
- Actions.
- Hits.
- Damage instances.

Preserve this architecture.

Do not multiply consolidated attacks into independent attacks from every animated model.

Do not allow Secondary Attacks to trigger recursive chains that were previously prohibited.

Reuse the existing action ledger, counters, and effect dispatch system.

The new mathematics must integrate with the existing action taxonomy rather than replacing it.

---

# 7. PRESERVE EXISTING UNIT SKILLS

This batch changes numerical foundations, not established skill design.

## Kael — Coordinated Attack

Preserve:

- Existing readiness cycle.
- Activation through the appropriate Main spear attack.
- Impact-triggered coordination.
- Eligible ally and target rules.
- Each participant's own offensive snapshot.
- Secondary Attack classification.
- Existing recursion protections.
- Existing behavior when the original target is defeated.

Do not redesign the ability.

## Wren — Piercing Strike

Preserve:

- Replacement of the appropriate Main Attack.
- Existing attack-count trigger.
- Piercing and target-selection behavior.
- Existing skill coefficients.
- Single consolidated Main Attack classification.

Correct the numerical power source without changing the ability's purpose.

## Archer Backup

**Approved numerical correction:**

Archer Backup uses **50% of the current combined detachment ATK**, including casualty scaling and approved current modifiers.

Do not calculate it from unscaled base damage.

Preserve:

- Existing trigger.
- Existing timing.
- Existing target preferences.
- Existing restrictions concerning surviving figures.
- Secondary Attack classification.
- Recursion protections.

## Inspired Strike and Veterancy

Preserve their existing targeting patterns, hit counts, rank coefficients, action classifications, and independent detachment counters.

Use committed offensive values where required.

Do not change their established upgrade mechanics.

## Lone Hero skills

Preserve existing windups, attack ranges, cooldowns, targeting, and animation-related timing.

Existing fixed-value skill coefficients should remain intact unless the approved mathematical migration explicitly requires a different calculation.

Do not convert every skill into a newly invented ATK coefficient.

## Mira and Healers

Do not implement Mira's future combined-ATK healing conversion during Batch 1.

That belongs to the later healing integration.

Importantly:

**A future nonzero combined ATK value for healing must not automatically grant Mira offensive attack capabilities.**

Plan for offensive eligibility to remain distinct from support-stat availability.

Do not unintentionally make Mira participate in offensive Coordinated Attacks merely because she eventually receives a usable healing ATK value.

---

# 8. RETAIN EXISTING UPGRADE BEHAVIOR

Batch 1 should support the approved mathematical architecture without prematurely implementing the full stat-upgrade overhaul.

Our future stat-modifying upgrades use diminishing returns, but the complete modifier aggregation system belongs to Batch 3.

Therefore:

- Preserve current upgrade IDs.
- Preserve current owner-wide upgrade records.
- Preserve existing progression and recruitment eligibility.
- Preserve existing rank effects unless expressly changed within Batch 1.
- Do not introduce new damage-training retention behavior prematurely.
- Do not invent percentage-ATK family stacking rules.
- Do not create a duplicate upgrade registry.

New generic modifier inputs may default to zero until their approved progression mechanics are integrated.

Existing positional bonuses and formation behavior should be preserved.

If an unresolved percentage-ATK grouping question does not affect Batch 1, record it as a future dependency rather than blocking unrelated implementation.

If it materially affects the correct Batch 1 formula, apply the mandatory conflict stop rule.

---

# 9. PRESERVE v4.45.1 CONTROLS AND ROSTER ORGANIZATION

The completed v4.45.1 control update is protected.

Do not regress:

- Eight independent control groups.
- Automatic lowest-available-number assignment.
- Conditional display of occupied group buttons.
- Persistent player-specific group membership.
- Smart one-time roster insertion.
- Explicit persistent roster order.
- Independent Regiment Alpha/Bravo group assignments.
- Four-slot deployment capacity.
- Multi-selection.
- Select All.
- Shift-click selection.
- Tactical movement orders.
- Attack-Move.
- Defensive Position.
- Manual targeting.
- One-time armed-command reset.
- Existing keyboard and touch controls.

Do not modify stable squad identities to satisfy new mathematics.

Do not use viewer-local selection or commandability checks as general combat eligibility predicates.

The host must evaluate combat correctly for every player, regardless of the local viewer's selected units.

Combat calculations must not trigger roster changes, selection mutations, or control-group reassignments.

---

# 10. MULTIPLAYER REQUIREMENTS

Preserve host-authoritative combat.

For Batch 1:

- The host calculates authoritative offensive power.
- Committed attack snapshots may remain transient host-side action data.
- Existing stable squad IDs remain unchanged.
- No new control-group synchronization system is required.
- No new database or external server is required.
- Existing HP and unit presentation synchronization should continue working.
- Guest-side UI must not become a source of authoritative combat values.

Preserve v4.45.1's same-run guest organization behavior.

Do not claim durable reconnect or cross-session persistence if it has not been implemented.

The existing multiplayer builds must remain compatible with their own corresponding release sources.

Do not claim live WebRTC verification unless actually tested.

---

# 11. PERFORMANCE AND ARCHITECTURE

The implementation should be incremental and maintainable.

Reuse the existing source architecture and concatenated engine-part system.

Prefer a small number of shared calculation functions rather than separate, inconsistent formulas.

The previous audit suggested maintaining `phase2SurvivingPower` as a compatibility wrapper around the shared evaluator.

That is acceptable if it preserves existing behavior and avoids duplicated calculations.

Avoid:

- Per-model combat simulation.
- Expensive global scans on every attack.
- Redundant damage pipelines.
- Unnecessary caching infrastructure.
- New attack-event recursion.
- Unrelated rendering changes.

Use committed offensive results where doing so avoids repeated calculations.

However, do not claim performance gains without measuring them.

Do not change movement physics or rendering behavior as part of this batch.

---

# 12. IMPLEMENTATION BOUNDARIES

Use the narrow source-edit proposal from Section E of your integration audit.

The expected production edit surface is primarily:

- `02_terrain_state_draft_and_shop.part`
- `03_pathfinding_ai_and_combat.part`
- `03a_combat_effects_and_upgrade_registry.part`
- `05_ui_input_and_screen_flow.part`
- `07b_training_ground.part`

Also update the relevant regression tests and necessary build metadata or development documentation.

Do not interpret this file list as permission to redesign unrelated functions within those modules.

The identified control, selection, movement, roster, and multiplayer code must remain intact unless a narrowly scoped compatibility change is genuinely unavoidable.

If an unexpected dependency requires modifying a major system outside the proposed Batch 1 scope, document it and request approval before expanding the work.

---

# 13. REGRESSION TESTING — MANDATORY

Your audit reported a clean v4.45.1 baseline:

- 403 regression tests passed.
- Four browser smoke checks passed.
- Recovery-kit integrity checks passed.
- Source and distributed builds matched.

Those are baseline findings, not automatic proof that the new candidate works.

After implementation, rerun the full applicable test suite and add focused Batch 1 coverage.

## 13.1 Combined-ATK tests

Verify:

- Full-strength Regiments.
- Partial Regiment casualties.
- Zero-model attack prevention.
- Full-strength Warbands.
- Hero-only Warbands.
- Intermediate Warband soldier counts.
- Lone Hero independence.
- General flat ATK scaling.
- Hero-specific modifier separation where applicable.

Required numerical cases:

`(50 + 20) × 3/5 = 42`

`(100 + 20) × 0.8 = 96`

## 13.2 Precision tests

Verify that fractional values survive:

- Offensive stat calculations.
- Flat and percentage modifiers.
- Skill coefficients.
- Committed snapshots.
- Actual HP subtraction.

Ensure intermediate rounding does not reappear through compatibility wrappers.

## 13.3 Action classification tests

Verify:

- One consolidated Main Attack per intended cycle.
- No per-soldier attack multiplication.
- No empty Main Attack events from zero-model detachments.
- Correct Secondary classifications.
- No recursive effect chains.
- Existing independent detachment counters.

## 13.4 Skill regression tests

Verify:

- Kael's delayed coordination.
- Wren's Main Attack replacement.
- Archer Backup's corrected scaling.
- Inspired Strike.
- Veterancy.
- Lone Hero skills.
- Existing upgrade-trigger conditions.
- Existing effect recursion protections.

## 13.5 Snapshot tests

After an attack is committed, modify the attacker's relevant offensive circumstances before impact.

Verify that the committed attack retains its captured offensive values.

Test changes involving:

- Casualties.
- Offensive upgrades.
- Positional modifiers.
- Applicable auras.
- Delayed impacts.

Verify that target defenses still reflect their state at impact.

Also confirm that an ability with an existing windup does not capture its offensive snapshot earlier than intended.

## 13.6 UI preview tests

Offensive previews affected by Batch 1 must use the correct updated calculations.

Preview calculations must not:

- Create combat actions.
- Advance attack counters.
- Change unit selection.
- Modify control groups.
- Alter regeneration state.
- Mutate authoritative combat records.

## 13.7 v4.45.1 regression protection

Retest the completed control system, including:

- Groups 1–8.
- Automatic group assignment.
- Hidden-group creation.
- Smart roster insertion.
- Regiment Alpha/Bravo controls.
- Multi-selection.
- Tactical commands.
- Persistent organization across encounters.
- Guest-state reconstruction.
- Keyboard controls.
- Desktop browser input.
- Touch-emulated browser input.

## 13.8 Existing regression failures

Do not remove, skip, or weaken unrelated tests to make the new candidate appear successful.

Only adjust expectations that explicitly encode mathematical behaviors superseded by the approved Combat Foundations design.

Investigate every other failure.

The release verifier may require narrowly scoped changes to its expected source hashes or preservation rules.

Do not treat regenerating hashes as sufficient verification.

---

# 14. NUMERICAL BEFORE-AND-AFTER REPORT

The existing mathematical behavior will produce different combat results after Batch 1.

Document those differences.

Your integration audit provided these representative expectations:

| Scenario | v4.45.1 | Batch 1 |
|---|---:|---:|
| Wren ordinary attack, hero only | 28 | 16.8 |
| Wren survivor-helper power, hero only | 5.6 | 16.8 |
| Wren piercing hit, hero only | 4 | 11.76 |
| Swords detachment ordinary attack, three models | 17 | 10.2 |
| Archer Backup, three-model detachment | 9 | 5.1 |
| 49 damage with +10% Damage Training | 54 | 53.9 |
| 49 offensive stat promoted by ×1.16 | 57 | 56.84 |

Verify these results against the implemented formulas and relevant test conditions.

If any expected result differs, identify why rather than changing the expected value without explanation.

**Do not compensate for mathematically reduced damage by arbitrarily increasing base ATK, enemy HP, or skill coefficients.**

Balance changes belong to a subsequent review.

Batch 1 is a mathematics correction, not a full balance pass.

---

# 15. DEVELOPMENT CANDIDATE AND DELIVERY

Once implementation and verification are complete, deliver a clearly identified:

**Veilwards Combat Foundations — Batch 1 Development Candidate**

This is not an official numbered public release.

Do not call it v4.46 unless I later approve that version designation.

Provide:

1. The complete source changes.
2. A reproducible development build.
3. Full regression-test results.
4. Before-and-after numerical comparisons.
5. An implementation changelog.
6. Updated architecture documentation.
7. Updated AI handoff notes.
8. Known limitations and unresolved dependencies.
9. Any performance observations actually measured.
10. A clear rollback procedure to the unchanged v4.45.1 baseline.

If game builds are generated, preserve the established delivery approach where practical:

- Standalone Solo HTML.
- Multiplayer itch-compatible ZIP.
- Complete Recovery Kit ZIP.

Keep the original v4.45.1 release intact.

If the development candidate is uploaded to the shared Google Drive folder, place it in a clearly labeled candidate location rather than replacing the existing official release.

Include actual desktop and touch-emulated screenshots when available.

Do not present emulated touch testing as physical Android testing.

---

# 16. ACCEPTANCE REQUIREMENTS

Before presenting Batch 1 as complete, verify that:

- The three documents were reconciled without unresolved material conflicts.
- The implementation matches our approved combat mathematics.
- The expected casualty-based attack calculations are correct.
- Offensive snapshots occur at the correct commitment points.
- Existing skill and action semantics remain intact.
- No unintended offensive abilities were introduced.
- Fractional damage precision is preserved.
- Affected UI previews are accurate.
- The v4.45.1 control system remains functional.
- Multiplayer authority remains intact.
- The complete applicable regression suite passes.
- The source and generated builds correspond.
- The unchanged v4.45.1 baseline remains available for rollback.

Clearly identify anything that could not be verified.

Do not claim full completion if required tests fail or an approved requirement remains unimplemented.

---

# 17. FINAL STOP CONDITION

After Batch 1 is implemented, tested, documented, and delivered:

**STOP.**

Do not begin Batch 2.

Do not start shared-HP recovery modifications.

Do not begin implementing DBNO, resurrection, ordinary respawn, or LAST STAND.

Do not automatically rebalance combat.

Do not begin a new official numbered release.

I will review the Batch 1 candidate and its numerical changes before authorizing further development.

The next batch will require separate approval.

---

# FINAL DEVELOPMENT PRINCIPLE

Veilwards is already a functioning RTS roguelite.

The objective is not to replace its architecture or redesign its combat identity.

The objective is to make the existing combat system mathematically consistent, technically maintainable, and capable of supporting our later Combat Foundations mechanics.

**Preserve what works. Correct what is inconsistent. Test what changes. Stop when the approved batch is complete.**

**If material design requirements conflict, stop before coding and request clarification.**

**If reconciliation succeeds, proceed with Batch 1 under the exact scope above.**