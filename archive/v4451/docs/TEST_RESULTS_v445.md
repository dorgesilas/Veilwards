# Test / release verification — v4.45

Client release date: 2026-11-10. Linux cloud executor, Python3.12.14, Node24.22.1, Playwright1.62.1, Chromium156.0.8078.79 with SwiftShader software WebGL. No physical Android hardware or live WebRTC session.

## Exact regression accounting

- Original v444 rerun before editing: **326 tests, 326 pass, 0 fail/skip/cancel** (`REGRESSION_BASELINE_v444.tap`).
- Final v445: **372 tests, 372 pass, 0 fail/skip/cancel** (`REGRESSION_v445.tap`). **326 retained (13 adapted), plus46 genuinely new cases**. No old case counted as new.
- Retained callback comparison against the original archived ZIP permits only indices **2,4,6,53,66,68,69,91,110,111,112,113,114** to change. Exact names in UPDATED_EXISTING_TESTS_v445.json. They adapt old HUD-slot numbering, Shift+digit Bravo and related literal callback-argument assumptions to the approved persistent-group controls. They retain identity/capacity, independent regiment halves, camera and other-owner rendering assertions.
- Fixture plumbing loads the real selection/group helpers and uses actual replaceViewerSelection in the test API rather than setting only the old primary variable. Real callbacks are tested; some inherited source-preservation assertions remain. No failed test was skipped or bypassed.

46 new cases exercise real pointer/key/checkbox/change callbacks, selection ownership/pruning/focus, Ctrl/Shift assignment and recall, default/no-overwrite membership, spacing and partial failure, mixed assigned modes, focused skill fallback, combined outline membership, focused defense, and actual multiplayer cmd/orderAck/state callbacks.

**Required stage scenario passed:** create a run and Bran+Kael, assign both to Group1 via actual key callback; clear all three actual waves through update→reward→shop, finish the encounter→intermission→readyNextRunEncounter, reconstruct squad objects, retain selection/focus, deselect, press1, and recover those same living stable IDs. Related tests cover additional recruitment, retirement, reversed presentation roster, formation/orders/deselection, explicit revival, Training ClearAll recycled IDs, new-run reset and guest same-run wave/shop/reward/intermission/encounter snapshots. Current two-encounter authored itinerary is tested; no new/future map was added.

Multiplayer callback tests send one existing command per selected squad, verify distinct seq/destinations and authenticated per-squad owner/alive validation, partial rejection, independent/late/timeout cleanup, confirmed spaced Defense after callback→ack→snapshot, host canonical anchor preservation despite stale target coordinates, no guest combat resolution, and no group/selection data in gameplay packets. Callback tests do not establish live transport or device behavior.

## Browser smoke: 4/4 passed

| Build | Inputs/viewports | Result |
| --- | --- | --- |
| Standalone Solo HTML | PC mouse/keyboard,1280×800 | passed,0 page errors |
| Multiplayer index/modules | PC mouse/keyboard,1280×800 | passed,0 page errors |
| Standalone Solo HTML | native touch emulation,844×390 +390×844 layout | passed,0 page errors |
| Multiplayer index/modules | native touch emulation,844×390 +390×844 layout | passed,0 page errors |

Reproducible tools/browser_smoke_v445.cjs and BROWSER_SMOKE_v445.log. Both desktop editions passed the full interaction workflow (BROWSER_DESKTOP_FULL_v445.log); after adding coarse-landscape-only camera clearance, both received a shorter final-layout/native-order rerun on the final builds. Both touch editions passed the full workflow on the final builds. Menu values use Playwright selectOption; buttons and checkboxes receive native taps/clicks. Real Three.js boot, solo multiplayer controls hidden, card native checkboxes, Alpha/Bravo/pair taps, Shift-click on desktop, Ctrl+A or touch SelectAll excluding an owner1 fixture, replace/add/recall via keyboard and touch menu, unchanged focused formation shortcut, no order on Defense pointerdown preview, four distinct anchors and Neutral rearm, subsequent ordinary movement replacing all modes, ordinary manual-target click preserving Attack-Move bases and resuming after target death. Landscape and portrait verify toolbar above roster, all group/tactical/camera hit targets in viewport/unobstructed and group recall. A temporary second-owner squad is a **controlled rendering/ownership fixture**, not a connected network player. Its team-colored dot remains. Palette fields and pause/death setup use controlled diagnostic fixtures; command/selection inputs are real native events.

The browser script initially expected the wrong focused member after Shift-click+SelectAll; that fixture now correctly expects Alpha. Touch placement also exposed unused toolbar width intercepting a field tap. The new row background is now pointer-transparent, with only actual controls interactive; coarse landscape also leaves room for existing camera buttons; the original placement point is retained and elementFromPoint must report scene before the native tap. The touch target fixture is placed clear of friendly silhouettes, respecting the unchanged friendly-first touch picker. Final four checks use the rebuilt corrected CSS and pass. Source-level 372-case suite also covers native callback logic, including group shortcuts while a checkbox is focused.

Screenshots under reference/v445 are actual game renders, not mockups. Desktop/touch preview, four selected defenders, running gameplay and touch portrait are included. Some are deliberately paused for clear HUD/anchor comparison. Native hardware acceleration is unavailable here: existing diagnostic shadows-off toggle limits software cost. CDN Three0.180.0 bytes are fetched with TLS-verified curl and routed to Chromium to address cloud CA trust, without changing shipped imports. No physical Android/performance/fps claim.

## Release integrity

The release verifier passes all372 tests, inventory accounting, syntax, source/docs/tools/reference hashes, ten engine parts, five-file exact disposable same-source rebuild and multiplayer ZIP root/byte parity, plus exact original v444 rollback and direct release/manifest parity. RELEASE_VERIFICATION_v445.log records its result. The complete kit is extracted fresh and its verifier rerun before upload.

Original v444 inventory: **143 files unchanged**. Original complete recovery ZIP SHA-256: **52ca0908c72cb02da4b127909ae2ee302a5219d2f906608cbbd8343bcd950776**. The rollback archive is preserved byte-for-byte; nested earlier history remains intact.

Verifier additionally requires source01 meshes/assets, source03a effects/upgrade registry and p2p_transport to be identical to v444; source03 is identical except applyManualTarget's requested base-order preservation. Thus pathfinding, eight-way costs/corner restrictions, chase hysteresis/repath/rolling-goal movement, speeds/acceleration/turns, combat update and formulas are unchanged. Source02 stat/formation/profile definitions before net and checkpoint field allowlist are identical. Protocol438/wire10/appIDv438/checkpoint2 unchanged; no new packet fields or batch message.

Modified source: parts02,03,04,05,06,07,07b,08; index.template.html and styles.css; build.py filenames. Full list MODIFIED_SOURCE_v445.json and exact SOURCE_DIFF_v445.patch. New controls are viewer-local, with lifecycle reconciliation at recruit, guest hydration and next encounter. Historical design documents remain unchanged; README/recovery entry points prepend current guidance.

## Known limits / pending validation

- **Physical Android and actual live WebRTC, including v440's inherited F3 movement correction, remain unverified. This release does not close that gap.** No live mixed-version session, itch.io deployment or large-army performance certification.
- Group dispatch is per squad and non-atomic; local allocation/host rejection may leave some prior orders intact. UI reports unavailable dispatch counts; existing per-squad host-rejection/timeout feedback remains. Destination spacing is a command-time preference, not dynamic collision avoidance or an authority reservation across players. Other simultaneous orders and crossing routes can still overlap. A blocked area may require nearest reachable positions farther from the click; completely unavailable members are skipped.
- Group membership survives one in-memory run, not browser reload/cloud save or secure reconnect/host migration. Dead membership returns only if its group has not been reused. Retirement permanently unassigns just that identity.
- Normal enemy targeting preserves each base order on a v445 host. Existing field shapes remain compatible, and guest coordinates aid old-host compatibility, but mixed-version semantics are not certified. Old clients explicitly sending mode Neutral retain their legacy behavior.
- Skills/formations are focus-only. Q/E with regiment focus selects just that regiment's half and collapses a mixed selection; it does not perform future group-wide filtering or skill priority routing. No v446 work implemented.

## 46 new registered tests

1. v4.45 selection: normal and Shift battlefield clicks replace, add and remove using real callbacks
2. v4.45 selection: actual pointer release carries Shift without changing camera gesture cancellation
3. v4.45 selection: Shift card activation toggles while ordinary activation stays single
4. v4.45 selection: Ctrl+A excludes foreign, dead and retired squads while counting both detachments
5. v4.45 selection: checkbox change callbacks independently add and remove Alpha and Bravo
6. v4.45 selection: hero and Lone checkboxes use the same exact add/remove callback
7. v4.45 selection: regiment header selects both without merging simulation identities
8. v4.45 selection: removing focus chooses a surviving member and rejects invalid ownership
9. v4.45 groups: Ctrl-number replaces membership and displaced members become unassigned
10. v4.45 groups: Shift-number adds and moving squads removes every previous membership
11. v4.45 groups: an empty replacement frees a number without automatically reassigning old units
12. v4.45 groups: initial regiment halves share one unused default and can then split
13. v4.45 groups: recruiting into a full group roster never displaces custom groups
14. v4.45 groups: numbered recall selects the saved IDs rather than the hero-first display slots
15. v4.45 groups: touch Set/Add buttons are one-use assignment actions and recall the same membership
16. v4.45 groups: focused checkbox input permits group shortcuts and native Space without accidental pause
17. v4.45 persistence: actual wave, reward and shop transitions retain groups and active selection
18. v4.45 persistence: two squads assigned Group 1 complete an encounter, enter the next stage, and 1 recalls the same survivors
19. v4.45 persistence: additional recruits, formation changes, orders and deselection do not renumber groups
20. v4.45 persistence: reversing the presentation roster leaves stable membership and labels unchanged
21. v4.45 persistence: retirement prunes only the affected IDs and never reuses their identity
22. v4.45 persistence: dead members receive no orders, can revive, and an empty reused group does not reclaim them
23. v4.45 persistence: starting an entirely new draft resets all prior custom groups
24. v4.45 persistence: Training Clear All clears groups before recycled IDs are placed
25. v4.45 orders: Neutral sends every selected squad to a distinct reachable tile and preserves movement stats
26. v4.45 orders: Attack-Move is assigned to all once, and the next ordinary ground click replaces it for all
27. v4.45 orders: Defense assigns independent spaced anchors without changing approved radii
28. v4.45 orders: spacing is deterministic under selection insertion order and avoids other squads destinations
29. v4.45 orders: blocked and fully unreachable group destinations issue nothing and consume arming
30. v4.45 orders: one unreachable member leaves its previous order while other selected members succeed
31. v4.45 orders: ordinary enemy targeting preserves mixed modes and their original fixed base orders
32. v4.45 orders: explicitly armed enemy Defense creates new spaced anchors while targeting the same enemy
33. v4.45 orders: Hold cancels all selected modes and intents without touching an unselected squad
34. v4.45 HUD: mixed assigned counts are squads, exclude unselected units, and stay separate from arming
35. v4.45 HUD: every selected owned squad contributes to the existing outline mask and foreign units never do
36. v4.45 HUD: defensive circles show only the focused defender and never all selected boundaries
37. v4.45 skills: multi-selection casts only the focused hero while keeping all squad orders and cooldowns independent
38. v4.45 skills: Q/E with a regiment focus retains its single-regiment shortcut without filtering a mixed group
39. v4.45 multiplayer: group movement uses existing individual callbacks with distinct sequences and destinations
40. v4.45 multiplayer: each authoritative command validates ownership and rejects foreign or dead group members
41. v4.45 multiplayer: rejecting one squad prediction cannot clear another squad or a newer request
42. v4.45 multiplayer: confirmed spaced Defense survives callback/ack/snapshot with player-local groups
43. v4.45 multiplayer: ordinary target callback preserves the host base anchor despite stale guest coordinates
44. v4.45 multiplayer: selection/groups survive guest wave, shop and next-encounter hydration but reset for a new run
45. v4.45 multiplayer: selection filters foreign IDs and guests never resolve combat through group dispatch
46. v4.45 orders: invalid dispatcher coordinates never turn a cancelled click into a nearby group order
