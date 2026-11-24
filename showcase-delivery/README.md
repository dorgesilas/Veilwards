# Veilwards Visual Showcase 01

Download and open [Veilwards_Visual_Showcase_01.html](Veilwards_Visual_Showcase_01.html) in a WebGL 2 browser. The HTML embeds Three.js r180 and its MIT license. It runs without a server or network access.

The build and captures identify source commit [`b6f300c2`](https://github.com/dorgesilas/Veilwards/commit/b6f300c2f99401432c2548db1adc1d8b05360e75). The experiment descends from the accepted development commit [`d4f94e48`](https://github.com/dorgesilas/Veilwards/commit/d4f94e4869ef0ffbd9f92e23f13652d622703313).

## Controls

- Select a population to rebuild the lineup. At 50 figures, the Regiments selector offers all six pairs of Vanguard, Lancer, Archer, and Knight. Each regiment deployment supplies two five-soldier detachments and two banner carriers.
- Click or tap a figure to select its squad or use the Selected unit menu. Click or tap open ground to send the selected squad there. Right-click sets a destination directly.
- Drag to pan, scroll or use the zoom buttons to zoom, and use the rotation buttons or Q and E to turn. Reset view or R restores the preset camera. Arrow keys pan while the battlefield has focus.
- Terrain layout switches between the open drill ground and the authored battlefield. The remaining Appearance controls adjust the palette and materials. Reset restores original appearance settings. Rebuild lineup restores formation positions and the camera.
- Performance Lab runs the current appearance against one of three fixed idle lineups. It keeps Quick, Formal, Thermal, shadow comparisons, rendering diagnostics, and JSON export. The 50-figure capture uses the Vanguard and Lancer pair.

## Performance measurements

Headless Chromium 156 on Debian used ANGLE SwiftShader software WebGL 2. Each Quick capture used 10 seconds of warmup and 30 seconds of measurement. All runs used the original appearance on open ground, batched terrain, Fast spheres with selective receivers, and shadows on. Each scenario used its preset overview camera. The browser viewport was 1440 × 900 and the WebGL canvas was 1138 × 900.

| Rendered figures | Rendered banners | Submissions | Callback FPS | Render FPS | P95 render interval (ms) | Mean scene preparation (ms) | Mean Three.js submission (ms) | Mean draw calls | Mean GPU query (ms) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 50 | 4 | 26 | 0.87 | 0.87 | 3001.70 | 16.50 | 13.77 | 653 | 1118.02 |
| 100 | 14 | 40 | 1.33 | 1.33 | 1459.60 | 5.36 | 10.68 | 1353 | 731.13 |
| 200 | 34 | 29 | 0.97 | 0.97 | 1615.20 | 8.79 | 16.63 | 2673 | 996.76 |

Every sampled submission had the exact figure and banner counts shown. The renderer counts figure draw emissions. Camera framing, overlaps, and terrain occlusion affect the figures visible in an individual view. The captures recorded zero enemies, AI owners, queued enemies, or battle windows.

- 50 figures [Screenshot](showcase-50.png) · [Performance Lab JSON](benchmark-50.json)
- 100 figures [Screenshot](showcase-100.png) · [Performance Lab JSON](benchmark-100.json)
- 200 figures [Screenshot](showcase-200.png) · [Performance Lab JSON](benchmark-200.json)

## Verification

- `python3 build.py --showcase` generated the single-file HTML from a clean worktree. Using a local copy of the verified Three.js package produced identical bytes.
- `python3 verify.py` built the gameplay distributions and passed all 1,028 regression tests, 18 benchmark tests, and the Batch 1 numerical fixture comparison.
- The showcase Chromium interaction and Performance Lab suites both passed. The interaction suite covered all presets, archetypes, class variants, banners, camera controls, movement, appearance reset, rebuild, and the compact touch layout. The Lab suite downloaded all three JSON reports through the UI.
- All 12 existing Chromium renderer regression checks passed, including terrain batching, sphere meshes, selection outline recovery, and local renderer policy across host and guest snapshots.
- The three downloaded JSON reports passed the repository's benchmark schema and exact count checks.
- The remote development branch and v4.46 tag matched the original object IDs `d4f94e4869ef0ffbd9f92e23f13652d622703313` and `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347`.

## Limitations

- The standard, Champion, and Legendary Lone Heroes use the same inherited model and weapon. The roster identifies each tier by name.
- The movement preview routes through terrain and validates destinations. Groups can overlap while routes cross. Switching to the authored terrain rebuilds the lineup if a current squad or its route would occupy a blocked tile.
- These single software runs contain 26–40 render submissions each. FPS varied across the captures, including a lower value at 50 than at 100. Physical GPU and Android performance remain unmeasured. The browser test loaded the exact HTML bytes with all auxiliary network requests blocked. The managed browser blocks direct `file://` navigation.
