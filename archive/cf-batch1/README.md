> **CURRENT: Combat Foundations Batch1 Development Candidate, based on v4.45.1.** Start with [docs/START_HERE_BATCH1.md](docs/START_HERE_BATCH1.md). Unnumbered candidate,447 tests (403 retained/13 numerical adaptations,44 new). Current tools emit candidate artifacts. Rollback/v4.45.1 is immutable. Stop after Batch1. The remainder below is historical.

> **CURRENT: Veilwards v4.45.1. Start with [docs/START_HERE_v4451.md](docs/START_HERE_v4451.md).** This kit emits v4451 artifacts and has403 tests (372 retained/17 adapted,31 new). Current handoff overrides older four-group, hero-first and dead-group-reuse instructions. Original v445 is untouched in rollback/v4.45. The remainder below is historical.

# Veilwards v4.45 — Multi-Selection & Persistent Control Groups

Start at [START_HERE_v445](docs/START_HERE_v445.md), [AI handoff](docs/AI_HANDOFF_v445.md), [changelog](docs/CHANGELOG_v445.md), and [test results](docs/TEST_RESULTS_v445.md).

Build: `python build.py`; tests: `node --test --test-reporter=tap tools/regression.test.mjs`; verifier: `python tools/verify.py`. Expected **372 pass =326 existing (13 adapted) +46 new**. Both releases share src. Untouched v444 rollback in rollback/v4.44/.

Groups use stable IDs and persist throughout one run. Ctrl+1–4 Set, Shift+1–4 Add, 1–4 recall; touch group menu/buttons and card checkboxes supported. Other players keep team-colored circles. Focused-only skills; stop before advanced Q/E routing.

**Physical Android/live WebRTC remain unverified, including v440 F3.** Historical instructions below are provenance; use v445 entry point for current tools/filenames/recovery.

## Historical README preserved

# Veilwards v4.44 — Tactical Control & Movement Refinement

Start at [START_HERE_v444](docs/START_HERE_v444.md), [AI handoff](docs/AI_HANDOFF_v444.md), [changelog](docs/CHANGELOG_v444.md), [tests](docs/TEST_RESULTS_v444.md), and [Patrol Scout root cause](docs/PATROL_SCOUT_ROOT_CAUSE_v444.md).

`python build.py`; `node --test --test-reporter=tap tools/regression.test.mjs`; `python tools/verify.py`. Expected **326 pass = 290 existing (10 adapted) +36 new**. Original v443 is untouched in rollback/v4.43/. Z/X/C tactics are one-use; Shift+Z/X/C retains formations. No Phase 3.

**Live WebRTC / physical Android remain unverified, including v440 movement.** Historical instructions below are provenance; use the v444 entry point for current filenames/build/recovery.

## Historical README preserved

# Veilwards v4.43 — Advanced Controls Phase 2

Read [START_HERE_v443](docs/START_HERE_v443.md), [AI handoff](docs/AI_HANDOFF_v443.md), [changelog](docs/CHANGELOG_v443.md), [test results](docs/TEST_RESULTS_v443.md) and [Phase 2 contract / remaining work](docs/ADVANCED_CONTROLS_PHASE2_v443.md).

Build: `python build.py`. Tests: `node --test --test-reporter=tap tools/regression.test.mjs`. Verify: `python tools/verify.py`. Expected **290 pass (255 existing, 5 updated; 35 new)**. Both releases share src/. Original v442 is untouched under rollback/v4.42/.

Provisional defensive radii are centralized in engine part 02: detection 3 / pursuit 4.5 tiles. The selected circle is the actual pursuit boundary. No multi-selection/control groups/new Q/E routing. Stop after Phase 2.

**Real WebRTC and physical Android remain unverified, including v440's movement correction.** Earlier README/version/build/recovery instructions below are historical.

## Previous README preserved

# Veilwards v4.42 — Phase 1 manual targeting

Start at [docs/START_HERE_v442.md](docs/START_HERE_v442.md), then [AI handoff](docs/AI_HANDOFF_v442.md), [changelog](docs/CHANGELOG_v442.md), [test results](docs/TEST_RESULTS_v442.md), and [remaining phases](docs/ADVANCED_CONTROLS_REMAINING_PHASES.md).

`python build.py`; `node --test --test-reporter=tap tools/regression.test.mjs`; `python tools/verify.py`. Expected **255 passing tests (226 retained +29 new)**. Both editions share `src/`. Rollback: original v441 under `rollback/v4.41/`. Only manual targeting is delivered; stop before Phase 2. Optional capability/metadata preserve legacy wire layout and controls; live mixed-version WebRTC is unverified.

**v440 movement correction still needs real WebRTC and physical Android testing. This release does not close that gap.** Historical README text below is provenance, not current build/recovery instructions.

## Previous README preserved

# Veilwards v4.41 — F4 reward description correction

Read [docs/START_HERE_v441.md](docs/START_HERE_v441.md), [docs/AI_HANDOFF_v441.md](docs/AI_HANDOFF_v441.md), and [docs/CHANGELOG_v441.md](docs/CHANGELOG_v441.md).

Build: `python build.py`. Test: `node --test tools/regression.test.mjs`. Verify: `python tools/verify.py`. Expected: 226 passing tests (212 retained + 14 new). Only engine section 05 presentation data/formatting changed. No combat, balance, protocol, input or roster changes. Untouched v440 rollback is under `rollback/v4.40/`.

**v440's multiplayer movement correction still requires real WebRTC and physical Android verification. This update does not resolve that testing gap.**

## Historical README retained below

# Veilwards v4.40 — F3 guest movement presentation correction

Start at [docs/START_HERE_v440.md](docs/START_HERE_v440.md). Build with `python build.py`; run `node --test tools/regression.test.mjs` and `python tools/verify.py`. There are 212 tests: 202 retained from v439 plus 10 F3 tests. Outputs use v440 filenames; protocol 438 / wire 10 remain unchanged. Untouched immediate rollback is under `rollback/v4.39/`.

## Historical README below

# Veilwards v4.39 — Complete Recovery Kit

**Start here: [docs/START_HERE_v439.md](docs/START_HERE_v439.md).**

Controlled maintenance from original v4.38: F1 Training Clear all delayed-arrow cleanup and F2 formation validation only. F3/F4 remain open. Gameplay numbers, visuals, controls, targeting, protocol 438, wire 10 and app ID v438 are unchanged.

Build: `python build.py`. Verify: `node --test tools/regression.test.mjs` then `python tools/verify.py` (202 tests: 200 existing + 2 new).

Releases: `dist/Veilwards_v439_Solo.html` and `dist/Veilwards_v439_Itch_Multiplayer.zip`. Recovery packaging: `python tools/package_release.py`. Immediate untouched baseline: `rollback/v4.38/`, including the original uploaded recovery ZIP, Solo HTML, multiplayer ZIP and v438 manifest. v437 history remains inside that original recovery ZIP.

The audit documents in `docs/` are preserved v438 records; use the v439 entry point for current status and validation procedures. Physical Android, live WebRTC and itch.io deployment remain unverified.

---

## Historical README retained below

## CURRENT v4.38 — 2026-11-08

Phase 2 mixed General Upgrade batch 3: Lone Hero **Regeneration** (5s no fighting, then 1% max HP/s, single rank), Mira **Additional Healing** (1/2 extra Secondary heals at 70%, 2 ranks, lowest HP percentage), Regiment **Veterancy Training** (1–3 additional Secondary attacks at full surviving power, 3 ranks). Bran Blocking Presence becomes **3x3 / 35% speed / first 3 locks** (no root); melee/Swords Regiment Intimidating Banner becomes **3x3 AoE / 50% speed / unlimited enemies**; stronger slow wins, no stacking. Patrol Scouts walk slowly through Bran's zone instead of stopping. Upgrades in normal rewards and Training Ground. Multiplayer protocol 438 / snapshot schema 10; 200/200 Node regression tests. No performance optimization or Ascension. See `docs/PHASE2_GENERAL_UPGRADES_v438.md`. Real-device WebGL, Android and WebRTC still require testing.

## CURRENT v4.37 — 2026-11-07

Local-only Training Ground **Patrol Scout**: choose it under Enemy dummy, place it, and it repeatedly marches along a straight path of up to six tiles and back without chasing or attacking. Works even when other dummies are passive; Bran root pauses without clearing its route, Intimidating Banner slows it, Reset Combat Test returns it to the original start, and Clear enemies removes it. Uses existing movement pipeline. **192/192** automated source tests. Multiplayer app/protocol 437, wire schema unchanged. No performance, Ascension or campaign adjustments. See `docs/PHASE2_TRAINING_PATROL_v437.md`. Live WebGL/Android/WebRTC remains unverified.

## CURRENT v4.36 — 2026-11-07

Phase 2 tactical-control upgrade batch: **Lone Hero Movement Training** (+10% normal marching, one rank), **Bran Blocking Presence** (fixed first-three enemy immobilization within 3 tiles, attack permitted), and **Melee Regiment Intimidating Banner** (50% movement within 2 tiles of each Q/E detachment, never stacks). All three in normal odd-stage rewards + local Training Ground. Passive auras update at 5 Hz with per-step movement enforcement. Thin enemy status circles and source-filterable Training log triggers; multiplayer protocol 436 / wire v9, new enemy status bits. **186/186** source regression tests passed. No performance/shadow overhaul or Ascension work. Live Android/WebGL/WebRTC still requires testing. Full v4.35 rollback in `rollback/v4.35/`. See `docs/PHASE2_BATTLEFIELD_CONTROL_v436.md`.

## CURRENT v4.35 — 2026-11-07

Phase 2 Training Ground combat log maintenance: independent **Clear log** and Refresh buttons, fixed Reset Combat Test repaint while scrolled, recovery from stale actor filters, stable expanded log details, clear-all consistency and record counts. **180/180 automated tests passed.** Gameplay, damage numbers, shop mechanics, army sizes, deferred performance optimizations and Ascension remain unchanged. Multiplayer build protocol 435 / room v435. See `docs/PHASE2_TRAINING_LOG_v435.md` and `docs/DEFERRED_ADVANCED_RTS_CONTROLS.md` for requested future advanced squad targeting, multi-selection and attack-move.

Build with `python build.py`; test with `node --test tools/regression.test.mjs`, or after release with `python tools/verify.py`. Android/WebGL and WebRTC still require real-device testing.


## v4.34 — 2026-11-07

Phase 2 general upgrade expansion: Lone Hero Damage Training (+10% additive per rank up to +50%, all damaging actions); Wren Piercing Strike (every fifth Main Attack replaces normal with one five-tile line for 70% effective Warband power per enemy, already casualty-scaled); Regiment Inspired Strike (every third Main Attack independently for Alpha/Bravo; 10–40% surviving power; center Main impact + FOUR cardinal neighbor Secondary splash, kills do not cancel). Normal odd-stage rewards and Training Ground both support all three. **174/174** source-level tests green. Multiplayer protocol 434 and room app ID v434. Performance optimization and Ascension deliberately postponed. Details: `docs/PHASE2_GENERAL_UPGRADES_v434.md`. Real-device WebGL/Android/WebRTC QA pending.

## CURRENT v4.33 — 2026-11-07

Solo AI scheduling/path safeguards, nearest-target update reductions, fewer shadow-casting accessories while preserving all soldier models and animations, plus sustained-FPS diagnostics in the existing combat HUD. Regression suite **169/169 passed**. Protocol 433 / wireVersion 8 / checkpoint schema 2. Root cause of original ally freeze and performance improvement on Android/4-player multiplayer require real-device verification. See `docs/AI_AND_PERFORMANCE_v433.md`. Full v4.32 rollback at `rollback/v4.32/`.

## CURRENT v4.33 — 2026-11-07

Unified three-card random shop (recruit Warbands/Regiments or promoted Lone Hero), single-use offers, player-independent shop rolls, confirmation/Cancel before spending, roster retirement side menu and discounted rerolls when an unpurchased offer becomes invalid. Separate odd-stage general upgrades and +3 wave supplies remain intact. Rerolls currently use provisional **2 supplies** (discounted **1 supply**). One +1-supply fallback per wave shop when the eligible distinct offer pool has fewer than three options. Protocol **432**, wire version **8**, checkpoint schema **2**. **164/164** automated checks pass; Android/WebGL/WebRTC device testing still pending. See `docs/PHASE2C_THREE_CARD_SHOP_v432.md`. Full v4.31 rollback now included in `rollback/v4.31/`.

## CURRENT v4.31 — 2026-11-07

Phase 2B Stage Rewards: three selectable general-upgrade cards after odd-numbered encounter final waves; per-player host-authoritative confirmation, waiting status, expandable live damage calculations, collected-upgrade ledger, and host-controlled shop Ready/Start. Original +3 supplies per wave retained, paid stat upgrades removed. Fresh players may join only during a shop with no retrospective upgrades; secure reconnection is not implemented. Protocol 431, wire version 7, checkpoint schema 2. **159 automated tests passed**, live WebGL/Android/WebRTC unverified. Previous v4.30 source and playable packages are preserved in `rollback/v4.30/`. See `docs/PHASE2B_CONFIRMED_DECISIONS_v431.md`.

## CURRENT v4.31 — 2026-11-07

Phase 2B Stage Rewards: three selectable general-upgrade cards after odd-numbered encounter final waves; per-player host-authoritative confirmation, waiting status, expandable live damage calculations, collected-upgrade ledger, and host-controlled shop Ready/Start. Original +3 supplies per wave retained, paid stat upgrades removed. Fresh players may join only during a shop with no retrospective upgrades; secure reconnection is not implemented. Protocol 431, wire version 7, checkpoint schema 2. **159 automated tests passed**, live WebGL/Android/WebRTC unverified. Previous v4.30 source and playable packages are preserved in `rollback/v4.30/`. See `docs/PHASE2B_CONFIRMED_DECISIONS_v431.md`.

## CURRENT v4.30 — 2026-11-06

Keyframe-accurate ripple timing: 29.97fps, 10-frame press + 31-frame recovery, 5-frame cohort offsets; reference-derived easing unchanged. Whirlwind keeps red/blue/yellow/purple cross order; Wide Slash keeps 3 lateral cells. No gameplay balance changes. Protocol 417; 150 source regression tests. v4.29–v4.23 full rollback retained. See `docs/PHASE2_KEYFRAME_TIMING_v430.md`. Live Android/WebGL and WebRTC remain unverified.

## CURRENT v4.29 — 2026-11-06

Reference-video guided ripple animation. Whirlwind now uses four visual cohorts (center red → blue cross → yellow diagonals → purple outer cross, 13 tiles), 60%-overlapping starts, sharp press/soft rebound. Wide Slash keeps its three transverse cells, with the same faster motion profile. Protocol 416; 148 tests. Playable effects and stage shop otherwise unchanged. Old v4.28 through v4.23 recoverable; see `docs/PHASE2_VIDEO_RIPPLE_REFERENCE_v429.md`. Live WebGL/Android/WebRTC remain unverified.

## Archived v4.28 — 2026-11-06

Wide Slash hits **three adjacent transverse tiles one row ahead**, with a horizontal left-to-right sword stroke. Both skill ripples have independent tile/ring lifetimes, with the next starting at 60% of the previous FULL down/up animation. Individual ripple movements are 15% faster than v4.27; Whirlwind remains center-out and queues one final ripple. Multiplayer protocol 415. **146 isolated regression tests**; verify with `python build.py && python tools/verify.py`. Standalone Solo HTML + separate itch.io Multiplayer ZIP + complete Recovery Kit ZIP. Prior v4.27 full rollback at `rollback/v4.27/`; v4.26 through v4.23 also retained. No roguelite reward interface yet. Browser/WebGL/Android/real WebRTC unverified. See `docs/PHASE2_PLAYTEST_FIXES_v428.md`.

# Veilwards v4.27 — Phase 2 Follow-up Fixes

**Current release:** 3-tile forward Wide Slash, adjusted Whirlwind ripples, local-only 1-second active-skill toggle, scroll stabilization and safer unit selection. See `docs/PHASE2_PLAYTEST_FIXES_v427.md`.

# Veilwards v4.26 — Phase 2 Playtest Corrections

**Latest corrective build:** fixes user-reported Wide Slash ground footprint, Lone Hero basic attack, and Whirlwind one-time post-motion terrain wave with linear 60%-staggered rings. See `docs/PHASE2_PLAYTEST_FIXES_v426.md`. This is still a Training Ground-first Phase 2 build; stage rewards are not installed.

# Veilwards v4.25 — Experimental Phase 2 Training Build

**Experimental playable source/build, NOT hardware-certified.** The three approved general upgrades and their Training Ground controls are implemented. Stage reward integration is deliberately deferred. Read `docs/PHASE2_APPROVED_DECISIONS.md` and `docs/PHASE2_IMPLEMENTATION_STATUS_v425.md` before edits.

**Current build:** `python build.py` produces the standalone `dist/Veilwards_v425_Solo.html` and separate `dist/Veilwards_v425_Itch_Multiplayer.zip`. **Validation:** `python tools/verify.py` (135 source-level tests plus release/rollback checksums). **Rollback:** untouched v4.24 in `rollback/v4.24/`, and earlier v4.23 in `rollback/v4.23/`. Actual game WebGL, touch, and WebRTC need device-level testing.

**Historical release notes below** describe the old v4.24/v4.23 versions and must not be mistaken for the current v4.25 implementation.

# Veilwards v4.24 — Phase 1 Upgrade Framework

**Phase 2 design correction (2026-11-06):** Kael is the spear-wielding lancer. His ready Coordinated Attack triggers from a successful **spear hit** against the furthest eligible enemy inside his normal two-tile range, not from an arrow. This documentation-only correction is in `docs/PHASE2_KAEL_SPEAR_CORRECTION.md`; all v4.24 binaries and Phase 1 behavior remain unchanged.

**Status:** Combat/upgrade architecture only. The three example general upgrades are registered but **disabled**, and no new reward interface appears yet. Existing v4.23 gameplay remains playable. See `docs/UPGRADE_FRAMEWORK_PHASE1.md` for source contracts and `docs/GENERAL_UPGRADES_CONFIRMED_RULES.md` for user-approved mechanics to implement in Phase 2.

**Build:** `python build.py` → `dist/Veilwards_v424_Solo.html` and `dist/Veilwards_v424_Itch_Multiplayer.zip`.
**Tests:** `node --test tools/regression.test.mjs` (123 checks); standalone verify: `python tools/verify_phase1.py`.
**Recovery:** This kit includes a complete editable v4.24 tree, playable v4.24 files, and a byte-identical v4.23 rollback source and binaries. Previous full v4.23 historical recovery remains separate to avoid nesting ZIP histories.

---

## CURRENT RELEASE — v4.23 (November 4, 2026)

**Compact keyboard roster / capacity separation.** One selectable squad always consumes ONE keyboard number, even when a Lone Hero consumes two, three, or four physical capacity points. New recruits of archetypes `hero` or `lone` appear at the front of each player's HUD, newest hero first, while regiments remain in their original recruitment order behind them. Card labels distinguish keyboard 1/2/3 from physical CAP 1–4. Field slot badges match the keyboard; Q/E regiment halves share a slot. Unit IDs, HP, ownership, run checkpoint payloads, combat, capacity rules and P2P wire (414/6) are unchanged. The HUD order is derived deterministically from `archetype` and stable `id`; NEVER reorder the live `state.squads` array. See `docs/ROSTER_SELECTION.md`.

Build with `python build.py`, verify with `python tools/verify.py --baseline` (108 Node source-level tests). Direct solo HTML `dist/Veilwards_v423_Solo.html` and itch.io ZIP `dist/Veilwards_v423_Itch_Multiplayer.zip`. Complete v4.22.1 source and release files remain available in `archive/previous_v4_22_1/`; original v4.4 baseline remains archived. Physical browser/Android/2-player testing still required. Preview is explicitly illustrative, NOT captured gameplay.

## Current release: v4.22.1

AoE outline reduced to 38% opacity and 1.35 CSS-pixel width; 15% fill and all other visuals/gameplay unchanged. Run `python build.py` and `python tools/verify.py --baseline`. Full previous v4.22 editable release is archived in `archive/previous_v4_22/`.

## CURRENT RELEASE — v4.22 (November 4, 2026)

**Minimal title menu and cast-anchored skill effects.** Main menu displays only **VEILWARDS**, **RTS - Roguelite**, the existing AI-player dropdown, and the Training Ground / Single Player / Multiplayer buttons. Promotional subtitle and miscellaneous descriptive text were removed. The no-network solo build still hides the Multiplayer button as before.

**Cast-location lock:** v4.22 queues each terrain impact and skill-area highlight with explicit `castX`/`castZ` world-space coordinates captured at the instant the skill is used. Ground compression, wind-up/circular slash visuals, and the outlined AoE indicator all resolve from the captured origin, not live squad/target position. **Even if the caster moves during the 0.43-second pre-ripple delay, the wave stays on the original impact location**. Targeted abilities (e.g. Falling Blade) anchor to the target's cast-time location. The existing x/z fields remain for older event consumers and wire payloads; `impactOrigin` uses castX/Z with backward-compatible x/z fallback. Damage, cooldowns, camera, gameplay positions, and P2P protocol 414 / wire v6 are unchanged.

Build with `python build.py`; verify with `python tools/verify.py --baseline` (**102 automated Node regression tests**). Both editions share the same nine engine source sections. Solo HTML: `dist/Veilwards_v422_Solo.html`, itch.io multiplayer: `dist/Veilwards_v422_Itch_Multiplayer.zip`. Full v4.21 source and release binaries are preserved at `archive/previous_v4_21/`; original v4.4 checksum baseline stays intact. Read `docs/MENU_AND_CAST_ANCHOR.md`. True WebGL/Android and cross-device multiplayer need device testing; screenshots must be actual capture or clearly labeled illustration.

## CURRENT RELEASE — v4.21 (November 4, 2026)

**Skill silhouette and cross-ripple update:** The actual **all-round** abilities (`Sweeping Cut` and Vanguard `Roundhouse`) use a center-first radial/cross terrain compression, never left-to-right directional sweeping. All-round large impacts use center (1), four adjacent cardinal cells (2), and eight outer diamond cells (3). Facing-relative `sweep` remains in the engine exclusively as an extension point for future genuinely directional attacks. The visible early attack stroke for these round abilities is circular, matching the damage footprint.

**AoE clarity:** The actual affected tiles have low-opacity fill (.15), plus a stronger (.72) **external perimeter** outline; internal grid edges are not drawn. Starts with compression at .430 s, holds for .78 s (until skill age 1.21 s), and fades over the next .45 s (gone by age 1.66 s). The 13-cell **compression** shape stays separate from the true Euclidean **damage** radius, which is what the highlight traces. Combat damage/cooldowns, pathfinding, actual terrain, run progression, multiplayer wire protocol (414/6) are unchanged.

Use `python build.py && python tools/verify.py --baseline` (97 isolated Node regression tests). Source: nine ordered engine `.part` slices; outputs: `dist/Veilwards_v421_Solo.html` and `dist/Veilwards_v421_Itch_Multiplayer.zip` from the same source. v4.20 complete source and release binaries archived in `archive/previous_v4_20/`; original v4.4 backup intact. See `docs/BATTLEFIELD_CUES.md` and `docs/TERRAIN_COMPRESSION.md`. Real WebGL, Android and live multiplayer need manual playtesting; diagram is not a screenshot.

## CURRENT RELEASE — v4.20 (November 4, 2026)

**Training Ground readability:** Training Lone Hero cards expand with ability count (2–4) and horizontally scroll instead of squeezing abilities into a 260px width. Champion/Legend four-skill buttons remain touch-sized. **Selected unit floor cue:** a thin, subdued projected **circle** replaces the old two-cube selection tile; the separate working v4.12.2 silhouette outline is unchanged. **Skill AoE cue:** after the slash, actual Euclidean damage-range tile cells briefly tint in class color; targeted strike/healing abilities show only their single target cell. This overlay is *different* from the stylized 13-cell diamond terrain depression. **Longer compression wave:** directional slash moves left→right in up to 0.42s; radial ring delays are 0/.205/.410s; press .155s and ease-out recovery .87s. Immediate skill damage, collision, pathfinding and world height unchanged.

Use `python build.py && python tools/verify.py --baseline` (**94** isolated automated tests). Source: nine engine slices; solo `dist/Veilwards_v420_Solo.html`, multiplayer `dist/Veilwards_v420_Itch_Multiplayer.zip` (same PROTOCOL 414, wire v6; visual events are optional). v4.19 complete source and direct releases retained at `archive/previous_v4_19/`; original v4.4 preserved. See `docs/BATTLEFIELD_CUES.md`, `docs/TERRAIN_COMPRESSION.md`, and `docs/TRAINING_GROUND.md`. Browser/Android/real WebRTC remains unverified; illustrative previews are not gameplay screenshots.

## CURRENT RELEASE — v4.19 (November 4, 2026)

**Training Ground:** A distinct, indefinitely replayable **local-only** simulation with a flat 19×15 arena, direct ally/unit spawner, invulnerable standard/brute/swift enemy dummies, and an optional enemy-attack toggle. No draft, wave, shop, upgrades, victory, or run checkpoint; active unit skills and movement still work. Ally cap 32 deployments / dummy cap 36 for mobile safety. See **`docs/TRAINING_GROUND.md`** and `docs/KNOWN_RISKS.md`. Current source has **nine** ordered engine `.part` files concatenated into one runtime lexical scope. Rebuild with `python build.py` and verify `python tools/verify.py --baseline` (**90 tests**). Solo `dist/Veilwards_v419_Solo.html`, multiplayer `dist/Veilwards_v419_Itch_Multiplayer.zip` (normal online play unchanged; training is local only). Rollback: `archive/previous_v4_18/`; original v4.4 intact. No browser/Android/live WebRTC validation: a schematic is not a screenshot.

## CURRENT RELEASE — v4.18 (2026-11-04)

**Staged skill impacts:** a brief upward flash, ~0.30s slash/circle cue, then stronger and more sharply eased *downward* terrain compression. Radial area uses the user's 13-tile diamond illustration (center, four adjacent, eight outer); sweeping AoEs travel from caster left to right. Combat damage/geometry do not change. Build `python build.py`, verify `python tools/verify.py --baseline` (**83** automated tests). Solo `dist/Veilwards_v418_Solo.html`; itch multiplayer `dist/Veilwards_v418_Itch_Multiplayer.zip`. Source and direct playable files for v4.17 archived in `archive/previous_v4_17/`. See `docs/TERRAIN_COMPRESSION.md`. Protocol 414/wire v6 unchanged, actual WebGL/Android/live co-op still need playtesting.

## CURRENT RELEASE — v4.17 (2026-11-04)

**Current source:** eight ordered `src/engine/*.part` slices; build with `python build.py`; verify with `python tools/verify.py --baseline` (78 source-level regression tests). Direct solo HTML and multiplayer itch.io ZIP are built from the same source. New skill-triggered **visual-only terrain compression**: AoE slashes send a LEFT-to-RIGHT wave relative to the caster's actual facing; radial / future 3x3 areas compress center first. Terrain/gameplay coordinates are unchanged. No new physics or map features. See `docs/TERRAIN_COMPRESSION.md`. v4.16 source and playable files are preserved at `archive/previous_v4_16/`. PROTOCOL=414 and wire v6 unchanged. Actual browser rendering, Android and WebRTC playtest required.

## CURRENT RELEASE — v4.16 (November 4, 2026)

Viewer-local one-shot RTS camera centering: double-tap a unit's HUD icon/card or double-press its corresponding 1–4 key to smoothly center ONCE at the unit's captured position. Unlike F follow, camera stops. Camera zoom/yaw unchanged. Mobile HUD double tap safe from browser zoom. Hero portrait taps now select only (Q/touch skill button still casts). 72 source-level tests, protocol remains 414, wire v6.

Build with `python build.py` then verify with `python tools/verify.py --baseline`. Files: `dist/Veilwards_v416_Solo.html` and `dist/Veilwards_v416_Itch_Multiplayer.zip`. See `docs/CAMERA_RECENTER.md` for precise contract, `docs/CAMERA_FOLLOW.md` for F follow, and `docs/KNOWN_RISKS.md` for unverified runtime behavior. v4.15 source/binaries in `archive/previous_v4_15/`; v4.4 original unchanged.

## CURRENT RELEASE — v4.15 (November 4, 2026)

**New:** `F` toggles a smoothly zoomed follow camera for your currently selected *living owned* squad, with automatic retargeting when the selection changes. Press `F` again to ease back to the exact previous view; manual drag, arrow pan, or Home reset disengages follow. Touch users have an `◎` follow button in the camera dock. Zoom/rotation remain available while following. The camera is presentation-only, not replicated to peers. **Fourth Lone Hero ability moves from F to Shift+F**; its touch skill button remains available.

Use `dist/Veilwards_v415_Solo.html` or `dist/Veilwards_v415_Itch_Multiplayer.zip`. Build with `python build.py` and verify with `python tools/verify.py --baseline` (**65 isolated tests**). Full v4.14 rollback under `archive/previous_v4_14/`; original v4.4 under `archive/original_v4_4/`. v4.14's in-memory two-encounter run remains unchanged, and all players can retain the same PROTOCOL 414 rooms. Live browser/Android/WebRTC still requires manual validation.

## CURRENT RELEASE — v4.14 (November 4, 2026)

**New:** a genuine two-encounter *in-memory* run lifecycle, intermission/party-ready handoff, versioned persistent roster and resources checkpoint, stage/objective registries for future extension, and a regiment geometry fix (five distinct visible figures per detachment and a modestly larger banner). Stage 2 intentionally reuses Outpost 07 with a 15% enemy-count increase; no new world or node map yet. **The run does NOT survive page reload**; no save/restore or live P2P smoke test yet. Source is now eight build-time parts. Read **`docs/RUN_CONTROLLER.md`** before making campaign changes.

Play `dist/Veilwards_v414_Solo.html` or upload `dist/Veilwards_v414_Itch_Multiplayer.zip`. Run `python build.py && python tools/verify.py --baseline` to rebuild/verify. Automated tests: **58**. Previous full v4.13 source and builds preserved at `archive/previous_v4_13/` without nesting recovery ZIPs. v4.4 original preserved intact.

The notes below contain *historical* prior-release descriptions. Wherever they conflict with the current state, this section and `docs/RUN_CONTROLLER.md` take precedence.

# VEILWARDS — Project Recovery Kit

> **LIGHTWEIGHT RECOVERY COPY (v4.13):** This package deliberately omits the previous v4.5–v4.10 recovery ZIPs, whose repeated nesting inflated the original v4.11 archive to 56 MB. It includes the v4.13 editable sources, build scripts, regression tests, documentation, generated solo and multiplayer releases, v4.13 schematic preview, and checksummed ORIGINAL v4.4 archive. Previous recovery ZIPs are external, not missing game dependencies. `python tools/verify.py --baseline` verifies the included v4.4 original; the historical v4.5–v4.10 archives are not present here. See `LITE_PACKAGE_NOTE.md`.


**Historical feature release:** v4.13, November 4, 2026 (19 × 15 battlefield + 3D camera pan, zoom and orbit). The v4.12.2 selection outline remains unchanged.  
**Archived original baseline:** v4.4 (checksummed and untouched)  
**Project:** cross-platform, block/squad-based browser tactical roguelite (PC and Android)  
**Recovery status:** original solo HTML, itch.io multiplayer ZIP, editable shared source, and preview image recovered. The original source and releases are preserved unchanged under `archive/original_v4_4/`.

## Start here

1. **Historical v4.13 quick-start (the newest v4.14 build is above):** Open `dist/Veilwards_v413_Solo.html` in a modern browser (internet needed for CDN Three.js). To publish co-op, upload `dist/Veilwards_v413_Itch_Multiplayer.zip` to an itch.io HTML5 project. The untouched historical v4.4 releases are under `archive/original_v4_4/`.
2. **Want to change gameplay?** Edit the appropriate `src/engine/*.part` section. They are ordered slices of the *same* JavaScript lexical scope, not independently importable ES modules. For UI style, edit `src/styles.css`; for markup, `src/index.template.html`. See `docs/SOURCE_MAP.md` and `docs/ARCHITECTURE.md` first.
3. **Build both editions:** `python build.py` or `python3 build.py` from this folder.
4. **Validate any build:** `python tools/verify.py` after building; this runs 51 real-source Node regression tests if Node.js is installed. **Verify the included original archive:** `python tools/verify.py --baseline` compares archived v4.4 bytes against `BASELINE_MANIFEST.json`. Older recovery ZIPs are intentionally omitted from this lightweight package.
5. **Resume with another assistant/new chat:** provide this entire ZIP (or at least this README, `docs/RECOVERY_HANDOFF.md`, and `src/`) and say which version and what changed. Never rely on a chat transcript alone for the current working source.

## Why this exists

v4.4's ~1,550-line `game3d.mjs` mixed geometry, simulation, bot AI, controls, HUD, and WebRTC in one closure. This recovery pass **organizes source into seven named sections, separates source CSS, preserves an exact original archive, and documents the engine**, while deliberately keeping its runtime behavior intact. It is a structural organization pass **not yet a true runtime module refactor**.

## Directory guide

| Location | Purpose |
| --- | --- |
| `src/engine/01_*` through `07_*` | Editable, build-time engine parts in execution order; one shared scope |
| `src/index.template.html` | HTML with `{{INLINE_CSS}}` insertion marker |
| `src/styles.css` | UI styling, injected inline at build time |
| `src/p2p_transport.mjs` | WebRTC bridge (Trystero v0.26.0 from esm.sh) |
| `build.py` | Builds solo single HTML and itch.io multiplayer ZIP from shared code |
| `tools/verify.py` + `tools/regression.test.mjs` | Archived-baseline checksum, build/static checks and 51 isolated gameplay/UI regression tests |
| `archive/original_v4_4/` | Recovered original source, original builder, original release outputs |
| `archive/previous_v4_11/` | Immediate previous source and builds without nested recovery ZIPs; earlier recovery ZIPs remain external |
| `reference/` | Archived visual preview from v4.4 (reference, not a guaranteed real renderer capture) |
| `docs/` | Architecture, mechanics, design decisions, risks, roadmap, testing and recovery prompt |
| `dist/` | Generated releases (rebuildable) |

## Design/non-negotiable requirements

- **Two deliverables:** one standalone solo-only HTML, one itch.io multiplayer ZIP (which also supports solo).
- **Shared gameplay:** changes must reach both builds; only entrypoint mode differs.
- **PC + Android**, including mixed-device multiplayer; desktop controls compact, mobile touch targets larger, with battlefield space prioritized.
- **Preview image** for future visual builds/reviews because the owner frequently inspects builds on a phone; clearly distinguish screenshots from conceptual previews.
- The desired game is a growing tactical roguelite, not just a disposable demo. New units, waves, upgrades, and terrain variations should not require rewriting the renderer or networking every time.

## Historical changes through v4.5

- **Viewer-local movement path overlay**: dim class-colored dashed route lines; no other player's route rendered to the viewer. A locally stored guest destination preserves the full displayed route between compact host packets, and is not serialized.
- **On-field slot badges**: visible live deployments show slot numbers; regiment A/B share their slot with suffixes, and allied players include P-number to avoid duplicate labels.
- **Regiment micro**: select slot 1–4, press Q (Alpha) or E (Bravo); hero Q/E/R/F abilities and touch detachment buttons remain available. Shift+number is a secondary legacy shortcut.
- **Nine v4.5 automated tests** under `tools/regression.test.mjs` covering route validity, local path ownership, slot labels, key bindings, command authorization, wave counts, four-slot budget and network serialization.
- The visual file `reference/Veilwards_v45_Illustrative_Preview.png` is a **schematic preview, not an actual WebGL screenshot**. This environment blocked automated browser capture; PC/Android/multiplayer gameplay still needs real-device checks.

## v4.6 incremental changes

- **Low-distraction paths:** class-colored dashed path overlay alpha reduced to 0.13; 5 pixel/second drift. Quiet, tinted destination tiles (0.10 opacity) replace prominent endpoint dots. Routes and destinations remain owner-local only.
- **Crystal support zone:** living, non-retired allied squads within Euclidean distance 2 tiles of the crystal (6,5) recover **5 HP per game-second** during combat. This is host-authoritative, shared across all player owners, never revives and does not restore beacon HP. Thirteen accessible tile centers receive an extremely faint mint overlay.
- **Mira healer recruit restored:** a dedicated **3-supply hero + squad offer** is guaranteed after wave one and in subsequent caravans. Healing logic is preserved. Opening draft excludes healer because she has zero attack damage and a healer-only start would soft-lock wave one.
- **13 isolated regression tests** (adds zone eligibility, visualization, shop recruitment, actual healing ability). Prior complete v4.5 recovery ZIP saved under `archive/prior_v4_5/` for rollback.
- **v4.6 preview:** `reference/Veilwards_v46_Illustrative_Preview.png` is *illustrative*, not a captured WebGL frame. Automatic browser navigation was blocked by the environment. Real Android, desktop WebGL, and two-client peer testing are still needed.

## v4.7 movement feel update

- **Authoritative march controller:** line infantry and hero-led formations accelerate into a deliberate pace and brake on Hold or arrival; lone heroes and knight (mounted) regiments have higher movement caps. Spearhead/Shieldwall speed multipliers remain relevant. Tuning constants are `MARCH_PROFILES` in source section 02, with the update in section 03.
- **Prepared turns:** hard way-point direction changes pause travel for a brief hop/pivot. **Combat is different:** individual bodies face nearby threats rapidly, including when attacked from behind, without forcing a new formation arrangement.
- **Independent formation-member stations:** Shieldwall now correctly puts the hero *behind* the frontline, Spearhead has the hero *ahead*. On a 90° turn, each member takes its assigned station; on a 180° reversal the front/rear ranks cross using slight sideways lanes. Lone heroes and regiments are exempt from rank exchange. This is procedural, lightweight display animation, *not* individual-soldier pathfinding or collision.
- **Bow projectile arcs:** all bow attacks including archer abilities use a world-space parabolic arc in the 2D effects overlay; hits/damage continue to resolve on the host at attack time, not at visual impact time.
- **Multiplayer schema deliberately versioned:** `wireVersion:3`, `PROTOCOL=47`, dedicated app ID `io.itch.veilwards.p2p.v47` to prevent mixing incompatible builds. Guest prediction uses march physics with local turn prep. Two parties must use v4.7 together.
- **19 isolated source-level Node tests**; v4.6 complete recovery kit archived under `archive/prior_v4_6/` (plus older original v4.4 and v4.5 archives). Browser navigation is blocked here; visual preview is schematic, **not** a screenshot.

## What was actually verified

The original v4.4 artifacts remain checksummed; v4.12.1 builds are verified for ZIP synchronization, static element IDs, JS syntax and 44 actual-source behavior tests. **Not claimed:** real Android/browser/WebGL rendering validation, multiplayer on two devices/networks, performance benchmarks, or procedural terrain support.

See `docs/RECOVERY_HANDOFF.md` for a one-message project-restart prompt.

## v4.8 enemy-movement parity and route readability

- Enemy grunt, brute, and swift types use the same host-authoritative tile route marcher and easing principles as allied units, with distinct pace, acceleration, braking, and pivot values in `ENEMY_MARCH_PROFILES`. Enemies still face current combat targets quickly when within attack distance. Movement targets may change as they pursue squads. Existing enemy health, damage, rate, wave spawn counts and objective rules are unchanged.
- Public enemy intent overlay previews up to **two future route tiles**, faint coral dashed line (alpha 0.095). No enemy destination tint; at most ten routes are drawn, with duplicate initial tiles/waypoint segments suppressed. Friendly path overlay remains private to unit owner.
- Host snapshots include enemy move velocity and turn progress; wireVersion=4 / PROTOCOL 48 / separate P2P app ID. Guests interpolate toward host-facing and use synced movement velocity for animation/extrapolation. v4.7 clients cannot join v4.8.
- 22 isolated source-level Node regression tests. Complete v4.7 recovery ZIP is stored under `archive/prior_v4_7/` with its SHA-256 (v4.6/v4.5 and v4.4 archives remain). The illustrative preview is not a browser gameplay screenshot; local Chromium navigation was blocked by administrator.

## v4.9 stance animation and approach readability

- Switching between Balanced, Shieldwall and Spearhead changes **combat stats immediately**, but now staggers individual model movement into the new positions over about 0.56 seconds: soldiers reposition first and the hero follows. A small passing lane and step-hop keep the swap legible. Switching again mid-animation starts from the displayed positions rather than snapping backwards. Regiments and lone heroes are unchanged.
- **Enemy intention** is reconstructed up to six waypoint tiles instead of showing only two tiny segments. A quiet coral dashed stroke is slightly stronger to survive downscaling on Android. The host's known next step remains primary and engaged enemies do not show a phantom travel line. At most ten distinct routes appear at once; no enemy floor tint.
- **Selected-only ground highlighting:** the always-on green regiment ground disk is removed; a unit's movement destination tile tints only while that unit is selected. Paths are still private to their owners, even for unselected friendly units. The crystal healing zone remains faintly visible for everyone as a gameplay area, not a unit-selection light.
- Multiplayer schema `wireVersion:5`, `PROTOCOL=49`, separate Trystero room app ID; stance transition progress and start stations are synchronized, including guest extrapolation. Do not mix v4.8 and v4.9 clients.
- **28 isolated source regression tests**, v4.8 recovery kit archived as rollback under `archive/prior_v4_8/`; full browser/mobile/P2P visual QA still pending.

## v4.10 selection reliability patch

- Battlefield click/tap picks actual projected hero and troop silhouettes (including stance/turn offsets), plus floating slot badges. Clicking a model selects its squad before any movement command can fire.
- Touch has slightly larger hit targets. A press remembers its target through release if the unit moves during the tap; drag still does not issue move orders. Empty ground still commands movement; desktop right-click still force-moves. Other players' units cannot be controlled or accidentally interpreted as ground move commands.
- Regiment field labels now show `1Q` / `1E`, `3Q` / `3E`, etc., preserving deployment slots and matching Alpha/Bravo Q/E shortcuts.
- Five additional regression tests exercise model picking, banner picking, touch-sequence reliability, ground commands and multiplayer ownership.
- Network gameplay wire schema remains version 5; dedicated P2P app ID / PROTOCOL 410 segregates rooms for clean v4.10 playtests. No game-balance changes.

## v4.11 precision selection (body-centered)

- The v4.10 full-height click capsule was too generous around raised lances, bow equipment, and banners; users could select a foreground unit when aiming at a rear unit.
- Each drawn hero/troop now gets a small **screen-space ellipse centered on its torso**, following formation offsets, stance exchange, and turn hops. Only the ellipse selects the body. Tall protruding spear tips and overhead floating slot labels are **not** selection targets.
- Touch adds only a few pixels of forgiveness; picking remains client-local and remains owner-checked. Pointerdown locking, actual model selection, empty-ground commands and forced right-click are preserved.
- v4.10 full kit archived at `archive/prior_v4_10/`. The wire schema and PROTOCOL 410/APP_ID are intentionally unchanged: input-only patches remain multiplayer-compatible with v4.10.
- Source regression suite now has **36 tests**; specific tests check stacked torso versus spear projection, spear-tip exclusion and touch tolerance. Live desktop/Android selection playtest still needed.

## v4.12 battlefield readability and maneuver clearance

- **The other-player simplification is HUD-only.** Every player's complete 3D models, attack animations and unit banners remain on the battlefield. The local player's floating unit badges retain the slot numbers (`3Q`/`3E` for a regiment); other human/AI owners have only a compact dot in their assigned player color. No gameplay or roster changes.
- **Selected figure outline improved:** selected, locally owned figures use a stronger, larger back-face silhouette around torso/head parts. Unselected figures no longer receive persistent faint halos. Body-only click targets from v4.11 remain intact.
- **Camera-dependent fade for terrain occluders:** only tall obstacle tiles actually intersecting a camera-to-unit sight ray gently fade to about one-third opacity, with a soft transition back. Individual obstacle materials are cloned, preventing one fading column from changing every other column. The crystal itself and ordinary ground remain solid. Entirely visual—collision, pathfinding, attack checks, shadows and multiplayer state are unchanged.
- **Formation exchange clearance:** wider hero bypass when changing defensive/offensive stance; soldiers and hero start at staggered times. During 180-degree marching reversals, soldiers take individual curved outside tracks and the hero takes the center to prevent same-position stacking. Rapid command changes preserve current rendered positions. These are presentation-only offsets, not simulation unit collision.
- Added seven tests (43 total) for remote-dot HUD rendering, selected figure outline, stance clearance, 180-degree separation, and occlusion checks (some overlap in grouped checks). **Live browser rendering and peer play remain unverified**; browser navigation was blocked by administrator.
- **No P2P schema change:** wireVersion 5, PROTOCOL 410. Other v4.10/4.11 clients have older client-side presentation, but shared simulation packets are unchanged.
- Distribution continues to use one shared seven-part source, building both a solo-only HTML and itch.io multiplayer ZIP. To avoid loader failures, prior v4.5–v4.10 recovery ZIPs are NOT nested. The immediate v4.11 source/binaries are stored unpacked in `archive/previous_v4_11/`; original v4.4 is checksummed under `archive/original_v4_4/`.

## v4.12.1 selection outline hotfix

After a device playtest revealed that the selected unit looked inflated, replaced
v4.12's `1.24×` wide / `1.17×` tall transparent shell with a tightly scaled
`1.055×` wide / `1.045×` tall **opaque back-face silhouette**. It is drawn
before the character within the opaque pass with depth testing/writing enabled;
the figure's original body paints over its interior. All selection rules and
unit geometry are unchanged. The new 44th isolated regression check protects
shell thickness, render order, opaque material and depth behavior. No protocol
or gameplay changes. Actual mobile/desktop WebGL visuals need device validation.
The preceding v4.12 source and outputs are preserved in `archive/previous_v4_12`.

## v4.12.2 outline repair — current

This version **replaces the mesh-enlargement method** used by v4.12 and v4.12.1. The earlier "outline" was actually a scaled shell rendered with the character, making figures appear lit-up or fat. A selection mask now merges the selected model's body/head/helmet into a silhouette, and a WebGL shader draws only a thin edge *outside* it. Neither the character color nor geometry is altered. The selected-ground tile remains separate.

The additional offscreen mask and compositing passes run only when a living, locally owned unit is selected; mask resolution is reduced on touch hardware. It is still necessary to visually verify this in a real browser and benchmark mobile performance. The old v4.12.1 source and binaries are preserved at `archive/previous_v4_12_1`. Current files: `dist/Veilwards_v413_Solo.html` and `dist/Veilwards_v413_Itch_Multiplayer.zip`. **45 Node regressions passed**. No wire protocol change.

## v4.13 — expanded arena & player-controlled camera

- Shared map grows from **13 × 10 to 19 × 15** tiles (not procedural yet). The authored original obstacle pattern is shifted relative to the new crystal center and navigable outer approaches added. Crystal healing, soldier spawns, enemy beacon AI, projected effects, terrain occlusion, and shadow bounds now use the updated coordinate system.
- PC: drag battlefield to pan, mouse-wheel zoom, Alt+drag camera orbit, arrow-key pan, `[` / `]` orbit, `+` / `-` zoom, Home reset. Right-click still explicitly issues a move command; ordinary left-click still selects or commands.
- Android/touch: single-finger drag pans, tap selects/orders, two-finger pinch zooms, two-finger twist or camera dock rotates, reset dock returns to default. Drag/pinch cancels orders.
- No changes to combat stats, upgrade logic or the v4.12.2 silhouette compositor. Map enlargement can alter path travel and encounter timings; playtesting needed.
- P2P room/protocol version **413** isolates the new map from old maps; compact state wire schema remains v5. Everyone in co-op must use v4.13.
- **51 Node regression tests** pass. Real browser and Android validation remain necessary; the included `reference/Veilwards_v413_Camera_Map_Schematic.png` is an illustration, not gameplay capture.
- Source/output rollback for v4.12.2 at `archive/previous_v4_12_2/`. Do **not** nest prior ZIPs.
