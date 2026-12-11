# Movement calibration and melee reach findings

The standalone opens at Refined 80% and Experimental 1.42 tiles. Both selectors are under **Movement and engagement**. Calibration applies to the individual redesigned enemies. Reach applies to all three presentations in the laboratory. Reset lab restores the defaults.

## Movement measurements

| Preset | Combat station speed p95, tiles/s | March root speed p95, tiles/s | Turning correction speed p95, tiles/s | Maximum march offset, tiles |
| --- | ---: | ---: | ---: | ---: |
| 100% | 1.350 | 0.967 | 0.805 | 0.401 |
| 90% | 1.215 | 0.961 | 0.771 | 0.406 |
| 80% | 1.080 | 0.957 | 0.744 | 0.412 |
| 70% | 0.945 | 0.948 | 0.708 | 0.418 |

The station sample uses moving figures around armies settled in combat. The turning sample includes anchor reversals and velocity carried from earlier steps. Refined reduced the station p95 by 20% and the turning correction p95 by 7.5%. Marching root speed p95 changed by about 1%, with 0.011 tiles more maximum offset in this sample. The 100% preset reproduced C02 pose and authority samples exactly under Legacy reach. All four presets produced identical authority in the four matched scenarios.

## Reach and balance

These controlled five-second cases used each archetype against Kael. A passive test waited for a real spear hit at 0.35 s. The aggressive pursuit began 2.25 tiles away with the enemy ready to attack. Damage values count incoming enemy attack damage in the measured window.

| Archetype | First enemy hit at the 1.414-tile diagonal | Diagonal attacks and damage received, Legacy → Experimental | Pursuit first hit, Legacy → Experimental | Pursuit attacks and damage received, Legacy → Experimental |
| --- | --- | --- | --- | --- |
| Swift | 0.35 s with Experimental | 0 / 0 → 5 / 35 | 1.08 → 0.87 s | 5 / 35 → 5 / 35 |
| Wisp | 0.35 s with Experimental | 0 / 0 → 4 / 28 | 1.63 → 1.32 s | 3 / 21 → 4 / 28 |
| Brute | 0.35 s with Experimental | 0 / 0 → 4 / 44 | 2.22 → 1.78 s | 3 / 33 → 3 / 33 |

The 234 directional and approach cases covered all four cardinal directions and four adjacent diagonals for each archetype. Both presets passed one-tile cardinal and in-range continuous diagonal cases. The 1.414-tile diagonal qualifies with Experimental reach. A diagonal at approximately 1.428 tiles remained outside both ranges. Kael landed a spear hit from 1.75 tiles without provoking retaliation. Passive enemies stayed idle before a real hit and dropped an attacker on withdrawal. Switching Experimental to Legacy during a counterattack released the invalid commitment at the next simulation step. Switching back required a fresh hit. The switch preserved positions and the running attack cooldown.

Every sampled enemy attack was inside the chosen radius with its route stopped. All three Swift figures delivered a cosmetic strike at the expanded diagonal. The enemy hit amount, cooldown, health and movement stats matched C02. The increased damage in some windows came from earlier or additional opportunities. The production reach and allied weapon ranges retain their existing values.

## Live gameplay and coverage

- Refined / Legacy pursuit accepted 13 ordinary move orders over 16.42 simulation seconds. The selected scenes ran at the 1× setting.
- Refined / Experimental pursuit accepted 13 ordinary move orders over 16.32 simulation seconds. The selected scenes ran at the 1× setting.
- Legacy passive approach accepted 4 ordinary move orders over 18.00 simulation seconds. The selected scenes ran at the 1× setting.
- Experimental passive approach accepted 4 ordinary move orders over 17.96 simulation seconds. The selected scenes ran at the 1× setting.
- Mild pursuit accepted 4 ordinary move orders over 6.20 simulation seconds. The selected scenes ran at the 1× setting.
- Relaxed pursuit accepted 4 ordinary move orders over 6.20 simulation seconds. The selected scenes ran at the 1× setting.

The live passive replay recorded zero Swift attacks in the Legacy diagonal window and three in the Experimental diagonal window. The first Experimental counter in that window was 1.41 simulation seconds after Kael reached the diagonal tile, following his ordinary spear hit. A neutral allied approach caused no retaliation in either replay. Both presets counterattacked at the cardinal hold and stopped on withdrawal where the attacker left their radius.

[Legacy diagonal overlay](diagonal-legacy.png) · [Experimental diagonal overlay](diagonal-experimental.png)

The Refined terrain sweep reproduced 2295 C02 route and scale cases across all archetypes and covered the 220% setting. There were 0 stranded routes and 0 routes with a root crossing a blocked cell. The gameplay harness passed 1,147 checks, all 32 benchmark checks and the exact Batch 1 comparison.

The video uses the captured poses at their recorded simulation times because software WebGL missed wall-clock frames. The graphics check opened the exact HTML with browser networking disabled. Dense formations can still overlap, and the current measurements describe displayed roots and software render submission. Physical mobile performance, owner visual acceptance and the production balance decision are pending.
