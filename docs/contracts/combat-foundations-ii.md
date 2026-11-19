# VEILWARDS — Combat Foundations II
## CF2-01–CF2-59 decision register (reconstructed for the independent Batch 2F audit)

**Status:** Consolidation of the November 16, 2026 sequential design decisions retained in the project conversation record. This is not a newly approved design, a verbatim transcript, or independent proof of implementation compliance. It includes 59 numbered decisions and CF2-06.1. The original sequential confirmations take precedence if a discrepancy is discovered. Earlier November 10–11 Combat Foundations drafts use overlapping numbering and superseded recovery rules; do not substitute those drafts for this register. The available conversation retrieval directly corroborated several selections (01, 02, 03, 23, 25, 26, 27, 28, 36); the remaining entries are consolidated from the retained decision history and preceding implementation directives, not independently recovered original quotations. Treat option letters as recorded selections, not a substitute for their stated contracts. Provisional parameters are testable defaults, not final balance commitments. Identify ambiguous details as such; do not infer approval from implementation alone.

**Audit target:** `dorgesilas/Veilwards`, `dev/combat-foundations-ii`, tag `candidate/cf2-batch2e-02`, commit `b3383ad54f7d0547f727a257b4f8b96d74ea9c4a`, registered source `02e5043a9bc8c072f39fbe1f5e07d7f8e4ad06fc61506481694b4924d8d06aed`. Official v4.46 remains unchanged. The original contracts below are the comparison target, not the 849 passing checks or the candidate's own assertions. No implementation or promotion authorization is granted by this document.

### Baseline conventions inherited from Combat Foundations I

Army-level shared HP; no individual soldier HP simulation. Preserve internal fractional HP, damage and healing; round only for display. Percentage damage reduction combines independent sources multiplicatively; zero baseline DR, provisional 95% effective cap. Flat ATK for a Regiment detachment applies to the full combined base before casualty scaling. Existing committed action/projectile snapshots and secondary non-recursion rules remain. Provisional duplicate-upgrade retention of 75% is a prior design convention, not a new attack-speed item aggregation system. Permanent upgrade application extends to future recruits. These are context, not additional numbered CF2 decisions.

## Batch 2A — HP, casualties and restoration

**CF2-01 — B | Shared HP and contribution.** Warband hero holds 40% of its shared maximum HP; each of four soldiers represents 15%. Offensive contribution is independently weighted: hero 60%, each soldier 10%. Regiment Alpha and Bravo are separate five-model detachments; each model represents 20% of its detachment HP and contributes proportionally to its offense. A Lone Hero is one model. Do not simulate individual HP bars.

**CF2-02 — A | Casualty thresholds.** Lose a model only when its entire allocated HP segment is depleted; equality counts as crossing the damage threshold. Warband loses soldiers at remaining HP ≤85%, ≤70%, ≤55%, ≤40%; hero survives while HP is positive. Regiment detachment loses models at ≤80%, ≤60%, ≤40%, ≤20%, and its last model at zero. Retain fractional HP.

**CF2-03 — C | Restoration hysteresis.** Restore a lost model only when its full allocated segment is recovered. Warband returns from one to two, three, four, five models at ≥55%, ≥70%, ≥85%, ≥100% respectively. Regiment returns from one to two, three, four, five models at ≥40%, ≥60%, ≥80%, ≥100%. Maintain stateful living-model counts: damage may reduce them, eligible healing may increase them, rather than recomputing solely from current HP. Maximum HP changes preserve exact HP percentage and existing model count/restoration progress.

**CF2-04 — Custom | Recovery source classification.** Direct healing (Mira ordinary and active healing, recovery crystal, explicitly direct-heal items) may restore models. Regeneration and lifesteal are self-sustain: they refill surviving-model capacity but do not independently open the next lost-model segment. Assisted restoration is defined in 06/06.1. Use explicit recovery-source classification.

**CF2-05 — Custom | Self-sustain capacity.** Warband living-model counts 5/4/3/2/1 have respective self-sustain ceilings 100/85/70/55/40% of true maximum HP. Regiment counts 5/4/3/2/1 have ceilings 100/80/60/40/20%. Do not reduce actual maximum HP or clamp existing health downward because it is above a ceiling.

**CF2-06 — Custom | Assisted restoration.** If direct healing has moved HP strictly above the current living-model capacity, self-sustain can complete that opened segment. Determine eligibility from current HP and living-model count, not a separate timer or persistent unlock flag.

**CF2-06.1 — A | One opened segment only.** Self-sustain may complete only that next segment; discard excess self-sustain that would start another lost-model segment. Direct healing may restore multiple models.

**CF2-07 — A | Interrupted restoration.** If damage returns HP to or below the current living capacity, assisted restoration eligibility is lost. If HP remains above capacity, self-sustain can still finish that segment.

## Batch 2B — Healing, regeneration and lifesteal

**CF2-08 — A | Regeneration combat delay.** Both dealing and receiving actual hostile damage reset regeneration delay. Provisional delay 5 seconds; regeneration rate 1% maximum HP per second. Do not grant ranged attackers continuous out-of-combat regeneration while dealing damage. Tick alignment was not independently specified beyond this contract.

**CF2-09 — B | Upgradeable regeneration.** Both regeneration rate and delay are upgradeable. No minimum regeneration delay was approved; a proposed 2-second minimum was not finalized. No item content in this batch.

**CF2-10 — A | Mira target priority.** Ordinary automatic healing targets the eligible army with lowest current HP percentage, not greatest flat HP missing.

**CF2-11 — A | Allied eligibility.** Eligible armies owned by all allied players are considered equally, without owner preference.

**CF2-12 — A | Self eligibility.** Mira's own army is eligible under the same rules and priority as the other armies.

**CF2-13 — A | Casualty scaling for healing.** Healing uses the same Warband contribution weighting as offense: hero 60%, each living supporting soldier 10%.

**CF2-14 — A | Formation effects on healing.** Formation ATK modifiers also apply to healing through the established ATK path.

**CF2-15 — A | Unified ATK.** Offense and healing use a unified ATK stat. Mira is initially non-offensive because no offensive action is enabled, not because ATK is zero. At the pre-cadence baseline preserve ordinary heal 17 and Focused Mend 72 using appropriate coefficients (1 and 72/17); later CF2-49 compensation changes unified ATK. Preserve established extra-heal coefficients.

**CF2-16 — A | Healing modifiers.** Healing dealt and healing received are independent multiplicative modifiers; each has neutral multiplier 1.0.

**CF2-17 — B | Modifier applicability.** Direct healing uses both dealt and received multipliers. Regeneration, lifesteal and crystal use their own source rate plus healing received only; crystal remains direct recovery for model restoration. Do not apply either ordinary healing multiplier to lifecycle HP initialization (resurrection, respawn, Last Stand).

**CF2-18 — C | Lifesteal basis.** Use actual hostile HP removed after mitigation and overkill limits, not attempted/raw damage. No actual damage (including invulnerable targets) means zero lifesteal. Apply healing-received multiplier and then self-sustain eligibility/cap. Default lifesteal is zero until a source grants it.

**CF2-19 — Custom | Eligible action categories.** Ordinary attacks, damaging skills and Secondary actions may grant lifesteal. Secondary actions do not trigger further offensive actions; recovery must not recursively create attacks. Independent item procs and damage-over-time are not eligible by default unless future explicit classification allows them.

**CF2-20 — A | Multi-target lifesteal.** Sum actual HP removed from eligible targets; no arbitrary AoE penalty or duplicate payment for the same damage.

**CF2-21 — A | Lifesteal ownership.** The actual attacker receives its own lifesteal. In a coordinated follow-up, the participating attacker owns its hit, not necessarily the ability initiator.

**CF2-22 — A | Crystal recovery.** Each eligible allied army independently heals 5% of maximum HP per second (provisional), including during combat, using the established two-tile recovery radius. Direct restoration is allowed. No shared healing budget; apply CF2-17.

## Batch 2C — Individual army recovery

**CF2-23 — A | DBNO and respawn timings.** All archetypes enter DBNO on defeat; HP zero and no ordinary active combat. DBNO lasts 20 seconds provisionally. Expiry or voluntary skip enters ordinary respawn wait: Lone Hero 15s, Warband 10s, Regiment detachment 5s, provisional. No ordinary healing substitutes for resurrection.

**CF2-24 — A | Independent Regiment recovery.** Alpha and Bravo retain separate HP, lifecycle states and recovery timers. An active detachment may assist its counterpart. The Regiment still occupies one roster slot.

**CF2-25 — A | DBNO countdown pause.** Pause the remaining DBNO countdown while at least one eligible helper is actively rescuing. If assistance ends, resume the remaining countdown; do not refill it.

**CF2-26 — A | Equal helper contribution.** With N ≥ 1 eligible active helping armies, resurrection duration is max(2, 10 − 2N) seconds. One helper 8s, two 6s, three 4s, four or more 2s. Each army contributes equally regardless of archetype/model count.

**CF2-27 — A | Changing helpers.** Accumulate normalized progress at dt/duration(N). Changing N changes the rate without restarting accumulated progress. When the last helper stops, reset resurrection progress immediately and resume the remaining DBNO countdown.

**CF2-28 — A, custom | Rescue commitment and control.** Helping suspends ordinary attacks, active skills, ordinary active healing and movement; no simultaneous active action and rescue. Preserve passive auras/defensive effects and regeneration under ordinary eligibility rules. Player movement or attack commands override assistance immediately and remove that unit's contribution. Enemy proximity alone is not an override. The exact UI and command plumbing are implementation details.

**CF2-29 — A | Damage and interruption.** Receiving damage alone does not interrupt rescue; a helper becoming defeated/ineligible stops contributing. Specific future crowd-control interruption rules are deferred.

**CF2-30 — C | Automatic and explicit assistance.** Idle eligible armies inside rescue radius may automatically assist; respect active player commands and allow explicit assistance. Movement and attack override assistance. Do not let auto rescue repeatedly reclaim an army with an active order; do not count one army as multiple helpers. Tie-breaking and persistent override mechanics were not separately approved.

**CF2-31 — B | Rescue radius.** Provisional three-tile circular proximity measured center-to-center.

**CF2-32 — A | Assisted resurrection initialization.** Restore at the defeat location at exactly 50% maximum HP, using damage-side casualty thresholds to initialize model count, NOT stricter ordinary restoration thresholds. Lone Hero one model; Warband hero plus one soldier (70% baseline offensive contribution); Regiment three models (60%). Clear recovery state before active play. No ordinary healing multipliers.

**CF2-33 — A | Ordinary respawn initialization.** Restore 100% maximum HP and all models, clear recovery state, no ordinary healing multipliers.

**CF2-34 — A | Owner skip.** Owner may voluntarily and irreversibly skip remaining DBNO and enter the ordinary respawn delay immediately, without extra penalty. Cancel rescue assignments/progress. Host validates ownership. UI design was delegated.

**CF2-35 — A | Spawn location.** Ordinary respawn occurs at the designated stage spawn. Keep configurable for future checkpoints; no forward-checkpoint feature now. Crystal tile as the default spawn is a candidate implementation choice, not a separately approved universal stage rule.

## Batch 2D — Party recovery and lifecycle persistence

**CF2-36 — B | Party-wide grace.** Only after five consecutive seconds with no active allied army does party-wipe processing trigger. Count the entire party, not a single player; independent detachments count separately. Recovery during the grace resets/cancels it. The agreed illustrative/implementation tie policy is that valid ordinary respawn completing at the same boundary as expiry wins; treat as the stated integration policy, not a separate numbered choice.

**CF2-37 — Custom | Last Stand charge.** Eventual one per act; until an act layer exists, one per expedition/game. Stage transition does not replenish it.

**CF2-38 — A | Preserve stage state.** Last Stand is not a stage reset. Keep enemies' HP and positions, objective HP, encounter and wave progress, completed objectives, encounter timers, rewards and consumed resources. Do not roll back or duplicate rewards.

**CF2-39 — A | Last Stand spawn.** Restore at the designated stage spawn.

**CF2-40 — A | All-army restoration.** Restore all recruited, non-retired armies simultaneously at 100% maximum HP and full model count. Clear DBNO, resurrection and respawn states; preserve roster/upgrade ownership and capacity. No ordinary healing multipliers.

**CF2-41 — B | Pause and restoration sequence.** After five seconds of party-wipe grace, consume remaining charge at activation. Pause the global battlefield for five additional seconds, then restore all armies and resume. Freeze enemy actions, objective damage, encounter progression/timers and cooldown clocks during the pause. Separate countdown can advance whilst ordinary simulation is frozen. No duplicate activation. Exact pause clock integration is an implementation detail.

**CF2-42 — Custom | Ordinary-respawn-only protection.** Temporary invulnerability only follows ordinary respawn, not assisted resurrection or Last Stand; provisional duration three seconds. Movement and healing retain protection. The implementation directive explicitly selected successful offensive action initiation as provisional cancellation, before damage resolves; this timing was an implementation default proposed by the assistant, not a separately confirmed user decision. Do not count prevented damage as actual HP removed. No protection for Training fixture revival.

**CF2-43 — A | Active skill cooldowns.** Continue through DBNO and ordinary respawn, without resetting upon defeat/recovery; freeze during Last Stand. Inactive armies cannot execute skills. Preserve continuity; no free cooldown reset.

**CF2-44 — A | Temporary effects.** Clear temporary buffs/debuffs on DBNO entry. Preserve permanent upgrades, underlying base stats, active skill cooldowns and innate passive abilities. Recalculate aura eligibility on state change.

**CF2-45 — A | Attack-count persistence.** Preserve accumulated every-N-attack counter progress through defeat/recovery. These counters differ from temporary stacking buffs, which do not automatically persist. Inactive armies cannot perform new actions to advance attack counters.

**CF2-46 — A | Critical object failure.** Destruction of a failure-critical objective immediately ends expedition; Last Stand cannot override. Ordinary capture points are not universally failure-critical. Critical failure takes precedence over grace or emergency recovery.

**CF2-47 — A | Exhausted charge.** Even without a Last Stand charge, retain the five-second no-active-army grace. If no army returns before expiry, fail expedition; no additional emergency charge.

## Batch 2E — Ordinary attack cadence

**CF2-48 — A | Base cadence.** All allied ordinary attacks and Mira ordinary healing use a base interval of 2.0 seconds. Enemies, active skill cooldowns, independent secondary intervals and independent item triggers are not standardized.

**CF2-49 — B | Underlying ATK compensation.** For previously faster definitions, newBaseATK = oldBaseATK × 2 / oldBaseInterval, preserving nominal ordinary DPS/HPS at otherwise equivalent conditions. Do not arbitrarily reduce previously slower definitions. Apply once at underlying base not to derived stats or repeated transitions. Mira's unified ATK uses her old ordinary healing interval and keeps healing coefficients. Preserve fractions. Initial deployment delays remain a separate mechanism, not the interval between ordinary starts.

**CF2-50 — A | Skill impact.** ATK-dependent skills and secondary actions benefit naturally from increased base ATK; keep existing coefficients. No blanket compensating skill nerfs/unrelated rebalance. Fixed-power abilities remain fixed. Future balance review separate.

**CF2-51 — A | Attack speed formula.** Effective ordinary interval = 2 / (1 + speedBonus), with neutral bonus zero and bonus expressed as a fraction. Existing provisional duplicate diminishing returns convention applies where relevant; introduction of actual speed item stacking is deferred. Do not invent a new stacking policy in this batch.

**CF2-52 — A | Minimum interval.** Configurable provisional minimum 0.5 seconds. Equivalent to +300% effective speed, two actions per second (not four). No unrestricted higher effective speed.

**CF2-53 — Custom | Speed changes during countdown.** Prefer B: current scheduled countdown finishes unchanged, new speed applies at next scheduling. A (preserve normalized progress during speed changes) is approved fallback if materially simpler or more reliable. Do not alter committed attacks or projectile snapshots. Document selected policy; candidate chose B according to its report.

**CF2-54 — A | Idle readiness.** Ordinary countdown continues out of combat; at most one ready action. On eligible target availability, begin that one action subject to existing execution/windup eligibility; no backlog or burst for idle time.

**CF2-55 — A | Active skill interaction.** Active skills do not reset or pause ordinary countdown. If ordinary action becomes ready mid-skill, hold readiness until the skill is complete. Ordinary and active skill action execution must not overlap, and there is no stored burst.

**CF2-56 — A | Counter thresholds.** Preserve existing every-N-attack thresholds and accumulated counters; slower ordinary cadence changes real trigger frequency naturally. Do not reduce thresholds to compensate; preserve existing eligible action classification.

**CF2-57 — A | Independent Secondary.** Secondary actions and independent item effects do not reset/delay ordinary countdown. Preserve existing non-recursion and source classification.

**CF2-58 — A | Drift handling.** Correct minor valid scheduling overshoot to avoid systematic cadence loss. Do not generate catch-up bursts after major stalls. Discard inappropriate time credit accumulated while idle, without a target, or waiting for skills. Exact overshoot bound is delegated; 0.12s in the candidate is not a separately approved design number.

**CF2-59 — A preferred, B permitted fallback | Recovery and ordinary cadence.** A: ordinary attack/heal countdowns continue through DBNO and ordinary respawn, no actions while inactive, at most one ready action; freeze during Last Stand. Preserve Batch 2D protection cancellation before offense. B: reset to full interval on recovery only if genuine synchronization/architecture difficulties make A impractical; explain choice and effects. Recovery delay cannot replace correct eligibility/host authority. Candidate reported choosing A; audit actual implementation.

## Independent audit notes

- These are the design-side contracts, not a report that they pass. Compare actual engine paths, test predicates and edge conditions against each entry. Do not treat preservation of check names or published check totals as sufficient proof.
- Keep the previously approved precision rule: no general HP rounding or broad zero epsilon. The repeated-15% casualty boundary defect was corrected in 2A; cumulative lethal floating-point residue was assigned to 2C. Verify both true boundary equality and genuinely positive HP. The specific compensated accumulator implementation was delegated, not approved as a new mathematical rule.
- Treat illustrative defaults (e.g., exact UI labels, idle helper tie-break, stage default spawn, frame thresholds, cooldown persistence plumbing) as implementation decisions. Audit them for consistency; do not mark them as original user-approved specifics solely because they are implemented.
- Phase boundaries: 2A 01–07 incl 06.1; 2B 08–22; 2C 23–35; 2D 36–47; 2E 48–59. No new General Upgrade items, campaign/act system, graphics optimization or unrelated balance changes were approved here.
- The existing Batch 2A–2E implementation authorizations are supporting contemporaneous evidence; use them to corroborate this consolidation. Flag discrepancies or unrecoverable original wording as provenance limitations, not automatic pass/fail or license to choose a new rule. Full exact source transcript not available as a standalone verified file.
- Live WebRTC and physical Android remain unverified. Do not substitute browser emulation or transport callback tests for those tests. Do not promote during independent audit.
