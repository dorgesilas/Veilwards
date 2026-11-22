# OPT-02C — Production shadow-receiver policy (development acceptance)

**Source base:** `dev/optimization-foundations` merge commit `767936afb0d2e51cb5409aa10db78d60b84c25c4`.

**State:** experimental development candidate; not a release promotion.

## Behavior

- Normal Solo, local Training Ground, host, and guest renderers default to **Sphere fast** in this branch. Only *painted figure sphere* shadow-receiver overlays are suppressed. Terrain receivers and all shadow casters stay unchanged.
- **Sphere full** on the top control bar re-enables the original figure-sphere receiver shading. The control is local to each viewer, does not send multiplayer messages, and does not alter save/checkpoint data.
- The separate **Shadows ON/OFF** control retains its original meaning. Shadows OFF removes all shadow work as before; Sphere mode matters only when shadows are on.
- The setting is session-local and resets to Fast on reload. No persistence migration, network protocol change or new content setting.
- Performance Lab owns its renderer variant during a benchmark. A **Reference** capture uses full shading even with Sphere fast selected. A **Selective** capture uses suppression even with Sphere full selected. Completion, Stop, menu exit during a case, or a failed render returns the next frame to the viewer's local mode. Manual repetitions can still switch rooms or start fresh runs between cases.
- No changes to attack logic, pathfinding, unit models, movement, shadow depth casters, renderer shadow-map dimensions, or the existing frame-rate draw gate.

## Required automated verification before promotion

```sh
python3 build.py
python3 verify.py
node --test tests/benchmark.test.mjs
npm install --prefix /tmp/veilwards-browser --no-save playwright-core
NODE_PATH=/tmp/veilwards-browser/node_modules node --test tests/outline-recovery.browser.mjs
```

The browser suite uses Chromium and the pinned Three.js CDN. Set `CHROMIUM_PATH` if Chromium is installed outside `/usr/bin/chromium`. The suite exercises the generated Solo HTML and multiplayer modules in WebGL 2 with SwiftShader, including desktop and emulated touch layouts. Its two-page multiplayer test exchanges game snapshots over a local test transport.

The build outputs are `dist/Veilwards_opt-02c_Solo.html` and `dist/Veilwards_opt-02c_Itch_Multiplayer.zip`.

## Required physical acceptance (not covered by Node unit tests)

1. Solo: Shadows ON, fast default → full rollback → fast again; move/rotate/zoom with selection outlines, different unit archetypes, effects, and active combat.
2. Local Training: live spawning/despawning and changing shadow settings. Verify new and recycled figure spheres honor the current policy, and visible terrain shadows/casters persist.
3. Multiplayer: host and guest can independently choose Fast/Full with no protocol/HP/position divergence. Include Android guest and reversed host roles when available.
4. Performance Lab: reference and selective A/S remain isolated from local mode. Compare identical settings, capture interruptions and shadow toggles; validate counters.
5. Repeat physical performance captures in ordinary active battles. Previous 200-active numbers were synthetic Training stress and cannot establish a 60-FPS PC or 30-FPS Android production target.
6. No physical presentation cadence, visual parity, or live WebRTC acceptance is claimed by this branch until tested.

## Rollback and release

The **Sphere full** control restores the original receiver rendering on the next draw. To undo the code change, revert the OPT-02C commit or do not merge this branch. Keep `v4.46`, `main`, and the original OPT-02B experimental branch unchanged. A separate review and explicit promotion authorization are required before merging into the accepted development baseline.
