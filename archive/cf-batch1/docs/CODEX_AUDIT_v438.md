# Veilwards v4.38 — Technical Health and Maintainability Audit

Audit date: 2026-11-09. Scope: the uploaded v4.38 Recovery Kit, its current source, releases, tests, build tools, and design/handoff documentation. This is an audit, not a gameplay or architecture change.

## Executive assessment

**Yes: v4.38 is sufficiently maintainable for continued, carefully scoped AI-assisted development toward the fixed 1.0 roster. It is not ready for an unrestricted refactor or a claim of release stability.** Incremental repair is practical; a rewrite is neither necessary nor justified by this evidence.

The project has useful engineering foundations: a reproducible shared-source build, explicit host authority, a combat action/effect framework, real behavioral regression tests, stable roster identity, and reviewed checkpoint fields. The main weakness is that these boundaries are conventions within shared mutable state. A change that looks local can affect rendering, combat, networking, or encounter cleanup elsewhere.

The first investments should be a trustworthy current handoff, end-to-end tests around those boundaries, and small fixes for the confirmed cleanup and command-validation defects below. Keep progression and node work incremental. Introduce a map contract before attempting genuinely different encounter maps. Preserve gameplay numbers while characterizing the existing damage formulas. No new units are needed for this plan, and Grand Expedition is not a 1.0 requirement.

No P0 defect was found. The reproduced defects are localized P2/P3 problems, not evidence that the whole game is broken. The P1 priority is the integration-validation gap before major structural changes and 1.0 certification.

## Evidence and validation boundary

The uploaded archive SHA-256 is:

```text
08df1661d2c5e2b4017a178f879b2679e8ab6d66accc727b57757da13bcff500
```

All line references below are **1-based lines in the original v4.38 files**, relative to the Recovery Kit root. They are not the old generated-runtime line ranges in `SOURCE_MAP.md`.

| Check actually performed | Result and limit |
| --- | --- |
| `node --test tools/regression.test.mjs` | **200 passed, 0 failed/skipped/cancelled**, Node v24.22.1. These are isolated actual-source tests, not 200 browser scenarios. |
| `python tools/verify.py` | Failed at line 25: its summary parser expected TAP, while this Node version's default reporter produced human-readable output. Earlier checksum/archive/syntax steps completed. |
| `NODE_OPTIONS=--test-reporter=tap python tools/verify.py` | **Passed** without editing the verifier. Verified current artifact hashes/sizes, immediate rollback hashes, multiplayer ZIP contents, rollback ZIP integrity, JS syntax, and 200 tests. Python 3.12.14. |
| `python build.py` in a disposable source copy | Passed. All five generated files were byte-identical to the supplied `dist/` files, including both release formats. Original releases were never rebuilt in place. |
| Headless Chromium 156.0.8078.79, 1280×800 | Both `Veilwards_v438_Solo.html` and `index.html` booted, initialized Three.js revision 180, rendered, entered Training Ground, placed one squad, returned to menu, and entered a normal solo draft/combat. No page errors in the successful smoke run. |
| Isolated additional probes | Reproduced F1–F4 and the formula difference R2 using actual source functions and the supplied VM harness setup. These probes were temporary audit tools, not additions to the project's test suite. |
| Preservation check | All **79 original archive entries** still matched their extracted bytes after the audit. No original documentation, source, manifest, release, or rollback file was changed. |

The initial browser attempt failed because Chromium's trust store rejected the cloud proxy certificate for jsDelivr. The successful smoke run fulfilled the pinned Three.js module requests with the exact module text fetched by TLS-validating `curl`; game source was unchanged. Thus it verifies limited browser execution, not ordinary end-user CDN delivery. Chromium was launched with software-rendering support; its draw-call count is not a device benchmark.

**Not performed:** physical Android testing, physical PC GPU performance testing, a complete unmodified six-wave playthrough, live multi-client WebRTC, NAT/TURN tests, itch.io iframe deployment testing, sustained memory/GPU profiling, or exhaustive upgrade-combination testing. Historical FPS figures are cited as prior project evidence, not measurements from this audit.

## Strengths worth preserving

1. **One authoritative gameplay source for both editions.** `build.py:17–43` concatenates the same ten sections and injects the same CSS/template. Solo changes the build-mode entry point; it does not maintain a second combat implementation. Fixed ZIP timestamps make exact rebuild comparisons useful.
2. **Combat semantics are explicit.** `src/engine/03a_combat_effects_and_upgrade_registry.part:31–70` distinguishes `main`, `secondary`, `skill`, and `enemy`; only Main increments `mainActionCount`. Depth, per-root budget, and active-handler locks limit accidental recursive effects. The current handlers do not opt Secondary actions into recursive passive chains.
3. **Authority and ownership have real checks.** `src/engine/03_pathfinding_ai_and_combat.part:564–617,629` routes local commands and prevents guest simulation; `src/engine/06_multiplayer_transport_and_sync.part:276–301,325–328` authenticates peer ownership and accepts guest snapshots only from the selected host.
4. **Persistence is deliberate rather than copying the entire world.** `src/engine/07_run_controller_and_encounters.part:30–68,120–147` preserves stable roster fields, HP, resources, and ranks, resets transients, and withholds the checkpoint from guests. This is in-memory encounter continuity, not a durable save system.
5. **The tests run substantial real behavior.** Movement, hit resolution, eligibility, independent detachment counters, rewards, shop transactions, checkpoints, and Training behavior are exercised through source functions. They are more valuable than a collection of text searches alone.
6. **Performance controls already exist.** `src/engine/01_scene_assets_and_unit_meshes.part:13,32–33,209–261,354–410` caps resolution/shadow size and reuses geometry, materials, and meshes. `src/engine/08_game_loop_and_boot.part:19–38` exposes useful CPU/draw diagnostics without claiming GPU timing.

## Severity and confidence

- **P0:** immediately blocks ordinary use or causes catastrophic loss; none established.
- **P1:** address before a substantial refactor or stable 1.0 claim.
- **P2:** meaningful localized correctness, recovery, or maintenance problem; fix in a focused patch.
- **P3:** lower-impact clarity/telemetry defect or cleanup.

“Confirmed” means the source path and, where stated, a reproduction establish the behavior. “Risk” means a plausible failure or coverage gap, not a claim that players have experienced it. Priority does not imply every item must block the next small content change.

## Confirmed defects and tooling problems

| ID | Priority | Finding | Confidence / scope |
| --- | --- | --- | --- |
| F1 | P2 | Training Clear all retains delayed combat arrows while recycling unit/enemy IDs. | Reproduced with actual queue/clear/resolution functions; local Training Ground. |
| F2 | P2 | Host formation commands accept inherited object properties as formation names, allowing invalid combat numbers. | Reproduced through the real host command callback with a mocked transport; requires a custom/malformed peer command. |
| F3 | P2 | Rejecting a guest move removes prediction but retains its displayed destination intent. | Reproduced through the real acknowledgment handler and path renderer; presentation defect, not host-authority loss. |
| F4 | P3 | Reward summaries parse prose as damage, producing false units and totals. | Reproduced; UI calculation/description defect. |
| F5 | P2 | Verifier depends on an implicit Node reporter and does not itself establish source-to-release correspondence. | Reporter failure reproduced; source/release limitation established by inspection. |
| F6 | P2 | Recovery packaging and manifest-generation helpers are stale for v4.38. | Confirmed script contents; helpers were not executed. |

### F1 — Delayed damage survives Training Clear all

**Evidence:** `coordinateSingleAttack` queues ranged follow-ups with `targetId` and a future `at` time in `src/engine/03_pathfinding_ai_and_combat.part:480–500`. `trainingClearAll.onclick`, `src/engine/07b_training_ground.part:121`, clears visible units/effects and sets `nextId=0`, but leaves `pendingSecondaryArrows`. `spawn`, part 03 line 618, allocates the next enemy ID from that counter. The next `phase2UpdateSecondaryArrows` resolves by ID alone.

**Probe:** queue a real coordinated Wren arrow for old enemy #1; invoke the actual Clear all handler before its 0.58-second landing; recruit a new squad and spawn a vulnerable new dummy #1; advance beyond landing and run the resolver. The unrelated new dummy fell **55 → 49 HP** from the old 6-damage arrow. The cleared history acquired old-action hit/damage entries.

**Why it matters:** the lab can report false results after a reset, particularly while testing upgrades. `resetTrainingCombatTest` correctly clears the queue at lines 167–177; the two reset paths have diverged.

**Recommended repair, not implemented:** clear all pending combat work when clearing all units; inventory other ID-bearing transients in the same helper. Preserve ranks, pause/speed policy, and Clear log's separate non-reset semantics. Add a delayed-arrow/clear/redeploy regression. An encounter/session generation token is an optional stronger future guard, not necessary for the smallest fix.

### F2 — Formation validation is not a closed enum

**Evidence:** the host accepts an authenticated owner's `formation` action in `src/engine/06_multiplayer_transport_and_sync.part:289–298` without validating `a.key`. `applyAction` forwards it at `src/engine/03_pathfinding_ai_and_combat.part:606–609`. `change`, lines 141–146, checks `!form[key]` on an ordinary object (`src/engine/02_terrain_state_draft_and_shop.part:17`). An inherited key such as `__proto__` passes that truthiness check.

**Probe:** execute the actual `configureActions` command callback as an authenticated peer controlling its own hero, sending `{type:'formation',key:'__proto__'}`. The squad's formation becomes that string. `phase2SurvivingPower` becomes `NaN`; its next basic attack makes the target HP `NaN`, and the enemy is removed by the normal `hp>0` filter. This is invalid state injection, **not** demonstrated arbitrary code execution or prototype mutation.

**Recommended repair:** validate against the explicit three formation names, both at the authority boundary and in the mutator. Reject malformed skill/command fields consistently and assert finite damage/HP at suitable development boundaries. Preserve valid player commands and wire shape. The stock UI only sends valid names, so this is robustness against a custom or faulty peer, not a claim that normal formation buttons are broken.

### F3 — Rejected guest orders retain a false route

**Evidence:** `action` stores `localMoveTargets` in `src/engine/03_pathfinding_ai_and_combat.part:566–573`. The negative `orderAck` branch, `src/engine/06_multiplayer_transport_and_sync.part:303–312`, deletes `pendingMoves` only. The timeout cleanup at lines 127–130 consequently cannot clean this already-deleted prediction. `drawOwnedPaths`, `src/engine/04_world_camera_and_rendering.part:740–762`, reconstructs a route toward the retained intent even when the authoritative route is empty.

**Probe:** issue a guest move to (8,7), deliver its matching negative acknowledgment from the host, and supply an empty authoritative route. Result: **0 pending predictions, intent still (8,7), 1 route drawn**. A phase-changing host can reject a command issued from a guest's older combat view; a real-network occurrence was not tested.

**Recommended repair:** clear the rejected destination and define how the displayed predicted route returns to the last host state. Test rejection, timeout, Hold, death, and phase transition through the actual callbacks. No combat or protocol redesign is needed.

### F4 — Generic damage summaries misdescribe healing and ranks

**Evidence:** `rewardSummary`, `src/engine/05_ui_input_and_screen_flow.part:435–442`, sums the first integer after a colon in each formatted numeric row, then labels the sum “combined estimated damage.” Only the three control upgrades bypass that label. The Mira row at lines 395–398 begins with the target count.

**Probe:** Mira's rank-one offer reports **“1 potential contribution · 2 combined estimated damage”**, although “2” means two healing targets. Damage Training and extra-spin estimates also need care: `rewardNumericRows:405–432` does not consistently include the final Lone damage multiplier, and several rows display the next rank even when reused in the acquired-upgrade ledger (`renderAcquiredUpgrades:477–486`).

**Recommended repair:** return structured values with explicit units/current versus offered rank, then format them. Do not calculate damage by parsing prose or alter combat to agree with an inaccurate label. Test the rendered calculation values, not just the presence of reward markup.

### F5 — Verification is useful but has two separate limits

The Node 24 reporter failure is at `tools/verify.py:22–25`; forcing TAP passes. A future fix should select a reporter explicitly and report the actual failing stage rather than a bare assertion. Record supported runtime versions.

Separately, `tools/verify.py:11–21` verifies supplied `dist/` bytes and counts parts, but **does not rebuild or compare those bytes with current `src/`**. Its source tests and artifact hashes can both pass while an untested source edit remains absent from the distributed game. The audit closed this gap for this exact kit by rebuilding separately and comparing all five files.

The original release manifest is an immutable baseline. After an intentional gameplay change, rebuilding over the old release will understandably fail its fixed hashes; do not make it green by casually blessing new hashes. Validate a candidate release separately and retain the old manifest/binaries as recovery evidence. No baseline flag is parsed by this v4.38 verifier; old `--baseline` examples do not restore the old verification behavior.

### F6 — Release helper names and schemas lag the release

`tools/package_release.py:6–13` still writes a **v437** recovery ZIP under a v437 root and recursively includes the project tree, including rollback content. `tools/create_manifest_v437.py:9–21` writes a v4.37 manifest, test count 192, protocol 437, wire 9, and scans `rollback/v*/dist`, unlike this kit's direct `rollback/v4.37/` layout. Neither is a correct v4.38 packaging procedure.

The supplied v4.38 artifacts themselves are correct and reproducible; this finding concerns the next assistant following misleading tooling. Before the next release, provide one explicit versioned staging/manifest/package workflow, exclude temporary/generated recovery archives deliberately, and test the resulting ZIP in a fresh directory. Keep current rollback archives untouched. The 28,233,147-byte immediate recovery archive accounts for most of this kit's size; repeated recursive packaging will keep carrying historical material forward.

## Architectural risks and extension bottlenecks

| ID | Priority | Risk and exact evidence | Consequence / appropriate response |
| --- | --- | --- | --- |
| R1 | P1 | The suite does not execute full guest hydration, interpolation, transport callbacks, or the application frame loop as an integrated system. See test assessment below. | Passing 200 tests cannot authorize a broad refactor or certify multiplayer/Android. Add boundary integration tests and real-device sessions first. |
| R2 | P2 | Ordinary attacks compute full `s.damage × formation × aura` in `src/engine/03_pathfinding_ai_and_combat.part:649–668`, while `phase2SurvivingPower:444–451` applies casualty fractions for coordination, Wren piercing, Inspired Strike, and Veterancy. | Confirmed formula difference; **not a confirmed balance bug**. Freeze baseline examples before consolidating calculations. Latest upgrade rules explicitly use the surviving-power helper and do not authorize changing all basic damage. |
| R3 | P2 | Simulation depends on formation presentation helpers: `change:141–145` and `phase2MemberCanReach:455–478` in part 03 call `stanceLocalOffset`, `formationLayout`, and `formationMemberOffset` defined in part 04 lines 447–537. Part 04 calls combat/upgrade helpers at 558 and 665–668. | A “visual-only” formation edit can change Kael participation. This is a functional dependency cycle, not an ES-import cycle. Extract shared formation/reach mathematics with behavior tests; preserve current reach semantics. |
| R4 | P2 | `update:629–688` owns spawning, AI, controls, cooldowns, skill state, movement, healing, attacks, enemy combat, cleanup, defeat, shop entry, and Training UI refresh. `renderFlow`, part 05 lines 492–575, mixes state signatures, transactions, screen lifecycle, and DOM rebuilding. | These are coordination bottlenecks. Make small named stages with explicit reads/writes and events; avoid moving the whole loop into new modules at once. |
| R5 | P2 | Mutable identity/state crosses lifetimes: squad IDs index `state.squads` (part 02 lines 86–87,147–152); guest hydration replaces `state` (part 06 line 99); checkpoint restore replaces squads (part 07 line 124); reset policies are spread across parts 02/06/07/07b. | Reordering IDs or retaining old references can target the wrong unit or omit new fields. Define lifecycle reset/persistence contracts and keep array identity stable until a separately tested migration is justified. F1 is a concrete instance. |
| R6 | P2 | `packState` and `useGuestState`, part 06 lines 45–57,86–145, have no application snapshot sequence/run-generation check. Command move sequences are echoed but not compared with the last accepted sequence at lines 292–300. A shop buy can omit `roll` (part 02 lines 259–263). | Reliability partly relies on transport behavior and current UI discipline. Test replay/delay/phase boundaries before deciding whether epochs, stricter roll requirements, or deduplication are needed. No live out-of-order/desync failure was established. |
| R7 | P2 | Disconnect handling removes a player from `state.players`, not their squads (part 06 lines 204–215); combat and objective scans still consider the remaining alive squads. Original owner slots are reserved (230–245); host departure ends the run (340–345). | Known product limitation, not a newly discovered regression. Decide and test the 1.0 disconnect experience. Do not invent reconnect identity, host migration, or parked-army behavior. |
| R8 | P2 | Two encounter records share `mapId:'outpost-07'` (part 07 lines 6–8). Actual map data is global in part 02 lines 3–14; `currentEncounter().mapId` does not instantiate terrain. The recorded run seed does not drive all random draws (part 07 lines 32–35; part 02 lines 137–138; part 03 line 618). | Node metadata is feasible now; different maps and reproducible generated runs need an explicit map/RNG contract. Changing registry strings alone will not create new worlds. |
| R9 | P2 | Rendering issues many pooled `Mesh` draws with frustum culling disabled (part 01 lines 354–405). Terrain is visited each render (part 04 lines 307–326); route previews call `pf` (695–710); formation separation can perform repeated ten-pass pair loops (478–537). | Sustained mobile/render cost is plausible and supported by historical playtest reports. Profile representative fixed-roster scenes before batching, instancing, or shadow changes. Preserve the agreed deferred performance phase unless playability blocks testing. |

**R2 measured example:** a Wren Warband with zero soldiers, no aura, and balanced formation dealt **28** on an ordinary basic attack, while its effective surviving power was **5.6**. That is the existing code, not permission to “fix” the basic attack to 6. `docs/PHASE2_GENERAL_UPGRADES_v434.md` and `docs/PHASE2_GENERAL_UPGRADES_v438.md` deliberately specify casualty-scaled special effects. A unified helper must initially reproduce both formula families.

### Build ordering and shared state

The ten files contain 4,381 source lines in total. Size and concatenation alone are not defects. The closure avoids two release implementations and currently rebuilds exactly. File order is lexicographic (`build.py:17–22`): scene/import and opening closure first, then rules/combat/registrations/presentation/input/network/run/Training, with boot and closing closure last.

Many function declarations can refer forward safely; top-level `const` initialization, effect registration, DOM binding, and boot cannot be moved indiscriminately. The builder asserts count and several string sentinels, but has no full dependency/order model. Tests select slices by exact function signatures and comments, creating another ordering/text dependency.

Keep the build for now. Document the explicit ordered list, introduce contracts within the current scope, then consider actual modules only where the packaging preserves the direct single Solo HTML and the three-file multiplayer ZIP. Merely adding runtime relative imports can break the standalone edition. There is no demonstrated need for an engine replacement, ECS conversion, or wholesale language migration.

### Memory and resource lifetime

No unbounded per-frame resource leak was proved. Geometry facing buckets are capped at 16 per shape; repeated mesh/material keys and scene-wide pools are reused (`01:209–261,354–410`). Pools retain their historical peak and per-object fade materials; they are not shrunk on menu reset. This is retained capacity, not automatically a leak. The log is capped at 240 and terrain/area queues at 16; test coverage confirms the ledger bounds.

There is no general scene/cache teardown or WebGL context-loss recovery handler in the current sources. Repeated large Training sessions, menu/run changes, and orientation changes need a sustained `renderer.info.memory`/heap check on real hardware. Avoid adding blanket disposal: pooled/shared geometries and materials have multiple owners. Any future map switching needs an explicit resource-ownership policy.

## Combat, upgrades, movement, and lifecycle review

| Area | What current evidence supports | Remaining concern |
| --- | --- | --- |
| Main/Secondary classification | Main action count increments once at action creation, not per hit. Skills and Secondary do not advance it (`03a:51–70`). Wren's fifth replaces a Main attack; Inspired and Veterancy are Secondary children. | Add combined-upgrade/order tests; a new handler's event order can still affect subsequent target availability. No accidental recursive chain was found in shipped handlers. |
| Damage and passive stacking | Lone Damage Training applies once in final enemy resolution (`03a:72–89`); ranks/caps are per owner (`123–195`). Veterancy uses full surviving power without another soldier multiplier (`366–382`). | Keep formula-family distinction R2. Registry insertion order currently resolves Inspired splash before Veterancy selection; simultaneous-effect semantics need characterization before rearranging registrations. |
| v4.38 regeneration/healing/control | First regeneration tick is t=6; combat/damage interrupts. Mira selects distinct lowest-HP-percent allies and rounds nominal 70% power. Bran/banner use 3×3 footprints with strongest-slow precedence (`03a:220–292,341–382`; part 02 line 34). | Most cases have good focused tests. Real network observer/UI consistency and multiple simultaneous sources need integration coverage. Mira's existing `hp < maxHp-1` target threshold means tiny wounds are skipped; do not silently broaden it. |
| Movement/pathfinding/AI | Grid BFS rejects blocked targets; shared march controller handles turns/acceleration. v4.33 repairs stale AI deadlines and repeated pursuit orders (`03:1–54,109–137,619–627`). | The reported all-allied-AI freeze is **not independently reproduced or proven fully fixed**. Existing focused tests are useful; capture live AI deadlines/routes if it recurs. |
| Run/shop | Three waves per encounter, two encounters; +3 supplies per wave; odd encounter final wave rewards before shop; all active Ready then explicit host Start (`02:218–290`, `07:72–141`). | Many tests set phase/wave directly. Full battle-to-reward-to-shop-to-next-encounter integration remains weak. Reset policies must explicitly classify every new field. |
| Training | Reuses actual combat with explicit local-only/no-run rules (`07b:8–17`; `03:643,672–687`). | Shared phase `combat` requires training guards in every new objective, heal, spawn, and transition system. F1 demonstrates cleanup drift. |
| Input | Pointer capture, drag/two-finger cancellation, ownership checks, physical digit handling, and F/Shift+F separation exist (`05:199–285,308–352`). | Tests use simulated events/projections. Physical Android scrolling, touch hitboxes, keyboard focus on selects, dense formation picking, and browser compatibility remain manual QA. |

## Automated test assessment

### What the 200 tests actually exercise

**185 tests execute actual source behavior in VM contexts, including mixed behavior/source-assertion tests; 15 inspect source/markup only.** This is a classification by execution, not a coverage percentage. There is no measured line/branch coverage report, and one helper call does not make every assertion behavioral.

The main harness is `tools/regression.test.mjs:12–123`: it evaluates full sections 02/03/03a/07 and selected renderer/network/UI functions. It supplies fake canvas, DOM, timing, camera operations, and transport; it replaces `renderFlow`, `aiShop`, `makeCards`, `syncHUD`, and notifications at line 76. Training/log and camera fixtures add further focused behavior at lines 1409–1443 and 1057–1072. These are legitimate unit/component tests, but they bypass real bootstrap and several production interactions.

The **15 source-only tests** begin at these lines in `tools/regression.test.mjs`:

| Lines | Main subject |
| --- | --- |
| 814, 1112, 1242 | Outline ownership/compositing contract; camera controls and non-serialization. |
| 1534, 1629, 1645 | Training markup, placement hook, flat drawing, ability-card CSS. |
| 1752, 1803, 1908 | Menu copy, boot copy guard, roster markup. |
| 2361, 2370 | Training scroller/log source and Wide Slash animation source. |
| 2556, 2707, 2716, 2812 | Reward UI presence; shadow/performance source contracts; upgrade/version entries. |

Examples of strong runtime coverage include movement/turn/arrival (`418–484`), checkpoints (`916–986`), trigger recursion (`1918–1953`), cast timing and coordination (`2065–2216`), shop/reward rules (`2467–2543,2581–2644`), AI deadline/route safeguards (`2659–2706`), and current upgrade behavior (`3028–3145`). Snapshot packing/unpacking tests validate columns and values, not a functioning peer session.

### What a substantial refactor could break without detection

- Full `configureActions`, `useGuestState`, and `updateGuestPresentation` execution is absent from the supplied suite. Searches for those entry points do not reveal callback/round-trip tests; the apparent authenticated-guest test at line 1035 inspects source strings and invokes progression functions directly.
- The default harness stubs `aiShop`, so integrated companion shopping/readiness and reward-to-shop coordination are not protected by its ordinary scenarios.
- Literal source slices/regexes can fail on harmless renaming/reformatting, while expected strings can remain present beside broken behavior. The network/UI “present” assertions did not catch F2–F4.
- Most stage tests manually establish `phase='shop'` and `wave=3`; they protect checkpoint contents and transitions better than the complete preceding combat lifecycle.
- The suite does not launch either complete distribution, compile shaders against real Three.js, use actual browser pointer capture/scrolling, or connect WebRTC peers. This audit's limited one-off browser smoke is not a committed regression test.
- Long-session memory, variable frame rates/tab suspension, weak networks, disconnect/join boundaries, and combined upgrade effects are not adequately covered.

**Refactor verdict:** the suite would catch many mathematical and rules regressions, but cannot reliably catch broad integration regressions. Keep it, improve its harness/interfaces, and add a smaller set of high-value integrated scenarios. Do not replace meaningful runtime tests with more source-string checks merely to maintain a test count.

### Most valuable additional tests, in order

1. **Boundary bug regressions:** F1 delayed arrow → Clear all → reused IDs; F2 malformed formation via actual host callback; F3 negative acknowledgment and authoritative correction; F4 structured current/offered values and units.
2. **Host/guest contract harness:** two distinct state contexts and actual callback/pack/hydrate/presentation paths. Assert foreign-owner rejection, no guest damage authority, movement acceptance/rejection/expiry, ranks/status/HP arrival, Ready/reward/Start gating, and malformed messages. Include frame and phase changes.
3. **One complete release lifecycle smoke per format:** actual DOM and bootstrap, Training → menu → solo, AI companion shop behavior, all wave/reward/shop/encounter boundaries, win/loss, and cleanup. Use documented fixtures for speed and distinguish forced wave clearing from organic play.
4. **Combat characterization matrix:** full/partial/no soldiers; formations/aura; basic versus skill/Secondary; all upgrade ranks; Wren fifth; independent Q/E third attacks; Inspired + Veterancy + Backup together; Kael lethal/nonlethal/ranged death; final damage modifier exactly once. Preserve current numbers pending design decisions.
5. **Departure/hot-join/replay tests:** leave during draft, combat, reward, and shop; reserved slots; fresh player's 3 supplies; delayed command after new roll/encounter/run; actual snapshot ordering behavior. Add the smallest versioning fix only if needed by demonstrated failure.
6. **Device sessions and soak:** Android/PC host/guest, same and different networks, simultaneous skills, menu/reset/orientation cycles, shadows ON/OFF, and sustained memory/frame-time observations. Record device/browser/build/role; historical screenshots are insufficient.

## Documentation inconsistencies and handoff reliability

The kit is recoverable, but a new assistant currently has to reconstruct which “current” statements are historical. The new [AI handoff](AI_HANDOFF_v438.md) supplies an entry point without overwriting that history.

| Existing statement / location | Current interpretation or correction |
| --- | --- |
| `docs/RECOVERY_HANDOFF.md:1–7` starts at v4.37 and describes Bran root. | Use `docs/CURRENT_STATE.md:1–7` and `docs/PHASE2_GENERAL_UPGRADES_v438.md:9–41`: v4.38, protocol 438, wire 10, Bran slow rather than root. This is a stale primary handoff, not just buried historical text. |
| `docs/ARCHITECTURE.md:3,13,61–69`; `docs/SOURCE_MAP.md:7–9,42–58` advertise nine/eight/seven sections and old runtime line maps. | Ten ordered `.part` files, including 03a and 07b; source-local references in this audit/handoff are current. |
| `docs/KNOWN_RISKS.md:69` says living regiments always show five despite casualties. | `drawSquad`, part 04 lines 558–566, draws survivors; test line 1006 explicitly asserts three figures for three survivors. Do not restore the old five-figure rule. |
| `docs/TRAINING_GROUND.md:28–34` says no upgrades and all dummies invulnerable; lines 1–3 still mention Bran root. | Training rank grants/removal, reset/log controls and optional invincibility are implemented in 07b lines 123–269; v4.38 changed root to slow. |
| `docs/GAME_DESIGN.md:43–44`, `docs/ROSTER_SELECTION.md` upgrade/rank seam, `docs/SOURCE_MAP.md:66,84` describe paid stat upgrades or guaranteed Mira. | v4.31 removed paid stat upgrades; v4.32 makes three random recruitment/promotion offers with Mira eligible, not forced. Use the versioned Phase 2B/2C records. |
| `docs/GAME_DESIGN.md:57` lists F as a skill; older skill documents describe 180°/forward-depth slash or immediate damage. | F follows; Shift+F is the fourth Lone skill. Wide Slash is three transverse cells one row ahead; first two Lone skills resolve after windup. Use v4.28 geometry and v4.30 timing overrides, not the old paragraphs. |
| `src/index.template.html:1–2` identifies v4.37; `src/engine/08_game_loop_and_boot.part:75` sets solo brand 4.36. | Shipped content/protocol is v4.38; labels are stale. Identify builds by manifest/hash/protocol, not HUD title alone. Cosmetic version correction should be a later scoped change. |
| `README.md:144–180` and historical recovery/QA sections refer to old `archive/` paths and `--baseline`; `ROADMAP.md:30–35` discusses 22 tests. | This kit has direct current `dist/`, manifest v438, and immediate `rollback/v4.37/`. It has 200 tests and the verifier behavior described above. Historical archive paths are not promises of top-level files here. |
| `docs/SOURCE_MAP.md:70` says the static verifier checks most literal DOM IDs. | Current `tools/verify.py` has no general DOM-ID scan. The browser smoke is limited; future edits must check referenced IDs explicitly. |
| `docs/GAME_DESIGN.md:65–67`, `docs/DECISIONS.md` D-008, old modernization roadmap discuss more units/terrain ambitions. | The present user request fixes the 1.0 roster and excludes speculative Grand Expedition. Do not promote historical aspirations into current release requirements. |
| `03a:1–4,167–168` and tests near line 1917 still describe a dormant Phase 1 framework. | Twelve upgrade definitions and Phase 2 handlers are active. These comments are historical, not executable scope rules. |

The referenced external `Veilwards datapool` spreadsheet is not included in this ZIP and was not independently checked. Only the included confirmed decision records can be audited here; they do not constitute the full remaining feature backlog.

A new assistant can build both formats and navigate the code with this added handoff. It cannot assume isolated changes are safe, recover an interrupted player's run after reload, or infer the complete planned node/progression specification from old roadmap ideas. Missing current contracts include field lifetimes, command/schema validation, map loading, integrated test setup, runtime support versions, and a correct next-release packaging workflow.

## Prioritized incremental plan — recommendations only

No step below was implemented by this audit. Each should be a separate reviewable change with a preserved baseline and a focused acceptance test.

| Order | Work | Risk addressed / maintainability benefit | Implementation difficulty / regression likelihood | 1.0 importance |
| --- | --- | --- | --- | --- |
| 1 | Adopt the new handoff; tag/back up exact v4.38; record runtime versions and TAP workaround; define candidate build comparisons and packaging. | Prevents wrong-version instructions and misleading validation; high benefit for every new AI session. | Low–medium / low. | Essential workflow now. |
| 2 | Add the four boundary regressions, then fix F1–F4 individually. Validate F2 without changing valid command behavior. | Repairs demonstrated defects with small scope; creates regression examples around fragile seams. | Low–medium / low–medium; F4 formatting must preserve combat. | F1–F3 before stable release; F4 before trusting numeric cards. |
| 3 | Add real host/guest contract and release lifecycle tests; retain existing 200 behaviors. Schedule real PC/Android WebRTC sessions. | Highest-confidence protection against broad integration regressions. | Medium / low production risk because tests precede restructuring. | Essential before substantial refactoring or certification. |
| 4 | Inventory state fields by owner and lifetime; unify narrowly scoped transient cleanup; establish a validated command entry point. | Addresses F1/F3 recurrence, stable IDs, duplicated reset policy, and malformed commands. | Medium / medium. | Before larger progression/state additions. |
| 5 | Characterize damage and upgrade combinations, then factor pure combat/formation mathematics and structured display values without changing results. | Reduces duplicated power/aura calculations and the renderer/combat cycle; high benefit. | Medium / medium–high because formulas and rounding differ intentionally today. | Selective extraction useful before remaining upgrades; no compulsory module conversion. |
| 6 | Split `update` and screen flow into named stages with explicit inputs/outputs; gradually redirect cosmetic work through events. | Limits multi-responsibility bottlenecks; tests remain the behavior contract. | Medium–high / medium–high if rushed. | Do only sections needed by next features. |
| 7 | Define node/progression persistence and an encounter/map contract; first adapter reproduces the existing 19×15 map exactly. | Allows planned nodes/progression without pretending map IDs already load worlds. Add checkpoint migrations and host/guest metadata tests. | Medium–high / medium. | Needed for actual node progression; map factory only when differing maps require it. |
| 8 | Perform the agreed measured performance pass, then optimize demonstrated costs (likely shadows/draw submissions) one at a time. | Protects Android playability while retaining models, animations, and controls. | Medium–high / medium; visual/device regressions possible. | Before 1.0 performance signoff; retain agreed Phase 2 ordering unless blocked. |

A versioned real-module conversion is optional after these seams are stable. Start with pure rules/math and preserve the release builder; leave transport, renderer, and orchestration until their contracts are exercised. A broad rewrite would combine exactly the risks this plan separates.

## Safe to leave unchanged

- The browser/Three.js stack, orthographic view, established art and controls, fixed roster, and both existing release formats.
- Ten-part concatenation during incremental work; file size alone is not an action item.
- BFS on the current small fixed grid and the existing march controller until profiling or a reproducible movement bug justifies change.
- Explicit Main/Secondary/skill distinctions, per-owner ranks, detachment counters, bounded combat effects, and current checkpoint allowlists as starting contracts.
- Host-authoritative snapshot networking and guest presentation prediction. Do not introduce deterministic lockstep, host migration, or protocol replacement merely for architectural tidiness.
- Existing combat numbers, base-versus-surviving-power differences, attack timing, shop prices/fallback behavior, crystal healing, and upgrade sequencing until a separately reviewed gameplay decision changes them.
- Renderer caches/pools and shadow toggle pending measured performance work; do not indiscriminately dispose shared resources or replace all models.
- Current release files, manifests, rollback archives, and historical design records. Future corrections should preserve provenance.

**Decision:** continue toward 1.0 in small, validated increments. The immediate technical work is stronger boundary verification, current recovery instructions/tooling, and the localized reset/validation fixes—not a new engine. The resulting game still needs physical-device, complete-run, and live multiplayer evidence before it can be called stable.
