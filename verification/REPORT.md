# Veilwards · Captain corrections C01

**Owner review pending.** [Offline Training](https://raw.githubusercontent.com/dorgesilas/Veilwards/73bdaa4f8f3e652cf7f96c126b6b6a58e0c9e56b/Veilwards_P-VIS-02-P07-P02-P03-C01_Solo.html) · [35 paired views and Training ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/73bdaa4f8f3e652cf7f96c126b6b6a58e0c9e56b/Veilwards_P-VIS-02-P07-P02-P03-C01_review.zip) · [GitHub files](https://github.com/dorgesilas/Veilwards/tree/73bdaa4f8f3e652cf7f96c126b6b6a58e0c9e56b)

Extract the archive and run `python3 -m http.server 8765 --bind 127.0.0.1` there. Open http://127.0.0.1:8765/review.html and use ← and →. In Training, choose Battle and watch groups 1, 2 and 5. Captains restores the lineup.

![Matched front views](gallery.png)

## What to look for

- Mira’s raised chestnut sweep overlaps a shorter return and two temple curls. Check Front and Portrait, then Side and Rear for the rolled lip and recessed purple hood. The four healers have a taller arched hood around the original spherical face. The staff crosses Mira’s face in Angle. Banners obscure parts of the staff and hair in some standard views. The gallery labels the captures with banners suppressed. Bright views use an imposed pale checkerboard in the harness.
- Robe and hood use #79508E, with lighter folds shaded from that channel. Sash, sleeves and edging use #F2E8D2. The former rose key remains editable. Summed submitted triangle areas in local units, including both sleeves, give purple/cream of 0.693/0.282 on Mira and 0.971/0.286 on each follower. These are surface areas including internal folds, not screen coverage. All 26 edits and resets passed, including shared colors and unrelated cache isolation. Alternate ownership tinted both kits. Hit flash retained the white captain and warm follower faction channels with accent defaults intact.
- Bran’s old palm socket was .025 forward of the mitten center in arm-local Z. Moving the arm also moved its socket. In sword coordinates the first contact was the guard’s upper plane at −.066. Six submitted mitten vertices were inside the guard at Battle start. Maximum observed intrusion was .00555. C01 puts the palm at (−.140, −.229, −.002) and seats it halfway from guard to pommel at .0165 before scale and rotation. The .94 sword, .018 arm offset, cuff, hand mesh and stroke orientation are retained.
- Across 1,628 matched Bran samples the smallest mitten separations from guard and pommel exceeded .0325 and .0311 sword units. No unintended hand or wrist overlap with blade, guard or pommel was measured. The handle intentionally passes through the mitten. The grip midpoint is inside its convex hull. The cuff clears the guard and blade on an oblique separating plane and clears the pommel vertically. See [mesh checks](compare.py) and [measurements](log/compare.log). These use transformed submitted vertices and convex bounds. A projected overlap in a single image is possible. Samples include rest, walking, reversal, stroke onset, peak and recovery at 100% and 130%. The stable carry uses a forward cue with no separate negative swing in this fixture.
- Kael’s low central hairline and broad side locks frame the unchanged round face. Rear panels, mantle and spear are retained. Compare Attack, Cooldown and Second. Default thrusts began at ticks 8, 128, 248 against target 2 and 368 against target 5. Readiness was .987, 1, 1, 1. The forced blocker gave an upright bash at 128. The lowered peer cleared at 0, obstructed at 65 when level and cleared again at 155. No latch reversal occurred within a locked stroke. The 100/130 case still blocks after tick 35. Uneven 70/100 sampling retained four thrusts, with a maximum readiness step of .630. Shaft, grip and tip matrices matched P03 exactly, retaining the .67 width ratio relative to P02.

## Tier 3 checks

Matched P03 across 430 Battle, 340 walk, 124 uneven Battle, 104 uneven walk and three 210-frame clearance/scale runs. Packed state digests, health, targets, cooldowns, arrivals, redirect, headings, root and leg records, boot fingerprints, torso transforms, poles and cloth matched. Wren, Knight study, ordinary soldiers outside the healer changes and unaffected weapons matched. The fixture moves the controlled Lancer after its recorded root, so those peer socket errors were compared directly to P03. Staff residual stayed below 0.00000024. Heals at ticks 0, 120, 240 and 360 left group 4 at 110.39474, 128.28947, 146.18421 and 165.92895 HP. The frozen C05 trace retained in P03 evidence matched all 665 Regiment frames including flags. Regiment PNGs matched SHA-256 d3126248b11694f7fb94bc190b557666eb5320c96251f4a506b633d4441b8313. Spear, archer and lanes suites passed.

| Training | Calls | Triangles P03 → C01 | Visible bytes P03 → C01 | Infantry batches | Materials |
|---|---:|---:|---:|---:|---:|
| Lineup and march | 128 | 60,528 → 62,120 | 739,501 → 804,553 | 45 | 29 |
| Battle and heal | 193 | 69,432 → 71,024 | 949,741 → 1,014,793 | 45 | 38 |
| Recovery | 169 | 69,048 → 70,640 | 948,589 → 1,013,641 | 45 | 35 |
| Regiment | 79 | 61,180 → 61,180 | 201,450 → 201,450 | 15 | 15 |

Calls, batches and materials matched. Combat counters use the stepped attack probe. Chromium SwiftShader only. No physical GPU, mobile, WAN, exhaustive inter-model collision or new fullscreen tests. Camera, edge pan, simulation, Protocol 438 and Wire v10 are unchanged by source comparison. No production integration or mounted work.

## Identities and retrieval

| Item | Git identity |
|---|---|
| Scroll and six hash-checked references | 7ebd464fee20e59e44fd3165722c475e130a720e |
| P03 runtime / src | cab3fc9791da654c6ecc20dcf47430593a368b65 / dede0735269ce3ae9e63ce8aeb06e619673f70e0 |
| P03 artifact / evidence | 44b479324b65448c9f0dc8827c1880cf2bfbb38e / c556936be85cf55d9e73e30445381dc2fc5a4fe2 |
| Frozen C05 / src | d9968809ae3ca7f658c64331844f1f7edb8df755 / ea0cb23b2a119084fcafe36c9a4849835b9c249b |
| [C01 source](https://github.com/dorgesilas/Veilwards/commit/9663ca25f4e866ccc5184267a7b998a08b039eb8) / src | 9663ca25f4e866ccc5184267a7b998a08b039eb8 / d27bce02be103a2805781161b5ad2bebeda30767 |
| Shared src/engine | 637ba67b4e661681a80891a4956c9a92c4e7f53a |
| C01 artifact | 73bdaa4f8f3e652cf7f96c126b6b6a58e0c9e56b |

The seven-file source diff covers captains.part, the lab heading, build assembly and four tool paths. Verification captures used the same code as the clean build with only BENCHMARK_BUILD provenance differing before commit. Two clean checkouts produced identical HTML. Fresh Git retrieval matched both hashes and extracted Solo matched the clean build. All 35 pairs decoded and fit 375px. Loopback with external requests blocked loaded 25 figures, one request, zero page errors. Sliders and reset passed. Managed Chromium blocked file URLs before execution, so double-click remains unverified.

```
3911f7ec20085254f3e9dbd16291c4498370145826c0dd2fff28e86288008d05  Veilwards_P-VIS-02-P07-P02-P03-C01_Solo.html
fd023df3da7505ce6c9d054e96bb174652c9cd7d8861520a189ab0735189e178  Veilwards_P-VIS-02-P07-P02-P03-C01_review.zip
```

## Reproduce

For saved data run the following in this verification directory with NumPy and SciPy.

```sh
tar xzf traces.tar.gz
python3 compare.py
python3 regiment.py
python3 audit.py
```

For fresh captures use the C01 source checkout with this directory at ../verification and the immutable P03 Solo at ../base.html (SHA-256 d3526ac4306ad10334d8cdaee6cdc47bec710421815bbac55af21f1831300723). Install three@0.180.0 and playwright-core@1.66.1 in the parent directory. Use /usr/bin/chromium. Run attack last for stepped combat views. Extract the retrieved ZIP to ../out/offline.

```sh
git rev-parse HEAD HEAD:src HEAD:src/engine
python3 tools/build_infantry.py ../node_modules/three/build
node tools/infantry_spear.cjs
node tools/infantry_archer.cjs
node tools/infantry_lanes.cjs
mkdir -p ../out/views ../out/log
for tag in base c01; do
 node ../verification/review.cjs "$tag" trace ../out
 node ../verification/review.cjs "$tag" photos ../out
 node ../verification/bright.cjs "$tag" photos ../out
done
node ../verification/special.cjs c01 photos ../out > ../out/log/special.log
node ../verification/paint.cjs c01 photos ../out > ../out/log/paint.log
node ../verification/extend.cjs c01 reg ../out
for tag in base c01; do node ../verification/attack.cjs "$tag" photos ../out; done
cd ../out
tar xzf ../verification/traces.tar.gz log/ref-reg.jsonl
python3 ../verification/compare.py
python3 ../verification/regiment.py
python3 ../verification/audit.py
node ../verification/decode.cjs
node ../verification/launch.cjs
```
