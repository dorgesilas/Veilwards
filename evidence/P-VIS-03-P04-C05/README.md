# P04-C05 · Combat footwork refinement

**Training Solo review candidate** · [Pinned playable](https://github.com/dorgesilas/Veilwards/blob/429bdc49f92152514efd1a73ef1b8781021a619a/artifacts/P-VIS-03-P04-C05/Veilwards_P-VIS-03-P04-C05_Combat_Footwork_Refinement_Solo.html) · [Owner brief](https://github.com/dorgesilas/Veilwards/tree/c68230cb8ada4adec16abed3d4c92805aca198df/scrolls/P-VIS-03/P04-C05) · [Results](counts.md) · [Cost](cost.md) · [Build proof](identity.log)

**What changed.** Bowmen took smaller, slower steps. With the attempt rate held at 100%, allowing neighbors to yield increased observed melee starts from 124 to 138 across the matched Warband and regiment drills. Eleven of the fourteen additional starts came from ordinary spears. The tightly packed Warband shield drill still produced no melee steps in 45 seconds. This remains a limitation for owner review.

## Owner route

1. Download the raw HTML and open it offline. Select **3 Wren**, keep Targets 1/3 and press Attack. Open **Footwork** below the top controls. Watch the same bowman through two or three releases. Close the panel to see more of the field.
2. Change Attempt to 0% and let any current movement settle. Try 40%, then 100% again. Set the two distances equal for a fixed request. **Reset footwork** restores only these four controls. The existing Reset button is the battle reset.
3. Choose **1 Bran** or **2 Kael**, cycle Targets to 2/3 and Attack. Compare a crowded guard with a more open flank. Try a fresh Attack, March, Reverse and Stop while someone is moving. Compare RTS zoom and close view. Mira and both mounted previews remain controls.

| Setting | Reset | Live limits |
|---|---:|---:|
| Attempt per eligible completion | 100% | 0–100% |
| Travel relative to walking | 35% | 10–100% |
| Minimum request | 0.15 tile | 0.05–0.40 tile |
| Maximum request | 0.25 tile | 0.05–0.50 tile |

**100% is the stress setting.** There is no final tuning decision. Crossing one distance slider brings the other with it. A reserved step keeps its original speed and world destination. Accepted orders still finish a safe remainder at 2× ordinary walking speed.

## Normal-speed comparisons

C04 is on the left and C05 on the right. The gold mark tracks a member in close views. Times are simulation seconds, one update ahead of video time. The software camera uses the actual Three geometry. The videos play at simulation speed, independently of raster throughput. [Frame records](P04-C05-film.jsonl) · [Regiment records](mixed8-film.jsonl) · [Metadata](videos.log)

| Clip | What to watch |
|---|---|
| [RTS field](field.mp4) | Three Warbands engage at span 16.6 across six seconds. Small corrections are easier to see in the close clips. |
| [Two simultaneous spear chains](regiment.mp4) | Ordinary regiment harness, shield formation, two enemies. At 0.60 s slot 0 starts with 4 and 2 yielding. At 0.64 s slot 1 starts with 3 yielding. The groups finish at 0.84 and 0.92 s. Neither direction nor key was forced. |
| [Wren and bowmen](bow.mp4) | After release at about 0.52 s, Wren in slot 4 gives way to slot 0 from 0.56 to 0.76 s. Watch the lateral movement on both flanks and the planted next draw at 2.04 s. |
| [Protected attack](double.mp4) | Kael, slot 4, has one continuous primary string from 2.04 to 2.48 s. Both jabs stay planted. |
| [Interrupted finish](plant.mp4) | Directed example. Reduced Bran group, cosmetic key 17, accelerated attack clock, C05 at 10% speed and 0.40–0.50 tile. Attack at 0.475 s accelerates the step. At 0.575 s preparation plants with 0.161 tile unspent. |

The first four comparisons use ordinary selection and scripted setups, 25 frames/s. The last uses 40 frames/s. The mixed regiment harness is separate from the shipped Warband viewer. The clips show the difference most clearly on the flanks. The center can remain still even at 100%.

## How movement is resolved

[Builder](../../tools/build_refinement.py) · [Local planning and travel](../../src/experiments/miniature/refine/chain.part) · [Controls](../../src/experiments/miniature/refine/controls.part) · [C04 contract](https://github.com/dorgesilas/Veilwards/tree/e688790c1616b65ca155d0dcc06853b054f4477a/scrolls/P-VIS-03/P04-C04) · [C04 evidence](https://github.com/dorgesilas/Veilwards/blob/77ec882588dbc585dc80ccce93c7410f789b4d19/evidence/P-VIS-03-P04-C04/README.md)

- **Ownership.** C04’s clearPost checks the banner, the swept distance to canonical offsets, landing and side reservations, and claimed goals before the body check. The original occupation planner and clearPost stay intact. Combat paths check the fixed claims and evaluate each member’s actual displayed station over the planned relative motion. This removes the duplicate claim at a displaced member’s old position. No canonical offset, heading, readiness, recipient, combat state or simulation route is changed.
- **One opportunity.** A real individual cue must fire and recover. A bow must launch and return. Followers wait for response and swing to clear. Captain beats use one .44 s sequence, including the double. Pending completions during another movement are consumed once. The existing key mixes squad, slot, lifetime, role and action sequence. Sampled directions stay fixed relative to the opponent at selection. A scan cannot pivot an accepted chord.
- **Protection.** Each member’s posture is sampled before any chain advances. Pending bow and release are planted. Remaining pull is recovery. Melee followers can yield on a declining positive stroke after contact or during the return. Captain recovery starts after the last extension peak, .274 s for chop, .242 s for drive or heavy and .268 s for double. The original action-facing path continues through recovery. A new preparation stops every dependent link before travel. Threat checks between actions remain independent.
- **Clearance.** Stable group member order breaks simultaneous ties. The planner projects the remaining clearance needed along the same axis, adds the nearest unresolved eligible blocker and repeats up to three total members. The minimum planned passive adjustment is .025 tile, bounded by the pushing link’s distance. Failed full requests of at least .13 tile allow one 55% chord in the same direction. A shorter plan or an interrupted move may travel below the slider minimum. No new direction or later retry is queued.
- **Safety.** Relative swept checks use .30 tile for ordinary pairs, .34 with a captain and the C04 melee lunge reserve. Already tight lunge margins cannot compress further. Independent paths reserve disjoint swept spaces. Terrain, banner, posts, landings, enemy and neighboring unit obstacles, displayed range and the existing .85 rest disk and 1.25 forward sector within 37.5° are checked per participant from the original root. Only exact group members can yield. A bow file still approaching range near the edge blocks a new plan. No new navigation or global lookup.
- **Travel.** All accepted links share a progress fraction. The slowest required duration sets the pace, so shorter links travel more gently and arrive together. Offsets advance through advanceFormationOffset into scratch entries and commit together after revalidation. Real travel feeds the existing terrain and gait path. Combat stride phase advances at 19 instead of 10 radians per tile, with .62 stride, .58 lift and .45 bounce factors. Captains keep a ready stance. Ordinary march and attack curves remain intact.
- **Release.** Valid new stations persist. Movement, loss, replacement and genuine regroup can take them back. A passive participant that moved enters 0.5 seconds of cooldown at actual finish, including a partial interruption. A refused or zero-distance plan gives no cooldown. Voluntary attacks, steps and orders remain available. The group releases reservations together. Removal and slot replacement discard the member state.

## What the matched runs show

The [original driver](../../tests/miniature/footwork/matched.js) supplies the inputs. [Host-only hooks](../../tests/miniature/refine/hooks.js) add measurements and controls. Boot seed 51. Each variant covers 6,846 updates per roster. The runs include two-target Hold, mirror, retargeting, crowded and sparse formations, range edge, ridge, loss, rapid orders and fast attacks. Clocks include 50 ms, 25 ms, repeating 9/31/27/13/16/24/33/7 ms and 40 ms. A same-time redraw every thirteenth update must generate no event.

[Three-way and probability comparisons](final.log) and [long-fight hashes](long.log) match C04 byte for byte within each roster. These streams include command results, squads and enemies, paths, gameplay RNG, strikes, effects, damage ledger, recipient, readiness, gesture, cue and launch timing. No sampled attack or launch was gained, lost or delayed. The 0% control produced no starts. All 249 Warband and 197 regiment repeated identities across clocks had the same cosmetic selections.

### Separating attempts from yielding

These are initiating members with measured movement, including open steps with recorded travel at cutoff. The last two columns use the same defaults and keys. A participant in a chain is counted once as a passive member, independently of initiator totals.

| Roster and role | Eligible | C04 | C05 at 40% | 100% without yielding | 100% with yielding | Initiators needing yield | Passive |
|---|---:|---:|---:|---:|---:|---:|---:|
| Warband sword | 148 | 4 | 13 | 34 | 34 | 2 | 4 |
| Warband spear | 138 | 5 | 10 | 17 | 19 | 3 | 5 |
| Warband bow | 218 | 37 | 52 | 137 | 145 | 22 | 23 |
| Regiment sword | 103 | 15 | 19 | 24 | 25 | 6 | 7 |
| Regiment spear | 104 | 20 | 43 | 49 | 60 | 13 | 18 |
| Regiment bow | 212 | 32 | 57 | 162 | 161 | 14 | 14 |

The C04 receipt counted five Warband sword reservations. One planted with zero travel, leaving four measured starts under C05’s movement requirement. [Full breakdown](counts.md) reports completed actions, attempts, rejection and interruption reasons, one-, two- and three-member starts, shortening, recovery, finishes and distances by roster and role. Its rates use closed outcomes. [Open records](open.txt) account for two extra moving bows in each 100% short run per roster, each already .2331 tile into a .24866 tile plan.

**Yielding rescued 24 melee initiations, with a net gain of 14.** The displacement changes later opportunities. A rescued attempt does not imply one extra start over an entire fight. Warband sword starts stayed level with recruitment disabled. Warband bow median travel fell from .2760 to .1324 tile and median elapsed time rose from .150 to .225 s. Regiment bows fell from .2684 to .1560 tile and rose from .150 to .250 s. These medians include legitimate interruptions.

**Who never moved.** [Per-drill and per-slot results](drills.md) include separate 45 s pair and shield runs. Warband pair yielded 29 sword and 22 spear starts, all direct. The shield case gave zero across 89 sword and 45 spear opportunities. In these sustained Warband fixtures only slots 0 and 3 initiated melee steps. Body clearance, a required fourth link, static claims and the envelope dominate the denials. The regiment drills do show natural chains. Some members still have no starts and the tests do not establish fairness across formations. No clearance was relaxed to force participation.

## Verification details

### Directed checks and readiness

[Directed source](../../tests/miniature/refine/directed.js) · [Results](directed.log) · [Independent body and weapon measurements](metrics.md) · [Turn and limb audit](audit.log)

- With a real host squad and constructed neighbors, a .21000 step propagated .17401 and .13802 tile. The tests exercise one through three figures, unequal speeds, a refused fourth, a strict edge, a landing claim, active lunge, crossing chords with separate endpoints, contention, two simultaneous disjoint chains and an obstruction introduced in transit. Refusal and zero travel left no passive timer. A partial yield planted both members immediately. It was protected at 499 ms and eligible at 500 ms. A voluntary step was allowed during cooldown.
- The adjacent-unit probes compare the other squad and peer before and after a denied move. Foreign sword and spear neighbors were unchanged, including the separate same-type squad. The fixed obstacle drill uses the impassable map boundary. The natural ridge drill uses the training terrain. Replacement and death cleared old state. Four support members and six enemies had no footwork. Neither banners, backups, lone heroes nor preview riders have a recruitment path.
- [Warband neighbors](neighbors.log) and [regiment neighbors](mixed-neighbors.log) cover two distinct sword units and a sword unit beside spears for 800 updates each per roster. No cross-unit change in stations, timers or poses was detected in 3,200 updates. The two regiment cases saw 11 and 15 chains respectively. The Warbands saw none. No paths were requested. Two duplicate Warbands exhausted the lab’s original per-role capacity. The [probe](neighbors.js) extends only the test sword and spear body and weapon instance buffers, as in the 200-member grid. The shipped viewer retains its normal roster limits.
- For 32,768 actual cosmetic keys per role, counts in the order lateral positive, lateral negative, back, forward were 11,496 / 11,531 / 3,226 / 6,515 sword, 11,481 / 11,531 / 3,243 / 6,513 spear and 14,628 / 14,802 / 3,338 / 0 bow. Each direction was within one percentage point of its target before validation. No simulation random draw was consumed.
- Live editing to 0%, 10% speed and .40–.50 tile during an accepted bow chain preserved its speed and destination. It completed without further starts. Reset enabled five subsequent starts in the same battle.
- In 16,980 focus rows including 1,626 competing scans, 1,580 displayed angles changed. No target or rate mismatch was observed. The independent matrix probe compares 160 samples per build by time, role, slot, variant and recipient, including bow releases. It computes yaw from the chest and weapon axes independently of the facing flag. Bow release errors round to 0°. The double jab’s near-vertical projection reaches the same 49.27° maximum in both builds.

### Turns, spacing and limitations

[Per-phase comparison](counts.md#submitted-poses) · [Closest pairs and extra turns](spacing.txt) · [Before correction](before-guards.txt) · [Final guard drills](mixed8-guards.txt)

- The minimum submitted center spacing involving a placed member was .292397 tile in the short Warband run and .270109 in the ordinary regiment run. The latter is the shield spear pair 0/4 at frame 58, also .270109 in the same C04 frame. No sampled pair below .28 was smaller than its corresponding C04 pair by more than .00001. This is a center-distance test. Mesh intersections outside the sampled poses remain possible.
- A long regiment run exposed a displaced bow guard returning toward an occupied station after using the scan target for a passive link. The committed recipient now takes precedence. Minimum long-run bow spacing rose from .25436 to .30000. A separate C05 regression moved spear 3 by .082 tile on departure during the right-hand 40 ms drill. The first playable at `61dc6f7` is superseded. The revised return path carries the committed plant in world space until the original controller releases it. The unchanged plant threshold is below .000001. All eight final drills measure zero.
- Counting consecutive opposite turns each over .025 rad, the short Warband runs went from 52 to 46 and ordinary regiments from 54 to 63. The latter include 14 new free-guard reversals, one on an order and one in preparation, offset by reversals no longer present. During the long regiment runs free-guard reversals increased from 8 to 35. None of the long-run sign changes exceeded .20 rad on both sides. Small corrections can still read as jitter. Captain twitching, Wren’s arm silhouette and the visibility of these steps at RTS scale remain open. No smoothing or arm fitting changes.

### Command response

[All trial timings](metrics.md#ordinary-command-handoff-in-ms) · [Ordinary](P04-C05-ordinary.jsonl) · [Slow and long](P04-C05-longest.jsonl) · [C04 comparison hashes](orders.log)

Each setting runs 19 trials with a 25 ms clock and forced cosmetic key 17. The timing summary uses the nine early, middle and late March, Reverse and new Attack orders. Reverse is the lab’s backward movement to z = 2. The orders are accepted synchronously. Time to first visible progress includes the original pivot. The root first translates after 25 ms for March and Attack and 125 ms for Reverse. Idle response remains 25 ms.

| Setting | Initial request | Handoff median / p95 / worst | Visible progress median / p95 / worst |
|---|---:|---:|---:|
| Defaults | .24851 | 50 / 75 / 75 ms | 100 / 125 / 125 ms |
| 10%, .40–.50 tile | .49851 | 100 / 125 / 125 ms | 125 / 150 / 150 ms |

The long-step orders use lags of 0, 28 and 56 frames, before the next natural attack. A new preparation wins at ordinary speed, during accelerated travel and on the update receiving the order. At defaults the early accelerated case finishes before the next preparation. At the longest setting the attack interrupts it. Three rapid orders do not stack speed. Rejected and waiting queued moves retain ordinary timing. Stop, removal and blockage end activity on the next update. The directed blocker uses the candidate endpoint, so that case is recorded separately from byte parity.

### Browser and regression scope

[Browser log](browser.log) · [Desktop](tuning1024.png) · [Portrait](tuning390.png) · [Landscape](tuning844.png) · [Controls](browser.py)

Chromium 156 with SwiftShader loaded the standalone HTML from disk into an offline page using Playwright set_content. Direct file URL navigation is blocked by this Cloud browser’s administrator policy. The content was unmodified. HTTP requests, page errors and console errors were monitored. Mouse at 1024×768 and emulated touch at 390×844 and 844×390 exercised role selection, orbit, RTS, Attack, Stop, March, Alpha and Bravo preview count cycles and Bow. All four slider endpoints, equality in both directions, numeric output, reset and event containment were checked during the running battle. [Portrait preview](alpha390.png) · [Landscape preview](bravo844.png). The separate host checks pinch and healing. No physical phone, tablet or hardware GPU was used.

- [Revised replay](recheck.log), [historical bounds](compare.log) and [12 recovery cases](recovery.jsonl). The six C10 authority, motion and field files matched. Each articulation replay covers 3,700 updates and 66 attacks. The comparison retains the historical disabled C04 to C03 control. Intentional differences on enabled builds are displayed stations, translation, yaw, gait and stance. Roots, swings, targets and readiness remain checked.
- [Six rank](ranks.jsonl), [eight ranged](ranged.jsonl), [six lifecycle](lifecycle.jsonl), [24 attack and socket](performance.jsonl) cases and [64 static preview configurations](slots.json). [Limb interpolation](P04-C05-arms.jsonl) includes 22,320 samples per role. [Wren clearance](wood.jsonl) measures .00667 wood, .01417 string and .01313 terrain margins over 3,366 spans.
- [Individual animation](anim8.json) 147 checks, [benchmarks](bench8.log) 32/32, [Training containment](contain8.log) 7/7 and [Batch 1](batch8.json) exact fixture equality. These engine checks ran once during development. The later changes affect only the isolated viewer. **[Scoped gameplay](scope8.log) 29/31** with the two inherited RES-01 failures, rescue priority on arrival and an ordinary attack committed en route. They are cases 15/16 in this selection, historically 1095/1096. The full suite was not rerun.
- Inherited from the C04 receipt, Spearman readiness is 570 ms against 450 expected. Kael’s heavy contact trails damage by 240–247 ms and light peaks by 104–120 and 264–280 ms. Boots can still intersect ridge edges. Mira’s targeting policy is unchanged.

## Performance and density

[Timing, allocation and raster tables](cost.md) · [60 run records](stress.jsonl) · [Grid driver](cost.py) · [Local work](work.log)

The software harness submits 40 captains and 160 followers. It checks projected visibility for all 200 and, where enabled, the six static mounted pairs. Every mode has 45 warmup and 150 measured updates. Firing uses combat and healing events every 25 updates. Crowd packs alternating columns .68 tile closer. Maximum repeats that grid with C05 at 100%, 10% travel and .40–.50 tile. C04 keeps its own settings. CPU covers viewer update and submission. Each comparison ran in both process orders. Software raster is timed separately on three frames per run. Allocation is the sum of V8 GC trace allocated bytes in a separate run per case, including warmup and harness work. These are whole-run estimates. Neither device frame rate nor mobile thermal behavior was measured.

**Firing cost rose without riders.** CPU median / p95 went from 6.59 / 18.03 to 7.92 / 24.37 ms and, in reverse run order, from 4.87 / 12.61 to 6.22 / 11.98 ms. The median penalty was 1.33–1.35 ms. Allocations rose from 280.0 to 320.7 MiB. With riders, 6.07 / 15.74 became 8.53 / 19.43 ms and 7.22 / 19.16 became 6.61 / 16.90 ms. Allocations rose from 295.4 to 321.4 MiB. Active firing samples rose from 67 to 503 in both configurations.

The largest crowded CPU result came at defaults with riders, 11.76 / 30.87 ms against C04’s 4.47 / 9.74. Reversing run order gave 5.68 / 14.87 against 5.96 / 14.66. Without riders, packed medians rose by 2.97 and .90 ms. Maximum distance at minimum speed added .16–.42 ms to packed medians without riders and .76–.81 ms with riders, relative to C04. Slower steps produced fewer active samples in that fixture. The variance is substantial even while idle. The high tails, allocation increase and rider-free firing cost remain risks.

Calls and triangles were identical between builds. Idle and motion cost 144 calls and 233,160 triangles, or 160 and 239,128 with riders. Combat cost 349 and 306,120, or 365 and 312,088 with riders. Sleeves used 800/840, palms 160/400 and **wrists 80/80**. There is no wrist headroom. Peak activity reached 42 arrows, 150 simultaneous rising and falling lines and 150 pending. No pool overflow, line or arrow drop or path request was recorded.

The planner reuses three scratch links per leader and permits at most two plans in one direction. Each clearance pass checks the unit and a 5×5 grid of two-tile cells per participant, rejecting density above 64 other entries per participant. [Instrumented shield combat](work.js) for 20 seconds per role recorded 106 proposals and 368 peer checks for Warbands and 129 proposals and 557 peer checks for regiments. Observed maxima per proposal were two plans, three participants and 10 or 16 peer checks respectively. The observed counts depend on local density.

## Build identities and replay

Branch `experiment/p-vis-03-p04-c05` starts at the C04 playable. The documentation and C04 receipt were read separately. The prior builders and historical artifacts remain unchanged. [Identity checks](identity.log) · [Clean archive](build.log) · [Fresh remote rebuild](remote.log)

| Checkpoint | Commit | Tree |
|---|---|---|
| C04 executable | `7462fbf37c0253c4014c66b2201855d08a8b9e2f` | `dab410bc09a7a6662ff388ef8909265e82950f80` |
| C04 playable | `6b756a76f62f3fa6c0b26268a5b09f71d932afb0` | `f036f417e8242d8a2975ed00294c426ab8d4318c` |
| [C05 executable](https://github.com/dorgesilas/Veilwards/commit/22cb9a47096cb6c167906fd55b4ab5f912b0a692) | `22cb9a47096cb6c167906fd55b4ab5f912b0a692` | `f9003bec3553ccdc528375d2f69b9974f613db02` |
| [C05 playable](https://github.com/dorgesilas/Veilwards/commit/429bdc49f92152514efd1a73ef1b8781021a619a) | `429bdc49f92152514efd1a73ef1b8781021a619a` | `8b6ecbb98b6706f1287c18556b3785ec86acf964` |

**Build ID** `P-VIS-03-P04-C05` · **2,720,953 bytes** · SHA-256 `66e9d551a1dbe35ecb927ff9035a485a51d2fcc7373b8c0998782cfde33a8ee2`

The embedded clean source stamp is the full C05 executable commit with dirty false and archive runtimeTree null. The checked-in HTML, tested dist file, build from the local source archive, separately fetched GitHub blob and build from the independently fetched parent agree byte for byte. The receipt is the evidence-only child of the revised playable that adds this README. The first command below resolves the receipt commit and tree. The delivery message also records both.

Before editing, the C04 archive built using the same preparation and tools/build_footwork.py reproduced 2,711,272 bytes and SHA-256 `5d84a0e2c5ad36e7e06c82f57fe6037f862644d14deae1a81cdcd58f9f99e8cb`. The earlier C05 build from `96bc8ea` delivered as `61dc6f7` is retained in history for the guard comparison. The owner link points to the corrected revision.

### Rebuild

Use Bash, Python 3.12, Node 24, Chromium with Playwright, FFmpeg and DejaVu Sans. Start on the experiment branch with a fresh scratch parent outside Git. The [archive helper](../../tests/miniature/refine/rebuild.sh) prepares the bundled Three files and passes VEILWARDS_SOURCE_COMMIT to the builder.

```bash
D=evidence/P-VIS-03-P04-C05
T=tests/miniature
U=$T/refine
git log -1 --diff-filter=A --format='%H %T' -- "$D/README.md"
repo=$PWD
work=$(mktemp -d)
bash "$U/rebuild.sh" "$work/candidate" 22cb9a47096cb6c167906fd55b4ab5f912b0a692
cmp "$work"/candidate/dist/*P04-C05*html artifacts/P-VIS-03-P04-C05/*html
cd "$work/candidate"
cp -R "$repo/$D" "$D"
```

### Reproduce the evidence

Use the [C04 preparation](https://github.com/dorgesilas/Veilwards/blob/77ec882588dbc585dc80ccce93c7410f789b4d19/evidence/P-VIS-03-P04-C04/README.md#reproduce-the-checks) for the [C10 replay](https://github.com/dorgesilas/Veilwards/blob/69f8eeb2be0d9fb455f4fd0916b14c037649ddc5/evidence/P-VIS-03-P03-C10/README.md) in sibling run. It supplies mixed10.html, six control outputs and recovery.jsonl. Extract the pinned C04 receipt in sibling c04e. Retain the C03, C04, mixed7 and disabled7 recovery comparison files from the C04 replay in dist, or recreate them as below. Use a clean checkout with dist/three for `bash tests/miniature/refine/engine.sh` separately. It records five engine logs in the parent and continues after the known scoped gameplay exceptions.

```bash
E=../c04e/evidence/P-VIS-03-P04-C04
cp ../run/dist/mixed10.html dist/
PYTHONPATH=tools python3 -B "$D/mixed.py"
host() { node "$T/healer/host.mjs" "$@"; }
for tag in P04-C03 mixed7; do
  host "$tag" "$T/articulation/replay.js"
done
echo 'combatFootwork=()=>{};' >dist/disabled.js
host P04-C04 dist/disabled.js "$T/articulation/replay.js"
mv dist/P04-C04-recovery dist/disabled7-recovery
host P04-C04 "$T/articulation/replay.js"
host P04-C05 "$U/directed.js"
for tag in P04-C05 mixed8; do
  host "$tag" "$D/neighbors.js"
done
bash "$U/matched.sh"
bash "$U/long.sh"
python3 "$D/measure.py"
python3 "$D/detail.py"
python3 "$D/spacing.py"
python3 "$D/open.py"
bash "$U/orders.sh"
host P04-C04 "$D/bearings.js" >"$D/P04-C04-bearings.jsonl"
python3 -B "$T/shared_motion/guards.py" mixed8 40 >"$D/mixed8-guards.txt"
bash "$D/recheck.sh" "$E"
python3 "$D/browser.py"
bash "$D/film.sh"
python3 "$D/cost.py"
python3 "$D/cost_table.py" >"$D/cost.md"
```

The C04 simulation references were reused across corrective runs. Logs prefixed with `before-` describe the earlier playable. The cost comparison ran both versions together again. The C05 matched, long, directed, command, departure, control, browser, cost and visual checks were repeated against the corrected source. Use the compressed streams to recompute tables without rebuilding or running a fight. [Warband](P04-C05-on.gz) · [Regiment](mixed8-on.gz) · [Warband without recruitment](P04-C05-solo.gz) · [Regiment without recruitment](mixed8-solo.gz)

**Owner review only.** No acceptance, freeze, production integration, gameplay push, enemy or mounted animation changes, CORE change, networking change, merge or release.
