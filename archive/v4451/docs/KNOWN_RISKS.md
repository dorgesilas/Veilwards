> **Current release: v4.41.** Start at [START_HERE_v441.md](START_HERE_v441.md) and [AI_HANDOFF_v441.md](AI_HANDOFF_v441.md). The following is retained history. F4 reward descriptions are corrected; 226 tests (212 existing + 14 new). Protocol 438 / wire 10 remain unchanged. v440 movement correction still requires real WebRTC and Android verification.

> **Current release: v4.40.** Read [START_HERE_v440.md](START_HERE_v440.md) and [AI_HANDOFF_v440.md](AI_HANDOFF_v440.md). The following material is retained history. F3 is now fixed; F4 remains open. Current tests: 212 (202 existing + 10 new). Protocol 438, wire 10 and app ID v438 are unchanged.

> **Current release: v4.39 controlled maintenance (2026-11-09).** Start at [START_HERE_v439.md](START_HERE_v439.md). The text below is retained historical reference and may describe obsolete build names, counts, protocols, controls, or archive paths. Current source is `src/`; build with `python build.py`, verify with `python tools/verify.py`. There are 202 tests (200 existing + 2 new); protocol 438 / wire 10 / app ID v438 are deliberately unchanged. Only audit F1/F2 are fixed; F3/F4 remain open.

## v4.35 validation boundary

Automated tests verify Training Ground log clear/refresh/reset/filter behavior in a simulated DOM; live touch/Android browser input and WebGL/4-player multiplayer still require manual verification. Game renders from CDN-hosted Three.js at runtime. No advanced RTS target/attack-move/multi-select yet. No performance/Ascension work in this patch.


## v4.34 — 2026-11-07

Phase 2 general upgrade expansion: Lone Hero Damage Training (+10% additive per rank up to +50%, all damaging actions); Wren Piercing Strike (every fifth Main Attack replaces normal with one five-tile line for 70% effective Warband power per enemy, already casualty-scaled); Regiment Inspired Strike (every third Main Attack independently for Alpha/Bravo; 10–40% surviving power; center Main impact + FOUR cardinal neighbor Secondary splash, kills do not cancel). Normal odd-stage rewards and Training Ground both support all three. **174/174** source-level tests green. Multiplayer protocol 434 and room app ID v434. Performance optimization and Ascension deliberately postponed. Details: `docs/PHASE2_GENERAL_UPGRADES_v434.md`. Real-device WebGL/Android/WebRTC QA pending.

## CURRENT v4.33 — 2026-11-07

Solo AI scheduling/path safeguards, nearest-target update reductions, fewer shadow-casting accessories while preserving all soldier models and animations, plus sustained-FPS diagnostics in the existing combat HUD. Regression suite **169/169 passed**. Protocol 433 / wireVersion 8 / checkpoint schema 2. Root cause of original ally freeze and performance improvement on Android/4-player multiplayer require real-device verification. See `docs/AI_AND_PERFORMANCE_v433.md`. Full v4.32 rollback at `rollback/v4.32/`.

## CURRENT v4.32 — 2026-11-07

Unified three-card random shop (recruit Warbands/Regiments or promoted Lone Hero), single-use offers, player-independent shop rolls, confirmation/Cancel before spending, roster retirement side menu and discounted rerolls when an unpurchased offer becomes invalid. Separate odd-stage general upgrades and +3 wave supplies remain intact. Rerolls currently use provisional **2 supplies** (discounted **1 supply**). One +1-supply fallback per wave shop when the eligible distinct offer pool has fewer than three options. Protocol **432**, wire version **8**, checkpoint schema **2**. **164/164** automated checks pass; Android/WebGL/WebRTC device testing still pending. See `docs/PHASE2C_THREE_CARD_SHOP_v432.md`. Full v4.31 rollback now included in `rollback/v4.31/`.

## v4.31 Phase 2B outstanding verification

- Physical Android portrait/landscape scrolling of three-card reward overlay and popup ledger, especially small 16:9 field, need validation. HTML/CSS preview is not proof of actual WebGL gameplay.
- Network guest offer claims and 2–4-player Ready gates are source-tested only. Test real WebRTC, packet delay/replay, connection drops, and player joins between waves.
- Guest packet sends all players' raw upgrade ranks/offers for shared state; screen does not show someone else's choice, but data privacy against technically capable peers is not guaranteed.
- Reconnect identity is not available. Disconnected owner's slot is reserved and original reward choices are stored, but cannot be claimed again until a secure reconnect protocol is introduced.
- Existing host departure still closes the lobby; dropped player squads are NOT yet fully parked/preserved under the earlier proposed army removal/rejoin rules. Do not treat v4.31 as implementing that behavior.
- Dynamic card figures are provisional estimates from the current roster. Kael allies must still satisfy target-in-range constraints at actual hit time.

## v4.31 Phase 2B outstanding verification

- Physical Android portrait/landscape scrolling of three-card reward overlay and popup ledger, especially small 16:9 field, need validation. HTML/CSS preview is not proof of actual WebGL gameplay.
- Network guest offer claims and 2–4-player Ready gates are source-tested only. Test real WebRTC, packet delay/replay, connection drops, and player joins between waves.
- Guest packet sends all players' raw upgrade ranks/offers for shared state; screen does not show someone else's choice, but data privacy against technically capable peers is not guaranteed.
- Reconnect identity is not available. Disconnected owner's slot is reserved and original reward choices are stored, but cannot be claimed again until a secure reconnect protocol is introduced.
- Existing host departure still closes the lobby; dropped player squads are NOT yet fully parked/preserved under the earlier proposed army removal/rejoin rules. Do not treat v4.31 as implementing that behavior.
- Dynamic card figures are provisional estimates from the current roster. Kael allies must still satisfy target-in-range constraints at actual hit time.

## v4.20 validation risks

- Automated VM tests cannot prove the projected circle or class-tinted AoE tiles are readable under Three.js rendering, camera rotations, fog/obstacles, or on Android. Verify them on device.
- Training bottom bar now scrolls horizontally to fit 4-skill Lone Heroes; on portrait phones some skills may initially lie offscreen. Validate horizontal swipe without accidental ability activation.
- Skill area events add a small optional `skillAreas` field to multiplayer snapshots. v4.14 protocol and wire v6 remain unchanged, but clients from older visual releases will not render the cue; synchronize client release versions for real tests.
- Wave overlaps are depth-capped, but numerous simultaneous casts may still affect low-end device performance. No reduced-motion option yet.

## v4.19 Training Ground risks / testing needed

- Training spawner UI and actual Three.js flat terrain have only source-level/VM coverage. Chromium blocked local file and localhost navigation in this runtime; Android touch placement, horizontal roster scroll, impact VFX and device FPS remain **unverified**.
- Training is deliberately local only, even in the multiplayer HTML distribution. Do not sync or expose arbitrary dummy spawning across WebRTC without a new host authorization design.
- Safety model counts are capped to 32 training deployments and 36 dummies, but many combined skill VFX may still slow mobile hardware. Add runtime performance limits if needed.
- `state.training` shares phase `'combat'` for unit skill and movement reuse; all future defeat, wave, crystal-heal, map and P2P logic must explicitly exclude it when appropriate. Check `docs/TRAINING_GROUND.md` and regression cases before changes.
- Training is in-memory and resets on refresh/menu. No saved sandbox scenario export yet.

## v4.16 camera-focus risks

Manual QA required for rapid Android double taps, mouse double-clicks, visually smooth camera easing, HUD portrait ability behavior change, and local camera switching during network guest interpolation. Automated tests do not validate actual touch/DOM/WebGL event interaction or live co-op. The follow mode still uses F and the fourth Lone Hero skill uses Shift+F.

## v4.15 follow-camera manual risks

- Verify actual mobile/desktop camera tracking in WebGL: render-target outline, terrain fade, overhead labels, unit selection and touch hitboxes must remain aligned during the animated zoom and panning. The 65 Node tests use camera stubs and cannot prove GPU behavior.
- Camera follow is viewer-local and only tracks a living, owned squad during combat; killed/retired target should disengage. During camera drag follow disengages to avoid tug-of-war. Rotation while following remains enabled; test with rapid selection changes and multiplayer guest interpolation.
- Fourth ability on **4-slot Lone Hero** is now Shift+F. On-screen skill control remains usable. Verify no confusion with normal hero Q/E/R, regiment Q/E or text inputs. No new networking protocol.
- This patch does not introduce run persistence, checkpoint saves, third-person character controls, or automatic combat orders.

## v4.14 new risks and non-goals

- The `ENCOUNTER_REGISTRY` currently contains two IDs referencing the **same 19×15 world**. The `mapId` field is descriptive for now; true map switching still requires a stage/map factory with terrain, pathfinding, spawn and render cleanup.
- `state.run` is only in browser memory; no save, reload restoration, host migration or reconnect. Recorded seed is reserved and does not currently drive encounter RNG deterministically.
- Checkpoint field allowlist is designed for current stats. New relic, status, equipment, shop resources or resurrection rules **must explicitly extend it**; otherwise those fields will be lost after the first encounter.
- New `ENCOUNTER_OBJECTIVES` dispatcher supports one actual objective (`defend-beacon`). Escort/siege need their own objective and map/AI/render/attack integration, not only new IDs.
- The v4.14 run transition is tested in isolated Node rules, not real multiplayer or GPU browser. A disconnected peer at intermission needs manual testing; host remains critical.
- Regiment figures always render five when detachment is alive, even if abstract `soldiers` has fallen to fewer; the HP bar/stat controls combat strength. This is a readability choice, not five separate damageable units.

# Known risks, constraints, and technical debt

| Topic | Actual situation (v4.4) | Impact / guardrail |
| --- | --- | --- |
| Single long closure | ~1,550 lines, globals cross simulation, UI, rendering and P2P | Strong chance of accidental coupling. Current `.part` split is organizational only. |
| No independent runtime modules | Part files are concatenated into one lexical scope | Cannot run/import a `.part` directly. Introduce actual modules with dependency contracts plus tests. |
| CDN dependencies | Three.js jsDelivr and Trystero esm.sh | Internet needed; archived source alone cannot run offline. Pin and eventually vendor, then retest. |
| Fixed world assumptions | 13×10 tiles, many hardcoded coordinates (beacon, spawn, obstacles, camera) | Procedural stages must update simulation/pathing/renderer/UI/net together. |
| Client-side performance | Shadow textures, mesh pools, dynamic effects, four players and squads | Benchmark actual Android WebGL before advanced terrain/displacement. Avoid full mesh rebuilds every frame. |
| Peer-to-peer networking | Host authoritative WebRTC, public signaling, browser tab host, no hosted relay guarantee | Connections may fail across some networks; host disconnect interrupts session. Need reconnect/TURN plan. |
| Snapshot-based sync | ~260ms host packets with interpolation/prediction | More units, terrain changes and effects increase packet size and drift risk. Version wire protocol. |
| Randomness | `Math.random()` for drafts/spawns, no explicit seeded run saved | Harder to reproduce bugs and deterministic procedural maps. Capture seed and generated map in state first. |
| Save/load | No built-in persisted game state | Handoff is source recovery, *not* recovery of any interrupted playable run. |
| Test coverage | Twenty-two actual-source Node regression cases through v4.8; no complete browser test suite yet | Expand focused tests with browser, combat and live multiplayer coverage before reworking combat. |
| Version labels | Filename is v4.4 but HTML `<title>` still says Playtest v4.3.3; network APP_ID is v43.3 | Version drift is cosmetic/compat concern. Fix carefully with next release, preserve protocol compatibility. |
| Security | Host validates action owner, but game is a casual P2P prototype | Not cheat-proof; do not expose arbitrary remote JS or assume P2P game traffic is trustworthy. |

## v4.8 enemy-march caveats

- Changing enemy movement delay and top speed alters encounter pressure across all waves. Retreat and interception timings, especially near the crystal healing zone, need real playtests before balancing.
- Enemy trail previews intentionally show up to two next tiles, not a globally guaranteed final destination. Paths are current AI intent and can change when an enemy acquires a nearby squad as a target.
- Enemy motion fields and new wireVersion 4 / PROTOCOL 48 isolate v4.8 multiplayer from prior clients, but peer/network UX remains unverified on real devices.
- The test suite verifies route logic and overlay calls only, not WebGL/frame pacing or mobile visual comfort. An actual play screenshot couldn't be obtained due to Chromium navigation restrictions.

## v4.7 new movement-system caveats

- The slowdown changes balance and could make defensive interception tougher. Real wave playtests are required before treating these pace values as final.
- Hero and soldier crossing is visual station interpolation; individual models do not collide with each other and could briefly overlap on certain camera angles. Enemy targeting still acts on the **squad center**, not the visible location of a specific soldier.
- Bow arc affects visual FX but not hit timing; even if the arrow appears mid-flight, host damage is already applied. Changing that later needs authoritative projectile mechanics and tests.
- P2P wire v3 and protocol 47 isolate v4.7 from incompatible clients. Snapshot size increased by several numeric fields per squad. Must benchmark guest correction and packet sizes on mobile and 4 peers.
- Browser screenshot capture was blocked by administrator in this environment; source-level automated tests are not evidence that new formations render cleanly in WebGL.

## Scale assessment

The **browser/Three.js engine is not at an intrinsic feature limit**. More stages, units, upgrades and map generation are feasible. The bigger risk is expanding *coupled assumptions* and degrading mobile performance/net sync. Tile-based height maps are much lower-risk than true terrain deformation that affects pathfinding, physics and shadows. Evaluate cost with profiling and small feature spikes.

## v4.9 stance/overlay caveats

- Stance exchanges are procedural **model** repositioning, not five separately simulated units. Hero/soldier positions can briefly overlap, especially during simultaneous 180° travel turns. Real PC/Android WebGL playtest is still required.
- Switching stance immediately updates combat multipliers; the 0.56s animation has no movement or skill delay. Repeated stance changes preserve prior local offsets in compact packets.
- Enemy approach lines are indicative, not a guaranteed future path: hostile AI may retarget during pursuit. Do not send private player intentions to other peers.
- Six-tile path reconstruction on guests uses local public enemy and squad positions. Actual authoritative route can change before the next network packet.
- Destination tints and under-unit selection markers only appear for viewer-selected squads. Crystal heal-zone tiles remain faint regardless of selection.

## v4.10 selection caveats

- Projected-capsule picking is not a true GPU raycast. Very dense overlapping allied formations can still be ambiguous; ties favor the user's own units. Test on small Android screens, fast marches and four-player mixed rosters.
- The label hit area deliberately takes priority over the ground behind it. Use right-click on desktop, or an adjacent empty ground tile on touch, for orders near a label.
- Live pointer and browser rendering checks remain manual unless an actual WebGL session has been captured.

## v4.11 body-picker caveats

- Screen-projected ellipses approximate torsos, not exact GPU silhouettes. Deep overlapping bodies may still be ambiguous when the actual selectable centers coincide. The nearest normalized body center wins, with a tiny prior-selection bias; adjacent selection from the bottom card remains an option.
- Floating slot badges deliberately no longer function as pick targets, because a badge could sit directly over a lance tip. This trades one easy shortcut for reliable body precision.
- Real Android hit area tuning depends on screen scale and DPI; verify troop selection before further shrinking the ellipses.
- No network schema change; v4.11 can co-op with v4.10, but v4.10 clients retain older, broad local hit-testing behavior.

## v4.13 larger arena and camera risks

- This is a static 19×15 map, not procedural generation. Enemy travel times have grown; reassess wave pacing and crystal healing balance during real play.
- Orthographic camera rotation changes screen-facing directions but **not** heading, world coordinates or multiplayer path data. The UI ray picker uses the camera projection and should be checked across extreme zoom/orbit angles.
- Mobile portrait viewport previously positioned FX canvas differently from the WebGL canvas; v4.13 aligns them. Check onscreen slot labels and dashed paths in portrait.
- Extra 155 tiles and a larger shadow-frustum increase GPU and CPU work; profile Android and four-player load before more map scaling.


## v4.17 skill tile depression (visual only)
- Canvas overlays, projected shadow marks and logical collision planes use original terrain heights; visually pressed columns may create short-lived thin gaps or minor HUD/shadow separation. Avoid using visual displacement for gameplay ray tests, movement or cover calculations.
- Client impact events are delivered by 260ms-ish host snapshots; guest sees the same scene-time position on receipt but may miss the very earliest frames. Keep event queues bounded and add reduced-motion options before using larger displacement on mobile.
