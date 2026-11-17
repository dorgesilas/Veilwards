# Veilwards v4.36 — Phase 2 Battlefield Control Batch

Baseline: v4.35. Date: 2026-11-07. Scope: three general upgrades from the **Core gameplay** datapool, no Ascension, rendering optimization, unit-cap reduction or advanced RTS targeting controls.

## Confirmed interview decisions

- **76C / 77A / 78A**: tactical battlefield-control upgrades next; use automatic targeting until advanced RTS controls exist; subtle battlefield indications plus Training Ground combat-log entries.
- **79A / 82A**: Lone Hero movement +10% during normal walking/marching, *single rank*. Does not speed up attacks, skill animation, windups or special movement.
- **80A / 83B**: Bran's Blocking Presence immobilizes the first **three** eligible enemies entering a three-tile radius. Enemies retain their ability to attack or use skills. Targets remain fixed, never automatically exchanged for nearer units; slots open when locked enemies leave radius, die or Bran loses the upgrade/is defeated.
- **81A / 84A**: melee Regiment's Intimidating Banner slows enemies within **two tiles** of **each** Q/E detachment to **50%** normal march speed. Overlapping banner auras do **not** stack their strength.
- All three upgrades remain player-owned and apply to future eligible recruits in campaign play; their max rank is one. Normal odd-encounter rewards and Training Ground include them. Reward eligibility follows unit roster; Training Ground controls can pre-allocate upgrades before recruiting.

## Implementation and source points

- `lone-movement-training` in `02_terrain_state_draft_and_shop.part`: `marchMaxSpeed(s)` applies ×1.10 only to `archetype==='lone'`. The unit's permanent `speed`, `rate`, `damage` and ability animation rates are untouched.
- `bran-blocking-presence` in `03a_combat_effects_and_upgrade_registry.part`: `phase2UpdateBattlefieldControl()` keeps `bran.branHeldIds` while eligible and fills only **empty slots** in the order enemies joined the encounter array. It does not sort by distance or continually retarget. It intentionally checks entry and eligibility on a **0.2 second** interval, not 60 times a second. The enemy movement phase checks the resulting `blockedByBran` flag on every simulation step. Enemy routes are retained; normal attack/ability logic remains active.
- `regiment-intimidating-banner` uses the same 5Hz control update and a non-stacking flag `enemy.intimidated`. Eligible detachments are regiment Vanguard, Lancer and Knight (not Archer). Each individually emits a two-tile aura. `enemyMarchMaxSpeed()` applies ×0.5; entering a banner also clamps current travel velocity so enemies don't continue sprinting during deceleration. Leaving the aura restores normal max speed. No changes to attack rate.
- A Branned enemy can simultaneously have the slowed flag; **immobilization takes precedence**. The enemy resumes travel after release, still slowed if inside a banner.
- A new compact client-safe status is included in host enemy snapshots (`blockedByBran`, `intimidated`); multiplayer **protocol 436**, wire version **9** and room app ID `v436` intentionally reject old clients. The client only renders status: no local targeting or damage decisions.
- `04_world_camera_and_rendering.part` draws thin cyan (held) / violet (slowed) circles beneath affected enemy units in the existing 2D VFX layer; no extra meshes, shader passes or shadows. The event log records passive **trigger** entries on first lock or entering a banner, not every update tick. Training Ground includes passive-type and per-upgrade filters.
- Reward card information (including eligible current roster and estimated movement values) is in `05_ui_input_and_screen_flow.part`. Training Ground allocation controls are in `07b_training_ground.part`. Training Combat Reset clears control timers and status while preserving learned upgrades.

## Validation

- **186/186 Node-based source regression tests pass**: includes existing 180 plus six new behavior/UI/snapshot tests. Checked non-recursive owner-wide speed, max rank, fixed three-slot lock, target replacement on departure/death, stationary-but-attacking enemies, banner radius/rank/non-stacking, eligibility, HUD/filter/Training Ground entries and wire serialization.
- Built standalone Solo HTML and itch.io Multiplayer ZIP from ten ordered engine source fragments with the same build script. Passed JavaScript syntax validation, checksum verification and independently extracted rebuild (see manifest and verifier).
- Production HTML/CSS screenshots contain *sample upgrade card data*, not live WebGL captures. **Android**, real camera/3D rendering and four-player WebRTC still require device testing.

## Suggested playtest

1. **Training Ground:** Allocate Blocking Presence, recruit Bran, spawn four enemy dummies, then enable enemy movement. Three should stop within three tiles; a fourth must stay free unless a held enemy dies, leaves range, or Bran is removed. Previously held enemies should NOT be dropped for a newly arrived closer one.
2. Test the held enemy in melee range: it must continue attacking. Move Bran away; the enemy must resume marching after release (within about 0.2 seconds).
3. Deploy melee Regiment Q/E, grant Intimidating Banner, and compare enemy travel inside/outside two tiles. Overlap two Regiments: slowing remains **50%**, not 75%.
4. Deploy a Lone Hero with Movement Training, order a long march and compare times at rank 0 vs 1. Check skill/attack timings are unchanged.
5. Confirm new upgrades in an odd-stage reward draft, on future recruits and across a run checkpoint. Test host/guest status markers on same v4.36 build.

## Deliberately deferred

- Advanced RTS manual target selection, grouped Regiment orders, attack-move and multi-card selection (`docs/DEFERRED_ADVANCED_RTS_CONTROLS.md`).
- Wren's Piercing Strike damage balancing review.
- Sustained four-player rendering and shadow optimization (`docs/DEFERRED_PERFORMANCE_BACKLOG.md` or the external deferred note).
- Ascension until after the performance phase.
