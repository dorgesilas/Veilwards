# P-VIS-03-P01-C01 · One Vanguard stack with stepping feet

[Download offline Solo](https://raw.githubusercontent.com/dorgesilas/Veilwards/252ac770cc72e5452c3faf01bc814ec00eed3e3f/artifacts/P-VIS-03-P01-C01/Veilwards_P-VIS-03-P01-C01_Visual_Direction_AB_Solo.html) · [Source](https://github.com/dorgesilas/Veilwards/tree/b9babb73636dcb984dd1a7406b4d6b5ca4383667/src/experiments/direction/c01) · [Correction scroll](https://github.com/dorgesilas/Veilwards/blob/804051c183753a01fee35f18a8f85e2add6d6811/scrolls/P-VIS-03/P01-C01/IMPLEMENTATION.md)

Save the link as HTML and open it in a WebGL 2 browser. One simulation controls **Alpha alone, with five swordsmen at full health**. Tap either field to move, or choose Targets and tap a wisp to attack. March then Reverse tests the turn. Use ↶ or ↷ to inspect from the side, +/− to zoom, RTS to restore normal scale, and Compare to leave focus mode. Reset and Ridge create fresh drills.

![Single stack in the two views at the default span of 16.6](after3.png)

## What changed

The training fixture recruits normally, retires Bravo and removes that final roster entry before the first tick. It reconciles controls, invalidates navigation and only issues an order when exactly one live Alpha is available. This follows the training movement lab pattern and keeps even roster-wide operations from seeing Bravo. After lethal damage the lab stops advancing simulation until a deliberate reset. This prevents the usual party wipe and Last Stand sequence from restoring Alpha. The camera and comparison controls remain available. The two original stationary training targets are optional.

Alpha retains 145 HP, five slots, base damage 31.48148148148148, speed 2, 1.45 range, 2 s ordinary interval and 0.44 navigation radius. No stat compensation or changes to collision, attack timing, formations, backup upgrades, shared code or normal recruitment.

A uses the original rigid upper mesh with world yaw. One separate instanced batch holds the two original-size boots per soldier (0.082 × 0.088 × 0.115). The feet move in opposite local forward directions up to 0.054 tiles with up to 0.017 lift. Lateral centers stay at ±0.052. The only walking motion above the boots is up to 0.009 vertical bounce. The existing attack offset follows the staged member swing. The deterministic spacing inset, shared shadow, aim and terrain pivot remain common.

The stable member key seeds the phase. Above the 0.14 tile/s movement threshold, the phase advances 10 radians per tile of actual member travel with a 2.5 tile/s presentation cap. Amplitude follows speed with a 1/19 s smoothing time. At rest phase freezes and amplitude eases to zero. Turning, changing panels and orbiting never restart the cycle. A turns along the short arc while B selects a camera-relative direction immediately with the original small boundary margin.

## Before and after

The original P01 HTML was replayed first. Each drill starts with a reset. Times below are simulation seconds at 40 ms per update. Route end means the first empty route after the command, including the initial march period for Reverse. [P01 samples](before.json) and [C01 samples](after.json) store accepted squad IDs, initial routes and rows containing time followed by each squad's x, z, occupancy multiplier, movement velocity, remaining route length and hits.

| Same input | P01 Alpha | P01 Bravo | C01 Alpha |
|---|---:|---:|---:|
| March toward (7,11) | 6.12 | 7.00 | 5.72 |
| Ridge toward (7,11) | 6.12 | 7.00 | 5.72 |
| Reverse to (7,2) at 2.00 s | 7.48 | 6.60 | 7.56 |
| Attack first dummy, route end | 2.76 | 4.88 | 1.72 |
| First recorded hit | 2.44 | 4.60 | 1.56 |

P01 issued two accepted actions per command. On the open march the group destination allocator sent Alpha to (6,10) and Bravo to (7,11), both with initial diagonal legs. C01 issued one action and traveled straight from (7,5) to (7,11), averaging 1.05 tiles/s including acceleration and braking. Both builds peaked at 1.16 tiles/s, consistent with speed 2 times the regiment pace of 0.58. Open ground and Ridge retained multiplier 1 in both builds. Their time difference reflects different routes and turning. At reversal C01 had already reached z=7.0464 while both original units were at z=6. C01 traveled farther back and did not finish faster in that drill.

Combat reproduced genuine congestion. Both P01 units pursued the same target along the same approach. At 4.84 s their centers were 0.01408 tiles apart, well inside a combined navigation diameter of 0.88, and the allied multiplier was 0.4. C01's minimum was 1 throughout. Close combat can still bring members together, but there is no second detachment. Simulation speed and browser frame time are measured separately.

### Motion evidence

Chromium screenshots of the actual builds at 1280 × 720, equal 640 × 720 fields, DPR 1. The fixed-clock sequences use simulation time. They show poses rather than real-time frame pacing.

| Time | Delivered P01 | C01 | C01 first member stride | B row |
|---|---|---|---:|---:|
| 0 | [Idle](before0.png) | [Idle](after0.png) | 0 | 0 |
| 1.44 | [March](before1.png) | [March](after1.png) | −0.0275 | 14 |
| 1.52 | [March](before2.png) | [March](after2.png) | −0.0537 | 15 |
| 1.60 | [March](before3.png) | [March](after3.png) | −0.0369 | 16 |
| 1.68 | [March](before4.png) | [March](after4.png) | +0.0093 | 9 |
| 1.76 | [March](before5.png) | [March](after5.png) | +0.0482 | 10 |

- [Original poses](before-poses.json) · [Corrected poses](after-poses.json) · Detail frames [1](detail.png) [2](foot0.png) [3](foot1.png) [4](foot2.png) [5](foot3.png) [6](foot4.png)
- Reversal [1](reverse0.png) [2](reverse1.png) [3](reverse2.png) · Arrival [1](arrival0.png) [2](arrival1.png) [3](arrival2.png) · [Ridge](ridge.png)
- Attack [1](attack1.png) [2](attack2.png) [3](attack3.png) [4](attack4.png) · [Recovery](recovery.png) · [Strike](strike.png) · [Move interruption](interrupt.png) · [Retarget](retarget.png) · [Casualties](casualty.png) · [Defeat](dead.png)
- Orbit [90°](orbit4.png) [180°](orbit8.png) [270°](orbit12.png) · [Portrait focus](portrait.png)

## One-stack checks

[Trace of the 30 checkpoints](trace.json) · [File hashes](SHA256SUMS)

| Check | Active allied IDs in navigation | A bodies / B sprites | A feet | Shadows per view | Banner / health pill per view |
|---|---|---:|---:|---:|---:|
| Boot, full health | 0 (Alpha) | 5 / 5 | 10 | 5 | 1 / 1 |
| Reset, Ridge, march, turns, attack and retarget | 0 (Alpha) | 5 / 5 | 10 | 5 | 1 / 1 |
| 72.5 HP after 50% damage | 0 (Alpha) | 3 / 3 | 6 | 3 | 1 / 1 |
| Lethal, then 800 further 40 ms step attempts | Empty | 0 / 0 | 0 | 0 | 0 / 0 |
| Fresh Ridge after defeat | 0 (Alpha) | 5 / 5 | 10 | 5 | 1 / 1 |

The browser harness checked the actual roster, commandability, rebuilt navigation buckets, visible slots, unique IDs, instance counts and transforms. Bravo was absent from squad lookup and the simulation roster, leaving no second route, attacker or effects source. It counted independent banner submissions and health-pill paths. The scene renders the banner in each active pass and mirrors one canvas FX layer for both fields. Both batches consume the same member list, IDs 0–4 when full. Focus mode hides the other batch without advancing state. C01 retains the P01 controls and identifies the correction in the page title.

The C02 reference uses the same single-Alpha fixture, drill clock and orders as C01. Its gameplay and presentation code otherwise remain intact. Exact matches at all 30 checkpoints covered simulation time, accepted action count, ID, HP, x/z, heading, body heading, soldiers, alive state, hits, main actions, attack timer, target ID and route length. Rendering and view changes did not alter these values. The old two-stack data is a separate diagnostic. The harness drove both desktop panels, switched targets, repeated the drill controls twice, and issued moves from both panes and a target tap under 390 × 844 Chromium touch emulation. Each order reached Alpha once. Reset, Targets and view controls issue no orders.

There were 2,937 phase continuity checks. Changing views and orbiting at fixed time preserved a moving sample's phase, amplitude, row and yaw. The harness checked upright A transforms, no B roll relative to camera, both local foot offsets, the ground pivot after undoing the sprite depth offset, 16 directions including wrap, idle and every cyclic row. Five members alternated stride sign in the march sequence. The shortest sampled pair distance was 0.281 tiles at the movement interruption, versus 0.303 at the input stations. The tunic diameter is 0.25. No duplicate stack was present. In projection, the banner pole, blades and adjacent bodies can still overlap, especially from the side. Small feet are partly hidden by the hem and can be hard to distinguish head-on. B has softer pixel edges and discrete orientation and step changes at close zoom. Terrain steps at tile edges remain visible. Sampling does not rule out every transient intersection.

## Rendering measurements

[Raw samples](performance.json). Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader software rendering. Each mode starts a fresh one-stack March from the same camera at span 16.6, DPR 1 and a 640 × 360 canvas. The combined mode uses two 320 × 360 fields. Six warm-up frames then 20 timed frames per mode. Times include a 40 ms simulation step, render and synchronous single-pixel readback. P95 uses nearest rank. Counters are whole-frame totals.

| Mode | Median ms | P95 ms | Min–max ms | Calls | Triangles |
|---|---:|---:|---:|---:|---:|
| A only | 106.35 | 163.8 | 88.7–191.6 | 14 | 11,610 |
| B only | 93.80 | 119.4 | 54.8–148.1 | 13 | 10,560 |
| Combined | 158.75 | 214.5 | 121.4–216.3 | 27 | 22,170 |

A submits five 188-triangle bodies and ten 12-triangle boots in two calls. B submits five two-triangle quads in one call. Each field also draws five shared contact quads in one call. Software readback timings are noisy and distinct from simulated movement. No hardware or mobile performance conclusion follows.

B bakes the same geometry in two instanced submissions on startup at the game elevation. Each 96 × 96 cell has a common ground pivot and transparent margins. Columns 0–15 are camera-relative azimuths spaced 22.5° apart. Row 0 is neutral, 1–8 are half amplitude, 9–16 full. The nearest of eight cyclic phase bins wraps at the end of each band. The index is 16 × row + azimuth. All 272 cells had nonempty coverage with clear outer edges. The 1536 × 1632 RGBA8 linear texture has no mipmaps and uses 10,027,008 bytes (9.56 MiB) of texels plus a CPU byte copy. Temporary depth and 4× MSAA target storage and both bake instances are disposed after readback. Driver overhead was not measured. Bake and readback took 434.2 ms on the comparison page and 584.3 ms on the performance page, excluding subsequent texture upload. No per-tick baking.

## Reproduction and provenance

Tier 2 lab correction with deterministic comparison coverage. Branch `experiment/p-vis-03-p01-c01-stepping`. Protocol 438 / Wire v10.

| Item | Identity |
|---|---|
| Accepted underlying C02 | `599dfb95df4176e5a1529eaa05e3831b18d1af09` |
| Delivered P01 source / working tip | `f3ae883346125f11e91f10982de5647105be2608` / `4210477ad7934fe3edfea4d5145ce9f7700689c7` |
| P01 src tree | `5a7b20480306e2c2332a3c3e32b3ca0fe358522b` |
| Original HTML SHA-256 | `71b819b0ec65ea47d8c3148f407c90667580de71bfcbc60082047d61670fef88` |
| C01 source / src tree | `b9babb73636dcb984dd1a7406b4d6b5ca4383667` / `4241e2436a00c892b7571d1685813fe7fe54335f` |
| Unchanged engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| Unchanged accepted infantry | `4c5b19ca58414ba68aa473d036081b85669ccad7` |
| C01 artifact commit | `252ac770cc72e5452c3faf01bc814ec00eed3e3f` |
| C01 HTML SHA-256, 2,584,861 bytes | `ae26a648717c2855c3df45aa8a0989dcee7ae5e6016147968f2d44a8b1675177` |
| C01 evidence commit | `ef15e34945a59deb995932f646498f85b455de7a` |

Use a clean Git checkout because the builder embeds HEAD and tracked status. The C02 file used for comparison had SHA-256 `b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403`. With Python Playwright, Chromium and Node playwright-core available, reproduce from the experiment repository with the following commands.

```sh
npm install --prefix /tmp/ab three@0.180.0
git worktree add --detach /tmp/step-ref 599dfb95df4176e5a1529eaa05e3831b18d1af09
git worktree add --detach /tmp/step-src b9babb73636dcb984dd1a7406b4d6b5ca4383667
cd /tmp/step-ref
python3 tools/build_infantry.py /tmp/ab/node_modules/three/build
cd /tmp/step-src
python3 build.py
python3 tools/build_direction_c01.py /tmp/ab/node_modules/three/build
cp /tmp/step-ref/dist/*P03-C02* dist/
python3 tests/stepping_movement.py
python3 tests/stepping_browser.py
python3 verify.py --test-name-pattern='Training Ground|formation|movement continuity|attack cadence|Backup Archer|manual target|individual animation|occupancy|march speed'
THREE_BUILD_DIR=/tmp/ab/node_modules/three/build node --test tests/training-damage-containment.browser.mjs
```

Both C01 harnesses passed. The targeted regression passed 22/22 and Training damage browser tests passed 7/7. All seven normal build outputs from the P01 tip and C01 source matched after excluding the embedded BENCHMARK_BUILD revision line and comparing ZIP contents. Two clean C01 builds and the downloaded GitHub file matched byte for byte. The original P01 artifact, tests and evidence remain unchanged.

The unmodified downloaded HTML passed a separate offline Chromium smoke using Playwright set_content. Ground click, Targets, Attack, fullscreen A, fullscreen B and return to Compare completed without page or console errors. Local file navigation was blocked by this environment in P01, so a direct double-click launch remains untested. The [P01 baseline portrait Showcase failure](../P-VIS-03-P01/REPORT.md) concerned the production rotate dialog intercepting a tap. That unrelated suite was not rerun or changed. C01 portrait input was emulated. Physical mobile hardware, hardware GPU timing, synthetic larger populations and network play were outside this verification.

**Stopped for owner visual review.** No winner selected, production change, release or additional units.
