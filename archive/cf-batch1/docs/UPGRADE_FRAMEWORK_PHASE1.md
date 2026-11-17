# Veilwards — General Upgrade Framework (Phase 1, v4.24)

## Status / scope

Implemented: combat action -> hit -> damage/heal event boundaries, a bounded event log, guarded trigger-dispatch extension point, player-owned general upgrade registry, skill and archetype eligibility, max level / repeatability, random nonduplicated offerings, single-use host-validated claims, checkpoint and multiplayer state fields.

**Not implemented or activated yet:** Additional Whirlwind spin, Kael's coordinated attack, Archer Backup, the general upgrade reward UI, Training Ground upgrade controls/log UI, Ascension, Guild, Hope of the World, new currency/balance, disconnect/rejoin behavior. All three prototype registry entries have `enabled:false`. Existing combat/shop remain playable as in v4.23.

No new balancing numbers have been introduced into live combat. The original shop's `upgrade` action remains untouched; removing that legacy stat-increase purchase belongs in a coordinated economy/UI migration, not a hidden Phase 1 rewrite.

## Engine source seams

- `src/engine/03_pathfinding_ai_and_combat.part`: legacy attack decisions and skill logic. Each active basic attack now creates exactly one `main` action. Hits and applied damage become separate events, even for multi-target attacks. Existing legacy bonus damage (`double`, `pierce`) is marked `secondary`. Enemy attacks also record `enemy` actions. `hurt()` remains the original damage/FX/defeat function; no combat figures were changed.
- `src/engine/03a_combat_effects_and_upgrade_registry.part`: new isolated reusable registry and combat effects module, concatenated after combat and before rendering.
- `src/engine/02_terrain_state_draft_and_shop.part`: initialize `upgradeLevels` and `upgradeOffers`; neither is used by the original wave/shop progression yet.
- `src/engine/07_run_controller_and_encounters.part`: deep-copy player-owned upgrade ranks in checkpoint; restore them for the next encounter. The schema remains backward-compatible (absent `upgradeLevels` means `{}`).
- `src/engine/06_multiplayer_transport_and_sync.part`: host snapshots carry `upgradeLevels` and pending `upgradeOffers` as optional fields under existing wire version 6, without changing squad wire records. Combat logs are never sent to clients. Gameplay stays host-authoritative.
- `tools/regression.test.mjs`: existing full isolated suite plus Phase 1 tests.

## Attack-event contract

- `beginCombatAction(attacker,kind,{source,parent})` returns an action with unique action ID, root ID, parent action ID, depth, owner, actor ID, source and hit count. Kinds: `main`, `secondary`, `skill`, `enemy`.
- A `main` action means *one basic attack action* and increments `mainActionCount` by exactly one, regardless of the number of targets or hits. Basic attacks that have been performed count even if a future projectile misses.
- `skill` includes offensive skill casts, which **do not** advance Main Attack counters. Although the user informally called the first Whirlwind spin "Main", they later confirmed that skills do not count for every-third-Main-Attack upgrades. Phase 2 can label the first spin `skill` and its bonus spin `secondary` without counter confusion.
- `secondary` actions do not trigger other upgrade effects by default. An effect must explicitly opt into secondary events and include that kind in its `kinds` array; cyclic effects are additionally guarded by same-root re-entrancy locks, a depth limit and a per-root event budget.
- `resolveCombatEnemyHit(action,target,amount)` emits `hit` and `damage`; one attack may generate multiple hits/damage instances.
- `resolveCombatAllyHit` handles enemy damage to squads, retaining original soldier-loss/react behavior.
- `recordCombatHeal` logs healing from the skill path. General periodic heal / beacon tick can be routed through the log when the debug UI is introduced; no new UI is installed in Phase 1.
- Damage and hit effects resolve on the **authoritative host**; guests do not simulate their own damage.

## Upgrade registry contract

- `registerUpgradeDefinition({id,archetype,unitType?,skillId?,maxLevel,enabled?})`: registers unique stable IDs; `enabled:true` makes the entry eligible for drafts; default false prevents incomplete mechanics appearing in play. `repeatable` is true when `maxLevel > 1`.
- Archetype IDs: `lone` = Lone Hero, `hero` = Party/Warband, `regiment` = Q/E Regiment pair.
- `eligibleForUpgrade(owner,def)`: owner must have an alive, non-retired unit of the archetype and optional unit type, with required skill already unlocked.
- `unlockedSkillIds` for Lone Heroes: `wide-slash`, `whirlwind`, `champion-whirl`, `legendfall`, unlocked by occupied capacity. This is the **approved future skill identity**, not a claim that the v4.23 skill animation/names have already been migrated.
- Levels are `state.upgradeLevels[owner][upgradeId]`, **player-wide** across all eligible current and future units, including both Regiment detachments. Never assign the upgrade level to individual unit records.
- `rollGeneralUpgradeOffers(owner,count=3,rng)`: picks distinct upgrades among eligible, not-maxed IDs. A pool shortage fills with single-coin fallbacks; an empty pool collapses to one coin offer. Count is a parameter to accommodate future four-choice mechanics. Repeatable upgrades stay in future pools until maxed.
- `prepareGeneralUpgradeOffer` stores the host-generated choices. `chooseGeneralUpgradeOffer` accepts only a currently offered ID, rechecks eligibility/cap and makes the offer single-use; a disconnected or guest client cannot authoritatively claim a reward.
- Phase 1 shares the current `wallet` store with the dormant coin fallback, which is not UI-enabled. Future currency changes require an explicit separate decision, not a hidden migration.
- `gainGeneralUpgrade` adds one rank; `resetGeneralUpgrades` works in local Training Ground only. The Phase 2 controls will call these methods; no public UI exists yet.
- `registeredCombatEffect(id,{event,kinds?,allowSecondary?,upgradeId?,handle})` is the reusable hook for effect implementations. A handler is never executed without its matching player-owned upgrade rank if `upgradeId` is set.

## First Phase 2 content (NOT present in this build)

1. **Hero: Additional Whirlwind Spin.** Only one additional spin from the general pool; extra spins beyond that are reserved for Ascension. Each spin deals full base spin damage. Extra spin is Secondary and checks current targets when it executes. A skill cast does not increment basic Main Attack counters.
2. **Warband: Kael's Coordinated Attack (spear, NOT arrow).** Separate five-second timer per Kael; when ready, Kael's next normal Main Attack selects the **furthest eligible enemy within his normal two-tile spear range**. Kael strikes normally (no extra attack); **only after his spear hit is resolved against a living target** do that owner's eligible allies within 9 tiles, whose regular attack range reaches that same target, perform one immediate Secondary basic attack at 20% of **combined surviving squad damage**. Warbands count once, Regiment detachments Q/E count once each. No normal cooldown resets. Multiple Kaels can participate in one another's coordination but Secondary attacks cannot activate coordination. If Kael's spear hit kills the target, the five-second timer is consumed without coordinated attacks. If no allies are eligible on hit, ready remains set. No cross-player coordination. Only participating *ranged allies* have traveling arrows; Kael does not.
3. **Regiment: Archer Backup.** Each melee regiment detachment replaces one **rear** melee model with one archer (still five soldiers). Independent regular-archer range, attack speed and move-and-fire. Archer chooses the nearest target in range other than the melee target, falling back to melee target if none else exists. Secondary at 50% regiment damage. Archer is last survivor and loses its function on death until healing restores the model. If lone archer survives, melee attacks disabled. Kael coordination triggers only the melee Secondary Attack, not archer backup.

## Browser / multiplayer testing checklist (Phase 2)

- Windows desktop Chrome/Edge: combat, train/untrain, keyboard `1`–`4`, Q/E regiment, scene movement, skill dock, event filters.
- Android Chrome (real device): touch deploy and camera pan/pinch/rotation, training controls, visual performance, effects and moving projectiles.
- WebRTC with host and at least one guest, ideally up to 4: selection/draft, state replication, simultaneous Kaels, both halves of regiments and guests joining/leaving.
- Validate rapid effects, ranged projectile delay, staggered target deaths, maxed upgrade fallback, late recruits, odd/even stage reward, checkpoint restoration and saved upgrades on reconnect.
- A desktop/mobile browser **menu screenshot alone is not a combat validation**; Phase 2 still needs real game capture and human hardware checks.

## Change-safety restrictions

Don't alter pathfinding, march acceleration, stances, camera/touch handlers, Three.js meshes or the network transport. Keep the previous playable release intact in the recovery kit. If source sections are moved, keep the global single-scope concatenation contract (`build.py`) and existing tests. Do not implement Ascension, Guild, Hope of the World or the full general upgrade library before the Phase 2 review checkpoint.
