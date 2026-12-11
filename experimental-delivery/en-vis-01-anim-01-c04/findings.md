# Combat frontage and live spacing

The laboratory opens with Conservative enemy occupation, Refined 80% corrective movement, and Experimental 1.42-tile melee reach. The new selector is under **Movement and engagement**. Original C03 and Hold own territory are immediate comparisons. The optional purple line marks the planned root boundary.

The owner screenshots show Swift figures among Kael’s soldiers with the enemy health bar behind them. The recreated clips use the stock Kael warband and Swift on Outpost 07, with ordinary move commands to the diagonal and cardinal tiles. The close-up uses the laboratory camera control. The exact camera and frames in the supplied crops were inferred.

## Live spacing with Kael

| Approach | Furthest Swift root in front of its anchor, p95 | Nearest Swift–Kael root gap, p05 |
| --- | ---: | ---: |
| Diagonal | 0.733 → 0.185 tiles | 0.032 → 0.520 tiles |
| Cardinal | 0.569 → 0.178 tiles | 0.129 → 0.504 tiles |

Values are Original C03 → Conservative. We sampled displayed roots from 1.2 simulation seconds after arriving until the next move order. Root gaps estimate spacing. Weapons, limbs, scale and camera projection determine visible silhouette overlap.

The two live close-up runs used the same ordinary approach, hold and withdrawal controls. Both retaliated on legal provocation and released Kael after withdrawal. A separate 13-order run with the C04 defaults exercised changing directions and pursuit by all three enemy groups. Footage uses the 1× simulation clock. Software rendering dropped some wall-clock frames.

[Diagonal original](diagonal-original.png) · [Diagonal conservative](diagonal-conservative.png) · [Cardinal original](cardinal-original.png) · [Cardinal conservative](cardinal-conservative.png) · [Close-up comparison](spacing-comparison.mp4) · [C04 pursuit](pursuit.mp4)

## Controlled spacing across the roster

| Archetype | Original depth | Conservative depth | Hold depth | Original → Conservative frontage width |
| --- | ---: | ---: | ---: | ---: |
| Swift | 0.597 | 0.163 | 0.128 | 0.768 → 0.845 |
| Wisp | 0.480 | 0.142 | 0.089 | 0.693 → 0.691 |
| Brute | 0.332 | 0.069 | 0.000 | 0.000 → 0.000 |

Depth values are tiles ahead of the army anchor, averaged across six per-case p95 samples at the default scale. Cases included each of the three allied opponent types at both diagonals and cardinals. Width measures the lateral spread between roots along the same axis. Brute has a single figure.

The 162 controlled engagements covered each enemy archetype, the Kael warband, a vanguard regiment detachment and a lone hero, cardinal and diagonal approaches, and three visual scales per archetype including 220%. Every paired authority snapshot and attack ledger matched. The combat, raised-terrain, and mixed workloads also matched across presets. Original C03 reproduced the preceding build’s sampled enemy trajectories. All three Swift slots struck, including the figure reassigned from the rear. Wisp kept both sword attacks and Brute retained its weight transfer and fist cue.

Switching presets in an active diagonal engagement retained each displayed position on the switch frame. At 60 simulation steps/s, the largest next-step displacement was 0.018 tiles. The bounded roots settled within 0.007 tiles of the forward line in the switch exercise. The separate 2,295-case terrain recovery sweep had zero stranded routes and no sampled wall crossings. The production verifier passed 1,147 gameplay checks, 32 benchmark checks and the exact Batch 1 comparison.

The boundary applies to root destinations. Existing momentum, changes in target direction and terrain recovery can take a root briefly beyond the line. The conservative spacing can leave air between a weapon and the opposing model at maximum range. Mesh intersections can still occur in crowds, particularly at enlarged scales. The laboratory keeps authoritative melee independent of those visual distances. Owner visual approval and physical-device performance remain pending.
