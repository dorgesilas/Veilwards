# P-VIS-02-P06-C03 · Tier 2 review

[Playable and matched views](../README.md) · [Numerical results](results.txt) · [Source verification](correspondence.log)

## Identity

| Reference | Git object |
|---|---|
| C02 source | `d8c1aaa18ad4775d7fea5c8612859b56fc20b41a` |
| C02 src | `6e7488cc5abf5c88338d9299bd3b3c176c489853` |
| C02 artifact | `416b7c9deec1266db8aadf9eb2b14e891d98542a` |
| C02 evidence | `443d9bb7d3d211a4888b919f9835528d8cf2fd67` |
| [C03 implementation](https://github.com/dorgesilas/Veilwards/commit/1b2e22eebdd502e081d8ba8aeb4a8c26ebba2af5) | `1b2e22eebdd502e081d8ba8aeb4a8c26ebba2af5` |
| C03 src | `c5d0c7067f31289084ef2a00bc06a302ead76360` |
| Unchanged engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C03 artifact | `bed56abadc49355526f36f95431b6f33623b2012` |

Source branch `experiment/p-vis-02-p06-c03` contains separate bow, spear, center and fit commits. The evidence commit directly follows the artifact on `delivery/p-vis-02-p06-c03`. Its SHA is in the handoff. Only the Infantry lab and dedicated tooling changed. Protocol 438 / Wire v10. No integration, freeze or release.

| Payload | Bytes | SHA-256 |
|---|---:|---|
| HTML | 2,540,183 | `0dad1c3db81ed2374da39f59bff6e7a3ac66e1f0eb093f9abc5a8a7df4476c87` |
| ZIP | 687,416 | `4630087464be649a1bc30ee0200f6e4e2bdddf18ba0245402c795263ebbab00a` |

## Poses and contact

The bow keeps C02 rest yaw −90°, zero pitch and roll. A smooth draw envelope advances the sleeve by up to .038 model units at the shoulder and adds .32 rad arm pitch. The drawing hand stays on gait. The rigid limb and single string retain 0.85 × 1.10 × body scale. The decorative arrow is omitted. Across 4,196 browser submissions the largest change in a heading-corrected matrix basis entry at a given preset was 2.89e−16. Grip-relative offsets varied by at most 1.03e−7 world units. Both measured center releases still occurred. The grip returned within .001 of rest. [Bow trace](bow-trace.json)

The spear measures 85% of C02 from butt to point. The shaft extends into the head, preserving the end points and thickness. A viewer-only blend per existing occupation group lowers it from .035 rad off vertical to 1.51 rad, about 3.48° above horizontal. Entry takes about .143 seconds and return .25 seconds. The arm adds up to .29 rad on a positive swing. The spear stays aligned through cooldown. At 100% the first center reached guard on tick 17 and began positive swing on tick 19. Two thrust cycles were observed. The readiness check ignores stale target cues when Training clears all enemies. [Lance trace](lance-trace.json)

| Body | Bow reach | Spear length | Idle gap | Stepped march min local gap | Thrust excursion |
|---|---:|---:|---:|---:|---:|
| 100% | .03785 | .87878 | .00646 | .02439 | .03531 |
| 106% | .04012 | .93151 | .00685 | .02585 | .03677 |
| 114% | .04315 | 1.00181 | .00736 | .02781 | .03954 |

Distances are world units relative to the Soldier. Max hand/socket error was 2.41e−7 and max spear axis deviation 4.35e−7. Palette checks used original equipment and custom blue lance and bow regions. Target tests included a dummy moved into range without an order, withdrawing targets, switching to new targets, deaths, clearing, march, turn and stop. The movement of the test dummies was scripted.

**Open terrain issue.** All sampled local gaps were positive. In a separate check against the tile directly under the butt, 27 of 1,560 stepped terrain samples crossed into higher neighboring tiles (9,8) or (8,7). The near-ground carry can clip those step edges during travel or turns. The pose uses the existing Soldier ground sample. It has no separate terrain collision solver. Overlap between fighting models is also possible.

## Center equality and gameplay

The full roster has eight native centers, two per class. All 40 Soldiers used the existing 20 class part batches. The probe compared all five part bases for scale, shared geometry and material IDs, equipment dimensions, color slots and center gestures. Across 2,642 center records there was no procedural fallback. All four classes had active center attack cues. Damage and restoration took the mixed field from 40 to 24 and back to 40 imported Soldiers. The selected outline changed from 24 to 25 parts with the new center. Banner inputs, poles, cloth matrices and deformed cloth positions matched across 2,648 banner comparisons. The inset and bounded Archer calculations continue to skip slot zero.

[State digests](states.json) cover 1,123 matched checkpoints over 5,374 simulated ticks. Inputs were seeded from 438. Both artifacts received the same commands. The probe required identical packed state, strikes, targets, logical station and movement records, gestures, arrow records, submitted positions, headings and occlusion samples. Historical C02 matched the pinned HTML for 27 more checkpoints over 153 ticks. Vanguard sword, Knight shield and blade and ordinary Healer peer matrices matched. Mira, enemies and Archer Backup retained their dispatch. No controller changes or new attack events.

## Rendering at 100%

[Render counters](render.json) compare pinned C02 → C03 in Chromium 156 with SwiftShader.

| Scene | Calls | Triangles | Visible geometry bytes | Materials | Instance batches | Instances |
|---|---:|---:|---:|---:|---:|---:|
| Idle | 171 → 127 | 90,670 → 80,262 | 336,579 → 238,083 | 34 → 20 | 32 → 29 | 844 → 816 |
| March | 171 → 127 | 90,670 → 80,262 | 336,579 → 238,083 | 34 → 20 | 32 → 29 | 844 → 816 |
| Combat | 283 → 217 | 107,754 → 97,222 | 808,611 → 492,819 | 42 → 28 | 53 → 43 | 899 → 871 |

Imported count rose from 32 to 40. Removing the procedural centers removed their separate shapes and materials. Rigid bows also omit split strings and decorative arrows in combat. No extra Soldier batches or per-figure passes were added. These are scene counters, not hardware timing estimates.

## Reproduction

- Run `node tests/test_inventory.mjs --names "$pattern"` and `python3 verify.py --test-name-pattern="$pattern"` with the [pattern](test-pattern.txt). All [eight matches](test-names.txt) [passed](regression.log).
- `node tests/individual-animation.mjs` completed [147 checks](animation.log). `node tools/infantry_archer.cjs` passed [1,001 aim and 1,124 offset samples](archer.json). `node tools/infantry_fit.cjs --round --refined --compact --p05` passed [historical fit](fit.json).
- `python3 tools/build_infantry.py ../node_modules/three/build` using Three.js 0.180.0 reproduced identical bytes from two clean worktrees. ZIP extraction, local files and both remote artifact downloads matched. `node tools/infantry_smoke.cjs ../p6c3lab/log` passed [51 UI events](standalone.json). The [extracted launch](launch.jsonl) passed on loopback with one request. Browser policy blocked file URLs. Physical mobile and WAN multiplayer remain untested.
- For paired tests copy [check.cjs](check.cjs) and [summary.py](summary.py) to sibling p6c3lab with log and views folders. Put the pinned C02 HTML in sibling p6c2-delivery. From the source root run `node ../p6c3lab/check.cjs measure`, then repeat with controls, history and photos. The in-memory browser harness uses a fixed clock and skips GPU submission for intermediate transform samples. Render counters and photos use full frames. Copy standalone.json into the lab log folder if needed and run `python3 summary.py` from p6c3lab. Trace rows contain tick, draw, swing, release, local grip and heading-corrected equipment matrices.
- Preserved open failures from earlier packages are the [portrait Showcase rotation dialog](P05-portrait.log) and [mixed-geometry equality assertion](C01-gallery.log). Neither was rerun or waived.
