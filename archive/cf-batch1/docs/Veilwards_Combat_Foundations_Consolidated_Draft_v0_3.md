# VEILWARDS — COMBAT FOUNDATIONS
## Consolidated Design Draft v0.3 — Post-Codex v4.44 Evaluation

**Status:** Design consolidation for review; **NOT authorization to implement**.  
**Source basis:** Existing Veilwards design discussions, corrections #1–#31, and Codex's read-only v4.44 evaluation.  
**Engineering baseline:** The movement-control revision is being developed separately. Re-evaluate overlapping code against the finished movement baseline before any implementation.

### Labels
- **Confirmed** = approved behavior to preserve.
- **Provisional** = starting value or implementation detail requiring balance testing.
- **Deferred** = explicitly outside the current implementation or not yet defined.
- **Open** = a genuine unresolved rule, not a reason to invent an arbitrary mechanic.

---

## 1. Identity and combat scope

**Confirmed:** Veilwards is an RTS roguelite with Lone Heroes, Warbands, and Regiments. Equal two-slot comparisons are one Lone Hero, two Warbands, or four Regiment detachments (two independently controlled five-model detachments per Regiment slot). Consolidated combat actions operate per unit/detachment, **not** per animated soldier. Tactical positioning, manual control, and upgrade synergies determine encounter success; do not add artificial damage boosts merely to end stalemates. No extra roster units or Grand Expedition features are prerequisites for the initial release.

**Provisional:** A typical small encounter may aim for roughly 20–30 seconds to clear; that is not a mandatory 1v1 combat timer. Experimental baseline HP/ATK values and enemy encounter composition remain subject to testing.

## 2. Attack, damage and precision

1. **Confirmed:** One universal damage system. No inherent physical/magical resistance separation, baseline armor, innate critical chance, or baseline damage roll. Attacks can differ by behavior, range, skills, status effects, and upgrade eligibility.
2. **Confirmed:** One combined ATK value per combat unit/detachment; one ordinary Main Attack action per attack cycle. Existing Main/Secondary/action/hit/damage-instance distinctions and recursion protections remain intact. Secondary attacks do not recursively trigger other passives by default.
3. **Confirmed:** All damage, healing, current/max HP, and stat modifiers preserve fractional precision internally. UI display may round; combat calculations must not reuse rounded display values.
4. **Provisional starting interval:** Standard ordinary attacks occur approximately once per 2 seconds. Attack-speed upgrades can shorten this; no arbitrary global attack-speed cap or proc limit. Existing projectile/impact-triggered skill behavior must remain valid.
5. **Confirmed (#24):** Snapshot the attacker's **offensive power on release/attack commitment**; evaluate the target's defenses **on impact**. Do not change an already-fired arrow's damage when its shooter loses soldiers afterward. Preserve delayed impact effect triggers (including Kael's established sequencing).
6. **Confirmed (#29):** Resolve damage and healing sequentially, in deterministic host order. HP reaching zero immediately triggers the relevant defeated/DBNO lifecycle. Do not batch all same-update healing and damage into a simultaneous net amount.

### General stat stacking

- **Current intended duplicate-item rule, subject to tuning:** A repeated **stat-modifying** upgrade contributes 100% of its value on the first copy, then 75%, 56.25%, 42.1875%, etc., for successive copies. Configure the retention factor. Effect-mechanic upgrades (extra targets, additional attacks, piercing behavior, etc.) follow their own specifically approved rules, not automatic diminishing returns.
- Same-item copies are identified by stable upgrade ID; owner-wide upgrades must apply to future recruited units. Do not invent a second upgrade inventory.
- **Open:** Final grouping for *different* percentage-ATK items beyond the current proposal that their effective percentages add, before the final multiplier. This does not block the unified attack-power architecture.

### DR

- **Confirmed:** Independent DR sources stack multiplicatively: `incoming = raw × product(1 - r_i)`.
- **Confirmed (#4):** Copies of the **same defensive stat item** undergo duplicate diminishing returns and then combine into **one** DR source. Distinct item sources are independent.
- **Confirmed (#5):** Total **ordinary effective DR** has a 95% ceiling: no less than 5% of otherwise applicable raw damage gets through. Explicit future invulnerability abilities, if designed, would be a separate mechanic. Engineering must normalize pathological source values safely before applying the final 95% DR limit; do not allow negative damage.
- **Confirmed (#20):** Knight support retains its existing *ability-specific* aura: 13% DR per nearby Knight, up to 45%, aggregated as one DR source. That source multiplies with independent DR sources and obeys the overall 95% ceiling. Do not apply duplicate-item retention to Knight aura participants.

## 3. Combined ATK and casualties

### Regiments and ordinary enemy squads

**Confirmed:** At full strength let `B` be base combined ATK, `F` effective general flat ATK, `P` effective percentage ATK bonus, and `M/Mmax` the living-model fraction. Then:

`combinedATK = (B + F) × (M / Mmax) × (1 + P)`

Subsequent action/skill coefficients and target DR apply according to the actual attack event. Flat ATK applies **before** casualty scaling. Zero models cannot attack. One-model enemies retain full attack contribution until defeat.

**Confirmed (#15):** Ordinary multi-model enemy squads use the same linear model-loss scaling as Regiments; enemy squads do **not** inherit player-side DBNO or resurrection.

### Warbands

**Confirmed (#2):** Initially, a standard Warband has **60% of its shared max HP reserved for the hero** and 40% spread evenly across four soldiers (10% per soldier). This is the **universal initial profile**. Per-Warband variation is deferred until balance testing.

**Confirmed (#3):** Independently from the HP profile, a full-strength Warband initially draws **60% of combined ATK from the hero** and 10% from each of its four soldiers. Thus with 100 base ATK, full group / hero alone have 100 / 60 base ATK, respectively.

**Confirmed (#31):** **General flat ATK bonuses** are distributed among the same 60% hero / 10% per-soldier attack shares **before** lost-member scaling. For a 100 ATK Warband with +20 general flat ATK and two soldiers alive, combined ATK before percentage modifiers is `(100+20) × (0.60+2×0.10) = 96`. Explicit hero-only bonuses are separate targeted modifiers, not automatically distributed across soldiers.

**Confirmed:** Warband soldiers always fall before the hero. The hero remains present with any positive shared HP, even if all soldiers have fallen. Do not make HP allocation and ATK allocation dependent on each other simply because their starting ratios coincide.

## 4. Shared HP, casualty thresholds and healing

**Confirmed:** One shared current/max HP record per squad/detachment; individual visual soldier models have no independent combat HP. The authoritative living-model count is stateful. When damage and healing cross thresholds, count changes by complete-model rules; do **not** recalculate model count from HP indiscriminately each frame or on multiplayer guests.

### Regiment threshold rule

For `maxModels = 5`, `maxHP = 400`, model capacity is 80 HP. For positive HP:

- **Damage loss:** cap living count at `ceil(HP / 80)`; falling through exact thresholds can remove soldiers (e.g. 320 HP supports four after damage).
- **Healing recovery:** restore missing soldiers only up to `floor(HP / 80)`, never exceeding the max model count. A soldier injured but not lost can remain alive with a partial HP block.
- From 150/400 with two soldiers: 200 HP still means two; at **240 HP**, the third returns; 320 returns the fourth; 400 the fifth.
- General implementation must use ratios/capacities derived from the actual fractional maxHP, not hardcoded integer boundaries.

### Warband threshold rule

Let `H = 0.60 × maxHP` (hero reserve) and `S = 0.10 × maxHP` (per soldier capacity). For `HP > 0`, hero remains alive:

- **Damage:** living soldier count cannot exceed `ceil(max(0, HP - H)/S)` (bounded 0–4), in accordance with existing living state.
- **Healing:** restore only up to `floor(max(0, HP - H)/S)` soldiers (bounded 0–4), retaining existing survivors until damage actually removes them.
- Example with maxHP 500: at 300 HP hero alone; 350 HP fully restores one missing soldier; 400 restores two; 450 three; 500 four.
- At HP = 0, Warband enters DBNO rather than having a living hero.

### Maximum HP changes

**Confirmed:** Preserve the exact HP **percentage** through max-HP upgrades and other max-HP stat changes:

`newHP = oldHP × newMaxHP / oldMaxHP`

Keep the living-model count unchanged; scale all model thresholds via new maxHP; do not accidentally heal/revive lost models or cause casualties by applying a threshold transition during the upgrade. DBNO remains DBNO. Fractional values are retained. This explicitly supersedes the earlier max-HP-only/no-current-HP-gain proposal.

### General healing

- **Confirmed:** Independent healing sources stack additively and clamp to max HP. Ordinary healing does not resurrect DBNO units.
- **Confirmed:** Recovery zones heal **5% of target maxHP per second**, including during combat. Recovery zones and the Primary Respawn Point (PRP) are different concepts even if both currently use the crystal.
- **Confirmed (#13):** Preserve the existing shop's survivor-healing benefit, but apply it through the shared HP/model-recovery thresholds. Do not add arbitrary extra soldiers independently of HP.
- **Confirmed (#16):** Mira and other appropriate healing abilities use the unit's **current combined ATK** multiplied by an ability-specific, configurable coefficient. Mira's ATK stat is nonzero for healing but her role still forbids ordinary offensive attacks. Skill triggers, timing, Secondary classification and healer targeting are not silently redesigned. Coefficient values are **provisional**.
- **Confirmed (#17–18):** Regiments regenerate **0.5% maxHP per simulation second** after **five seconds without their own hostile action or received enemy damage**. Enemy proximity alone does not block regeneration. New hostile action or received enemy damage resets the delay. The regen uses normal full-model recovery thresholds, doesn't operate during DBNO, and can coexist additively with external healing. No separate baseline manpower pool. Recovery-related roguelite upgrades may improve respawn HP or off-combat regen later.
- **Deferred:** Hope of the World is a separate late-game protection mechanic, **not** baseline Regiment regeneration.

## 5. DBNO and battlefield resurrection

### DBNO

- **Confirmed (#14):** Standard DBNO and ordinary respawning apply to **player-controlled allied units only**. Normal enemies die at zero HP. Special enemy abilities may be designed later.
- **Confirmed:** At zero HP, player unit/detachment enters a 20-second DBNO state. The player may skip DBNO to start respawn cooldown. DBNO duration pauses while at least one eligible rescuer is actually participating and resumes otherwise.
- **Confirmed (#25):** DBNO allies are **untargetable** and cannot receive normal additional HP damage. Their rescuers remain vulnerable. **Deferred:** Some future high-difficulty enemies may attack or finish downed units, but no mechanics/damage thresholds for that exception are authorized now.

### Automatic resurrection participation

- **Confirmed (#8–9):** The resurrection zone is a **3×3 tile area centered on the downed unit**, not four reserved cardinal tiles. Any number of eligible combat units/detachments can be present under ordinary movement occupancy rules; each independently participating unit/detachment counts **one** rescuer, not its visual soldiers.
- **Confirmed (#21):** Only genuinely **idle** units with no active tactical order or combat action automatically join; a completed one-time movement command no longer counts as an active order. Simply walking through or standing guard in range does not force participation.
- **Confirmed (#30):** When multiple downed allies are eligible, an idle unit picks the one with **least DBNO time remaining**. Tie-breaking may be deterministic. A rescuer is assigned to only **one** target, and remains locked once it begins unless interrupted or the resurrection completes.
- **Confirmed (#10):** A non-healer rescuer commits to the task: no new movement, ordinary attacks, offensive skills or active healing actions; taking damage alone does not interrupt. A replacement player order, displacement out of valid range, or defeat ends its participation. Existing noninterruptible projectile effects and passive auras can resolve normally.
- **Confirmed (#27):** **Healer-role exception:** Stationary healers such as Mira may perform **normal healing and stationary healing skills** while continuing to resurrect. Healing uses normal range, rate/cooldowns and ATK coefficients, and does not interrupt rescue. No movement or offensive actions. Stationary ordinary healing is not itself a disqualifying active action for otherwise eligible healer participation; an incompatible tactical order still disqualifies/cancels.

### Resurrection timing and completion

- **Confirmed:** One authoritative normalized resurrection progress value per downed target. With `N` participating combat units, effective full duration in seconds is `max(2, 10 - 2N)` for N≥1: one=8s, two=6s, three=4s, four or more=2s.
- **Confirmed (#7):** Progress increments at `simulationDelta / effectiveDuration(N)`. Join/leave changes only **future rate**, not already accumulated percentage. If the **last** rescuer leaves, progress immediately resets to zero and DBNO countdown resumes. No gradual decay.
- **Confirmed (#28):** When newly eligible rescue participation and DBNO expiration occur on the **same simulation update**, rescue wins the tie without extending the normal DBNO duration.
- **Confirmed:** Successful resurrection occurs at the downed location at **50% maxHP**. Initialize multi-model survivors from **fully completed HP capacities** (floor, not damage-side ceil). For example, 200/400 Regiment returns with **two soldiers**; 250/500 Warband under the initial 60/40 HP profile returns with **hero only**. Normal healing subsequently restores soldiers at the agreed full thresholds.

## 6. Ordinary respawn and stages

- **Confirmed:** Upon DBNO expiry or deliberate skip, the unit enters its ordinary respawn cooldown: Lone Hero **15s**, Warband **10s**, Regiment **5s per individual detachment**.
- **Confirmed (#11):** Ordinary PRP respawn returns at **75% current maxHP**, initializing complete model capacities via the recovery thresholds. Example: Regiment 300/400 with three soldiers; Warband 375/500 with hero + one soldier; Lone 562.5/750. Configurable future roguelite upgrades may increase this percentage.
- **Confirmed (#26):** Respawn at a configurable **Primary Respawn Point**, placing units in suitable nearby positions, including simultaneous team-wide respawns, respecting normal movement/occupancy constraints. PRP is not hardcoded to the crystal or healing zone.
- **Confirmed (#12):** At the start of a **new combat stage**, any previous-stage allied units still DBNO/respawning automatically return through ordinary PRP respawn at their applicable percentage; unfinished lifecycle timers are cleared. Survivors receive the shop's existing healing benefits under #13, not arbitrary full restoration. Existing upgrades persist.

### LAST STAND (#6 and subsequent refinement)

- **Confirmed:** One single-use team-wide LAST STAND charge **per Act**. Actual Act boundaries are **undefined**. Until Acts exist, use a clearly labeled temporary one-charge-per-run initialization; do not silently refresh charge each stage.
- A complete team wipe with the charge still available begins a **five-simulation-second countdown**. Ordinary DBNO/respawn timers continue. If **any allied unit genuinely returns to active/living status** before that countdown completes, cancel the countdown and preserve the charge. If everyone subsequently falls again, start a fresh five-second countdown.
- If the countdown finishes with nobody living, **consume the charge** and restore all recruited, non-retired allied combat units at **100% maxHP with all models**, spawning together around the PRP. Preserve recruited roster, upgrades, ongoing enemies, objectives, and stage progress. Display **LAST STAND** (exact capitalization; no apostrophe).
- With the charge spent, a subsequent complete team wipe ends the run. No second LAST STAND.
- **Resolved by prior stage-win decisions (#22):** Confirmed stage victory cancels a pending LAST STAND countdown and preserves the unused charge; normal shop/stage transition then proceeds. This requires deterministic victory-versus-wipe checks in the host simulation.
- Objective-specific defeat conditions remain independent; the LAST STAND resource is not permission to ignore a stage's primary failure objective.

## 7. Authoritative timing and multiplayer

- **Confirmed (#23):** DBNO, resurrection, respawn, LAST STAND, attack timing, healing, and Regiment regeneration follow the **host-authoritative simulation clock**, not independent client/wall clocks. At low host FPS, their wall-clock duration may stretch alongside the rest of simulation.
- Host is the only authority for damage, HP, model count, resurrection progress, respawn, LAST STAND consumption, and stage completion. Guests receive authoritative snapshots and may smooth UI progress presentation without independently determining completion.
- Maintain stable squad/detachment identity, validated peer commands, existing Main/Secondary recursion protections, independent Regiment halves, checkpoint restoration, and deterministic event ordering. Reconcile movement order/idle semantics against the separate, completed movement-control implementation.

## 8. Existing special attack semantics to protect

- **Kael:** Coordinated Attack maintains readiness and existing spear-impact activation; effects do not trigger recursively; delayed supporting attacks retain intended timing and eligibility behavior.
- **Wren:** Piercing Strike still replaces the designated Main Attack rather than creating additional ordinary attack actions.
- **Archer Backup (#19):** Its attack uses **50% of current combined detachment ATK**, including current upgrades and casualties; existing triggers and Secondary/related classifications are preserved.
- **Inspired Strike, Veterancy, other upgrades:** Preserve approved effect-specific target counts, timing, action classifications, and nonrecursive rules. Do not automatically subject mechanical target-count upgrades to generic stat diminishing returns.

## 9. Experimental encounter reference (NOT approved balancing)

Provisional baseline: Lone Hero 750 HP / 150 ATK; offensive Warband 500 HP / 100 ATK; Regiment detachment 400 HP / 50 ATK; three-model small enemy squad 300 HP / 36 ATK; nominal 2-second attack interval. Medium squads have five models; medium elite may have three larger models; medium and large individual enemies have one each. No more than five models share a tile. Early danger primarily comes from enemy concentration and tactical control, not giant isolated HP bars. These reference numbers should be tested **after** unified formulas and lifecycle integration, not applied as an unreviewed roster-wide rebalance.

## 10. Audit results: what is settled versus still open

The v4.44 Codex evaluation found that shared HP, consolidated actions, independent Regiment detachments, the upgrade registry, and host-authoritative combat already exist. It found incompatible ordinary versus special casualty scaling, premature internal rounding, disconnected healing routes, a flat 5-HP/s crystal heal, fixed Mira heals, and missing DBNO/resurrection/PRP lifecycle. The approved corrections above address the **design specifications** for these gaps; they are **not yet implemented**.

### Genuine remaining open/deferred boundaries (do not silently invent rules)

1. **Act system is undefined:** Real Act boundaries, charge refresh points and Act-specific objective rules are deferred. A one-charge-per-run placeholder is acceptable until Acts are introduced.
2. **Balance coefficients and stat families:** Mira/Focused Mend coefficients; experimental ATK/HP; attack-speed formula; tuning the 75% repeated-stat retention; precise grouping of *different* percent-ATK sources; and any eventual high-difficulty DBNO finishing mechanic remain unfinalized.
3. **Stage-specific failure/placement extremes:** Stage objective destruction can end a run independently. If no suitable PRP location exists at all, Codex should propose a deterministic, safe fallback for approval rather than dropping or stacking records unpredictably.
4. **Exact same-tick corner cases:** The rescue-vs-DBNO expiration tie is resolved (#28), and stage victory takes priority over pending LAST STAND. The exact simultaneous LAST STAND countdown expiry versus ordinary respawn completion can follow a documented deterministic ordering consistent with 'a returning ally cancels LAST STAND'; it should be tested explicitly. No need for a new combat mechanic.
5. **Encounter data and enemy grouping:** Enemy multi-model formations don't yet exist in v4.44 and should be a distinct, scoped integration/balance task. Don't treat them as already coded.
6. **Combat/performance measurement:** Re-check the finished movement build first; validate tests, client synchronization, real Android performance, and shadow-heavy rendering. A full engine rewrite is not justified by the v4.44 audit.

### Superseded proposals — do NOT implement

- Max-HP upgrades leaving current HP unchanged (replaced by percentage preservation).
- Resurrection at 200/400 HP automatically creating three Regiment models (replaced by full recovery thresholds: two models).
- Four reserved cross-shaped resurrection tiles / one rescuer per tile (replaced by free occupancy in the 3×3 zone).
- All nearby units automatically leaving active orders to resurrect (replaced by idle-only participation, with Healer exception).
- Resurrection preventing healer-role stationary healing (replaced by #27 multi-tasking exception).
- Automatic run failure on the first full team wipe (replaced by LAST STAND five-second recovery rule).
- Full HP on ordinary respawn (baseline is 75%); full HP remains reserved for LAST STAND or future upgrades.
- Broad rounding of combat values to whole numbers (internal values remain fractional).
- Applying one universal damage/casualty formula to every special skill without preserving its approved action-specific effects.

## 11. Recommended implementation sequence (not yet authorized)

1. Accept and test the **finished movement-control version** as the new baseline; compare its changes to v4.44, especially combat/update and order handling.
2. Build narrowly scoped **shared precise stat and combined-ATK calculations**, preserving action categories and skill behavior. Add focused unit tests.
3. Consolidate **HP change, casualty loss/recovery, max-HP scaling**, and shop/crystal/skill healing into common authoritative operations. Test threshold hysteresis and multiplayer snapshots.
4. Implement approved **stat-item retention, DR grouping and 95% effective DR cap** without overwriting independent ability mechanics. Update UI previews from shared calculations.
5. Integrate **DBNO, ordinary PRP respawn, LAST STAND, shop/stage transitions** and host-authoritative lifecycle/persistence.
6. Integrate **idle-only 3×3 resurrection, cooperative progress, healer-role multitasking and order cancellation** against the finalized movement system.
7. Add **enemy formation casualty scaling and benchmark configuration** as a separately testable task; then tune provisional balance values.
8. Validate **solo, multiplayer, Android, performance and regression tests** before release. Do not blame the combat formulas for historical shadow/draw-call bottlenecks without profiling.

**No implementation approved by this document.** User approval and a review of the finished movement-control code are required before Codex edits combat code.
