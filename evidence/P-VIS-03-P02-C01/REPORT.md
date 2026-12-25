# P-VIS-03-P02-C01 · Slim miniatures for owner review

[Download the offline Solo HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/d1952cf6d7234f5ced3962cd7a07ec452ba190c6/artifacts/P-VIS-03-P02-C01/Veilwards_P-VIS-03-P02-C01_Slim_Miniatures_Solo.html) · [Source](https://github.com/dorgesilas/Veilwards/tree/c6ca8cee4ee62f8b3256bb61312b6ef2bab0b8de/src/experiments/miniature/slim) · [Assignment](https://github.com/dorgesilas/Veilwards/blob/2c19c2cb276b62bacd43f32fcdaa777cee48dd76/scrolls/P-VIS-03/P02-C01/IMPLEMENTATION.md) · [Evidence](https://github.com/dorgesilas/Veilwards/tree/caae643a5ab0048f381774411269de185b488757/evidence/P-VIS-03-P02-C01) · [Checksums](SHA256SUMS)

Vanguard and Spearman keep their original heights. The widest part of the tunic is now the hem. The shoulders tuck into it and the pale swept helmets retain their distinct profiles. At rest, the weapon-side grip projects a little beyond the cloth. The free sword arm disappears into the tunic. A reaching arm reads as one strip of the same color. Small dark facets from the overlapping lower helmet remain visible at the neckline in close-up. At RTS distance the heads and weapons stand out more clearly than the thin feet. Some viewing angles still hide one foot or a grip behind another figure.

| Delivered P02 | Slim C01 |
|---|---|
| ![Vanguard before](before/vanguard.png) | ![Vanguard after](after/vanguard.png) |
| ![Spearman before](before/lancer.png) | ![Spearman after](after/lancer.png) |
| ![Point before](before/vanguard50.png) | ![Point after](after/vanguard50.png) |
| ![Thrust before](before/lancer40.png) | ![Thrust after](after/lancer40.png) |

**Known overlap remains.** After the second sword attack, Break away and retargeting, Vanguard slots 2 and 4 briefly intersect at 4.28 s. Both builds report station centers 0.021892 tiles apart and displayed centers 0.018594 apart. Slimmer bodies cannot resolve that spacing. Station allocation and collision stay unchanged. [Before](before/overlap.png) · [After](after/overlap.png)

## Try it

Save the HTML and open it in a WebGL 2 browser. Choose Vanguard or Spearman. March, Reverse and Stop show the steps. Targets places two wisps. Attack orders the chosen lane, or tap a wisp to change targets. Tap terrain to move, drag to pan, right-drag or use arrows to orbit, and use the wheel or +/− to zoom. RTS restores the gameplay span. Reset restores both five-member Alphas. Reset + ridge also sends the selected group uphill.

## Matched frames

Open the original PNGs at full size. Both pages ran offline in Chromium at 1280 × 720, DPR 1, with the same scene and lighting. Formation pairs share span 16.6, camera center (−0.5, −0.6) and yaw 0°, 90° or 180°. In the paired march both classes received their own lane order and advanced 24 ticks. Each tick is 40 ms. Close-ups use span 2.4 and the same role-relative framing in each build.

| View | P02 | Slim C01 |
|---|---|---|
| Front, side, back | [Front](before/idle-0.png) · [Side](before/idle-1.png) · [Back](before/idle-2.png) | [Front](after/idle-0.png) · [Side](after/idle-1.png) · [Back](after/idle-2.png) |
| March at 0.96 s | [Front](before/march-0.png) · [Side](before/march-1.png) · [Back](before/march-2.png) | [Front](after/march-0.png) · [Side](after/march-1.png) · [Back](after/march-2.png) |
| Vanguard movement | [March](before/march.png) · [Reverse](before/reverse.png) · [Turn](before/turn.png) · [Stop](before/stop.png) · [Arrival](before/arrival.png) | [March](after/march.png) · [Reverse](after/reverse.png) · [Turn](after/turn.png) · [Stop](after/stop.png) · [Arrival](after/arrival.png) |
| Sword | [Windup](before/vanguard46.png) · [Point](before/vanguard50.png) · [Return](before/vanguard54.png) · [Settle](before/vanguard61.png) | [Windup](after/vanguard46.png) · [Point](after/vanguard50.png) · [Return](after/vanguard54.png) · [Settle](after/vanguard61.png) |
| Spear | [Carry](before/lancer28.png) · [Lower](before/lancer33.png) · [Thrust](before/lancer38.png) · [Extend](before/lancer40.png) · [Recover](before/lancer44.png) · [Ready](before/lancer55.png) | [Carry](after/lancer28.png) · [Lower](after/lancer33.png) · [Thrust](after/lancer38.png) · [Extend](after/lancer40.png) · [Recover](after/lancer44.png) · [Ready](after/lancer55.png) |

## Measured geometry

[Vertex measurements](dimensions.json) give width × depth × height in tiles. Extents use actual polygon vertices, so some diameters are smaller than twice the authored radius. Head includes the lower shell. The sleeve row measures local cross-section with its axial coordinate normalized to the joint span, including overlapping ends. The JSON also records each posed segment's three dimensions.

| Part | P02 | Slim C01 |
|---|---|---|
| Tunic | .2500 × .2283 × .240 | .1500 × .1370 × .240 |
| Mantle | .3000 × .2359 × .087 | .1140 × .1027 × .062 |
| Vanguard head | .2069 × .2291 × .166 | .1345 × .1489 × .166 |
| Spearman head | .2069 × .2291 × .192 | .1345 × .1489 × .192 |
| Boot | .078 × .104 × .114 | .039 × .052 × .114 |
| Sleeve | .0624 × .0608 × 1.32 spans | .0312 × .0304 × 1.32 spans |
| Sword | .087 × .032 × .3585 | .087 × .032 × .3585 |
| Spear | .0594 × .0339 × .708 | .0594 × .0339 × .708 |

The four requested cross-section ratios are 60%, 65%, 50% and 50%. The mantle shrinks further to keep the shoulders inside the hem. Boot centers move from ±.052 to ±.031, with a .024 gap between the feet. The contact oval shrinks from .37 × .28 to .24 × .21. The spear rests more upright at .22 radians from vertical, previously .44, to tuck its second grip closer to the chest. Its tip sits higher in standby. Ready pitch stays 1.45 and grip separation stays .145. The sword keeps its original pitch keys.

### Full silhouette

Maximum per-axis extent across five members in each body's yaw frame. Includes mantle, arms, boots and any lift or bounce. Excludes ground shadow, banner and HUD. The right column adds the weapon. Each cell gives P02 → C01.

| Pose | Figure | Equipped |
|---|---|---|
| Vanguard idle | .3371 × .2535 × .505 → .1671 × .1566 × .505 | .3624 × .3409 × .505 → .2072 × .2465 × .505 |
| Vanguard march | .3371 × .2535 × .514 → .1671 × .1601 × .514 | .3624 × .3409 × .514 → .2072 × .2500 × .514 |
| Spearman idle | .3262 × .3038 × .531 → .1765 × .1680 × .531 | .3314 × .4368 × .6689 → .1965 × .2418 × .7071 |
| Spearman march | .3262 × .3038 × .540 → .1765 × .1715 × .540 | .3314 × .4368 × .6779 → .1965 × .2453 × .7161 |

The shared unlit material multiplies vertex paint, material color and instance tint. Across all ten figures in both poses the tunic, mantle and four sleeve segments resolved to one sRGB value per role, #e97060 or #3eb6bc. P02 tunic and mantle alone yielded 62 and 55 distinct values. Interior pixels in the close-ups also contain the two expected colors. Antialiasing at edges and scene overlays can change individual pixels. In the sword point PNG, tunic (669,260) and reaching sleeve (705,242) both read RGB (233,113,97). In the spear extension PNG, tunic (786,381) and sleeve (835,389) read (64,183,189) and (65,183,189). These are zero-based PNG coordinates. The one-level red difference is at rendered pixel level, with identical input paint.

## Verification

The [40-checkpoint schedule](../../tests/miniature/slim/browser.py) compares both HTML builds against the accepted C02 page with the same two-Alpha fixture. Each checkpoint matched the recorded simulation fields including positions, headings, orders, targets, HP, attack counts, movement and route length. The two miniature traces also matched for all member fields except the intentionally excluded weapon tip. [P02 trace](before/trace.json) · [C01 trace](after/trace.json) · [Browser log](review.log)

- The original probe checks nav membership, .44 footprint radius, stats, two five-member Alphas at full HP, no Bravo, banners, health pills, single main pass and render purity. Only the boot center expectation changed. Both casualty paths, survivor orders, both down, repeated resets, ridge, turn, arrival and target switching ran. Mouse and [portrait touch emulation](portrait.png) cover role selection, one order per tap, ground and target input. No physical device was tested.
- 13,360 pose samples and 13,280 phase checks covered upright roots, ground anchors, stepping, ready and swing. Maximum grip error was 0.0000004071 tiles and elbow mismatch 0.0000004366. The two grips follow one spear transform. Three members lowered their spears while two kept the compact response. The sword point and spear extension both exceeded .85 swing on the lead member. The displacement phase, cap, lift, stride, bounce, yaw, inset, lunge and event timing are unchanged.
- [Additional contact replay](contact.py) and [results](contact.log) sample 101 points along each blocked spear while any member is fully ready in the 85-tick lane attack. Within the first .55 tiles above each peer's ground the minimum horizontal distance to a peer axis increased from .12452 to .26132 tiles. This sampled check covers that lane and time window only. An initial diagnostic assumed a .20 minimum in P02 and failed on the original geometry. The replay records both actual minima. It also captures the known overlap on the exact tick.
- [28 targeted gameplay checks](targeted.log) and [7 Training Ground containment checks](training.log) passed with zero skips. The [earlier Showcase portrait tap failure](../P-VIS-03-P01-C01/REPORT.md) at tests/visual-integration.browser.mjs line 139 involved a rotation overlay. That separate production case remains open and was outside this run.
- [Offline smoke](smoke.log) loaded the unmodified GitHub download via Playwright set_content with networking disabled. The extra [direct file test](file_smoke.py) exited 1 with ERR_BLOCKED_BY_ADMINISTRATOR on navigation. Direct file opening remains unverified here. No changes to browser policy.

## Build and reproduction

Tier 2 isolated experiment on experiment/p-vis-03-p02-c01-slim. The clean starting tip ccb7f25e9995ba81d262802fc54ac83d7809424a and P02 source 85e794b992e5490feb70dc153fd1a910105c0a04 both have src ac54c8a4aa61d3e67540fc29bae0a90f9dc04059. Before images use the [committed P02 HTML](https://github.com/dorgesilas/Veilwards/tree/3e1cdeae6e5dd32786fbee79af73b62666c64bc3/artifacts/P-VIS-03-P02), SHA-256 3d96292e1772c9333239eac9cd745f7e322c1ea1bba82d7fdb73610b8b76e5a6. C02 reference 599dfb95df4176e5a1529eaa05e3831b18d1af09 has HTML SHA-256 b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403. The harness verifies both hashes before instrumentation. An initial harness run checked C02 after inserting the fixture and failed. Hashing the untouched input corrected that setup error.

- Source c6ca8cee4ee62f8b3256bb61312b6ef2bab0b8de, src 2647c05e1a6c39ad549b5bf9167c85ebcbbedf70.
- Artifact d1952cf6d7234f5ced3962cd7a07ec452ba190c6, 2,586,269 bytes, SHA-256 **dfc6356cd6b7c7d911ae4077895d12b50ffd3e3b09be9f2ac02b95e39d481c23**. Working build, detached clean source build, committed file and immutable GitHub download are identical.
- Engine 637ba67b4e661681a80891a4956c9a92c4e7f53a and frozen infantry 4c5b19ca58414ba68aa473d036081b85669ccad7 remain identical to C02. Protocol 438 and Wire v10 remain unchanged. The only runtime additions are versioned model and motion inputs. P02 supplies the unchanged fixture, lab and panel. No change to mounted, older labs or production.
- The [normal build comparison](normal.py) ran from the directory containing base and clean worktrees. All seven products matched when comparing ZIP members and excluding only BENCHMARK_BUILD provenance. The index and peer transport matched byte for byte.

Use the exact source commit above for the embedded provenance. With Three.js 0.180.0 in /workspace/node_modules, Chromium, Python Playwright and playwright-core installed, the following reproduces the checks. The existing accepted C02 file was already present in dist here. It can be rebuilt with tools/build_infantry.py at the C02 commit. The supplemental scripts reside in the evidence checkout. Commands below exited 0. The direct file exception is recorded separately above.

```sh
B=/workspace/node_modules/three/build
python3 build.py
python3 tools/build_miniature_slim.py "$B"
python3 verify.py --test-name-pattern='Training Ground|formation|individual animation|occupancy|march speed|attack cadence|manual target|movement continuity|ordinary attack|regiment.*movement|lancer'
THREE_BUILD_DIR="$B" node --test tests/training-damage-containment.browser.mjs
python3 tests/miniature/slim/measure.py
python3 tests/miniature/slim/browser.py compare details controls
python3 tests/miniature/slim/browser.py performance
python3 evidence/P-VIS-03-P02-C01/contact.py
curl -fLsS https://raw.githubusercontent.com/dorgesilas/Veilwards/d1952cf6d7234f5ced3962cd7a07ec452ba190c6/artifacts/P-VIS-03-P02-C01/Veilwards_P-VIS-03-P02-C01_Slim_Miniatures_Solo.html -o /workspace/slim/download.html
cmp dist/*Slim* /workspace/slim/download.html
python3 tests/miniature/smoke.py /workspace/slim/download.html
```

## Rendering cost

Chromium 156.0.8078.79 with ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) at 640 × 360, DPR 1.
Each phase uses 16 measured 40 ms simulation steps after 8, 2 or 76 warmup steps for march, reverse or attack. Each wall-time sample includes update, render and a synchronous one-pixel WebGL readback. The five-member workload uses Vanguard. Ten includes both roles. Positions, simulation times and hit counts matched at every measured step. [Raw samples](performance.json) · [Run log](bench.log)

| Members | Action | Median ms P02 → C01 | Full scene calls P02 → C01 | Full scene triangles P02 → C01 |
|---|---|---|---|---|
| five | march | 112.3 → 313.0 | 16 → 16 | 13850 → 13850 |
| five | reverse | 85.7 → 138.0 | 16 → 16 | 13850 → 13850 |
| five | attack | 156.7 → 118.4 | 37–41 → 37–41 | 20378–20442 → 20378–20442 |
| ten | march | 108.4 → 106.2 | 20 → 20 | 17380 → 17380 |
| ten | reverse | 134.7 → 199.2 | 20 → 20 | 17380 → 17380 |
| ten | attack | 129.4 → 46.8 | 41–45 → 41–45 | 23908–23972 → 23908–23972 |

The same five or seven nonempty miniature batches submitted 3,310 or 6,560 triangles respectively. Per figure, body 256, two boots 24, four sleeve segments 320 and a 60-triangle sword or 48-triangle spear total 660 or 648 plus two for the shadow. The geometry and instance buffers still occupy 57,644 bytes across two materials. These software-renderer results are sensitive to system load. They do not predict hardware or mobile frame rates.

Stopped for owner review. No integration, promotion or other class changes.
