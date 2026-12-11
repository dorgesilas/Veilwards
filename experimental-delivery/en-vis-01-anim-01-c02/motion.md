# C02 live motion evidence

Each owner-pattern replay accepted 13 ordinary battlefield move orders for Kael. The default armies and camera were used in both. The sequence approaches the enemy pack while it is passive, then enables aggression as Kael changes direction repeatedly, travels diagonally and moves back through pursuit. The recording’s opening arrangement was inferred from its visible army anchors. The stock laboratory puts the three enemy groups in a different order.

Both captures ran in the ordinary Solo loop at the 1× game setting. Video timing is assigned from the game's actual simulation clock because software WebGL dropped wall-clock frames. No attack, route, position or cooldown was injected in these replays. The clips show the sampled gameplay poses with repeated frames where needed to preserve simulation timing.

Live C01 sampled 273 draw frames over 16.31 simulation seconds and 48.4 wall seconds. C02 sampled 273 over 16.31 simulation seconds and 27.9 wall seconds. The 60-fps cap was configured for both. The resulting software draw rates were 5.6 and 9.8 per wall second.

| Archetype | p95 speed, tiles/s | Peak speed, tiles/s | Peak root step, tiles | p95 correction, tiles/s | Peak correction, tiles/s | p95 acceleration, tiles/s² | Peak acceleration, tiles/s² |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Swift | 1.881 → 1.350 | 3.585 → 1.552 | 0.215 → 0.093 | 1.506 → 1.350 | 2.983 → 2.472 | 25.237 → 8.000 | 56.579 → 15.008 |
| Wisp | 1.209 → 0.958 | 2.416 → 1.350 | 0.145 → 0.081 | 1.171 → 0.957 | 2.416 → 1.350 | 16.854 → 8.000 | 42.149 → 8.000 |
| Brute | 1.189 → 0.704 | 1.805 → 1.155 | 0.108 → 0.069 | 0.971 → 0.270 | 1.741 → 1.155 | 13.010 → 3.253 | 37.440 → 8.000 |

Values are C01 → C02. The speed uses successive displayed roots, including C01 strike translation. Correction is the vector change relative to the army anchor. Acceleration is the change in sampled velocity divided by the midpoint span between samples. These measurements are in simulation time. Actual collision clipping can brake a figure faster than the ordinary 8 tiles/s² input slew.

C01 used an ineligible combat station during 79 of 480 sampled authority decision frames across the three enemy armies. The same count was 0 of 481 in C02. The samples with at least one visible enemy/allied root pair within 0.58 tiles while the checked or closest anchor was outside enemy range went from 66 to 32. This is a proximity measure. Mesh extent and camera projection determine actual silhouette contact.

## Matched allied comparison

| Movement with Kael's 1.43 tiles/s march pace | Allied soldier p95 | Swift p95 |
| --- | ---: | ---: |
| Straight march and stop | 1.427 | 1.425 |
| Diagonal march | 1.429 | 1.429 |
| Change direction | 1.424 | 1.416 |

The opening legs run on parallel lanes three tiles apart. Their authoritative trajectories align within floating-point precision. The sample compares the ordinary allied soldier roots with Swift roots. After the matched legs, normal movement rates resume, and the same exercise goes through pursuit, melee, occupation and withdrawal. This compares controller behavior while retaining different silhouettes, weapon reach and animation profiles.

[Motion plot](motion.png) · [Before and after](pursuit-comparison.mp4) · [Paired exercise](allied-enemy-comparison.mp4)
