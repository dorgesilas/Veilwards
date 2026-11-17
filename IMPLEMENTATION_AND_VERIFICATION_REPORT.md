# Veilwards — Combat Foundations II, Batch 2D

Development candidate: `cf2-batch2d-02`. No activation, promotion or merge to the official branch is performed.

## Provenance

- Repository: https://github.com/dorgesilas/Veilwards
- Development branch: `dev/combat-foundations-ii`
- Verified parent tag: `candidate/cf2-batch2c-02`
- Exact Git parent: `9c8fcbbd7c96e355e677b98be008b8d7adc1e43a`
- Parent registered source: `61e85a832db1ddca01a7be82bbc0887235ff921912b641183e2bfee61c3a655e`
- Parent independent Recovery Kit was rebuilt and verified from the clean Git export: SHA-256 `ced311b6d9c3046942592186d11d8e0435c6eec036253635ab917b1e7ec09743`, 19,200,225 bytes. This is a newly packaged, toolkit-verified parent backup, not a claim that it is a previously published ZIP.
- Candidate source: `d4e49f8ddbf5773f4b919453fca72dae248fa89292a8ba66a4b0754330bf0bf1`
- Reviewed registration proposal: SHA-256 `279e329adae8bb705bc894754ecaf94af37c252ee7d5a5dd87a978bdb7fdafbf`
- New Git commit: `0068388080c56c2adfd93ffc4da6f1713232e24e`
- Remote candidate tag: `candidate/cf2-batch2d-02`; annotated object `26b09dc036017401ac74b7e050efe70cfd09fa1e`, peeled to the new commit.
- Git remote checks, unchanged protected refs and delivery details: `GIT_DELIVERY.json` alongside this report.

The clean workspace came from `git archive` of the exact parent commit. The original integrity toolkit and all historical source/profile manifests remain unchanged. Git metadata was kept outside the verified workspace. Reports, screenshots and recorder samples are delivered as separate evidence, preserving the toolkit's exact allowed inventory.

## Implemented behavior

CF2-36/37/41/47: the host counts active armies across every recruited owner, including both independent Regiment detachments. A wipe starts five simulation seconds of grace. Returning armies cancel it. Ordinary respawn runs before expiry evaluation and uses the same numerical timer boundary, so simultaneous recovery wins. A remaining expedition charge is consumed immediately at expiry; otherwise the expedition fails. Stage transitions preserve charge consumption.

Last Stand then pauses the battlefield for five additional seconds on a separate host countdown. This pause uses capped unscaled frame deltas, independently of the normal simulation clock and game-speed multiplier. No enemy action, objective damage, queue progression, encounter time, regeneration, ordinary lifecycle countdown or ability cooldown advances during the pause. Guest presentation also stops extrapolating combat. Repeated activation checks cannot consume another charge.

CF2-38/39/40: restoration is one synchronous host operation over every non-retired recruited army. It restores maximum HP and all models at the designated stage spawn, activates lifecycle state and clears rescue/DBNO/respawn assignments. It bypasses healing modifiers and leaves deployment ownership/capacity unchanged. It does not call the stage controller, reinitialize enemies, replace the objective, roll back completed objectives, alter wallets or reissue rewards. No ordinary respawn protection follows Last Stand.

CF2-42: ordinary respawn alone grants three simulation seconds of invulnerability. Rejected incoming damage removes zero HP, cannot reset regeneration, and dispatches no damage-received proc. The damage inspector and recorder report the prevented amount. Movement and healing preserve protection. **The provisional cancellation rule is successful offensive action initiation, before offensive damage is resolved.** A validated Lone Hero damaging skill cancels at windup start; a queued/invalid cast does not. Main/secondary attacks and other damaging skills cancel at action creation. Healer-basic and Focused Mend retain protection. Assisted resurrection, Last Stand and Training fixture revival grant none.

CF2-43/44/45: all four active cooldown values continue through DBNO and ordinary respawn, survive recovery/checkpoints/stage restoration, and freeze during Last Stand. Inactive armies cannot create actions, cast or advance counters. DBNO clears the temporary-effect/stack bucket, pending/queued casts and transient aura locks/debuff flags; aura eligibility is recalculated. Permanent owner upgrade ranks, intrinsic mutation/passive definitions, underlying stats, active cooldowns and attack counters remain. This does not add consumable upgrades or a new buff catalog. The existing attack cadence and counter thresholds remain unchanged.

CF2-46: Beacon defense is explicitly failure-critical. Critical destruction is checked before grace/pause progression and immediately after an actual enemy Beacon hit. Explicitly critical future objective records can also fail the expedition; ordinary capture records do not become critical by default. Failure overrides pending Last Stand and cannot record duplicate expedition defeats.

## Multiplayer and persistence contract

Protocol **438**, compact wire **10**, checkpoint schema **2**, and the 44 squad wire columns remain unchanged, as required by the unmodified toolkit. Additions are backward-readable optional fields:

- `expeditionRecoveryVersion: 1` and `expeditionRecovery`: availability, phase, grace/pause remaining, activation count and terminal reason.
- `recoveryById[id].respawnProtectionRemaining`: host-authored remaining protection.
- Persistent squad cooldown/protection/temporary-effect fields.
- Checkpoint `expeditionRecovery`, plus `liveBattlefield` during grace/Last Stand. This stores the same battlefield, timers, armies, progression and resources rather than rebuilding an encounter. Ledger trigger sets are encoded as arrays and restored as sets.

Actual state callbacks hydrate these fields. Guests never advance authoritative wipe/protection/recovery timers or restore armies. Commands cannot activate Last Stand, grant protection or force restoration. Use the same candidate on all peers; mixed-version gameplay is not certified.

The host keeps a private disconnected-peer reservation for the same expedition. A rejoin from the same transport peer and same tab regains the original owner slot and immediately receives a full snapshot, including during grace, Last Stand or terminal failure. It does not reroll rewards or grant fresh supplies. Repeated rejoin, same-name unrelated peers and stale expedition reservations are covered by engine tests. Reservations clear on a new expedition or room teardown. This adds no persistent credentials, host migration, page-reload identity recovery or cross-tab rejoin. The original host must remain running.

Recorder report schema `veilwards-combat-report/1.0` is retained with additive recovery snapshots, Last Stand coverage and transition events. Events include grace start/cancel/expiry, activation/charge consumption, pause/resume, atomic party restoration, protection start/end/cancellation reasons, temporary-effect clearing, critical objective failure and expedition failure. There is no per-frame countdown event stream. Failure stops the recorder with a complete final recovery snapshot. Representative exports are included under `recorder-exports/`.

## Verification

Candidate regression: **795/795 passing**, zero failed, skipped, cancelled or todo checks. All **750 inherited test names remain**, with **45 new actual-engine checks**. Five inherited callbacks have explicit authorization/accounting: four update recorder provenance or Last Stand coverage, and one changes the stage-boundary cooldown expectation from reset `0` to preserved `8`, as CF2-43 requires. No inherited numerical combat assertion is removed. Tests execute the actual source functions, lifecycle update loop and transport callbacks in the established browser-host harness.

Coverage includes party-wide/Bravo participation, grace recovery and shared expiry boundaries, one-charge enforcement, complete restoration of all archetypes, exact battlefield/resource preservation, frozen simulation, ordinary-only protection and offensive cancellation, cooldown continuity, transient cleanup/permanent ownership, counter persistence, objective precedence, exhausted-charge failure, full snapshot hydration, actual peer disconnect/rejoin callbacks, checkpoints during both recovery phases, and recorder-on/off equivalence.

Browser evidence: **8/8 checks passed**, no page errors, using real Chromium with ANGLE SwiftShader. DOM controls place a Warband and issue genuine Lethal Hit damage. The browser observes grace, the paused five-second Last Stand sequence, frozen clock/DBNO/HP/objective state, complete restoration, and subsequent failure after charge exhaustion. Both distributions load Training; 390px and 320px viewports are inspected, with actual PNG screenshots. `browser-verification.json` records exact artifact hashes and the completed checks.

The shared cloud browser initially failed because WebGL was disabled. The successful separate browser runner uses software rendering. Its Three.js r180 modules were fetched through ordinary certificate-verified HTTPS with the system trust store and supplied from a cache to the runner, because that Chromium instance did not trust the environment's HTTPS interception certificate. No TLS warning was bypassed, no shipped dependency URL was changed, and no game renderer was mocked. Browser verification is functional testing, not GPU/performance certification. The inherited narrow Training panel can still obscure much of a portrait battlefield; only the added recovery banner's fit/readability is asserted.

Gate results, extraction verification, protected-ref checks and distribution hashes are recorded in `DELIVERY_VERIFICATION.json` and the copied gate logs. The final package is extracted into another clean directory, rebuilt and reverified, with artifact hashes compared against the registered profile. Packaging uses the established mandatory workflow; no integrity check or toolkit rule is changed.

Physical Android: **not tested**. Live multiplayer over real signaling/WebRTC peers: **not tested**. Host/guest and disconnect/rejoin behavior is verified through actual engine transport callbacks, not an external live session. The manual checklist identifies the remaining hands-on checks.

## Delivery

The separate private Git delivery tag `delivery/cf2-batch2d-02` contains standalone Solo HTML, the itch.io Multiplayer ZIP, the independent full Recovery Kit, review evidence, this report, a manual checklist and SHA-256 checksums. The development prerelease links to those files. GitHub release-asset uploads returned HTTP 401 from `uploads.github.com` with the available connection, although authenticated Git and repository APIs succeeded. No successful release-asset upload is claimed. The Recovery Kit includes every historical registered profile/artifact required by the toolkit; historical ZIPs are not nested inside it. The candidate and required registration/verification evidence are committed to the authorized development branch, then pushed without force and tagged distinctly. GitHub hosts a development prerelease with links to the Git-delivered artifacts; the toolkit's official/current-development pointers are not changed.

No Batch 2E cadence, General Upgrade item content, new stage, graphics optimization, Git infrastructure redesign or automatic promotion is included.
