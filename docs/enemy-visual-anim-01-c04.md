# Enemy Visual Laboratory · ANIM-01-C04

In **Movement and engagement**, choose **Original C03**, **Conservative**, or **Hold own territory** under **Enemy forward occupation**. Conservative is the default. Switching presets replans the next combat stations and leaves the figures' current positions and velocities in place. The optional overlay marks the allowed forward root line in violet. **Reset lab** restores Conservative, Refined 80% corrective movement, and Experimental 1.42-tile melee reach.

## Forward geometry

The laboratory measures forward along the unit vector from the enemy army anchor toward its engagement target. It uses the active marching layout, turned toward that direction, to find the frontmost marching root. A scaled body-depth allowance models the body ahead of that root. With the visual scale set to the reference proportions, these depths are 0.12 tiles for Swift, 0.17 for Wisp, and 0.25 for Brute. They scale with each archetype's crown-height setting.

Let *M* be that frontmost marching root, *B* be the scaled body depth, and *D* be the anchor separation at the station plan. The limit below is the furthest forward destination for a figure root, relative to its own anchor.

| Preset | Forward root destination |
| --- | --- |
| Original C03 | C03's target-distance arc and existing station search |
| Conservative | min(*M* + *B*, *D*/2) − *B* + 0.25 *B* |
| Hold own territory | min(*M* + *B*, *D*/2) − *B* |

The midpoint term can place the limit behind the normal frontage when armies crowd close. At the default scales and with room at the midpoint, the nominal Conservative limits are approximately 0.165 tiles for Swift, 0.138 for Wisp, and 0.075 for Brute. Hold uses approximately 0.128, 0.085, and 0.000 tiles. Swift's outer stations have a shallow setback of 0.06 times the scale ratio. Their lateral widths stay available for reassigning the rear figure to the front line. Wisp's sword arcs and Brute's reach gestures continue from their individual roots.

The same limit governs the nominal and alternate combat stations. The existing movement solver carries position and velocity across plan changes. It brakes forward movement before the boundary, so an inward replan can settle a figure gradually. Terrain recovery can temporarily take a different route. Other units, weapons, and limbs can still overlap in very tight formations.

Allied animation and the authority loop stay on the C03 implementation. Station plans use authoritative anchors and previous enemy stations. There are no changes to damage, rates, navigation, collision, targeting, or accepted Meshy assets.

## Recovery and build

The Solo artifact uses the pinned Three.js build and can be rebuilt with `python3 tools/build_enemy_visual.py --three-build-dir package/build`. [C03 exact source](https://github.com/dorgesilas/Veilwards/commit/0f2df12057f9f4fe2b7bd27b1dea5ec7cd6c2e95) · [C03 offline checkpoint](https://github.com/dorgesilas/Veilwards/tree/49ff717127032613c9ed8bd1416c56e76d705a16/experimental-delivery/en-vis-01-anim-01-c03)
