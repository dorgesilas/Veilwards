# P-VIS-02-P05 · Infantry and Archer silhouette review

[Play and compare](../README.md) · [Motion](../P05-motion.mp4) · [Measurement ledger](results.txt) · [Integrity manifest](../SHA256SUMS)

**Delivered for owner artistic review.** Isolated Solo experiment, DEV-EFF-01 Tier 2. No acceptance, freeze, production integration or release. The owner’s concept sheet was unavailable. The written brief and the published C01 views supplied the visual control. The silhouette evaluation below is an artistic judgment. Dimensions and render counts are measured separately.

## Identity and recovery

| Object | Full Git identity |
|---|---|
| Authorized P04-C01 parent | `4a7a44c437ea44d4df45a3ca7c300e292cf6536c` |
| Parent src | `efe8eb9d94351e3d1b94b928d14de571df131ccc` |
| Parent artifact | `6b593c86bc513641fb3c98780c2ec29cf9f1bf80` |
| Parent evidence | `fc1b8ea53c1c7ba0cdb4ef63a3641b5b0b395ddb` |
| P03 anchor | `4a398b4b777f2db54e3079f93be7513d44497dea` |
| C03 rest anchor | `3202d7a576ce0d6fa010dfa39277f405505877fb` |
| P05 first checkpoint | `060471348c2aa5183be2d8af1f68031209389b6f` |
| Superseded first artifact | `271fede4c6632c94a7aff1dc6a66e9b9d71ae5d7` |
| P05 final implementation | `1e7342aee7bcb9b93daad144d49bd82304a6b1d9` |
| Final src | `002758049dd68fcf49f13e36503fee339f74b8df` |
| Unchanged engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| Final playable artifact | `86137db83e1f3dbaa8101bbca8c7150e06141133` |

Source branch `experiment/p-vis-02-p05`. The evidence commit is the direct child of the final artifact on `delivery/p-vis-02-p05`. Its exact SHA accompanies the owner handoff. At this revision run `git log -1 --format=%H -- verification/REPORT.md` to resolve it locally. [Scope and ancestry](provenance.log) · [Build and file list](build.log).

Protocol 438 / Wire v10. The first checkpoint was pushed before extended testing. A subsequent single-line change moved only the Vanguard crown’s two upper rings and summit after a measured terrain contact. Both earlier deliveries remain recoverable through Git.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| [HTML](../Veilwards_P-VIS-02-P05_Solo.html) | 2,526,660 | `72c9e955cae22fada4c85e9f7692bc35bb2f72de430444e0f356bf1cf1e5f8e7` |
| [ZIP](../Veilwards_P-VIS-02-P05_Solo.zip) | 683,267 | `15ca6604d3011a0b48dbd987e24871b566fb1a8da4ba74a74e621d26a780ce69` |

The prior HTML hash was `14477b4fb80811b376cede867a6a4522a8fe1b7ffd3b535ad15ce7a76a3cf79a`. Its [published control run](historical.json) matched the historical finish in P05 byte for byte in six PNGs covering front, side, rear, oblique, bare head and tactical lineups. The P05 controls also retain procedural, Soldier, Figurine, P03, P04, C01, sword carry, head, hem and footprint comparisons.

## Change ledger

All runtime edits are in `src/experiments/infantry/`. No production engine, navigation, occupancy, formation logic, simulation, damage, AI, transport, roster, ANIM-01, Campaign or release files changed.

| Paths | Responsibility |
|---|---|
| `p05/silhouette.part`, `infantry.part` | Horizontal limb transform, regenerated support, cap construction and per-style part selection |
| `p02/equipped.part` | Cached torso variants with unchanged hem, head, carry function and historical masks |
| `c02/pose.part` | Positive-X bow mitt calibration. Stable Vanguard and Lancer continue through their existing routes |
| `lab.part` | Finish switch, three-class inspection, camera and playable Training drills |
| `tools/build_infantry.py` | Pinned offline build, gate for ordinary Archer regiment members, local bow placement and startup |
| `tools/infantry_compact.cjs`, `tools/infantry_fit.cjs` | Additional P05 comparisons behind a flag. Historical checks remain selectable |
| `tools/infantry_review.cjs`, `tools/infantry_smoke.cjs` | Artifact selection, historical profile isolation and UI coverage |

No additional body family, helmet object, skinning, timer, texture or network entity. Hero-led and other archetypes keep their previous presentation. Regiment slot zero and Archer Backup continue on their original procedural paths. Neither leaders nor new enemies were remodeled.

## Legs and grounding

[Before and after](../Lower-body.png) · [Both legs](slender.json) · [Fit](fit.json) · [C01 fit](c01-fit.json)

The front view shows less mass below the tunic. The side view makes the shorter toe most apparent. One horizontal profile serves Vanguard, Lancer and Archer. In model coordinates X is width, Z depth and Y height.

| Dimension | C01 | P05 | Change |
|---|---:|---:|---:|
| Shaft width | 0.101003 | 0.078782 | −22% |
| Shaft depth | 0.112704 | 0.087909 | −22% |
| Boot width | 0.122843 | 0.093361 | −24% |
| Boot length | 0.165696 | 0.124272 | −25% |
| Forward toe | 0.104822 | 0.078617 | −25% |
| Boot height | 0.055097 | 0.055097 | 0 |
| Leg height | 0.307767 | 0.307767 | 0 |

Both sides passed exact per-record Y, paint attributes, index and pivot checks. The covered upper ring remains unchanged. Each leg retains 100 triangles and 16 unique support points. The transform corrects the normals and regenerates support from both boot rings in Float32. Across 731 pitches per side from −0.365 through +0.365 rad, the support error against all submitted positions was zero. Minimum old/new face-normal dot was above 0.99. The existing floor calculation handles shorter toe contact without a new lift. Maximum sampled root differences were 0.00511, 0.00549 and 0.00588 world units at 106%, 114% and 122%. Upright height is unchanged below the headwear.

The numeric sweep covered 46,080 gait, direction, phase and gesture combinations, including 2,880 shoulder overlap checks. Across 3,024 fit poses for the three classes, no leg overhang was measured. Maximum sole error was below 6.28e-9. Minimum sword and lance clearance was 0.02362 and 0.01042 world units respectively. The prior stride and its ordinary foot sliding remain. This work adds no planted-foot solver.

## Headwear

[Construction audit](caps.json) · [Ridge and melee measurements](spacing.json) · [122% ridge](../views/ridge-1.22.png)

The Vanguard crown now has straight sides and a short faceted closure. Its top moved from 0.523 to 0.600 in torso-local Y. Height above the 0.348 rim increased from 0.175 to 0.252 (+44%). Width remains 0.366. The original guard and rim positions, topology, 112 triangles, 273 records and 10,773 bytes remain. The round head remains separate and unscaled. All 31 tested head records fit under each metal cap. The sampled front guard gap was at least 0.0150 model units. Lancer uses the same brim geometry and resolved palette in both finishes.

The [first crown](first/caps.json) reached 0.653. [Two triangle contacts](first/spacing.json) with banner cloth appeared on the 122% ridge turn. The correction retained the broad rim, shortened only the new crown and left banners and formations alone. At 13 sampled times per scale, the corrected minimum vertical cloth gaps were 0.09823, 0.05250 and 0.00678 world units. Projected bounds still overlap from some viewing angles. Bounding-box screening followed by triangle tests found zero crown contacts with cloth or batched equipment in those frames. The 122% margin is small. This sample does not guarantee clearance on every map or camera angle.

The hood uses 168 indexed triangles, 360 records and 14,328 bytes merged into the same torso section. Broad loops wrap from the recessed face edge to a soft peak and down to the shoulders. The central face stayed visible in 317 frontal ray samples. Both new caps had closed welded edges, nonzero areas and outward-compatible face and vertex normals. The hood uses existing uniform main, dark and light bands. Exposed porcelain remains independent. [Showcase probes](kit.json) tracked the uniform from Archer gold to purple, the face to amber and the metal override to blue. Only the Vanguard uses the tall nasal profile. Forcing Nasal on other classes uses the historical cap. Brim and Off share cached parts across the classes. Restoring By class returns all three IDs. Allied colors and matte cloth were also exercised.

## Playable behavior and controls

[Independent live runs](live.json) · [Vulnerable targets](damage.json) · [Probe source](audit.cjs) · [Motion samples](movie.json)

The mixed Training drill spawns three normal regiments with two detachments each. The 24 ordinary members use the five rigid parts. The six leaders remain procedural. The three new controls bring up a lineup, a march or live fighting. The 50-figure Showcase defaults to Vanguard and Lancer. Select a pair containing Archer, or use 100 figures, to see the hood in that mode.

The procedural Archer already draws a curved bow, string and nocked arrow, with a quiver reserved for the Hero. Its other hand has no string lock. The new positive-X sleeve has a fixed presentation pose and the original equipment group is aligned to that mitt with a fixed 0.92-radian local yaw to keep the draw in front of the tunic. The other sleeve uses ordinary gait. The same draw signal drives the existing string, nocked arrow and tilt. There is no new off-hand animation or quiver. The projectile origin remains the existing simulation or visual station origin. It was never moved to the mesh. Neither the stable sword cue nor the lance carry routine runs for Archer.

The two independent browser pages used the same seed, scales, orders and tick counts. One ran equipped C01 with original Archers, the other P05. The probe hashed the time series of positions, health, timers, attacks, strikes, target coordinates, station assignments, heading, gait, draw, swing and individual arrow records. Packed game state was hashed at each checkpoint. Both sequences matched for all 2,073 ticks and all 78 checkpoints.

- **Live drills** covered 1,173 ticks, including idle, marching over terrain from 0 to 0.34, turning, normal volleys, recovery, an order 21 ticks into the engagement and restoration. Applying the existing Training damage control reduced imported models from 24 to 12. Healing restored 24. Default practice targets are invulnerable.
- **Damage check** covered another 900 ticks with target protection disabled through the Training control. At each scale all six targets went from 55 HP to 21.944444 after the first hits and reached zero in both profiles. Strike and arrow histories matched.
- **Attachments** were checked on 612 Archer submissions. Transforming the bow center using the submitted pooled mesh and the mitt using the actual arm instance gave a maximum gap below 2.34e-7 world units. The draw tilt matched on every sampled placement. Across 1,836 grounding comparisons the largest absolute error against the submitted ground plus the existing turn hop was below 3.50e-8. The logical and displayed positions matched across profiles. P03 inset remains limited to the original Infantry classes.

### Sword and movement

[Matrix controls](cycle.json) · [Ordinary motion](steps.json) · [Test source](sword.cjs)

The probe reads the submitted sword instance, removes the Soldier’s heading, normalizes the basis and compares all nine entries with the same tick rendered with only the cosmetic cue suppressed. The hand point comes independently from the arm instance. Gait, swing, heading, phase, feet, origins, actor state and serialized game state must match. The 1e-5 tolerance applies to each basis entry and socket separation.

Each scale has 60 frames each of standing, stride and turning replay, then 60 frames each of live melee and a move during melee with eight Vanguards. Across 900 paired frames and 3,420 paired submissions the largest attack-driven orientation difference was zero. The maximum deviation from the C03 local rest basis was below 3.85e-8. The socket gap stayed below 2.34e-7. Peak standing advances were 0.026698, 0.028713 and 0.030728 world units. All 15 groups returned to zero paired displacement. A separate 132-pair move, turn and stop comparison found lateral grip and tip spreads below 2.06e-7 in both finishes.

The [film](../P05-motion.mp4) uses actual live march, melee and ranged simulation from both finishes at 114%. It samples every third 60 Hz tick at 20 fps. The close-ups use the same camera on both sides. The 100 encoded frames decode over five seconds. These clips are deterministic simulation playback. They do not measure browser frame rate.

## Rendering and memory

[Paired counters](cost.json) · [Headwear cache](kit.json) · [Summary](results.txt)

Each scene used two warm-up pairs and eight measured pairs, alternating draw order inside the final Solo at 640 × 360 in headless Chromium with SwiftShader. Counts are visible scene totals including retained leaders. The instance column counts instanced submissions only. Ranges reflect changes across sampled ticks. Values run from C01 to P05.

| Scene | Calls | Triangles | Materials | Instances | Visible geometry bytes |
|---|---:|---:|---:|---:|---:|
| Mixed idle and march | 169 → 153 | 78,516 → 69,876 | 25 → 26 | 808 → 784 | 252,894 → 302,970 |
| Mixed volley | 218–232 → 202–216 | 98,100–98,300 → 89,460–89,660 | 31–32 → 32–33 | 874 → 850 | 416,622–417,774 → 478,794–479,946 |
| Dense march, 72 imports | 126 | 181,054 | 11 | 1,218 | 198,117 |
| Dense battle, 72 imports | 228–229 | 213,694 | 17 | 1,328 | 711,333–721,269 |
| Showcase 50 | 212 | 132,152 | 38 | 1,002 | 275,945 → 310,370 |
| Showcase 100 | 514 → 474 | 255,728 → 238,448 | 43 → 44 | 1,398 → 1,350 | 280,505 → 365,006 |

In three-regiment Training the figure batches rise from 10 to 15, one batch per rigid section of the additional Archer style. Geometry shared by those styles includes the four limbs. The new headwear adds no per-figure draw or material. Existing bow rendering still uses its original pools. The changed bow facing also changes the set of visible baked facing buffers. Mixed march trades 50,076 additional visible geometry bytes for 16 fewer calls and 8,640 fewer triangles. Timing medians including submission and synchronized readback are in the measurement ledger. Software rasterization and readback times do not predict physical GPU or phone performance.

**Historical failure retained.** The original [P04 versus C01 gallery assertion](C01-gallery.log) failed at 94,494 versus 108,977 Infantry bytes. Hero-led groups still use the historical pair of legs, adding 14,483 visible bytes when both sets appear. The C01 control still measures 108,977 in the 50-figure test. P05 shows 143,402 there because distinct Vanguard torsos coexist. The 100-figure scene reaches 181,382 with the hooded torso as well. These are independent inventory measurements. The original equality assertion remains failed.

The additional slender pair is 7,223 + 7,260 bytes. Startup retains 16 unique body geometries totaling 145,467 bytes before equipped torso variants. Visiting both finishes adds the original nasal and brim plus the 34,425-byte tall torso and 37,980-byte hooded torso. The shared body cache then remained at 20 geometries and 285,762 bytes across benchmark switches. The bare-head control added one 23,652-byte torso in the separate kit run. Repeated toggles reused prior IDs. These are attribute and index storage figures. Engine objects, painted weapon views, shader state, driver allocation and CPU record arrays are outside that cache count.

## Test ledger and remaining limits

The repository suites below ran on the first pushed P05 checkpoint. The only subsequent diff is the one-line crown calibration in the experimental part. The entire production engine and tests (tree `a17b6938fc5a14e78395271bfdf056bf01e0484f`) are identical between the two commits. The repository suites exercise those unchanged inputs. The experimental geometry checks, paired simulation, attachment, clearance, performance, browser smoke, launch and captures were run on the corrected source or final HTML. The original C01 views used for comparison are from the pinned artifact.

| Command or evidence | Outcome |
|---|---|
| [Standard commands](standard.sh) | [7 preparation tests](prepare.log), [147 animation checks](animation.json), [17 combined integration and occupancy tests](integration.log) passed |
| [python3 verify.py](verify.log) | 1,147 gameplay tests and 32 benchmark tests passed, zero skipped, exact Batch 1 numerical comparison passed |
| [node --test tests/visual-integration.browser.mjs](visual.log) | 6 passed, 1 failed, zero skipped. The existing rotateDevice dialog intercepted the 390 × 844 portrait Showcase tap at line 139. Portrait entry and cleanup remain unverified. |
| [Geometry commands](geometry.sh) | Historical refinement, standby, C01 support and fit plus the new support and fit sweeps passed |
| [UI smoke](standalone.json) | 38 events through model, carry, finish, headwear, scale, view and drill controls. No browser errors or external resources |
| [Landscape smoke](landscape.json) | Three emulated touch Showcase entry and exit cycles passed. The portrait test remains failed. |
| [Launch record](launch.jsonl) | Extracted HTML opened in Chromium through local HTTP, with a single local request, stable carry, 114% and 24 imports. Direct file navigation was blocked with ERR_BLOCKED_BY_ADMINISTRATOR. |
| [Source correspondence](provenance.log) | Two clean builds, extracted payload, preview, pinned GitHub HTML and ZIP readbacks matched. |

No physical GPU, physical touch device, mobile hardware or live multiplayer session was tested. Screen-space overlaps still occur in packed groups. Terrain checks are sampled. The owner should judge the crown, narrowed legs, hood and bow placement at the three scales.

## Reproduce the build and checks

Use the final source SHA in a clean checkout. The recorded environment used Python 3.12.14, Node 24.22.3, Three.js 0.180.0, playwright-core 1.62.1 and Debian Chromium 156.0.8078.79. The dedicated builder checks both Three.js files and the original model, kit and roundness digests. The ZIP contains a single HTML, timestamp 2026-12-14 00:00:00 and DEFLATE level 9. These are the commands from the source root with dependencies installed in the parent directory.

```sh
python3 tools/build_infantry.py ../node_modules/three/build
sha256sum dist/Veilwards_P-VIS-02-P05_Solo.html
node tools/infantry_compact.cjs --p05
node tools/infantry_fit.cjs --round --refined --compact --p05
node tools/infantry_smoke.cjs ../results
```

The browser probes use the existing Infantry review helper and instrument a copy in memory. Place copies of the verification scripts in a fresh sibling directory named `p5lab` with `views`, `log` and `frames` subdirectories. Keep the historical delivery at `../arc-delivery` for the independent control. For example, run the following commands from source.

```sh
node ../p5lab/caps.cjs
node ../p5lab/spacing.cjs
for mode in live damage kit cost; do node ../p5lab/audit.cjs "$mode"; done
node ../p5lab/sword.cjs cycle ../p5lab/log
node ../p5lab/stride.cjs steps ../p5lab/log
for mode in gallery historical movie; do node ../p5lab/media.cjs "$mode"; done
node ../p5lab/angles.cjs angles
```

The assembly and provenance scripts retain the original sibling paths and expect generated intermediate frames. Only the encoded clip and review stills are published. To audit this delivery directly, run `sha256sum -c SHA256SUMS` at its root and `python3 summarize.py` inside verification.
