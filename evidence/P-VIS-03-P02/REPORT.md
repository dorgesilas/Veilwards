# P-VIS-03-P02 · Owner visual review

[Download the standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/3e1cdeae6e5dd32786fbee79af73b62666c64bc3/artifacts/P-VIS-03-P02/Veilwards_P-VIS-03-P02_Miniature_Anatomy_Solo.html) · [Source](https://github.com/dorgesilas/Veilwards/tree/85e794b992e5490feb70dc153fd1a910105c0a04/src/experiments/miniature) · [Evidence](https://github.com/dorgesilas/Veilwards/tree/d503e15f5cc66e9772c933b1a3dbf6f0115b6744/evidence/P-VIS-03-P02) · [Contract](https://github.com/dorgesilas/Veilwards/blob/e3b3111b3b71eab114e71288ef6744dce26fdc25/scrolls/P-VIS-03/P02/IMPLEMENTATION.md)

![Both groups at RTS scale](idle.png)

At gameplay distance the pale helmets and dark collars give each group five distinct heads. The warm red and cool teal blocks separate the roles. The spear line reads most clearly when lowered. At some angles neighboring bodies obscure weapons and the banner badges can overlap. Review the collective silhouette first, then inspect the grips below.

**Known overlap.** After the second sword strike, Break away and a target change, Vanguard slots 2 and 4 briefly intersect. At 4.28 s the displayed centers were 0.018594 tiles apart. Their underlying stations were already only 0.021892 tiles apart. See poseChecks.closest in [trace.json](trace.json). The [nearby frame](break.png) is at 4.20 s. Formation behavior remains unchanged. This remains an open visual defect.

## How to play

Save the HTML and open it offline. Choose Vanguard (default) or Spearman. Tap ground or a dummy to order only that group. Targets places stationary wisps at (7,8) and (10,8). Attack chooses the selected lane. Try March, Reverse, Stop and Break away. Drag to pan, right-drag or use arrows to orbit, wheel or +/− to zoom. Reset restores both groups. Reset + ridge also sends the selected group uphill.

## Browser frames

Offline Chromium WebGL captures at 1280×720, DPR 1, span 16.6 unless marked. Links give seconds of simulation after each reset, in 0.04 s steps. The [browser test](../../tests/miniature/browser.py) advances the simulation with the normal renderer and a [measurement probe](../../tests/miniature/probe.js). No interpolated screenshots.

- Compare at 640×360 with the same camera [C01 A](C01.png) · [P02 Vanguard](P02-five.png) · [P02 default](P02-ten.png). Idle orbit at 0 s [0°](angle0.png) · [90°](angle1.png) · [180°](angle2.png) · [270°](angle3.png). [Touch portrait](portrait.png) at 390×844.
- Vanguard [march 1.52](march.png) · [reverse 1.68](reverse.png) · [turn 2.36](turn.png) · [stop 2.76](stop.png) · [diagonal 3.80](diagonal.png) · [arrival 8.60](arrival.png).
- Spearman [ridge 1.48](ridge.png), then reset [march 0.96](spearMarch.png) · [turn 1.80](spearTurn.png). Separate run [east 1.00](east.png) · [south 2.12](south.png) · [stop 2.72](halt.png).
- Spearman [carry 1.12](carry.png) · [lower 1.32](lower.png) · [thrust 1.52](thrust.png) · [extend 1.60](extend.png) · [retract 1.72](retract.png) · [ready 2.20](ready.png) · [sustain 2.76](sustain.png) · [repeat 3.40](repeat.png) · [interrupt 3.56](interrupt.png) · [leave 5.08](leave.png).
- Vanguard [approach 1.36](swordMarch.png) · [windup 1.84](swordWind.png) · [strike 2.00](point.png) · [return 2.16](swordReturn.png) · [recover 2.80](recover.png) · [repeat 4.00](second.png) · [break 4.20](break.png) · [retarget 5.60](switch.png).
- Diagnostic span 2.4, same attack schedule. Sword [idle](vanguard.png) · [1.72](vanguard43.png) · [1.84](vanguard46.png) · [2.00](vanguard50.png) · [2.16](vanguard54.png) · [2.44](vanguard61.png). Spear [idle](lancer.png) · [1.12](lancer28.png) · [1.32](lancer33.png) · [1.52](lancer38.png) · [1.60](lancer40.png) · [1.76](lancer44.png) · [2.20](lancer55.png).

## Model and motion decisions

One shared vertex-colored 3D recipe uses a tapered tunic (radius 0.125 to 0.096), a flared wine or navy mantle 0.30 wide and recessed helmet roots. The featureless beveled ivory helmet is rounder than the pointed pale cyan one. Heights are 0.505 and 0.531 tiles versus 0.465 in C01. Dark boots changed from 0.082×0.088×0.115 to 0.078×0.114×0.104, about 30% taller with a smaller footprint. Soft oval shadows remain.

The C01 inset, stable squad ID × 8 + slot key and distance phase remain. Gait advances 10 radians/tile above 0.14 tiles/s, capped at 2.5 tiles/s. Step ±0.054, lift 0.017, bounce 0.009, attack offset 0.082 × swing. The torso stays upright and yaw follows the short arc at 29–35 radians/s.

Two overlapping tapered rounded segments per sleeve meet at an authored elbow. The weapon transform defines the forearm contact points. Sword tilt from vertical moves from 0.44 radians through 0.07 on windup to 1.49 on strike. The 0.592 shaft plus point has radius 0.010–0.012 and grips 0.145 apart. Pitch moves from 0.44 to 1.45 with 0.064 × positive swing × readiness axial travel. Existing memberSpearReady clearance lowered three spears in the tested lane. Two blocked members stayed upright with a short 0.025 response. Individual attack gestures retain their stagger. No new combat clock or authority.

## Verification

The fixture validates each recruited pair, retires and removes Bravo before simulation, then rebuilds labels and navigation for Alpha IDs 0 and 1 at (7,5) and (10,5). Each has five members, 145 HP, damage 31.48148148148148, interval 2, speeds 2 and 2.2, ranges 1.45 and 1.9 and navigation radius 0.44.

- All 40 sampled state comparisons matched accepted C02 with the same fixture and commands. Fields include time, accepted order IDs, HP, position, headings, member count, life, hits, main attacks, attack timer, target, route length, occupancy multiplier, velocity and retirement. Only the two Alphas occupied navigation at reset. One main pass, ten distinct members and two banners were observed.
- [Half damage](damage.png) left eight visible. [Lethal damage](fallen.png) left five and one banner. The [Spearman](survivor.png) and [Vanguard](swordAlone.png) remained usable for 28 and 27 seconds respectively after losing the other group. Both down froze the empty field. Reset restored both. Mouse and emulated touch delivered one order to the selected role, exercised repeated presets and confirmed survivor selection.
- 13,360 member samples and 13,280 phase checks. Maximum grip and elbow errors were 4.44×10⁻⁷ and 4.23×10⁻⁷ tiles or less. Boot anchors, torso core clearance, repeated render phase and attacks were checked. No obvious detached heads, elbow seams, persistent hovering or gait resets in inspected frames. Sampling cannot exclude brief snaps, mesh or weapon intersections between frames or at other angles.
- [Named tests](TESTS.md) passed 28/28 scoped regressions and 7/7 training containment cases. The [prior portrait Showcase failure](../P-VIS-03-P01-C01/REPORT.md) at tests/visual-integration.browser.mjs:139 involved the rotation overlay intercepting a tap. That production case was outside this rerun and remains unresolved.
- [Browser log](browser.log), trace and [timings](performance.json) survived interruption through all three performance runs and equality checks. The original process exit status was lost. A separate rerun of the downloaded HTML smoke passed with exit 0, offline, including role selection, orders, resets and error checks. Playwright loaded the unmodified HTML text via set_content. Direct file opening, physical touch devices and hardware GPU performance remain unverified.

## Cost

Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, 640×360 DPR 1, same RTS camera. Each phase warms up for 8, 2 and 76 steps respectively, then measures 16 frames. Milliseconds include update, render and synchronous pixel readback. Counts cover the scene. Five-member runs matched time, positions and hits. Both groups received orders for the ten-member workload.

| Run | March median ms | Reverse ms | Combat ms | Open calls / triangles | Combat calls / triangles |
|---|---:|---:|---:|---|---|
| C01 A five | 86.75 | 94.30 | 110.35 | 14 / 11,610 | 35–39 / 18,138–18,202 |
| P02 five, test only | 87.85 | 92.30 | 88.40 | 16 / 13,850 | 37–41 / 20,378–20,442 |
| P02 ten | 110.75 | 98.60 | 91.75 | 20 / 17,380 | 41–45 / 23,908–23,972 |

Software timings vary substantially, including a 367.7 ms reversal sample for P02 five. No mobile FPS inference. Seven instanced batches, two materials, 57,644 bytes of geometry and instance buffers excluding renderer overhead and other scene assets. Body 256 triangles, boots 12 each, arms 160 each, sword 60 or spear 48 yield 660 or 648 per soldier plus two for shadow. Zero atlas bytes, no sprite baking.

## Reproduction and provenance

Isolated branch experiment/p-vis-03-p02-miniature-anatomy began at clean C01 delivery 3eeb14ec511d5933f39d9f32518e1d8980a1aaa6, source b9babb73636dcb984dd1a7406b4d6b5ca4383667, src tree 4241e2436a00c892b7571d1685813fe7fe54335f. C01 artifact 252ac770cc72e5452c3faf01bc814ec00eed3e3f SHA-256 ae26a648717c2855c3df45aa8a0989dcee7ae5e6016147968f2d44a8b1675177. Engine 637ba67b4e661681a80891a4956c9a92c4e7f53a and infantry 4c5b19ca58414ba68aa473d036081b85669ccad7 unchanged. Protocol 438, Wire v10. Ordinary python3 build.py products at baseline and P02 matched across seven outputs after unpacking ZIPs and excluding BENCHMARK_BUILD provenance.

P02 source 85e794b992e5490feb70dc153fd1a910105c0a04, src tree ac54c8a4aa61d3e67540fc29bae0a90f9dc04059. Artifact 3e1cdeae6e5dd32786fbee79af73b62666c64bc3, 2,586,132 bytes. Clean source rebuild, working build, committed HTML and GitHub download matched byte for byte. SHA-256 **3d96292e1772c9333239eac9cd745f7e322c1ea1bba82d7fdb73610b8b76e5a6**. Evidence d503e15f5cc66e9772c933b1a3dbf6f0115b6744 includes [checksums](SHA256SUMS).

Run from a clean P02 source checkout with Chromium and Python Playwright installed. The builder embeds Three.js 0.180.0. Reference C02 HTML SHA-256 b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403.

```sh
npm install --prefix /tmp/ab three@0.180.0
git worktree add --detach /tmp/reference-c02 599dfb95df4176e5a1529eaa05e3831b18d1af09
(cd /tmp/reference-c02 && python3 tools/build_infantry.py /tmp/ab/node_modules/three/build)
python3 build.py
python3 tools/build_miniature.py /tmp/ab/node_modules/three/build
cp /tmp/reference-c02/dist/*P03-C02* dist/
python3 verify.py --test-name-pattern='Training Ground|formation|individual animation|occupancy|march speed|attack cadence|manual target|movement continuity|ordinary attack|regiment.*movement|lancer'
THREE_BUILD_DIR=/tmp/ab/node_modules/three/build node --test tests/training-damage-containment.browser.mjs
python3 tests/miniature/browser.py
curl -fL https://raw.githubusercontent.com/dorgesilas/Veilwards/3e1cdeae6e5dd32786fbee79af73b62666c64bc3/artifacts/P-VIS-03-P02/Veilwards_P-VIS-03-P02_Miniature_Anatomy_Solo.html -o /tmp/p02-download.html
cmp dist/*P02_Miniature* /tmp/p02-download.html
python3 tests/miniature/smoke.py /tmp/p02-download.html
```

Stopped for owner visual review. No production integration or release.
