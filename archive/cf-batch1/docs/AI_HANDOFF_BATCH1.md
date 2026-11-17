# AI handoff — Combat Foundations Batch1 candidate

This is the already-authorized bounded mathematics candidate, not a numbered release. Read START_HERE_BATCH1, reconciliation, current authorization, original handoff, v0.3 and audit E. Do not re-open the completed approval gate or treat the original planning-only handoff as a new task replacing the later authorization. Stop after Batch1; no Batch2 or balancing.

## Mathematics and inputs

02 COMBAT_ATK_PROFILE is a frozen ATK-only profile: Warband hero.60, four soldiers.10 each; default Regiment maximum 5. HP configuration/model recovery is unchanged and independent.

03 evaluateCombinedATK(B,F,P,w) computes max(0,(B+F)*w*(1+P)) without rounding. Percentage inputs are fractions. Invalid numeric inputs return NaN for unavailable previews; resolution rejects invalid nominal damage before HP/hit mutation. unitAttackContribution consumes **stored authoritative living counts**, not an HP-derived reconstruction. Warband .60+.10*livingSoldiers; Regiment living/max; Lone/current one-model enemy 1 while alive. Dead/retired/zero-HP records contribute0. Counts remain discrete.

evaluateUnitCombinedATK adds a separate inactive heroFlatATK input representing an already-effective amount assigned to the living hero: [(B+generalFlat)*w+heroFlat]*(1+generalPercentage). This is a mathematical input seam, not a new item or stat-family stacking rule. General flat is distributed before casualty scaling; hero-targeted flat is not lost when soldiers fall. All generic flat/percentage/hero-specific inputs default 0; no new upgrade inventory, unit fields, packet/checkpoint fields or progression is activated. Future Batch3 must supply approved effective modifiers from existing owner records and settle new percentage-family grouping.

currentCombinedATK adds the existing formation and positional support-aura factors. Existing aura eligibility, distances and cap remain unchanged, including the existing scan across nearby living regiments. Do not silently change owner/stacking rules. phase2SurvivingPower is a compatibility wrapper over this single evaluator, with no second rounding/formula. Helpers are read-only and do not use viewer-local commandableSquad/net.slot.

## Snapshot lifecycle

captureOffense returns a frozen numeric object {combinedATK,damageMultiplier,formationMultiplier}. Damage Training remains the old Lone-only additive1+.1*rank (no diminishing returns). Combined power excludes that multiplier so resolution applies it **once**. No target/defense data is frozen.

03a beginCombatAction attaches offense before attack ledger dispatch/effects; Main counters and event ordering remain. A zero-model Regiment Main returns null before ledger/counter mutation; update also guards its attack cycle before hitCount/timer reset. The resolver uses action.offense.damageMultiplier without live attacker/rank lookup, retains fractional damage and existing hit->damage event/effect order. Existing target validity and sequential host resolution remain.

Ordinary attacks consume action.offense.combinedATK. Wren's replacement remains one Main, .70 per line target. Inspired uses parent's committed power*rank*.10 for four cardinal Secondary splash tiles; Veterancy uses parent power for distinct extra-target Secondary actions. Their child actions explicitly reuse parent offense. Mechanical trigger eligibility/rank/target-count rules still evaluate at the existing effect dispatch point; once a child commits, its amount stays fixed. Legacy same-actor double/pierce reuse parent offense and retain .55/.60 coefficients without offensive rounding.

Kael participants capture **their own** offense, never the parent's actor stats. Supporting arrows store nominal amount plus the action already carrying frozen offense; existing .58s delay and target-alive checks are unchanged. Dead/removed shooters cannot alter a released value. coordinateSingleAttack uses hasOffensiveAttackCapability to prevent healer-role damage even if future healing ATK becomes nonzero. The historical eligibleCoordinationAllies discovery/readiness behavior remains byte-identical; see limitations for the pre-existing healer-only readiness quirk.

Wide Slash/Whirlwind first capture at phase2ResolveLoneSpin's first actual swing, after the existing windup; phase2StartLoneSkill captures nothing. Extra spin reuses cast.offense and checks its targets again at the original time. Fixed-value Warband and higher Lone skills stay fixed coefficients/amounts, using committed stance and Lone multiplier as applicable. No new ATK coefficient conversion. The old healing17/72/70% path, cooldowns, target rules and HP operations remain unchanged.

Enemy actions capture current one-model offensive power; update still evaluates current target formation and Knight support at impact. General DR aggregation/cap is deferred. Cosmetic bow visuals were not converted into authoritative projectile simulation. New snapshots stay transient host-side; unchanged wire438/wire10/appIDv438/checkpoint2. Guest HP display still uses existing precision, never drives host calculations. Existing compactNumber already preserves full precision of the damage field; a repeated-promotion/actual-snapshot test verifies guest offensive previews receive 65.9344 rather than a two-decimal stat. No network edit is needed. Existing reset/encounter cleanup and checkpoint allowlists exclude transient offense/casts; tests cover this.

## UI and preservation

05 rewardNumericData uses shared precise power and multiplier; only formatRewardMetric rounds for presentation. Backup label/value now describes50% current combined ATK including casualties/stance/aura. Owned and offered ranks remain separate; no speculative total is invented. Unknown/nonfinite values remain unavailable. Previews mutate no ledger, regen, selection, groups or order.

Only five gameplay parts change:02 profile/offensive promotion;03 power/snapshots/callers;03a action offense/consumer amounts;05 affected previews/descriptions;07b Training offensive tier precision. 08 and template have candidate labels only; build emits candidate names. Whole01/04/06/07/transport/CSS unchanged. 02 control/roster/data/HP/economy, 05 input/dispatch, 03 pathfinding/physics/tactics/reach/windup scheduling, 03a HP/healing/upgrade registry/regen/Kael trigger and 07b reset logic are explicitly protected by verifier. No public version increment.

## Verification and delivery

447 cases:403 retained (13 numerical adaptations),44 new. Exact adapted indices/names in UPDATED_EXISTING_TESTS_BATCH1.json. New callback tests cover model counts,42/96, flat/percentage/hero separation, zero-model events, fractional HP, snapshot timing and mutations, actual delayed arrows, multi-hit and bonus-spin reuse, impact-time defenses, fixed skills/promotion/Training, foreign-owner host updates, actual multiplayer callbacks, preview purity and reset/checkpoint cleanup. No skips/removals. Full TAP and before/after actual-source measurements included. IEEE754 binary64 tails are normal; tests use1e-9 tolerance for fractional equalities and reports keep raw values plus display columns.

Use the current candidate verifier and test-results record. Physical Android/live WebRTC/mixed-build sessions remain unverified, including inherited v440 F3. This candidate does not certify them. Roll back using exact official4451 archive separately. Don't claim performance improvement: no game performance benchmark was performed.
