# EN-VIS-01-P01-C01 Enemy Visual Laboratory

C01 is an experimental Solo build for owner review. It applies the owner correction scroll and its Wisp sword addendum to [P01 c048e36](https://github.com/dorgesilas/Veilwards/commit/c048e364cbbdc8ff3bca923ae8df1169fd75c146).

## Foundation

The base is `integration/act-i-foundations` at [`7fe2ed8ce42d6b73c4cbe5d2d3f5baf8679506aa`](https://github.com/dorgesilas/Veilwards/commit/7fe2ed8ce42d6b73c4cbe5d2d3f5baf8679506aa), the P02-C01 checkpoint. It includes the frozen NAV-01 P01 and ANIM-01 OPT01-C09 heads, the combined checks at `cfc2706`, the C01 elevation correction, and the existing allied field HP pill. P02 had a published experimental delivery. The C01 correction is isolated in the source history and passed the combined checks. A later experimental delivery includes the separately scoped RTS-CTRL-01 changes. Repository documentation gives v4.49 official production status. The combined checkpoint is experimental and there is no separate owner acceptance record for C01 in the checkout.

| Archetype | Shared base HP | Damage | Speed | Attack interval | Models | Body height |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Swift | 45 | 7 | 1.80 | 0.95 s | 3 | 90% |
| Wisp | 55 | 7 | 1.20 | 1.20 s | 2 | 120% |
| Brute | 120 | 11 | 0.82 | 1.30 s | 1 | 150% |

Body height uses the ordinary soldier's crown before helmet, weapons, or ground animation. The unchanged gameplay definitions are in `spawn` in part 03. An enemy still owns one shared attack clock, hit target, navigation footprint, and HP value.

## Play

Open the Solo HTML in a WebGL 2 browser. Three.js is embedded. Swift, Wisp, and Brute deploy in that order on entry beside Kael and Mira. Select an enemy to zoom in or set its remaining HP. Mixed spawning takes the total number in **Enemy quantity** and rotates Swift, Wisp, then Brute. The aggression checkbox allows the normal enemy AI to pursue and attack. Enable **Invincible testing** for sustained attack inspection. It uses the existing combat immunity for both sides, including units placed while it is enabled. The HP slider still applies explicit health changes for casualty previews. The invincibility setting survives **Reset combat**. **Reset lab** and loading a workload start with combat damage enabled. Use **Allied deployment** to place a base hero, regiment, or Lone Swordsman and to heal the allied field. The existing camera, RTS commands, graphics settings, and Performance Lab remain available.

**Reset combat** refills defeated and damaged enemies and resets the combat clocks. **Clear enemies** also disposes the new enemy instance buffers. **Reset lab** restores the opening lineup. **Scenarios** replaces the battlefield with deterministic workload fixtures, including a raised corridor for elevation checks. Set the presentation before starting an existing Performance Lab capture. The fixtures are local and use the normal combat, healing, and movement update.

## Transfer the renderer

| File | Role |
| --- | --- |
| `src/experiments/enemy-visual/enemy_visual.part` | Transferable profiles, shared painted geometry, batched rendering, viewer-local poses and collapses |
| `src/engine/04_world_camera_and_rendering.part` | Optional frame hooks and one shared HP pill drawing path |
| `src/experiments/enemy-visual/enemy_laboratory.part` | Laboratory boot, fixture setup, UI handlers, reset helpers and scripted scenario orders |
| `src/experiments/enemy-visual/laboratory.html`, `laboratory.css` | Laboratory panel and styling |
| `src/experiments/enemy-visual/enemy_laboratory_checks.part` | Fixed-step browser diagnostic interface and matched capture |
| `tools/build_enemy_visual.py` | Offline Solo-only build entry point |
| `tools/enemy_visual_smoke.cjs`, `tools/enemy_visual_benchmark.cjs` | Browser assertions, captures and benchmark runner |

Append `enemy_visual.part` after the engine dependencies and before boot. Select a viewer-side default through `setEnemyVisualMode`. The default in the transferable part is `original`. Rendering selects the redesigned path in `drawEnemy` and brackets it with `beginEnemyVisualFrame` / `finishEnemyVisualFrame`. Call `resetEnemyVisualPresentation` on explicit resets and removals that must discard pending collapse animations. The module also detects state replacement and a rewound simulation clock.

The module consumes the established mesh batch allocator and upload-range utility, `walkingVisual` and `stepAngle` for continuity, the terrain/blocked tests and compression sampler, and the live attack pulse and recorded strike direction. It shares the painted instance material, uses five rigid sections per archetype, casts shadows from the body section, and submits parts within a padded camera rectangle. The renderer keeps one pill per remodeled enemy using the existing allied pill painter and red outline. The original mode uses the baseline enemy mesh and bar. A patrol scout from older fixtures also uses the baseline rendering. For eventual multiplayer transfer, guest snapshots must expose the appropriate attack trigger/clock and direction locally. No protocol changes were made or tested for this feature.

The laboratory wrapper uses the shared engine's existing template and lexical dependencies. Dormant campaign, shop, and other mode code remains bundled where feature registration and shared handlers depend on it. It has no playable entry from the lab. The separate peer transport file and external runtime dependencies are excluded from the artifact.

## C01 design choices and limits

- Swift has a unified tapered torso, paired eyes, and simple hands for unarmed swipes. Wisp has a forward jaw, long limbs, and one broad shoulder plate. Each Wisp carries one blocky short sword, with a wind-up, lateral cut, and guard recovery. Brute keeps the broad silhouette and unequal crushing fists, with fewer external plates.
- Each redesigned model uses three grayscale base colors and red eyes. The red HP-pill outline remains a separate battlefield indicator. The Original setting displays the baseline presentation for visual comparison.
- Swift loses its rear member first, followed by its right member. Wisp loses one side member. Survivors interpolate into the smaller footprint and keep their identities. Collapses keep their world position, last 0.32 to 0.54 simulation seconds, and use displaced rigid sections. HP restoration reverses the visible count. Pausing also pauses movement and collapses.
- Comparison modes share the authoritative simulation. Full enables independent recovery, gait and strike phases. Basic retains walking poses and collapses with the simpler shared heading and strike timing. Full uses the available attack pulse and direction to face the last committed strike, with local terrain sampling for each station.
- Radius and attack range can be smaller than the aggregate silhouette. At high density, different entities' models can visually overlap. Individual placement observes terrain and does not add collision.
- Headless Chromium and software WebGL were used for machine verification. Physical mobile acceptance and final art acceptance are pending.

## Build and reproduce

Extract the `build` directory and `LICENSE` from the Three.js 0.180.0 npm package. The build verifies both embedded module hashes. Chromium and `playwright-core` are needed for the browser scripts.

```sh
python3 tools/build_enemy_visual.py --three-build-dir /path/to/three/build
python3 -m http.server 3000 --directory dist
node tools/enemy_visual_smoke.cjs http://127.0.0.1:3000/Veilwards_EN-VIS-01-P01-C01_Solo.html
node tools/enemy_visual_benchmark.cjs http://127.0.0.1:3000/Veilwards_EN-VIS-01-P01-C01_Solo.html
```
