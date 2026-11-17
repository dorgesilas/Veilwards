# v4.15 — Follow Camera extension contract

This is a presentation-only viewer camera, not a controlled unit or multiplayer gameplay mechanic. `cameraFollow` lives in `src/engine/04_world_camera_and_rendering.part`. Do not serialize it, put it in run checkpoints, or make it alter squad positions/attack rules.

## Lifecycle
1. Plain `F`/camera dock `◎` asks `cameraFollowTarget()`, requiring a living, non-retired, locally owned squad during combat; otherwise show a toast and keep camera unchanged.
2. `toggleCameraFollow()` stores a snapshot of current `{x,z,yaw,span}` and a target span of 76% of the current orthographic view, clamped to camera zoom bounds.
3. `stepCameraFollow(dt)` runs once per animation frame, **after host/guest presentation update**. It resolves `state.squads[selected]` every frame; as selection changes, the camera automatically retargets. It interpolates x, z, span with frame-rate-independent exponential easing. Client positions continue to interpolate under the existing multiplayer guest code.
4. Plain `F` again calls `stopCameraFollow(true)` and eases back to exactly the saved pre-follow camera pose; manual pan (`panCameraPixels`, arrow panning) or Home resets disables follow without returning to the saved pose. Zoom and orbit remain available. Death or loss of ownership disengages.
5. `syncCameraFollowButton` updates accessible pressed state. The camera cannot send gameplay orders, change run states or alter wire packets.

## Input conflict and future extension
- Original v4.14 used F for the fourth skill on a 4-slot Lone Hero. In v4.15, **Shift+F** casts that fourth ability. The touch ability button remains available and visibly labels the new shortcut. Q/E/R and regiment Q/E selectors are unchanged.
- No third-person lock-to-rotation, camera collision handling, alternate follow offsets, shake or cinematic zoom levels yet. If added later, keep these as opt-in presentation effects.
- Current zoom target is `span * 0.76`, exponential easing constant `7.5`, both adjustable in `04`. Keep standard 3D orbit camera and existing selection/occlusion pipeline.

## Verification
`node --test tools/regression.test.mjs` checks follow target validity, ease/zoom, moving-target chasing, restoration, F vs Shift+F, and no networking leakage. `python tools/verify.py --baseline` checks build and archived hashes. Real WebGL/Android and multiplayer guest follow still need manual checks; do not claim as verified.
