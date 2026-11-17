> **Export note:** This is the complete latest integration evaluation from this conversation, preserved below. The Companion Page snapshot exposes no additional tabs or expandable document content; no additional page-only content could be inspected. No missing v0.3 document content has been reconstructed. Explicit design decisions are attributed to the user's latest pasted Combat Foundations specification; verified findings concern the inspected v4.45.1 source and checks described below; proposed interfaces, changes and recommendations remain proposals. The original approval checkpoint is retained as historical report content, not a renewed approval request. The user has not approved Batch 1, and this export authorizes no implementation.

# Veilwards — Post-v4.45.1 Integration Audit

**v4.45.1 is available, its source matches the distributed builds, and its control-system regression checks pass. It is a suitable baseline for preparing Combat Foundations Batch 1.**

The important distinction is that **combat mathematics remain unchanged from v4.44, while selection, control groups, roster organization, and command dispatch have changed substantially**. The earlier numerical findings still apply because I compared the actual source—not because the previous report said so.

**No source files were changed. No combat implementation, commits, or new release were created.**

## A. Verified baseline

### Source inspected

I located the completed release in the separate [v4.45.1 release folder](https://drive.google.com/drive/folders/1X4V5PZVh1XAILdITWPqAfKCjIk-yQ8fX).

The folder supplied in your request still points to v4.44.

Primary source:

[Veilwards_v4451_Complete_Recovery_Kit.zip](https://drive.google.com/file/d/1UE4jpz4vlVJElL2tq8DVv2E6Rk-deg6Y/view)

Archive SHA-256:

```text
49c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3
```

I also downloaded the separate v4.45.1 Solo HTML and Multiplayer ZIP for comparison.

Development material inspected includes:

- `START_HERE_v4451.md`
- `AI_HANDOFF_v4451.md`
- `ARCHITECTURE_v4451.md` and historical architecture documentation
- `DESIGN_REQUEST_v4451.md`
- v4.45 and v4.45.1 changelogs and handoffs
- `TEST_RESULTS_v4451.md`
- Browser-shortcut compatibility documentation
- Release manifest, verification records, regression tests, and relevant source
- The earlier Combat Foundations evaluation and the actual v4.44 source

**The v4.45.1 specification is included in the kit. I did not locate the separately named “Consolidated Design Draft v0.3.”** This report uses your latest pasted instructions as the Combat Foundations design authority and does not claim to have reviewed that missing document.

### Checks performed during this audit

| Check | Result |
|---|---|
| Manifest verification | **180 entries matched** their recorded sizes and SHA-256 hashes. |
| Source versus distributed engine | The ten concatenated engine parts exactly match `dist/game3d.mjs`. |
| Template/CSS versus distributed HTML | Matches. |
| Embedded Solo engine versus source | Matches. |
| Separate downloaded builds versus kit copies | Both match byte-for-byte. |
| Multiplayer ZIP contents | Correct three root files, matching the unpacked distribution. |
| Regression suite | **403 passed; zero failures, skips, or cancellations.** |
| Rendered browser smoke checks | **All four passed:** Solo and Multiplayer builds, each with desktop and emulated touch input. Zero uncaught page errors. |
| File preservation | All **160 extracted inspection files** remain byte-identical to the archive. |

Browser checks exercised smart insertion, hidden-group creation, Set/Add/recall, unavailable membership, four Regiment cards/eight groups/four capacity, tactical one-shot behavior, and unobstructed controls in landscape and portrait layouts.

They used Chromium with software WebGL and the supplied test fixtures. **They do not establish physical Android performance or live WebRTC behavior.** Those verification gaps remain.

### Source-reference convention

All references below are **1-based lines in the v4.45.1 source**, relative to `Veilwards_Recovery_Kit_v4451/`.

| Abbreviation | Source |
|---|---|
| `02` | `src/engine/02_terrain_state_draft_and_shop.part` |
| `03` | `src/engine/03_pathfinding_ai_and_combat.part` |
| `03a` | `src/engine/03a_combat_effects_and_upgrade_registry.part` |
| `04` | `src/engine/04_world_camera_and_rendering.part` |
| `05` | `src/engine/05_ui_input_and_screen_flow.part` |
| `06` | `src/engine/06_multiplayer_transport_and_sync.part` |
| `07` | `src/engine/07_run_controller_and_encounters.part` |
| `07b` | `src/engine/07b_training_ground.part` |
| `08` | `src/engine/08_game_loop_and_boot.part` |

## B. Changes since the v4.44 evaluation

### Changes relevant to integration

| Area | Verified change | Combat Foundations implication |
|---|---|---|
| Selection and numbered groups | `02:96` introduces selection Sets, eight group Sets, known identities, and viewer/run ownership tracking. `commandableSquad` is at `02:103`. | Lifecycle availability must remain separate from persistent membership. |
| Reconciliation | `reconcileViewerControls`, `02:121`, retains non-retired identities even when dead, prunes unavailable active selection, and assigns unseen recruits once. | DBNO/respawning records must remain present. Removing them would free groups and remove cards. |
| Roster order | `rosterOrder`, `02:99`; `rosterGroupReference`, `02:166`; `insertRosterDeployment`, `02:171`; `deploymentRoster`, `02:188`. | Revival must not be implemented as recruitment or reinsertion. |
| Multi-unit commands | `spacedSquadDestinations`, `05:345`; `issueArmedBattlefieldOrder`, `05:363`. | Resurrection must integrate with individual replacement orders, partial command acceptance, and existing spacing. |
| Manual targeting | `applyManualTarget`, `03:649`, now preserves the host’s canonical destination/anchor when an ordinary target override omits a mode. | Interruptions must not silently overwrite or reconstruct tactical anchors from stale client data. |
| UI/input | Selection callbacks at `05:92`; group controls at `05:119`; visibility at `05:127`; keyboard handler at `05:512`. | Preserve focused skill routing, eight-number semantics, hidden-number creation, and unavailable-group display. |
| Rendering | Existing outline and selection checks now cover multiple selected squads; labels reflect local groups. | Model recovery must change model presentation without changing squad/group identities. |
| Guest reconstruction | `useGuestState` now calls reconciliation at `06:196`. | Same-run snapshots preserve local organization when squad IDs remain present. |
| Stage reconstruction | `beginNextRunEncounter` reconciles viewer controls at `07:132`. | Automatic stage respawning must preserve IDs and the existing run identity. |
| Training/reset paths | Heal reconciliation and Clear All cleanup changed at `07b:119` and `07b:121`. | Future lifecycle cleanup must distinguish genuine reset/removal from temporary unavailability. |

### What did not change

The comparison establishes:

- `03a`, the combat-effect and upgrade registry section, is **byte-identical to v4.44**.
- In `03`, the only source change is `applyManualTarget`.
- Pathfinding, movement, skills, surviving-power calculations, and the combat update remain unchanged.
- Existing stat, formation, and movement-profile definitions remain unchanged.
- Wire fields and checkpoint allowlists remain unchanged.
- The frame-loop timing and snapshot schedule remain unchanged.

Against the immediate v4.45 rollback, only engine sections **02, 05, and 08** changed in v4.45.1. That matches the release’s stated scope.

**Conclusion:** the control release did not quietly implement or partially migrate Combat Foundations.

## C. Updated compatibility matrix

These are observations about the inspected implementation. Proposed changes appear in later sections.

| Mechanic | Status | Evidence |
|---|---|---|
| Shared formation HP and independent Regiment detachments | **Already compatible** | `02:230` creates stable squad records; Alpha/Bravo have separate HP, orders and counters. |
| Two-slot comparison and four-capacity limit | **Already compatible** | `MAX_SLOTS=4`, `02:58`; cost accounting at `02:161`; recruitment at `02:230`. |
| Consolidated actions and Main/Secondary/hit distinctions | **Already compatible** | `beginCombatAction`, `03a:51`; hit handling at `03a:72`. |
| Secondary recursion protections | **Already compatible** | `dispatchCombatEffects`, `03a:31`. |
| Universal damage without separate resistance types; no innate damage rolls/crits | **Already compatible** | Ordinary resolution at `03:897`, `03:922`, and `03a:72`. |
| Regiment casualty-based ordinary ATK | **Conflicting** | Ordinary power at `03:897` ignores casualties; `phase2SurvivingPower`, `03:480`, uses them for selected effects. |
| Warband 60/10 ATK contributions | **Conflicting** | `03:481` assigns equal fifths; ordinary attacks ignore losses altogether. |
| General flat bonuses before contribution scaling | **Missing** | No general flat/percentage ATK evaluator exists at `03:480` or `03:897`. |
| Separate hero-specific ATK contribution | **Missing** | No corresponding contribution layer exists in the current helper. |
| Fractional offensive calculations | **Conflicting** | Rounding at `03:423`, `:515`, `:541`, `:566`, `:897`, and `03a:79`, `:323`, `:375`. |
| Offensive commitment snapshots | **Partially implemented** | Coordinated arrows store an amount at `03:523`; there is no common snapshot, and `03a:77` reads the attacker’s live Damage Training. |
| Deterministic sequential resolution | **Already compatible** | `update`, `03:867`, processes actions sequentially. |
| Configurable attack intervals without a general hard floor | **Already compatible structurally** | Per-unit `rate` values at `02:43` and `:234`; timer reset at `03:895`. Existing values differ from the provisional two-second reference. |
| Same-item stat diminishing returns | **Missing** | Owner ranks exist at `03a:130`, but effects use direct rank formulas. |
| Aggregate Knight DR: 13% each, maximum 45% | **Already compatible** | `03:923` and `:924` implement the specified aggregate. |
| General multiplicative defensive sources and 95% ceiling | **Partially implemented** | Formation and aggregate Knight modifiers multiply at `03:924`; the general source system and overall ceiling are absent. |
| Regiment damage-side casualty thresholds | **Partially implemented** | Stored count is reduced using the ceiling rule at `03a:101`; the surrounding shared-HP operations need consolidation. |
| Warband 60% hero HP reserve | **Conflicting** | `03a:101` spreads four soldiers across the whole HP pool. |
| Healing-side complete-capacity restoration | **Missing** | `recordCombatHeal`, `03a:111`, changes HP without restoring models. |
| Percentage-preserving maximum-HP changes | **Partially implemented** | Promotion scales both values at `02:363`, but rounds and lacks a common operation. |
| Additive healing with maximum-HP clamp | **Already compatible** | `03a:114`; no multi-healer penalty. |
| Shared ordinary-healing lifecycle guard | **Partially implemented** | Callers select living targets, but `recordCombatHeal` itself does not reject non-living targets. |
| Recovery zones at 5% max HP/second | **Conflicting** | `02:49` and `:55` use five flat HP/second. |
| Mira combined-ATK healing | **Missing** | ATK is zero at `02:46`; healing is fixed at `03:589` and `:886`. |
| Regiment 0.5% regeneration after five inactive seconds | **Missing** | Existing regeneration at `03a:281` is a separate Lone Hero upgrade. |
| Shop recovery through shared thresholds | **Conflicting** | `02:307` independently adds up to two soldiers. |
| DBNO, skip, ordinary respawn and recovery percentages | **Missing** | Current zero-HP handling simply sets `alive=false`, `03:925`. |
| Configurable PRP and guaranteed legal placement handling | **Partially implemented** | Placement infrastructure exists at `02:229` and `07:46`, but is crystal-relative and is not a combat respawn system. |
| Stage-entry completion of pending respawns | **Conflicting** | `07:56` reconstructs routed units without revival. |
| LAST STAND | **Missing** | Current objective fails on complete team loss at `07:15`; no charge/countdown exists. |
| Resurrection eligibility, 3×3 area, normalized progress and healer exception | **Missing** | No rescuer assignment or resurrection state exists. |
| Archer Backup at 50% current combined ATK | **Conflicting** | `03:566` uses rounded base damage × 0.5. |
| Kael, Wren, Inspired Strike and Veterancy action semantics | **Already compatible** | Existing handlers preserve the required distinctions; their numerical inputs need migration. |
| Enemy multi-model formations and proportional casualty ATK | **Missing** | `spawn`, `03:856`, creates single-model enemies without model-count state. |
| Persistent groups and roster through temporary unavailability | **Already compatible as infrastructure** | `02:121`, `05:127`; future lifecycle states do not yet exist to exercise fully. |
| Host authority and same-run guest organization | **Already compatible** | Host update guard at `03:867`; hydration/reconciliation at `06:117` and `:196`. |
| Lifecycle replication and supported reset/persistence rules | **Missing** | Current wire/checkpoint allowlists have no lifecycle fields. |
| Physical Android and live WebRTC certification | **Unable to verify** | Not performed by this audit or established by the supplied release records. |

The earlier unresolved choices about Warband weights, Knight aggregation, DR ceiling, resurrection floor/counts, minimum resurrection duration, enemy DBNO, ordinary respawn HP and team-wipe recovery are now **settled by your latest instructions**. They should not be reopened during implementation.

## D. Preserving the v4.45.1 control system

### Existing architecture is well suited to preservation

The implementation already separates:

1. Stable simulation squad IDs.
2. Regiment family IDs.
3. Viewer-local numbered groups.
4. Viewer-local deployment-card order.

`controlGroups` and `rosterOrder` live outside simulation `state`. Replacing squad objects during a same-run snapshot or stage transition does not inherently replace those containers.

### Required preservation rules for future lifecycle batches

| Requirement | Smallest safe integration |
|---|---|
| Stable identity | Keep each recruited, non-retired squad record represented throughout DBNO and respawn. Do not call `recruit` to revive it. |
| Reserved group membership | Continue pruning only genuinely absent/retired identities. DBNO/respawn must not remove IDs from packets or the roster collection. |
| Independent detachments | Store lifecycle state per Alpha/Bravo squad ID. Do not apply a detachment’s cooldown or death to its partner. |
| Persistent card order | Preserve `rosterOrder` and deployment IDs. Do not call recruitment insertion for resurrection or respawn. |
| Four-capacity accounting | Preserve costs while downed. `usedSlots` already includes non-retired units regardless of whether they are alive. |
| Select All and recall | Keep unavailable units excluded from commandable selection while their group membership remains reserved. |
| LAST STAND | Restore existing units in place within the same run identity; do not use `reset`, `startDraft`, `clearViewerControls`, or recruitment. |
| Stage transitions | Retain squad IDs, `groupId`, owner, cost and run ID when completing ordinary respawn. |
| Retirement | Preserve existing explicit retirement/removal cleanup. Temporary defeat must not set `retired=true`. |
| Multiplayer organization | Preserve local containers across same-run `useGuestState` reconstruction. Do not transmit another player’s private organization unnecessarily. |

The UI already distinguishes assigned membership from commandable membership at `05:136`. A downed-only group can remain visible and subdued without becoming available for automatic recruitment.

**Group membership should recover automatically; active selection need not be automatically rebuilt.** The existing implementation preserves membership while removing unavailable units from selection. Resurrection should not unexpectedly replace the player’s current selection.

### Commandability is not the same as being busy

A future rescuer remains a living unit that the player can select and redirect. Its resurrection activity should prevent incompatible automatic actions, but should not erase its membership or prevent a replacement player order from interrupting it.

Likewise, the viewer-local `commandableSquad` predicate uses `net.slot`. **It must not become a shared combat-math eligibility predicate**, or the host could accidentally exclude another player’s units from calculations.

### Movement/order integration belongs in Batch 6

Resurrection must distinguish:

- A completed one-time move.
- An active route.
- An assigned defensive order.
- Attack-Move or manual pursuit.
- An active cast.
- A locked resurrection target.

Checking only `route.length===0` would incorrectly classify stationary defenders as idle.

The existing multi-unit dispatcher must continue sending individually validated orders. A replacement order should interrupt the affected rescuer only, preserving other rescuers, group organization, and unaffected squad orders.

The healer exception should be expressed through capabilities: stationary healing remains permitted, while movement and offensive actions are blocked during participation.

### Supported persistence boundary

Same-run snapshot and stage reconstruction are supported and tested. **Browser reload/rejoin restoration is not implemented by v4.45.1.** Combat Foundations should preserve that supported contract without claiming a new durable reconnect system.

## E. Detailed first implementation proposal — Batch 1 only

### Proposed boundary

Batch 1 should establish:

- Shared combined-ATK evaluation.
- Regiment and 60/10 Warband contributions.
- General flat-before-contribution arithmetic.
- Fractional offensive calculations.
- Offensive commitment snapshots.
- Migration of existing attack/effect callers.
- Accurate previews for the offensive values changed by this batch.

It should retain existing roster values, attack intervals, ability coefficients, targeting, action classifications and control behavior.

HP casualty transitions remain Batch 2. Therefore Batch 1 consumes the authoritative stored model count without deriving a new count from HP.

**This is an independently testable mathematics batch, not a completed Combat Foundations release.** Until Batch 2 lands, Warband HP-to-soldier transitions would still follow the old implementation.

### 1. Minimal calculation interfaces

The following are proposed interfaces, not implemented code:

```text
evaluateCombinedATK(
    baseATK,
    effectiveFlatATK,
    effectivePercentageATK,
    survivingContribution
) -> precise number

captureOffense(unit)
    -> { combinedATK, damageMultiplier }

beginCombatAction(unit, kind, { source, parent, offense })

resolveCombatEnemyHit(action, target, nominalAmount)
```

Contribution rules:

```text
Lone Hero:
    1 while eligible to attack

Regiment:
    LivingModels / MaximumModels

Standard Warband:
    0.60 + 0.10 × LivingSoldiers

Current single-model enemy:
    1 while alive
```

The Warband ATK profile must remain separate from the future HP-reserve profile, even though both initially use 60/10.

General flat ATK enters before contribution scaling:

```text
Regiment:
    (BaseATK + FlatATK) × LivingModels/MaximumModels × (1 + PercentageATK)

Warband:
    (BaseATK + GeneralFlatATK) × SurvivingContribution
        × (1 + approved PercentageATK)
```

Hero-specific bonuses must remain distinct from general group bonuses. Batch 1 need not create an item or progression mechanic to activate them.

Existing formation and positional-aura behavior should be retained explicitly. Do not silently decide the still-open grouping rule for future percentage-ATK families.

For the first candidate, new generic modifier inputs can default to zero; current upgrade ownership records remain the source of existing effects.

### 2. Reuse the existing helper and action framework

Retain `phase2SurvivingPower` as a thin compatibility wrapper around the shared evaluator, rather than maintaining a second formula family or needlessly breaking its callers.

Reuse:

- `beginCombatAction` and its counter/event behavior.
- Existing Main/Secondary/skill/enemy categories.
- Existing owner-wide upgrade IDs and ranks.
- Existing target-selection functions.
- Existing delayed-arrow queue.
- Existing event ledger and recursion protections.

A zero-model Regiment must be rejected before creating an ordinary attack action. It must not generate empty Main actions that advance counters and trigger upgrades.

### 3. Exact proposed edit map

| File/location | Proposed change |
|---|---|
| `02:42` vicinity | Add a small configurable ATK contribution profile, independent of future HP profiles. Preserve roster HP/ATK/rate values. |
| `02:364` | Remove internal rounding from promotion’s offensive stat update; preserve its existing multiplier. HP promotion belongs to Batch 2. |
| `03:480` | Route survivor-power evaluation through the shared combined-ATK helper. Preserve formation/aura eligibility and values. |
| `03:402`, `:421` | Capture offense for committed Lone casts and consume it at damage resolution, without changing windup, targeting or cast timing. |
| `03:514`, `:527` | Preserve coordinated-arrow arrival timing while retaining committed offensive values. |
| `03:538` | Use precise combined ATK for Wren’s replacement attack; retain one Main action and the existing line targeting. |
| `03:554` | Change Backup’s numerical basis to 50% current combined detachment ATK. Preserve its timer, target preferences, last-figure rule and Secondary classification. |
| `03:570` | Remove offensive rounding while retaining existing fixed skill amounts and coefficients. Do not convert every skill into a newly invented ATK coefficient. |
| `03:889` | Replace casualty-independent ordinary power with the shared result; preserve targeting, cooldown and action sequence. |
| `03:922` | Route current single-model enemy offensive power through the compatible calculation path. Do not introduce formations here. |
| `03a:51` | Attach committed offensive data before attack-effect dispatch. Preserve counter and event order. |
| `03a:72` | Read the committed damage multiplier rather than the attacker’s current upgrades; retain hit/damage events and actual-HP accounting. |
| `03a:315`, `:366` | Consume the action’s committed combined ATK for Inspired Strike and Veterancy. Preserve rank coefficients, target counts and recursion rules. |
| `05:604` | Update affected offensive previews to use pure shared calculations; format only at display time. |
| `07b:82` | Remove offensive rounding from Training tier setup while retaining existing tier multipliers. |
| `tools/regression.test.mjs` | Add focused mathematics/snapshot tests and narrowly adapt intentional numerical expectations. |

The production edit surface is five existing engine parts: **02, 03, 03a, 05 and 07b**. Control functions within those files should remain unchanged.

The broad numerical-preview framework remains Batch 3. However, previews directly affected by Batch 1 must be corrected in the same candidate; knowingly inaccurate offensive previews should not be left behind.

### 4. Commitment and impact contract

The snapshot must exist **before `dispatchCombatEffects('attack', ...)`** runs. Otherwise an attack-triggered effect could change the supposedly committed values.

For a delayed hit:

1. Capture offensive values at commitment/release.
2. Store the snapshot or committed amount with the existing action/queue entry.
3. At impact, use that committed offense.
4. Evaluate the target’s current applicable defenses.
5. Preserve existing hit and damage event order.

`resolveCombatEnemyHit` can continue applying a damage multiplier once, but that multiplier must come from the action snapshot rather than live owner upgrades.

Important distinctions:

- A coordinated participant captures **its own** offense, not Kael’s.
- Parent/root identity does not imply inheriting another actor’s stats.
- A committed multi-hit action retains one offensive snapshot.
- Existing cast records can carry committed values while ledger events remain at their established times.
- Target availability and existing impact-time target checks remain intact.

This does not require converting cosmetic ordinary bow effects into a new projectile simulation. Preserve the game’s existing authoritative impact timing.

### 5. Expected numerical changes

These examples assume balanced formation, no aura, and no unrelated modifiers.

| Case | Existing result | Batch 1 result |
|---|---:|---:|
| Wren ordinary attack, hero alone | 28 | 16.8 |
| Wren survivor-helper power, hero alone | 5.6 | 16.8 |
| Wren piercing hit, hero alone | 4 | 11.76 |
| Sword detachment ordinary attack, three models | 17 | 10.2 |
| Backup arrow, same three-model detachment | 9 | 5.1 |
| Lone 49-damage hit with one +10% Damage Training rank | 54 | 53.9 |
| Promotion of 49 offensive stat by ×1.16 | 57 | 56.84 |

Additional required arithmetic tests:

```text
Regiment:
    (50 + 20) × 3/5 = 42

Warband with two soldiers:
    (100 + 20) × (0.60 + 0.10 + 0.10) = 96
```

These are intentional mathematical corrections, not independent balance recommendations.

The damage-training rank formula should retain its current behavior until Batch 3 introduces approved stat diminishing returns. Batch 1 must not quietly introduce a different progression curve.

### 6. Preserve skill semantics

The candidate must preserve:

- Kael’s readiness, Main spear activation, killing-blow behavior, ownership/range eligibility, and delayed support arrows.
- Wren’s fifth-attack replacement.
- Inspired Strike’s one Main center hit and four-cardinal Secondary splash.
- Veterancy’s distinct additional targets and Secondary actions.
- Backup’s independent trigger/timer and final surviving figure.
- Lone cast timing and extra-spin target rechecks.
- Mira’s existing healing behavior pending Batch 4.

A later dependency deserves explicit tracking: **Mira’s zero ATK currently prevents damaging coordinated follow-ups.** Once she receives usable healing ATK, `eligibleCoordinationAllies`/`coordinateSingleAttack` need an offensive-capability guard. Nonzero support ATK must not automatically unlock offense.

### 7. Focused regression tests

| Test group | Required assertions |
|---|---|
| Contribution arithmetic | Regiment full/partial/zero models; Warband hero alone through full group; Lone contribution independent of soldier fields. |
| Flat bonuses | Exact 42 and 96 examples; general bonuses diminish with lost contributions. |
| Precision | Fractional base/modifier/coefficient values survive through actual damage subtraction without intermediate rounding. |
| Action counts | One consolidated Main action per cycle; no per-model events; zero-model units cannot advance Main counters. |
| Wren | Correct replacement count, precise per-target damage, unchanged line targeting. |
| Kael | Existing activation and interruption semantics; correct participant-owned snapshots; delayed target death still handled. |
| Backup | 50% combined ATK at each living count; remains Secondary; melee still stops when only Backup remains. |
| Inspired/Veterancy | Existing targeting and coefficients; independent detachment counters; one-time offensive snapshot; no recursion. |
| Lone | Damage Training applied once across Main, skill and Secondary damage; fixed-value skills retain their existing basis. |
| Snapshot changes | Change attacker stats, casualties, aura, or upgrades after commitment; the pending action retains committed offense. |
| Target defense timing | Impact uses current defenses through the existing resolver path; no target defense enters the offensive snapshot. Extend coverage when Batch 3 adds general sources. |
| Preview purity | Preview evaluation does not create actions, increment counters, reset regeneration, or mutate selection/state. |
| Owner isolation | Host computes all owners correctly without viewer-local commandability filtering. |
| Controls | All eight groups, dead reservation, smart insertion, selection, command spacing and guest reconstruction continue passing. |
| Reset/transition | No pending offense leaks across existing Clear All/Reset Combat/encounter cleanup paths. |

Relevant existing coverage includes:

- Action/recursion tests at `tools/regression.test.mjs:1919`.
- Damage Training/Wren/Inspired tests at `:2732`.
- Veterancy tests at `:3096`.
- Numerical-preview tests at `:3360`.
- v4.45 control and network coverage at `:4322`.
- v4.45.1 organization coverage at `:4641`.

Only expectations that deliberately encode superseded mathematics should change. Unrelated tests must remain.

### 8. Multiplayer and performance implications

**Multiplayer**

- Combat remains host-authoritative.
- Offensive snapshots can remain host-only transient action data.
- Group and roster organization need no new wire fields for Batch 1.
- Existing HP/model snapshots continue driving guest presentation.
- Transmitted HP is currently rounded to two decimals at `06:35`; this does not alter host precision, but must not become a source for guest-side casualty reconstruction.
- Coordinate candidate compatibility before release; unchanged packet shape alone does not guarantee meaningful mixed-build numerical previews.

No new release number or protocol identifier needs to be assigned during this planning task.

**Performance**

Expected impact is small. Reusing a committed result can reduce repeated power/aura calculations for multi-target effects.

Do not add per-model damage work or a large cache system. Batch 1 can evaluate current positional modifiers at commitment and reuse the result. Owner-wide cache design belongs to Batch 3, with explicit invalidation.

No FPS improvement is claimed from this audit.

### 9. Rollback and acceptance strategy

After approval:

1. Preserve this exact v4.45.1 archive and manifest as immutable.
2. Work in a separate Batch 1 candidate.
3. Keep the change list limited to the approved calculation callers, previews, offensive stat rounding and tests.
4. Run the retained suite plus the focused additions.
5. Repeat browser smoke checks against both builds.
6. Verify source/build correspondence and preservation of control functions.
7. Review numerical differences before authorizing a release.

The current verifier deliberately enforces unchanged gameplay parts. A future candidate must update those preservation checks to permit the **specific approved mathematical changes**, while retaining control/movement checks. Merely regenerating hashes would not establish correctness.

Rollback restores the complete v4.45.1 source/build set. Do not mix older helpers with newer action-snapshot consumers.

## F. Remaining blockers and decisions

### Genuinely unresolved items

| Item | Smallest remaining decision | Blocks Batch 1? |
|---|---|---|
| Consolidated Design Draft v0.3 unavailable | Supply its link/file, or confirm the latest pasted specification is sufficient for this handoff. Any additional rules must be checked before implementation. | Document-reconciliation prerequisite; no technical contradiction found in the supplied specification. |
| Different percentage-ATK families | Define which families add and which multiply. | **No**, if Batch 1 preserves existing modifier behavior and does not activate new family aggregation. Required for Batch 3. |
| Mira’s usable ATK and healing coefficients | Approve the starting support ATK and per-ability coefficients. | **No.** Required for Batch 4. |
| Completely exhausted PRP placement | Approve a deterministic exceptional fallback. A placement-pending state with deterministic retry is one candidate; it should not be implemented silently. | **No.** Required before Batch 5’s placement behavior is complete. |
| Experimental roster values and approximately two-second intervals | Approve any actual balance changes separately. | **No.** Existing values can remain during mathematical integration. |

### Engineering decisions that do not need the settled design reopened

These can be resolved through implementation and tests:

- Helper names and placement inside the existing concatenated source structure.
- Immutable offensive snapshot representation.
- Keeping HP and ATK contribution profiles separate.
- Stable-ID lifecycle fields and transient cleanup.
- Preserving private viewer-local organization.
- Reusing existing 3×3 neighborhood and placement infrastructure appropriately.
- Cache invalidation strategy when Batch 3 introduces caches.
- Processing ordinary respawn completion before evaluating LAST STAND expiry, so a returning ally cancels recovery as specified.
- Distinguishing a wave clear from confirmed stage victory in later lifecycle integration.

The LAST STAND temporary one-charge-per-run rule is already specified. It does not require inventing an Act system first.

### Dependency notes for later batches

Your seven-batch separation is practical, with three small qualifications:

1. **Batch 1 needs its affected offensive previews updated immediately**, even though broader preview work belongs to Batch 3.
2. **Batch 2 must centralize HP/model transitions before Batch 4 migrates every healing source.**
3. **Batch 5 must deliver lifecycle, encounter-ordering, persistence and replication together.** Adding only timers would leave complete-team-loss failure at `07:15` and failure-before-clear ordering at `03:929` incompatible with LAST STAND.

Enemy formation support can remain Batch 7. Batch 1 should establish reusable arithmetic without changing enemy counts, encounters, or the playable roster.

## Approval checkpoint

**Recommendation: approve a bounded Batch 1 candidate after reconciling the missing v0.3 document.** The baseline is suitable; no engine rewrite or further control-system overhaul is needed.

**Do you approve Batch 1 as scoped in section E, and should I treat your latest pasted specification as authoritative if Draft v0.3 is not supplied?**

No implementation has begun.

