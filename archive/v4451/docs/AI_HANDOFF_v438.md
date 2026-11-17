# Veilwards v4.38 — AI Development Handoff

Baseline: v4.38 Recovery Kit, audited 2026-11-09. Read this before editing. The designer's current request and latest confirmed decisions take precedence over historical roadmap ideas. **1.0 has a fixed planned roster; Grand Expedition is speculative and outside release requirements.** Continue planned progression/nodes and gameplay stabilization in small changes.

## Start here and establish the truth

1. Read [CURRENT_STATE.md](CURRENT_STATE.md), the **v4.38 opening section**, then [PHASE2_GENERAL_UPGRADES_v438.md](PHASE2_GENERAL_UPGRADES_v438.md).
2. Read [CODEX_AUDIT_v438.md](CODEX_AUDIT_v438.md) for confirmed bugs, test limits, and priorities. None of its proposed code repairs are already implemented.
3. For the affected system, consult the versioned design records below and inspect the actual `src/` implementation. If behavior disagrees with design, report both; do not silently rebalance or “restore” historical behavior.
4. Preserve the supplied ZIP and `RELEASE_MANIFEST_v438.json`; establish a clean working copy/branch before changes. The kit contains no Git history to rely on. If creating a repository, make a baseline commit/tag before editing.

`RECOVERY_HANDOFF.md` starts at **v4.37**; `ARCHITECTURE.md`, `SOURCE_MAP.md`, `KNOWN_RISKS.md`, and the README retain many older “CURRENT” sections. Use them for context, not current version/count/line numbers. Current facts: **10 parts, 200 tests, protocol 438, wire 10, run checkpoint schema 2, 19×15 map**. UI labels still contain 4.37 and solo 4.36; hashes/protocol identify this baseline.

Useful existing contracts:

| Change area | Read before changing |
| --- | --- |
| Combat classification, Kael, Backup, extra spin | [UPGRADE_FRAMEWORK_PHASE1.md](UPGRADE_FRAMEWORK_PHASE1.md), [GENERAL_UPGRADES_CONFIRMED_RULES.md](GENERAL_UPGRADES_CONFIRMED_RULES.md), [PHASE2_APPROVED_DECISIONS.md](PHASE2_APPROVED_DECISIONS.md). Apply later overrides. |
| Wide Slash geometry / ripple | [PHASE2_PLAYTEST_FIXES_v428.md](PHASE2_PLAYTEST_FIXES_v428.md), then [PHASE2_KEYFRAME_TIMING_v430.md](PHASE2_KEYFRAME_TIMING_v430.md). These supersede old arc/forward-lane/60%-cycle instructions. |
| Reward / shop | [PHASE2B_CONFIRMED_DECISIONS_v431.md](PHASE2B_CONFIRMED_DECISIONS_v431.md), [PHASE2C_THREE_CARD_SHOP_v432.md](PHASE2C_THREE_CARD_SHOP_v432.md). |
| Current upgrade batches | [PHASE2_GENERAL_UPGRADES_v434.md](PHASE2_GENERAL_UPGRADES_v434.md), then v4.38 above; v4.38 supersedes v4.36 Bran/banner behavior. |
| Run / roster / Training | [RUN_CONTROLLER.md](RUN_CONTROLLER.md), [ROSTER_SELECTION.md](ROSTER_SELECTION.md), [TRAINING_GROUND.md](TRAINING_GROUND.md), [PHASE2_TRAINING_LOG_v435.md](PHASE2_TRAINING_LOG_v435.md). Some older controls/shop/figure-count paragraphs are superseded; check source. |
| AI / performance | [AI_AND_PERFORMANCE_v433.md](AI_AND_PERFORMANCE_v433.md), [DEFERRED_PERFORMANCE_BACKLOG.md](DEFERRED_PERFORMANCE_BACKLOG.md). Prior freeze root cause remains unproven; optimization is deliberately staged. |

The external “Veilwards datapool” is referenced by decisions but absent from the kit. Do not invent its remaining planned mechanics.

## Architecture and code navigation

`build.py` sorts `src/engine/*.part` and concatenates them into **one module with one IIFE/shared lexical scope**. Parts are not independently importable modules. The first contains the Three.js import/opening closure; the last boots and closes it. Respect top-level initialization and registration order. Search symbols with `rg -n 'functionName' src/engine`; ignore historical generated line maps.

All engine filenames below are under `src/engine/`:

| Order / file | What belongs here / entry points |
| --- | --- |
| `01_scene_assets_and_unit_meshes.part` | Three.js setup, geometry/material caches, mesh pools, selected-outline pass; `draw`, `paintedUnitGeometry`, `renderSelectedOutline`. |
| `02_terrain_state_draft_and_shop.part` | World/grid, specs, state/net objects, stable roster/capacity, recruitment/draft, wave plan, shop transactions; `makeState`, `recruit`, `beginWave`, `enterShop`, `processShop`. |
| `03_pathfinding_ai_and_combat.part` | BFS/marching, AI, commands, cast state, damage sources, combat loop; `pf`, `stepMarchRoute`, `aiTacticalThink`, `skill`, `action`, `applyAction`, `update`. |
| `03a_combat_effects_and_upgrade_registry.part` | Action/event types, bounded passive dispatch, rank eligibility/claims, twelve active general upgrades; `beginCombatAction`, `resolveCombatEnemyHit`, `registeredCombatEffect`, `registerUpgradeDefinition`. |
| `04_world_camera_and_rendering.part` | Camera/projection, terrain/figures, formation offsets, selection, VFX/routes; `formationMemberOffset`, `drawSquad`, `render`. **Formation helpers are also used by combat reach checks.** |
| `05_ui_input_and_screen_flow.part` | Cards, selection, PC/touch gestures/hotkeys, reward calculations/confirmations, local shop transactions, screen flow; `commandAt`, `rewardNumericRows`, `renderFlow`. |
| `06_multiplayer_transport_and_sync.part` | Protocol/app ID, transport callbacks, wire columns, snapshot hydration/prediction, join/leave; `configureActions`, `packState`, `useGuestState`, `updateGuestPresentation`, `leaveLocal`. |
| `07_run_controller_and_encounters.part` | Encounter/objective registry, itinerary, persistent field allowlist, checkpoint/transition/reward gates; `captureRunCheckpoint`, `beginNextRunEncounter`. |
| `07b_training_ground.part` | Local sandbox spawning, resets, upgrade grants, log and Patrol Scout; `startTrainingGround`, `resetTrainingCombatTest`. |
| `08_game_loop_and_boot.part` | Frame scheduling, host/guest dispatch, HUD/snapshot cadence, diagnostics/dev hooks and boot. Must remain last. |

UI structure is `src/index.template.html`; styling is `src/styles.css`. `src/p2p_transport.mjs` exports pinned Trystero 0.26.0; Three.js 0.180.0 loads from jsDelivr even in Solo. Playable builds need those external dependencies; “single HTML” does not mean fully offline.

`state` is authoritative simulation/run data on solo/host and a replaced presentation snapshot on guests. `net` owns transport/session/prediction. Camera, selection, `localMoveTargets`, and pending UI confirmations are viewer-local. Do not retain a squad/state object reference across reset, checkpoint restoration, or guest hydration.

## Build and validate the baseline

Requirements: Python 3 standard library and Node.js; the regression suite needs no npm install. Audit environment: Python 3.12.14, Node 24.22.1. Run from the kit root. Preserve an untouched copy of `dist/` and the original manifest before rebuilding a working copy.

```sh
node --test tools/regression.test.mjs
python build.py
python tools/verify.py
```

On Node 24, the last command can fail only because its parser expects TAP. This tested POSIX workaround makes the existing verifier pass:

```sh
NODE_OPTIONS=--test-reporter=tap python tools/verify.py
```

PowerShell equivalent: set `$env:NODE_OPTIONS = '--test-reporter=tap'` before running `python tools/verify.py`; restore the prior value afterward. Do not use `python -O`, which disables the verifier's assertions. The old `--baseline` argument is not implemented by this version.

Expected baseline: **200 pass, 0 fail**, current/rollback checksum and syntax checks pass. A clean disposable rebuild should match all five supplied `dist/` files exactly:

- `Veilwards_v438_Solo.html`: direct standalone Solo release.
- `Veilwards_v438_Itch_Multiplayer.zip`: multiplayer release; ZIP root contains exactly `index.html`, `game3d.mjs`, `p2p_transport.mjs`.
- The three unpacked multiplayer files above also exist in `dist/`.

For browser testing, serve the working `dist/`, for example `python -m http.server 8000 --directory dist`, then open `http://localhost:8000/` and the Solo HTML URL. Also verify the direct Solo-file distribution and itch.io iframe behavior on target browsers before release. Browser boot does not establish live multiplayer correctness.

`verify.py` checks fixed released bytes, **not a source-to-output rebuild comparison**. After intentional changes, the v438 manifest must remain the old baseline; changed candidate outputs should fail its old hashes. Test/build the candidate separately, compare it with its staged source, inspect intended differences, and create a correctly versioned candidate manifest only after validation. Do not redefine the v438 baseline to hide a mismatch.

**Do not blindly run `tools/package_release.py` or `tools/create_manifest_v437.py`:** both are stale v437 helpers, with wrong names/schema/layout assumptions for this kit. Plan/review a correct next-release staging procedure before using them.

## Invariants to preserve

### Identity, ownership, and authority

- `state.squads[id]` is the identity lookup: never sort/splice/renumber this array for display. Retire in place. Regiment `groupId` links Alpha/Bravo; primary costs one capacity, Bravo zero.
- Four capacity points per player; Lone costs two, then three/four after promotion. Each deployment still has one keyboard number. Use capacity functions for eligibility and `deploymentRoster` for display, following the roster document.
- Solo/host alone resolves combat, RNG, spending and progression. Guests command owned squads and predict movement **visually**, never resolve damage. Authenticate `peerId → owner`; never trust packet-supplied ownership.
- App ID `io.itch.veilwards.p2p.v438`, protocol 438, wire 10. Wire keys are positional: additions/reordering require a compatibility decision and both-side tests. Keep checkpoints, logs, camera and local intents out of packets. No mixed-version guarantee exists.
- Routes truncate to two wire waypoints; owner-only display reconstructs the rest. Raw offers/ranks are broadcast: reward privacy is UI privacy, not secrecy against custom peers.

### Combat and upgrades

- One basic action advances Main once, regardless of hits/targets. Skills and Secondary attacks/heals do not. Preserve parent/root IDs, ordinary cooldowns, depth 3, root budget 32, handler locks, and bounded logs; do not bypass the framework recursively.
- Ranks are player-wide and apply to matching future recruits. Campaign eligibility requires living matching units/unlocked skills and excludes max ranks. Training can grant ranks before deployment without bypassing campaign claims.
- Kael is the spear lancer: five-second readiness, next normal Main, furthest eligible spear-range target, same-owner participants. Preserve lethal-hit consumption, no-allies readiness, and delayed ranged follow-ups; consult confirmed rules for reach details.
- Lone basics are single-target. Wide Slash hits three transverse cells one row ahead. Q/E are manual with windup/whiff/queue and movement-resume rules; bonus Whirlwind is one Secondary spin. Preserve v4.30 ripple timing.
- Wren's fifth Main replaces the basic. Inspired third-attack counters and Veterancy targets are independent per detachment. Preserve killing-blow/distinct-target behavior and combination ordering.
- Basic power and `phase2SurvivingPower` differ in casualty scaling. Characterize both before extraction. Lone Damage Training applies once at final resolution; never alter numbers merely to share a helper.
- Preserve exact v438 regeneration, Mira nominal-power healing, 3×3 Bran/banner slow rules and strongest-slow precedence from its authoritative document. Bran no longer roots.
- Compression is cosmetic, never logical terrain deformation. Ordinary bow visuals do not universally delay damage; coordinated ranged arrows do. Preserve source-specific hit timing.

### Lifecycle and progression

- Two encounters × three waves, same 19×15 map; second raises enemy counts. `mapId` does not load a world and the run seed does not control all RNG.
- +3 supplies each wave. Odd encounter final wave: independent rewards → shop; even encounter skips that draft. Transactions revoke Ready; all active players Ready, then host slot zero explicitly Starts.
- Three unique recruitment/promotion offers, single-use per roll; no guaranteed Mira or paid stat upgrade. Preserve roll validation, prices, discounted reroll, one consolation supply/wave, and confirmation-before-spending.
- Checkpoint schema 2 preserves allowlisted roster/HP/casualties and wallet/ranks/reward state; no revival. Paths, casts, FX, cooldowns and crystal state are transient. New fields need explicit lifetime, migration and replication decisions.
- Training: `training=true`, `phase='combat'`, solo, `run=null`; flat world, no crystal healing, waves, shop/rewards, objectives or P2P spawning. Preserve caps/local controls. Patrol is a lab fixture.
- No durable save, reload recovery, secure reconnect or host migration. Departed slots/offers are reserved, but armies are not fully parked and owners cannot securely reclaim them.

## Safe implementation workflow

1. State acceptance behavior, authoritative decision, affected systems and protected invariants. Resolve missing design choices without expanding scope.
2. Trace mutator/consumers, UI, wire/hydration, checkpoint, AI, Training and cleanup. Classify every new field's owner and lifetime: action, wave, encounter, run, session or viewer.
3. Add meaningful behavioral coverage; preserve baseline outputs/rounding. The 185 behavior/mixed and 15 source-only tests do not substitute for integration evidence.
4. Change one domain. For upgrades, coordinate 03a definitions/effects, 03 execution, 05 descriptions, 07b/template lab controls, and persistence/network consumers. General rewards are not paid shop upgrades.
5. Put nodes/progression in 07 with explicit persistence and host-validated decisions. Distinct maps require terrain/path/spawn/camera/resource/network contracts, not just new `mapId` strings.
6. Run focused/full tests, both builds and relevant browser/device checks. Inspect the diff for unrelated changes, then record version, evidence and unresolved limits. Preserve rollback; separate refactor, balance, protocol and renderer work.

## Known pitfalls awaiting separate fixes

The audit documents these **unfixed baseline defects** with source lines and reproductions:

- Training Clear all retains delayed Secondary arrows and recycles enemy IDs; an old arrow can hit a newly spawned dummy. Reset Combat Test clears those arrows correctly. Treat log comparisons immediately after Clear all cautiously until repaired.
- A custom peer can send an inherited formation key such as `__proto__`, passing the current truthiness check and creating NaN combat values. Validate an explicit enum; this is not a normal-button failure.
- Negative guest movement acknowledgment clears prediction but retains local intent, allowing a rejected route to remain visible.
- Reward summaries parse strings as damage and can label Mira target counts as damage. Some acquired-rank summaries use next-rank figures. Do not trust those labels as combat ground truth.
- The reported all-friendly-AI freeze has protective code/tests, but no proven root cause or physical-device confirmation. Do not declare it resolved because the suite passes.

Presentation helpers are not entirely independent: formation offsets participate in Kael reach eligibility. Stale `aiNextThink` and other deadlines must be rearmed when encounter time resets. Avoid careless field additions or retained references during checkpoint/guest replacement.

Performance work follows the agreed sequence: finish non-Ascension systems, perform the measured optimization pass, then Ascension. Prior reports show shadows are costly; this audit did not benchmark devices. Optimize early only for a demonstrated playability/testing blocker.

## Mandatory validation checklist

- [ ] Clean baseline/rollback retained; changed files match the authorized scope.
- [ ] Focused behavioral test passes; all existing regression behaviors pass. Record pass/fail/skip counts and runtime versions; update candidate expected count only when tests intentionally change.
- [ ] Both formats build from the same source; candidate outputs correspond to that source; multiplayer ZIP root entries/content match the staged files; JS syntax passes.
- [ ] Baseline artifacts and manifest still verify separately, including the untouched v4.37 rollback. Candidate manifest/versioning is reviewed, not used to conceal failures.
- [ ] Real browser boot and affected DOM/input flows work in both entry points. Training → menu → normal run restores correct terrain/lifecycle. Distinguish debug-forced transitions from a full playthrough.
- [ ] Combat changes cover Main/Secondary counters, ranks, casualty/formation/aura math, lethal targets, delayed work, owner isolation, and Training parity.
- [ ] Progression/state changes cover three-wave reward/shop/Ready/host Start, checkpoint preservation/transient reset, even-encounter behavior, companions, win/loss, and new-run reset.
- [ ] Network changes exercise actual host callbacks and guest hydration/presentation, foreign-owner rejection, stale/rejected commands, joins/departures and compatibility. Conduct a live host/guest session; test four players and PC/Android where affected.
- [ ] UI/control/render changes receive physical Android landscape/portrait and PC checks; performance claims include representative device/browser/scene/shadow settings and sustained measurements.
- [ ] Handoff lists exactly what ran, what failed, any workaround, and what remains untested. Never label HTML/CSS previews as gameplay screenshots or Node tests as device/WebRTC certification.

Mark inapplicable items with a reason. If a required environment/device is unavailable, leave the relevant result explicitly unverified; it is not a pass.

## Preserve the release and recover safely

Keep the original uploaded recovery ZIP and a clean v438 source/release snapshot outside active build output. Current immediate rollback files are directly in `rollback/v4.37/`: `Veilwards_Recovery_Kit_v437.zip`, `Veilwards_v437_Solo.html`, and `Veilwards_v437_Itch_Multiplayer.zip`; their checksums are in the v438 manifest. Older `archive/` examples are historical, not this kit's directory layout.

On a failed change, save its diff and reproduction, then revert only that change on the working branch or extract a clean copy into a new directory. Do not overlay random old source fragments onto a newer wire schema. Re-run baseline tests/build comparisons; keep all multiplayer participants on the same restored release. A source/build rollback cannot recover an in-progress run after page reload.

The audit created only `CODEX_AUDIT_v438.md` and this handoff as deliverables. It did not repair gameplay, alter protocols, or regenerate the released kit. Future assistants must implement proposed fixes explicitly and validate them before claiming completion.
