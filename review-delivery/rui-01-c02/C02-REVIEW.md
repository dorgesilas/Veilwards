# Veilwards v4.49 RC3
## RUI-01-C02 owner review

RC3 restores the Warband portrait, role, health, cooldown and direct formation buttons in roomy layouts. The selected Warband’s ability appears with the tactical controls. Roomy Lone Hero cards show the portrait, full skill names, tags, shortcuts and cooldowns. Regiments retain side-by-side Alpha and Bravo panels with independent selection and HP.

The HUD switches to roomy cards when the stage has at least 1200 × 640 CSS pixels. Input continues to use the browser’s pointer events and the game’s input profiles. The existing responsive HUD regions, full-viewport canvas and compact card controls still apply.

## Source and build identity

| Item | Git identity |
| --- | --- |
| Official v4.48 desktop reference | `36f7f2e9062f41003ecd1d1a1b4fcd1929df2605` |
| Verified RC2 starting point | `01c3d62a20b8048c186d6684f01e4aa0e9918a8a` |
| RC3 source | `18c471b4d9612d72639a171aa1cc8c9d1abeb152` |
| RC3 runtime tree at `src/` | `b3d000251357f8657ca0bfcdf4924d033e410916` |
| RC3 full repository tree | `b952546f372fd82432ddb1540993f2f90a9a2b51` |

## Roster and Hero Focus measurements

| Layout | Tested viewport sizes | Warband and Regiment outer size | Inter-card gap |
| --- | --- | --- | --- |
| Roomy | 1366 × 768, 1920 × 1080, 2560 × 1440, 3440 × 1440 | 250 × 112 CSS px | 7 CSS px |
| Compact | 740 × 360, 844 × 390, 960 × 540, 1024 × 480 | 156 × 81 CSS px | 4 CSS px |

The mixed lineup tests recorded matching top edges. The compact tests also measured the same slots in Training and a maximum-capacity lineup with two Warbands and two Regiments. A separate Training check used trusted touch to scroll the roster and select units with the tools open and closed. The 156 px compact common width is the RC2 Regiment width. Standard card height stays compact, and Lone Hero width scales with its skill count.

Both touch Hero Focus groups moved 20 CSS px toward the center and 20 CSS px upward at each tested mobile size with the same measured width and height as RC2. The inset accounts for safe areas and tapers in smaller viewports. The short-height camera row also leaves the Focus entry button reachable at 740 × 360. Physical thumb comfort remains for owner playtesting.

## Evidence and verification

The evidence ZIP contains 24 native-viewport PNGs. Desktop pairs compare v4.48 with RC3 at each desktop size. Mobile pairs compare RC2 with RC3 for the roster and touch Hero Focus. The archive also contains raw slot and Focus measurements and the browser and numerical test logs.

- Gameplay regression passed 1,107 checks. Benchmark regression passed 31 checks. Batch 1 numerical comparison passed.
- Responsive Chromium tests covered trusted command recipients, compact formation cycle and hold safety, independent Regiment selection, camera and recovery actions, Guest authority, fullscreen and cutouts, Training, recorder, Performance Lab, Showcase, upgrades and portrait compatibility.
- Dedicated Focus and render checks exercised desktop keyboard and mouse, Host and Guest, trusted touch direction and simultaneous movement and Attack, skill previews and cancellation, render timing, rotation with a held joystick, and the first RTS input after exit.
- The Recovery Kit manifest verified, and the extracted source rebuilt the two playables and their three multiplayer members byte-for-byte. The Solo HTML and multiplayer module embed the same engine bytes.

The inherited RES-01 intermittent resurrection issue remains open. RES-01 assistance and its export diagnostics were retained. This review used Chromium emulation for mobile. Physical device comfort, hardware rendering costs and hosted public multiplayer remain outside this C02 verification.

The uninstrumented Solo artifact opened an expedition and the multiplayer artifact opened its room flow in Chromium.

- Responsive suite recorded 17 passes and 3 skips.

- Focused contract tests recorded 10 passes and 0 skips.

The responsive skips are the prior release’s optional expanded mode captures, viewport matrix and timing run. The same run includes RC3’s matched desktop, mobile and Focus captures. The contract run selected the Focus, rendering, rescue and geometry cases listed in its log.

[Draft PR #16](https://github.com/dorgesilas/Veilwards/pull/16) · [RC1 delivery](https://github.com/dorgesilas/Veilwards/tree/ee079b17ae74e35bf547f5d5b875009a2ffe5693/review-delivery/rui-01-i01) · [RC2 delivery](https://github.com/dorgesilas/Veilwards/tree/1459eff2eb412c7a432c0d22b77938e445ecf17c/review-delivery/rui-01-c01)
