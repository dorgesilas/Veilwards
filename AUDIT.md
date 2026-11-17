# Batch 2F audit — BLOCKED

The pinned Batch 2E candidate is reproducible but is not ready for controlled promotion. Three Major integration defects were reproduced outside its registered suite. The 849 candidate checks and 9,184 total registered checks pass; those totals do not cover the failing paths below. No corrective implementation or promotion was performed. Corrections need a separately authorized candidate with the historical candidate preserved.

## Identity and evidence

The required candidate tag and `origin/dev/combat-foundations-ii` both resolve to `b3383ad54f7d0547f727a257b4f8b96d74ea9c4a`. Registered source is `02e5043a9bc8c072f39fbe1f5e07d7f8e4ad06fc61506481694b4924d8d06aed`. The private delivery tag resolves to `f1e91d10297d5d1f5c081976173b9c93790962aa`.

The design reference is the reconstructed November 16 register supplied during this audit. It supplies all 59 decisions plus 06.1 and explicitly preserves provisional/delegated/deferred distinctions. Registration authorizations were compared as supporting evidence, not treated as proof that implementation satisfies the design. No direct conflict between their stated scopes and the reconstructed contracts was identified. This does not authenticate unavailable original sequential wording.

Notable provenance qualifications: offensive-initiation cancellation in CF2-42 is a provisional implementation default explicitly selected in Batch 2D authorization; it is not reclassified here as a separately confirmed final balance decision. CF2-53 selected finish-current-countdown; CF2-59 selected policy A. The 0.12s overshoot limit, default crystal spawn, ID tie-breaking, whole-second regeneration settlement (first payout at delay+1), and persistent rescue override are implementation choices. Regeneration permits zero delay; no unapproved two-second floor was introduced. Item stacking and General Upgrade content remain deferred. Shop/Training recovery modifier exceptions retain the inherited explicitly preserved fixture/shop behavior, rather than defining new item semantics.

## Major findings

### F-01 — Stage transition restores an obsolete ordinary countdown

**Contract:** CF2-54 countdown continues out of combat; the candidate authorization/report explicitly includes intermission readiness and exact stage continuity.

**Reproduction:** Set an army's ordinary countdown to 1.7s at the final-wave shop. Call actual `finishRunEncounter()`, run 40 × .05s intermission updates, then call actual `beginNextRunEncounter()`. Live countdown becomes 0, but the new stage restores 1.7s. Both transition calls return true.

**Cause/location:** `07_run_controller_and_encounters.part`, `finishRunEncounter` captures the checkpoint before entering intermission; `beginNextRunEncounter` later restores that checkpoint. `03_pathfinding_ai_and_combat.part:update` advances the live armies during intermission, leaving saved timers stale. The existing test at regression.test.mjs:6036 transitions immediately without any intervening update, so it misses this case.

**Impact:** Time already waited is lost, delaying an otherwise-ready action at each stage transition. This also warrants checking snapshot-time versus live-time continuity for all fields that legitimately progress during intermission.

**Proposed correction, not implemented:** Preserve the authoritative end-of-intermission ordinary countdowns when forming the next stage roster (or update the appropriate checkpoint fields while those clocks progress), without overwriting checkpoint progression/rewards. Do not reset to a fresh interval.

**Required regression:** Real finish → nonzero intermission wait → begin path; ready and partial countdowns, Mira and attackers, nonzero speed bonus, no-target readiness, repeated transitions and host snapshots. The audit's first contract assertion currently fails with 1.7 versus 0.

### F-02 — Legacy live recovery checkpoints bypass ATK migration

**Contracts:** CF2-49 one-time underlying compensation and preserved nominal ordinary DPS/HPS; supporting authorization includes old checkpoint migration and exact lifecycle persistence.

**Reproduction:** Use actual Batch 2D `recovery2d()` and production callbacks to wipe Bran, advance five seconds to Last Stand, and capture a live checkpoint. Restore it through Batch 2E `restoreRunCheckpoint()` and complete Last Stand. Restore succeeds, but Bran retains damage 19, rate 1.12 and no cadenceStatVersion marker; effective ordinary interval is nevertheless 2. Expected damage is 19×2/1.12 = 33.92857142857142. Nominal ordinary DPS is 9.5 rather than 16.96428571428571 (44% lower).

**Cause/location:** `07_run_controller_and_encounters.part:restoreRunCheckpoint` spreads `liveBattlefield` directly into state. `restoreRosterForEncounter` invokes `restoreCadenceStats`, but this separate live restore path does not. The registered old-checkpoint test at regression.test.mjs:5958 exercises only `restoreRosterForEncounter`; the live-checkpoint test uses an already-current candidate checkpoint.

**Impact:** Restoring accepted schema-2 pre-cadence recovery snapshots produces unconverted stats under the new scheduler. Subsequent stage migration can change stats later, making behavior depend on the restore route.

**Proposed correction, not implemented:** Normalize legacy squad cadence state on every supported checkpoint ingestion route, using the version marker and stored underlying damage/rate. Preserve recovery phase, clocks, rewards and committed action snapshots. Do not blindly compensate already-current data or captured projectile offense.

**Required regression:** Actual Batch 2D-generated grace and Last Stand snapshots, all archetypes/Mira and promoted Lone stats, restore/re-save/re-restore, transition after restore, exact marker and no second multiplication. Current-format restoration must remain byte-equivalent for relevant gameplay state. The audit legacy-checkpoint contract assertion fails.

### F-03 — Rescue begins before primary action execution ends

**Contracts:** CF2-28 forbids simultaneous active action and rescue; Batch 2E introduces explicit ordinary and instant-active execution locks.

**Reproduction:** Let Bran start an ordinary action, giving ordinaryBusyRemaining=.34. Defeat a nearby allied army, then advance .05s. Bran automatically assists with .29s remaining on the lock, while the target's resurrectionProgress becomes .00625. Repeat with Bran's instant active skill instead: activeSkillBusyRemaining=.29 and resurrectionProgress=.00625. Both use production update/lifecycle functions, not fabricated helper progress.

**Cause/location:** `03a_combat_effects_and_upgrade_registry.part:canAssistArmy` checks alive/HP/distance, and automatic assignment in `updateArmyLifecycles` excludes skillCast but neither execution-lock field. `update` calls lifecycle contribution before its ordinary-action eligibility checks. Existing helper tests cover suppression of new actions during assistance, not entry during an already-executing action.

**Impact:** The helper contributes resurrection while the scheduler still considers its primary action in execution. The window is small but violates the explicit no-overlap contract and can affect a rescue/grace boundary.

**Proposed correction, not implemented:** Make rescue eligibility/assignment respect both execution locks and in-progress casts. Define whether explicit assist waits for completion or cancels only cancellable execution, consistently with existing queue rules; do not silently grant progress during the lock. Passive effects and regeneration should remain eligible as designed.

**Required regression:** Auto and explicit rescue during ordinary, instant-active and cast execution; zero contribution until eligible; exact completion boundary; already-rescuing helpers, player override, independent detachments and simultaneous grace expiry. Two external audit assertions currently fail.

## Cross-system review

| Interaction | Evidence and result |
|---|---|
| Casualties × ATK × healing | Shared HP/model hysteresis and independent offense weights inspected. Boundary, fractional max HP, Mira formation/casualty, multi-model and independent detachment regressions pass. |
| Direct restoration × self-sustain | Current HP/model count opens only one next segment; excess discarded; existing HP never clamped downward. Interruption/equality/precision cases pass. |
| Damage precision × lethal lifecycle | Positive-boundary comparison window is separate from exact zero semantics; compensated cumulative lethal path and genuinely positive HP tests pass. No broad HP rounding added. |
| Lifesteal × protection | Actual removed HP drives sustain; protection returns before damage dispatch/reset. Offensive initiation cancels protection; healing keeps it. Coordinated attacker ownership, overkill, invulnerability, multi-target and non-recursion tests pass. |
| Resurrection/respawn × party grace | Lifecycle update precedes grace expiry, so valid same-step respawn wins; all-party/detachment eligibility and exhausted-charge grace pass. F-03 is an uncovered helper-entry boundary. |
| Last Stand × simulation clocks | Separate recovery clock; ordinary/active cooldowns, time-based projectile/spawn/encounter clocks and enemy update freeze. Current checkpoint/reconnect tests pass. F-02 affects old live checkpoint migration. |
| Active skills × readiness × secondaries | Execution locks, queued skill behavior, held readiness, independent Backup timer and no catch-up pass. Rescue does not yet honor the same locks (F-03). |
| Temporary/permanent effects × counters | DBNO clears explicit temporary effects and aura eligibility, preserves stats/upgrades/cooldowns/counters; fifth/third thresholds unchanged. |
| Stage/checkpoint × compensation | Recruitment and roster restore apply compensation once; repeated current roster migration passes. Actual intermission wait and old live restore fail (F-01/F-02). |
| Host × guests | Host-only update and mutation checks plus actual message callbacks/rejoin coverage pass. Guests hydrate state and do not advance authoritative countdowns. Live transport blocked separately below. |
| Recorder on/off | Existing observational-equivalence scenarios for sustain, speed and recovery pass in both clean executions. Transition events, 240-entry combat ledger and recorder event/byte limits bound logs. No ordinary per-frame countdown event was introduced. |

## Mathematical and regression review

All 13 published CSV rows independently satisfy the base-compensation and DPS/HPS arithmetic within 1e-14 relative binary64 tolerance. Actual parent/current recruitment was separately compared for all nine base definitions. Tier/promotion behavior is also covered by unchanged current tests. The published distinction between Training Legend ×1.35 and two shop promotions ×1.16² is retained, not silently normalized.

Effective interval is max(.5,2/(1+bonus)); +300% and higher cap at two actions/s. Finite valid negative bonuses slow cadence; invalid/nonpositive denominators use the neutral fallback. Enemy rates and 1.08s Backup interval are unchanged. All published skill coefficients were compared to the preserved production paths and ATK/fixed-skill regression predicates. No skill nerfs are proposed. The scalar speed interface is not item-stacking implementation.

The 64 changed inherited runtime callbacks exactly match the authorization's 64 names. Each was compared with its actual parent body; see REGRESSION_ADAPTATIONS.md and exact body evidence. Changes are justified by compensation, new scheduling eligibility, provenance or stronger-hit fixtures. No removed assertions/scenarios or unexplained weakening was found. The seven candidate-specific comparison scenarios retain original baseline values; only approved candidate expectations change. The root toolkit diff from Batch 2D is empty. Passing tests do not excuse the three missing integration cases.

## Performance boundaries and lesser findings

**P-01 — Minor diagnostic issue:** Historical callback names and some assertion messages still describe old numeric outputs (for example 17/72 HP). Keeping names is required by registration, but comments/assertion messages could distinguish historical names from current compensated values in a future authorized candidate. This does not change test math.

**P-02 — Deferred optimization/measurement:** A controlled empty-enemy fixture with four owners and sixteen armies grows from 5,082 to 9,556 JSON bytes per snapshot (+88.0%); cadence data alone is 4,239 bytes. At an ideal 260ms cadence this is roughly 36.8 KB/s per recipient before transport overhead (three recipients ~110 KB/s). This is a fixture measurement, not a maximum or network benchmark. Additive cadence diagnostics are linear in roster size and repeatedly include derived ATK/effective stats. No new unbounded cadence history was found. Profile realistic full rosters over live transport before deciding whether this is excessive; no optimization implemented.

Software rendering is not GPU/mobile performance certification. Same-peer reconnect callbacks cover same-tab identity, not durable page-reload credentials or host migration. Mixed builds share protocol identifiers but are not certified interoperable.

## Verification and limitations

- Clean `git archive` export: static gate PASS; build all PASS; verify all PASS, 15 profiles, 9,184 checks (candidate 849), no failures/skips/cancellations/todos.
- Original independently delivered Recovery Kit SHA-256 `0400332fcf290bc95db67c6832b77dc09d5cd3c12b329e7e4dba1a487e282929`: extracted to a separate directory, rebuilt all and verified all with the same 9,184 checks.
- All 75 artifact hashes match registered values in both trees. Packaging gate executed separately; temporary output is not redelivered as a replacement recovery artifact.
- Seven fresh real Chromium/SwiftShader checks PASS: actual DOM placement and cadence, compensated ATK readout, +100% and capped +1000% speed, 390px/320px layout and multiplayer-distribution boot. Original Three.js HTTPS bytes were fetched with system certificate verification and served to the browser from cache; game bytes unchanged. Viewport tests are not physical Android testing.
- Two-browser live host/join attempt: FAILED BEFORE CONNECTION. Both contexts rejected `https://esm.sh/trystero@0.26.0` with ERR_CERT_AUTHORITY_INVALID. No peer connected, no live synchronization/rejoin claim. Error evidence retained; no TLS bypass used.
- Four additional contract assertions FAIL as expected on the candidate, representing F-01, F-02, F-03 ordinary and F-03 active-skill variants. They are outside immutable registered tests.
- Root infrastructure maintenance suites requiring independent historical archive collections were not rerun; the mandatory current gameplay/build/static/package/recovery gates were run. No claim is made that all historical external ZIPs were retrieved or physical devices tested.

No Critical defect is established by this audit; three Major findings block promotion. User/device acceptance, original-wording provenance and live transport remain limitations even after corrections. Obtain bounded correction authorization, register a new immutable candidate, rerun mandatory and targeted gates, then reassess promotion separately.
