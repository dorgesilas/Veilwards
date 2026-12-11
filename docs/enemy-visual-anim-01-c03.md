# Enemy Visual Laboratory · ANIM-01-C03

C03 starts from the conditionally accepted C02 movement controller. The laboratory opens with **Refined · 80%** movement and **Experimental · 1.42 tiles** reach. Both selectors are under **Movement and engagement** and take effect on the same battlefield. **Reset lab** restores the C03 defaults. [C02 source and checkpoint](https://github.com/dorgesilas/Veilwards/commit/beec9278d7749c56c1a28215f4eba4939f65606c)

## Corrective movement

| Preset | Station correction and catch-up allowance | Normal acceleration limit |
| --- | ---: | ---: |
| C02 | 100% | 8.0 tiles/s² |
| Mild | 90% | 7.6 tiles/s² |
| Refined | 80% | 7.2 tiles/s² |
| Relaxed | 70% | 6.8 tiles/s² |

The percentage scales the station-seeking part of loose march and the existing 0.45 tiles/s allowance above the army's marching pace. During combat and formation recovery it scales the local speed limit and approach speed. The army's translation contribution stays at the C02 setting. The displayed root still carries its velocity across simulation ticks and the gait advances with accepted world displacement. Verified recovery waypoints around obstacles retain the full C02 correction budget. Clipping can brake a figure more quickly than the normal acceleration limit.

The control applies to **Redesigned · Individual**. The C02 alliance adapter, station selection, terrain trail and attack poses remain in use.

## Enemy melee reach

The experimental reach is used for the Swift, Wisp and Brute laboratory attack decision and passive retaliation. That decision informs pursuit, station occupation, attack anticipation and the range overlay. The predicate is a strict Euclidean distance below the chosen range. Both one-tile cardinal gaps and one-by-one tile diagonals qualify at 1.42 tiles. Kael still has 2.0 tiles of spear reach.

Changing the preset invalidates the displayed target observation. On the next simulation step, active attackers are rechecked using the selected reach and their normal cooldowns. Passive retaliation still requires a real allied hit. Lowering reach can end a retaliation commitment, and a previously rejected attacker needs a fresh hit to provoke the enemy.

The standalone build is the experimental test surface. The production engine retains its existing 1.10-tile value. Physical mobile performance, final movement and balance approval remain owner review items. [C02 offline delivery](https://github.com/dorgesilas/Veilwards/tree/9b223bd2843f0ea5212458646c96195be16726eb/experimental-delivery/en-vis-01-anim-01-c02)
