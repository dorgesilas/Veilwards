## v4.31 additive Phase 2B checkpoint migration

New in-memory `RUN_SCHEMA_VERSION=2` checkpoint carries `upgradeOffers` and `rewardDone` with `upgradeLevels`. The roster restore helper still accepts older schema-1 checkpoints, and missing new fields default safely. The ordinary between-wave `shop` flow persists; the final wave of an odd-numbered *encounter* now opens a reward overlay before its shop. A host's explicit Start button calls `finishRunEncounter` then begins the following encounter. Existing run is still two encounters on one map; no disk save or true reconnect.

## v4.31 additive Phase 2B checkpoint migration

New in-memory `RUN_SCHEMA_VERSION=2` checkpoint carries `upgradeOffers` and `rewardDone` with `upgradeLevels`. The roster restore helper still accepts older schema-1 checkpoints, and missing new fields default safely. The ordinary between-wave `shop` flow persists; the final wave of an odd-numbered *encounter* now opens a reward overlay before its shop. A host's explicit Start button calls `finishRunEncounter` then begins the following encounter. Existing run is still two encounters on one map; no disk save or true reconnect.

# Veilwards Run Controller v1 — v4.14 extension contract

**Read this document before adding campaign nodes, escort stages, siege objectives, saves, or run voting.** This is an *in-memory two-encounter prototype*, not a finished roguelite campaign or permanent save/load. The existing tactical combat remains one scene.

## Boundaries and ownership

- Source: `src/engine/07_run_controller_and_encounters.part`, concatenated into the existing build-time shared scope. `08_game_loop_and_boot.part` is now the final boot part; **eight parts are compiled** by `build.py` into the same original-scope `game3d.mjs`.
- `state.run` is the run lifecycle and checkpoint container. It is created by `startDraft()` via `createRun(owners)`. It has `schema`, `id`, `seed` (reserved, not yet used to make RNG deterministic), `itinerary`, `encounterIndex`, `status`, `completed`, `checkpoint`, `owners`, `flags`.
- `state.squads`, `state.wallet`, `state.enemies`, `state.beacon`, `state.time`, `state.wave`, `state.effects`, `state.queue`, and `state.strikes` remain **authoritative live encounter state on the host**. Do not mutate `run.checkpoint` during combat.
- A checkpoint exists **only** at the end of an encounter. It snapshots persistent squad fields and supplies. `beginNextRunEncounter()` reconstructs fresh encounter entities from it, clears the run checkpoint, resets ephemeral state, and calls `beginWave()`.
- Guest packets (`packState`) contain `publicRunState(run)` metadata and **never send the authoritative checkpoint**. Guests display intermission and send `playerAction({type:'continue'})` to the host, which uses `readyNextRunEncounter(owner)`.
- Session reset (`reset()` or `startDraft()`) starts a new in-memory run. **Closing the tab loses the run.** There is not yet a save-file format, storage, host migration or reconnect.

## v1 lifecycle and actual playable proof

`menu -> draft -> combat waves 1–3 -> shop after each wave -> (after wave 3 ready) finishRunEncounter() -> intermission -> (all active humans ready) beginNextRunEncounter() -> combat waves 1–3 -> final shop -> results`.

Default itinerary:

1. `outpost-07`: Current 19×15 handcrafted stage, crystal defense, 3 waves, normal enemy count.
2. `outpost-07-return`: **Same map**, fresh enemies/crystal, 3 waves, 15% more enemies (rounded per wave), same fundamental objective. No new visual stage has been created.

The first encounter is deliberately behavior-identical to v4.13 until its final shop. AI companions are marked ready automatically at the intermission. Actual multiplayer host+guest stage handoff still requires a live WebRTC playtest.

## Data interfaces to extend

`ENCOUNTER_REGISTRY[id]` is immutable stage descriptor data with `{id,name,mapId,objective,waves,threat,beaconHp}`. `DEFAULT_RUN_ITINERARY` contains the initial path; **replace/add IDs to an itinerary** for an eventual node map or voting outcome, rather than wiring route choices into `update()`.

`ENCOUNTER_OBJECTIVES[objectiveId]` defines `{failed(state),waveClear(state)}`; the combat loop now calls `encounterFailed()` and `encounterWaveCleared()` instead of hardcoding beacon logic. To add escort or siege, add a new objective handler with explicit condition and corresponding renderer/map/AI behavior. A new objective is **not** supported simply by changing its string in the registry.

`captureRunCheckpoint(state)` returns `{schema,squads,wallet,nextId}`. `PERSISTENT_SQUAD_FIELDS` is the reviewed allowlist—identity, owner, regiment pair mapping, alive/retired, HP, max HP, soldiers, unit stats, level, mutation, etc. **Not included:** movement routes, velocity, attack/skill cooldowns, stance transitions, FX, enemies or crystal HP. The checkpoint format is versioned; any additions or migrations must update `RUN_SCHEMA_VERSION` and tests.

`restoreRosterForEncounter(checkpoint,activeOwners)` reconstructs squad runtime defaults, preserves stable `id` and `groupId`, and assigns unblocked, nonoverlapping tiles. It keeps fallen squads fallen; no automatic resurrection. It currently uses a fixed Outpost 07 grid. **This spatial placement must become map-provided before adding a second map layout.**

`beginNextRunEncounter()` is the transition hook. Future stages must make map geometry/pathfinding/spawns swap safely before `beginWave()` and include enough authoritative map identity in the guest snapshot. The present `mapId` is descriptive only: the two encounters intentionally use the same map.

`run.flags` and `seed` are reserved, not yet used. `ENCOUNTER_REGISTRY` currently supports stages with **1–3** waves using existing `SOLO_WAVE_COUNTS`; add proper wave tables/scaling before supporting more. New node types can be UI-only events by a future dispatcher, but should **not** masquerade as a combat stage entry.

## Rules for future work

1. No duplicated solo/multiplayer gameplay sources. All features compile from the same `src/engine` parts.
2. Never change `groupId`, `id`, or owner mapping casually—regiments are two independent detachments sharing one deployment slot. Preserve ID stability across transitions.
3. New long-lived resources, relics, deck choices, and party traits belong in the checkpoint schema, *not* in temporary combat fields. Add migration tests before making a save format.
4. Host owns stage progression, results, and votes. Guests send commands, host validates owner/phase and broadcasts run metadata. Add timeouts/dropout votes when introducing live voting.
5. Avoid a complete wipe of `state` between encounters without restoring all persistent fields; conversely, don't carry old enemy routes/effects/attack clocks forward.
6. Update `docs/DECISIONS.md`, `docs/CHANGELOG.md`, `docs/QA_CHECKLIST.md`, manifest and protocol/wire versions on semantic changes.
7. Keep the static original v4.4 archival baseline and immediately preceding v4.13 source. Avoid nested recovery archives.

## Current limitations and high-priority QA

- Stage world is still one globally allocated height map; moving to generated maps needs a `WorldDescriptor`/map factory boundary and host-synced seed/tile data.
- The v1 checkpoint is intentionally **in-memory** and not persisted across reloads or reconnects.
- Fallen troops keep their `alive=false` state between encounters. The between-wave shop can restore HP but does not revive defeated squads. Verify this is an intentional design decision during balance work.
- Completed encounter snapshots contain outcome, defeat count, beacon HP and elapsed time; the current simple results UI is not a full profile/progression report.
- The current solo companion bot readiness is automatic; multiplayer votes/timeout/tie-break are future work.
- Manual real-browser checks: clear all three first waves, spend supplies, continue, verify same rosters and upgraded stats on the second stage. Repeat with two mobile/desktop peers, drop one peer at intermission, and verify host authority. Test all selections and 5-figure regiment bodies at different zoom.
- Automated v4.14: **58 tests** at release, including explicit checkpoint boundaries, party persistence, metadata privacy, two-stage success/failure, new-run isolation, regiment body count.
