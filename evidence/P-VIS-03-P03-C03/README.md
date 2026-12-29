# P-VIS-03 / P03-C03 · Mira’s Warband and Archer movement onset

**Isolated Training Solo candidate for owner playtest. Browser acceptance is still open.** No integration, production release or change to a previous candidate. C02 remains the progression baseline with the reported onset issue.

[Offline Solo HTML](../../artifacts/P-VIS-03-P03-C03/Veilwards_P-VIS-03-P03-C03_Healer_Warband_Solo.html) · [Mira gameplay](mira.mp4) · [Casting detail](detail.mp4) · [Archer comparison](onset.mp4) · [Close view](close.png) · [RTS distance](rts.png) · [Cast](cast.png)

## Owner drill

Download the HTML using GitHub’s raw download. Open it locally. Try 3 Archer, tap a tile to the side, reverse, stop and reissue. Keys 1–3 share the previous six-target field. Key 4 or **4 Mira / Healer Warband** opens a separate full-health field. Switching between fields rebuilds the drill. Reset restores health, positions and the available targets. The Training upgrade rank persists until cycled back to zero.

- Wound left or right deals a Training hit to Vanguard or Spearman. The real heal scheduler chooses the recipient. Try left first, then right twice before the next heal. Move ally sends Vanguard along a short route. Tap ground while the hands are rising. March, Reverse, Stop and Reset + ridge work with Mira.
- Use Additional to cycle 0 → 1 → 2 → 0, then Wound all for three real wounded allies. Press Focused Mend while a wound remains. The normal active cooldown and busy queue still apply.
- Self −25% causes an ordinary casualty. Use Captain only from full HP for a 75% hit. Watch direct self-healing restore the Warband over time. Wound buttons skip potentially lethal hits. Try a close zoom and then RTS. Check the independent banner and the turn when switching sides.

**Capture scope.** All movies run at 1× simulation speed. They use the playable’s actual Training state, orders, Three.js scene, camera, instance transforms and projected line paths. A test-only orthographic CPU rasterizer draws the submitted geometry and selected strokes. It approximates banner texture with flat paint and omits browser chrome, HUD, shader shadows, post-processing and most canvas decoration. These are gameplay reconstructions from live model buffers. Real WebGL appearance, touchscreen layout and device speed are unverified. The 14 s movie samples two 40 ms updates per frame. [Event and movement samples](clip.json) show real heals to the left at 0.52 s and right at 2.52 s, the moving ally, Mend at 4.88 s, immediate orders during that sequence, return and captain-only at 12 s. The 3.28 s detail samples every 40 ms. The 4.8 s comparison gives the same east and west commands on both builds. The camera framing changes between drills.

## What caused the wait

At C02 the non-C05 path in stepMarchRoute wanted zero speed and returned before translation during a turn. Personal bow yaw and the C06 melee plant are separate. On the 20 ms side order the Archer root stayed at X 7 with zero velocity through 480 ms even though the first member already faced east at 360 ms. C03 reached X 7.000394 on the first step, 7.03007 at 200 ms and 7.11390 at 360 ms. The first member’s yaw at 200 ms was 0.089 radians and at 360 ms 1.526. Turning while translating changes the visible yaw history. No yaw rates, bow links or gait amplitudes were tuned.

Only the opt-in stepSquadMovement call adds supportMarch alongside momentumEligible. It requires Training combat, active non-campaign Solo, local slot and owner 0, a living non-retired ally without enemy kind, then Archer regiment half 0 or hero Healer. All melee-only predicates, C06, attack rules, routing, occupancy, rolling goal, march profile and maximum speed stay in place. This intentionally changes local Archer and Mira root trajectories and can change when combat range is reached. The march controller still brakes a reversal and limits progress while alignment is poor.

First nonzero root movement in milliseconds after an accepted order. Each cell gives 20 ms / 40 ms / irregular clocks. The irregular sequence repeats 9, 31, 27, 13, 16, 24, 33, 7 ms.

| Cohort | Aligned | Idle 90° | Idle 180° | Moving redirect | Moving reverse | After Hold, reverse |
|---|---|---|---|---|---|---|
| C02 Archer | 20/40/9 | 500/520/520 | 720/720/707 | 480/480/473 | 720/720/713 | 720/720/707 |
| C03 Archer | 20/40/9 | 20/40/9 | 140/160/153 | 20/40/9 | 300/320/307 | 140/160/153 |
| C03 Mira | 20/40/9 | 20/40/9 | 120/160/120 | 20/40/9 | 300/320/307 | 120/160/120 |
| Vanguard | 20/40/9 | 20/40/9 | 140/160/153 | 20/40/9 | 260/280/240 | 140/160/153 |
| Spearman | 20/40/9 | 20/40/9 | 140/160/153 | 20/40/9 | 280/320/307 | 140/160/153 |

[Orders and endpoints](orders.json) include acceptance, simulation time, first step, body, boot, velocity, facing completion, profile, path calls and slot. [Onset traces](onset.csv.gz) cover the first 1.1 s plus redirects and braking windows. Root is in map coordinates. Submitted body and boot positions are world coordinates, with map origin offset (9,7). Threshold is 1e−7 tile. Body and boot summaries track slot 0. A boot can pivot or a member can settle without meaningful root motion. For idle side / reverse orders the first Archer body step matched the root on all clocks, while the left boot moved on frame one in both builds. For 20 ms steps the first 0.01 tile of body travel took 580 / 800 ms in C02 and 140 / 400 ms in C03. Tiny first steps are not a guarantee of perceptible motion on a phone.

All commands accepted. All roles started on the first step on the ridge and in congestion, with measured crowd occupancy multiplier down to 0.4. Hold stopped the root throughout the 800 ms wait before reissue. Ordinary aligned routes reached (7,11). The long redirected path was sampled for nine seconds and can still be travelling at cutoff. Across 31,584 C03 samples the orders, roots, speed, profile, poses and endpoint records matched a forced direct call to the inherited C05 path with the same inputs. Both melee roles matched C02 throughout 42 movement traces. The independent check exercises dispatch, not a second implementation of C05.

## Presentation and healing

- The fixture recruits hero:healer with four real followers at slots 0–3. Mira uses the separate formation hero station and visual key 4. Balanced, shield and spear captain Z offsets settled at 0, −0.35 and +0.37. The independent Warband flag remains with a living solo captain. Light robe, flared hem, sash, dropped hood, sweep and curls distinguish her from the raised acolyte cowls. Both hands are empty by choice. The legacy staff asset is untouched.
- Scale uses the 80/130 controls on the slim local rig with 0.305 shoulder, 0.114 boots and 0.500 follower crown. A standing follower spans 0.400 tile. Mira’s crown sits at about 0.647 before common ground clearance. Her scale multiplies boot, palm and sleeve anchors together. Maximum measured sleeve seam was 0.00000024 tile and hand origin error below 0.00000014 tile.
- Fluid steps, local separation and bounded footing reuse the existing viewer. Nearby wounded or attacking allies are sampled in 25 grid cells at 180–216 ms cadence with retention. Genuine recipients override awareness. Personal travel heading takes priority while moving. A self cue holds the previous yaw. In the 20 ms switch case, captain yaw was −1.5708 at 400 ms and +1.5708 at 2400 ms. No order or search is issued by the viewer. A dense placement shifted a station component 0.190 tile and settled with zero further displacement. The 20 ms ridge sample reached 0.34 ground, maximum planar step 0.0286 tile, zero blocked samples and endpoint (8,11).
- Only the two primary call sites read the positive return of recordCombatHeal and tag their exact strike after creation. Action ID orders cues per actor. A WeakSet skips only the associated legacy line. The original strike, heal effect, Mend area, ledger and secondary feedback remain intact. No new impact. Participants are taken immediately before recovery. Newly restored soldiers wait for the next cue. Death cancels unreleased lines. Released pairs finish toward the actual recipient’s authorization-time position and terrain height plus 0.26. Moving recipients may have left that spot. No retarget on death. Reset discards all stages and reservations.
- A 460 ms gesture raises one hand, briefly holds, then lowers. Deterministic rank plus jitter spreads starts across about 150 ms. Lines release after 150, 204 and 258 ms at the next drawn hand pose. One basic example scheduled starts at 26, 61.2, 95.8, 135.2 and 169.8 ms and Mira emitted at 220, 280 and 320 ms. Each 0.091-tile maximum white stroke rises vertically 0.400 tile over 210 ms, fades from one to zero, waits 25 ms, then falls 0.400 tile over 210 ms with sine opacity 0 → 1 → 0. Twelve batched alpha levels. No connecting path.
- Four queued gestures per identity and 2,400 pooled line pairs. Overflow rejects new work and counts drops. An entire skipped gesture also counts unsent lines as dropped. Archer’s 400 entries now skip busy records. Artificial pressure with 410 simultaneous launches retained 400 distinct flights and reported ten drops. Ordinary stress had zero drops. Paused time does not advance emissions.

[Paired healing data](heals.jsonl) covers 39 tests across three clocks, ordinary, Mend, Additional 1/2, full HP, self, captain only, movement of the ally, busy skill, side switch, casualty, DBNO and recovery. The C02 control uses a real Training recruit at matching coordinates with unsupported Healer mesh submission skipped. Both sides use the same seeded post-setup stream after warming the lazy Three banner cache. A cold comparison had different RNG consumption when only one side drew a first banner. After warm-up all paired combat events, action IDs, HP, membership, timers, routes, effects, strikes, ownership, selection, paths and sampled RNG matched byte for byte. This compares selected gameplay fields, not every state byte. Moving-caster tests are separate.

120 heal records included 87 primary and 33 child records. 351 gestures started, with 978 rises and 978 paired falls. The 75 cancelled reservations were unreleased lines lost to casualty or DBNO, including gestures interrupted before their first line. No duplicate, invalid, missing uninterrupted or dropped stages detected. The ordinary full example healed 20.578947 HP once, with five gestures and 15 pairs. Additional 2 gave two 14.526316 secondary heals on that example. Ordinary self-heal with zero soldiers restored 12.347368 HP. [Edge checks](edges.log) include changed roles, redraw, reset/reuse, death, movement during a genuine cast, vertical samples, spacing, availability gates and overload.

[Archer](archer.json) matched all 849 release identities and timings on 189 cues, including rear members. Early cancellation and quick release passed at .499, .500 and .501 on each clock. Maximum measured join discrepancy 0.00000556 tile. The C02 75% link multipliers remain intact. 18 game-state hashes matched. The 21 changes involved moving pair, trio, early, late, switch, ridge and march scenarios. [45 drill pairs](drills.json) list role, clock, mode, authority equality, pose equality and release equality. All 30 melee pairs and nine Archer flank, crowd and close pairs matched. Six Archer march/ridge pairs changed motion as intended.

## Cost and limits

[All 30 runs](stress.jsonl) use the C02 40-copy grid, 800×600, span 16.6 and 40 ms viewer clock. Node 24, warmed for 45 steps, then 150 CPU samples and nine complete CPU raster samples. p95 of nine is the maximum. Tests ran C02 Archer, C03 Archer, C03 Mira and the reverse order. The following are milliseconds, median/p95, with each repeat shown. Submission counts cover visible main meshes and triangles consumed by the software renderer, including surroundings. They exclude shadows, shaders and post passes. They cannot predict WebGL draw calls, GPU frame cost or mobile FPS.

| Scene | C02 Archer CPU | C03 Archer CPU | C03 Warband CPU | C03 Warband frame | Warband calls / triangles |
|---|---|---|---|---|---|
| Idle | .81/1.36 · .71/1.20 | .68/1.18 · .73/1.33 | .69/1.24 · .69/1.23 | 68/76 · 70/78 | 129 / 203900 |
| Motion | 1.42/2.24 · .80/1.40 | .85/1.59 · 1.17/2.14 | .81/1.44 · .68/1.24 | 78/135 · 68/115 | 129 / 203900 |
| Crowd | 1.21/1.86 · 1.00/1.64 | 1.05/1.79 · 1.07/2.02 | .90/1.97 · .79/1.45 | 76/84 · 79/87 | 129 / 203900 |
| Action | .96/1.70 · 1.00/1.77 | 1.06/1.83 · .89/1.64 | .95/1.64 · .98/2.72 | 69/77 · 83/158 | 129 / 203900 |
| Mixed | .89/1.64 · .82/1.41 | 1.02/1.68 · .95/1.66 | 1.05/1.83 · .98/1.90 | 65/79 · 71/72 | 112 / 189660 |

Every readback checked 200 submitted body centers in the frustum. Pure Warband scenes had 40 captains plus 160 acolytes. Mixed used 20 Warbands and 20 moving Archer squads firing together. Archer-only scenes used 89 calls / 175420 triangles, or 119 / 184540 with threats. The initial Mira rig reached 268300 triangles. Simplifying the rounded forms reduced this to 203900. It remains more expensive than Archer, especially in frame tails. The Warband pole and cloth still use independent submissions.

The stress harness drives actual positive heal records and strike callbacks against refreshed test wounds. It uses scripted poses and repeated action times without running battle AI. Eight waves at one-second intervals gave 320 genuine positive primaries and 1,600 gestures per pure action run. Each wave scheduled 600 pairs. Peak pending rises 600, occupied pairs 600/2400, up 520, down 520, combined active 600. Every run completed 4,800 rises and 4,800 falls. Mixed had 2,400 pairs and 800 Archer shots. No drops, path requests or network transports. Heap samples across runs ranged 23.3–45.0 MB. Forced GC before/after pure action was 26.4→27.4 MB in both orders. This includes test host and caches. It does not rule out transient GC or leaks in longer sessions.

## Verification status

[Standard results](verification.txt) · [Batch 1](batch.json) · [Replay code](../../tests/miniature/healer)

- Baseline and modified checkout each passed 1,145/1,147. RES-01 1095 and 1096 failed on both. No edits to those tests or logic. The inherited A10 Spearman readiness diagnostic remains 570 ms versus 450 ms. It was not reopened.
- 147 individual animation checks, infantry Archer transforms, 32 benchmarks and 22 combined movement/navigation cases passed. Exact Batch 1 matched the fixture byte for byte.
- The exact HTML contains both pinned Three payloads. The Node host executes the game module with those unmodified Three classes except for a renderer stub. Controls covered role keys, buttons, six targets per combat role, wounds, reset, pan, wheel, simulated touch at 800×600, 390×844 and 844×390, with zero pinch orders. The host has no browser layout engine.
- **Unverified** Chromium offline startup, Training damage browser suite, actual pointer delivery, HUD placement and WebGL timing. The installed wrapper lacked its browser executable. The cloud browser could not reach the local preview. No physical Android/iOS or GPU acceptance. Check sleeve readability, recipient turns, line visibility, the first travel step, banner clearance and phone controls on the owner device.

## Reproduce

Branch `experiment/p-vis-03-p03-c03-healer` in Khun’s Lab. Assignment pinned at `19afab13e82e912c242d62def118707a0bac54b7`. Only the isolated builder and four new viewer/fixture parts were added at the source revision. All engine parts and prior artifacts have their original Git blob IDs.

| Revision | Commit | Full tree |
|---|---|---|
| C02 source | 5af11280fe192b14aa381c612bd178c86722a34e | 51ff9bebddb44accbf097b1eafe6af32af6a078a |
| C02 delivery / base | acf41de8f17a4fd7238b84c2948ee1a577444b41 | d400d19d966422993967ec93d53f5e63e5e1783d |
| C03 source | 385ac14f13c281c6f15a1ffd8397fe5b5b3cfaa8 | 9757470b3b2d40d67998a3fa18680c88d1a8bfd8 |

C03 src tree `231a184a6a2034bf368c37781ebd717c6dc6093e`. Two clean sparse worktrees from verified GitHub objects produced 2,657,621 identical bytes. SHA-256 `13ff2d23cc0ffd296bd7f1530ff8dd1cdd9cda0f2524c1a68b2e8029912fa88b`. Build with a clean **source** checkout so the embedded commit is correct. In a full checkout the inherited preparation helper recovers Three.js from the existing offline artifacts.

```sh
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_miniature_healer.py dist/three
sha256sum dist/*P03-C03_Healer*html
```

In the delivery checkout run the same preparation line to stage all offline candidates. Node 24, Python 3, ffmpeg and ImageMagick are used. The browser test requires Playwright and a working Chromium. Run verification and timing separately. Generated traces in dist include every sample. The report command refreshes the candidate evidence files.

```sh
T=tests/miniature/healer
bash "$T/run.sh"
bash "$T/cost.sh" >dist/stress.jsonl
bash "$T/film.sh"
python3 "$T/offline.py" --static
python3 "$T/offline.py"
python3 verify.py
node tests/individual-animation.mjs
node tools/infantry_archer.cjs
node --test-reporter=tap tests/benchmark.test.mjs
node tests/compare_batch1.mjs tests/fixtures/v4451 >dist/batch.json
cmp dist/batch.json tests/fixtures/batch1-comparison.json
node --test tests/{coordinated-marching,navigation-occupancy,combined-anim-nav-campaign}.test.mjs
THREE_BUILD_DIR="$PWD/dist/three" node --test tests/training-damage-containment.browser.mjs
```

Stop here for owner playtest.
