# OPT-02B selective receiver hardware test

Use the OPT-02B Solo build on PC or a private HTML5 deployment of the Multiplayer ZIP on Android. Open **Performance Lab** in the main menu. Use a local Training scenario in either build. The renderer option starts on **Reference rendering**.

| Case | Rendering option | Shadows |
|---|---|---|
| A | Reference rendering | On |
| S | Selective figure-sphere receiver suppression | On |
| C | Receiver overlays off | On |

1. On the RTX 4060 and Adreno 710, run **Training · 200 idle** with **Quick** for A, S and C. Hold the camera, selection, viewport, framebuffer scale and power settings fixed. Keep the tab in the foreground and record trial order, browser GPU backend and Android thermal conditions.
2. Export the JSON for every case. Compare game-render FPS, Three.js CPU wall time, GPU execution where supported, main and depth calls, receiver and caster counts, and simulation advancement. A should match the accepted baseline. S should retain terrain and other receivers, and keep the same depth calls.
3. Repeat promising results with **Formal** and then **Training · 200 active**. Keep the camera fixed within each performance run. Use separate matched screenshots for the default camera, closer views and rotated camera angles.
4. Check terrain and ground contact, larger-object shadow edges, main silhouettes, selection rings and outlines, and hands or accessories during combat. Send the JSON and screenshots to the coordination room for review. Treat C as a performance control.

The renderer panel exports the new variant as `figure-sphere-receivers-off`. Schema version 1 keeps the existing fields and accepts the new ID. Normal rendering resumes after Stop, completion or interruption. A render failure or WebGL context loss ends the selective diagnostic. The new option suppresses receiver meshes only during the experiment. This branch is for acceptance testing and requires separate approval for adoption.

For Android, set an authorized itch.io test project to **HTML**. Upload the ZIP unchanged and select **This file will be played in the browser** and **Mobile friendly**. Preview, then use **Restricted** visibility and verify tester access. Open **Performance Lab** from the hosted game. [Private hosting instructions](opt-02-shadow-matrix.md#private-android-deployment)

## Browser regression for outline recovery

Run from the repository root with Chromium installed and access to the pinned Three.js CDN. The test loads the built Solo distribution and runs WebGL 2 through SwiftShader. Set `CHROMIUM_PATH` to your Chromium executable if it differs from `/usr/bin/chromium`.

```sh
python3 build.py
npm install --prefix /tmp/veilwards-browser --no-save playwright-core
NODE_PATH=/tmp/veilwards-browser/node_modules node --test tests/outline-recovery.browser.mjs
```
