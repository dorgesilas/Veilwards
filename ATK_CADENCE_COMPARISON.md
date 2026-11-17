# Batch 2E ATK and cadence comparison

Values are read from actual parent/candidate recruitment, promotion and Training functions. Nominal rates use full living models, Balanced formation and no aura, Damage Training, lifesteal or healing modifiers. Regiment rows are per independent detachment. Mira measures healing per second. Initial deployment offsets remain 0.15s for attackers and 1s for Mira; the table describes intervals between ordinary action starts.

| Unit / definition | Old interval s | Old base ATK | New interval s | New base ATK | Old DPS/HPS | New DPS/HPS |
|---|---:|---:|---:|---:|---:|---:|
| Bran Warband | 1.12 | 19 | 2 | 33.9285714286 | 16.9642857143 | 16.9642857143 |
| Kael Warband | 1.05 | 31 | 2 | 59.0476190476 | 29.5238095238 | 29.5238095238 |
| Wren Warband | 0.86 | 28 | 2 | 65.1162790698 | 32.5581395349 | 32.5581395349 |
| Mira Warband (healing) | 1.9 | 17 | 2 | 17.8947368421 | 8.94736842105 | 8.94736842105 |
| Swords Regiment / each detachment | 1.08 | 17 | 2 | 31.4814814815 | 15.7407407407 | 15.7407407407 |
| Spears Regiment / each detachment | 1.08 | 17 | 2 | 31.4814814815 | 15.7407407407 | 15.7407407407 |
| Bows Regiment / each detachment | 1.08 | 17 | 2 | 31.4814814815 | 15.7407407407 | 15.7407407407 |
| Knights Regiment / each detachment | 1.08 | 19 | 2 | 35.1851851852 | 17.5925925926 | 17.5925925926 |
| Lone Swordsman | 0.83 | 49 | 2 | 118.072289157 | 59.0361445783 | 59.0361445783 |
| Champion / one shop promotion | 0.83 | 56.84 | 2 | 136.963855422 | 68.4819277108 | 68.4819277108 |
| Legend / two shop promotions | 0.83 | 65.9344 | 2 | 158.878072289 | 79.4390361446 | 79.4390361446 |
| Training champion fixture (existing tier multiplier) | 0.83 | 56.84 | 2 | 136.963855422 | 68.4819277108 | 68.4819277108 |
| Training legend fixture (existing tier multiplier) | 0.83 | 66.15 | 2 | 159.397590361 | 79.6987951807 | 79.6987951807 |

CSV retains 17 significant digits. Base compensation is old underlying ATK × 2 / old interval only for old intervals below 2s. Existing promotion/Training multipliers remain unchanged; in particular the existing Training Legend 1.35 fixture differs slightly from two 1.16 shop promotions.

Attack speed uses 2/(1+bonus), floored at 0.5s (+300% effective cap; 2 ordinary actions/s). No existing speed-stacking/diminishing-return implementation exists in the inspected baseline, so this candidate adds no aggregation convention or item content. Mid-countdown changes preserve the scheduled remainder. Policy A continues timers through DBNO/ordinary respawn; Last Stand freezes them.

## Skill and secondary scaling at full baseline strength

| Action | Preserved coefficient | Old power | New power |
|---|---|---:|---:|
| Lone Wide Slash | 1.5 × Lone ATK | 73.5 | 177.108433735 |
| Lone Whirlwind / each spin | 1 × Lone ATK | 49 | 118.072289157 |
| Regiment Archer Backup | 0.5 × Regiment ATK | 8.5 | 15.7407407407 |
| Inspired Strike / rank 1 | 0.1 × Regiment ATK | 1.7 | 3.14814814815 |
| Inspired Strike / rank 2 | 0.2 × Regiment ATK | 3.4 | 6.2962962963 |
| Veterancy / each extra target | 1 × Regiment ATK | 17 | 31.4814814815 |
| Bran coordinated follow-up | 0.2 × participant ATK | 3.8 | 6.78571428571 |
| Wren coordinated follow-up | 0.2 × participant ATK | 5.6 | 13.023255814 |
| Regiment coordinated follow-up | 0.2 × participant ATK | 3.4 | 6.2962962963 |
| Knight coordinated follow-up | 0.2 × participant ATK | 3.8 | 7.03703703704 |
| Legacy Kael double / secondary | 0.55 × Kael ATK | 17.05 | 32.4761904762 |
| Legacy Wren pierce / secondary | 0.6 × Wren ATK | 16.8 | 39.0697674419 |
| Wren Piercing Strike | 0.7 × Wren ATK | 19.6 | 45.5813953488 |
| Lone coordinated follow-up | 0.2 × participant ATK | 9.8 | 23.6144578313 |
| Mira ordinary | 1 × Mira ATK | 17 | 17.8947368421 |
| Mira Focused Mend | 72/17 × Mira ATK | 72 | 75.7894736842 |
| Mira extra ordinary heal | 12/17 × Mira ATK | 12 | 12.6315789474 |
| Mira extra Mend heal | 50/17 × Mira ATK | 50 | 52.6315789474 |
| Bran Roundhouse | fixed 48 × formation | 48 | 48 |
| Kael Long Thrust | fixed 100 × formation | 100 | 100 |
| Wren Bullseye | fixed 112 × formation | 112 | 112 |
| Champion Whirl / level 0 | fixed 120 + 16 × level | 120 | 120 |
| Legendfall / level 0 | fixed 220 + 24 × level | 220 | 220 |

Existing casualty contributions, formation/aura multipliers, healing-dealt/received modifiers and Lone Damage Training apply through their existing paths. ATK-based skills and independent secondaries gain power naturally; their cooldowns/independent intervals and proc thresholds are unchanged. Fixed skills remain fixed; no blanket compensating nerf is applied.
