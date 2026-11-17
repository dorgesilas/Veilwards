
## v4.34 — 2026-11-07

Phase 2 general upgrade expansion: Lone Hero Damage Training (+10% additive per rank up to +50%, all damaging actions); Wren Piercing Strike (every fifth Main Attack replaces normal with one five-tile line for 70% effective Warband power per enemy, already casualty-scaled); Regiment Inspired Strike (every third Main Attack independently for Alpha/Bravo; 10–40% surviving power; center Main impact + FOUR cardinal neighbor Secondary splash, kills do not cancel). Normal odd-stage rewards and Training Ground both support all three. **174/174** source-level tests green. Multiplayer protocol 434 and room app ID v434. Performance optimization and Ascension deliberately postponed. Details: `docs/PHASE2_GENERAL_UPGRADES_v434.md`. Real-device WebGL/Android/WebRTC QA pending.

## CURRENT v4.33 — 2026-11-07

Solo AI scheduling/path safeguards, nearest-target update reductions, fewer shadow-casting accessories while preserving all soldier models and animations, plus sustained-FPS diagnostics in the existing combat HUD. Regression suite **169/169 passed**. Protocol 433 / wireVersion 8 / checkpoint schema 2. Root cause of original ally freeze and performance improvement on Android/4-player multiplayer require real-device verification. See `docs/AI_AND_PERFORMANCE_v433.md`. Full v4.32 rollback at `rollback/v4.32/`.

## CURRENT v4.32 — 2026-11-07

Unified three-card random shop (recruit Warbands/Regiments or promoted Lone Hero), single-use offers, player-independent shop rolls, confirmation/Cancel before spending, roster retirement side menu and discounted rerolls when an unpurchased offer becomes invalid. Separate odd-stage general upgrades and +3 wave supplies remain intact. Rerolls currently use provisional **2 supplies** (discounted **1 supply**). One +1-supply fallback per wave shop when the eligible distinct offer pool has fewer than three options. Protocol **432**, wire version **8**, checkpoint schema **2**. **164/164** automated checks pass; Android/WebGL/WebRTC device testing still pending. See `docs/PHASE2C_THREE_CARD_SHOP_v432.md`. Full v4.31 rollback now included in `rollback/v4.31/`.

## v4.31 manual priority verification

1. Stage 1: survive all three waves, then see exactly three nonidentical general-upgrade/coin cards. Choose one, switch selection, Confirm; never auto-claim on first card tap.
2. Multiplayer: two owners receive separate choices; one waits until the other confirms, then both shop; host cannot start until all Ready.
3. Buy after Ready to ensure it cancels readiness; press Ready again and host starts next wave/stage.
4. No old 2-supply Upgrade button exists. Recruit, Promote and Retire still work.
5. Stage 2 keeps original +3 supplies at each wave shop, but does not open a general-upgrade reward draft.
6. Newly recruited eligible units after an upgrade immediately receive its player-wide effects.
7. Open collected-upgrade list in combat and shop, close it; verify dynamic calculations as soldiers die or promote.
8. Fresh guest may join in shop if room capacity and a never-used slot are free; no historical upgrades; guest can recruit with starting 3 supplies.
9. A disconnected player's pending offers remain on the host; fully secure reconnect/rejoin is not implemented.
10. Regression spot checks: single-target Lone basic, 3-tile lateral Wide Slash, 29.97fps ripple timing, Kael spear follow-ups, Archer Backup, touch camera and unit selection.

## v4.31 manual priority verification

1. Stage 1: survive all three waves, then see exactly three nonidentical general-upgrade/coin cards. Choose one, switch selection, Confirm; never auto-claim on first card tap.
2. Multiplayer: two owners receive separate choices; one waits until the other confirms, then both shop; host cannot start until all Ready.
3. Buy after Ready to ensure it cancels readiness; press Ready again and host starts next wave/stage.
4. No old 2-supply Upgrade button exists. Recruit, Promote and Retire still work.
5. Stage 2 keeps original +3 supplies at each wave shop, but does not open a general-upgrade reward draft.
6. Newly recruited eligible units after an upgrade immediately receive its player-wide effects.
7. Open collected-upgrade list in combat and shop, close it; verify dynamic calculations as soldiers die or promote.
8. Fresh guest may join in shop if room capacity and a never-used slot are free; no historical upgrades; guest can recruit with starting 3 supplies.
9. A disconnected player's pending offers remain on the host; fully secure reconnect/rejoin is not implemented.
10. Regression spot checks: single-target Lone basic, 3-tile lateral Wide Slash, 29.97fps ripple timing, Kael spear follow-ups, Archer Backup, touch camera and unit selection.

- [x] v4.23 isolated regression checks: compact hotkeys, new hero insert, rank 2→3 capacity, Q/E regiment labels, checkpoint retention, packet identity. 108 tests passed.
- [ ] v4.23 live PC+Android check: multiple recruits, keyboard double-press/camera center, HUD legibility and human multiplayer.

## v4.22.1 — AoE perimeter opacity hotfix (2026-11-04)

- **Only** the shared ability-area outline was softened from **72%** to **38% opacity** and from 1.9 to 1.35 CSS pixels. The fill remains 15%, so the perimeter stays readable but is less dominant. Both use the same existing fade envelope (hold .78 s after start; fade .45 s).
- The selected character's true screen-space silhouette, selected ground circle, enemy lines, and all gameplay are intentionally untouched. Damage radius and 13-cell radial ground compression are also unchanged.
- Shared source file: `src/engine/04_world_camera_and_rendering.part` constants `SKILL_AREA_OUTLINE_ALPHA` and `SKILL_AREA_OUTLINE_WIDTH`. These can be tuned later without changing any gameplay logic.
- v4.22 complete editable rollback is at `archive/previous_v4_22/`. Multiplayer wire protocol remains 414/6. Validate visually on Android and PC.

## v4.22 regression / device review
- [x] Minimal intro menu retains AI dropdown and Training Ground / Solo / Multiplayer buttons.
- [x] Moving caster after ability triggers does not shift impact center, skill stroke or final AoE outline (isolated automated tests).
- [x] Targeted effects stay at target cast-time tile; 102 Node regressions.
- [ ] Visual test in real WebGL browser (PC/Android) including camera-follow and fast hero movement during ripple.
- [ ] Live multiplayer observer sees ripple at original world position.

## v4.21 cross-ripple + border test plan

- Automated `node --test tools/regression.test.mjs`: **97 passed**, including true all-round Skill 1 in all orientations, center/cardinal/outer diamond phases, keeping a directional `sweep` helper for future abilities, and perimeter-edge omission of shared lines.
- AoE fill must be very faint, perimeter much more visible; remains fully bright until about halfway through the ground ripple and then fades. Verify a small/mid/large hero skill plus single-target skill and healer target visually.
- Check on rotated/zoomed camera, Training Ground, Android portrait, rapid overlapping casts, multiplayer guest rendering. Automated isolated checks are not a real WebGL playtest.

## v4.20 skill readability QA

- [x] Node: Training Lone Hero cards size by skill count and button min width, with scroll instead of compressed four-skill grid.
- [x] Node: selected-only projected circular ground mark; old square plate removed without affecting selected silhouette outline.
- [x] Node: AoE tint reflects real Euclidean damage radius, single-target spells mark only one tile, tint delayed and expires.
- [x] Node: longer left-to-right and 1/2/3 compression timing; exact zero after recovery, maximum overlap cap and unchanged damage.
- [x] Node: host includes optional skill area packets; guest-local visual clocks separated from terrain impacts; stage/training cleanup.
- [ ] Browser + Android: four-skill Champion/Legend abilities have comfortably sized tapping targets.
- [ ] Real WebGL: ground circle follows selected unit during camera rotation/zoom, without becoming a glowing square.
- [ ] Real gameplay: training AoE tint and ripple readable at small screen size, no flashing flood effect; no phantom damage footprint.
- [ ] Live WebRTC: guest sees everyone's skill range cues, and only their own movement order paths.

## v4.19 Training Ground QA additions

- [x] 90 automated VM/regression tests, including mode isolation, tile-flatness, 4 hero types, regiment pairs, champion/legend, infinite HP dummy, passive/no-attack, active/attack toggle, heal, clear, and local-only restriction.
- [x] Build both solo and itch editions from one source, same P2P protocol.
- [ ] Android and desktop: Training Ground opens from main menu; panel visible; tap Place then tile spawns chosen unit, while drag/pinch camera gestures never place.
- [ ] Every tile including previous towers is visibly flat and traversable; no crystal or lingering crystal healing zone.
- [ ] Enemy standard/brute/swift dummy never dies even under multiple skills; toggle attacks ON/OFF and verify behavior changes immediately.
- [ ] Spawn two regiment detachments, select Q/E, use skill buttons, test after many placements and horizontal HUD scroll on mobile.
- [ ] Exit Training Ground and begin normal run; original obstacles, crystal, run/intermission, shop, co-op must be restored.
- [ ] Actual WebGL screenshots / Android GPU performance / live 2–4 player multiplayer smoke test (browser navigation blocked during build).

## v4.18 skill-impact acceptance

- [x] Node: exact 0.105s flash and 0.30s action stroke, no ground press until post-slash, skill damage still immediate.
- [x] Node: 13-cell diamond rings 1/4/8, smaller Falling Blade ring, exact future square9 and directional caster left-to-right sweep.
- [x] Node: strong initial depression, easing return to exactly 0, bounds and terrain collision invariant, skill cooldown/whiff guard, 16-event/.42 cap.
- [ ] GPU visual test at several zoom levels; make sure upward flash is subtle and clear, slash lasts 0.3s, tiles press after not during slash.
- [ ] Android performance / reduced motion; 4 players casting at once, tall blocks and corner cells.
- [ ] Peer host/guest timeline consistency under normal RTT; pause/speed changes, intermission cleanup; no gameplay damage drift.

## v4.17 terrain ripple QA

- [x] Node: facing-relative LEFT→RIGHT sequencing, center-out 3x3 and circles, temporary-only terrain height, bounded effect overlap, host packet plumbing.
- [ ] Actual WebGL: no incorrect bright/glowing meshes, tile seams acceptable, 0.4–0.7s recovery looks pressed rather than raised.
- [ ] Android: FPS stays acceptable during 4-player simultaneous abilities and camera zoom/follow; no forced camera shake.
- [ ] Live multiplayer: host and guest see similar timings; old 414 clients ignore new cosmetic field.
- [ ] Verify no collision/pathfinding change, no lingering ripple after intermission or refresh.

## v4.16 one-shot camera focus QA

- [ ] PC: press `1` once (select only), press `1` twice quickly (pan to slot 1); hold `1` (no focus).
- [ ] Android: double-tap card portrait without browser zoom, skill use, or movement order.
- [ ] Regiment: double-tap Q/E detachment half and double-press Shift+slot for Bravo.
- [ ] Selected unit walks during transition: camera stops at original captured location, no tracking.
- [ ] Focus on a unit while F follow is active: follow disengages without zoom restore.
- [ ] Camera drag/pan/zoom/rotate/Home interrupts one-shot focus.
- [ ] Dead, retired and remote units cannot be centered via own-unit controls.
- [ ] Verify different zoom/yaw, portrait Android scaling and live host/guest camera independence.

Automated v4.16: 72 Node tests. Human WebGL/mobile/P2P QA pending.

## v4.15 follow camera acceptance (pending real-device testing)

- [ ] Select a hero in combat, press `F`: view should smoothly zoom ~24% closer and follow it while marching, turning, fighting and stopping. Do not move the hero just by focusing the camera.
- [ ] Press `F` again: smoothly restore the exact pre-follow view and zoom, even after a chase. Test on a zoomed/rotated camera.
- [ ] Switch selected unit via card, body click, slot number, regiment Q/E: camera smoothly follows the newly selected owned squad without toggling. Enemies and other players' units must not become follow targets.
- [ ] Pan via pointer drag or arrow: leave focus mode and keep user-controlled camera placement. Home resets view and disables focus. While focused, wheel zoom and rotate should be usable.
- [ ] Android: touch `◎` in camera dock; verify aria-pressed/active style and no unintended battlefield orders. Pinch, twist and drag should not accidentally issue move commands.
- [ ] Four-slot Lone Hero: plain F does **not** cast skill; `Shift+F` casts fourth ability; on-screen skill button still works. Q/E/R, regiment Q/E, formations, pause and text inputs still work.
- [ ] During local co-op guest sessions, each player can focus their own units independently; no camera control sent over P2P, and camera follows guest position smoothing.
- [ ] Check stable frame rate and selection outline alignment at close zoom on PC and Android.

**Automated v4.15:** 65 isolated tests; Node/HTML checks do not substitute for running WebGL or live network playtests.

## v4.14 testing ledger — 58 automated checks passed

**Mandatory manual QA before claiming cross-platform completion:**

- [ ] Start solo, draft a regiment, finish three waves, use final caravan, enter intermission, continue and finish a second encounter. Confirm a new run starts with blank progress after restart.
- [ ] Upgrade a hero and both regiment detachments; preserve player slot/`Q`/`E` assignments, stats, HP, mutation and unused supplies in encounter two. Movement routes, enemy corpses/FX and cooldowns must **not** persist.
- [ ] On stage two, expect a fresh 220-HP crystal and modestly larger enemy wave counts, but the **same** map.
- [ ] With 1–3 AI companions, verify they auto-ready without blocking the human intermission. With 2–4 human peers, verify guest ready, host transition and return to fighting.
- [ ] Disconnect a nonhost during intermission; host should not wait forever. Test guest packet freshness and rejection of older app/protocol versions.
- [ ] View regiment Alpha and Bravo at normal PC and Android zoom: each should show five **distinct** models with a visible, not hero-sized, center flag bearer. Test selection, body-centered hitboxes and the fixed v4.12.2 outline.
- [ ] Check performance/visibility of five figures after damage, and confirm the health bar (not removed bodies) indicates attrition.
- [ ] Verify zoom/pan/touch gestures and no accidental commands during intermission or combat.

`node --test tools/regression.test.mjs` covers 58 isolated tests (the original 51 plus 7 new run/visual checks). `python tools/verify.py --baseline` validates releases, archived v4.4, source syntax and the entire regression suite. Tests do **not** guarantee live WebGL, mobile browser behavior or WebRTC session success.

## v4.11 precise body selection — test on desktop and Android

- [ ] With two units close together, click the **rear unit's torso through the foreground unit's tall spear**; rear unit should become selected instead of the foreground unit.
- [ ] Click a spear tip, tall banner or floating slot label **above** a unit's body; it must **not** select that unit by itself. Slot labels remain visible and continue to identify units.
- [ ] Click the hero torso, individual troop torsos, including marching units and soldiers in a stance exchange; these must still select their squads.
- [ ] On Android, tap the body of a small soldier at normal zoom; selection remains achievable without a huge invisible hitbox.
- [ ] Empty ground still issues movement, desktop right-click still forces an order, and a moving unit stays selected on tap release.
- [ ] With multiplayer allies stacked, own and other players' squads remain distinct and ownership is respected; v4.10/v4.11 rooms have unchanged wire compatibility.

**Automated:** 36 real-source isolated regression tests pass (not a live WebGL screenshot or peer/network smoke test).

## v4.10 selection patch — playtest checks

- [ ] Select units by clicking the hero, the outermost soldier and the floating slot label (desktop and Android). Old selected unit must not move.
- [ ] Tap a unit while it is marching; release at approximately the same screen position; it should still become selected.
- [ ] Tap a non-owned ally in multiplayer; it should not issue a move or change selected unit.
- [ ] Tap empty ground to move and right-click near units on PC to issue a deliberate forced ground move.
- [ ] In a regiment occupying deployment slot 3, check visible `3Q` and `3E` labels and existing Q/E selection shortcuts.
- [ ] Test overlapping squads, short screen heights, and touch target sizes.

**Automated v4.10:** 33 tests exercise source-level selection/commands alongside all earlier rules. This is not yet a live WebGL, Android or peer-to-peer acceptance test.

# Test checklist and regression ledger

## v4.9 real-device smoke tests (still pending)

- [ ] Switch Balanced → Shieldwall → Spearhead during combat. Four soldiers move into position with small individual delays; the hero follows a little later rather than every model teleporting.
- [ ] Issue another stance order mid-animation: station positions remain continuous (no snap back), both when standing and during a hard marching turn. Combat stats respond immediately.
- [ ] Observe an approaching grunt from far away: coral dashed public intent is visible for several tiles; no phantom moving trail when it is attacking right beside a squad/crystal.
- [ ] Compare PC and Android: enemy trail is visible but not distracting, at most ten deduplicated approaches. Check readable/consistent enemy intent for host and guests.
- [ ] Select one of two friendly squads: only selected unit gets lit ground/endpoint tint; unselected regiment never has green floor disk; owner's faint movement lines still render.
- [ ] Join two v4.9 browsers on different devices; confirm animations, units, enemies, selection scope and path privacy. Older versions must be rejected by separate multiplayer room identity.
- [ ] Run full three-wave balance and performance checks on mobile after the changes.

**Automated now (v4.9):** `python tools/verify.py --baseline` verifies the *archived v4.4 files* against SHA-256 manifest values, validates v4.9 ZIP/source synchronization, Node JS syntax, HTML IDs, solo/online entrypoints and runs **28 actual-source Node regression tests** (`tools/regression.test.mjs`). These isolated checks do not prove rendering, touch, multi-device networking or full gameplay.

## v4.8 new smoke tests (must test on real devices)

- [ ] Compare regular enemy acceleration and right-angle/180° pivots to player squads on wave 1; new movement shouldn't feel like instant skating or get stuck while repathing.
- [ ] Confirm brutes feel slow/heavy, swift enemies noticeably faster, and all three still rapidly face their target when attacking.
- [ ] Observe first two enemy path tiles as dim coral dashed lines with no bright glowing endpoint; multiple enemies sharing a corridor should not create a wall of red.
- [ ] On guest and host screens, the same enemy routes are public; **another player's own unit movement path remains invisible**, even if enemies are displayed.
- [ ] Check wave 1–3 survivability after enemy slowdown: enemies must still exert real crystal pressure, especially with two-tile passive healing. If trivial, tune spawn/pace rather than undoing movement ease.
- [ ] On Android and desktop, paths remain quiet even with wave 3 enemy counts; monitor overlays and snapshot interpolation with 2–4 peer sessions.
- [ ] Confirm old v4.7 clients cannot join v4.8 rooms.
- [ ] Preview is an illustration; browser still blocked local capture by administrator. Capture actual gameplay on a real device before final publication.

## v4.7 new smoke tests (must test on real devices)

- [ ] Solo PC: a single-tile marching order starts at partial speed and accelerates; Hold brakes; destination/path still match route.
- [ ] Hero + soldiers: defensive hero stays behind frontline; offensive hero ahead; 90° turns rearrange members; 180° front/rear exchange has no obvious body overlap and no rigid orbit.
- [ ] Combat: shoot or strike from behind/side; individuals face the attacker quickly without shuffling the entire formation.
- [ ] Lone hero and regiments: quick individual pivot/hop, without hero/frontline swap; knights should visibly outrun normal foot regiments.
- [ ] Wren, archer regiment and archer active skill: moving arrow rises and falls, no flat straight slide; only bow strikes are affected.
- [ ] With multiple rapid orders and obstacles, no stuck turn loops, diagonal drifting, unexpected teleport, or excessive movement delay.
- [ ] Run solo with 0–3 AI players and waves 1–3: tactical changes are not inadvertently too difficult/easy. Crystal heal remains useful but not mandatory.
- [ ] PC and Android co-op with **both devices on v4.7**: facing, turning and guest predicted pace match host; check corrections and snapshots at high latency.
- [ ] Confirm older v4.6 clients cannot join v4.7 rooms (protocol deliberately changed). Verify no other player's private path overlays appear.
- [ ] Preview in this kit is a **schematic illustration**, not an actual WebGL gameplay screenshot.

## v4.6 new smoke tests

- [ ] On desktop and Android, select a unit and order a distant tile: the line is barely visible, slowly drifting, with a faint highlight on the final destination **tile** in class color. No bright terminal dot.
- [ ] Repeat move / Hold / arrival: the highlighted tile follows the most recent accepted target and clears when the route completes.
- [ ] With two player clients, confirm each player's destination tint and route remain invisible on the other client's screen; crystal zone is visible to everyone.
- [ ] Damage a unit, move it inside ≤2 tiles of crystal: watch HP recover at ~5/second, capped at max; one tile outside radius must not heal. No dead-unit revival or beacon repairs.
- [ ] In the first Supply Caravan, check **Mira + Squad** appears as a distinct three-supply offer; buy, select, and use her healing ability. First wave opening choices remain combat-capable.
- [ ] Verify offer layout still fits on Android landscape/portrait shop scrolling; support unit and aura can render with 4-player squad counts.

## v4.5-specific smoke tests

- [ ] PC/Android: select a unit, tap ground; verify a **thin, dashed, faint line** in the unit's class color follows bends around obstacles and clears upon arrival/Hold.
- [ ] Check that two of your moving units can display independent paths at once.
- [ ] Multiplayer: host P1 and guest P2 command different units; each viewport sees **only its own route lines**, even while seeing allied squads.
- [ ] Multiplayer: guest move intent survives 260ms compact snapshots, updates on a second command, and disappears if host denies/expires request.
- [ ] Regiment in slot 1: Alpha has on-field badge `1A`; Bravo `1B`. Press `1`, `E`, `Q` and verify selection switches in that order.
- [ ] Hero in slot 2: press `2` then `Q` and verify hero skill (not regiment selection).
- [ ] Other-player marker shows `P2·1` rather than an ambiguous local `1`. Two-slot lone hero shows `3–4`.
- [ ] Android: tap regiment Alpha/Bravo in the bottom card; labels and paths remain legible without obscuring battlefield.


## Required manual smoke tests before publishing a changed build

- [ ] **Solo 0 AI, PC browser:** enter draft, choose each archetype in separate runs, make movements, formation changes and skills, survive wave 1, buy/upgrade, progress to wave 2, finish wave 3.
- [ ] **Solo with 1–3 bots:** bots draft and move, shop/ready transitions do not stall, wave counts match `waveDifficulty`.
- [ ] **Android browser:** WebGL scene loads, portrait/landscape behavior, no accidental scroll or phantom pointer, visible battlefield and touch targets, formation long-press selection, smooth enough at realistic army counts.
- [ ] **Both release modes:** standalone solo hides online room controls; multiplayer ZIP shows room creation and join while also allowing solo.
- [ ] **Two devices on same network:** host and guest join, draft, move, hold, attack, shop, ready; host-only controls remain host-only. Guest moves should display rapidly but settle to host authority.
- [ ] **Mixed PC + Android:** perform the same with different device types and touch vs keyboard/mouse input.
- [ ] **Up to four clients:** unique slots and colors, host join order, late join behavior, room full rejection, disconnect midwave, retries, no unauthorized enemy/other-player commands.
- [ ] **Restrictive networks:** failure message is clear; note that NAT/firewalls may require a TURN relay, not just a code fix.
- [ ] **Networking regression:** JSON snapshot size, RTT, acknowledgments, interpolation, and no broken movement after multiple orders.
- [ ] **Performance:** FPS and memory on a real Android device, desktop, mobile shadow toggle, many units and effects, long session without memory accumulation.
- [ ] **Preview provenance:** release screenshot is captured from actual running build, or visual art is explicitly labeled as a *preview/concept*.

## Additional tests to automate before true module refactor

1. Extend existing `waveDifficulty` table coverage if encounter formulas change.
2. Extend tested pathfinding invariants with edge/start-in-blocked-map cases and randomized generated maps.
3. Recruit and shop economy: four-slot cap, regiment costs one and splits into two, promote/retire rules, wave progression.
4. Combat: formation multipliers, cooldowns, healer targeting, enemy beacon damage, win/lose conditions.
5. Network: host validates owner and action; state pack/unpack versions, guest presentation-only movement and ack.
6. Responsive UI DOM controls and mobile pointer events with browser automation.

## Recovery baseline, recorded 2026-11-03

- v4.4 shared source ZIP, multiplayer ZIP and solo HTML available in `archive/original_v4_4/`.
- The recovered project README asserts that its prior automated solo, AI-bot and mocked network tests passed; **those test scripts are not included in the recovered source bundle**. Do not treat this as an independently reproduced test result.
- v4.4 preview is carried in `reference/` and is not labeled as a native renderer screenshot.
- Real Android, multi-network WebRTC and live visual validation are outstanding.


## v4.12 acceptance checklist
- Automated (43): local label vs remote HUD dots, selected owner silhouette, full remote 3D figures, stance clearance, 180 turn non-stacking, and occlusion ray checks.
- Manual still required: real WebGL selected silhouette at normal zoom; host/guest/AI HUD dots in 1-4 player views; test an enemy/squad behind high map tiles and ensure only those obstacles fade, restore, and don't go fully invisible; rapid Shieldwall → Spearhead → Shieldwall; forward/backwards turn.
- Manual mobile QA: tap selection and selected outline when obstacles become transparent; four-player scene framerate; no movement order accidentally issued while interacting with stacked models.
- Multiplayer: wireVersion 5 / PROTOCOL 410. Compare v4.11 and v4.12 client-only visuals in same simulation, keep clients consistent for QA.

## v4.12.1 outline hotfix QA

- [x] Historical v4.12.1 test guarded shell opacity/order/scale but could not detect an incorrect silhouette; replaced in v4.12.2 with mask-and-edge checks (45 passing).
- [x] Both solo and P2P packages originate from the shared source and match manifest hashes.
- [ ] **Visual/manual:** On Android and desktop, select a hero and squad, including overlapping models. Character should retain original body proportions with a thin colored outer rim and no filled overlay covering the torso/hat.
- [ ] Check selection remains legible against tall terrain and during occlusion fade; verify P2P guests display their own selected squad only.
- [ ] Verify frame rate at 16 squads; no WebGL runtime benchmark yet.

## v4.12.2 selected outline acceptance checks

- [x] Regression verifies that all normal selected model transforms retain exact original scale, renderer composites a mask then an edge shader, and the effect is restricted to the selected local living squad (45 tests).
- [ ] **Real browser:** Select a lone hero and a formation. The character's cloak, helmet and body remain identical brightness and thickness to their unselected appearance; only a narrow outside border appears.
- [ ] **Overlaps:** A soldier partly behind another soldier has no halo drawn through the model interior. Confirm border behavior with faded tall terrain.
- [ ] **Android:** Test in landscape with 2–4 player groups; verify stable frame timing when selection is on/off, without a shimmering edge. Reduce mask resolution if needed.
- [ ] **Nonselection:** Selecting another unit removes the former outline instantly; no enemy/other player receives a halo. Verify healing-zone and selected-ground lighting still work independently.
- [ ] **Cross-platform multiplayer:** v4.12.2 should be interoperable with v4.10–v4.12.1 as wireVersion 5 / PROTOCOL 410 remains unchanged. Real peer play not tested.

## v4.13 camera and larger-world acceptance checklist

- [x] Source-level tests: 19×15 map connectivity, crystal healing center, 4-player starts, drag vs click, two-finger gestures, camera keys, projection offset (51 total).
- [x] Solo HTML and multiplayer ZIP use identical compiled engine.
- [ ] Browser: mouse left-click selects/commands, left-drag pans without giving orders; right-click forces move; Alt-drag rotates; wheel zooms around cursor; Home resets.
- [ ] Android: one-finger drag pans, tap selects/moves, two-finger pinch zooms/twist rotates, camera dock reachable without covering bottom command bar.
- [ ] All four player models/labels/outline visible and correctly anchored when camera rotates and zooms, including portrait mode.
- [ ] World map edges clamped, objective crystal centered `(9,7)`, enemies can path from all edges.
- [ ] Run all three waves on larger map; tune slower approach if needed.
- [ ] Performance: Android coarse pointer, 4-owner AI, real 2-4 peer WebRTC, shadows on/off.
- [ ] Real screenshot (not yet obtainable in this environment); bundled image is schematic only.
