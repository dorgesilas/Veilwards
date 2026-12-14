# P-VIS-02-P04-C01 · Owner review record

[Gallery and play instructions](../README.md) · [Normal-speed motion](../Vanguard-P04-C01.mp4) · [Detailed measurements](statistics.txt) · [File manifest](../SHA256SUMS)

**Delivered for owner artistic review.** No acceptance, freeze, production merge or release. The recovered checkpoint and Solo files are unchanged. This continuation completed verification and publication only. Two checks remain red and direct file launch was blocked. See the memory and browser sections below.

## Provenance

| Object | Git identity |
|---|---|
| Reviewed P04 source | `df417aaab03349b756581f787a5f34e7a728dc8d` |
| P04 src | `797c473ebcc275086b8077a9815b2adb19cf634a` |
| P04 artifact | `159c21355ae9dcd24f0bacb7822e274ddc86c33e` |
| P04 evidence | `901cb4a278ed3f0f1b5129c8c6370e54a75e66fb` |
| P03 reference | `4a398b4b777f2db54e3079f93be7513d44497dea` |
| C03 rest reference | `3202d7a576ce0d6fa010dfa39277f405505877fb` |
| C01 implementation on experiment/p-vis-02-p04-c01 | `4a7a44c437ea44d4df45a3ca7c300e292cf6536c` |
| C01 src | `efe8eb9d94351e3d1b94b928d14de571df131ccc` |
| Shared engine in both builds | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C01 artifact | `6b593c86bc513641fb3c98780c2ec29cf9f1bf80` |

The evidence is the direct child of the C01 artifact on `delivery/p-vis-02-p04-c01`. Its SHA is in the owner handoff. To resolve it from a delivery checkout use `git log -1 --format=%H -- verification/REPORT.md` at this revision.

Verified clean source, one commit above reviewed P04, nine files limited to experimental Infantry and tools. [Ancestry and byte comparisons](correspondence.log) and [clean build](rebuild.log) cover the retained source, detached rebuild, published downloads and extracted payload. Protocol 438 / Wire v10. P03 mesh and offsets, P04 helmet B and tunic, C03 carry function, hip pivots, controller, combat, navigation and network sources are unchanged. There is no extension to other classes, Hero, Captain, Warband, archers, enemies or Campaign. The compact leg selection is restricted to the equipped regiment styles. The additional hand gesture is gated to the compact Vanguard with stable carry.

| Solo file | Bytes | SHA-256 |
|---|---:|---|
| [HTML](../Veilwards_P-VIS-02-P04-C01_Solo.html) | 2,520,775 | `14477b4fb80811b376cede867a6a4522a8fe1b7ffd3b535ad15ce7a76a3cf79a` |
| [ZIP](../Veilwards_P-VIS-02-P04-C01_Solo.zip) | 681,623 | `3913fdbf8cb62b3edea4f4f6675c70dadfa2c53d4def9971a49358b9fc0e09bd` |

The P04 HTML from its own published artifact hashed to `12bc78e8bec9f25b4b5a447ccec46df09994432762cd0c7008d7a0f0ac484e01`. With the P04 finish selected inside C01, 50 of 51 matched captures were byte-identical. One pixel differed in Vanguard march. See [published control](history.json) and [individual comparisons](match.txt). Historical checks retain the P04 sole assumptions in their own profile. The new geometry has separate tests.

## Lower body and contact

[Both legs](compact.json) · [C01 fit](fit-c01.json) · [P04 fit](fit.json) · [Terrain and render review](review.json) · [Movement](steps.json)

Local mesh extents apply to both sides and both equipped classes. Values precede uniform scale.

| Dimension | P04 | C01 | Reduction |
|---|---:|---:|---:|
| Lower-leg width | 0.126253 | 0.101003 | 20% |
| Lower-leg depth | 0.139141 | 0.112704 | 19% |
| Boot width | 0.163791 | 0.122843 | 25% |
| Boot height | 0.069744 | 0.055097 | 21% |
| Boot fore-aft length | 0.240841 | 0.165696 | 31.2% |
| Forward toe extent | 0.163785 | 0.104822 | 36% |
| Leg height | 0.307767 | 0.307767 | 0% |

The upper ring and pivots are preserved. Each leg retains 100 indexed triangles, its paint roles and the original connections. Sixteen unique support points per side were regenerated from the transformed boot rings at Float32 precision. Against the submitted mesh, the lowest-point error was zero for 731 tested pitches per side. Shorter toes change the point that touches down as the leg pitches. The existing floor calculation now reads the selected geometry. The largest resulting vertical differences were 0.01149, 0.01236 and 0.01323 world units at 106%, 114% and 122%. No change to stride timing or horizontal stations.

- Across 46,080 pose combinations, Lancer pose outputs agreed except for floor height. All 2,880 sampled shoulder overlap checks retained a vertex inside the torso. The 2,016 fit poses had no measured leg overhang, sole error below 6.32e-9 and minimum sword and lance ground clearances of 0.02362 and 0.01042 world units. Both helmet fits contained all 31 sampled records. These are sampled overlap and clearance checks, not exhaustive collision tests.
- Seven terrain samples had maximum grounding error below 3.57e-8. In the move, turn and stop sequence, 1,008 stationary comparisons showed zero drift. There is still some sliding during walking in both versions. For 266 same-foot, near-straight full-stride comparisons four ticks apart, median horizontal movement of the grounded low point went from 0.04888 to 0.04793 world units. The maximum went from 0.13767 to 0.13554. This proxy includes sole roll. The animation has no planted-foot lock.

**Visual judgment.** In the [side view](../views/afterside1.14.png) the toe is shorter and the cuff follows the narrower calf more closely. The feet remain distinguishable in the [106% field view](../views/afterfield-walk1.06.png). No conspicuous new open seam stood out in the inspected views. The available reference was the written silhouette goal and reviewed P04 imagery. A separate figurine lineup image was unavailable during continuation.

## Vanguard motion

[Final matrices and matched controls](cycle.json) · [Probe](closure.cjs) · [Historical rest](stability.json) · [Historical measurements](measure.json) · [Isolated replay](solo.json) · [Live sequences](film.json)

The stable locomotion pose is built first. Only the positive swing signal drives a smoothstep weight. It adds up to 0.09 rad of torso lean, offsets the held arm pitch by up to −0.06 rad and moves the sleeve and socket forward together by up to 0.020 local units. No independent timer, pre-swing or new damage event. The old rotating stroke is still visible in the P04 comparison. In the video the compact cue reads as a small hand movement, easiest to see in profile.

For each scale, 60 consecutive ticks each covered standing, full stride, a scripted turn, live melee and a live move order at tick index 24. The first three replay a measured combat signal. Each live frame includes eight Vanguards. In a browser-only instrumented copy, the probe rendered the same tick twice, suppressing just the cosmetic cue for the control. It checked equal authoritative snapshots, actor state, heading, gait, phase, swing, origins and feet. It read the final submitted instance transform using `getMatrixAt`, removed heading by inverse Y rotation, extracted the normalized 3×3 basis and compared all nine components. The hand point was reconstructed independently from the submitted arm. All measured samples used instancing. Tolerance was 1e-5 per basis component and 1e-5 world units for socket error.

| Scale | Paired frames | Instance pairs | Peak standing advance | Final paired displacement |
|---|---:|---:|---:|---:|
| 106% | 300 | 1,140 | 0.026698 | 0 |
| 114% | 300 | 1,140 | 0.028713 | 0 |
| 122% | 300 | 1,140 | 0.030728 | 0 |

The largest attack-driven basis difference was **0**. Maximum deviation from the C03 local rest basis (YXZ Euler values 0, 0.18, 0.15) was below 3.85e-8. Maximum socket separation was below 2.34e-7 and lateral grip spread below 2.35e-7. All nonpositive swing samples matched the control exactly. The final displacement returned to zero in all 15 groups. Heading still turns the entire figure. The separate 132-pair ordinary locomotion run found lateral grip and tip ranges below 2.06e-7 on both finishes.

The [movie](../Vanguard-P04-C01.mp4) is H.264, 1340 × 610, 120 frames over six seconds. The isolated study hides the neighboring Lancer equally on both sides. The live section retains both detachments. [Encoding record](movie.log) and [assembly script](movie.py).

## State, rendering and memory

[Benchmark](bench.json) · [Statistics](statistics.txt) · [Comparison probe](compare.cjs) · [Mixed inventory](mixed.json) · [Cache transitions](cache.log)

The paired probes compared serialized game state, actor positions, stations, gait, facing and swing before and after changing the finish on one simulation tick. There were 132 movement, 18 [posed](poses.json), 80 film, 40 isolated and 84 benchmark pairs. Formation coordinates, colors, triangles, materials and instances agreed. Three additional mixed comparisons checked game snapshot, coordinates, palette and rendering counts. The existing controller and damage logic were left intact. These are deterministic comparisons on the tested scenes.

Chromium 156, ANGLE SwiftShader, 640 × 360, 72 imported figures. Four warm-up pairs followed by 24 measured pairs per scene, alternating draw order. Values below are medians in milliseconds, P04 → C01. Synchronized time includes readback. Software rendering varied considerably across individual frames. No physical GPU performance or speedup claim follows from these timings.

| Scene | Submit | Synchronized | Calls | Triangles | Materials | Instances |
|---|---:|---:|---:|---:|---:|---:|
| Idle | 3.25 → 2.80 | 177.95 → 183.15 | 126 | 181,054 | 11 | 1,218 |
| March | 2.95 → 3.25 | 193.10 → 187.05 | 126 | 181,054 | 11 | 1,218 |
| Battle | 4.75 → 4.45 | 193.95 → 198.40 | 229–303 → 228–301 | 213,694–214,846 | 17–18 | 1,328 |

All three had five Infantry batches and 61,029 visible Infantry geometry bytes in either finish. Total visible geometry was 198,117 bytes at idle and march. In combat P04 ranged from 721,269 to 742,293 bytes and C01 from 711,333 to 722,421. The stable orientation sometimes reused more facing geometry during combat, with zero to four fewer calls and up to 39,744 fewer visible bytes on paired frames.

**Unresolved equality assertion.** The original [gallery run](gallery.log) stopped after 48 completed pairs at the palette comparison. It expected identical visible Infantry geometry bytes and measured 94,494 → 108,977. That assertion remains failed. A separate inventory traced the entire 14,483-byte difference to two new leg geometries of 7,223 and 7,260 bytes. The candidate caches this additional pair at startup to keep historical styles available. In mixed Showcase the regiment uses the compact pair while Hero-led groups retain P04. Both sets are visible. The cost counts typed attributes and indices only, excluding object and driver overhead.

The separate palette, helmet override and matte comparisons each reproduced that exact difference. Calls stayed at 212, 212 and 448 respectively, with identical triangles, instances and materials. Eight alternating draws retained the same geometry IDs and 32 renderer geometries. Program count rose from 12 to 15 on warm-up and then remained steady. The short test found no accumulating geometry allocations. It does not establish a long-session memory bound.

## Verification and limitations

Recovered checks were retained against the same clean implementation. The [commands](standard.sh) used source tests directly. Browser records include the input digest, and [review.json](review.json) records the embedded clean commit and runtime. The interrupted gallery was supplemented by the independent inventory, historical comparison and final-matrix runs. No production test assertion was changed.

| Check | Result |
|---|---|
| [Preparation](prepare.log), [individual animation](animation.json), [integration and navigation](integration.log) | 7, 147 and 17 passed respectively |
| [Repository verification](verify.log) | 1,147 gameplay and 32 benchmark checks passed, Batch 1 numerical comparison passed |
| [Browser integration](visual.log) | 6 passed, 1 failed. At 390 × 844 the existing rotateDevice dialog intercepted the Showcase tap at tests/visual-integration.browser.mjs line 139. Portrait entry and cleanup remain unverified. |
| [Landscape](landscape.json) | Three emulated touch entry and exit cycles succeeded. This does not clear the portrait failure. |
| [Standalone smoke](standalone.json) | 33 UI events including historical modes, no recorded browser errors |
| [Extracted Solo](launch.jsonl) | Actual desktop Chromium launch over loopback HTTP succeeded with a single local request, stable carry, 114% and 16 imported figures. Direct file navigation failed with ERR_BLOCKED_BY_ADMINISTRATOR. |

No physical mobile device, hardware touch, hardware GPU or live multiplayer session was tested. Owner playtesting and artistic judgment remain outstanding.

## Reproduction

Check out the implementation above in a clean source directory. The recorded environment used Python 3.12.14, Node 24.22.3, Three.js 0.180.0, playwright-core 1.62.1 and Debian Chromium 156.0.8078.79. With dependencies in the parent directory, run from source.

```sh
python3 tools/build_infantry.py ../node_modules/three/build
sha256sum dist/Veilwards_P-VIS-02-P04-C01_Solo.html
node tools/infantry_compact.cjs
node tools/infantry_fit.cjs --round --refined --compact
```

To repeat the instrumented checks, place a copy of this verification directory at `../a1` beside the source checkout. Use a fresh output directory for each probe. The scripts inspect an in-memory copy of the built HTML. They do not alter the shipped file.

```sh
node ../a1/closure.cjs cycle ../results/cycle
node ../a1/closure.cjs mixed ../results/mixed
node ../a1/cache.cjs cache ../results/cache
node ../a1/compare.cjs bench ../results/bench
```

To audit the delivered evidence without rebuilding, run `sha256sum -c SHA256SUMS` at the delivery root and `python3 analyze.py` inside verification. The retained working scripts for historical comparison, launch, montage and video assembly refer to the original sibling worktrees and intermediate frame directories. The delivery includes the paired stills, finished video and measurements. Raw intermediate movie frames are excluded.
