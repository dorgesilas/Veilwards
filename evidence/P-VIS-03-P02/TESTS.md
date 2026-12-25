# Passed scoped tests

## verify.py

- clicking an individual formation soldier selects its owner
- clicking another player’s formation does not order the selected unit to move
- hard ninety/180 turns pause travel and exchange front/rear formation stations
- all formation stances and immediate reversals have nonoverlapping character centers
- v4.34: new upgrades appear in reward and Training Ground UI, with versioned multiplayer isolation
- v4.38: Bran no longer freezes an enemy; attack cadence is unaffected by the stronger slow
- v4.36: rewards, Training Ground, log filters and guest snapshot include battlefield controls
- v4.39 F2: actual host callback and mutator reject invalid formations, preserve valid commands
- v4.42: formation and manual skills keep their established rules and do not replace the order
- v4.43 defense: manual target ignores the boundary but never drifts its newly designated anchor
- v4.43 defense: ranged units keep existing stationary basic range and attack cadence
- v4.43 modes: formation and skills remain orthogonal, with no free Main action on assignment
- v4.44 keyboard: Shift Z/X/C retains formations while plain keys arm tactics
- v4.44 pursuit: all three manual target-loss behaviors retain their fixed semantics
- v4.45 persistence: additional recruits, formation changes, orders and deselection do not renumber groups
- v4.45.1 insertion: reads, selection, formation, orders and phase changes never continuously sort established cards
- CF Batch1 action: three-model Swords ordinary attack is 10.2 and keeps its current interval
- CF Batch1 snapshots: attack effects cannot change committed base, formation, aura or Damage Training
- CF Batch1 impact defenses: enemy offense is committed before effects, target formation and Knight support are live
- CF3 damage: formation, Knight aura and upgrade combine once in Training and recorder
- CF2E base stats: hero lancer preserves nominal DPS at two seconds
- CF2E base stats: regiment lancer preserves nominal DPS at two seconds
- CF2E ordinary attack ends respawn protection before its first damage resolves
- CF2E Mira unified ATK, casualties, formation and Mend coefficients retain full precision
- Hero Focus directional movement uses march speed, prevents diagonals and navigates blocked cells
- Touch Focus repeats ordinary attacks on its valid lock despite repeated Attack taps
- RES-01 an ordinary attack committed en route completes before rescue
- ACT-I-01B: independent multi-node occupancy (2P and 4P across 3 nodes), unoccupied suspension, shared unlocks & gold, entitlements, and zero duplication

## Training damage containment

- V10 Training 25 preserves damage and contains a post-mutation exception (9230.757507ms)
- V10 Training 50 preserves damage and contains a post-mutation exception (5115.901924ms)
- V10 Training 75 preserves damage and contains a post-mutation exception (6806.382236ms)
- V10 Training 99 preserves damage and contains a post-mutation exception (6510.654595ms)
- V10 Training Custom preserves damage and contains a post-mutation exception (6684.725522ms)
- V10 Training Lethal preserves damage and contains a post-mutation exception (7126.225236ms)
- V10 Training Reset preserves damage and contains a post-mutation exception (8483.723362ms)
