# Veilwards v4.49 RC1 Responsive UI review

**CONDITIONAL — Responsive candidate ready within explicitly documented limitations.**

RUI-01-I01 implements the approved responsive layout on the official v4.48 baseline. This candidate is for independent verification and owner playtesting.

## Source and build provenance

| Record | Identity |
| --- | --- |
| Official v4.48 | `36f7f2e9062f41003ecd1d1a1b4fcd1929df2605` |
| Recovered checkpoint | `18fbf663d57b3e3d764fc469c8ec826a40b980e5` |
| Recovered runtime tree | `9c6498bc592a3d006c8401a3f95d0248562781d3` |
| RC1 source | `cda0b0ba5421a18370a653b09f3548d89ccadde6` |
| RC1 runtime tree | `5bbae722206e4af504cff07e75e7f979fbd6fba4` |
| RC1 full Git tree | `981ccd3d51ae1ccd41accf2119843568e3f8b902` |

The RC1 Recovery Kit ran 1,107 gameplay checks, 31 benchmark tests and the Batch 1 numerical comparison from a clean Git archive. Its internal checksums passed. A second extraction rebuilt all five distribution files byte-for-byte. The Solo module and the Multiplayer ZIP module match byte-for-byte. [Official v4.48 release](https://github.com/dorgesilas/Veilwards/releases/tag/v4.48) · [Build provenance](PROVENANCE.json)

## Implemented checkpoints

| Checkpoint | Owner-visible result |
| --- | --- |
| I01A · `03887c6` | The stage fills its browser or iframe area. The orthographic camera retains its vertical span. Picking, effects, fullscreen and WebGL sizing use the measured canvas area. |
| I01B · `0d26328` | Status, utility, camera, tactics, recovery and roster use dedicated regions. Settings and trace exports sit in a compact menu. Skip DBNO is behind the explicit recovery disclosure. |
| I01C · `6ab1881` | Warband selection uses the header. The face activates the equipped ability and shows its cooldown. The formation circle cycles on tap and opens choices on hold. Regiment Alpha and Bravo have separate HP and selection. Lone Hero presents two to four unlocked skills in one row. |
| I01D · `b9c5344` | Training tools scroll in a dedicated panel and the recorder stays accessible when the tools are collapsed. The Showcase editor collapses. Short-height flow panels and Room preserve reachable controls. |

## Matched mobile measurements

All geometry is in CSS pixels. HUD footprint is the union of visible persistent HUD rectangles. Clear battlefield is the canvas rectangle minus the HUD rectangles intersecting it. Counts reflect a mixed four-capacity roster before transient menus are opened. Rectangular footprint measurement includes transparent corners.

| CSS viewport | Canvas CSS dimensions | Roster height | HUD area | Clear battlefield |
| --- | --- | ---: | ---: | ---: |
| 740 × 360 | 640 × 360 → 740 × 360 | 112 → 84 | 135,138 → 92,385 | 95,262 → 174,015 |
| 844 × 390 | 693 × 390 → 844 × 390 | 112 → 84 | 142,325 → 93,666 | 128,062 → 235,494 |
| 960 × 540 | 960 × 540 → 960 × 540 | 112 → 84 | 171,658 → 93,666 | 346,742 → 424,734 |
| 1,024 × 480 | 853 × 480 → 1,024 × 480 | 112 → 84 | 165,087 → 96,276 | 244,497 → 395,244 |
| 1,180 × 820 | 1,180 × 664 → 1,180 × 820 | 112 → 95 | 200,943 → 120,765 | 582,282 → 846,835 |

At 844 × 390, Camera Follow increased from 35 × 35 to 44 × 44 CSS pixels and Attack-Move increased from 39 × 39 to 44 × 44. The Warband ability and formation circles each fit in a 44 × 44 box. The compact Warband selection header measures 106 × 27, the two Regiment action regions each measure approximately 47.5 × 44, and the two Lone Hero skills are approximately 88 × 44. Circular controls have smaller hit areas at the corners of their bounding boxes.

The viewport matrix records CSS and framebuffer dimensions, input profile, DPR and point hit tests. Native-size PNGs cover both entry points at the nine approved landscape sizes plus 1024 × 768 hybrid and 390 × 844 portrait. Additional captures cover DBNO and mode-specific interfaces. [Viewport matrix](viewport-matrix.json) · [Screenshot archive](Veilwards_v4.49-rc1_Screenshots.zip)

## Trusted input and fullscreen

- At 844 × 390 the historical recovery collision point reached the canvas without skipping rescue. A Camera Follow tap activated follow while the unit stayed down. Only the explicit Skip tap sent a Skip command for the downed owner unit.
- At 740 × 360 the historical Guest Room point reached the canvas and left tactical mode neutral. The Room tap opened the dialog and focus returned to Room on close. The formation tap then sent one action for the Guest squad, and the Host applied it.
- Formation tests log exactly one action per accepted tap or explicit choice. Mouse drag, touch cancellation, a second touch, capture release and rotation add zero formation commands. Keyboard cycling and picker dismissal are covered.
- Browser tests cover permitted fullscreen in a 960 × 540 iframe, denial and rejected requests, graphics dialogs inside the fullscreen root, exit back to iframe bounds, and emulated cutout insets. Physical browser Escape, cutouts and fullscreen behavior remain owner acceptance items.

## Browser verification and dispositions

The recovered broad run completed **142 browser cases**, with 109 passes and 33 failed assertions at that checkpoint. The latest applicable result for each original case is **139 passed and 3 failed** after reconciliation. The RC1 responsive run recorded **10 passes and 0 failures**, including the mode capture run. The recovered viewport capture and the new matched performance run are recorded separately.

| Disposition | Evidence |
| --- | --- |
| Corrected runtime defects | Narrow or rotated diagnostics lanes, Training tools above Settings, selection target overlap, stale roster identities and unsafe formation release paths passed after their targeted fixes. Trusted inputs confirmed the corrected recipients and resulting commands. |
| Corrected fixtures | Rendering toggles and trace exports now open Settings first. Recovery tests open the disclosure. Roster assertions check shared layout flow. The actual local TURN run uses the pinned Trystero 0.26.0 fixture. The performance capture uses the existing Training 50 idle and 200 active scenarios. |
| Earlier Chromium session interruption | The affected Solo, AI, Host and Guest appearance entry cases passed on RC1 after the earlier browser session closed. |
| Remaining rendering parity assertions | Exact v4.48 reproduced the desktop and touch WebGL restoration pixel-hash failures and the silhouette draw delta mismatch of 193 versus 168 under the same Chromium/SwiftShader setup. Candidate restoration retained valid GL frames and matching resource counts in the recorded runs. These are inherited failing assertions in the sampled environment. |
| Incomplete acceptance | Actual hosted itch.io launch, public signaling, physical multiplayer, physical touch/fullscreen, sustained hardware performance and thermals await their respective acceptance runs. |

Remaining original cases in the reconciled ledger:

- Real WebGL restoration preserves the selected instanced scene across repeated losses, desktop
- Real WebGL restoration preserves the selected instanced scene across repeated losses, coarse DPR
- mixed classes and owners preserve silhouettes, motion, color, outlines and lifecycle

Recovered material includes the original TAP logs, the final viewport matrix, the 48 native-size mixed-roster and recovery PNGs, and v4.48 restoration evidence. The recovered matrix used v4.48 and responsive source `a33c8a5897180b57777452cf5432c93c34ea63a6`. The later runtime changes corrected capture cancellation and menu stacking and applied the RC1 label. A fresh spot check at 844 × 390 on the final runtime reproduced the recovered mobile measurements. New evidence includes the pinned builds and Recovery Kit, the RC1 targeted browser runs and matched mode captures, the official v4.48 silhouette reproduction, and the matched performance run. [Browser dispositions and TAP](Veilwards_v4.49-rc1_Verification.zip)

The RES-01 opt-in modes are `#res-01` and `?rescueTrace=1`. Open **Settings** and select **Export rescue log**. Collect both Host and Guest files for multiplayer observations. The intermittent owner-reported resurrection failure remains open. [RES-01 procedure](https://github.com/dorgesilas/Veilwards/blob/dev/rui-01/docs/res-01.md)

## Ultrawide rendering

Chromium 156 used SwiftShader at 3440 × 1440 and emulated DPR 1.6. Three measured frames follow one synchronized warmup for each configuration. Each sample steps simulation by 16 ms. Readback waits for completed rendering, so synchronized times represent software test wall time and include contention. Refresh intervals, standalone GPU timings and physical-device performance require separate measurements.

| Scene | Resolution | WebGL buffer before → RC1 | Sim CPU ms | Render CPU ms | Synchronized frame ms | Draw calls | Geometries / textures |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Expedition | 1.0× | 2,560 × 1,440 → 3,440 × 1,440 | 0.7 → 0.5 | 70.9 → 64.1 | 3,038.9 → 4,182.1 | 1,431 → 1,431 | 25 / 5 → 25 / 5 |
| Expedition | Auto 1.6× | 4,096 × 2,304 → 5,504 × 2,304 | 0.6 → 0.4 | 41.3 → 50.2 | 7,655.5 → 5,434.6 | 1,431 → 1,431 | 25 / 5 → 25 / 5 |
| Training 50 idle | 1.0× | 2,560 × 1,440 → 3,440 × 1,440 | 0.6 → 1.4 | 6.6 → 6.7 | 2,699.1 → 2,143.6 | 249 → 249 | 30 / 4 → 30 / 4 |
| Training 50 idle | Auto 1.6× | 4,096 × 2,304 → 5,504 × 2,304 | 0.8 → 0.5 | 9.4 → 7.4 | 5,590.9 → 4,023.2 | 249 → 249 | 30 / 4 → 30 / 4 |
| Training 200 active | 1.0× | 2,560 × 1,440 → 3,440 × 1,440 | 1.0 → 2.2 | 63.1 → 22.3 | 3,808.6 → 3,184.2 | 989 → 989 | 93 / 4 → 93 / 4 |
| Training 200 active | Auto 1.6× | 4,096 × 2,304 → 5,504 × 2,304 | 0.6 → 1.0 | 20.6 → 34.1 | 8,451.2 → 7,083.5 | 989 → 989 | 93 / 4 → 93 / 4 |

All 12 configurations reported GL error 0 and zero steady-state drawing-buffer reallocations. The raw data records allocation at configuration changes, effects and outline sizes and per-frame timings.

Performance mode selects 1.0× and Auto retains the existing 1.6× cap. At 3440 × 1440, the full-width stage adds 34.4% framebuffer pixels versus the letterboxed 2560 × 1440 stage at either ratio. The effects canvas still uses capped Auto DPR. [Raw performance observations](ultrawide-render-costs.json)

## Owner acceptance checklist

- [ ] At 740 × 360 and 844 × 390 in landscape, compare comfortable thumb reach, card-name legibility, formation hold and scroll, roster visibility and the size of the separate selection targets.
- [ ] In Training, expand the tool panel and recorder, place units, select a roster card and enter and leave touch Hero Focus. Repeat after rotating through portrait.
- [ ] On physical Android, iPhone and iPad, exercise browser chrome, cutouts, fullscreen entry and exit, viewport reflow and the first battlefield input after closing Room, settings or Focus.
- [ ] Play Host and Guest over public signaling and on separate devices. Observe HF-NET-01 guest walking and collect RES-01 diagnostics if the intermittent resurrection failure recurs.
- [ ] Compare sustained hardware frame pacing and thermals before changing Auto resolution policy or promoting a release.
- [ ] Validate the emitted itch.io iframe and mobile launch behavior in the hosted review environment before choosing distribution defaults.

Portrait compatibility remains in scope. Comprehensive portrait redesign remains deferred. Management should commission independent browser verification and physical owner playtesting before making a release decision.
