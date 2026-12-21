# P-VIS-02-P07-P01 · Captain Body Profile Foundation

**Technical gate passed for a local prototype.** The equipped Training renderer can support the three profiles with the existing five rigid sections, instance pools and pose code. This is a Tier 2 experiment for owner review. No integration, art acceptance, release or freeze.

**Roster finding.** C05 only defines Bran, Kael, Wren and Mira as Warband specs in `src/engine/02_terrain_state_draft_and_shop.part`. Training validates those specs in `07b_training_ground.part`. Knight is a Regiment class. The fourth live Warband in the default and battle drills is a second Bran with a local Knight equipment override. It exercises the Heavy body, shield and weapon on a Warband leader using Vanguard gameplay. No Knight Warband exists to test independently. A real fifth class would require separate authorization. An ordinary Knight Regiment remains a Regiment.

[Review frames](../README.md) · [Source](https://github.com/dorgesilas/Veilwards/tree/2215a34be75fa4c82857acd8bd936047885035f6) · [Pinned C05](https://raw.githubusercontent.com/dorgesilas/Veilwards/286ace050242339eccec8d01c2c69403d33fc9b1/Veilwards_P-VIS-02-P06-C05_Solo.html)

## Audit and decisions

| Surface | C05 behavior | P01 extension and check |
|---|---|---|
| Roles | drawSquad calls soldier for each follower and again for hero or lone. Both leaders set hero true. | Only that last call passes the squad. Gate on active Training combat, equipped P01, friendly hero archetype and a supported type. The local weapon pass uses ordinary dimensions. Lone Heroes, Showcase, Regiment centers, backups, followers and enemies stay on their prior paths. |
| Geometry | infantryGeometry builds indexed parts from role/shade data. The equipped torso includes head and clothing. | Initialize templates once after equipment setup. Reuse the rounded Vanguard torso for Standard and its proportions as the reference. Clone torso and arms only for Light and Heavy. Share both slender legs and sole data. |
| Palette and lifetime | infantryPalette caches by finish, type, archetype, ally tint, matte and flash. One style swaps geometry in five batches. That swap could repaint all instances already queued. | Cache one geometry-specific view per profile inside the palette. Each has five instance arrays and shares the parent's material. The ordinary arrays remain separate, including Mira's followers. All groups reset and upload together, and expire with their parent after 60 inactive frames or leaving the lab. Capacity starts at eight and doubles on demand. |
| Pose and placement | drawFigurine pitches the legs, grounds the lower sole and transforms palms after roll and pitch. Class grips formerly referenced constant local points. | Supply profile pivots and transformed grips, preserve the leader's terrain, hop, heading, phase and lunge. Adapt its existing attackPulse via lungeWave with the established .12 delay and .34 duration. The same pulse drives swing, draw or cast. No extra event or enhancement. No Captain lane planner or obstruction classifier. |
| Mounts | Equipment dimensions and offsets scale about the palm or shield. Bows and spears have separate accepted factors. | Use .515 base × 1.15 for anatomy. Apply 1.15 × 1.05 × existing 1.10 exactly once to equipment. Keep .85 bow and .85 × .775 axial spear length. Lower the spear grip coordinate from .476 to .438 for clearance. |
| Selection and shadows | submitInfantry adds a selected silhouette for each section and flags torso and two legs as casters. | The same mask and three caster flags apply. Measure active batches and shadow calls separately from total calls. |
| Controls and ownership | The builder injects lab code into a standalone runtime. Training commands use the normal Solo handlers. | Three drills plus one finish option. The developer fixture uses weak references to squad objects. New spawns inherit class defaults. No data enters save, wire, authority or the shared source tree. |

## Template authoring

See [captains.part](https://github.com/dorgesilas/Veilwards/blob/2215a34be75fa4c82857acd8bd936047885035f6/src/experiments/infantry/captains.part). The input is a right-handed Y-up frame with +Z forward. +X is the bow side. All profile coordinates are in unscaled figurine units. A template contains id, width, arm, head, parts, grips and anchors.

| ID | Tunic X | Arm Y | Head XYZ | Idle tunic width in world units | Default kits |
|---|---:|---:|---:|---:|---|
| light | .83 | .95 | .98 | .18591 | Archer, Healer |
| standard | 1 | 1 | 1 | .22399 | Vanguard, Lancer |
| heavy | 1.21 | 1.035 | 1.025 | .27102 | Knight |

Tunic depth is the square root of width. Head and helmet vertices scale about torso-local Y .35. Shoulder X follows width. The upper-body pivot is [0,.5,0]. Head, back and waist references are [0,.85,0], [0,.57,−.12 × √width] and [0,.4,0]. The unused anchors are metadata only. Slot 0 is the integrated torso, slots 1 and 3 are legs, slots 2 and 4 are the negative and positive X arms. Arm-local Vanguard, Lancer and free grips start at [−.136,−.232,.023], [−.175,−.237,.011] and [.138,−.236,−.002]. The Knight shield uses the original slot 2 grip. Multiply their local Y by arm length. The two leg sole clouds determine the floor after pitch. Body scale is independent of the Soldier selector.

To substitute a compatible template, register its five shared parts at initialization. Keep pivot-local indexed position, normal, color and region attributes, compatible palette slots, valid sole samples and the hand points. Supply corrected normals, pivots and sockets with any changed topology. Keep the current shoulder and hip overlaps through articulation. Change the class map or a fixture override, then run the mixing and floor checks below. Unknown profile IDs fall back to Standard. No runtime fitting or general mesh importer is provided.

## Fresh checks

[Measurement summary](measure.txt) · [Full submitted matrices and state hashes, gzip](check.json.gz) · [Probe source](https://github.com/dorgesilas/Veilwards/blob/2215a34be75fa4c82857acd8bd936047885035f6/tools/captain_probe.cjs)

The probe loads both pinned HTML files in offline Playwright pages and removes the animation scheduler in memory. It holds presentation time fixed, advances 60 Hz simulation steps and compares packed state, strikes, health, attack and heal timers, positions and rosters. An initial diagnostic using one seed at startup diverged after a render. Resource creation also consumes random numbers. The matched test resets the stream at each command and simulation segment to 438 plus the elapsed tick, so both simulations receive identical random inputs. This tests matched gameplay given the same inputs. It does not establish that unrelated calls to Math.random consume identical streams.

The final 57 paired samples matched game state. They include five Warbands, real attacks and healing, a 50% damage fixture, reversal, ordinary march, Hold, recovery, terrain, owner-tint preview, flash, selection, all three scale presets, respawned formations, the two prior finish settings, Lone Swordsman, Mira, Archer Backup and mixed Regiment combat. The 203 Captain submissions used the expected leader role. The other 1,145 submissions matched on recorded fields including root, heading, motion, class, pose and equipment matrices where imported. The probe checks each queued instance after the scene has been assembled. It rejects overwritten geometry, hidden batches and changed matrices. The selection mask had 25 parts for the selected five-figure Vanguard group. Mixed color preview exercises the renderer's tint path only. Real network ownership was not exercised.

In the three-Vanguard frame, torso mesh IDs 580, 38 and 590 used geometry IDs 44, 43 and 47 and shared material 12. Repeating Standard used mesh 38 at indices 0, 1 and 2. Standard Vanguard and Lancer shared geometry 43. Light Archer and Mira shared geometry 44. The first Vanguard switched to Heavy and returned to Standard on an unknown ID. Its material changed from 12 to 138 on flash and returned to 12. During the first sequence, the resident pool grew from 40 meshes to 65 with tints and 75 with flash, staying at 75 through both Soldier scale switches. Both builds returned to zero palette entries after the synthetic 62-frame expiry check. IDs are local to this browser run.

### Grounding and attachments

Each profile has 1,521 vertices, 792 triangles and 61,029 bytes of index and vertex attributes. Across all profiles, 11 distinct geometries contain 3,845 vertices, 1,976 triangles and 154,121 bytes. Six cloned torso and arm resources add 93,092 bytes over the shared Standard set. These are array sizes, excluding driver overhead, materials and instance buffers.

The matching idle Vanguard torso reaches .566500 at Soldier 100% and .651475 at Captain Standard. Light reaches .648514 and Heavy .655177. All 16 measured mounted pieces across the five kits had a longest axis 1.2075 times the matching default Soldier geometry (including Mira's follower as the staff reference). The probe uses the actual geometry bounding dimensions and decomposed submitted scales. Resting tops differ between Soldier classes because of their headwear. Captain kit art is deliberately shared for this stage.

| Kit | Minimum sampled weapon height above local root | Maximum hand-to-mount error |
|---|---:|---:|
| Vanguard sword | .01410 | 2.33 × 10⁻⁷ |
| Lancer spear | .01628 | 2.31 × 10⁻⁷ |
| Archer bow | .00697 | 3.09 × 10⁻⁸ |
| Heavy shield and weapon | .00450 | 8.34 × 10⁻⁸ |
| Healer staff | .02158 | 2.37 × 10⁻⁷ |

The grounded sole differed from the intended floor including hop by at most 2.51 × 10⁻⁸. Actual terrain height samples included 0 and .34. The hand check applies each arm matrix to its local grip and compares against the independently transformed equipment socket. The sword origin follows the palm, the rigid bow offset remains fixed in facing space and the shield face stays .035 × .515 × 1.10 × 1.2075 forward of its palm. Each kit saw a peak sampled cue of .9595. This checks a local support plane. It does not exclude overlap with a higher neighboring tile or another figure.

## Representative cost

[Desktop frames](desktop.json) · [Mobile frames](mobile.json) · [Counters and ranges](performance.txt)

Debian Chromium 156.0.8078.79 with SwiftShader, Node 24.22.3, two-CPU quota. Desktop viewport 1024 × 600 and touch-emulated mobile 844 × 390, DPR 1. The Training panel leaves render buffers of 723 × 600 and 543 × 390. Pages alternate measurement order. The mixed fixture includes five Warband leaders across all profiles, 17 followers after damage and 20 Regiment Soldiers. Four dummies face the Warbands. Nine groups move after the field clears. Two initial frames warm the mixed fixture. The four samples per phase measure submission and synchronized render through a one-pixel readback. Timing includes browser and driver waits.

| Median ms, C05 → P01 | Submission | Synchronized | C05 range | P01 range |
|---|---:|---:|---:|---:|
| Desktop combat | 104 → 78 | 1710 → 1497 | 1403–2594 | 1375–1797 |
| Desktop movement | 94 → 64 | 1313 → 1518 | 1072–2636 | 1197–1835 |
| Mobile combat | 78 → 74 | 890 → 870 | 683–1152 | 624–1374 |
| Mobile movement | 34 → 127 | 1421 → 1223 | 988–2066 | 661–1834 |

| Active counters, C05 → P01 | Combat median | Movement median |
|---|---:|---:|
| Draw calls including shadows | 288 → 288 | 242 → 242 |
| Shadow calls | 43.5 → 49.5 | 36 → 42 |
| Submitted triangles | 114,832 → 106,100 | 101,650 → 92,918 |
| Shadow triangles | 44,396 → 40,352 | 38,660 → 34,616 |
| Instances | 940 → 915 | 896 → 871 |
| Instance batches | 55.5 → 75.5 | 48 → 68 |
| Materials | 48.5 → 39.5 | 41 → 32 |
| Visible geometry bytes | 737,933 → 756,586 | 523,589 → 542,242 |
| Instance buffer capacity in bytes | 127,488 → 123,264 | 109,248 → 105,024 |

The separate three-Vanguard stress fixture used 35 P01 calls and 10 Infantry batches for three identical Standard leaders with followers. Three different profiles used 51 calls and 20 Infantry batches. Both used eight materials, 666 instances and 33,816 triangles. C05 used 46 calls, five Infantry batches and 38,952 triangles in both scenes. The cost comes from active style and profile combinations. Each additional profile in the same style needs five more part batches. There is no mesh allocation per Captain.

## Provenance and replay

| Identity | Value |
|---|---|
| Source | `experiment/p-vis-02-p07-p01` · `2215a34be75fa4c82857acd8bd936047885035f6` |
| Source tree under src | `e80f994e811e4d4957e20423f78c4204ebb9a460` |
| Shared engine, both builds | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| Artifact | `delivery/p-vis-02-p07-p01` · `bc258be2fc7de8bde722a07c495857df63e0e878` |
| C05 parent and src | `d9968809ae3ca7f658c64331844f1f7edb8df755` · `ea0cb23b2a119084fcafe36c9a4849835b9c249b` |
| C05 artifact and evidence | `286ace050242339eccec8d01c2c69403d33fc9b1` · `3cbe5abf8f65b2e84f9191ea4ff516ebe4427bf1` |
| Compatibility | Protocol 438 / Wire v10 |

The separate evidence commit is identified in the handoff. The [source check](source.log) records the C05 digests, clean parentage and detached rebuild. The [artifact check](artifact.log) records pinned raw GitHub downloads compared byte for byte against the clean worktrees. The ZIP holds a single HTML. The preview origin on port 3000 served the same file. Its signed-out external URL returned HTTP 401 as expected for a private preview.

| Delivery root file | Bytes | SHA-256 |
|---|---:|---|
| Veilwards_P-VIS-02-P07-P01_Solo.html | 2,550,862 | `918af10dc24a2426c61e72155ad79a185602744518193d7cc3c5e73f3df51f89` |
| Veilwards_P-VIS-02-P07-P01_Solo.zip | 694,589 | `bd89036c63347f509f1ed59278cc6af446d4edc832433f9cee29530c716a0133` |

The [unmodified downloaded ZIP launch](launch.jsonl) over local HTTP reported 21 imported figures, 158 calls and 62,348 triangles with one request and no page errors. The five Warbands have 25 figures total. Wren's four procedural followers retain their prior path. Managed Chromium blocked file URLs before launch. Direct double-click behavior is unverified.

From a clean source checkout use sibling directories p6c5-delivery for the C05 HTML and p7lab with log, views and offline subdirectories. Copy the verification scripts into p7lab, extract the ZIP into offline and provide Three.js 0.180.0 and playwright-core in the parent node_modules. The probe expects /usr/bin/chromium. The two extra Python scripts generate in-memory instrumentation drivers from the committed probe, keeping the deliverable unchanged. The wide pass replaces the two overview angles in each set to include the outer groups.

```sh
python3 tools/build_infantry.py ../node_modules/three/build
python3 verify.py --test-name-pattern="$(cat ../p7lab/pattern.txt)"
node tests/individual-animation.mjs
for test in lanes spear archer
do
  node tools/infantry_$test.cjs || exit 1
done
node tools/infantry_smoke.cjs ../p7lab/log
for mode in desktop mobile check photos
do
  node tools/captain_probe.cjs "$mode" || exit 1
done
python3 ../p7lab/wide.py
node ../p7lab/wide.cjs wide
python3 ../p7lab/cpu.py
node ../p7lab/cpu.cjs cpu
cd ../p7lab
node launch.cjs
python3 measure.py check
python3 measure.py perf
python3 cpu_stats.py
```

Fresh regression results include [13 targeted gameplay tests](regression.log), [147 animation checks](animation.log), [the assembled C05 lane checks](lanes.log), [spear classifier and latch](spear.log) and [bow orientation and offset checks](archer.log). See [selected tests](names.txt) and [pattern](pattern.txt). The earlier C05 1,210 paired snapshots and 90-Lancer benchmark are historical evidence only.

[Standalone UI log](standalone.json) records 57 successful checks on the exact delivered hash, including the three new drill buttons and the prior finish and scale switches. [Initial live screen](solo.png).

### CPU cross-check

[First run](cpu.txt) · [Samples](cpu.json) · [Repeat](repeat.txt) · [Repeat samples](repeat.json)

The separate pre-GPU pass times the CPU work from render entry through finishDraw, including the subset spent drawing the sorted actor list. There are 50 paired frames per phase in each fixture. We discard the first ten per phase for timing. Each browser receives the same number of steps and page order alternates. The second fixture has only the four Regiment types, eight detachments. The probe compares packed state, banner IDs, cloth matrices and cloth vertex positions before retaining each sample. Timing is elapsed wall time in a CPU-limited container. The synchronized GPU measurements above come from separate full-render runs.

The first run showed 14.95 → 12.30 ms mixed combat preparation and 12.60 → 14.10 ms movement. The actor subset took 2.65 → 2.55 and 2.35 → 1.90 ms respectively. The Soldier-only combat subset varied from .90 to 3.85 ms, so we repeated the CPU pass in a fresh process to investigate.

The repeat showed 20.35 → 18.65 ms for mixed combat and 15.65 → 11.30 ms for mixed movement. The Soldier-only combat actor subset was 2.25 → 2.15 ms on repeat. Its total preparation medians were higher on P01 in both runs (10.65 → 12.10 and 15.80 → 21.50 ms), with substantial variation. All 400 paired state and banner checks passed. We found no consistent material regression in the representative mixed workload or growth with repeated same-style actors. The Soldier-only preparation difference remains unresolved. Treat performance clearance as provisional. Check this on hardware before expanding scope. No deeper engine changes were made. Neither emulation nor forced readback predicts physical device FPS.

## Review limits

The equipment and bodies are temporary. The shared helmet makes the Captain easy to miss among similarly equipped Vanguard followers. A banner can partly cover the leader, and the Archer bow can appear edge-on. The historical Warband followers keep their own scales, so the size difference against them can be smaller than 15%. The measured reference is the accepted default Regiment Soldier. P02 could distinguish headwear and shoulders and improve kit readability around banners. P03 could review the existing pulse-driven attack/cast transitions. Neither stage is implemented here.

Clipping in dense groups and stepped-terrain intersections remain possible. The historical C05 report carried the earlier portrait Showcase and mixed-geometry failures. Neither was rerun or changed here. Physical device performance, owner visual acceptance, multiplayer sessions and combined enemy-visual testing remain outstanding. In a later authorized enemy integration, check whether the spread of melee stations and individual aim read as converging on one visible opponent. Keep the authoritative target intact.
