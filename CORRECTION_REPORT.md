# Veilwards — Batch 2F corrective candidate

Candidate: `cf2-batch2f-corrective-01` (review candidate only).
Required parent: `candidate/cf2-batch2e-02`, commit `b3383ad54f7d0547f727a257b4f8b96d74ea9c4a`.
Source commit: `48d66d1a8043c1f1e94d35c427643b274c388466`.
Source identity: `89cbdf8602db9e1b6907352898d5bd29a6fe06165197984fbd1e287b36e7ff15`.
Audit reference: `delivery/cf2-batch2f-audit-01`; AUDIT.md and DESIGN_REFERENCE.md are included with evidence.

## Finding status

| Finding | Status | Correction and actual regression evidence |
|---|---|---|
| F-01: stale stage-transition countdown | Resolved | Real finish → 2 seconds of intermission → begin preserves 0 seconds, instead of restoring 1.7. Partial 0.5-second waits preserve 1.2 seconds. Attacker and Mira tests include speed bonus, exact partial execution locks, repeated transitions and packed host state. Wallet/reward checkpoint data remains authoritative. |
| F-02: legacy live recovery migration | Resolved | Actual Batch 2D-generated grace and Last Stand snapshots now pass the existing one-time cadence normalization on live ingestion. Bran recovers with `19×2/1.12 = 33.92857142857142`, rate 2 and marker 1. Hero, Lone, Regiment, Mira, promoted stats, re-save/re-restore, roster restoration after recovery and captured cast/projectile offense are checked. |
| F-03: rescue overlaps committed action | Resolved | Automatic and explicit assistance contribute zero while ordinary/instant-active execution locks or casts remain. Explicit requests retain pending intent and let the committed action finish. Six auto/explicit action variants, exact lock completion, player override, invalid targets, independent Regiment detachments, regeneration and rescue priority over a newly ready ordinary action pass. Existing rescue, same-step recovery/grace, passive/secondary, recorder and host/guest checks remain passing. |

The four unchanged audit contract predicates were first reproduced against the exact parent: 0 pass, 4 fail. Observations were countdown 1.7 restored after live readiness reached 0; legacy recovered ATK 19 rather than 33.92857142857142; and resurrection progress 0.00625 with either execution lock still approximately 0.29 seconds. Their four assertions are incorporated in the registered corrective suite and pass. See `evidence/batch2f-parent-probes.log`, `evidence/parent-audit/reproduced-parent-probes.json` and `evidence/regression.tap`.

## Implementation boundaries

Stage reconstruction merges only live `attack`, `heal`, `ordinaryBusyRemaining` and `activeSkillBusyRemaining` into a copied checkpoint roster. Inspection of the production intermission update confirms those are the clocks that actually advance there. Active ability cooldowns, DBNO/respawn timers and other lifecycle state do not progress in that phase; their checkpoint values remain preserved. Ordinary overshoot remains reset under the existing no-backlog policy. No blanket live-state overwrite changes progression, rewards or unrelated checkpoint fields.

Legacy live ingestion maps only underlying squad records through the existing versioned `restoreCadenceStats`. It does not traverse captured action offense or projectile payloads. Current-format stats keep their marker and are not multiplied again. Existing live-checkpoint, ordinary readiness and exact lifecycle persistence regressions remain unchanged and passing.

Rescue eligibility is checked before assignment and before helper contribution. A separate structural check permits an explicit request while busy, storing `pendingAssistTargetId`; pending requests block new primary/queued active actions while the current cast/lock completes. Existing move/hold/target overrides cancel pending assistance. Invalid or transitioned targets and helper recovery/death clean up intent. The additive field is preserved in persistent squad data and the existing `recoveryById` snapshot extension; protocol 438, wire version 10, checkpoint schema 2 and 44 packed squad columns are unchanged. No new network optimization or protocol feature is included.

Only bounded engine changes, candidate labels/provenance and candidate regression additions were made. Root verification/build/package infrastructure is unchanged. All 15 historical source snapshots and registered profiles are byte-identical to the parent. Main, v4.46 and historical candidates are preserved. No v4.47 promotion, balance adjustment, item system or unrelated improvement is included. Audit P-01 and P-02 remain outside this corrective scope.

## Verification

- Exact parent clean export: all 15 profiles build and verify; 9,184 checks pass. Four external audit assertions fail as required before corrections.
- Corrective candidate: 878/878 pass, comprising all 849 inherited checks plus 29 new checks. 847 inherited callback bodies are unchanged; two change only recorder build/parent provenance. No inherited assertion is removed or weakened. Registration proposal and callback accounting are included.
- Registered build/verification: all 16 profiles pass, 10,062 checks total, no failures, skips, cancellations or todos. All 80 registered artifacts match their manifests. Packaging gate passes.
- Clean Recovery Kit replay: all 16 profiles pass 10,062 checks; all 80 rebuilt artifact hashes match. Archive CRC and path checks pass. Kit SHA-256: `202b4e1c083aa562878b19ba97eb592749e7e76bb78dd90c4921a07c160e1d79`.
- Independent Git fetch verifies the source commit, exact parent, candidate tag, registered profile, receipt and release index. The committed clean export passes static verification. All preexisting remote references except the authorized development branch are unchanged. Detailed results are in `DELIVERY_VERIFICATION.json` and `GIT_DELIVERY.json`.
- Seven real headless Chromium/ANGLE SwiftShader smoke checks pass on bytes matching the registered artifacts: DOM placement/ordinary cadence, ATK readout, +100% and capped speed, horizontal cadence-container bounds at 390px and 320px, and multiplayer-distribution boot. Screenshots and browser details are included. These checks do not visualize all three correction paths; production-path regression assertions provide that evidence.

Physical Android, GPU performance, live WebRTC synchronization/rejoin and mixed-build interoperability are not certified. The prior audit's live transport attempt stopped at a dependency certificate error before connection; this candidate does not claim that issue resolved. Mobile screenshots show inherited height constraints and possible clipping; the viewport assertions measure horizontal container bounds only. Historical maintenance suites requiring separate external archive collections were not rerun. Root mandatory current build/static/verification/package/recovery gates were run.

## Delivery and recovery

The source candidate is delivered on `dev/combat-foundations-ii` with tag `candidate/cf2-batch2f-corrective-01`. Source commit, exact parent, remote reference checks and protected-reference preservation are recorded in `GIT_DELIVERY.json`. A separate private tag `delivery/cf2-batch2f-corrective-01` contains playable Solo HTML, Itch Multiplayer ZIP, complete Recovery Kit, review evidence, this report, screenshots and SHA-256 checksums. Use GitHub's Download raw file control for binaries. No Google Drive upload or promotion is performed.

Extract the Recovery Kit to a new directory. From its candidate root run `python build.py --all` and `python tools/verify.py --all`; Python 3.10+ and Node 18+ are required. The Solo build retains the existing external Three.js import and requires that dependency to be reachable. Do not substitute historical archived tools for the root toolkit. `MANUAL_GAMEPLAY_CHECKLIST.md` separates automated observations from outstanding device/transport acceptance work.
