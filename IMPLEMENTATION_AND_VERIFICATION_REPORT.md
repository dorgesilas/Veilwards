# Veilwards — Combat Foundations II, Batch 2E

Development candidate: `cf2-batch2e-02`. Scope: CF2-48 through CF2-59 only. No promotion or official-ref change.

## Identity and workflow

- Repository: https://github.com/dorgesilas/Veilwards
- Development branch: `dev/combat-foundations-ii`
- Required parent tag: `candidate/cf2-batch2d-02`
- Exact parent Git commit: `0068388080c56c2adfd93ffc4da6f1713232e24e`
- Parent registered source: `d4e49f8ddbf5773f4b919453fca72dae248fa89292a8ba66a4b0754330bf0bf1`
- Parent independent Recovery Kit SHA-256: `b963639cd0ab787654b53317375e15cc1e5d135c30d1913efbddd0362c29dc93`
- Candidate registered source: `02e5043a9bc8c072f39fbe1f5e07d7f8e4ad06fc61506481694b4924d8d06aed`
- Reviewed registration proposal SHA-256: `1cda7ef2054774d9a624e68c6847856668939f1263011dae4fcd7773a39d70c5`
- Candidate Git commit: `b3383ad54f7d0547f727a257b4f8b96d74ea9c4a`
- Candidate tag: `candidate/cf2-batch2e-02`; remote commit, exact parent, tag and source identity verified.
- Artifact tag: `delivery/cf2-batch2e-02`. Full remote checks are in `GIT_DELIVERY.json`.

The authenticated Git branch and peeled parent tag matched the exact commit before development. Its Git tree was exported without `.git`, built and verified with all 795 parent checks passing. The established candidate start/prepare/register/build/verify/package workflow is used unchanged. All 14 historical profile manifests, source inputs and test bundles are preserved. Current toolkit pointers remain unchanged; accepting Batch 2D as a parent is not an automatic activation or promotion.

## Ordinary cadence and compensated stats

All allied ordinary actions now use a two-second base interval, including Mira's ordinary healing. Enemies retain their original 1.3/0.95/1.2-second intervals (Patrol fixture: 99); Archer Backup retains its independent 1.08-second interval. Active cooldowns, proc thresholds and secondary classifications are unchanged.

Recruitment compensates underlying base ATK with `oldATK * 2 / oldInterval` only when the old interval was faster than two seconds. Heroes use their compensated definition; Lone and Regiment bases are compensated once at creation. Existing promotion and Training tier multipliers then operate on that base normally. No per-frame compensation touches derived ATK. Slower definitions are never reduced.

`ATK_CADENCE_COMPARISON.md`, `.csv` and `.json` contain 13 before/after definition/tier rows read through the actual parent and candidate recruitment/promotion/Training functions. The Markdown also documents 23 skill/secondary power examples. The CSV retains 17 significant digits. All actual affected definitions were faster than two seconds. Nominal basic DPS/HPS is preserved; casualty, formation, aura and healing modifiers remain in their existing paths. Initial deployment offsets remain 0.15 seconds for attackers and one second for Mira; these are separate from the new interval between ordinary starts.

ATK-based skills and secondaries gain power naturally, including Wide Slash, Whirlwind, Wren's fifth-attack replacement, Backup, Inspired Strike, Veterancy, coordinated follow-ups and Mira's unified healing. Existing coefficients are preserved. Fixed-damage skills remain fixed. No blanket skill nerf or unrelated rebalance is introduced. Mira's preview now shows fractional compensated extra healing instead of stale rounded 12/50 values.

## Speed, readiness and action interaction

Effective interval is `2 / (1 + attackSpeedBonus)`, floored at the configurable default 0.5 seconds. Bonus is a fraction: `1` means +100%. The floor limits effective bonus to +300%, or two ordinary actions per simulated second. The raw bonus and capped effective bonus are both observable. Negative bonuses above -100% slow the interval; nonfinite values and invalid nonpositive denominators are neutralized. Training input rejects invalid values.

There is no attack-speed aggregation or diminishing-return implementation in the inspected baseline. This candidate therefore exposes one scalar bonus and does not invent a stacking convention or add General Upgrade items. The floor, valid overshoot allowance and execution duration are centralized in `ORDINARY_ACTION_CONFIG`.

The selected CF2-53 policy is **finish the currently scheduled countdown**. A speed change modifies the interval selected at the next ordinary start; it does not rewrite the remaining countdown or committed actions/projectiles. This fits the existing countdown scheduler and needs no progress conversion.

Countdowns clamp at ready rather than accumulating negative time. They continue when there is no target, during active skills, DBNO and ordinary respawn, and in shop/reward/intermission phases. An army stores at most one ready action. It cannot execute while inactive, assisting, casting, or still executing another primary action. Missing/full targets do not consume readiness. Mira can heal a new fractional wound immediately when already ready.

Explicit primary execution locks distinguish gameplay eligibility from cosmetic `attackPulse`, so independent secondary visuals cannot delay ordinary scheduling. Lone skills keep their existing windup/cast duration. Immediate Warband/higher Lone skills use the existing 0.34-second execution beat. Skill input can queue behind an executing ordinary action; inputs during an active skill do not create a skill backlog. The ordinary countdown continues throughout. A ready ordinary action waits until the skill completes and then schedules one new interval. All every-N counters and trigger eligibility remain unchanged; Mira's healing remains skill-classified and does not advance Main Attack counters.

## Drift and recovery

Only a countdown that crosses ready on the current valid simulation step can retain a small scheduling overshoot. Its next interval subtracts that credit. The default maximum valid overshoot is 0.12 simulated seconds, covering the existing 60ms step at 2× game speed. Idle readiness, missing targets, assistance, inactive armies, skill waiting and major stalls discard credit. At most one ordinary action starts per update. The frame loop passes uncapped frame duration so a large lost frame cannot masquerade as valid scheduling lateness after the existing delta clamp.

This preserves long-run cadence while actual execution timestamps remain quantized to simulation frames. Sustained tests observe 300 ordinary actions over 600 simulated seconds at 60ms steps and 240 over 120 seconds at the capped interval. A long stall never causes a catch-up burst.

CF2-59 uses **policy A**. Ordinary attack/heal countdowns continue through DBNO and ordinary respawn, hold one ready action and survive assisted recovery. Last Stand freezes them with the rest of the battlefield; restoration does not reset them. Manual pause and expedition failure also stop progression. Offensive initiation cancels ordinary respawn protection before damage, preserving Batch 2D's rule. Mira's ordinary and healing-only secondary actions retain protection; the secondary source is explicitly recognized as healing.

## Persistence, multiplayer and diagnostics

Protocol 438, wire version 10, checkpoint schema 2 and the 44 compact squad columns remain unchanged, as the unmodified toolkit requires. Additive `cadenceVersion: 1` and `ordinaryById` entries expose remaining countdown, readiness, previously scheduled/effective interval, raw/capped speed, base/effective ATK and execution locks. Actual host snapshot/rejoin callbacks hydrate this state. Guests never schedule actions or advance the authoritative ordinary countdown. Existing host ownership/command allowlists remain unchanged. All peers should use this candidate; mixed-build gameplay is not certified.

Persistent squad fields now include ordinary attack/heal remaining values, speed bonus, scheduled interval and `cadenceStatVersion: 1`. Stage transitions preserve these exactly. Older checkpoints migrate their stored underlying ATK once using their legacy interval; the version marker prevents repeated compensation. Derived casualty/formation/aura ATK is never migrated as base ATK. In-progress wipe/Last Stand checkpoints preserve the existing full live battlefield, including scheduling state.

Recorder schema `veilwards-combat-report/1.0` is retained with additive ordinary cadence snapshots. Transition events expose readiness, execution timestamps, action identity, valid retained overshoot, deferred reasons and speed changes. No per-frame countdown events are added. Representative sustained/speed/recovery exports are included under `recorder-exports/`. Recorder-enabled and disabled scenarios have identical gameplay state.

A compact Training-only section inspects the focused army and applies a test speed bonus to its next countdown. It rejects guest/foreign ownership, invalid values and Last Stand pause. These controls add no campaign item or upgrade content.

## Verification and limits

Candidate: **849/849 actual-engine checks passed**, zero failures/skips/cancellations/todos. All **795 inherited names remain**; **54 new checks** cover base compensation, sustained scheduling, speed and floor, idle/skill/recovery readiness, independent secondaries, counters, drift/stalls, snapshots, old/new checkpoints, actual same-peer reconnect callbacks and recorder equivalence. Sixty-four inherited callbacks have explicit authorized adaptations for changed ATK/intervals, execution eligibility, current provenance or stronger-hit fixtures. `INHERITED_TEST_ADAPTATIONS.md` explains every adapted name; registration includes the exact diff and inventory. No helper globally masks compensated production stats. The inherited seven-scenario comparison is also adapted through the candidate-specific `tools/compare_batch1.mjs` and `checks/batch1.json`: original baseline measurements and scenario names stay unchanged, while candidate expectations include the approved ATK factors. Both file changes have explicit authorization; no comparison framework or root toolkit code is changed.

Real Chromium with ANGLE SwiftShader passed **seven browser checks**, with actual screenshots at desktop, 390px and 320px. DOM controls place armies/dummies, observe two-second ordinary starts, apply +100% and +1000% speed, and confirm subsequent one-second/0.5-second intervals. The browser also verifies fractional ATK/readout values and both distributions' Training controls. Its five artifact hashes match the registration proposal. Existing Three.js modules were fetched using certificate-verified HTTPS with the system trust store and supplied from a cache because the software-rendered browser does not trust the environment's HTTPS interception certificate. No game renderer is mocked, shipped dependency URL changed or TLS warning bypassed.

Mandatory build/verification/packaging results and independent Recovery Kit extraction/rebuild/reverification are summarized in `DELIVERY_VERIFICATION.json` and copied logs. All 15 profiles require **9,184 checks**. Recovered artifacts are compared against all 75 registered hashes. The independently checksummed Recovery Kit preserves every historical profile/artifact required by the toolkit; historical ZIPs are not nested inside it.

Physical Android: **not tested**. Live signaling/WebRTC multiplayer: **not tested**. Host/guest/reconnect evidence uses the real engine transport callbacks. Software-rendered browser tests are functional checks, not graphics/performance certification. The inherited portrait Training panel can still obscure much of the battlefield; only the new section's readable fit is asserted.

Delivery recovery uses the explicitly authorized private Git delivery-tag fallback, `delivery/cf2-batch2e-02`, for downloadable builds, the unchanged independently verified Recovery Kit and review evidence. No Google Drive upload was attempted during this recovery, per the user's instruction. Earlier Drive upload attempts were rejected by automatic approval review; they are not claimed as successful. The verified candidate was committed and pushed normally without force, with a distinct candidate tag. Main and v4.46 remain unchanged. No General Upgrade content, new stage, graphics optimization, repository redesign or Batch 2F promotion is included.

Recovery resumed the original completed workspace. All saved receipts were revalidated without rerunning successful tests. The previously started clean Recovery Kit replay had completed: all 15 profiles passed 9,184 checks; all 75 recovered artifact hashes match. The committed Git export also passed static verification. No implementation was reconstructed or restarted.
