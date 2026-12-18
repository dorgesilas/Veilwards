# P06 Soldier roster review

[Play and compare](../README.md) · [Build ledger](final-build.log) · [Integrity manifest](../SHA256SUMS)

## Identities

| Object | Git identity |
|---|---|
| P05 parent | `1e7342aee7bcb9b93daad144d49bd82304a6b1d9` |
| P05 src | `002758049dd68fcf49f13e36503fee339f74b8df` |
| P05 artifact | `86137db83e1f3dbaa8101bbca8c7150e06141133` |
| P05 evidence | `9692e54b35a5d3d26314fa7350caa1237aac289a` |
| P03 inset anchor | `4a398b4b777f2db54e3079f93be7513d44497dea` |
| C03 rest anchor | `3202d7a576ce0d6fa010dfa39277f405505877fb` |
| A · Footprint checkpoint | `ba98d299284b89c60ea873269a7dfdab8785bbe7` |
| B · Roster checkpoint | `ed5aa0828c723bc9df3e9d2f47db1dbd8474eb98` |
| Final staff clearance correction | `21fcee9339f64ad4badaed23992e64b680df6897` |
| P06 src | `39ce468dd17e06016812992487b1bbdd68c0c87c` |
| Shared engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| P06 artifact | `73e28654848427645f4f3b3d22c430f2ac50b8e9` |

The published evidence commit directly follows the artifact on `delivery/p-vis-02-p06`. Its full SHA is in the owner handoff. The implementation branch is `experiment/p-vis-02-p06`. Both implementation steps are recoverable. Protocol 438 / Wire v10. The source diff consists of six experimental Infantry parts and three tools. Gameplay, controller, wire, authoritative fields and test tree are identical to P05. [Source and remote correspondence](correspondence.log)

| File | Bytes | SHA-256 |
|---|---:|---|
| [HTML](../Veilwards_P-VIS-02-P06_Solo.html) | 2,530,274 | `97d305cde015566babc19ef8a32edad4c0601d6b12190e0bc3de2e8c2cbab6b9` |
| [ZIP](../Veilwards_P-VIS-02-P06_Solo.zip) | 684,253 | `326bf89ed30d91c1a4c772a24717d39e4d83e83d92b47f82741813f1a0bfb69b` |

## Footprint and roster

The P06 finish enables the existing P03 falloff and outer-edge inset for supported equipped regiment layouts via the existing regiment registry. The P05 finish retains its original eligibility. Actual draw positions matched the published P05 control for Vanguard, Lancer, leaders and the sampled Archer Backup. Archer and Knight use the same parameters as Vanguard and Lancer. The largest horizontal movement of a new member relative to P05 was 0.10607 world units. The inset fell to zero in the sampled engagement and returned after settling. The compact view leaves more space between the facing edges of adjacent detachments while keeping the individual ranks visible. Equipment can overlap in projection during crowding. The terrain and occlusion probe measures the actual displayed position for Archer and Knight. [Formation comparisons](../README.md#play-and-compare) · [Matched browser records](probe.json) · [Terrain probe](terrain.json)

The Knight uses the squat nasal cap and existing muted steel-green uniform, rectangular shield and blade. The Healer uses a rounded cloth cowl with a lower drape, its existing purple palette and orb staff. Both reuse P05 torso, arms, legs, tunic, face and scale presets. The cowl and cap are cached with the torso and add no independent headwear submission. The Knight's two existing props sit at the sleeve sockets. The blade grip is 0.09 model units below its center along the existing roll. The staff uses the positive-X mitt and follows the existing cast cue. The original large Mira model remains visible over the ordinary warband. Mira is recruited through the existing Hero selection. Her class has no regiment entry.

The first P06 build dipped the Healer staff 0.01415 world units below the ground at 106%. The follow-up raised the holding arm locally. Sampled staff clearances became 0.02034, 0.04092 and 0.06150 world units across the three presets. Knight clearance was at least 0.04334 in the matched drills. A cap-versus-banner bounding-box check found zero overlaps in the six sampled frames. The initial result remains in the verification ledger. [Initial staff finding](initial-staff.log) · [Final spot checks](spot.json)

At 114%, two seeded browser runs matched 678 simulation ticks and 15 packed-state checkpoints across idle, march, turn, settle, melee, ranged fire, casualties, restoration, Mira's heal and the Backup fixture. The vulnerable target drill exercised Knight melee and Archer projectiles. Mira raised wounded Knights from 92.66 to 111.99 HP in both builds. A second injury reduced the ordinary Healer warband from four to two and restoration returned it to four. Maximum sampled Archer, Knight and Healer weapon grip error was below 2.36e-7 world units. The 114% sword probe compared 300 paired frames and 1,140 final sword matrices. Attack contribution to the local rotation basis was exactly zero. Maximum grip error was below 2.34e-7. [Behavior and attachments](probe.json) · [Sword matrices](cycle.json)

## Rendering samples

All values are matched frame captures in Chromium with SwiftShader. C01 and P05 historical selectors remain available. The table compares the published P05 artifact with P06.

| Scene | Calls | Triangles | Visible geometry bytes | Materials | Figurine batches | Imported models |
|---|---:|---:|---:|---:|---:|---:|
| Mixed idle and march | 222 → 211 | 100,558 → 91,278 | 303,882 → 338,307 | 33 → 34 | 15 → 20 | 24 → 32 |
| Mixed melee and volley at tick 60 | 297 → 272 | 126,670 → 117,390 | 668,058 → 514,131 | 39 → 40 | 15 → 20 | 24 → 32 |
| Mira drill after restoration | 253 → 238 | 121,950 → 107,614 | 325,938 → 398,343 | 39 → 41 | 15 → 25 | 24 → 36 |

The eight ordinary Knights share a cached 34,425-byte torso and the P05 leg pair. The four Healer bodies add a 37,980-byte torso and reuse the same limbs. Each additional class uses five existing-style batches. In the mixed color/customization run the cap and cowl geometry IDs returned to their first values after the bare-head toggle. Different weapon facings affect other visible buffers. These are counts and typed buffer sizes, with no physical hardware performance measurement. [Per-frame counts and cache IDs](probe.json)

## Test ledger

- `node tests/test_inventory.mjs --names "$pattern"` found the 28 requested test names. `python3 verify.py --test-name-pattern="$pattern"` passed all 28. [Exact pattern](test-pattern.txt) · [Names](selected-tests.txt) · [Results](regression.log)
- `node tests/individual-animation.mjs` passed 147 checks. `node tools/infantry_compact.cjs --p05` retained the P05 support and pose sweep. [Animation](animation.json) · [Geometry](p05-geometry.json)
- `node tools/infantry_smoke.cjs ../p6lab/log` passed 44 UI events through the standalone model and finish switches, scale, headwear, view controls and drills. [Browser summary](standalone.json)
- Clean detached rebuild matched the source build and the ZIP's single HTML payload. The extracted offline test made one local HTTP request and displayed 32 imported figures. Browser policy blocked direct file navigation. [Launch](launch.jsonl) · [Build](build.log)
- The inherited portrait Showcase interruption and the historical mixed-geometry equality assertion remain recorded as open issues. Those historical failing assertions were retained, and the full browser and gameplay suites were outside this targeted pass. Physical device, live multiplayer and exhaustive terrain and equipment-contact checks remain outside the measured coverage. [Prior browser failure](P05-portrait.log) · [Prior mixed assertion](C01-gallery.log)

The Knight and Archer terrain run and the Vanguard sword run used the first P06 artifact at `879d68a532c6f9bdbca4dd4d64bcd79b6b4456a0`. The final source diff is a single expression in the ordinary Healer pose. Those scenes contain no Healers. The final effect, grip, behavior and UI probes use the corrected HTML.

The dedicated build command is `python3 tools/build_infantry.py ../node_modules/three/build` from the clean final source with Three.js 0.180.0. Run `sha256sum -c SHA256SUMS` in this delivery. The browser probes use the shipped HTML and a separate in-memory copy for measurements. Copy their sources to a sibling `p6lab` with `log` and `views` directories and pinned P05 delivery at `../p5-delivery`. The paired probe is `node ../p6lab/probe.cjs` and the terrain and cap spot checks are `node ../p6lab/terrain.cjs` and `node ../p6lab/spot.cjs`. The sword check is `node ../p6lab/sword.cjs cycle ../p6lab/log`.
