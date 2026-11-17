## v4.38 — Mixed general upgrades and compact control zones

## CURRENT v4.38 — 2026-11-08

Phase 2 mixed General Upgrade batch 3: Lone Hero **Regeneration** (5s no fighting, then 1% max HP/s, single rank), Mira **Additional Healing** (1/2 extra Secondary heals at 70%, 2 ranks, lowest HP percentage), Regiment **Veterancy Training** (1–3 additional Secondary attacks at full surviving power, 3 ranks). Bran Blocking Presence becomes **3x3 / 35% speed / first 3 locks** (no root); melee/Swords Regiment Intimidating Banner becomes **3x3 AoE / 50% speed / unlimited enemies**; stronger slow wins, no stacking. Patrol Scouts walk slowly through Bran's zone instead of stopping. Upgrades in normal rewards and Training Ground. Multiplayer protocol 438 / snapshot schema 10; 200/200 Node regression tests. No performance optimization or Ascension. See `docs/PHASE2_GENERAL_UPGRADES_v438.md`. Real-device WebGL, Android and WebRTC still require testing.

## CURRENT v4.37 — 2026-11-07

Local-only Training Ground **Patrol Scout**: choose it under Enemy dummy, place it, and it repeatedly marches along a straight path of up to six tiles and back without chasing or attacking. Works even when other dummies are passive; Bran root pauses without clearing its route, Intimidating Banner slows it, Reset Combat Test returns it to the original start, and Clear enemies removes it. Uses existing movement pipeline. **192/192** automated source tests. Multiplayer app/protocol 437, wire schema unchanged. No performance, Ascension or campaign adjustments. See `docs/PHASE2_TRAINING_PATROL_v437.md`. Live WebGL/Android/WebRTC remains unverified.

## v4.35 (2026-11-07) — Training Ground log fix

- Added **Clear log** beside Refresh, clearing real local event history while keeping attack counters and upgrade state intact.
- Reset Combat Test now forces log repaint even when scrolling pauses automatic refresh.
- Cleared stale unit filters; richer event signatures and persistent expanded details; added event counts.
- Clear all clears log; Clear enemies preserves history.
- 6 new regression tests; **180/180** pass. Release protocol/room bumped to 435 (no wire schema change).
- Deferred advanced RTS command requests and numeric Wren Piercing Strike damage review to documentation; no gameplay/performance/Ascension changes.


## v4.34 — 2026-11-07

Phase 2 general upgrade expansion: Lone Hero Damage Training (+10% additive per rank up to +50%, all damaging actions); Wren Piercing Strike (every fifth Main Attack replaces normal with one five-tile line for 70% effective Warband power per enemy, already casualty-scaled); Regiment Inspired Strike (every third Main Attack independently for Alpha/Bravo; 10–40% surviving power; center Main impact + FOUR cardinal neighbor Secondary splash, kills do not cancel). Normal odd-stage rewards and Training Ground both support all three. **174/174** source-level tests green. Multiplayer protocol 434 and room app ID v434. Performance optimization and Ascension deliberately postponed. Details: `docs/PHASE2_GENERAL_UPGRADES_v434.md`. Real-device WebGL/Android/WebRTC QA pending.

## CURRENT v4.33 — 2026-11-07

Solo AI scheduling/path safeguards, nearest-target update reductions, fewer shadow-casting accessories while preserving all soldier models and animations, plus sustained-FPS diagnostics in the existing combat HUD. Regression suite **169/169 passed**. Protocol 433 / wireVersion 8 / checkpoint schema 2. Root cause of original ally freeze and performance improvement on Android/4-player multiplayer require real-device verification. See `docs/AI_AND_PERFORMANCE_v433.md`. Full v4.32 rollback at `rollback/v4.32/`.

## CURRENT v4.32 — 2026-11-07

Unified three-card random shop (recruit Warbands/Regiments or promoted Lone Hero), single-use offers, player-independent shop rolls, confirmation/Cancel before spending, roster retirement side menu and discounted rerolls when an unpurchased offer becomes invalid. Separate odd-stage general upgrades and +3 wave supplies remain intact. Rerolls currently use provisional **2 supplies** (discounted **1 supply**). One +1-supply fallback per wave shop when the eligible distinct offer pool has fewer than three options. Protocol **432**, wire version **8**, checkpoint schema **2**. **164/164** automated checks pass; Android/WebGL/WebRTC device testing still pending. See `docs/PHASE2C_THREE_CARD_SHOP_v432.md`. Full v4.31 rollback now included in `rollback/v4.31/`.

## v4.31 — 2026-11-07 (Phase 2B)

Integrated odd-encounter general upgrade drafts, player-owned offer claim and live UI, dynamic owner squad contribution stats, shop/Ready separation, host Start gate, even-stage supply preservation, new join at shop only, run checkpoint/wire migrations, and 159 source tests. Removed purchasable shop stat upgrades. Preserved v4.30 ripple animation. Multiplayer/live WebGL remains to be tested.

## v4.31 — 2026-11-07 (Phase 2B)

Integrated odd-encounter general upgrade drafts, player-owned offer claim and live UI, dynamic owner squad contribution stats, shop/Ready separation, host Start gate, even-stage supply preservation, new join at shop only, run checkpoint/wire migrations, and 159 source tests. Removed purchasable shop stat upgrades. Preserved v4.30 ripple animation. Multiplayer/live WebGL remains to be tested.

## CURRENT v4.30 — 2026-11-06

Keyframe-accurate ripple timing: 29.97fps, 10-frame press + 31-frame recovery, 5-frame cohort offsets; reference-derived easing unchanged. Whirlwind keeps red/blue/yellow/purple cross order; Wide Slash keeps 3 lateral cells. No gameplay balance changes. Protocol 417; 150 source regression tests. v4.29–v4.23 full rollback retained. See `docs/PHASE2_KEYFRAME_TIMING_v430.md`. Live Android/WebGL and WebRTC remain unverified.

## CURRENT v4.29 — 2026-11-06

Reference-video guided ripple animation. Whirlwind now uses four visual cohorts (center red → blue cross → yellow diagonals → purple outer cross, 13 tiles), 60%-overlapping starts, sharp press/soft rebound. Wide Slash keeps its three transverse cells, with the same faster motion profile. Protocol 416; 148 tests. Playable effects and stage shop otherwise unchanged. Old v4.28 through v4.23 recoverable; see `docs/PHASE2_VIDEO_RIPPLE_REFERENCE_v429.md`. Live WebGL/Android/WebRTC remain unverified.

## Archived v4.28 — 2026-11-06

Wide Slash hits **three adjacent transverse tiles one row ahead**, with a horizontal left-to-right sword stroke. Both skill ripples have independent tile/ring lifetimes, with the next starting at 60% of the previous FULL down/up animation. Individual ripple movements are 15% faster than v4.27; Whirlwind remains center-out and queues one final ripple. Multiplayer protocol 415. **146 isolated regression tests**; verify with `python build.py && python tools/verify.py`. Standalone Solo HTML + separate itch.io Multiplayer ZIP + complete Recovery Kit ZIP. Prior v4.27 full rollback at `rollback/v4.27/`; v4.26 through v4.23 also retained. No roguelite reward interface yet. Browser/WebGL/Android/real WebRTC unverified. See `docs/PHASE2_PLAYTEST_FIXES_v428.md`.

## v4.27 · Phase 2 feedback follow-up (2026-11-06)
- Straight 3-tile Wide Slash and consistent ground/impact lane; fast staggered Whirlwind terrain; training cooldown toggle; panel scrolling and unit selection fixes.
- No upgrade draft or campaign reward migration. See `docs/PHASE2_PLAYTEST_FIXES_v427.md`.

# v4.25 Phase 2 Training Ground prototype — 2026-11-06

Implemented Wide Slash, Whirlwind plus extra spin, Kael spear coordination, Regiment Archer Backup, combat logger filters and Training Ground reset/upgrade UI. Added 12 Phase 2 tests (135 tests total). Original v4.24 baseline/rollback and transport wire version retained. Stage reward UI and live WebGL/Android validation remain outstanding.

## CURRENT RELEASE — v4.23 (November 4, 2026)

**Compact keyboard roster / capacity separation.** One selectable squad always consumes ONE keyboard number, even when a Lone Hero consumes two, three, or four physical capacity points. New recruits of archetypes `hero` or `lone` appear at the front of each player's HUD, newest hero first, while regiments remain in their original recruitment order behind them. Card labels distinguish keyboard 1/2/3 from physical CAP 1–4. Field slot badges match the keyboard; Q/E regiment halves share a slot. Unit IDs, HP, ownership, run checkpoint payloads, combat, capacity rules and P2P wire (414/6) are unchanged. The HUD order is derived deterministically from `archetype` and stable `id`; NEVER reorder the live `state.squads` array. See `docs/ROSTER_SELECTION.md`.

Build with `python build.py`, verify with `python tools/verify.py --baseline` (108 Node source-level tests). Direct solo HTML `dist/Veilwards_v423_Solo.html` and itch.io ZIP `dist/Veilwards_v423_Itch_Multiplayer.zip`. Complete v4.22.1 source and release files remain available in `archive/previous_v4_22_1/`; original v4.4 baseline remains archived. Physical browser/Android/2-player testing still required. Preview is explicitly illustrative, NOT captured gameplay.

## v4.22.1 — AoE perimeter opacity hotfix (2026-11-04)

- **Only** the shared ability-area outline was softened from **72%** to **38% opacity** and from 1.9 to 1.35 CSS pixels. The fill remains 15%, so the perimeter stays readable but is less dominant. Both use the same existing fade envelope (hold .78 s after start; fade .45 s).
- The selected character's true screen-space silhouette, selected ground circle, enemy lines, and all gameplay are intentionally untouched. Damage radius and 13-cell radial ground compression are also unchanged.
- Shared source file: `src/engine/04_world_camera_and_rendering.part` constants `SKILL_AREA_OUTLINE_ALPHA` and `SKILL_AREA_OUTLINE_WIDTH`. These can be tuned later without changing any gameplay logic.
- v4.22 complete editable rollback is at `archive/previous_v4_22/`. Multiplayer wire protocol remains 414/6. Validate visually on Android and PC.

## v4.22 — Minimal menu and location-locked skill effects
- Removed extra front-screen marketing copy; kept title, subtitle, AI selection, existing three play options.
- Explicit castX/castZ in terrain-impact and AoE visual events; ripple, slash cue and footprint no longer track later caster motion.
- Three new regression tests (102 total); no gameplay or networking protocol changes.

## v4.21 (2026-11-04) — Outlined AoE and cross-first Skill 1

- Corrected Lone Hero first skill and Vanguard Roundhouse from directional sweep to center-first cardinal-cross / 13-cell diamond compression; kept directional sweep behavior available for future facing-dependent attacks.
- Actual AoE tile footprint has a soft fill and brighter external perimeter, not glowing internal grid seams. Cue holds into the terrain ripple and fades halfway through instead of disappearing early.
- Zero combat/damage/collision/wire changes; 97 Node regression tests. v4.20 source/direct outputs archived as rollback; original v4.4 preserved. Browser/Android/live WebRTC rendering remains to be playtested.

## v4.20 (2026-11-04) — Skill readability and selection ring

- Training-only Lone Hero cards now expand by ability count, with minimum 112px buttons; horizontal scrolling retained on phones.
- Selected ground tile squares replaced by a subtle projected circle. The real selected-character silhouette outline remains unchanged.
- New short-lived class-tinted tiles show exactly which squares successful abilities affect, separately from narrower visual terrain compression; single-target abilities mark their target.
- Slowed tile press/recovery and ripple propagation, preserving immediate skill damage.
- Peer snapshots carry only recent cosmetic area metadata; separate guest presentation clock; normal protocol unchanged.
- 94 source-level regression checks. No live GPU, Android or WebRTC check.

## v4.19 — November 4, 2026 — Training Ground

- Added an independent main-menu **Training Ground** mode (local-only on both distributions), deliberately outside in-memory run lifecycle.
- Flat obstacle-free 19×15 tile arena; no crystal, waves, draft, upgrade shop or victory condition. Camera and real unit movement/skills/AI retained.
- Collapsible unit spawner: place existing offensive/healer hero squads, four regiment types (paired Q/E detachments), lone/champion/legend swordsmen or invulnerable enemy dummies on chosen tiles. Repeated placement supported. Passive/attacking AI switch, heal/revive, clear enemy/all buttons.
- Training bars list all deployments, with a responsive scroll layout. Training-only safety cap: 32 deployments and 36 dummies. Training mode cannot join/host P2P; existing PROTOCOL 414/wire 6 unchanged.
- 7 new regression tests (90 total). v4.18 full editable source and releases preserved for rollback, original v4.4 checksums retained. Browser navigation was blocked so WebGL/Android appearance still requires live testing. See `docs/TRAINING_GROUND.md`.

## v4.18 — Staged skill impacts and 13-tile compression (2026-11-04)

- Added an upward light flash before the 0.30-second action stroke. Terrain does not press until after the slash is finished; damage timing unchanged.
- Stronger downward compression with firm start, rapidly easing recoil and gentle tail. Raised overlap cap to .42, while preserving bounds and zero permanent deformation.
- Circular attacks use illustrated diamond: center (1), four cardinal neighbors (2), eight outer cells (3). Falling Blade stays a small impact, and future square9 remains a true nine-cell helper.
- Sweep slashes retain facing-relative left-to-right progression, now staged after the actual sword VFX.
- Kept peer protocol/wire 414/6; source, Solo HTML and itch ZIP share one build. 82 isolated tests. v4.17 archived; live GPU and cross-device co-op unverified.

## v4.17 — Terrain compression on skills (2026-11-04)

- Cosmetic downward-compression tile ripple and eased recovery. No physics, lasting deformation or route change.
- AoE slash starts on the caster's LEFT and travels RIGHT; center-outward treatment for circular AoEs and future 3×3 attacks. Lone attacks Sweeping Cut, Champion Whirl, Legendfall, Falling Blade; hero Vanguard Roundhouse.
- Client interpolates cosmetic impact timelines received in host snapshots; pause/time scale honored; no multiplayer protocol change.
- Added six new behavior tests (total 78), recovery docs and immediate v4.16 source/binary rollback.

## v4.16 — 2026-11-04: One-shot RTS camera focus

- Double-press a deployment number or double-tap its unit icon/card to pan camera to the unit once; no following and no zoom change. Per-source 340 ms window with held-key repeat ignored. Regiment half icons map to their actual units.
- Selection still happens on first press. Hero portrait taps are selection-only to prevent accidental skill activation on double tap; Q/touch abilities remain.
- Focus stops `F` follow without restoring the previous view, and manual camera control cancels pending focus. Camera is presentation-only; multiplayer stays PROTOCOL 414/wire v6.
- 72 Node regression tests, original v4.4 plus v4.15 rollback archived. Browser/Android/WebRTC runtime visuals not confirmed.

## v4.15 — 2026-11-04: Viewer-Local Selected Unit Follow Camera

- Toggle `F` to ease into a closer camera tracking the locally selected, living squad. Follow also retargets on selection change. Second `F` restores the previous position, yaw, and zoom by easing; left drag, arrow pan, or Home cancels tracking; pinch zoom/scroll or camera rotation remains usable.
- Added accessible `◎` follow camera button on Android/PC and visible pressed state.
- Remapped four-slot Lone Hero's fourth ability from `F` to `Shift+F` (touch dock ability still available); `Q/E/R` skills and Q/E regiment half shortcuts unchanged.
- No battle state or P2P packet changes. Multiplayer protocol remains 414/wire v6; direct solo HTML and multiplayer ZIP from same eight build-time source parts.
- 65 isolated Node tests (58 prior + seven follow/ability contract cases). Real WebGL, Android, WebRTC and camera/outline-at-zoom visual checks remain outstanding.

## v4.14 — 2026-11-04: First Expandable Run Controller + Regiment Five-Model Fix

- Introduced a versioned, in-memory `state.run` with a data-driven encounter registry, objective interface, itinerary, run history, persistent roster/resources checkpoints, and all-owner intermission ready gate.
- Kept the current three-wave gameplay as Encounter 1; Encounter 2 uses the **same** authored 19×15 map with 15% greater enemy count. Roster IDs, regiment partners, health, levels, mutations, supplies and progression carry over; FX, enemy spawns, movement commands and cooldowns reset.
- Host owns checkpoint/transition; guests receive only run metadata, not mutable private checkpoint. Multiplayer PROTOCOL 414, wireVersion 6; earlier room versions are incompatible.
- Fixed actual regiment rendering defect (`i%4` reused station zero for fifth soldier). Each surviving detachment now visibly renders **four soldiers plus one slightly larger center banner carrier**; made pennant moderately larger. Abstract damage attrition remains in `soldiers`/HP even while figures display the full detachment silhouette.
- Added seven source-level regression tests; 57 total. Updated build packaging to eight engine slices. Preserved previous v4.13 source and releases plus original v4.4 checksum baseline. Real browser/Android/live multiplayer remain unverified.

## Veilwards v4.12.2 — November 4, 2026 (true screen-space outline)

- Replaced v4.12/v4.12.1 mesh-expansion selection rim entirely. It was NOT a true outline: it could brighten/visually fatten the figure even at 5.5% scale. No current selection code scales or recolors visible character meshes.
- Selected local squads now render body/head/helmet silhouettes into a separate transparent WebGL mask. A shader composites only the ~1–2px outer border of the mask, never the silhouette interior. Part overlaps are merged before edges are detected; weapons and unit badges are excluded.
- Only selected locally owned living units receive the edge. Enemies and other-player 3D models retain normal materials. The selected ground plate remains as separately requested in v4.9; future camera updates should account for mask resolution.
- The mask pass uses reduced resolution (70% of drawing buffer for touch devices, 85% for desktop) for mobile GPU cost. This adds two renderer passes while a squad is selected. Real Android/desktop WebGL visuals and frame rates **not** verified; CDN is inaccessible in this runtime. Do not call illustrative diagrams screenshots.
- Replaced the previous misleading outline test with checks that assert unchanged figure scale, edge-only shader logic, two-pass compositor and local ownership. **45 regression tests pass.**
- Preserved v4.12.1 binaries and editable source in `archive/previous_v4_12_1/`. No gameplay changes, build-type change or wire/protocol change; both solo and multiplayer outputs regenerated from the same code.

## Veilwards v4.12.1 — November 4, 2026 (outline visual hotfix)

- Corrected v4.12's selected-unit inverted-hull outline, which could paint in front of characters and make them look fat. Reduced horizontal expansion from 24% to 5.5% and vertical expansion from 17% to 4.5%.
- Outline is now opaque, drawn before normal models with depth testing and writing, so the character paints over the interior and the terrain cannot erase the outside rim.
- No changes to picking, unit dimensions, formation mechanics, camera, ground indicators, combat, networking, or saved state. All multiplayer versions compatible with v4.12 (protocol 410).
- Added regression test for outline material/depth/draw-order and maximum visual inflation (44 passing). The effect still needs browser/Android visual inspection.
- Packed v4.12 as the direct rollback, in addition to original v4.4 source. No nested recovery ZIPs.

## Veilwards v4.11 — November 3, 2026

- Refined v4.10 projected picking into compact **torso-centered, screen-projected ellipses** for each member of a squad, respecting formation station offsets and turn hops; elevated spears, bows, banners and floating slot labels do not extend click reach.
- Touch keeps a few extra pixels of tolerance but uses the same body-only rules. This resolves weapon-tip overlap with the units behind it without falling back to a fixed squad-center click. The selected unit's ability to move via empty-ground click, forced right-click and locked pointerdown selection is preserved.
- Three new selection regression tests (36 total).
- Input is local only; multiplayer `wireVersion=5`, PROTOCOL 410, and P2P APP_ID stay compatible with v4.10.
- Preserved entire v4.10 recovery ZIP as a checksummed rollback snapshot. Full desktop/Android browser testing remains necessary.

## Veilwards v4.10 — November 3, 2026

- Fixed unreliable battlefield selection: hit-test rendered formation members (hero/soldiers), on-field labels and touch contact region instead of only the squad-center point.
- A tap on a moving unit selects its identity captured on pointerdown; unit selection takes priority over movement. Empty-ground move and desktop forced right-click still work.
- Regiment field labels switched from numeric A/B to numeric Q/E (e.g., `3Q`, `3E`).
- Expanded actual-source Node tests from 28 to 33 to guard against accidental move orders and selection misses. No combat, march, pathing or network wire data changes.
- Isolated v4.10 multiplayer room identity (PROTOCOL 410, unchanged wireVersion 5) and archived full v4.9 recovery kit for rollback.

# Changelog

## Veilwards v4.9 — November 3, 2026

- Added per-member staggered stance transitions when hero-led formations switch among Balanced, Shieldwall, and Spearhead. Each soldier shifts on a slight delay, hero follows, and repeated orders preserve the interpolated current station. Gameplay stance modifiers still take effect immediately; model movement is cosmetic.
- Reinforced and extended enemy intent routes to up to six upcoming tiles; reconstruct from grid AI when the host/guest state has no full route. Public, coral, low-emphasis strokes remain capped to ten unique approaches, no destination tint, and only for enemies traveling (not engaged).
- Removed unconditional on-ground green regiment disc. Only the selected owned squad gets an under-unit selection tile, and only its destination is tinted; the healing zone remains a separate neutral shared indication. Owner-only lines remain visible without revealing other players' orders.
- New stance animation fields in host/guest snapshots; wire v5, PROTOCOL 49, separate P2P app identity.
- Added six regression tests (28 total) for stance sequencing/repeated switches, exemptions, network persistence, route fallback, and selection-only lighting. Preserved complete v4.8 ZIP with SHA-256.
- Actual Android, browser screenshot, full combat and live multi-peer tests remain pending; illustrated preview is a diagram only.


## Veilwards v4.8 — November 3, 2026

- Brought enemy movement in line with the allied v4.7 march experience: accelerate, cruise, brake, and prepare hard turns rather than instantly taking full movement speed. Kept standard, brute, and swift types distinct (brute heaviest; swift quicker).
- Enemy attacks retain rapid target-facing, without the longer marching-turn delay. Spawn counts, damage, HP, AI targeting priorities, and waves unchanged; player/enemy balance needs actual playtesting.
- Added soft coral enemy-path preview: 2 upcoming waypoints, at most 10 simultaneously, duplicates coalesced, 0.095 alpha, no tile fill. Enemies' route forecasts are public for all players; friendly player path lines stay private per owner.
- Expanded compact enemy network fields to include turning progress and current move velocity; guest prediction respects these fields. Updated wireVersion to 4 and room PROTOCOL to 48 / new app ID to prevent incompatible clients.
- Added 3 enemy movement/overlay/network regression tests (22 total). Archived the entire v4.7 recovery ZIP with SHA-256 for rollback.
- Verification covers static JS/HTML, 22 source-driven tests, deterministic dual build ZIP, original and prior recovery checksums. Browser navigation still blocked, so preview is illustrative rather than actual WebGL output.



## Veilwards v4.7 — November 3, 2026

- Switched host-side squad travel from full-speed instantaneous grid stepping to a turn-preparation, acceleration, cruising, and braking movement controller. Three movement profiles: hero-led infantry, two-half regiments, and lone heroes; knight regiments have a mounted pace bonus. Formation speed multipliers still apply. Combat and attacks remain host authoritative.
- Separate `heading` (formation orientation) from `bodyHeading` (rapid face toward nearest enemy or source of recent damage). Large movement turns have hop/pivot animation and briefly hold the unit in place, while combat reactions stay fast and do not automatically reorganize ranks.
- Procedural station interpolation for hero+army squads: correct Shieldwall hero-rear and Spearhead hero-front layouts; 90° turn members take new stations independently, 180° reversal front/back ranks exchange with slight crossing lanes. Regiment and lone-hero exceptions preserved.
- All `kind:'bow'` visual strikes take a parabolic world-height path; bow damage continues to land immediately in gameplay, unaffected by visual flight.
- Multiplayer advanced to wireVersion 3, PROTOCOL 47 and dedicated app ID; compact snapshot includes body facing/turn/march fields. Guest-side prediction uses same stepper; older clients intentionally do not connect to v4.7 rooms.
- Added six isolated source-level tests (19 total) for momentum and braking, formation stations/180 maneuvers, rapid combat facing, arced arrow heights, and compact network fields.
- Preserved v4.6 full recovery ZIP with SHA-256 under `archive/prior_v4_6/` (in addition to archived v4.4/v4.5).
- Schematic release preview, not a browser screenshot: local HTTP navigation blocked by administrator in automated browser. No real-device Android/PC/online QA claimed.


## Veilwards v4.6 — November 3, 2026

- Reduced owned-path FX stroke alpha from .26 to .13 and thickness, and added a deliberate, slow 5 px/sec dash offset. Replaced endpoint circle with a subtle fill (.10) and outline (.16) over the final destination tile. These are still viewer-owner only and absent from P2P serialization.
- Crystal center tile `(6,5)` now emits a faint mint healing zone across all accessible tile centers within Euclidean radius 2. Living, active allied squads of all player owners heal 5 HP per game-second during authoritative combat update. Cannot revive, overheal, or repair the beacon. The original crystal geometry remains.
- Mira healer hero and four-soldier party now guaranteed in each player's post-wave supply shop for three supplies; keeps v4.4 healer mechanics and starting draft limited to combat-capable types.
- Added 4 source-driven tests (13 total), including map tint coverage, heal boundary/combat/pause/death and shop recruitment and automatic/active healer ability. No network schema or protocol changes.
- Made multiplayer ZIP timestamps reproducible across builds and added current-release SHA-256 verification.
- Archived full v4.5 release kit as rollback and kept original v4.4 SHA-256 archive intact.
- Rebuilt solo and itch.io variants from one shared source; created a labeled illustrative preview, not a browser screenshot. External navigation restrictions prevented a live browser capture; real device QA still required.

# Changelog

## Veilwards v4.5 — November 3, 2026

- Drew low-alpha class-colored dotted movement intention lines on top of battlefield (FX canvas), visible exclusively for units owned by the current player, including host and guest perspectives.
- Guests keep their issued full route endpoint locally to bridge snapshots that transmit only the next two waypoints. Never send that overlay map to other peers; expire rejected movement trails.
- Added compact field badges that show deployment slot numbers: `1`, `2`, `3–4`, regiment `1A`/`1B`, and allied `P2·1` prefixes where needed.
- Context-sensitive keyboard regiment micro: selected regiment `Q` selects Alpha; `E` selects Bravo. Hero abilities remain Q/E/R/F. Mobile controls unchanged. Keep Shift+slot as legacy shortcut.
- Added 9 Node regression tests for path legality, ownership, field labels, unit controls, wave scaling, deployment cap, compact P2P serialization. Integrated into verifier.
- Both solo HTML and itch.io P2P ZIP rebuilt from same source; v4.4 originals remain unmodified.
- Renamed current release files and display labels to v4.5 (P2P APP_ID/PROTOCOL deliberately unchanged for wire compatibility).
- Added **illustrative preview**; real browser/Android/peer QA is still outstanding.

## Recovery organization pass — November 3, 2026

- Recovered and archived original v4.4 source and both release files, plus v4.4 visual preview.
- Extracted inline CSS from source markup into `src/styles.css` and a non-runtime `index.template.html`.
- Split the original single JS IIFE into seven build-time `.part` sections; concatenation originally reconstructed the v4.4 JS exactly.
- Added `build.py`, `tools/verify.py`, architecture, game design, decisions, QA, roadmap and recovery handoff.
- No feature/gameplay/renderer/network behavior intentionally changed in recovery pass. No runtime ES module split yet.

## Veilwards v4.4 — preserved original November 3, 2026

See `archive/original_v4_4/README.md` and binary SHA-256s in `BASELINE_MANIFEST.json` for the original release.


## v4.12 — readability without reducing battlefield model count
- Local slot HUD remains; all other players/AI are represented by their owner-colored **small HUD dot only**. All models, weapons, and attacks remain present.
- Local selected torso/head silhouette stronger; nonselected outlines disabled.
- Camera-side fade on obstructing terrain blocks, locally and smoothly, no shared-material mutation.
- Formation exchange trajectories widened and staggered; reverse march keeps crossing members in separated curved lanes.
- Tests expanded to 43; current multiplayer packet contract unchanged. Lightweight recovery kit includes immediate v4.11 rollback without nested ZIPs.

## v4.13 — 2026-11-04 — movable camera + larger arena

- Increased arena from 13×10 to 19×15, moved crystal and allied spawn/AI positions, preserved central obstacle shape with new outer obstacles.
- Updated render projection, occlusion, hard-shadow bounds, effects and all beacon targeting to the new coordinates.
- Camera controller: pan/zoom/orbit/reset, input-safe touch gestures and PC shortcuts, compact 4-button dock, portrait FX alignment.
- Network APP_ID/PROTOCOL 413 required because map semantics changed; v5 snapshot shape remains.
- Added six actual-source map and input regression tests (51 total).
- No gameplay balancing claims yet: wave travel time, 4-player performance and visual correctness await live QA.
