> **Current release: v4.41.** Start at [START_HERE_v441.md](START_HERE_v441.md) and [AI_HANDOFF_v441.md](AI_HANDOFF_v441.md). The following is retained history. F4 reward descriptions are corrected; 226 tests (212 existing + 14 new). Protocol 438 / wire 10 remain unchanged. v440 movement correction still requires real WebRTC and Android verification.

> **Current release: v4.40.** Read [START_HERE_v440.md](START_HERE_v440.md) and [AI_HANDOFF_v440.md](AI_HANDOFF_v440.md). The following material is retained history. F3 is now fixed; F4 remains open. Current tests: 212 (202 existing + 10 new). Protocol 438, wire 10 and app ID v438 are unchanged.

> **Current release: v4.39 controlled maintenance (2026-11-09).** Start at [START_HERE_v439.md](START_HERE_v439.md). The text below is retained historical reference and may describe obsolete build names, counts, protocols, controls, or archive paths. Current source is `src/`; build with `python build.py`, verify with `python tools/verify.py`. There are 202 tests (200 existing + 2 new); protocol 438 / wire 10 / app ID v438 are deliberately unchanged. Only audit F1/F2 are fixed; F3/F4 remain open.

# Current release: v4.38 (2026-11-08)

## CURRENT v4.38 — 2026-11-08

Phase 2 mixed General Upgrade batch 3: Lone Hero **Regeneration** (5s no fighting, then 1% max HP/s, single rank), Mira **Additional Healing** (1/2 extra Secondary heals at 70%, 2 ranks, lowest HP percentage), Regiment **Veterancy Training** (1–3 additional Secondary attacks at full surviving power, 3 ranks). Bran Blocking Presence becomes **3x3 / 35% speed / first 3 locks** (no root); melee/Swords Regiment Intimidating Banner becomes **3x3 AoE / 50% speed / unlimited enemies**; stronger slow wins, no stacking. Patrol Scouts walk slowly through Bran's zone instead of stopping. Upgrades in normal rewards and Training Ground. Multiplayer protocol 438 / snapshot schema 10; 200/200 Node regression tests. No performance optimization or Ascension. See `docs/PHASE2_GENERAL_UPGRADES_v438.md`. Real-device WebGL, Android and WebRTC still require testing.

## CURRENT v4.37 — 2026-11-07

Local-only Training Ground **Patrol Scout**: choose it under Enemy dummy, place it, and it repeatedly marches along a straight path of up to six tiles and back without chasing or attacking. Works even when other dummies are passive; Bran root pauses without clearing its route, Intimidating Banner slows it, Reset Combat Test returns it to the original start, and Clear enemies removes it. Uses existing movement pipeline. **192/192** automated source tests. Multiplayer app/protocol 437, wire schema unchanged. No performance, Ascension or campaign adjustments. See `docs/PHASE2_TRAINING_PATROL_v437.md`. Live WebGL/Android/WebRTC remains unverified.

## CURRENT v4.36 — 2026-11-07

Phase 2 tactical-control upgrade batch: **Lone Hero Movement Training** (+10% normal marching, one rank), **Bran Blocking Presence** (fixed first-three enemy immobilization within 3 tiles, attack permitted), and **Melee Regiment Intimidating Banner** (50% movement within 2 tiles of each Q/E detachment, never stacks). All three in normal odd-stage rewards + local Training Ground. Passive auras update at 5 Hz with per-step movement enforcement. Thin enemy status circles and source-filterable Training log triggers; multiplayer protocol 436 / wire v9, new enemy status bits. **186/186** source regression tests passed. No performance/shadow overhaul or Ascension work. Live Android/WebGL/WebRTC still requires testing. Full v4.35 rollback in `rollback/v4.35/`. See `docs/PHASE2_BATTLEFIELD_CONTROL_v436.md`.

## v4.35 (2026-11-07)

Training Ground local log now has independent Clear/Refresh controls and event counts. Reset Combat Test/UI scroll desync repaired; actor filters, details expansion and Clear all consistency improved. No combat behavior, upgrade damage, shop or rendering change since v4.34. 180/180 source regression tests; HTML/CSS preview only, real WebGL/Android/WebRTC QA pending. Details: `docs/PHASE2_TRAINING_LOG_v435.md`. Advanced RTS controls and Piercing damage review deferred: `docs/DEFERRED_ADVANCED_RTS_CONTROLS.md`.


## v4.34 — 2026-11-07

Phase 2 general upgrade expansion: Lone Hero Damage Training (+10% additive per rank up to +50%, all damaging actions); Wren Piercing Strike (every fifth Main Attack replaces normal with one five-tile line for 70% effective Warband power per enemy, already casualty-scaled); Regiment Inspired Strike (every third Main Attack independently for Alpha/Bravo; 10–40% surviving power; center Main impact + FOUR cardinal neighbor Secondary splash, kills do not cancel). Normal odd-stage rewards and Training Ground both support all three. **174/174** source-level tests green. Multiplayer protocol 434 and room app ID v434. Performance optimization and Ascension deliberately postponed. Details: `docs/PHASE2_GENERAL_UPGRADES_v434.md`. Real-device WebGL/Android/WebRTC QA pending.

## CURRENT v4.33 — 2026-11-07

Solo AI scheduling/path safeguards, nearest-target update reductions, fewer shadow-casting accessories while preserving all soldier models and animations, plus sustained-FPS diagnostics in the existing combat HUD. Regression suite **169/169 passed**. Protocol 433 / wireVersion 8 / checkpoint schema 2. Root cause of original ally freeze and performance improvement on Android/4-player multiplayer require real-device verification. See `docs/AI_AND_PERFORMANCE_v433.md`. Full v4.32 rollback at `rollback/v4.32/`.

## CURRENT v4.32 — 2026-11-07

Unified three-card random shop (recruit Warbands/Regiments or promoted Lone Hero), single-use offers, player-independent shop rolls, confirmation/Cancel before spending, roster retirement side menu and discounted rerolls when an unpurchased offer becomes invalid. Separate odd-stage general upgrades and +3 wave supplies remain intact. Rerolls currently use provisional **2 supplies** (discounted **1 supply**). One +1-supply fallback per wave shop when the eligible distinct offer pool has fewer than three options. Protocol **432**, wire version **8**, checkpoint schema **2**. **164/164** automated checks pass; Android/WebGL/WebRTC device testing still pending. See `docs/PHASE2C_THREE_CARD_SHOP_v432.md`. Full v4.31 rollback now included in `rollback/v4.31/`.

## CURRENT v4.31 — 2026-11-07

Stage/encounter 1's final wave shop begins with a player-owned three-choice general reward screen; no general reward in even encounters. Multiplayer waits for all connected commanders' independent claims, then opens the existing supply shop. Purchases revoke Ready; a distinct host Start button advances every wave/encounter. The legacy shop stat-upgrade purchase is removed. Current army-dependent numeric detail can be expanded. Upgrade ledger available in combat and shop. Guest protocol 431, compact wire 7, run checkpoint schema 2. New players may join only during a between-wave shop, with no historical upgrades. Disconnected reward options are retained in host/checkpoint but active reconnection remains unavailable. 159 unit tests, not browser/hardware certified. See `PHASE2B_CONFIRMED_DECISIONS_v431.md`.

## CURRENT v4.31 — 2026-11-07

Stage/encounter 1's final wave shop begins with a player-owned three-choice general reward screen; no general reward in even encounters. Multiplayer waits for all connected commanders' independent claims, then opens the existing supply shop. Purchases revoke Ready; a distinct host Start button advances every wave/encounter. The legacy shop stat-upgrade purchase is removed. Current army-dependent numeric detail can be expanded. Upgrade ledger available in combat and shop. Guest protocol 431, compact wire 7, run checkpoint schema 2. New players may join only during a between-wave shop, with no historical upgrades. Disconnected reward options are retained in host/checkpoint but active reconnection remains unavailable. 159 unit tests, not browser/hardware certified. See `PHASE2B_CONFIRMED_DECISIONS_v431.md`.

> **Current as of v4.27:** Source/test status for corrections in `PHASE2_PLAYTEST_FIXES_v427.md`. Existing historical state text below remains a prior snapshot.

## CURRENT RELEASE — v4.23 (November 4, 2026)

**Compact keyboard roster / capacity separation.** One selectable squad always consumes ONE keyboard number, even when a Lone Hero consumes two, three, or four physical capacity points. New recruits of archetypes `hero` or `lone` appear at the front of each player's HUD, newest hero first, while regiments remain in their original recruitment order behind them. Card labels distinguish keyboard 1/2/3 from physical CAP 1–4. Field slot badges match the keyboard; Q/E regiment halves share a slot. Unit IDs, HP, ownership, run checkpoint payloads, combat, capacity rules and P2P wire (414/6) are unchanged. The HUD order is derived deterministically from `archetype` and stable `id`; NEVER reorder the live `state.squads` array. See `docs/ROSTER_SELECTION.md`.

Build with `python build.py`, verify with `python tools/verify.py --baseline` (108 Node source-level tests). Direct solo HTML `dist/Veilwards_v423_Solo.html` and itch.io ZIP `dist/Veilwards_v423_Itch_Multiplayer.zip`. Complete v4.22.1 source and release files remain available in `archive/previous_v4_22_1/`; original v4.4 baseline remains archived. Physical browser/Android/2-player testing still required. Preview is explicitly illustrative, NOT captured gameplay.

## CURRENT RELEASE — v4.21 (November 4, 2026)

**Skill silhouette and cross-ripple update:** The actual **all-round** abilities (`Sweeping Cut` and Vanguard `Roundhouse`) use a center-first radial/cross terrain compression, never left-to-right directional sweeping. All-round large impacts use center (1), four adjacent cardinal cells (2), and eight outer diamond cells (3). Facing-relative `sweep` remains in the engine exclusively as an extension point for future genuinely directional attacks. The visible early attack stroke for these round abilities is circular, matching the damage footprint.

**AoE clarity:** The actual affected tiles have low-opacity fill (.15), plus a stronger (.72) **external perimeter** outline; internal grid edges are not drawn. Starts with compression at .430 s, holds for .78 s (until skill age 1.21 s), and fades over the next .45 s (gone by age 1.66 s). The 13-cell **compression** shape stays separate from the true Euclidean **damage** radius, which is what the highlight traces. Combat damage/cooldowns, pathfinding, actual terrain, run progression, multiplayer wire protocol (414/6) are unchanged.

Use `python build.py && python tools/verify.py --baseline` (97 isolated Node regression tests). Source: nine ordered engine `.part` slices; outputs: `dist/Veilwards_v421_Solo.html` and `dist/Veilwards_v421_Itch_Multiplayer.zip` from the same source. v4.20 complete source and release binaries archived in `archive/previous_v4_20/`; original v4.4 backup intact. See `docs/BATTLEFIELD_CUES.md` and `docs/TERRAIN_COMPRESSION.md`. Real WebGL, Android and live multiplayer need manual playtesting; diagram is not a screenshot.

## CURRENT RELEASE — v4.20 (November 4, 2026)

**Training Ground readability:** Training Lone Hero cards expand with ability count (2–4) and horizontally scroll instead of squeezing abilities into a 260px width. Champion/Legend four-skill buttons remain touch-sized. **Selected unit floor cue:** a thin, subdued projected **circle** replaces the old two-cube selection tile; the separate working v4.12.2 silhouette outline is unchanged. **Skill AoE cue:** after the slash, actual Euclidean damage-range tile cells briefly tint in class color; targeted strike/healing abilities show only their single target cell. This overlay is *different* from the stylized 13-cell diamond terrain depression. **Longer compression wave:** directional slash moves left→right in up to 0.42s; radial ring delays are 0/.205/.410s; press .155s and ease-out recovery .87s. Immediate skill damage, collision, pathfinding and world height unchanged.

Use `python build.py && python tools/verify.py --baseline` (**94** isolated automated tests). Source: nine engine slices; solo `dist/Veilwards_v420_Solo.html`, multiplayer `dist/Veilwards_v420_Itch_Multiplayer.zip` (same PROTOCOL 414, wire v6; visual events are optional). v4.19 complete source and direct releases retained at `archive/previous_v4_19/`; original v4.4 preserved. See `docs/BATTLEFIELD_CUES.md`, `docs/TERRAIN_COMPRESSION.md`, and `docs/TRAINING_GROUND.md`. Browser/Android/real WebRTC remains unverified; illustrative previews are not gameplay screenshots.

## CURRENT RELEASE — v4.19 (2026-11-04)

Standalone **Training Ground** local mode from the main menu. All-flat 19×15 logical/rendered map, zero campaign objective, waves, upgrades, draft, shop or stage-end conditions. Choose and place all existing hero/squad/regiment types, including Mira, champion and legend lone hero. Enemy dummies are invulnerable at normal-looking HP; choose wisp/brute/swift and toggle attacks globally. Existing skills/formation/Q/E/movement/camera still work. Heal/clear controls, horizontally scrolling trainer roster; 32 deployments/36 dummies to avoid runaway Android GPU load. Regular single-player and WebRTC campaign unchanged; PROTOCOL=414/wire6. **90 isolated regression tests** pass; live WebGL/Android/P2P needs manual QA. `docs/TRAINING_GROUND.md` is the authority for details. v4.18 rollback in `archive/previous_v4_18/`.

## CURRENT RELEASE — v4.18 (2026-11-04)

Skill presentation is now flash (0.105s), slash/circular cue (0.300s), then stronger downward tile press/recoil starting 0.430s after cast. The screenshot-supplied pattern is a 13-tile diamond: 1 center, 4 neighboring, 8 outer. Slash waves still travel caster LEFT→RIGHT; no damage, collision, networking, camera, or pathfinding changes. Max 16 events / .42 combined cosmetic depth. v4.17 source/binaries preserved; **83 automated tests pass**. See `TERRAIN_COMPRESSION.md`. Real-device browser and live WebRTC QA pending.

## CURRENT RELEASE — v4.17 (2026-11-04)

Visual-only terrain compression on confirmed skills: Sweeping Cut / Roundhouse travel caster LEFT→RIGHT, Champion Whirl / Legendfall center-outward, Falling Blade radial at target. 3x3 helper has center-first behavior but no current 3x3 skill is added. Rendered columns press downward and recover, logical tile heights remain stable; no gameplay knockback, no tile damage, no pathfinding change. Max 16 cosmetic events, .27 summed depth, 78 Node tests. Cosmetic timeline carried in snapshots (PROTOCOL 414/wire6 unchanged); v4.16 archived. See `TERRAIN_COMPRESSION.md`. Human WebGL visuals still need verification.

## v4.16 current state

The run controller and v4.15 `F` follow remain unchanged. New double-tap card / double-press 1–4 gives one-shot viewer-local camera centering. It does not follow or change zoom; hero portraits select only. No map/combat/network protocol changes. `docs/CAMERA_RECENTER.md` is the authoritative detail.

## Current playable state — v4.15

Retains the v4.14 two-encounter in-memory run, 19×15 world, followable local camera, five visible regiment models, and all older features. Use `F` to smoothly zoom to your selected unit and follow it. `F` again restores original camera view. Manual pan and Home cancel tracking; scroll/pinch can adjust the close zoom, and orbit remains available. Touch players use `◎`. Four-slot Lone Hero fourth ability is now `Shift+F`, still accessible via touch skill button. No networking changes; same v4.14 protocol/wire. Regression suite: 65 tests; browser and Android still need real playtesting. See `CAMERA_FOLLOW.md`.

## Current playable state — v4.14

Two-encounter *in-memory* run proof-of-concept. After the third wave and final Supply Caravan of Encounter 1, a full-screen intermission lets all human players continue. Encounter 2 starts fresh waves on the **same Outpost 07** map with a 15% enemy count increase. Player roster/slots/regiment Q/E partners, supplies, health, stats and upgrades persist; crystal/enemies/effects/commands/cooldowns reset. The second encounter concludes the run. The single-player companion bots auto-ready. Regiment renderer now uses five distinct positions (including one central banner bearer) rather than accidentally stacking the fifth figure with the first. Full details: `RUN_CONTROLLER.md`. **No saving across page reloads, node map, escort or siege implemented yet.** Multiplayer runtime still needs real playtesting; 58 automated isolated tests pass.

# Current project state — Veilwards v4.13

**Recorded:** November 4, 2026  
**Latest feature release:** v4.13 (expanded arena and camera controller), retaining v4.12.2 border compositor, based on preserved v4.4 source.  
**Original stable recovery point:** `archive/original_v4_4/` + SHA-256 entries in `BASELINE_MANIFEST.json`.

## Delivered in v4.5 (still present in v4.8)

- Local-owned, low-opacity, unit-color dashed movement route overlays on the 2D FX canvas. The host never displays guest-player command paths; guests see only their own. No local intention is added to network packets.
- Above-field slot number markers, including regiment `1A`/`1B`, two-slot hero `3–4`, and namespaced other-player markers such as `P2·1`.
- Keyboard `1–4` to choose deployment slot, then context-sensitive regiment `Q` Alpha / `E` Bravo. Hero ability Q/E/R/F and mobile regiment taps remain intact. Shift+number retained as alternate.
- Original v4.5 regression tests: nine cases for rules, targeting, slot economy/labels, route visibility, input, compact wire-state. `python tools/verify.py` runs tests when Node is present.
- v4.5 outputs were superseded by the current v4.9 release (see below).
- Clearly labeled **v4.5 illustrative preview** (not an in-browser screenshot).

## Delivered in v4.6

- Path overlays reduced to alpha 0.13, thinner strokes, slow 5 px/sec dash motion; destination tile filled with very low-opacity unit color instead of a prominent circle.
- Crystal heals alive, non-retired allied squads within 2 tiles at 5 HP/sec (host authoritative, no resurrection or beacon repair). Thirteen tiles have quiet mint indication.
- Healer Mira + 4 soldiers now guaranteed as 3-supply recruit option in the first and subsequent caravans. Still excluded from the opening draft to prevent an unwinnable zero-damage start.
- Four extra regression tests for heal zone simulation, rendering scope, availability, and healer abilities; total **13 tests**.
- Preserved complete v4.5 recovery ZIP in `archive/prior_v4_5/` and original v4.4 archive separately.

## Delivered in v4.7

- Historical v4.7 builds are preserved in `archive/prior_v4_7/Veilwards_Recovery_Kit_v47.zip`; active builds are v4.11.
- Momentum-based squad movement, separate march and fast combat body facing, and short hop/pivot on turns. No new 3D renderer dependency, skeletal animation, physics engine or external assets.
- Formation station correction: Shieldwall soldiers in front of hero and Spearhead hero in front; 90° repositioning and 180° front/rear rank exchange with curved passing lanes. Regiments and lone heroes do not perform rank exchange.
- Bow trajectory follows a parabolic arc. Damage remains instantaneous on the authoritative simulation; the curved arrow is presentation-only.
- Multiplayer packets now include heading/bodyHeading, turn endpoints/progress, and moveVelocity. Wire v3/PROTOCOL 47 and new Trystero app ID separate v4.8 from older clients. Guest predictive march and snapshots use these fields; still needs real-world peer QA.
- Total **19 tests**. Complete v4.6 rollback kit archived under `archive/prior_v4_6/`.

## Delivered in v4.8 (archived)

- Historical outputs: `dist/Veilwards_v48_Solo.html` and `dist/Veilwards_v48_Itch_Multiplayer.zip`.
- Grunts, brutes, and swift enemies share the same accelerated/pivoting movement principles as players, but each has a differentiated march profile and reacts quickly when attacking.
- Enemy route previews are faint, public, 2-step forecasts; no destination tint, duplicate route limit, maximum ten drawn. Owner-only friendly paths remain unchanged.
- New enemy velocity/turn network fields (wire v4, PROTOCOL 48) and guest rendering interpolation. Prior v4.7 recovery archived in its entirety.
- **22 regression tests** pass. Balancing/Android/peer tests still need real devices.

## Verified

- `python build.py` successfully generates both modes from seven source parts.
- `python tools/verify.py --baseline` verifies v4.4 original, prior v4.5, v4.6, and v4.7 recovery kit archive hashes, ZIP members, JS syntax, static HTML IDs and 22 isolated behavior cases.
- v4.8 intentionally changes the P2P protocol number and compact squad schema (incompatible with earlier client versions). No further upgrade of the Three.js/Trystero versions.

## Still not verified

- Real WebGL rendering or a running browser screenshot: restricted automation environment blocked page navigation.
- Android touch interactions and performance, actual two-to-four-peer WebRTC sessions over networks, and long-run playability.
- Full CI, save files, runtime ES module decomposition, and new game stages. Regression suite currently protects a focused subset rather than the whole game.

## Next-step ritual

Read `README.md`, `docs/RECOVERY_HANDOFF.md`, this file and `docs/QA_CHECKLIST.md`. Run `python build.py`, `python tools/verify.py --baseline`. Manually smoke test the new routes and badges on Android/PC before publishing. Keep `archive/original_v4_4/` unchanged; increment releases from shared `src/`, never hand-edit `dist/`.

## Delivered in v4.9

- Current outputs: `dist/Veilwards_v49_Solo.html` and `dist/Veilwards_v49_Itch_Multiplayer.zip`, derived from the same seven `.part` sources.
- Stance switch between three hero-led formations runs a staggered ~0.56s model transition; soldier offsets start sooner than the hero; rapid switching preserves ongoing visual positions. Stats switch instantly; lone/regiment exempt.
- Public enemy approach lines lengthened/reconstructed up to six tiles and made more legible with restrained coral strokes. Enemies already engaged don't show misleading moving paths. Owner-only player routes stay private.
- Removed permanent on-field regiment disk; both selected-unit ground plate and selected-only destination floor tint are scoped to the viewer's selected squad. Healing-zone tint is unchanged.
- Network version 5 / PROTOCOL 49 isolates incompatible old peers. 28 isolated tests pass; real WebGL/mobile/P2P playtesting pending. The complete v4.8 recovery kit is archived in `archive/prior_v4_8/`.

## v4.10 selection patch

- Active outputs: `dist/Veilwards_v410_Solo.html` and `dist/Veilwards_v410_Itch_Multiplayer.zip`.
- Squad selection now follows live projected soldier/hero geometry and the floating field badge, not a fixed radius around squad center; remembers pressed targets through pointerup.
- Regiment labels are deployment number + Q/E shortcut (e.g., `3Q`, `3E`).
- Source-level regression suite includes 33 tests. Multiplayer P2P room ID and PROTOCOL 410; wireVersion remains 5.
- Full v4.9 recovery kit is archived under `archive/prior_v4_9/`. Browser, touch-device and peer-to-peer acceptance still requires external QA.

## v4.11 precision selection (active)

- Active output files: `dist/Veilwards_v411_Solo.html` and `dist/Veilwards_v411_Itch_Multiplayer.zip`.
- Figure picking narrows v4.10 full-height capsules to **body-centered ellipses** for each hero/troop. Spear tips and the overhead labels are excluded; projected hop and formation station offsets remain tracked, with a small touch allowance.
- Source-level regression suite: **36 tests**. Full v4.10 recovery ZIP preserved under `archive/prior_v4_10/`.
- **No multiplayer protocol/wire change**: remains v5 / PROTOCOL 410, v4.11 can connect to v4.10; old v4.10 users still have the old client-side selection geometry.
- Browser and real Android selection QA pending.

## v4.12 update (active)

- Other owners show **only colored DOTS in the floating HUD**; all 3D character models and animations are still displayed. Locally owned squad badges remain numeric with Q/E regiment suffixes.
- Stronger local selected-figure back-face outline; no nonselected outlines.
- Camera-dependent transparent high-object rendering (local visual only) fades blockers that obstruct troops and enemies. Geometry collision, map tile data, network protocol and terrain paths are unchanged.
- Hero and soldiers move along wider/staggered stance exchanges; 180-degree turns use arcing soldier lanes to avoid converging on a single spot.
- **44 historical regression checks** on v4.12.1 build. Historical artifacts `dist/Veilwards_v4121_Solo.html`, `dist/Veilwards_v4121_Itch_Multiplayer.zip`. Original v4.4 and preceding v4.11 source/binaries preserved. Previous recovery ZIPs external to avoid exponential ZIP growth.
- Browser navigation still blocked by administrator; full WebGL rendering, mobile input/performance, and real co-op QA are NOT yet verified.

## v4.12.1 maintenance

- Replaced overly large translucent selection hull with thin opaque back-face rim rendered before figure. Rendering remains client-side only and the P2P protocol remains v4.10-compatible.
- Previous v4.12 sources/builds preserved in `archive/previous_v4_12`, original v4.4 in the existing archive.
- 44 isolated regression tests; live WebGL capture and Android device QA still outstanding.

## v4.12.2 — selected-silhouette compositor (current)

- This release is a **replacement**, not another adjustment of the earlier enlarged inverted-hull mesh. Selected figure geometry is drawn into a separate mask and only the outer ~1–2px contour is composited onto the existing WebGL frame. The figure's painted meshes, scales and body materials remain untouched by selection.
- No mask for unselected, enemy, dead or other-player units. The separately requested selected-ground tile remains. No protocol or authoritative simulation change.
- `src/engine/01_scene_assets_and_unit_meshes.part` owns `resetSelectedOutline`, `addSelectedOutlinePart`, `renderSelectedOutline`; `src/engine/04_world_camera_and_rendering.part` registers selected ceramic pieces and invokes the pass following main scene render.
- This performs a reduced-resolution mask render and fullscreen edge shader **only while a local unit is selected**. There is an Android GPU performance tradeoff and WebGL CDN was not accessible for a live screenshot in this environment; actual visual QA still needed.
- **45 isolated regression tests passed**. Use `Veilwards_v4122_Solo.html`, `Veilwards_v4122_Itch_Multiplayer.zip` and the lightweight v4.12.2 recovery kit. v4.12.1 source/binaries in `archive/previous_v4_12_1` are the direct rollback.

## v4.13 — expanded map and movable 3D camera (current)

- Static map 19 × 15 tiles; crystal at `(9,7)`, centered friendly deployments, authored old obstacle topology shifted + new outer stones. Map layout is baked into shared source and identical for host and guests. Pathfinding, map effects, healing, enemy crystal targeting and world projection changed with it.
- Orbiting orthographic camera retains perspective-free tactical silhouettes but supports pan, zoom and rotation. Wheel/Alt+drag/arrow keys on PC; drag/pinch/twist on touch; visible four-button dock. Tap vs drag/pinch separated, so camera navigation cannot send move orders.
- Portrait FX canvas is now aligned with the actual game canvas region for overlay accuracy.
- Shadow frustum expanded; no additional shadow lights or per-frame map regeneration added. Bigger map increases scene draw and path search cost.
- Network peer APP_ID and PROTOCOL now v413 (schema stays v5), **cannot connect** to previous map builds.
- 51 regression tests (45 prior + 6 camera/map checks), rebuilding from seven source slices. Live WebGL/mobile/4-player sync and visual outline quality still require testing. Previous v4.12.2 source and releases archived without nested recovery kits.
