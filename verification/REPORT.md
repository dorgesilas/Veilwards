# P-VIS-02-P06-C04 · Lancer presentation

[Downloads and matched views](../README.md) · [Measurements](results.txt) · [Build and remote readback](correspondence.log)

## Identity and scope

| Object | SHA |
|---|---|
| Pinned C03 source | `1b2e22eebdd502e081d8ba8aeb4a8c26ebba2af5` |
| C03 src | `c5d0c7067f31289084ef2a00bc06a302ead76360` |
| C03 artifact | `bed56abadc49355526f36f95431b6f33623b2012` |
| C03 evidence | `41788e13c60a6a36761a84117b9c6196c8aadc2c` |
| C04 geometry and finish | `b20d17c013c2df22bb9f70050c2777f151787be7` |
| [C04 implementation](https://github.com/dorgesilas/Veilwards/commit/24e8c34cbcd2dead6ecf3577d65383722f510287) | `24e8c34cbcd2dead6ecf3577d65383722f510287` |
| C04 src | `a98a4c0937092a206efc261168ab57ccaf2214e3` |
| Shared engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C04 artifact | `1a76b3bb77b808e27a1ee830e227c9f53ee22beb` |

Source is on `experiment/p-vis-02-p06-c04`. Evidence follows the artifact on `delivery/p-vis-02-p06-c04`. The handoff gives the evidence commit. Only the isolated Infantry lab and dedicated tooling changed. Protocol 438 / Wire v10, ANIM-01, combat authority and serialization are unchanged. Tier 2 owner review only.

| Payload | Bytes | SHA-256 |
|---|---:|---|
| HTML | 2,543,611 | `f2cfcfec3e1410550fb08e661d378e6b2ea021a5303741baa8b654718bea04aa` |
| ZIP | 688,488 | `3320acd256b009dd7497e21db661956745ac1d6d1a89aad90ef0175df34251a9` |

## Fit and movement

The spear uses C03 × 0.775 along the long axis, equivalent to 0.65875 of C02. The grip anchor moved from .365 to .476. The 1.10 equipment multiplier, shaft width and custom color regions stay intact. Shaft, collar and head share the transformed hand axis. The maximum measured length ratio error was 4.59e−7, hand error 2.63e−7 and axis deviation 4.57e−7. Custom palette and native center scale checks passed.

| Body | Length | Idle gap | Stepped march min local gap | Clear grip excursion | Bash grip excursion | Max clear tip forward |
|---|---:|---:|---:|---:|---:|---:|
| 100% | .68106 | .00891 | .02685 | .03119 | .05978 | .63344 |
| 106% | .72192 | .00945 | .02846 | .03192 | .06336 | .67031 |
| 114% | .77640 | .01016 | .03060 | .03433 | .06814 | .72090 |

Distances are world units. Excursion is peak grip Z minus median still grip Z for that pose in the first detachment. It includes the existing lean and local gait variation. At 100% the ready butt reached .08354 behind the Soldier and the upright attack tip reached .14512 forward. The clear arm adds .19 rad per unit positive swing and the upright arm adds .31 rad. At 100% the center acquired on tick 9, reached 1.51 rad on tick 17 and began its positive swing on tick 19. Its axis held through cooldown. The group retains C03 entry and return rates.

**Stepped terrain remains open.** Local shaft gaps stayed positive, with .00882 minimum across the tests. Using the submitted butt center and the height of the actual walkable tile below it, both versions crossed a higher adjacent tile in 27 of 1,560 samples (7, 9, 11 by scale). The .34 tile step exceeds a modest carry lift. The near-ground pose is preserved without a separate terrain solver. These tests do not guarantee clearance at every mesh vertex.

## How the pose is chosen

Each eligible native Lancer uses its individual heading, final displayed offset and lunge. The peer calculation includes the compact inset, center and shown Backup. The corridor starts beyond .055 forward, centers .135 left of the Soldier and ends at .64 with a rounded cap. The half-width is .16 on entry and .19 to stay blocked. All distances scale with the selected body preset. A peer behind or directly beside the attacker is excluded.

A weakly keyed choice is refreshed on acquisition, wind-up, target, formation or roster changes, and at .16-second intervals while unlocked. A swing above .008 in magnitude locks the decision through the stroke with .055 seconds of grace at zero crossings. Individual blends take approximately .125 seconds to lower and .111 seconds to raise, capped by group readiness. Loss, travel, scale and finish changes retire or reset the cached decision. No positions change. In 180 consecutive 100% engagement frames the probe found no role switches between adjacent active swing samples. The opposing rank took the blocked roles after a 180° pivot. At tick 405 the center could thrust while two allies were farther forward but laterally clear. Loss and restoration changed the available peers. In the additional [Backup test](backup.json), redirecting dummies behind the formation produced 11 decisions blocked by a Backup, including slot zero on tick 48.

## Projected overlap and cost

For each submitted spear the probe projected the butt-to-point segment onto the ground and counted peer centers within .135 × body scale. Counts are sampled directed pairs, including repeats across frames. They approximate silhouette interference and do not measure physical contact.

| Two-detachment drill | Clear / blocked member samples | Same-detachment pairs C03 → C04 |
|---|---:|---:|
| 100%, every tick | 1,080 / 720 | 1,034 → 0 |
| 106%, every third tick | 360 / 240 | 346 → 0 |
| 114%, every third tick | 240 / 360 | 348 → 10 |

The 90-Lancer workload had 341 → 69 same-detachment and 93 → 90 cross-detachment projected pairs across ten samples. Other detachments are intentionally outside the local test. Peers moving into the path after sampling can still overlap. [Per-tick poses](poses.json) include the tick, detachment, slot, blocked flag, swing, tilt, grip, endpoints, position and heading.

The main run recorded 1,372 classifications (705 clear, 667 blocked) and 4,024 directed checks. Maximum work observed was 16 per group per sampled tick, within the bound of 20. The 100% drill used 147 decisions and 473 checks over 180 frames. The crowded fixture used 245 decisions and 741 checks. Mixed idle and march performed no classifications.

| Matched 100% scene | Calls | Triangles | Visible geometry bytes | Materials | Instance batches | Imported |
|---|---:|---:|---:|---:|---:|---:|
| Mixed idle and march | 127 | 80,262 | 238,083 | 20 | 29 | 40 |
| Mixed fight | 217 | 97,222 | 492,819 | 28 | 43 | 40 |
| Two Lancer detachments | 62 | 39,090 | 240,837 | 15 | 19 | 10 |
| Nine regiments fighting | 316 | 213,554 | 454,917 | 16 | 34 | 90 |
| Nine regiments after move orders | 244 | 212,402 | 453,765 | 15 | 34 | 90 |

[C03 and C04 counters](render.json) matched in every listed scene. No new passes or batches. The added member selection path averaged .022 ms per sampled drill frame and .14 ms per crowded frame with instrumentation included. C03 has no such path. Chromium 156 with SwiftShader and coarse browser timing make these estimates noisy. The fixed test clock zeroes unrelated timer fields. Physical mobile, WAN multiplayer and hardware frame rates remain unverified.

## Verification and reproduction

- The paired browser run matched packed state, strikes, health, targets, station and member data, gestures, arrows, displayed positions and headings, occlusion and 2,466 banner cloth comparisons at 946 checkpoints over 4,711 ticks. Additional checks covered 27 historical C03 checkpoints over 153 ticks and 65 Backup comparisons over 129 ticks. Seed 438 and matched commands were used. All unaffected imported matrices and excluded dispatch records matched. [State digests and check counts](states.json)
- `node tests/test_inventory.mjs --names "$pattern"` and `python3 verify.py --test-name-pattern="$pattern"` passed [eight matches](regression.log) using the [C03 pattern](test-pattern.txt). `node tests/individual-animation.mjs` completed [147 checks](animation.log). `node tools/infantry_spear.cjs` passed [direction and cache assertions](spear.log). `node tools/infantry_archer.cjs` and `node tools/infantry_fit.cjs --round --refined --compact --p05` passed [Archer](archer.json) and [fit](fit.json) checks.
- `python3 tools/build_infantry.py ../node_modules/three/build` used Three.js 0.180.0 in two clean worktrees. Both builds, ZIP payload and remote downloads matched. `node tools/infantry_smoke.cjs ../p6c4lab/log` passed [52 UI events](standalone.json). The [extracted launch](launch.jsonl) passed through local HTTP with one request. Browser policy blocked file URLs.
- To repeat, copy [check.cjs](check.cjs), [reverse.cjs](reverse.cjs) and [summary.py](summary.py) to sibling p6c4lab with log and views subfolders. Place C03 HTML in sibling p6c3-delivery. From C04 source run `node ../p6c4lab/check.cjs controls`, repeat with measure, history and photos, then run `node ../p6c4lab/reverse.cjs reverse`. Run `python3 summary.py` inside p6c4lab. Intermediate transform probes stop before GPU submission. Counter and screenshot frames use the renderer. The crowded probe substitutes Lancers in the in-memory training benchmark. Side cameras isolate one live member.
- Preserved historical open failures are the [portrait Showcase dialog](P05-portrait.log) and [mixed-geometry assertion](C01-gallery.log). Neither was rerun or waived.
