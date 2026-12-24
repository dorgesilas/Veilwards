# C02 · Captain closure

**Stage 1 awaits owner review.** [Training HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/eca72e213742333f5530919a1ee5beeec84a7aa2/Veilwards_P-VIS-02-P07-P02-P03-C02_Solo.html) · [41 paired views with Training](https://raw.githubusercontent.com/dorgesilas/Veilwards/eca72e213742333f5530919a1ee5beeec84a7aa2/Veilwards_P-VIS-02-P07-P02-P03-C02_review.zip) · [GitHub files](https://github.com/dorgesilas/Veilwards/tree/eca72e213742333f5530919a1ee5beeec84a7aa2)

Extract the ZIP. Run `python3 -m http.server 8765 --bind 127.0.0.1` in that folder and open http://127.0.0.1:8765/review.html. Check Owner, Mirror and Side for sword seating. Compare Mira Front with Edit for the wrist boundary. Choose Battle in Training to see movement. Only labelled inspection captures suppress banners. The staff can cross Mira’s wrist and nearby units can obscure a guard.

![Owner angle comparison](gallery.png)

## Visual changes

**Mira.** The old wrist band mostly faced inward. A Mira-only material split uses distance along each mirrored sleeve, with a cream edge starting at .176 in arm-local coordinates. Sleeve walls use region 3 to select robe and cuff colors 10 and 11. The turned lip remains cream. The measured cloth surface on each arm is 76.37% purple and 23.63% cream. The existing #79508E and #F2E8D2 channels, reset and shared follower palette remain. No new picker. Both submitted arms match C01 on indices, positions, normals and vertex colors. They have no UV attribute. The mitten regions and pose sockets are unchanged. All 26 edits and resets, tint, flash and independent palettes passed. Follower art, Light body, boots, bob, hood, sash and staff remain unchanged.

**CAP-42.** The first ordinary Warband and Regiment mittens each had two distinct vertices inside their C01 guard. Bran cleared the guard but projected .02441 sword units past the handle’s front plane. The shared forward shift is .029 along figure-local +Z before equipment scaling and heading rotation. At .026 the sampled ordinary front excess was still positive. At .028 the smallest margin was .00171. I chose .029 for over .002 clearance on the sampled handle face. Ordinary grips also seat .025 along the hilt to clear the guard and wrist. Bran retains C01’s .0165 midpoint and .94 factor. No arm moved. The whole sword translates with its original orientation and scale.

The affected paths are refined Bran and equipped Training Vanguard soldiers in Warbands and Regiments, including ordinary followers in the Knight study. The separate foot Knight straight sword and shield, Knight study leader, non-socket swords, non-refined fallback, showcase-only paths, other weapons and shared engine remain unchanged.

| Submitted poses | Count | Min guard gap | Min pommel gap | Min handle midpoint inset | Max front excess |
|---|---:|---:|---:|---:|---:|
| Bran | 1,208 | .03182 | .03194 | .03164 | −.00415 |
| Warband soldiers | 7,708 | .01936 | .04531 | .02920 | −.00274 |
| Regiment soldiers | 6,610 | .01933 | .04528 | .02920 | −.00269 |

[Fit sweep](log/fit.log) · [C01 guard contacts](log/contact.log) · [Differential checks](log/check.log). In sword coordinates, the submitted hand lies between the guard and pommel planes. The wrist clears the blade and guard on an oblique separating plane and clears the pommel vertically. The handle midpoint lies inside the mitten hull. The grip intentionally intersects the hand. The front test uses the tapered grip’s broad plane. It does not test every bevel or projected overlap. Maximum world translation error was under 0.00000045. No unintended guard, blade or pommel intersection was measured.

## Focused Tier 3 verification

- Matched 430 Battle ticks, 340 walk ticks, 124 uneven Battle samples, 104 uneven walk samples and three 210-frame scale/obstruction controls. Covered 80/130, 70/100, 100/130, Regiment 100%, march, reversal, redirect, arrival, attack onset, peak and recovery. Stable carry has no separate negative wind-up stroke. Packed state, HP, targets, cooldowns, flags, roots, poses, Wren, Kael, non-sword weapons and unaffected mesh fingerprints matched. Heals at ticks 0, 120, 240 and 360 left the patient at 110.39474, 128.28947, 146.18421 and 165.92895 HP. Maximum staff residual was below .00000024.
- Kael thrusts at 8, 128 and 248 against target 2 and 368 against target 5 matched. The blocked control bashed at 128. The lowered peer cleared at 0, obstructed at 65 on level ground and cleared again at 155. Latches held. Spear, archer and lanes suites passed.
- All 665 C05 reference frames from C01 evidence matched C01. C02 matches except for the prescribed Vanguard sword translation and its derived tip and low point. The additional native foot Knight control matched C01 exactly across 350 frames, including shield and sword. No mounted work, mechanics, camera, edge-scroll, navigation, training control behavior, upgrade or production changes. Protocol 438 and Wire v10 are unchanged by source identity.
- [Workload and material checks](log/audit.log) used Chromium SwiftShader. No physical GPU, mobile, WAN, exhaustive clipping, or new fullscreen input testing. Counts describe rendered workloads, not frame-rate parity.

| Matched C01 and C02 | Calls | Triangles | Visible bytes | Infantry batches | Materials |
|---|---:|---:|---:|---:|---:|
| Lineup and march | 128 | 62,120 | 804,553 | 45 | 29 |
| Battle and heal | 193 | 71,024 | 1,014,793 | 45 | 38 |
| Recovery | 169 | 70,640 | 1,013,641 | 45 | 35 |
| Regiment | 79 | 61,180 | 201,450 | 15 | 15 |

## Provenance

| Item | Git identity |
|---|---|
| Scroll and hash-checked screenshots | 4324bf79e519570fbb73bc6d5457e46386475590 |
| C01 source / src | 9663ca25f4e866ccc5184267a7b998a08b039eb8 / d27bce02be103a2805781161b5ad2bebeda30767 |
| C01 artifact / evidence | 73bdaa4f8f3e652cf7f96c126b6b6a58e0c9e56b / 56aa3f094a0e2b6f1b33f96995739d188b09185b |
| Frozen C05 / src | d9968809ae3ca7f658c64331844f1f7edb8df755 / ea0cb23b2a119084fcafe36c9a4849835b9c249b |
| [C02 source](https://github.com/dorgesilas/Veilwards/commit/599dfb95df4176e5a1529eaa05e3831b18d1af09) / src | 599dfb95df4176e5a1529eaa05e3831b18d1af09 / 8d3e413cd1d8fa447cb97eb1c0f528b2cb68d543 |
| src/engine | 637ba67b4e661681a80891a4956c9a92c4e7f53a |
| C02 artifact | eca72e213742333f5530919a1ee5beeec84a7aa2 |

The evidence commit is the root of delivery/p-vis-02-p07-p02-p03-c02. Resolve with `git log -1 --format=%H -- verification/REPORT.md`. Two clean checkouts built identical HTML. Fresh Git retrieval verified both hashes and extracted Solo matched the clean build. All 41 pairs decoded at desktop size and the gallery fit 375px. [Loopback](log/launch.log) with external requests blocked made one document request and rendered 25 figures with no page errors. Scale ranges and reset passed. Managed Chromium blocked file URLs before execution. Double-click remains unverified.

```
b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403  Veilwards_P-VIS-02-P07-P02-P03-C02_Solo.html
c569e5855e05e7f673c5778eda1c2855569161ed48275c58b14ef5e7ca8d540d  Veilwards_P-VIS-02-P07-P02-P03-C02_review.zip
```

## Reproduction

From this verification directory, with Python, NumPy and SciPy, replay the saved checks.

```sh
tar xzf traces.tar.gz
python3 contact.py
python3 fit.py
python3 check.py
python3 audit.py
```

For fresh captures, place this directory at ../closure/verification relative to the C02 checkout. Save the C01 standalone as ../closure/c01.html (SHA-256 3911f7ec20085254f3e9dbd16291c4498370145826c0dd2fff28e86288008d05). Install three@0.180.0 and playwright-core@1.66.1 in the parent folder. Use /usr/bin/chromium. Extract the retrieved ZIP into ../closure/out/offline. Run from C02 source.

```sh
git rev-parse HEAD HEAD:src HEAD:src/engine
python3 tools/build_infantry.py ../node_modules/three/build
node tools/infantry_spear.cjs
node tools/infantry_archer.cjs
node tools/infantry_lanes.cjs
v=../closure/verification
o=../closure/out
mkdir -p "$o/log" "$o/views"
for t in c01 c02; do
 node "$v/review.cjs" "$t" trace "$o"
 node "$v/review.cjs" "$t" photos "$o"
 node "$v/detail.cjs" "$t" photos "$o"
 node "$v/extend.cjs" "$t" reg "$o"
 node "$v/foot.cjs" "$t" reg "$o"
done
node "$v/paint.cjs" c02 photos "$o" > "$o/log/paint.log"
node "$v/special.cjs" c02 photos "$o" > "$o/log/special.log"
cd "$o"
tar xzf ../verification/traces.tar.gz log/ref-reg.jsonl
python3 ../verification/check.py
python3 ../verification/audit.py
node ../verification/decode.cjs
node ../verification/launch.cjs
```
