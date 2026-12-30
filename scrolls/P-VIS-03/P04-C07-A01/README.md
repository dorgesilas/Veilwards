# VEILWARDS — P-VIS-03 / P04-C07-A01
## Small Duel — independent invincibility for continued visual comparison

**Authorization:** Owner-approved correction to the delivered C07 experimental review build. Both combatants must be invincible by default. This is a limited Training Solo review utility, not a new combat design or production integration. Stop at owner review after delivery.

### 1. Exact baseline and boundaries

Repository: `dorgesilas/Veilwards`. Read repository AGENTS.md, DEV-EFF-01, relevant existing contracts and [C07 evidence receipt](https://github.com/dorgesilas/Veilwards/blob/experiment/p-vis-03-p04-c07/evidence/P-VIS-03-P04-C07/README.md).

- C07 implementation: `181a5c954327b5d5e96387ebb2447ffc3c35376b`; tree `18732fc18f5e8a933edffd5fd0ed746a64573f33`.
- Authorized delivered playable baseline: `802646d90d38ab495c10165828917b7c2e77e8fb`; tree `d8aa93fe46204def68071748cb22a5a835289056`.
- Existing artifact: `artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html`, 3,090,719 bytes, SHA-256 `65618754bf7e104f3922b80bddbe9eb1f2c80f557b59c3c99cbe8f89d26ea2c0`. Verify identity and clean rebuild correspondence before editing. Report discrepancies rather than silently changing baseline.
- Create isolated implementation branch `experiment/p-vis-03-p04-c07-a01` from that delivered baseline. Preserve C07, C06-A01 and production untouched. Later C07 evidence commits need not be imported to edit runtime.

### 2. Approved behavior

Add two independent visible toggles in the existing collapsible Small Duel controls:

- **Invincible allies — ON by default.**
- **Invincible enemies — ON by default.**

Both sides remain fully active live combatants. Their attack cadence, weapon animations, target acquisition, movement, footwork, modes A–E and ordinary visible hit cues continue. No HP loss, death, casualties, collapse or routing caused by damage for a protected side. An unprotected side retains C07 damage and casualty behavior. Do not make live enemies passive training dummies or refill HP after damage. Prevent the damage before application.

- Independently toggle either side during a duel. Apply to the relevant existing combatants immediately, including damage arriving after the switch. Changing protection does not reset the encounter, restore HP, resurrect anyone or move figures.
- New page loads default ON/ON. Retain choices across Replay, mode, warband, opponent, formation and mirrored comparison resets. Normal fresh encounter HP initialization remains unchanged.
- Both toggles must work across Vanguard/Lancers and Swift/Wisp/Brute. Scope to the active small-duel combatants; preserve legacy passive target, Archer regression and ordinary game behavior.
- Keep **Additional impact response OFF by default** and **HP bars ON by default** as C07. Those switches remain independent. When impact response is enabled, a valid landed attack still produces the existing cosmetic directional response against a protected recipient; no added recoil when disabled. Show honest HP. Do not alter any of the five presentation modes or the current camera/zoom/UI flow except to fit the two controls. No combat balancing, new animation, new AI, pathfinding changes, optimization project, multiplayer or campaign integration.

### 3. Implementation guidance and edge case to verify

Prefer narrow additions to the existing small-duel parts and exact build-time hooks in `tools/build_small_duel.py`. Inspect `src/experiments/miniature/small_duel/duel_ui.part`, `modes.part`, and the existing combat resolution in `src/engine/03a_combat_effects_and_upgrade_registry.part`; use established invulnerability semantics and keep protected entities targetable. The live duel enemy currently deliberately has `trainingDummy=false`; preserve that distinction.

Important: C07's existing impact callbacks are gated on actual positive HP removal. Simply setting invulnerability will suppress them. The ally resolver also returns early under invulnerability, before its native flash/reaction. Preserve appropriate normal visible hit feedback and optional C07 impact response for real, valid, positive incoming attacks at the actual protection gate, using presentation-only observations where necessary. Use the real attack source and existing incoming strength/defense information, with a bounded visual-only pulse if needed. Do not fake damage, fabricate hit events, dispatch gameplay effects solely to obtain visuals, invoke damaging logic twice, synthesize attacks on a timer or introduce a new facing-write path. Keep the existing authoritative immunity behavior, including no actual damage-triggered lifesteal or damage-related progression. Do not alter accepted facing ownership or attack tracking to compensate for protected hits. If necessary distinguish protected visual observations from real damage in instrumentation. Never record nominal visual strength as HP removed. Avoid duplicate visual impulses from the protected and ordinary paths.

Update the public `__SMALL_DUEL__` inspection handle to allow explicit protection selections and verification. Keep legacy controls separate and honor their established behavior outside the duel. Reuse existing UI synchronization/reset functions.

### 4. Targeted verification

No broad new stress campaign is required. Run proportionate tests using the actual generated standalone HTML, with existing regression tooling where applicable.

1. Fresh launch: default ON/ON, Impact Off, HP On. Verify visible controls and continued attack cycles from both sides for sustained observation (aim for 30–45 simulation seconds), including all three enemy archetypes and both friendly warbands. Assert exact HP preservation, soldier count/hero state, enemy survival and absence of damage-driven casualty/defeat events on protected sides.
2. Test ON/ON, ON/OFF, OFF/ON, OFF/OFF. Verify independent behavior, including real positive damage/casualties/collapse where applicable on unprotected sides. Confirm live toggling (including mid-attack), no automatic restoration, moving/replaying normally, and choices retained across mode/opponent/formation/mirror resets. Fresh page defaults remain ON/ON.
3. For enabled optional impact response, verify genuine protected contacts on both sides produce the existing visual impulse, one per relevant landed contact, with correct attacker direction and no fake HP debit. Confirm disabled optional impact gives no additional impulse. Verify ordinary attack/cue continuity in the browser and HP-bar toggle independence. Use short actual-playable normal-zoom visual evidence; no extensive new blind video campaign.
4. OFF/OFF must retain baseline C07 combat/presentation for identical fixtures. Re-run relevant C07 A-mode parity and A–E checks; make previous damage/casualty fixtures explicitly OFF/OFF where needed to preserve their original test intent, never weaken assertions. For fixed protection settings verify visual mode/impact/HP switches do not modify authority. Check legacy passive/Archer regressions and standard build isolation. Clearly report any inherited unavailable test versus newly introduced failure.
5. Desktop and narrow mobile browser controls must remain usable. Record browser/renderer and actual tested scope, with no claim of physical-device or live multiplayer verification unless performed.

### 5. Delivery and stop condition

- Produce a uniquely named standalone offline playable at `artifacts/P-VIS-03-P04-C07-A01/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html`.
- Provide evidence and receipt under `evidence/P-VIS-03-P04-C07-A01/`. Include baseline/implementation/delivery commit and tree identities, exact build command, artifact size and SHA-256, independent clean rebuild byte correspondence, browser checks, protection matrix and brief normal-zoom evidence. Report relevant changed files, any limitations and unexpected behavior. Include direct artifact link and a concise owner review route.
- Keep C07 and all accepted/frozen work untouched. No default branch modifications, merging, production adoption, freeze or release. Stop for owner visual comparison after technically verified experimental delivery.
