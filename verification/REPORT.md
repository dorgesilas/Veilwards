# Veilwards · P-VIS-02-P07-P01-C03

**Tier 2 isolated candidate for owner review. P07-P01 remains open.** [Build, exact revisions and hashes](BUILD.md) · [Frame and scale viewer](../compare.html) · [Training screenshot](../views/desktop.png) · [Touch layout](../views/touch.png)

## 1 · Captain arrival — visual snap remains open

The leader now uses the same movement rule as a Soldier while keeping the leader's own station. There is measurable improvement in when gait ends. Some individual steps are larger, and the constrained browser cannot establish perceptual smoothness. Please judge repeated short orders, direction changes and a normal stop on the target device.

### What moved at the old proportions

For Wren's two-tile straight move at 60 Hz, the route ended at tick 119. The world root moved .00306 units on that step. Carry left .01754 units to travel to station. The banner anchor moved .02060 in that interval. Its position relative to Wren changed by .01754. Wren's heading stayed straight, with no hop or strike. On tick 120, C02 had already dropped to .867 gait while the adjacent member still had 1.0. Wren's right sole moved .00679 for .00275 of root travel.

The four transient tests below held Wren at 115% and the same root and attack state. They substituted input values or ordinary equipped parts without moving a gameplay slot. The body test retained the Captain mount convention. The stance exchange used the nearby member's gait and local phase together.

| C02 tick 120 | Captain profile | Ordinary Archer parts |
|---|---:|---:|
| C02 leader motion | .006785 | .006785 |
| Neighbor motion inputs | .001854 | .001854 |

The body hash changed from −1077522940 to −2089541573. With motion fixed, changing geometry left sole travel unchanged. This locates one visible discontinuity in the pose inputs. The member remains in a different station and slows later. Borrowing that member's stride permanently would make the Captain walk according to someone else's travel. Relative movement of the banner and adjacent figures also remains visible. The experiment does not establish a single cause for every snap.

### Change and remaining differences

The experimental builder samples the friendly leader immediately after the existing carry and offset update. Its presentation record belongs to the occupation group. It measures horizontal movement of squad plus hero offset, excluding attack lunge, slope and turn hop. March uses the member dead band, max(.002, .14 × dt). Recovery uses .14 × dt and advances phase even under the walking threshold. Local phase advances by 17 radians per unit. The shared stepOccupationGait function raises gait by 10 per second and releases it by 8 per second. The separate Captain stride map, anchor-phase correction and residual balance are gone.

Group creation, squad replacement, backwards time, a gap over .25 seconds or a displacement of at least one unit reseed the stride. Duplicate draws at the same time do not add steps. The leader keeps body heading, formation offset, turn hop, attack lunge, class cues and the existing standard bearer. No changes to follower allocation, combat, collision, pathing, banner or camera were made to disguise the event.

| Role | Route ends | C02 gait zero | C03 gait zero and station centered | C02 peak sole step | C03 at 100 / 115 | C03 at 85 / 125 |
|---|---:|---:|---:|---:|---:|---:|
| Bran | 125 | 133 | 135 | .00868 | .00969 | .01033 |
| Kael | 120 | 128 | 131 | .00932 | .00938 | .01001 |
| Wren | 119 | 127 | 129 | .00679 | .00952 | .01015 |
| Bran in Knight gear | 125 | 133 | 135 | .01040 | .00969 | .01033 |
| Mira | 120 | 128 | 131 | .00529 | .00938 | .01001 |

All distances are world units per displayed step. The table spans the route end through recovery into idle. Station centered refers to the individual hero offset. The formation can still be recovering. Settled root travel was zero for the last five samples. The largest exact route-end sole step at 60 Hz **increased** from .00487 to .00527. The largest step anywhere in recovery decreased, chiefly because of the Knight study.

| Same proportions | C02 recovery peak | C03 recovery peak | C03 peak at tactical zoom | Largest root step in either | Largest banner step in either |
|---|---:|---:|---:|---:|---:|
| 60 Hz | .01040 | .00969 | .31 px | .00331 | .02311 |
| 30 Hz | .02052 | .01764 | .57 px | .00759 | .02795 |
| Uneven display | .03050 | .02792 | .90 px | .00911 | .02795 |

Tactical projections use a 549 × 460 drawing buffer. A sole sample is one authored low vertex on each foot. These values measure motion, not an estimate of perceived jerk. Wren at ticks 119–129 and the uneven step at tick 131 are annotated in the viewer. The latter covers three simulation ticks in a single 50 ms step. Stills show the original game rendering. The player loops a short interval, so the restart is outside the event. [Tick data](log/trace.csv) · [Recovery peaks](log/peaks.csv) · [Worst event and final checks](log/final.txt)

The final per-frame recheck covered 764 display samples against C02. Root, pose and gait repeated the earlier C03 measurements. Banner matrices and cloth vertices matched C02 frame for frame. In the worst uneven interval, ticks 128–131, the matching roots traveled .00696 while the banner anchor stayed still. The Knight study was the C02 maximum, gait .333. Bran was at the C03 maximum, gait .600. The step includes three simulation ticks and occurs after the route has ended.

**Normal browser input.** A right click sent Wren from z=6 to z=8 in the standard Training loop. The earlier C02 recording and this C03 recording each returned 38 displayed frames, with the order completing at sample 31, counting from zero. In C03 the station traveled .00943 at arrival and the banner traveled .01620. On the next two frames the banner was stationary while the station moved .00604 and .00073. Gait went 1 → .52 → .04 → 0. The zero occurred one displayed update after centering at this low cadence. This differs from the aligned 60 Hz stops.

[Watch the browser comparison](../views/live-pair.mp4) · [Frame intervals and positions](log/live-c03.json) · [Live measurements](log/stats.txt) · [Viewer check](log/viewer.log)

The live pair compares each build's defaults. It replays each image for .06 s, the engine's update cap. Actual median wall intervals were 1.717 s for the prior C02 recording and 4.500 s under load for C03. The timings came from separate sessions and include capture overhead. Use the synchronized viewer at 100 / 115 for a motion-only comparison.

## 2 · Proportional hierarchy — ready for tuning

All percentages refer to the accepted C05 anatomical unit. Defaults of 85% and 125% make the Captain 47.1% larger by anatomical scale. Light, Standard and Heavy still have distinct proportions. Each role has its own 1-point slider. Soldier limits are 70–100% and Captain limits are 100–130%. Regiments stay at 100%. Equipment retains the accepted 1.10 base with one additional 1.05 for Captains. Against standard C05 gear, defaults are .85 and 1.3125. Reset restores both defaults.

| Soldier / Captain | Tactical | Wren close |
|---|---|---|
| 85 / 125 | [Default](../views/field-default.png) | [Default](../views/wren-default.png) |
| 70 / 100 | [Minimum](../views/field-minimum.png) | [Minimum](../views/wren-minimum.png) |
| 70 / 130 | [Strongest contrast](../views/field-contrast.png) | [Strongest contrast](../views/wren-contrast.png) |
| 100 / 130 | [Maximum](../views/field-maximum.png) | [Maximum](../views/wren-maximum.png) |
| 100 / 100 | [Equal](../views/field-equal.png) | [Equal](../views/wren-equal.png) |

At 100 / 130 there is little screen space between Wren's bow and the front-right Archer's bow. At 70 / 130 the [Knight shield](../views/study-contrast.png) masks some of the adjacent figure from the front. [Kael's lance](../views/kael-contrast.png) and the banner pole can line up with other shafts. In [Battle](../views/battle.png), targets overlap the front rank in projection. The cloth stayed above the heads in the sampled tactical views. The close camera crops the top of some standards. These are perspective observations, with no continuous mesh-intersection guarantee. No spacing, hitbox or range compensation was introduced.

Across 504 figure submissions at idle, on the move and during combat, changing scales held the state snapshot, slot order and shared geometry IDs fixed. The sweep measured maximum grip error 2.36 × 10⁻⁷ or less, minimum equipment clearance .00391 and maximum grounded-sole error below 10⁻⁸ after hop compensation. This covers sampled mounts including bow and string, sword, shield, lance and staff. Boots and weapons on steps or uneven ground still need visual judgment. A terrain route sampled ground elevations 0 to .34.

## 3 · C02 appearance and combat — preserved in checks

- Forty controlled ordinary body comparisons across two poses matched C05 geometry, local matrices, compact boots and props. Captains retained their profile and boots. Four hooded Archer followers, each with bow and string, were present throughout the 71 Archer, 25 Battle and five initial drill samples. [Parity](log/parity.log)
- All 57 paired profile cases passed with 203 Captain and 1,145 other submissions. Coverage included profile fallback, same-faction instances, tint and flash, frozen Regiments, Archer Backup, Lone Hero, historical finish fixtures and resource expiration. Two mixed cycles compared 30 Regiment figures directly to C05 through combat, clear, march and Hold. At idle 55 figures occupied 275 distinct section slots. [Profile](log/profile.txt) · [Mixed](log/mixed.log)
- At 100 / 115, 2,669 samples over 13 scenarios matched C02 authoritative state, strikes, events, positions, displayed leader roots, heading, offsets, nearby Soldier poses, banner anchors and cloth vertices. Scenarios included consecutive short orders, long and diagonal travel, reversal, Hold, a second order mid-recovery, pursuit, healing and terrain. Pursuit reached a .10988 lunge and the reversal reached a .12985 hop. Gait, phase and resulting pose changes are intentional. At the new defaults, maximum contrast and equal sizes, an additional 1,480 samples retained the same movement inputs and gameplay results. [Scenarios](log/measure.txt) · [Trace provenance](BUILD.md)
- ANIM-01 passed 147 checks, the lane and spear probes passed, the Archer probe covered 1,001 aim and 1,124 offset samples and all 13 focused gameplay tests passed. The shared engine hash is unchanged. [Animation](log/animation.log) · [Lanes](log/lanes.log) · [Spear](log/spear.log) · [Archer](log/archer.log) · [Gameplay](log/game.log)

## 4 · Training cleanup — passed desktop and emulated touch

Training starts equipped with class headwear, compact formation, the stable sword pose and Warband anchoring. The current identifier, two sliders, percentage readouts and reset replace the historical selectors. Captains, Profiles, Battle and Regiments remain. The fourth group in Captains and Battle is a visual study on Bran. Profiles shows Light, Standard and Heavy on the same class. Terrain march, inspection cameras, render counters, spawn, enemies, clear, damage, heal and regular gameplay controls remain. Historical Showcase and pinned builds stay separate from active Training.

Desktop 1280 × 760 and emulated touch 844 × 390 passed panel width and scrolling, control absence, slider input, readouts, camera changes, drill replacements, target count, terrain, clearing, Archer placement and reset. On narrow screens scroll below the recording controls to see the sliders. The touch tap changed the follower value from 85 to 75. Both layouts retained 83 / 127 across drills and a new spawn. Immediate changes retained the original occupation groups and packed gameplay state. [UI log](log/smoke.log) · [Detailed events](log/standalone.json)

## Rendering and preparation

The table shows medians from three measured pairs per phase after warm-up. C02 and C03 have the same median counts on desktop and emulated mobile. Side-by-side frames used 723 × 600 and 543 × 390 drawing buffers.

| Field | Calls | Shadow calls | Triangles | Shadow triangles | Active batches | Materials | Geometry bytes |
|---|---:|---:|---:|---:|---:|---:|---:|
| Mixed combat | 250 | 43 | 101,478 | 38,280 | 75 | 35 | 595,403 |
| Mixed movement | 206 | 37 | 88,294 | 32,536 | 67 | 27 | 430,091 |
| Regiment combat | 190 | 20 | 102,540 | 39,176 | 38 | 27 | 405,555 |
| Regiment movement | 124 | 14 | 76,300 | 27,720 | 32 | 20 | 275,235 |

The preparation probe stopped after the scene was populated and before GPU submission. It alternated build order for 200 paired samples. Forty observations per phase remained after warm-up. State, banner count, transforms and cloth data matched. Values below are median / p90 milliseconds. The piece loop includes more work than just the Captain pose.

| Field | Whole preparation C02 | Whole preparation C03 | Piece loop C02 | Piece loop C03 |
|---|---:|---:|---:|---:|
| Mixed combat | 38.50 / 115.0 | 35.15 / 89.7 | 8.35 / 53.3 | 6.10 / 36.1 |
| Mixed movement | 20.75 / 91.9 | 24.35 / 103.8 | 2.40 / 23.3 | 5.80 / 21.6 |
| Regiment combat | 32.95 / 95.2 | 19.30 / 55.8 | 4.30 / 51.0 | 5.50 / 25.3 |
| Regiment movement | 19.30 / 96.1 | 17.20 / 74.4 | 2.00 / 16.7 | 1.80 / 13.8 |

Mixed movement was slower by 3.60 ms at the median. Variation was substantial even in the frozen Regiment control. Controller medians were .20 ms mixed and .10 ms Regiment for both builds. Hardware preparation cost is unresolved.

Software WebGL ran concurrently with other verification. Median synchronized draws took 3.03–5.56 seconds across the C03 samples. These are readback timings under contention. They cannot predict hardware FPS. Instancing and selective shadows remain in use. No physical phone, real GPU, network or WAN validation was performed. The existing terrain, preparation variance and future enemy presentation work remain separate. No Captain artwork pass, combat redesign, enemy or Lone Hero modernization, campaign HUD work, production merge or release is included.

[Render samples](log/performance.txt) · [Preparation](log/cpu.txt) · [Artifact verification](log/artifact.log)
