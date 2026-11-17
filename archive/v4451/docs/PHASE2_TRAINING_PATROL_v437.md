# Veilwards v4.37 — Training Patrol Scout

## Purpose
A simple, repeatable Training Ground enemy to test movement-control general upgrades without waiting for enemies to chase allied units. Normal campaign combat, stage progression, shops, Ascension and deferred rendering optimizations are unchanged.

## Player steps
1. Open **Training Ground** from the menu.
2. Set **Place on battlefield → Enemy dummy**.
3. Choose **Patrol Scout · back and forth**, press **Place unit on tile**, and tap a tile.
4. The gold-colored scout automatically marches in a straight, unobstructed line of up to six tiles, pivots at the far end, and walks back to its starting tile. It repeats continuously without attacking, **whether the global enemy-attack toggle is on or off**. It uses normal enemy turn/acceleration and movement-speed rules.
5. Spawn Bran and enable **Blocking Presence** to immobilize the scout; its path is not discarded. Move Bran out of range or remove the upgrade to release it.
6. Place a melee Regiment and enable **Intimidating Banner** to slow its patrol speed by 50% while in the aura. Two banners do not stack.
7. **Reset Combat Test** returns scout(s) to their original starting tile and restarts the patrol. **Clear enemies** or **Clear all** removes them. Leaving Training Ground also removes them.

## Implementation / boundaries
- `src/index.template.html`: additional local training-enemy option.
- `src/engine/07b_training_ground.part`: deterministic straight corridor chosen when placed (prefers the longest of east, west, south, north; max six tiles), patrol endpoints and march path; resets and toggle isolation.
- `src/engine/03_pathfinding_ai_and_combat.part`: one early update branch to use the standard march controller instead of pursuit/attacking; no new AI scheduling.
- `src/engine/04_world_camera_and_rendering.part`: gold patrol visual and the existing subdued enemy route guide for its real current march path.
- No patrol enemy is added to the campaign spawning table, reward pool, multiplayer messages, or checkpoint records. Multiplayer app/protocol version increments to 437 for release isolation; compact wire schema remains 9.

## Validation
- 192 source-level Node regression tests, including straight route, repeated endpoint visits, attacking disabled/on, Bran root/release, live arena reset, and enemy clearing. Normal gameplay tests preserved.
- Live WebGL/Android and WebRTC require user device tests. The HTML/CSS preview is **not a WebGL screenshot**.
