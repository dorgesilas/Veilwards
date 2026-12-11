# Enemy Visual Laboratory · ANIM-01-C02

The standalone Solo opens directly into Training Ground with the Meshy roster and **Redesigned · Individual** enabled. To inspect a fight, choose **Inspect enemy**, expand **Movement and engagement**, then turn on the overlay. Orange marks the enemy anchor, range ring and figures. Cyan marks the allied anchor and figures. White lines lead to destination stations. Colored arrows show displayed velocity and yellow arrows show the part of that velocity relative to the army anchor. The readout gives magnitudes in tiles per simulation second. The checked distance comes from the combat decision, which can precede an anchor step in the same tick.

**Run allied–enemy comparison** opens an isolated exercise with Kael and Swift. The opening legs use Kael's authoritative march profile and speed for both actors on parallel ground routes. They march, stop, turn and resume. The later legs use each actor's own movement profile and the standard combat rules through pursuit, melee entry, occupation and withdrawal. The stage label identifies the profile in use. The normal controls remain available around the exercise. **Reset lab** returns to the opening roster. Use **15 fps** to vary render submissions while the simulation keeps its normal callback schedule.

## Movement and engagement

- The enemy presentation adapter calls the integrated C09 `beginLooseMarch`, `stepLooseMarch`, `stepCoordinated`, `advanceFormationOffset` and station matcher. It runs after the authoritative update and uses existing target and strike observations. The accepted allied paths continue to call the same functions with their original arguments.
- Figure offsets are rebased from the previous displayed world position, including the final route step. A persistent horizontal velocity limits changes in speed and direction. The cap for requested speed comes from the archetype's authoritative pace plus a local recovery allowance. Gait phase follows accepted world displacement. Contact and ground clearance can clip a step, and the safe fraction continues through the step. A figure held at a terrain corner can use recent positions along its own army's route to return to formation.
- March station changes follow travel direction. A useful combat station requires legal melee range and a stationary approach phase. Ordinary replans wait for movement of at least 0.35 tiles or the existing 0.55-radian rematch threshold, with 0.32 seconds between replans. A real strike can immediately commit its target. Anticipation comes from cooldown and closing distance. Arms, weapons and torso deliver the attack from a grounded root.
- When combat groups crowd the same area, later groups give some preference to open stations around earlier enemy groups. This limits coincident poses during combat. Independent army anchors can still crowd nearly the same position, so dense formations can overlap.
- The normal laboratory still uses strict Euclidean melee eligibility below 1.1 tiles between army anchors. A passive enemy needs a real allied hit and an attacker in range. The overlay reports rejected retaliation separately from a currently selected target. After an allied hit from outside that radius, close silhouettes can coexist with no enemy counterattack.

## Reproduction

Use the pinned Three.js setup in [the model import guide](enemy-visual-meshy-02.md#reusing-the-import). Build the offline laboratory and serve the two revisions under separate local URLs.

```sh
python3 tools/build_enemy_visual.py --three-build-dir package/build
python3 verify.py
node tests/individual-animation.mjs
node tools/enemy_animation_benchmark.cjs C01_URL C02_URL test-results/enemy-parity/benchmark.json
```

For the passive Swift check on the opening field, enable **Invincible testing** and keep **Enemy aggression** off. With Kael selected, order him to the diagonal tile `(6,9)` relative to Swift at `(7,8)`. Let an ordinary allied attack resolve. Move Kael to the cardinal tile `(6,8)` and wait for his next attack. Then withdraw to `(6,9)`. The overlay distinguishes the 1.414-tile rejection, the 1.000-tile counterattack after provocation, and the end of retaliation on withdrawal.

C02 is an experimental continuation of the rejected C01 review. The C01 source and offline package remain recoverable. [C01 source](https://github.com/dorgesilas/Veilwards/commit/31a246d65e7462d68b1d113531b63c9d96be1ace) · [C01 offline checkpoint](https://github.com/dorgesilas/Veilwards/tree/497e9e136e1418f6fc2f6fe2489e723564a03293/experimental-delivery/en-vis-01-anim-01-c01)
