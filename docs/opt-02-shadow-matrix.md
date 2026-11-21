# OPT-02 Shadow Rendering Lab

Open **Performance Lab** from the main menu or multiplayer lobby. **Lab** reopens it during battle. The diagnostic choices run in individual local Training Ground scenarios in either build. Standard Performance Lab scenarios remain available for live multiplayer.

## Matched run matrix

Use **Training · 200 idle**, fixed orientation and foreground tab. Run each row from a fresh setup, beginning with Quick for screening. Then use Formal for three repetitions per row. Alternate reference and experimental runs where practical and record the actual order, refresh setting, device power and thermal state. Repeat the most informative rows with **Training · 200 active**. Pause capture between comparisons if device temperatures drift. Keep camera, selection, display settings and input fixed. Every case warms up on its own.

| Case | OPT-02 rendering | Shadows | Expected verification |
|---|---|---|---|
| A | Reference rendering | On | Baseline caster map, receiver overlays and native framebuffer. |
| B | Reference rendering | Off | Combined reference. Caster map and receiver overlays disappear together. |
| C | Receiver overlays off | On | Caster population, shadow-map draw calls, map size and framebuffer match A. Active receiver overlays are zero. |
| D | Figure sphere casters off | On | Painted figure sphere casters are zero. Their receiver overlays, environmental spheres, bodies, heads and hats remain. |
| E | Half shadow-map dimensions | On | Each map axis is halved. Shadow-camera coverage, caster population, overlays and WebGL framebuffer stay fixed. |
| F | 75% WebGL framebuffer scale | On | WebGL pixel ratio is 75% of its original value. The outline follows the WebGL buffer. The Canvas 2D FX buffer, CSS viewport, camera and shadow map stay fixed. |

C isolates the transparent overlay pass while leaving the shadow map running. D isolates the depth contributions from painted spheres. Its visible parts and their ability to receive existing shadows are retained. E lowers texel density without changing light coverage. F lowers the WebGL pixel workload and can soften geometry and outlines. All diagnostics restore the original render settings on completion, Stop, or interruption. A and B can also use the existing matched shadow scenario.

Export JSON for each case. Include the screen resolution and refresh setting, and record thermal or charging conditions on Android. Compare draw calls by pass, active caster and receiver counts, callback and game-render rates, and simulation advance. Compare detailed CPU and browser GPU traces separately. Three.js stage timings are CPU wall time and include driver or software rasterizer stalls. Use the GPU query field only when supported. A/B does not by itself identify a receiver-only or map-only cost.

`renderingExperiment` and per-case `renderVariant` are additive schema 1 fields. `settings.shadows.camera` adds the light's bounds, and the renderer map adds active figure-sphere caster and receiver subsets. Existing readers can continue reading the same metrics. The baseline for these diagnostics is `db45ac02347c9fefb163be985d4c6f19185493c8`.

## Private Android deployment

Set the authorized itch.io test project to **HTML** and keep it **Draft** while uploading the supplied ZIP. Select **This file will be played in the browser** and **Mobile friendly**. Preview, set **Visibility & access** to **Restricted**, and verify the link with a tester account. Android testers can tap **Run game**, then **Performance Lab**, on the restricted page. Use the existing room flow for standard multiplayer tests. [HTML5 hosting](https://itch.io/docs/creators/html5) · [Access controls](https://itch.io/docs/creators/access-control)
