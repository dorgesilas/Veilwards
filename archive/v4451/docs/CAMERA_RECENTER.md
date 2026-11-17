# v4.16 — One-shot unit recenter (viewer-only)

## User contract
- PC: **double-press the same number (1–4)** within **340 ms**; the first press still selects. Key auto-repeat does not count. Shift+number continues to select a regiment's Bravo detachment and can also be double-pressed to focus that half. Reserved deployment slots continue mapping to their base squad.
- Touch/mouse: **double-tap or double-click** the same **unit card/icon** in the bottom command bar; the first activation selects. Regiment Q/E detachment buttons focus their respective halves. Browser native double-tap zoom is disabled on the HUD only (`touch-action:manipulation`), leaving battlefield pinch unaffected.
- Hero portrait is **selection-only** now. The former portrait click-to-cast-ability behavior was removed to prevent accidental skill use on the first tap of a double-tap. Skills stay accessible on Q, skill dock, and touch ability buttons.
- Both gestures pan the camera smoothly to the unit's **position at activation**, preserving existing yaw and zoom; camera does **not** follow further movement. F still toggles persistent tracking.
- If focus is requested during F follow, follow stops **without restoring the saved view**. If user drags, pans, zooms, rotates or resets camera, the in-flight recenter stops. Invalid/dead/remote units cannot trigger focus.

## Code map / invariants
- `src/engine/05_ui_input_and_screen_flow.part`: `DOUBLE_SELECT_MS`, `activateUnitSelection()` share a source-keyed (card:id / key:number) 340-ms activation history. Click wiring in `makeCards`, key handling in `keydown`. No game commands are dispatched by this helper.
- `src/engine/04_world_camera_and_rendering.part`: `cameraCenter.target` is a frozen `{x,z}` world offset, not a squad ID; `centerCameraOnSquad()`, `cancelCameraCenter()`. `stepCameraFollow(dt)` runs the one-shot interpolation in the presentation loop and stops when it reaches the captured target, then reverts to existing follow handling. Manual camera operations cancel it.
- `src/engine/08_game_loop_and_boot.part`: camera step remains after host/guest presentation update, before render. No change to battle state, run checkpoint, multiplayer payload, map/pathfinding, or source build architecture. Protocol 414/wire v6 remain compatible with v4.14/4.15.
- Automated regression tests cover triggering, timing, auto-repeat, source independence, regiment half, frozen target, preserved zoom/yaw, follow cancellation and networking isolation.

## Still needs human QA
Check actual Android double-tap (without native zoom or ghost movement), desktop double-click/card hitboxes, unit already at center, movement during focus, screen-edge clipping at max zoom, solo and real WebRTC cross-device views. Static tests cannot establish WebGL or browser UX correctness.
