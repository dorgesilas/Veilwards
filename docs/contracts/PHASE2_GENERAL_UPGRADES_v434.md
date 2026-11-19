# Veilwards v4.34 — Phase 2 general-upgrade expansion

Date: 2026-11-07. Baseline v4.33, no rendering-performance refactor or Ascension changes.

## Scope

Three new player-owned **general roguelite upgrades** are active in the Training Ground and odd-stage free reward draft. All general upgrade rules from v4.31 remain: 3 eligible choices when available, nonduplicated, at most max rank, one claim per player, no secondary recursion; missing entries become +1 supply. All current and later-recruited matching squads inherit the owner's ranks.

1. **Lone Hero — Damage Training** (`lone-damage-training`), five ranks. Each rank adds 10% of the damage dealt by the Lone Hero, total +50% max; applies at final enemy hit resolution (basic, manual damaging skills, Secondary damage), only once. Does not scale the stored squad attack-power field or another owner's damage.
2. **Wren — Piercing Strike** (`wren-piercing-strike`), one rank. Every fifth MAIN attack from an Archer Hero Warband is REPLACED by one piercing shot; the attack still increments Main counters exactly once. Direction passes through the current enemy target, extending to 5 tiles from Wren. Every eligible enemy within the line receives the FULL 70% of **existing** `phase2SurvivingPower(s)` evaluated once at the attack. This already includes casualties and formation/aura; never multiply again by soldier count. Does not add a sixth attack or Secondary action. One piercing visual passes to the line endpoint; conventional bow strikes remain unchanged.
3. **Regiments — Inspired Strike** (`regiment-inspired-strike`), four ranks. Alpha and Bravo use their independent Main Attack action counters; on the third and every third main attack, a Secondary hit deals 10%/20%/30%/40% of `phase2SurvivingPower(s)` for the *triggering detachment*. Centered on the struck enemy's rounded tile, its **5-tile cross is center (the original Main hit) + all FOUR cardinal neighbors (Secondary splash)**, no diagonals. The center is NOT hit a second time by the splash. If the primary main attack kills that enemy, the splash still occurs at its final position; dead enemies are not damaged again. One secondary attack action per trigger for all targets; can never recurse/advance Main counters. Cosmetic cross effects and a short strike cue are produced, but they do not change terrain.

### Explicit design decisions

- 58B,59A,60A: General upgrades first; use datapool; small batches.
- 61D,62B,63B: One upgrade each Lone Hero, Wren, Regiments; proper mechanics; Training + normal progression together.
- 64A: additive Lone +10% ranks.
- 65A revised: one combined Wren strike using already casualty-scaled effective Warband power.
- 66A: Regiment Alpha/Bravo counters separate.
- 67B: Wren's fifth attack replaced (not bonus); 68A through current target; 69A Inspired centered on struck enemy.
- 70A: Wren counts as Main action; 71A full damage per pierced enemy; 72B and later clarification: one center impact plus four adjacent cardinal splash tiles, **NOT center+3**.
- 73A: Lone training applies to all damaging actions; 74A: Inspired bases damage on current detachment surviving power; 75A: killing blow still triggers cross.

### Known boundaries and QA

- Combat, upgrades and reward claims are host authoritative; all participants must run protocol **434**, room app ID version **v434**.
- Automated **174/174** source-based tests passed. Includes combat behavior, full footprint, combined casualty scaling, rank caps, Main/Secondary counters, Training/normal UI entries and earlier v4.33 regressions.
- Real Three.js/CDN/WebGL, Android input/performance and four-player WebRTC still require physical-device playtests. Previews are production HTML/CSS with fixture data, NOT actual WebGL captures or benchmark results.
- Existing deferred rendering/shadow optimization remains deferred until after all non-Ascension systems. Ascension remains later.

### Suggested playtest

1. Training Ground: Spawn Wren Warband, place several invincible dummies in a row; trigger five attacks. Verify one piercing line and full damage on every model hit, less damage after casualties.
2. Regiment Q/E: Test third attacks separately, including one enemy on each of four neighboring cardinal tiles and an untouched diagonal dummy. Defeat center target on third hit to verify remaining splash.
3. Lone Hero: Compare basic, Wide Slash, Whirlwind and extra spin at ranks 0/1/5, including owner-specific ranks in multiplayer.
4. Clear an odd-numbered stage and confirm all three enter the reward pool without duplicates and preserve ranks after recruitment / stage transition.
