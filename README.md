# Veilwards · Infantry Soldier · P-VIS-02-P01-C01

**Experimental Solo candidate for owner review** · 12 December 2026

[Download Solo ZIP](https://github.com/dorgesilas/Veilwards/raw/refs/heads/delivery/p-vis-02-p01-c01/Veilwards_P-VIS-02-P01-C01_Solo.zip) · [Standalone HTML](Veilwards_P-VIS-02-P01-C01_Solo.html) · [Movement and melee clip](Infantry-march-and-melee.mp4) · [Verification and performance](verification/REPORT.md) · [Asset manifest](asset/manifest.json) · [Source](https://github.com/dorgesilas/Veilwards/tree/7f61f6aa17b7567e6ae26b1c08303dd7705f2fce)

Extract the ZIP and open the HTML in a WebGL 2 browser. The game opens in Training Ground. Use the model menu to compare the same field, including while paused. The four larger, helmeted regiment leaders retain their original presentation. The other 16 figures in the opening field share one Infantry body.

- **Vanguard** and **Lancer** move the camera to the first matching regiment. **Close-up** frames the selected squad. Zoom or rotate to inspect the hem, joints, coloring and grips. **Tactical** restores the regular camera.
- **Lineup**, **March**, **Melee** and **Terrain** replace the Training field. For a withdrawal, select a regiment and issue a move during combat. The existing ANIM-01 panel below includes Warband formation changes, Damage selected, Restore units and paired engagement scenarios.
- **Preview allied colors** cycles simulated ownership across detachments without changing their actual owners. Clear it before judging the local palette.
- **Menu → Visual Showcase → Color Suite** edits local appearance. Choose the Regiment target for the opening units. Save a named preset and apply it to gameplay to inspect it in Training. Launching with `?menu=1` opens the normal menu. The Training panel shows live renderer totals, including extra passes. The existing Performance Lab is also available.

![Opening field and controls](views/solo.png)

## Matched comparisons

Each row uses the same camera and simulation time. The first column shows the original. The second uses the prepared Soldier. The close views retain the center leader as a scale reference.

| Original | C01 |
| --- | --- |
| [![Lineup before](views/lineup-original.png)](views/lineup-original.png) | [![Lineup after](views/lineup-soldier.png)](views/lineup-soldier.png) |
| [![Vanguard before](views/vanguard-original.png)](views/vanguard-original.png) | [![Vanguard after](views/vanguard-soldier.png)](views/vanguard-soldier.png) |
| [![Lancer before](views/lancer-original.png)](views/lancer-original.png) | [![Lancer after](views/lancer-soldier.png)](views/lancer-soldier.png) |
| [![Tactical before](views/tactical-original.png)](views/tactical-original.png) | [![Tactical after](views/tactical-soldier.png)](views/tactical-soldier.png) |

## Inspection

| Uniform and sword palette | Ownership preview |
| --- | --- |
| ![Recolor](views/recolor.png) | ![Owners](views/ownership.png) |

| Sword gesture | Lance gesture |
| --- | --- |
| ![Vanguard attack](views/swing.png) | ![Lancer attack](views/thrust.png) |

[Detail](views/detail.png) · [Stride](views/stride.png) · [Selection](views/selection.png) · [Casualty](views/casualty.png) · [Restoration](views/restored.png) · [Formation](views/formation.png) · [Disengagement](views/disengage.png) · [Terrain](views/terrain4.png) · [Lance color](views/lance-color.png) · [Matte](views/matte.png)

The 8-second clip uses 120 fixed-step frames at 15 fps. It shows two seconds per class marching, then two seconds per class in combat. It represents animation timing only. Crowd overlap, weapon readability, proportions and tunic movement remain owner judgments. Physical devices and live multiplayer have no acceptance result.

## Recovery

[Implementation](https://github.com/dorgesilas/Veilwards/commit/7f61f6aa17b7567e6ae26b1c08303dd7705f2fce) · [Preparation and rebuild guide](asset/README.md) · [Prepared body](asset/soldier.json) · [Per-face recipe](asset/recipe.json) · [Checksums](SHA256SUMS)

The implementation's direct parent is the authorized INT-NAV-01-C01 checkpoint. The toolkit was copied selectively. No orphan history was merged into runtime. The implementation, test evidence and Solo are isolated from production. The original GLB remains with the owner and is unnecessary for playback or rebuilding the prepared Solo.
