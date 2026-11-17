## v4.37 addendum — Patrol Scout

A new Training Ground enemy type, **Patrol Scout**, follows a straight, looped out-and-back route (up to six tiles) independent of the global dummy-attack toggle. Use it for Bran root and Regiment banner slow tests. Reset Combat Test returns it to the origin; Clear enemies removes it. See `PHASE2_TRAINING_PATROL_v437.md`.

## v4.20 presentation amendment

Training Lone Hero ability cards now grow with the number of skills rather than remaining fixed 260px wide. The bottom roster scrolls horizontally so four buttons have useful hit targets. Normal draft/upgrade/sandbox rules are unchanged. Successful skills briefly tint actual affected tiles and display a longer visual-only ground-compression wave. Read `docs/BATTLEFIELD_CUES.md` before modifying skill presentation.

# Training Ground — v4.19 local simulation mode

## Purpose / contract

Training Ground is a separate, indefinite, **local-only** simulation for inspecting
formations, movement, attacks, abilities, VFX and basic AI interactions. It is
**not** an encounter in `DEFAULT_RUN_ITINERARY`, a run checkpoint, a supply shop,
or a peer-hosted match. Normal roguelite behavior is unchanged. Start from the
main menu using **Training Ground**; return using **Menu**.

## Player controls

- Training panel (top-right, collapsible): choose **Your unit** or **Enemy dummy**,
  choose type, press **Place unit on tile**, then tap/click a ground tile.
  While armed, repeated ground taps spawn more units rather than issuing move
  orders; press **Place** again to disarm. Pan/zoom/rotate gestures still work.
- Ally choices: Bran (vanguard), Kael (lancer), Wren (archer), Mira (healer),
  four regiment types (each creates two independently controlled Q/E
  detachments), Lone Swordsman, Champion (3 skills), Legend (4 skills).
  No random opening draft, purchases, or upgrades. The skill buttons and Q/E/R,
  Shift+F remain usable for testing existing abilities.
- Enemy choices: standard wisp, brute, swift. All dummies have `invulnerable:true`
  and retain full health regardless of normal attacks or skill hits. **Enemies can
  move and attack** is off by default and is a global toggle for all placed
  training dummies. With attacks on, they use original enemy AI and can injure
  or rout friendly units; use **Heal all units** to restore and revive them.
- **Clear enemies** removes only dummies. **Clear all** removes all units and
  transient effects. The sandbox has no wave scheduler, objective victory/failure,
  shop or intermission. Time does not expire. Pause and speed still work.
- Training armies are not subject to the normal four-deployment-slot cost limit.
  The unit bar scrolls horizontally so every deployment has its own card. Number
  keys still target the first four positions; later cards must be tapped/clicked.
  Safety caps of **32 deployments** and **36 enemy dummies** prevent unbounded
  model count from crashing mobile devices; they do **not** limit session length.

## Source architecture

- `02_terrain_state_draft_and_shop.part` owns `state.training`, flat `terrain()`,
  training-aware `blocked()`, deployment slots and optional spawn positions in
  `recruit()`. The **normal** 19×15 heights/obstacles remain authored data.
- `07b_training_ground.part` owns the sandbox lifecycle, palette validation,
  template choices, spawning, clear/heal toggles and DOM event wiring. All
  sandbox logic must remain isolated here when practical.
- `03_pathfinding_ai_and_combat.part`: `hurt()` respects an explicit
  invulnerability flag, `update()` skips the wave/shop/failure controller when
  `state.training`, and passive dummies do not pursue or attack. Host simulation
  is reused locally. Never conflate invulnerable dummies with high numerical HP.
- `04_world_camera_and_rendering.part`: training tiles are genuinely flat in
  the rendered view (not just traversable). The crystal and its healing zone
  are hidden; passive enemies have no misleading route-to-crystal preview.
- `05_ui_input_and_screen_flow.part` intercepts *armed* placement before selection
  and orders, uses all deployment cards in training, and changes the HUD labels.
  **Do not** intercept mouse drags or touch pinches as placement.
- `src/index.template.html`, `src/styles.css`: training panel and responsive
  horizontally scrollable roster. `08_game_loop_and_boot.part` exposes
  read-only `window.__VEILWARDS_DEV__.training()` for diagnostics.

## Network and run isolation

`startTrainingGround()` refuses to run when `net.mode` is not `solo`. The mode
is available as **local training** in either distribution's main menu; it
never creates an online room and never sends/accepts `cmd` training actions.
No new keys were added to the multiplayer snapshot or Run Controller schema.
The protocol stays `414`, wire version stays `6`. Campaign saves/encounters
must never persist `training` or the dummy invulnerability/attacks toggle.
A normal `reset()` clears `state.training`, restores obstacle collision and
heights, and returns to normal run rules.

## Extending the sandbox

New playable unit types can be added as validated choices in
`src/index.template.html`, then supported in `trainingSpawnAt` in part `07b`.
Avoid bypassing `recruit()` unless a truly new deployment archetype is needed;
this preserves authentic attack, movement and rendering mechanics. For future
per-dummy controls, promote `state.trainingEnemyAttacks` to a selected-dummy
flag while preserving global default. Add damage-log stats in a local-only
structure; do NOT overload host `state.run` or gameplay `wallet`.

## Testing/limitations

The v4.19 regression tests cover flat terrain, reset restoration, unlimited
training duration, dummy invulnerability, passive/active behavior, spawning,
healer, regiments, lone promotion, clearing and healing, plus source/UI hooks.
The three.js CDN and live Chromium navigation are blocked in this container,
so **actual WebGL appearance, phone/touch placement and frame rates require
manual playtesting**. Training data is in-memory; refresh resets the session.
