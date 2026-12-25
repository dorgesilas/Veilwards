# Veilwards · P-VIS-03 P01

[Download the offline Solo lab](https://raw.githubusercontent.com/dorgesilas/Veilwards/d0ab982023a869faecef5f5558881650645d4651/artifacts/P-VIS-03-P01/Veilwards_P-VIS-03-P01_Visual_Direction_AB_Solo.html) · [Pinned source](https://github.com/dorgesilas/Veilwards/tree/f3ae883346125f11e91f10982de5647105be2608/src/experiments/direction) · [Assignment](https://github.com/dorgesilas/Veilwards/blob/aa537fcea0f652a99500cf67e44c33a3a1d8a1a4/scrolls/P-VIS-03/P01/IMPLEMENTATION.md)

Save the link with its .html extension and open it in a WebGL 2 browser. If GitHub shows text, use Save link as. The file embeds Three.js, its license and the recipe that bakes the atlas locally. No server or sound is needed.

## Owner review

Tap either field to order both detachments. Drag to pan, right-drag or use the arrows to orbit, and use the wheel or +/− to zoom. RTS restores the 16.6 span. A only and B only request fullscreen and also work in the page. Compare restores the split. Reset restores the flat starting fixture. Ridge starts a fresh march over the existing stepped terrain.

Try March then Reverse while moving. Arrive issues a short destination order and Stop uses hold. Targets places two stationary training wisps. Tap either to attack or use Attack to engage the first one. Break away issues a move. The buttons submit orders immediately, so the timing of a reversal or interruption is up to the reviewer.

![Default RTS comparison](idle.png)

### Frame sequences

Actual Chromium captures, 1280 × 720 at DPR 1, two 640 × 720 fields. Times are simulation seconds within each drill. The fixed-clock harness advances 40 ms per step, samples member motion between checkpoints and draws the listed frames. These sequences show progression, not wall-clock playback speed.

| Drill | Frames in order |
|---|---|
| March and reversal | [0.96](march.png) · [1.04](reverse0.png) · [1.32](reverse1.png) · [1.76](reverse2.png) |
| Arrival | [2.64](arrival0.png) · [3.28](arrival1.png) · [5.88 settled](arrival2.png) |
| Attack after reset | [2.44](attack0.png) · [2.60](attack1.png) · [2.76](attack2.png) · [2.92](attack3.png) · [3.08](attack4.png) · [3.76 recovery](recovery.png) |
| Strike and movement | [4.92](strike.png) · [5.08](interrupt.png) · [retarget](retarget.png) · [exit](exit.png) · [casualty](casualty.png) |
| Orbit and elevation | [90°](orbit4.png) · [180°](orbit8.png) · [270°](orbit12.png) · [ridge](ridge.png) |
| Diagnostics | [Close](detail.png) · [portrait focus](portrait.png) |

## What changes visually

One normal Vanguard recruitment creates Alpha and Bravo, each with five swordsmen, 145 HP, base damage 31.48148148148148, speed 2, range 1.45 and a 2 s ordinary interval. Archer Backup requires an upgrade absent here. No captain, extra ally, replacement stats or new combat actor. Each detachment retains its independent banner.

The checked assembly hook samples the existing C02 member station after its formation inset. The stable detachment and slot key seeds a small inward variation, bounce phase and turn rate. The two batches share that sample, terrain height, eased shuffle, roll and forward displacement from the staged member swing. Attack intent takes priority over travel. Otherwise velocity above 0.14 tiles/s and displacement above 0.0005 tiles update facing. A uses the short arc at 29–35 radians/s. B selects the nearest camera-relative sector with a 0.012 radian boundary margin. Both use the same separate soft oval contact batch. No independent limbs or weapon motion.

A merges two static boots, a tapered coral tunic, round ivory head, grip, guard and blade into one vertex-painted mesh. B bakes this exact geometry once at startup at the game camera elevation (atan2 of 17 and √656), with the same matte vertex shading. Sixteen 22.5° views occupy padded 128 × 128 cells in a 512 × 512 RGBA8 linear atlas. A fixed ground pivot, bilinear sampling, alpha cutout, edge color normalization and depth writes avoid sorted translucent figures. The camera-facing plane moves 0.096 units along the orthographic sight line for sole clearance. This preserves the projected pivot. The resolved texture costs 1 MiB without mipmaps. The retained bake target also requests depth and 4× MSAA, approximately another 9 MiB with 32-bit depth and full sample support, driver dependent.

At RTS distance the sword is thin and can disappear behind another body. In tight melee the underlying detachments can converge closely enough that flags, health bars and figures overlap. Rear and side views show the difference between continuous yaw and immediate sector changes. B has harder edges at high zoom and approximate depth at intersections. Elevation changes follow tile steps, so crossing ledges can look abrupt. The samples cannot rule out every transient intersection. The default pitch is fixed by the existing game camera. No aesthetic verdict or production recommendation is implied.

## Verification and scope

Tier 2 isolated feature with additional comparison coverage. Protocol 438 and Wire v10 remain unchanged. The normal build, engine, accepted infantry sources, test harness and mounted work were left untouched. Only the new lab transforms a copy of C02 in memory.

- Clean C02 baseline `599dfb95df4176e5a1529eaa05e3831b18d1af09`, src `8d3e413cd1d8fa447cb97eb1c0f528b2cb68d543`.
- Final source `f3ae883346125f11e91f10982de5647105be2608`, src `5a7b20480306e2c2332a3c3e32b3ca0fe358522b`.
- Identical engine `637ba67b4e661681a80891a4956c9a92c4e7f53a` and infantry `4c5b19ca58414ba68aa473d036081b85669ccad7` trees.
- HTML commit `d0ab982023a869faecef5f5558881650645d4651`, 2,582,702 bytes, SHA-256 `71b819b0ec65ea47d8c3148f407c90667580de71bfcbc60082047d61670fef88`.
- Capture and measurement commit `178ef8bc4df13395f3c33be3024d6f112a976910`. [Checksums](SHA256SUMS) · [Shared pose trace](trace.json) · [Raw timings](performance.json).

Reproduce with Git worktrees so the builder can embed the correct revision and clean status. Run from the experiment repository with Python, Node, Python Playwright and Chromium installed.

```sh
npm install --prefix /tmp/ab three@0.180.0
git worktree add --detach /tmp/p01-baseline 599dfb95df4176e5a1529eaa05e3831b18d1af09
git worktree add --detach /tmp/p01-final f3ae883346125f11e91f10982de5647105be2608
cd /tmp/p01-baseline
python3 build.py
python3 tools/build_infantry.py /tmp/ab/node_modules/three/build
python3 verify.py --test-name-pattern='Training Ground|formation|movement continuity|attack cadence|Backup Archer|manual target|individual animation'
THREE_BUILD_DIR=/tmp/ab/node_modules/three/build node --test tests/training-damage-containment.browser.mjs tests/visual-integration.browser.mjs
cd /tmp/p01-final
python3 tools/build_direction.py /tmp/ab/node_modules/three/build
cp /tmp/p01-baseline/dist/*P03-C02* dist/
python3 tests/direction_browser.py
```

Two builds at the pinned baseline matched for v4.49 Solo (SHA-256 `b9136ad8655ff95cf58323d369b7056502321a66c41cc6ca8ebd51b7450c7a78`) and Multiplayer ZIP (`ea4e8c8b63bd4f435dce93399b1911d1f861ba4ff72ba47dd4376bab0fac2756`). C02 lab SHA-256 was `b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403`. The default builder records HEAD, so a different commit changes provenance bytes. Two clean source builds of P01 and the final GitHub download matched byte for byte.

- Targeted regression passed 20/20. Existing browser suites passed 13/14 after configuring the local Three directory. All seven Training checks passed. The baseline portrait Showcase test timed out at visual-integration.browser.mjs line 139 because the existing rotateDevice dialog intercepted the tap. No changes were made to that suite or production orientation.
- P01 browser harness passed. The same order schedule ran against C02 and P01 with a test-only clock and fixture setup. At all 29 checkpoints the simulation time, local action call count and per-detachment ID, HP, X/Z, heading, body heading, soldiers, alive state, hit and main action counts, attack timer, target ID and route length matched exactly. Rendering and mode changes left these fields unchanged. The trace stores those fields in that order. Camera and member effects remain local. This comparison covers sampled fields and times, not every internal value or network behavior.
- Both batches index the same visible member list. The harness checked unique IDs, counts, both transforms against the common pivot within 0.00001, frame selection and wrap through 16 sectors plus return to zero. Training damage reduced the visible count from 10 to 8 and then 5. The ridge sample spans ground heights 0, 0.34 and 0.58. At 3.08 s the first five swing values rounded to 0.65, −0.27, 0.86, −0.10 and 0.20. At 3.76 s all returned to zero. The second strike was interrupted by a movement order. Two sequences of diagonal, perpendicular and reverse destinations exercise turns subject to ordinary pathfinding.
- Mouse clicks on opposite panels issued one action per detachment and switched targets. Emulated 390 × 844 touch issued a move and switched A/B/Compare without a portrait lock. A separate offline smoke loaded the unmodified downloaded HTML using Playwright set_content because local file navigation was blocked by the browser environment. Ground click, Targets, Attack, both fullscreen views and Compare completed without console or page errors. Direct file opening, physical phones, other browsers, multiplayer and hardware GPU performance remain unverified.

## Measured rendering cost

Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader software renderer. Each mode starts with the same one-Regiment march, span 16.6, 640 × 360 canvas at DPR 1. Six warm-up steps then 20 samples of a 40 ms simulation step plus rendering and a one-pixel synchronous readback. Times include readback stalls and exclude initial atlas creation. Each split field is 320 × 360. Calls and triangles are whole-frame Three.js counters. P95 uses nearest rank.

| Mode | Median ms | P95 ms | Range ms | Calls | Triangles |
|---|---:|---:|---:|---:|---:|
| A only | 99.45 | 118.2 | 83.4–147.3 | 15 | 12,960 |
| B only | 89.55 | 175.3 | 57.7–265.3 | 15 | 10,860 |
| Combined | 241.4 | 306.5 | 161.9–308.9 | 30 | 23,820 |

A submits 212 triangles per figure in one instanced call. B submits one quad per figure in one call. Each pass adds ten shared shadow quads in one call. Combined renders the scene twice. The small sample and software-renderer variance do not establish a speed winner. Synthetic 50/100/200/400 stress runs were deferred given the software costs and the ten-member batch capacity. No mobile FPS claim.

**Owner review pending.** No production integration, release or follow-on unit work.
