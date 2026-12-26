# VEILWARDS — PROP-01-P02-C04
## Upward-facing sky lettering — AGY correction scroll

Issued 2026-12-26. Owner-authorized isolated visual correction only. Continue PROP-01; do not promote to production.

### 1. Pinned baseline and handoff

Repository: dorgesilas/Veilwards.

| Identity | Value |
|---|---|
| C03 source branch | experiment/prop-01-p02-c03-camp-readability |
| Exact C03 implementation commit | 8246ba4baef66e9c5ad43fbc669533b09cd63669 |
| Full source tree (reported) | 471644e68ae2a9978e1576726660659b05551915 |
| Runtime src tree (reported) | 8f4e629bf212a1e1fc7e82e989b4e9da0e70c832 |
| C02 parent/comparison source | 41737d09c162de035c202983f5b37f551ee1ae1b |
| C03 artifact-only delivery commit | 57e5da9385a6a0e13ba5977f2ad859a45499562f |

C03 [delivery report](https://github.com/dorgesilas/Veilwards/blob/57e5da9385a6a0e13ba5977f2ad859a45499562f/REPORT.md) and [baseline comparison](https://github.com/dorgesilas/Veilwards/blob/57e5da9385a6a0e13ba5977f2ad859a45499562f/evidence/comparison/README.md). The department independently retrieved the report and relevant source at the C03 commit, but did not reconstruct the trees or run the build. Verify trees and ancestry, clean baseline and build identity before editing. Begin a new experimental implementation branch directly at C03, suggested experiment/prop-01-p02-c04-sky-writing. Do not implement from the delivery/scroll branch or AGY's previous C02 workspace. Follow AGENTS.md, DEV-EFF-01 and repository contracts. Preserve C03 and all earlier candidates.

Owner confirmed the previously stuck extraction/waypoint panel is gone in C03. Preserve its fix. No further gameplay defect investigation requested in this assignment.

### 2. Exact visual contract

Only the elevated camp lettering requires correction: BASE CAMP, STAGING CAMP, SUPPLY CAMP, FORWARD CAMP. C03 looked like heavy text close to the ground. The owner's latest clarification supersedes the earlier proposal to tilt text more upright: it must face **UP toward the sky**, like text drawn on an invisible horizontal cloud layer, not a vertical/forward-facing sign.

- Horizontal world-space glyph surface: baseline and glyph height axes in the XZ plane, normal toward +Y; no forward-facing/vertical screen billboard, no 37-degree rising tilt, no camera-facing rotation or yaw flip. Maintain local geographical orientation, gentle curved baseline, serif lettering and individual glyph tangent alignment. No actual clouds or visible support plane.
- Raise lettering clearly above camps and common nearby occluders; choose authored elevations from terrain and nearby scenery. As a provisional visual starting point, compare ~2.4–3.0 cells above local terrain against C03's 1.18/1.48 cells. Tune per location, not an imposed global height. The separation should be visibly airborne at normal RTS zoom, not a ground decal. Keep association with the correct camp and avoid overlaps particularly on Beachhead. No relocation of functional camp, model or ring.
- Lighten C03's heavy dark lettering toward muted warm pale ink, with sufficient contrast on different terrain; tune examples in actual view. No backing rectangle, artificial glow, shadows, bobbing or perpetual motion. The translucent names must allow the world behind them to be seen. Retain smoothly reduced opacity when units are beneath them (C03 nominal 63% idle / 12% occupied, existing hysteresis and smoothing) unless small visual tuning is justified. Keep the label present but unobtrusive under armies; no pop-in/out.
- Ground objective letters stay C02-style terrain-baked. Capture A ✓, progress, treasure !, clearly visible camp/extraction/defense rings and all contextual feedback remain exactly as C03. No duplicative ground camp labels.

### 3. Subtle apparent parallax without altering the camera

Verified C03 uses THREE.OrthographicCamera (src/engine/01_scene_assets_and_unit_meshes.part). Pure orthographic pan translates points at different heights equally in screen space. Raising text alone therefore does not generate depth-dependent pan speed.

Owner wants a **small** faster apparent motion of sky lettering during camera pan, like a nearer cloud layer. First demonstrate the corrected real elevation. If needed, implement a restrained viewer-local parallax translation applied solely to the visual lettering batch, based on camera pan position relative to a stable battlefield reference (not accumulating per-frame deltas). Suggested initial gain 2–4% of pan displacement, in the direction making label motion slightly faster than ground; bound offset to roughly 0.25–0.4 world cells or less if needed to keep site association. These are provisional tuning values, not gameplay constants. Use a continuous bounded mapping; no drift, discontinuity, oscillation, camera-relative anchoring that follows the player, or disappearance during zoom/yaw/reset. Render offset must remain cosmetic; reconcile occupancy fade with the actual visible footprint and its logical camp anchor. Maintain fixed authored base position and orientation. For camera-only rotation/zoom, do not invent a separate motion effect; normal projection suffices. Prefer one shared mesh transform or equivalent uniform; no expensive rebuild. If the small effect cannot be achieved without detaching text visibly or changing camera architecture, omit artificial pan parallax and report honestly. Never modify camera projection, controls, picking, map coordinates, or global world transforms.

### 4. Relevant existing implementation and limits

Read C03 src/engine/04d_prop_landmarks.part, especially envBuildCampLetters and campLetterOccupied. The existing batch has one 640×512 glyph atlas, one merged geometry/mesh/material, two triangles per character, depth-tested transparent material, no ray hits, forceSinglePass; glyph positions use down*.8 horizontal and down*.6 vertical (approx 37°); current elevation 1.18 supply / 1.48 others; material tint 0x291c13; vertex alpha is the only per-frame buffer update. Preserve the compact architecture, complete atlas coverage and lifecycle; correct glyph plane/elevation/material and any strictly local parallax. Do not return to C01 billboards or C02 baked camp inscriptions. Preserve existing opacity rate/hysteresis and non-interaction. Inspect actual renderer before edits. Do not add per-letter meshes, text canvas rebakes per frame, new shadow passes, GPU readback, extra network/simulation entities, physics or authoritative changes.

Explicit exclusions: all other gameplay, input and UI systems, asset count/layout, authoring, capture/clearing/reward rules, extraction logic, multiplayer protocol, production changes. Preserve 90 prop placements, 11 solid footprints, v4.49/protocol 438/wire 10/Campaign progression 4/route 1. Mobile drag attack and pinch rotation stay future OBJ-QUEUE-01 work. Do not merge competing Player Visual or CORE branches.

### 5. Verification

Use exact C03 as comparison. Apply repo risk-tier verification to affected renderer. Demonstrate:
- Matched before/after actual Campaign screenshots at normal RTS zoom and mobile landscape across all four nodes, including Beachhead supply and base, both Wilderness branches and Eastern Front. Show empty and occupied camps, clearly above scenery, no duplicate lettering, curved text facing upward (side/oblique view or geometry-axis evidence), legibility and no obstruction of active army/ring/markers. Include short camera-pan evidence (video or sequential matched captures and measured label-versus-terrain displacement), yaw/zoom/reset/no drift and opacity transition. Report chosen elevations/tint/parallax gain and caps, or no synthetic parallax with reason.
- Preserve fixed orientation, complete glyph atlas UV coverage, zero interaction interference with mouse/touch, correct occupancy hysteresis, release of geometry/material/texture after node transitions and resets.
- Preserve C03's interaction rings (including defense), objective ground ink, capture state and treasure compact marker. Regression smoke for travel panel entering/leaving/re-entering forward and return camps; confirm no accidental behavioral change. No new gameplay changes.
- Run applicable clean build, targeted tests plus repository required regression/benchmark and map invariant checks. Test actual Campaign, not a separate demo. Include matched C03/C04 render stats (draws, triangles, frame median/p95, resource counts) on low/high and representative moving/combat scenarios. Aim to retain one lettering draw/batch and bounded resource footprint; explain deltas and distinguish physical GPU/mobile from software rendering.
- C03 report records 1147 gameplay, 32 benchmark, 104 specialized, 4 map validator and 7 training checks passed; all eight legacy browser failure signatures reproduced on exact C02. C02/C03 both passed local 2P TCP TURN relay; direct ICE pairing timed out on both. Connected extraction/public WAN, physical mobile and long-run resource behavior remain not fully verified. Keep these dispositions accurate, run relevant targeted tests when feasible, do not reopen unrelated legacy defects or claim untested passes. C03 travel panel fix additionally confirmed by owner. Distinguish reported from independently reproduced evidence.

### 6. Delivery

Produce only an isolated C04 review candidate. Build cleanly from exact implementation commit, publish source and verify remote identity; separate durable artifact-only branch (suggested delivery/prop-01-p02-c04-experimental). Unique named playable Veilwards_PROP-01-P02-C04_Solo.html and Veilwards_PROP-01-P02-C04_Itch_Multiplayer.zip. Include report, manifest, checksums, before/after evidence and short review instructions. Report full source commit, parent, full/runtime tree identity, artifact delivery commit, verified direct downloads and GitHub fallback, tested environments and limitations. No production release/merge. Await owner visual acceptance before freeze and Central Management handoff.

End of assignment.
