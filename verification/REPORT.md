# P06-C02 Soldier scaling review

[Playable and matched views](../README.md) · [Checksums](../SHA256SUMS) · [Numeric results](results.txt)

## Build identity

| Object | SHA |
|---|---|
| C01 baseline | `d9bbd829a64a0bc06074f635247300ec186382fc` |
| C01 runtime tree | `78d6443b1487653347e9bbe6873472d9655c3f9f` |
| C01 artifact | `26b436c45a8ce6720a512ce20d1f4962ca01241b` |
| C01 evidence | `4a1e3ef0ecbc53cc0191da4b411ba9761513e7f9` |
| C02 implementation | `d8c1aaa18ad4775d7fea5c8612859b56fc20b41a` |
| C02 runtime tree | `6e7488cc5abf5c88338d9299bd3b3c176c489853` |
| Shared engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C02 artifact | `416b7c9deec1266db8aadf9eb2b14e891d98542a` |

Source is on `experiment/p-vis-02-p06-c02`. The final evidence commit directly follows the artifact on `delivery/p-vis-02-p06-c02`. The handoff gives its full SHA. Protocol 438 / Wire v10. C02 uses the original engine, controllers and serialized state. [Source and readback checks](correspondence.log)

| File | Bytes | SHA-256 |
|---|---:|---|
| [HTML](../Veilwards_P-VIS-02-P06-C02_Solo.html) | 2,537,689 | `d40d81fb238d6073ba6b0dec40ade0deb0cd60a6dcb8ad1a6558624af0dc7028` |
| [ZIP](../Veilwards_P-VIS-02-P06-C02_Solo.zip) | 686,613 | `b9e34b8c40feff78d3f9d122b93c023c0dd8bfd8bd8e13033012dda8286e56bf` |

## Scale, fit and comparison

C02 applies one uniform body scale to the equipped Vanguard, Lancer, native Archer, Knight and ordinary Healer. The head, helmet, limbs and proportions use the existing indexed geometry. The weapons, shield and staff use the selected body preset multiplied by 1.10, measured around their existing transformed grips. The Archer bow keeps its separate 0.85 multiplier. The nock calculation and rendered bow use the same equipment factor.

| Preset | Body | Equipment | Bow relative to original nominal bow |
|---|---:|---:|---:|
| Default | 100% | 110% | 93.50% |
| 106% | 106% | 116.60% | 99.11% |
| 114% | 114% | 125.40% | 106.59% |

The new finish raises the holding arm locally for clearance. The adjustment amounts are 0.39 rad for Vanguard, 0.65 rad for Lancer, 0.45 rad at rest for Archer, 0.07 rad for Knight and 0.43 rad at rest for Healer. The bow follows the existing smooth draw ramp and the staff follows the existing cast cue. There are no class-specific multipliers beyond the retained Archer bow reduction.

The submitted torso matrices measured 1.00, 1.06 and 1.14. The browser probe measured a maximum palm-to-socket error below 2.39e-7 world units. Its minimum equipment clearance was 0.01505 in sampled live motion. The five-class rest and fabricated aim, strike and cast checks were positive at all presets. At 100% rest, the minimum gaps by class were Vanguard 0.02951, Lancer 0.05118, Archer 0.02152, Knight 0.01736 and Healer 0.03210. The shield’s two faces maintained their scaled distance from the shield hand. The staff and Vanguard sword were checked about their grips. The Vanguard sword basis matched C01 in the mixed comparisons. Shadow and outline submissions use the same adjusted instance matrices. These are sampled checks.

## Gameplay, footprint and Archer observation

The pinned C01 and final C02 HTML matched at 236 sampled state checkpoints across 1,388 simulated ticks, including march, turn, casualties, restoration, mixed combat and return to formation. Match inputs included logical positions, station assignments, health, strikes and projectile records. The submitted Soldier position, facing and cue records also matched through the sampled scenes. C01 and C02 used the same shape indices and draw pools. The historical C01 finish reproduced the published C01 displayed positions and bow transforms at three additional checkpoints. The separate UI presets allow returning to historical 106%, 114% and 122%.

The frame-by-frame Archer probe compared 126 consecutive samples through draw, release and recovery. The wrapped Soldier-local bow yaw matched C01. The largest sampled step was 35.80° during the existing rapid draw ramp. The probe did not reproduce an extra wrap or a separate discontinuity, so the opportunistic flip correction is deferred. Some figure and equipment overlap remains during combat. [Matched ticks](measure.json) · [Class controls](control.json) · [Yaw trace](flip.json) · [Historical comparisons](history.json) · [Static clearance](clearance.json)

## Render counts

Pairs compare C01 at 114% with C02 at 100% in Chromium with SwiftShader.

| Scene | Calls in both | Triangles in both | Visible geometry bytes in both | Materials | Figurine batches | Imported |
|---|---:|---:|---:|---:|---:|---:|
| Mixed idle | 171 | 90,670 | 336,579 | 34 | 20 | 32 |
| Mixed march | 211 | 106,990 | 464,451 | 40 | 20 | 32 |
| Mixed active combat | 238 | 107,038 | 795,363 | 40 | 20 | 32 |

The scaling transforms use existing pools and instance submissions. These counts do not measure hardware frame rate.

## Verification and limits

- `node tests/test_inventory.mjs --names "$pattern"` discovered eight matching tests. `python3 verify.py --test-name-pattern="$pattern"` passed all eight. The pattern and names are in the package. [Pattern](test-pattern.txt) · [Names](test-names.txt) · [Regression log](regression.log)
- `node tools/infantry_archer.cjs` passed the existing 1,001 aim and 1,124 offset samples. `node tools/infantry_fit.cjs --round --refined --compact --p05` passed the historical fit sweep. [Archer checks](archer-transform.json) · [Fit](fit.json)
- `node tools/infantry_smoke.cjs ../p6c2lab/log` verified the startup default, C02 presets, C01 114% default and 122% option, scale restoration after switching, and lab controls on the final artifact. [Standalone smoke](standalone.json)
- `python3 tools/build_infantry.py ../node_modules/three/build` used pinned Three.js 0.180.0. Two clean worktrees built byte-identical HTML. The ZIP extracted the same HTML and launched over local HTTP with a single request. The browser blocked direct file navigation. [Build](build.log) · [Launch](launch.jsonl)
- The historical portrait Showcase failure and mixed-geometry equality assertion remain open. Physical devices, live multiplayer and exhaustive terrain/weapon contact remain outside the sampled coverage. [Portrait failure](P05-portrait.log) · [Historical geometry failure](C01-gallery.log)

To audit the evidence run `sha256sum -c SHA256SUMS` at the delivery root and `python3 summary.py` inside verification. The browser probe uses sibling `p6c2lab` with `log` and `views` directories and expects the pinned C01 artifact at `../p6c1-delivery`. From the C02 source root run `node ../p6c2lab/check.cjs measure`, then repeat with `control`, `clearance`, `flip`, `history` and `photos 24`.
