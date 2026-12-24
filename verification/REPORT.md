# Mounted Knight · P-VIS-02-P07-P03-P01

**Isolated Training candidate. Visual review and CORE interface acceptance are both pending.** The owner accepted C02 at the exact source recorded in [the implementation log](IMPLEMENTATION.md). Stage 2 stops here.

[Standalone](https://raw.githubusercontent.com/dorgesilas/Veilwards/428e0f7c2b8afe2a15a8914a3e595c642207747c/Veilwards_P-VIS-02-P07-P03-P01_Mounted_Knight_Solo.html) · [Review ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/428e0f7c2b8afe2a15a8914a3e595c642207747c/Veilwards_P-VIS-02-P07-P03-P01_Mounted_Knight_review.zip) · [GitHub file browser](https://github.com/dorgesilas/Veilwards/tree/428e0f7c2b8afe2a15a8914a3e595c642207747c) · [Source](https://github.com/dorgesilas/Veilwards/tree/f141ff1e23ca228b6e358ccc139e7a8e19a483d8)

Extract the ZIP, open review.html and choose **Open Training**. Alternatively use **Mounted Knight preview** in the standalone Training panel. Toggle Single, step through 3 → 2 → 1 and repeat with Backup. Try Walk then March, switch Walk off, Reverse, Attack, Hold pose and Slope. Move here arms one map destination for the whole preview. The minus button folds the card. Exit restores normal Training. Live cards and combat continue independently.

![Offline review](gallery.png)

## Scope and authority

Tier 3 focused visual integration under AGENTS and DEV-EFF-01. Instructions and Management pinned at 4324bf79e519570fbb73bc6d5457e46386475590. The source branch experiment/p-vis-02-p07-p03-p01-mounted-knight starts from 599dfb95df4176e5a1529eaa05e3831b18d1af09, src 8d3e413cd1d8fa447cb97eb1c0f528b2cb68d543. Two commits add the fixture and improve clearance on re-entry. Final source f141ff1e23ca228b6e358ccc139e7a8e19a483d8, src e5758cd447af0f2a89d165f109b57ba7f712f0cf. Both engine trees are 637ba67b4e661681a80891a4956c9a92c4e7f53a. Protocol 438, Wire v10. Solo, Three 0.180.0. Artifact commit 428e0f7c2b8afe2a15a8914a3e595c642207747c. The containing evidence commit on delivery/p-vis-02-p07-p03-p01-mounted-knight identifies this report and its logs.

Approved CAP-43–50 guide the stocky partially armored horse, angular heavy rider, sword cut, seated bow replacement, gait blend and tight 2+1 spacing. Local choices include chestnut and dark mane, brass trim, blue steel, teal cloth with existing team tint and cloth flash, lofted rigid pieces, contact shade and selected shadow casters. No new texture or skeleton. This study has no independent horse appearance editor. Mira, Kael, C05 and C02 equipment code remain untouched.

Only experimental parts and Training assembly changed, plus filename updates in four existing tools. A separate card temporarily covers Training options. A one-shot input guard consumes armed taps before native orders. Otherwise the selection path stays native. The display has a group command, no individually pickable game entities. The camera follows preview displacement. Static scale figures use the existing study path. The game has Vanguard, Lancer, Archer and Knight Regiments. The healer comparison uses the existing study model and Mira's Warband. The roster view includes a native wounded Knight. The tactical view uses default 80/130 Warband percentages and the Regiment scale stays 100%. The two light-ground views change the capture palette only.

## Fit and motion

All distances use tile units. [Foot control](log/measure.json) measures submitted C02 body vertices from two adjacent five-member detachments. The old body envelope spans .9732 × .8213 and rises .5268, with side offsets ±.328, depth offsets ±.310 and detachment pitch 1. The selected .83 horse scale gives an idle horse .238 wide × .645 long × .529 high including tail and ears. The rider adds height. The pair keeps pitch 1. Local stations are (−.256, .093), (+.256, .093) and (0, −.178). The front rank spans .512 between centers and the rows are .271 apart. Two riders ease toward ±.185, one toward center. Melee offsets add at most .013 lateral and .033 forward times swing.

| Sampled envelope | Width | Depth | Height |
|---|---:|---:|---:|
| Mounted idle | .876 | .916 | .741 |
| Trot | .882 | .938 | .754 |
| Sword sequence | .888 | 1.019 | .771 |
| Backup attack | .888 | 1.020 | .768 |

The mounted measurements union transformed geometry every third tick on the first detachment, including equipment and excluding pole and contact shade. The foot reference excludes held equipment. This compares visible fit, not collision hulls. In a centered one-tile straight lane the largest sampled side extent during trot was .474. A forward cut reached +.554. Restoration can briefly project back to −.641. The body stays compact at the cost of extra silhouette depth. Tight turns, rein or weapon edges, flags and projected overlaps merit owner review. There is no prop avoidance or obstacle route solver for this scripted display. The lane check is geometric. A bent corridor or crossing through live squads can clip. The grade is a local 9.5% plane over Training. No live footprint, speed or obstruction rule changed.

[Pose measurements](log/poses.json) use 60 Hz scripted steps and the actual local pose functions. Distances are center minima within and across detachments. The barrel proxy is a heading-aligned ellipse with full axes .224 × .432. A normalized distance above 1 separates those proxies. That test cannot certify every mesh or weapon contact.

| Window | Within | Across | Largest consecutive stance drift per tick |
|---|---:|---:|---:|
| Slow walk | .373 | .488 | .0123 |
| Trot | .373 | .488 | .0059 |
| Redirect | .373 | .488 | .0395 |
| Reverse | .373 | .488 | .0451 |
| Arrival | .373 | .488 | .0347 |
| Grade | .373 | .488 | .0347 |
| 16 adjacent detachments at slow pace | .373 | .488 | .0127 |
| Melee | .361 | .481 | .0085 |
| Archer transition to two | .313 | .630 | .0183 |

The first re-entry test flagged .929 on the barrel proxy. Staggering the returning slots raised ordinary 1 → 3 clearance to 1.065 and Backup 2 → 3 measured 1.051. The smallest center separation seen on restoration was .311. The repeated trials use settled review windows. Rapid repeated toggling is less thoroughly covered. No instance remained visible on clear. Repeated rendering at identical time matched the used matrices. Pose phases remained monotonic through reversal and arrival at (−2, 1) with zero speed. Maximum per-tick rider displacement .0612 during pivots, first pole anchor .0390. Regroup uses existing slot objects. Single/Pair, Reset and Slope deliberately reframe or restage the preview.

Normal straight speed comes from the native Knight march profile at 1.972, with a .47328 slow preview. The local turn cap is 2.45 radians/s. Four walk beats converge on diagonal trot over .58–1.30 with filtered speed and blend-rate limit 4/s. Sample speed/blend pairs were .517/0, 1.167/.633, 1.817/1 and 1.972/1. Cycle distance grows .32 → .47. The ankle hold releases within a bounded envelope to avoid crossing. Steady straight stance drift after 29 ticks was below .00001. Tight pivots and the final braking step visibly slide more. Hoof origin height relative to its ground sample ranged from rounding noise to .06474. Contact shade center was .00498 above ground. These are origin tests, so tilted hoof edges can still cut into the ramp. Seven terrain lookups per horse plus one per flag, or 44 for a pair. No extra path or network work.

Horse barrel and rider share the same transform. The seated pelvis and stirrups are baked offsets. Submitted root, hilt-to-mitten, bow-to-mitten and sampled shaft-to-hand residuals were zero at matrix precision. String-end error stayed under .000001. These measure attachments, not skin surface interference. Existing sequenceOccupation consumes a local two-second demonstration cue and archerReach shapes the draw. The rear Knight cuts higher through the gap. Peak swing .813, draw .857, four release events across the pair in the Backup window. The arrow disappears on release. No projectile is spawned. These are playback cues, not attacks on a real target.

## Native controls and isolation

All ten [C02 trace comparisons](log/regression.log) cover 2,853 serialized rows including battle, block, 350 foot Knight rows, 665 Regiment rows, walk, short walk, uneven ground, high scale, ridge and slope. Short-walk and uneven records group some ticks. The comparison uses byte equality and SHA-256. Existing spear, archer, lane and palette checks are in log/. The unchanged kit sources and matching native transforms cover the accepted swords and Mira cuffs. The original C02 evidence holds the matching traces.

[Accepted](log/c02.json) and [active preview](log/p01.json) compare 12 seeded packed-state SHA-256 values and native fields across a fresh roster fight. Native Knight HP 164, damage 35.185185, count 5. The native upgrade switched Backup on. A 75% Training hit after defense left 56.99 HP and two members. Heal restored 164 and five. Selection, positions, cooldown and hashes matched through the eight subsequent combat samples. Independent pose playback also left packState unchanged. No five-member squad is suppressed. Recruitment, navigation, collision, target, capture, restoration, persistence and transport paths are unchanged by source comparison. This is focused Solo evidence. No live three-member battle, WAN, device, full campaign or multiplayer compatibility test was performed.

## CORE / Management handoff

Keep one existing Knight detachment identity per group and the existing paired separation. Stable visual IDs 0 and 1 are the leading stations and 2 is the rear. Backup maps 2 to archer, never adds a fourth and retains 2 as final survivor. Ordinary examples show [0,1,2] → [0,1] → [0] and Backup [0,1,2] → [0,2] → [2]. These removal choices are illustrative except Backup last. REG-MEMBER-01 must supply authoritative survivor identities and count, role/backup eligibility, restoration mapping and cue identity/time/target. The viewer should retain displayed position, heading and phase by stable ID and drive the same local rig from displayed movement. The fixture currently owns only review slots and synthetic orders. No live HP or damage conversion, casualty thresholds, reach, timing, recruitment, upgrades, network format or migration work is included. Mechanical implementation remains queued after Props and RTS Controls. Separate visual and mechanical approvals are required before integration.

## Performance and limits

[Raw runs](log/perf.json) use Chromium SwiftShader at 844 × 390 CSS pixels, the same seeded scenes, camera and ticks per comparison. Values are medians of four frames after two warm-ups. Time is in ms. Update averages two ticks including the native preparation between them and the local preview update. Submit includes render setup, pose submission and renderer work. Sync includes a blocking pixel read. Visible geometry bytes sum unique visible geometry attribute/index arrays. Capacity counts visible instance buffers, not total heap or GPU memory.

| Scene | Calls | Triangles | Batches / materials | Geometry bytes | Capacity bytes | Update | Submit | Sync |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| C02 one × 5 | 34 | 17820 | 11 / 11 | 79773 | 42688 | .400 | 3.75 | 182.95 |
| C02 one × 3 | 28 | 14908 | 11 / 11 | 79773 | 42688 | .150 | 3.65 | 135.10 |
| P01 one × 3 | 31 | 23980 | 18 / 9 | 233010 | 134400 | .225 | 4.90 | 373.55 |
| C02 pair × 5 | 51 | 25380 | 11 / 11 | 80229 | 45248 | .175 | 3.20 | 213.90 |
| C02 pair × 3 | 39 | 19556 | 11 / 11 | 80229 | 45248 | .200 | 3.70 | 252.40 |
| P01 pair × 3 | 33 | 37700 | 18 / 9 | 233466 | 134400 | .150 | 5.60 | 343.60 |
| C02 mixed | 222 | 103052 | 38 / 28 | 405555 | 92224 | .450 | 20.05 | 529.10 |
| P01 mixed | 250 | 130436 | 53 / 30 | 705723 | 201088 | .675 | 15.55 | 486.65 |
| C02 crowd | 60 | 155342 | 12 / 8 | 96165 | 90968 | .375 | 7.60 | 352.05 |
| P01 crowd | 116 | 374414 | 27 / 11 | 402717 | 202264 | .600 | 28.25 | 2157.80 |

One and pair controls submit five or three static foot study figures per detachment plus flags on an empty field. Three is an equal-model rendering control only. Mixed adds a mounted attacking pair with Backup over eight native fighting squads. Crowd adds 48 moving mounts in adjacent ranks to 18 moving live squads. The extra ranks are harness-only. These additive tests cost more than a future replacement would at identical native loads. The pair uses fewer calls but 12,320 more triangles than the five-per-detachment control. Crowded rendering is expensive. Timing varies with concurrent CPU load. Do not infer mobile FPS or a speedup from mixed timings. Profile shadows and simplify small geometry on device before considering integration.

The cache reuses geometry and material IDs and fixed instance capacities across swaps, grade and reset. Limiting shadow casters avoids small detail passes. Median of six 60-frame batches of 48 preview riders was .368 ms per step, about .0077 ms per mount in this run, covering stepping and pose matrices without flag, upload or rendering. This does not prove zero temporary JavaScript allocation. No gameplay agent, path request or network traffic is introduced.

## Delivery and reproduction

- HTML SHA-256 cb76ee72c614b774e1e8d86f02520cb05abaf44a641b49648cf336c837d57dbb
- ZIP SHA-256 2f2459c2986729881a8512e9cce72bcc67451d550e3cf8fa92eb059c109ae1b3
- [Downloaded and extracted correspondence](log/download.log) and [offline loopback test](log/live.log). The first clone encountered HTTP 503. Retrying the isolated branch succeeded. The retrieved standalone and archived Solo matched the detached clean output. Gallery navigation and all images decoded at loopback with a 375px width check. The standalone browser test allows loopback and blobs only. Browser file-URL behavior is unverified.

Use sibling directories Veilwards and mount. Install three@0.180.0 and playwright-core@1.66.1 in their parent with /usr/bin/chromium available. Put this verification folder under mount. Save C02 standalone from eca72e213742333f5530919a1ee5beeec84a7aa2 as mount/base.html (SHA-256 b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403). Extract traces.tar.gz from C02 evidence 7b54110d080709050b2b2e5db6b65bd2b232aea9 under closure/out for the ten matching log/c02-*.jsonl files. Clone artifact branch artifact/p-vis-02-p07-p03-p01-mounted-knight under mount/retrieved and verify its HEAD equals 428e0f7c2b8afe2a15a8914a3e595c642207747c. From a clean checkout of the candidate run

```sh
git rev-parse HEAD HEAD:src HEAD:src/engine
git diff --exit-code 599dfb95df4176e5a1529eaa05e3831b18d1af09 HEAD -- src/engine
python3 tools/build_infantry.py ../node_modules/three/build
v=../mount/verification
mkdir -p ../mount/views
node "$v/measure.cjs"
bash "$v/native.sh"
node "$v/audit.cjs"
node "$v/audit.cjs" perf
node "$v/review.cjs"
node "$v/review.cjs" bright
(cd ../mount/retrieved && sha256sum -c SHA256SUMS && unzip -q *.zip -d offline && node ../verification/decode.cjs)
cmp dist/*Mounted*html ../mount/retrieved/*Solo.html
cmp dist/*Mounted*html ../mount/retrieved/offline/*Solo.html
node "$v/live.cjs" ../mount/retrieved/offline/*Solo.html
```

The review and audit scripts inject instrumentation in memory. The live test serves untouched bytes. To assemble a new gallery after capture, copy the clean HTML into mount/delivery and run python3 ../mount/verification/gallery.py. New wall-clock screenshots can change the ZIP hash. The delivered hashes refer to the original pinned files.
