> **CURRENT: Combat Foundations Batch1 Development Candidate, based on v4.45.1.** Start with [START_HERE_BATCH1.md](START_HERE_BATCH1.md). Unnumbered candidate,447 tests (403 retained/13 numerical adaptations,44 new). Current tools emit candidate artifacts. Rollback/v4.45.1 is immutable. Stop after Batch1. The remainder below is historical.

> **CURRENT: Veilwards v4.45.1. Start with [START_HERE_v4451.md](START_HERE_v4451.md).** This kit emits v4451 artifacts and has403 tests (372 retained/17 adapted,31 new). Current handoff overrides older four-group, hero-first and dead-group-reuse instructions. Original v445 is untouched in rollback/v4.45. The remainder below is historical.

# Current recovery entry point — v4.45

Read [START_HERE_v445](START_HERE_v445.md), [AI_HANDOFF_v445](AI_HANDOFF_v445.md), and [TEST_RESULTS_v445](TEST_RESULTS_v445.md). Current src/build/tools emit v445; untouched immediate rollback is rollback/v4.44/. Never mix older historical instructions with current source or artifacts. Run-local controls survive same-run encounters but are not durable browser/cloud saves. Stop before advanced Q/E routing.

## Historical recovery notes preserved

# Current recovery entry point — v4.44

Use [START_HERE_v444.md](START_HERE_v444.md) and [AI_HANDOFF_v444.md](AI_HANDOFF_v444.md). Build current src with this root's build.py; tools emit v444. Untouched immediate rollback is rollback/v4.43/, including exact original full kit. Do not mix historical source/recovery instructions below with current artifacts. Full verification and physical-device/WebRTC limits: [TEST_RESULTS_v444.md](TEST_RESULTS_v444.md).

## Historical recovery notes preserved

# Current recovery entry — v4.43

Use START_HERE_v443.md and AI_HANDOFF_v443.md. Current source src/, tests 290, versioned outputs v443, original rollback rollback/v4.42/. Phase 2 delivers three tactical modes/defensive preview; multi-selection/groups/Q rerouting are NOT implemented. Read ADVANCED_CONTROLS_PHASE2_v443.md for provisional radii and current behavior. Older restart instructions below are historical. Real WebRTC / physical Android remain unverified.

## Historical recovery handoff preserved

# Current recovery entry — v4.42

Use START_HERE_v442.md and AI_HANDOFF_v442.md. Current source: src/. Tests: 255. Releases/tools: v442. Rollback: rollback/v4.41/. Only Phase 1 manual targeting is complete; do not automatically continue advanced controls. Older restart/version/filename instructions below are historical. Physical Android/live WebRTC remain unverified.

## Historical recovery handoff preserved

> **Current release: v4.41.** Start at [START_HERE_v441.md](START_HERE_v441.md) and [AI_HANDOFF_v441.md](AI_HANDOFF_v441.md). The following is retained history. F4 reward descriptions are corrected; 226 tests (212 existing + 14 new). Protocol 438 / wire 10 remain unchanged. v440 movement correction still requires real WebRTC and Android verification.

> **Current release: v4.40.** Read [START_HERE_v440.md](START_HERE_v440.md) and [AI_HANDOFF_v440.md](AI_HANDOFF_v440.md). The following material is retained history. F3 is now fixed; F4 remains open. Current tests: 212 (202 existing + 10 new). Protocol 438, wire 10 and app ID v438 are unchanged.

> **Current release: v4.39 controlled maintenance (2026-11-09).** Start at [START_HERE_v439.md](START_HERE_v439.md). The text below is retained historical reference and may describe obsolete build names, counts, protocols, controls, or archive paths. Current source is `src/`; build with `python build.py`, verify with `python tools/verify.py`. There are 202 tests (200 existing + 2 new); protocol 438 / wire 10 / app ID v438 are deliberately unchanged. Only audit F1/F2 are fixed; F3/F4 remain open.

## CURRENT v4.37 — 2026-11-07

Local-only Training Ground **Patrol Scout**: choose it under Enemy dummy, place it, and it repeatedly marches along a straight path of up to six tiles and back without chasing or attacking. Works even when other dummies are passive; Bran root pauses without clearing its route, Intimidating Banner slows it, Reset Combat Test returns it to the original start, and Clear enemies removes it. Uses existing movement pipeline. **192/192** automated source tests. Multiplayer app/protocol 437, wire schema unchanged. No performance, Ascension or campaign adjustments. See `docs/PHASE2_TRAINING_PATROL_v437.md`. Live WebGL/Android/WebRTC remains unverified.

## CURRENT v4.36 — 2026-11-07

Phase 2 tactical-control upgrade batch: **Lone Hero Movement Training** (+10% normal marching, one rank), **Bran Blocking Presence** (fixed first-three enemy immobilization within 3 tiles, attack permitted), and **Melee Regiment Intimidating Banner** (50% movement within 2 tiles of each Q/E detachment, never stacks). All three in normal odd-stage rewards + local Training Ground. Passive auras update at 5 Hz with per-step movement enforcement. Thin enemy status circles and source-filterable Training log triggers; multiplayer protocol 436 / wire v9, new enemy status bits. **186/186** source regression tests passed. No performance/shadow overhaul or Ascension work. Live Android/WebGL/WebRTC still requires testing. Full v4.35 rollback in `rollback/v4.35/`. See `docs/PHASE2_BATTLEFIELD_CONTROL_v436.md`.

## v4.35 — 2026-11-07

Training Ground combat log reliability release. Explicit Clear log; Reset Combat Test forces render even while panel scrolled; actor-filter recovery, status line, expanded detail persistence, and Clear all clearing history. `combatLedger.events` is local-only; clearing events does not reset attack IDs, upgrades, counters or trigger budgets. **180/180** tests passed. Protocol 435 / room v435; no wire schema change. Source, build scripts, tests and standalone Solo / Multiplayer releases here; original v4.34 full source and playable builds under `rollback/v4.34/`. Future RTS manual target / attack move / multi-card selection and Piercing damage review recorded in `docs/DEFERRED_ADVANCED_RTS_CONTROLS.md`; performance and Ascension remain deferred. See `docs/PHASE2_TRAINING_LOG_v435.md`.


## v4.34 — 2026-11-07

Phase 2 general upgrade expansion: Lone Hero Damage Training (+10% additive per rank up to +50%, all damaging actions); Wren Piercing Strike (every fifth Main Attack replaces normal with one five-tile line for 70% effective Warband power per enemy, already casualty-scaled); Regiment Inspired Strike (every third Main Attack independently for Alpha/Bravo; 10–40% surviving power; center Main impact + FOUR cardinal neighbor Secondary splash, kills do not cancel). Normal odd-stage rewards and Training Ground both support all three. **174/174** source-level tests green. Multiplayer protocol 434 and room app ID v434. Performance optimization and Ascension deliberately postponed. Details: `docs/PHASE2_GENERAL_UPGRADES_v434.md`. Real-device WebGL/Android/WebRTC QA pending.

## CURRENT v4.33 — 2026-11-07

Solo AI scheduling/path safeguards, nearest-target update reductions, fewer shadow-casting accessories while preserving all soldier models and animations, plus sustained-FPS diagnostics in the existing combat HUD. Regression suite **169/169 passed**. Protocol 433 / wireVersion 8 / checkpoint schema 2. Root cause of original ally freeze and performance improvement on Android/4-player multiplayer require real-device verification. See `docs/AI_AND_PERFORMANCE_v433.md`. Full v4.32 rollback at `rollback/v4.32/`.

## CURRENT v4.32 — 2026-11-07

Unified three-card random shop (recruit Warbands/Regiments or promoted Lone Hero), single-use offers, player-independent shop rolls, confirmation/Cancel before spending, roster retirement side menu and discounted rerolls when an unpurchased offer becomes invalid. Separate odd-stage general upgrades and +3 wave supplies remain intact. Rerolls currently use provisional **2 supplies** (discounted **1 supply**). One +1-supply fallback per wave shop when the eligible distinct offer pool has fewer than three options. Protocol **432**, wire version **8**, checkpoint schema **2**. **164/164** automated checks pass; Android/WebGL/WebRTC device testing still pending. See `docs/PHASE2C_THREE_CARD_SHOP_v432.md`. Full v4.31 rollback now included in `rollback/v4.31/`.

## Newest v4.31 handoff

Read `docs/PHASE2B_CONFIRMED_DECISIONS_v431.md` for all Phase 2B decisions (31–45), plus the earlier 1–30 record and keyframe animation notes. `python build.py` rebuilds Solo HTML and itch.io Multiplayer ZIP from 10 engine source fragments. `python tools/verify.py` checks all 159 tests and release checksums. A full standalone v4.30 release is preserved in `rollback/v4.30`. No live browser, Android, or multiplayer certification has been performed for v4.31.

## Newest v4.31 handoff

Read `docs/PHASE2B_CONFIRMED_DECISIONS_v431.md` for all Phase 2B decisions (31–45), plus the earlier 1–30 record and keyframe animation notes. `python build.py` rebuilds Solo HTML and itch.io Multiplayer ZIP from 10 engine source fragments. `python tools/verify.py` checks all 159 tests and release checksums. A full standalone v4.30 release is preserved in `rollback/v4.30`. No live browser, Android, or multiplayer certification has been performed for v4.31.

## CURRENT v4.30 — 2026-11-06

Keyframe-accurate ripple timing: 29.97fps, 10-frame press + 31-frame recovery, 5-frame cohort offsets; reference-derived easing unchanged. Whirlwind keeps red/blue/yellow/purple cross order; Wide Slash keeps 3 lateral cells. No gameplay balance changes. Protocol 417; 150 source regression tests. v4.29–v4.23 full rollback retained. See `docs/PHASE2_KEYFRAME_TIMING_v430.md`. Live Android/WebGL and WebRTC remain unverified.

## CURRENT v4.29 — 2026-11-06

Reference-video guided ripple animation. Whirlwind now uses four visual cohorts (center red → blue cross → yellow diagonals → purple outer cross, 13 tiles), 60%-overlapping starts, sharp press/soft rebound. Wide Slash keeps its three transverse cells, with the same faster motion profile. Protocol 416; 148 tests. Playable effects and stage shop otherwise unchanged. Old v4.28 through v4.23 recoverable; see `docs/PHASE2_VIDEO_RIPPLE_REFERENCE_v429.md`. Live WebGL/Android/WebRTC remain unverified.

## Archived v4.28 — 2026-11-06

Wide Slash hits **three adjacent transverse tiles one row ahead**, with a horizontal left-to-right sword stroke. Both skill ripples have independent tile/ring lifetimes, with the next starting at 60% of the previous FULL down/up animation. Individual ripple movements are 15% faster than v4.27; Whirlwind remains center-out and queues one final ripple. Multiplayer protocol 415. **146 isolated regression tests**; verify with `python build.py && python tools/verify.py`. Standalone Solo HTML + separate itch.io Multiplayer ZIP + complete Recovery Kit ZIP. Prior v4.27 full rollback at `rollback/v4.27/`; v4.26 through v4.23 also retained. No roguelite reward interface yet. Browser/WebGL/Android/real WebRTC unverified. See `docs/PHASE2_PLAYTEST_FIXES_v428.md`.

> **Latest v4.27 correction:** For current gameplay and source behavior, read `PHASE2_PLAYTEST_FIXES_v427.md` first. v4.26 remains available under `rollback/v4.26/`.

## CURRENT RELEASE — v4.23 (November 4, 2026)

**Compact keyboard roster / capacity separation.** One selectable squad always consumes ONE keyboard number, even when a Lone Hero consumes two, three, or four physical capacity points. New recruits of archetypes `hero` or `lone` appear at the front of each player's HUD, newest hero first, while regiments remain in their original recruitment order behind them. Card labels distinguish keyboard 1/2/3 from physical CAP 1–4. Field slot badges match the keyboard; Q/E regiment halves share a slot. Unit IDs, HP, ownership, run checkpoint payloads, combat, capacity rules and P2P wire (414/6) are unchanged. The HUD order is derived deterministically from `archetype` and stable `id`; NEVER reorder the live `state.squads` array. See `docs/ROSTER_SELECTION.md`.

Build with `python build.py`, verify with `python tools/verify.py --baseline` (108 Node source-level tests). Direct solo HTML `dist/Veilwards_v423_Solo.html` and itch.io ZIP `dist/Veilwards_v423_Itch_Multiplayer.zip`. Complete v4.22.1 source and release files remain available in `archive/previous_v4_22_1/`; original v4.4 baseline remains archived. Physical browser/Android/2-player testing still required. Preview is explicitly illustrative, NOT captured gameplay.

## CURRENT RELEASE — v4.22.1 (November 4, 2026)

AoE border tuning hotfix on v4.22: only alpha (.38) and width (1.35) changed. Build with `python build.py` and verify with `python tools/verify.py --baseline`. The direct builds are `dist/Veilwards_v4221_Solo.html` and `dist/Veilwards_v4221_Itch_Multiplayer.zip`, with complete v4.22 rollback at `archive/previous_v4_22/`. All 103 Node regression tests pass on this source; real WebGL and live multiplayer require device testing.

## v4.22.1 — AoE perimeter opacity hotfix (2026-11-04)

- **Only** the shared ability-area outline was softened from **72%** to **38% opacity** and from 1.9 to 1.35 CSS pixels. The fill remains 15%, so the perimeter stays readable but is less dominant. Both use the same existing fade envelope (hold .78 s after start; fade .45 s).
- The selected character's true screen-space silhouette, selected ground circle, enemy lines, and all gameplay are intentionally untouched. Damage radius and 13-cell radial ground compression are also unchanged.
- Shared source file: `src/engine/04_world_camera_and_rendering.part` constants `SKILL_AREA_OUTLINE_ALPHA` and `SKILL_AREA_OUTLINE_WIDTH`. These can be tuned later without changing any gameplay logic.
- v4.22 complete editable rollback is at `archive/previous_v4_22/`. Multiplayer wire protocol remains 414/6. Validate visually on Android and PC.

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

## CURRENT HANDOFF FIRST — v4.19 (2026-11-04)

**AUTHORITATIVE CURRENT SOURCE** is this recovery ZIP. Read `docs/TRAINING_GROUND.md` and `docs/CURRENT_STATE.md` first. Run `python build.py && python tools/verify.py --baseline`: nine ordered engine slices, 90 Node tests. Normal roguelite is untouched. New main-menu Training Ground is an isolated local-only flat-arena sandbox with chosen allied/regiment/lone hero spawns, infinite-HP passive/active enemy dummies, no waves, shop, draft, run state or multiplayer room. Uses existing combat/ability mechanics. Do not merge this into Run Controller stages. Normal P2P protocol 414 and wire v6 unchanged. Solo `dist/Veilwards_v419_Solo.html`; itch `dist/Veilwards_v419_Itch_Multiplayer.zip`; exact v4.18 source/builds in `archive/previous_v4_18/`; original v4.4 in `archive/original_v4_4`. No nested historical ZIPs. Real GPU/Android/live multiplayer unverified; provide actual screenshot or explicitly labeled illustration for visual releases.

## New-chat recovery priority: v4.18 (2026-11-04)

**This ZIP is the authoritative Veilwards code, not chat recollection.** Run `python build.py && python tools/verify.py --baseline` (83 regression tests). `dist/Veilwards_v418_Solo.html` is direct solo HTML; `dist/Veilwards_v418_Itch_Multiplayer.zip` is itch.io multiplayer. Eight ordered `src/engine/*.part` files are concatenated into one original-scope JavaScript module. Latest change: skill impact VFX flash (0.105s) → slash/circle (0.300s) → downward tile compression (from 0.430s), with a 13-cell diamond center/4/8 pattern for radial skills and facing-relative left-to-right sweeps. Preserve immediate combat damage and purely cosmetic ground, including host event replication. Full details `docs/TERRAIN_COMPRESSION.md`. PROTOCOL 414/wire v6; previous 4.17 source and binaries at `archive/previous_v4_17/`; v4.4 original checksummed. Do not put previous recovery ZIPs inside new recovery ZIPs. Retain single direct Solo HTML, itch.io Multiplayer ZIP and compact Recovery Kit ZIP. Provide a real screenshot or a **clearly labelled illustrative preview** with visual builds. GPU/Android/live networking still need manual testing.

## New-chat recovery priority: v4.17 (2026-11-04)

**This recovery kit is the authoritative source.** Build `python build.py` and verify `python tools/verify.py --baseline` (78 Node checks). v4.17 adds cosmetic skill-triggered tile compression, with slash sweeps facing-relative LEFT→RIGHT and radial/3×3 center-out patterns. See `docs/TERRAIN_COMPRESSION.md` for event schema, animation mathematics, area mapping and WebRTC behavior. No terrain gameplay changes or new skills. Same PROTOCOL 414 / wire v6. v4.16 complete source and solo/multiplayer rollback are in `archive/previous_v4_16/`; archived v4.4 original unchanged. Direct solo HTML, itch multiplayer ZIP and compact recovery ZIP; actual screenshot or clearly labelled schematic. Human WebGL/Android/multiplayer QA pending.

## New-chat recovery priority: v4.16 (2026-11-04)

**Authoritative source is this recovery kit.** Eight ordered `src/engine/*.part` build-time slices; execute `python build.py && python tools/verify.py --baseline`. Current release: `dist/Veilwards_v416_Solo.html`, `dist/Veilwards_v416_Itch_Multiplayer.zip`. Camera: F continuous follow; double-tap unit card/icon or double-press corresponding 1–4 key gives **one-shot camera center with no zoom/follow**. Double number auto-repeat ignored; hero portrait now selection-only so double taps cannot cast skills. Regiment Q/E halves can be centered individually via card, Shift+number retains Bravo selection. No protocol change: 414/wire v6. See `docs/CAMERA_RECENTER.md` and `docs/CAMERA_FOLLOW.md`. v4.15 source/binaries in `archive/previous_v4_15/`, original v4.4 checksum archive intact. Run system still in-memory, multi-stage same map, not procedural yet. Keep solo direct HTML, itch multiplayer ZIP, compact recovery ZIP and a screenshot or **clearly labeled** visual preview. Real WebGL/Android/multiplayer remains unverified.

## New-chat recovery priority: v4.15 (2026-11-04)

**Use this recovery kit as authoritative source**. Eight ordered build-time `src/engine/*.part` files. Run `python build.py && python tools/verify.py --baseline` (**65 tests**). Current release: solo `dist/Veilwards_v415_Solo.html`, co-op `dist/Veilwards_v415_Itch_Multiplayer.zip`. Source of truth is shared; do not edit generated solo/ZIP separately. Original v4.4 checksum archive and full v4.14 rollback at `archive/previous_v4_14/`. **New camera follow:** `F` toggles smooth local camera tracking of selected living own unit, `F` again restores prior view; drag/arrow pan/Home cancel. Touch `◎` button works identically. Lone Hero fourth skill now **Shift+F** / touch ability button, so camera F cannot trigger that ability. No wire/protocol changes: `PROTOCOL=414`, wire v6. No save-on-refresh, stage branching, or new combat mechanics yet. Real browser, Android and live multiplayer remain manually unverified. See `docs/CAMERA_FOLLOW.md`, `docs/RUN_CONTROLLER.md`, `docs/KNOWN_RISKS.md`, `docs/QA_CHECKLIST.md`. Screenshot or clearly labeled schematic for every visual update.

## New-chat recovery priority: v4.14 (November 4, 2026)

**This archive is the current authoritative source**, superseding the v4.13 recovery note below. Read `README.md`, `docs/RUN_CONTROLLER.md`, `docs/ARCHITECTURE.md`, `docs/SOURCE_MAP.md`, `docs/KNOWN_RISKS.md`. Build `python build.py` and verify `python tools/verify.py --baseline` (58 Node tests). v4.14 has eight ordered `src/engine/*.part` slices, including run controller part 07 and boot part 08. Important: Run controller is **in-memory only**, two encounters currently use the same 19×15 stage, and actual browser/Android/WebRTC still require playtesting. Full original v4.4 and immediately prior v4.13 source/binaries are preserved. Do NOT reconstruct code from memory. Never edit solo and multiplayer releases separately. Keep single direct solo HTML, itch.io multiplayer ZIP, compact recovery ZIP and a screenshot or *clearly labeled illustrative preview* for new visual releases.

# Veilwards handoff — v4.13

## Start here in a new conversation

**Authoritative source:** this entire v4.13 recovery ZIP, not earlier chat history. Extract, read `README.md`, `docs/CURRENT_STATE.md`, `docs/KNOWN_RISKS.md`, `docs/SOURCE_MAP.md`, and run:

```bash
python build.py
python tools/verify.py --baseline
```

The editable source is split across seven ordered `src/engine/*.part` sections compiled into one original-scope `game3d.mjs`. **Not real runtime JS modules yet.** Output is `dist/Veilwards_v413_Solo.html` and `dist/Veilwards_v413_Itch_Multiplayer.zip`. Do not separately edit the release outputs.

## Current gameplay & visuals

- Cross-platform browser squad tactics roguelite: up to 4 owners, 4 deployment slots each; regiments contain two separately controlled detachments selected via `Q/E`.
- Animated march acceleration, combat-facing turns, stance exchanges, arced bow VFX, visible owner-private friendly paths, faint public enemy path previews, crystal healing radius 2, healer shop unlock.
- Other players' unit models remain fully visible; **only other players' floating HUD labels** are simplified dots.
- v4.12.2 uses an actual screen-space mask contour for local selection; **do not reintroduce fat/inverted-hull meshes**.
- v4.13 static arena = **19×15** tiles with crystal `(9,7)`. Camera is orthographic 3D orbit/pan/zoom; PC drag+wheel+Alt, Android drag/pinch/twist, buttons +/−/rotate/home. Taps still issue orders; drags/pinches never do. Position/zoom/orbit are client-local and must not be sent over P2P.

## Networking and QA

Map changed, so co-op APP_ID/PROTOCOL is **413**; older clients cannot join the v4.13 rooms. Packet wire remains version 5. Node source-level regression tests = **51**; static tests don't guarantee WebGL visuals, Android GPU/frame rate, or actual WebRTC. Live browser screenshot was blocked by admin; preview is explicitly a schematic.

## Preservation

- Original v4.4 under `archive/original_v4_4` and `BASELINE_MANIFEST.json`.
- Previous working v4.12.2 sources and two outputs under `archive/previous_v4_12_2`. Keep checksum manifests.
- Avoid recursively nesting historic recovery kits. The older versions are accessible separately from the user's original conversation/library.
- Preserve two deliverables: one solo-only standalone HTML and an itch.io multiplayer ZIP, plus a lightweight source recovery kit. Screenshot or clearly labeled preview with every new visual release.
