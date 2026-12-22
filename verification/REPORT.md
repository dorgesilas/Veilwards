# Captain benchmark · CAP-25

Tier 2 local presentation. Owner visual review pending. No production merge, release, roster expansion or artwork freeze.

## Provenance and reproduction

| Item | Git identity |
|---|---|
| C03 parent | 170bc2d87894a78a1a98d9682d51406f6eaf814a |
| C03 src | cd7b3b3bb95eca07870c4cea56363e88abe9d13c |
| C03 evidence and artifact | 8b0d808a2e7be389eefb1d6f882e543769c82a6b · d4f4b96c1c26037a6e76cfd945d7610ed1eac687 |
| C05 source and src | d9968809ae3ca7f658c64331844f1f7edb8df755 · ea0cb23b2a119084fcafe36c9a4849835b9c249b |
| P02-P01 source | 89ea7c50821d8a28d876dbf95c16e76cf160fa37 |
| P02-P01 src | 2dd60fcc69729a2bc36fb47a0121e4dd556c5013 |
| Shared engine | 637ba67b4e661681a80891a4956c9a92c4e7f53a |
| Artifact | 41d47ead21adcf11284f17f8e53caecc836a0e4a |
| Evidence | Current commit of this report on delivery/p-vis-02-p07-p02-p01 |

Protocol 438 / wire v10. Clean C03 worktree, branch heads, source identities and C03 checksum manifest verified. Its game files match the artifact commit. Reviewed [C03 report](https://github.com/dorgesilas/Veilwards/blob/8b0d808a2e7be389eefb1d6f882e543769c82a6b/verification/REPORT.md) and [build notes](https://github.com/dorgesilas/Veilwards/blob/8b0d808a2e7be389eefb1d6f882e543769c82a6b/verification/BUILD.md). The implementation branch starts on the C03 source. Delivery uses separate history.

```sh
git clone -b experiment/p-vis-02-p07-p02-p01 https://github.com/dorgesilas/Veilwards.git van
npm install --no-save three@0.180.0 playwright-core@1.62.1
cd van
git switch --detach 89ea7c50821d8a28d876dbf95c16e76cf160fa37
git status --short
python3 tools/build_infantry.py ../node_modules/three/build
sha256sum dist/Veilwards_P-VIS-02-P07-P02-P01_Solo.html
```

The clean detached rebuild, preview, downloaded HTML and game extracted from the downloaded archive matched byte for byte. The ZIP contains the standalone, review.html and the paired images. [Download checks](log/download.log) · [Manifest](../SHA256SUMS)

- HTML SHA-256 `e8071f98dc0b6f343fc2b335aca0ced766b5a4b928ed01575de2c4a6b79905e2`
- ZIP SHA-256 `6b36a53fa59c04b92e9d576ba2f0148d19dcbebe40120e6fd6cfa1f1342eb1bb`

## Bran and role scales

Only the default Vanguard Captain uses the new cached torso. It shares Standard pivots, limbs, mitts, grips, pose inputs and the unmodified sword. The helmet band and folded neck wrap pick up the coat color. A stepped metal guard sits opposite the sword, above a leather waist and split coat. A darker inner coat fills the split. Explicit profile overrides and the Knight study retain their original templates. The same type of geometry instance batch handles the new torso.

C03 deliberately bypasses gameplay appearance presets in Training. The initial preset test did not recolor Bran. The final candidate adds isolated Training swatches using the established Color Suite palette resolver and a separate cache key for edited Bran. The test changed all four channels, verified their resolved values and every other active palette, selected Bran, exercised hit flash and restored the originals. Flash and team tint take precedence over the local swatches. [Color sample](../views/van-paint.png) · [Hit flash](../views/van-flash.png)

The 70–100 and 100–130 sliders keep one-point increments. Reset restores 80 / 130. The anatomical ratio is 1.625. Gear relative to C05 is .80 and 1.30 × 1.05 = 1.365, with the usual base gear factor applied once. Regiments stay at 100%. The 504 model samples at idle, march and combat retained mesh IDs, state and role factors through endpoint and live changes. Maximum grip error was below 2.33 × 10⁻⁷ and minimum sampled weapon clearance was .00391. The 40 controlled follower comparisons matched C05 body, boots and props, including Archer bow and string. Desktop and emulated touch checks covered spawning, camera, drills, scrolling, scale persistence and reset. [Parity](log/parity.log) · [UI](log/ui.log)

At the close camera the pole can project over the helmet and weapons can overlap the front rank during battle. The silhouette remains compact. No exhaustive intersection test or terrain clearance proof was performed.

## Why the standard snapped

In the accepted Training path prepareOccupation carried the final anchor displacement into leader and member offsets. The independent standard already sat at its home (+.22, +.14). updateWarbandBannerAnchor preserved that goal and stepIndependentBanner had nothing to correct. Drawing added the entire anchor step to the pole and cloth. Wren reached z=8 from 7.979402 on tick 119. Her displayed root advanced .00306, the pole advanced .02060 and the cloth matrix translation showed the same jump.

The builder now subtracts the eligible final horizontal step exactly once before the existing independent banner update. Its normal .16 tile/s speed returns it to the independent goal. The original bounded carry predicate, home identity and Training Warband checks gate it. The home, clearance checks, facing, vertical ground handling, animation, lunge, tint and cloth generator stay independent. Redirects continue the existing recovery. Replaced groups discard the offset and discontinuities reset an active correction. No Regiment or shared engine edits.

| Wren | C03 end step | P02 end step | End tick | Rejoined goal |
|---|---:|---:|---:|---:|
| 60 Hz | .020598 | .002667 | 119 | 126 |
| 30 Hz | .020598 | .005333 | 121 | 127 |
| Uneven | .020598 | .005333 | 121 | 128 |

At 60 Hz the largest arrival step across all five formations fell from .023105 to .002667. All 1,061 paired samples matched gameplay snapshots. The cases include a second order during recovery, reversal, Hold and a later move. Captain feet, gait, pose inputs, displayed positions, nearby Soldier data, banner goals, facing and cloth deformation matched. All routes settled without residual drift. All 161 Regiment control samples matched pole and cloth, and the recorded Regiment bodies and weapons matched. The step log uses centered coordinates for rendered positions and tile coordinates for anchors. Pole samples contain root XYZ, yaw, ground, base, tip and section dimensions. Cloth matrices are copied by value.

A real browser right click moved Wren two tiles. Across 38 frames the last anchor step of .01620 produced .00960 and .00660 pole steps, then zero. The median captured frame interval was 2.575 seconds on software WebGL, with game updates capped at .06 s. The paired review player uses game-time frames with identical scales and cameras. Hardware perception remains for owner review. [Live trace](log/live-van.json) · [Arrival measurements](log/results.txt)

## Workload and coverage

| Matched view | Calls C03 → P02 | Triangles | Shadow calls | Shadow triangles |
|---|---|---|---|---|
| Vanguard and Regiment | 41 → 41 | 33,792 → 35,068 | 10 → 10 | 9,780 → 10,418 |
| Five Warbands | 128 → 128 | 57,724 → 59,000 | 29 → 29 | 20,300 → 20,938 |
| Battle | 175 → 177 | 66,372 → 67,648 | 37 → 38 | 24,160 → 24,798 |

Bran adds 638 torso triangles before the shadow pass. The comparison view's visible geometry rose from 89,325 to 214,047 bytes, with batch capacity unchanged at 52,800 bytes. The combat sample had two additional calls including one shadow call. These are frame counters. No claim of full performance parity, physical mobile FPS or network testing.

ANIM-01 passed 147 checks, 13 targeted gameplay tests passed, and lane, spear and Archer probes passed. Unchanged historical coverage follows C03. The motion, live-input, scale and base UI tests used 073cf55a537f88f06e6cd13ef47526a37b34522d. The final commit added local swatches, palette routing and slider test selectors. The P02 gallery was rendered again on the final commit, with color edits and flash. No deferred class, animation, enemy, campaign or production changes.

In a separate paired strike at tick 13, swing .90963, gameplay state, hand position and sword transforms were identical. Grip error was below 6 × 10⁻⁸. [Original](../views/c03-strike.png) · [Bran](../views/van-strike.png)

The downloaded game launched in Training with both defaults, 25 imported figures, 128 calls and no external requests. Local HTTP worked. This managed Chromium denied direct file navigation with ERR_BLOCKED_BY_ADMINISTRATOR. The extracted review passed all eight view pairs, playback and narrow layout checks. [Launch](log/launch.log) · [Gallery](log/gallery.log)

### Replaying the probes

Use Linux with /usr/bin/chromium. Copy this verification folder as sibling v beside van. Put the C03 delivery in sibling found-delivery and C05 delivery in p6c5-delivery. Extract the review ZIP into v/offline. The included measurements archive contains the full JSON and CSV files. Unpack it inside v and run python3 measure.py there to check archived data. Preserve an untouched copy before running new captures.

From the source checkout after building, run the following commands. The C03 trace records Warband rows. The Regiment-only rows require the pole capture from review.cjs, so retain the supplied C03 Regiment file or run that capture separately. The final gallery probe expects the new color controls. The live probe reads the standalone from a sibling van-delivery folder.

```sh
mkdir -p ../v/views ../v/log
node tests/individual-animation.mjs
node tools/infantry_lanes.cjs
node tools/infantry_spear.cjs
node tools/infantry_archer.cjs
python3 verify.py --test-name-pattern="$(cat ../v/pattern.txt)"
node tools/captain_probe.cjs parity
node tools/infantry_smoke.cjs
node ../v/review.cjs van
node ../v/strike.cjs van
node ../v/strike.cjs c03
cd ../v
python3 measure.py
node live.cjs
node launch.cjs
node test.cjs
```
