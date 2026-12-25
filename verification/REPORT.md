# P-VIS-02 · P07-P03-P01-C01

**Owner review pending.** C01 simplifies the mounted family and makes Training usable in portrait. The six mounted figures remain a local review fixture. Native Knight detachments still have five foot members.

[Standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/4604fb64c113b4de894e4ba23b9333576254e940/Veilwards_P-VIS-02-P07-P03-P01-C01_Mounted_Knight_Solo.html) · [Offline gallery and Training ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/4604fb64c113b4de894e4ba23b9333576254e940/Veilwards_P-VIS-02-P07-P03-P01-C01_Mounted_Knight_review.zip) · [GitHub fallback](https://github.com/dorgesilas/Veilwards/tree/4604fb64c113b4de894e4ba23b9333576254e940) · [Review controls](guide.txt)

Extract the ZIP, open review.html and choose Art comparison or Portrait controls. The gallery has 27 pairs of images and 29 interface views. Select an image for its original size. In Training, swipe the lower region vertically, scroll the roster horizontally and use **Hide controls** and **Controls** at the divider to expand and restore the field.

![Paired comparison](art.png)

## Provenance and scope

Tier 3 focused visual and responsive UI work under AGENTS and DEV-EFF-01. The [pinned folder](https://github.com/dorgesilas/Veilwards/tree/21c98a4326f0f62a7afecb5f9a59abe04f632e17/scrolls/P-VIS-02/P07-P03-P01-C01) contains only IMPLEMENTATION.md. The repository README at the same revision and that implementation brief were used. The Stage 2 and Management documents at 4324bf79e519570fbb73bc6d5457e46386475590 continue to govern the fixture.

- P01 checkpoint f141ff1e23ca228b6e358ccc139e7a8e19a483d8, src e5758cd447af0f2a89d165f109b57ba7f712f0cf, evidence 36d62da3769ebdcfbfaefb7c308fdb1482dbdac6, artifact 428e0f7c2b8afe2a15a8914a3e595c642207747c. The starting tree was clean and the downloaded P01 HTML matched cb76ee72c614b774e1e8d86f02520cb05abaf44a641b49648cf336c837d57dbb.
- C02 599dfb95df4176e5a1529eaa05e3831b18d1af09 and the accepted C05 Regiment work remain in place. Neither the C02 sword correction nor Mira's cuffs were edited.
- Independent source branch experiment/p-vis-02-p07-p03-p01-c01-mounted-knight. [CAP-51 art](https://github.com/dorgesilas/Veilwards/commit/eb31efd36018fdb71b432f691305fce2466922d7), [portrait UI](https://github.com/dorgesilas/Veilwards/commit/113da91396bc31b2ff907b7901efc2c3640821f5) and [final guard and tail fit](https://github.com/dorgesilas/Veilwards/commit/c7eaf6883bcf5b66f2cb415ef811c2529fdd85e9) are individually reviewable.
- Final source c7eaf6883bcf5b66f2cb415ef811c2529fdd85e9, src 11c249e9ffc88302097df0ead8f0eb79b21357b0. Both source revisions have engine 637ba67b4e661681a80891a4956c9a92c4e7f53a, Protocol 438 and Wire v10. No production build, freeze, release or CORE mapping. Artifact 4604fb64c113b4de894e4ba23b9333576254e940 is separate from the source. The containing commit on delivery/p-vis-02-p07-p03-p01-c01-mounted-knight pins this report and evidence.

## CAP-51 observations

The compact chestnut silhouette now uses a single steel breastplate, a plain sloped forehead plate, untrimmed teal saddlecloth, fewer body rings, pointed ears and a broad mane and tail. The horse has no eyes, rivets, decorated muzzle bands or medallion. Tapered leg links still meet the four original hoof contacts. The heavy rider retains a slit visor, crest, shoulder mass and broad sword. The archer retains an open helmet, featureless face, lighter armor, plain bow, string and quiver. Trim, tiny stirrup bars, loose arrow tips and the pommel ornament were removed. Shorter segmented forms replace the old trim-heavy equipment. The rein and bow links still use the original sockets. The original instanced material, team mask, tint, flash and shadow rules remain. The seated body and weapon poses come from the unchanged mounted.part.

The gallery uses the same harness, view parameters and sample ticks on P01 and C01. Bright views substitute light terrain colors in memory. The tactical and study views retain 80% followers, 130% Captains and 100% Regiment figures. The healer is the established Warband/study figure. The direct and embedded phone views used untouched HTML. The other phone views used the event probe described below.

| Measured sample in tiles | P01 width × depth × height | C01 width × depth × height |
|---|---|---|
| Horse only, idle | .238 × .645 × .529 | .233 × .637 × .529 |
| Detachment, idle | .876 × .916 × .741 | .872 × .909 × .741 |
| Walk | .882 × .936 × .753 | .877 × .924 × .753 |
| Trot | .882 × .938 × .754 | .878 × .926 × .754 |
| Melee sequence | .888 × 1.019 × .771 | .884 × 1.013 × .771 |
| Backup sequence | .888 × 1.020 × .768 | .884 × 1.014 × .768 |

These are unions of sampled submitted vertices, including equipment, excluding pole and contact shade. The first simplification added about .003 tile at the tail. The last art commit tucked it back and reduced guard thickness. No measured detachment envelope grew in overall width or depth. The leftmost guard edge differs by less than .0001 tile from the original due to faceting. Model scale .83, front stations (±.256, .093), rear (0, −.178) and paired pitch 1 remain unchanged. Visual depth still exceeds the legacy foot body reference. The fixture does not acquire a route around props.

[Pose comparison](audit.cjs) runs the P01 test windows against both builds. All measured non-geometry motion and attachment records match, including sampled stance bits and phases, speed, arrival, marker displacement, contact, restoration, attack and release. See [P01](log/p01-poses.json) and [C01](log/c01-poses.json). The normal center minima are .373 within and .488 between detachments. The smallest restoration separation is .311 and the minimum normalized barrel ellipse distance is 1.051. A value above 1 separates the proxy barrels. That does not guarantee clearance of every extremity. Backup retains slot 2 through [0,1,2] → [0,2] → [2]. No ghost slots remained after reset/clear. Same-time matrices, geometry IDs and capacities stayed stable.

Steady walk and trot stance drift remained below .00001 per tick. The original maximum pivot slip of .0451 and arrival drift of .0347 remain at 60 Hz. Hoof origins ranged from rounding noise to .06474 above sampled ground. Sloped hoof edges can still intersect the grade. Contact shade offset .00498, peak first-pole step .03893. Hilt, seated root, bow and sampled arrow origin residuals were zero, with string residual under .000001. Four local releases were observed in the paired Backup window. No gameplay projectile or new visual agent was added.

## Portrait and UI handoff

![Phone controls](phone.png)

The Solo assembler suppresses the rotation gate, keeps Settings open when folding and loads portrait.part and portrait.css. It leaves the original fullscreen request, orientation lock, unlock and desktop cursor confinement paths in place. A tall Training viewport moves the existing controls into a single scrolling section with DOM anchors for landscape restoration. It keeps the actual bar and live HP values at the top. Training and mounted review keep separate scroll positions. The small panel fold and the field expansion control are independent. Actual visual viewport dimensions and CSS safe-area insets size the stage. Both canvas elements have the same rect. Layout changes cancel outstanding gestures, invalidate the native playable view and update projection without resetting the camera.

The menu uses native pan-y and contained overscroll. Roster scrolling uses pan-x. The battlefield retains its native capture and gesture code. Capture listeners reject mixed contacts and releases outside the field. Touch lists also identify menu fingers after the browser takes over scrolling. A UI-origin pointer cannot become a world gesture by crossing the boundary. The code does not replace commands or synthesize a second roster. A UI department port should move the anchors and styles into the common HUD lifecycle, replace the orientation gate at its source, review focus and virtual-cursor behavior in other modes and verify mobile browsers and safe areas on hardware. The split applies to tall Training windows. This work does not port campaign, multiplayer or showcase layouts.

| Emulated viewport | Battlefield height open | Controls height | Expanded |
|---|---:|---:|---:|
| 320 × 480 | 288 | 192 | 480 |
| 360 × 640 | 384 | 256 | 640 |
| 390 × 844 | 506 | 338 | 844 |
| 412 × 915 | 549 | 366 | 915 |
| 768 × 1024 | 614 | 410 | 1024 |
| 390 × 844 with 23/13 top/bottom and 4 per side | 485 | 323 | 808 |

The inset case starts both canvases at (4,23), width 382. The menu begins at y=508. The phone landscape control at 844 × 390 restores the original 543 × 390 canvas beside the tools. The desktop control at 1280 × 720 has a 979 × 720 canvas. Under DPR 2 the engine uses its original 1.6 cap. At 390 × 506 the GPU buffer is 624 × 809 and FX 624 × 810, reflecting floor versus nearest-pixel rounding with identical CSS bounds and projection. No page overflow appeared.

### Checks and limitations

- [Touch probe](log/final-mobile.log) used Chromium CDP touch sequences on the assembled HTML, with frame timing controlled in memory and a readout of native variables. No mouse substitution or scrollTop assignment drove the swipes. It tested both scroll boundaries, slider movement, checkbox, select value changes, buttons, roster swipe and selection, four paired Regiment cards with eight live halves, cross-divider swipes, both orders of mixed contacts, native pan, pinch/twist, pointer cancel, explicit capture loss, resizing and collapsing with a finger down. The lower region returned to scroll offset 1989 after collapse. Menu swipes preserved selection, camera, order lengths and armed state.
- The same test projected tile (9,9) and picked it again on each layout. The armed mounted tap on (10,9) yielded local destination (1,2). Native placement on the expanded field created a real foot pair at (10,9) and (11,9). Pause/resume, Settings through fold/reopen, Graphics and Done, Training Exit, reset and return from the main menu worked. The select test used Playwright selectOption. OS pickers and keyboard behavior were not tested on hardware.
- [Insets and landscape](log/safe.log) used CDP safe-area override, a simulated browser height change, an expanded-field tap on (10,9), then real touch pan and pinch in phone landscape. [Fullscreen](log/final-fullscreen.log) used the browser's user-initiated fullscreen and exit, then mocks for successful and rejected landscape locks and a rejected fullscreen request. The lock test recorded a single request per entry and unlock on exit. Windowed automatic edge-pan was off and fullscreen automatic edge-pan was on. Physical rotation, OS back, hardware lock support and cursor trapping were not verified on a device.
- [Uninstrumented phone run](log/device.log) served final Solo bytes directly at 360 × 640 and within a 412 × 915 iframe. Both cases opened, armed, expanded, accepted a battlefield tap, restored and exited with the normal frame loop. The initial safe-area command was unsupported and the dedicated inset run above used the correct override. [Desktop differential](log/desktop.log) matched P01 selection, middle-button pan, Shift/right order, box drag, preview goal and camera restore. Captures and probes are software-browser evidence.
- [Native controls](log/final-native.log) compare ten traces covering 2,853 serialized rows to C02, including 350 foot Knight and 665 Regiment rows. Matching state hashes and transforms preserve the accepted infantry and Captain work. The spear, archer, lane and palette checks remain in log/. Twelve native packed-state and property samples matched P01 with the fixture active during recruitment, Backup, Training damage, healing and combat. HP 164 → 56.99 → 164 and member count 5 → 2 → 5 were native. The preview never writes those fields. The engine comparison and unchanged mounted.part cover unchanged movement, attack, selection authority, capture, networking, collision, targeting and persistence paths. This is focused Solo verification. No WAN or new authoritative three-member behavior was tested.

## Matched geometry and timing

The [raw frame records](log/perf.json) compare the P01 and C01 standalone renderers with seed 438 and identical camera, ticks and workloads. Isolated scenes contain three or six mounts. Mixed adds six with Backup using attack cues over eight native fighting squads. The crowd adds 48 moving mounts over 18 moving squads. These are additive stress fixtures. Equal-count comparisons use the same number and roles of figures on both builds. The gallery is separate from the benchmark.

The pair uses 41.2% fewer triangles, 55.0% fewer visible geometry bytes and 58.6% fewer shadow triangles. The additive crowd uses 33.1% fewer triangles. Calls, active batches, materials and instance capacities match in each workload.

| Build / scene | Calls | Tris | Batches | Materials | Geometry B | Capacity B | Shadow calls | Shadow tris | Update ms | Submit ms | Sync ms | Shadow ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P01 one | 31 | 23980 | 18 | 9 | 233010 | 134400 | 8 | 6258 | 0.925 | 5.8 | 223.9 | 2.25 |
| C01 one | 31 | 16210 | 18 | 9 | 104694 | 134400 | 8 | 2592 | 0.2 | 3.25 | 149.35 | 0.4 |
| P01 pair | 33 | 37700 | 18 | 9 | 233466 | 134400 | 8 | 12516 | 0.275 | 3.25 | 236.3 | 0.45 |
| C01 pair | 33 | 22160 | 18 | 9 | 105150 | 134400 | 8 | 5184 | 1.175 | 10.85 | 185.05 | 0.5 |
| P01 mixed | 250 | 130436 | 53 | 30 | 705723 | 201088 | 36 | 51696 | 1.05 | 7.75 | 260.75 | 1.1 |
| C01 mixed | 250 | 114944 | 53 | 30 | 532785 | 201088 | 36 | 44420 | 0.675 | 9.6 | 205.05 | 1 |
| P01 crowd | 116 | 374414 | 27 | 11 | 402717 | 202264 | 12 | 157816 | 1.325 | 9.85 | 606.25 | 0.45 |
| C01 crowd | 116 | 250478 | 27 | 11 | 229779 | 202264 | 12 | 99608 | 1.55 | 14.1 | 917.3 | 0.65 |

The repeat run showed a lower synchronized median for the single, pair and mixed scenes. The crowded median rose from 606 to 917 ms. Pair submission also rose from 3.25 to 10.85 ms. Geometry reduction is consistent, but timing is not. The crowded case remains a device profiling priority.

Medians of four samples after two warmups at an 844 × 390 viewport and 543 × 390 drawing area. Update averages two native ticks including preview update and intervening preparation. Submit includes rendering and setup. Sync adds a blocking pixel read. Shadow time is the CPU span of the shadow submission. Geometry counts unique visible attribute and index bytes. Capacity counts visible instance arrays. Neither is total GPU memory. [Concurrent run](log/concurrent-perf.json) timings were noisy under other browser loads. The table uses a separate run without competing browser tests. Neither measures physical phone FPS. In the separate pose probe, 48 riders took .749 ms on P01 and .928 ms on C01 per step at the median of six 60-frame batches, or .0156 and .0193 ms per rider. That measurement excludes flags and rendering, ran under load, and the pose code itself is identical. No speedup claim follows from these timings.

## Files and reproduction

- Standalone SHA-256 81c6787198281a75e6d44492e296de65d24c7ff7ee762ef465c8f0584a725225
- Review ZIP SHA-256 30a3439110cb985b807e45c8ca829da3f4c79abd495186ec29c31788fa80b4de
- [Source and detached build](log/source.log) · [Retrieved files and gallery](log/download.log) · [Retrieved loopback](log/live.log) · [Assertions](log/verify.log)

The clean source build, detached build, retrieved standalone and extracted Solo matched. Both immutable artifacts were retrieved through Git. The external-request-blocked loopback test used the extracted Solo. The gallery test decoded all 83 images and checked both launch links, keyboard navigation and narrow viewport width. Local file-URL policies vary.

Use sibling directories Veilwards and fix. Place this verification directory under fix. Install three@0.180.0 and playwright-core@1.66.1 in the parent, plus Python with Pillow and /usr/bin/chromium. Save the P01 Solo from 428e0f7c2b8afe2a15a8914a3e595c642207747c at fix/base.html. Extract traces.tar.gz from C02 evidence 7b54110d080709050b2b2e5db6b65bd2b232aea9 under closure/out for log/c02-*.jsonl. From the clean source commit run

```sh
git rev-parse HEAD HEAD:src HEAD:src/engine
git diff --exit-code f141ff1 HEAD -- src/engine src/experiments/infantry/mounted.part
python3 tools/build_infantry.py ../node_modules/three/build
v=../fix/verification
mkdir -p ../fix/views ../fix/screens ../fix/delivery
cp dist/*C01_Mounted*html ../fix/delivery/
bash "$v/native.sh"
node "$v/audit.cjs"
node "$v/audit.cjs" perf
node "$v/review.cjs" normal base > "$v/log/before.log"
node "$v/review.cjs" bright base >> "$v/log/before.log"
node "$v/review.cjs" > "$v/log/final-views.log"
node "$v/review.cjs" bright >> "$v/log/final-views.log"
node "$v/mobile.cjs"
node "$v/mobile.cjs" dist/*C01_Mounted*html fullscreen
node "$v/mobile.cjs" dist/*C01_Mounted*html safe
node "$v/device.cjs" ../fix/delivery/*html
node "$v/desktop.cjs" ../fix/delivery/*html
python3 "$v/verify.py"
python3 "$v/gallery.py"
git clone --single-branch --depth 1 -b artifact/p-vis-02-p07-p03-p01-c01-mounted-knight https://github.com/dorgesilas/Veilwards.git ../fix/retrieved
(cd ../fix/retrieved && git rev-parse HEAD && sha256sum -c SHA256SUMS && unzip -q *.zip -d offline && node ../verification/decode.cjs)
cmp dist/*C01_Mounted*html ../fix/retrieved/*Solo.html
cmp dist/*C01_Mounted*html ../fix/retrieved/offline/*Solo.html
node "$v/live.cjs" ../fix/retrieved/offline/*Solo.html
```

Verify the artifact checkout against 4604fb64c113b4de894e4ba23b9333576254e940. New captures depend on render timing and may produce a different ZIP digest. No integration decision is implied. CORE REG-MEMBER-01 remains separate and the existing handoff stands.
