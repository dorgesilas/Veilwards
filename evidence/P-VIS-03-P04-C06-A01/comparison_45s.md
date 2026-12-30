# P04-C06 vs P04-C06-A01 — 45-Second Normal-Play Comparison (100% Stress)

Authoritative gameplay hashes matched **100% (18/18 scenarios)** between delivered C06 (`c81edbe2`) and C06-A01 (`09f1d16d`).

## Shipped Warband Training Solo — Per Scenario, Role & Rank

| Scenario | Role & Rank | Elig | Att | C06 St/Fin (Pass) | A01 St/Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) | C06 Rejects | A01 Rejects |
|---|---|---:|---:|---|---|---:|---:|---|---|
| `wren_1target_45s` | archer:captain | 23 | 23 | 6/6 (7) | **6/6 (7)** | 49.5% (51.5%) | **49.5% (51.5%)** | busy 13, reserved 3, attack 1 | busy 13, reserved 3, attack 1 |
| `wren_1target_45s` | archer:soldier | 92 | 92 | 68/58 (7) | **68/58 (7)** | 68.6% (72.0%) | **68.6% (72.0%)** | busy 9, reserved 5, attack 4, body 2, cap 2, banner 1, fourth 1 | busy 9, reserved 5, attack 4, body 2, cap 2, banner 1, fourth 1 |
| `adjacent_melee_2targets_45s` | lancer:captain | 23 | 23 | 0/0 (0) | **17/14 (0)** | 0.0% (0.0%) | **54.3% (58.5%)** | body 23 | body 5, cap 1 |
| `adjacent_melee_2targets_45s` | lancer:soldier | 46 | 46 | 1/1 (0) | **13/12 (4)** | 0.8% (0.8%) | **13.1% (14.4%)** | body 22, fourth 17, cap 6 | busy 13, body 8, cap 6, reserved 6 |
| `adjacent_melee_2targets_45s` | vanguard:captain | 22 | 22 | 0/0 (0) | **2/2 (0)** | 0.0% (0.0%) | **7.0% (8.1%)** | body 22 | body 20 |
| `adjacent_melee_2targets_45s` | vanguard:soldier | 44 | 44 | 0/0 (0) | **15/15 (2)** | 0.0% (0.0%) | **13.4% (14.4%)** | body 35, fourth 9 | fourth 16, body 6, cap 5, busy 2 |
| `warband_shield_vanguard_45s` | vanguard:captain | 23 | 23 | 0/0 (0) | **14/14 (2)** | 0.0% (0.0%) | **57.7% (63.7%)** | body 23 | body 7, cap 2 |
| `warband_shield_vanguard_45s` | vanguard:soldier | 66 | 66 | 0/0 (0) | **41/38 (8)** | 0.0% (0.0%) | **39.8% (41.5%)** | body 52, fourth 14 | busy 15, reserved 6, cap 3, body 1 |
| `warband_shield_lancer_45s` | lancer:captain | 23 | 23 | 0/0 (0) | **0/0 (0)** | 0.0% (0.0%) | **0.0% (0.0%)** | fixed 13, body 10 | body 23 |
| `warband_shield_lancer_45s` | lancer:soldier | 22 | 22 | 0/0 (0) | **13/13 (2)** | 0.0% (0.0%) | **11.1% (11.4%)** | fixed 14, body 8 | body 8, cap 1 |
| `warband_pair_vanguard_45s` | vanguard:captain | 23 | 23 | 0/0 (0) | **3/3 (2)** | 0.0% (0.0%) | **17.7% (18.8%)** | body 22, attack 1 | body 16, cap 4 |
| `warband_pair_vanguard_45s` | vanguard:soldier | 69 | 69 | 2/2 (0) | **32/30 (2)** | 1.7% (1.9%) | **28.0% (29.2%)** | body 37, fourth 19, cap 11 | body 23, busy 6, cap 6, fourth 1, reserved 1 |
| `warband_pair_lancer_45s` | lancer:captain | 23 | 23 | 0/0 (0) | **2/2 (2)** | 0.0% (0.0%) | **14.4% (16.2%)** | body 23 | body 19, cap 2 |
| `warband_pair_lancer_45s` | lancer:soldier | 69 | 69 | 2/2 (0) | **26/25 (6)** | 1.7% (1.7%) | **26.7% (27.6%)** | body 37, fourth 21, cap 9 | body 21, cap 9, banner 6, busy 5, fourth 1, reserved 1 |
| `warband_pair_archer_45s` | archer:captain | 23 | 23 | 7/6 (6) | **7/6 (6)** | 50.5% (52.3%) | **50.5% (52.3%)** | busy 10, reserved 2, attack 1, banner 1, body 1, cap 1 | busy 10, reserved 2, attack 1, banner 1, body 1, cap 1 |
| `warband_pair_archer_45s` | archer:soldier | 92 | 92 | 64/52 (7) | **64/52 (7)** | 64.6% (67.6%) | **64.6% (67.6%)** | busy 9, cap 6, reserved 5, attack 4, body 2, banner 1, fourth 1 | busy 9, cap 6, reserved 5, attack 4, body 2, banner 1, fourth 1 |
| `warband_balanced_lane_vanguard_45s` | vanguard:captain | 20 | 20 | 13/12 (5) | **17/16 (1)** | 61.2% (65.2%) | **61.2% (68.4%)** | body 6, cap 1 | body 2, cap 1 |
| `warband_balanced_lane_vanguard_45s` | vanguard:soldier | 82 | 82 | 50/48 (10) | **58/54 (3)** | 53.5% (56.2%) | **53.6% (56.5%)** | busy 22, reserved 7, cap 2, fourth 1 | busy 11, cap 6, reserved 5, body 2 |
| `warband_balanced_lane_lancer_45s` | lancer:captain | 20 | 20 | 10/10 (2) | **16/16 (1)** | 42.4% (44.8%) | **60.0% (63.2%)** | body 7, cap 3 | body 3, cap 1 |
| `warband_balanced_lane_lancer_45s` | lancer:soldier | 40 | 40 | 20/20 (9) | **15/15 (6)** | 22.6% (24.1%) | **16.2% (17.2%)** | busy 8, fourth 5, sector 5, reserved 2 | busy 10, sector 10, reserved 4, body 1 |
| `warband_balanced_lane_archer_45s` | archer:captain | 21 | 21 | 14/13 (4) | **14/13 (4)** | 65.0% (69.2%) | **65.0% (69.2%)** | busy 5, body 1, reserved 1 | busy 5, body 1, reserved 1 |
| `warband_balanced_lane_archer_45s` | archer:soldier | 63 | 63 | 32/27 (13) | **32/27 (13)** | 39.1% (40.3%) | **39.1% (40.3%)** | busy 16, reserved 5, attack 4, sector 4, body 2 | busy 16, reserved 5, attack 4, sector 4, body 2 |
| `warband_spear_lane_vanguard_45s` | vanguard:captain | 20 | 20 | 0/0 (0) | **19/18 (0)** | 0.0% (0.0%) | **66.8% (74.1%)** | body 16, cap 4 | cap 1 |
| `warband_spear_lane_vanguard_45s` | vanguard:soldier | 40 | 40 | 14/13 (4) | **28/27 (5)** | 13.8% (14.6%) | **25.4% (27.2%)** | body 23, cap 2, fourth 1 | busy 9, reserved 2, fourth 1 |
| `warband_spear_lane_lancer_45s` | lancer:captain | 21 | 21 | 0/0 (0) | **15/14 (0)** | 0.0% (0.0%) | **50.4% (53.6%)** | body 21 | body 5, cap 1 |
| `warband_spear_lane_lancer_45s` | lancer:soldier | 19 | 19 | 0/0 (0) | **12/12 (2)** | 0.0% (0.0%) | **10.2% (10.5%)** | fourth 13, body 6 | fourth 7 |

## Warband Aggregate Rollup by Role & Rank (All 12 Scenarios, 45 s each)

| Role & Rank | Elig | Att | C06 St/Fin (Pass) | A01 St/Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) | C06 Top Rejects | A01 Top Rejects |
|---|---:|---:|---|---|---:|---:|---|---|
| **vanguard (captain)** | 108 | 108 | 13/12 (5) | **55/53 (5)** | 12.4% (13.2%) | **42.3% (46.9%)** | body 89, cap 5, attack 1 | body 45, cap 8 |
| **vanguard (soldier)** | 301 | 301 | 66/63 (14) | **174/164 (20)** | 13.1% (13.8%) | **31.3% (33.1%)** | body 147, fourth 44, busy 22, cap 15, reserved 7 | busy 43, body 32, cap 20, fourth 18, reserved 14 |
| **vanguard (all)** | 409 | 409 | 79/75 (19) | **229/217 (25)** | 12.9% (13.7%) | **33.4% (35.7%)** | body 236, fourth 44, busy 22, cap 20, reserved 7, attack 1 | body 77, busy 43, cap 28, fourth 18, reserved 14 |
| **lancer (captain)** | 110 | 110 | 10/10 (2) | **50/46 (3)** | 8.6% (9.1%) | **36.0% (38.5%)** | body 84, fixed 13, cap 3 | body 55, cap 5 |
| **lancer (soldier)** | 196 | 196 | 23/23 (9) | **79/77 (20)** | 5.0% (5.3%) | **15.1% (15.9%)** | body 73, fourth 56, cap 15, fixed 14, busy 8, sector 5, reserved 2 | body 38, busy 28, cap 16, reserved 11, sector 10, fourth 8, banner 6 |
| **lancer (all)** | 306 | 306 | 33/33 (11) | **129/123 (23)** | 5.6% (5.9%) | **18.8% (19.9%)** | body 157, fourth 56, fixed 27, cap 18, busy 8, sector 5, reserved 2 | body 93, busy 28, cap 21, reserved 11, sector 10, fourth 8, banner 6 |
| **archer (captain)** | 67 | 67 | 27/25 (17) | **27/25 (17)** | 55.2% (57.9%) | **55.2% (57.9%)** | busy 28, reserved 6, attack 2, body 2, banner 1, cap 1 | busy 28, reserved 6, attack 2, body 2, banner 1, cap 1 |
| **archer (soldier)** | 247 | 247 | 164/137 (27) | **164/137 (27)** | 57.0% (59.5%) | **57.0% (59.5%)** | busy 34, reserved 15, attack 12, cap 8, body 6, sector 4, banner 2, fourth 2 | busy 34, reserved 15, attack 12, cap 8, body 6, sector 4, banner 2, fourth 2 |
| **archer (all)** | 314 | 314 | 191/162 (44) | **191/162 (44)** | 56.6% (59.2%) | **56.6% (59.2%)** | busy 62, reserved 21, attack 14, cap 9, body 8, sector 4, banner 3, fourth 2 | busy 62, reserved 21, attack 14, cap 9, body 8, sector 4, banner 3, fourth 2 |

## Ordinary Regiment Harness (`mixed9` C06 vs `mixed9_a01` C06-A01, 45 s each)

| Scenario | Role | Elig | Att | C06 St/Fin (Pass) | A01 St/Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) | C06 Rejects | A01 Rejects |
|---|---|---:|---:|---|---|---:|---:|---|---|
| `regiment_pair_vanguard_45s` | vanguard:soldier | 69 | 69 | 27/26 (0) | **59/52 (13)** | 17.2% (17.8%) | **40.4% (42.6%)** | body 42 | cap 5, body 3, busy 2 |
| `regiment_crowd_vanguard_45s` | vanguard:soldier | 91 | 91 | 25/24 (5) | **60/57 (10)** | 20.6% (21.1%) | **47.8% (50.7%)** | body 43, fourth 8, busy 7, enemy 4, reserved 2, cap 1, sector 1 | busy 16, cap 8, reserved 4, body 2, fourth 1 |
| `regiment_pair_lancer_45s` | lancer:soldier | 69 | 69 | 40/39 (3) | **67/58 (9)** | 27.6% (29.0%) | **41.0% (43.3%)** | body 26, busy 2, banner 1 | body 1, cap 1 |
| `regiment_crowd_lancer_45s` | lancer:soldier | 92 | 92 | 25/23 (15) | **67/64 (6)** | 27.4% (28.3%) | **50.0% (51.9%)** | busy 28, cap 16, reserved 7, body 6, enemy 5, fourth 5 | busy 14, cap 3, enemy 3, reserved 3, banner 2 |
| `regiment_pair_archer_45s` | archer:soldier | 115 | 115 | 109/89 (0) | **109/89 (0)** | 79.1% (83.3%) | **79.1% (83.3%)** | busy 2, cap 2, reserved 2 | busy 2, cap 2, reserved 2 |
| `regiment_crowd_archer_45s` | archer:soldier | 115 | 115 | 109/89 (0) | **109/89 (0)** | 79.1% (83.3%) | **79.1% (83.3%)** | busy 2, cap 2, reserved 2 | busy 2, cap 2, reserved 2 |

## Clearances & Captain Weapon Safety (45 s Warband)

| Scenario | C06 minSt / minRend | A01 minSt / minRend | C06 unsafeCap | A01 unsafeCap | Auth Parity |
|---|---|---|---|---|---|
| `wren_1target_45s` | 0.34 / 0.34 | 0.34 / 0.34 | 0 | 0 | `3001fbee3c527ac4` (match) |
| `adjacent_melee_2targets_45s` | 0.3647 / 0.2119 | 0.305 / 0.2119 | 112 | 12 | `02fc385dafef3405` (match) |
| `warband_shield_vanguard_45s` | — / 0.2486 | 0.28 / 0.2486 | 148 | 12 | `56696c1dd0ca66df` (match) |
| `warband_shield_lancer_45s` | — / 0.2667 | 0.2867 / 0.2667 | 0 | 0 | `69675faadd91a5e1` (match) |
| `warband_pair_vanguard_45s` | 0.3944 / 0.2658 | 0.2892 / 0.2658 | 0 | 3 | `56696c1dd0ca66df` (match) |
| `warband_pair_lancer_45s` | 0.3717 / 0.2891 | 0.2891 / 0.2891 | 22 | 0 | `69675faadd91a5e1` (match) |
| `warband_pair_archer_45s` | 0.3171 / 0.3171 | 0.3171 / 0.3171 | 0 | 0 | `3001fbee3c527ac4` (match) |
| `warband_balanced_lane_vanguard_45s` | 0.3757 / 0.3276 | 0.34 / 0.2762 | 1 | 0 | `c8aa04fda62950e3` (match) |
| `warband_balanced_lane_lancer_45s` | 0.3668 / 0.3668 | 0.34 / 0.3275 | 0 | 0 | `9a5db31a45a6ff84` (match) |
| `warband_balanced_lane_archer_45s` | 0.3 / 0.3 | 0.3 / 0.3 | 0 | 0 | `782bef8402794356` (match) |
| `warband_spear_lane_vanguard_45s` | 0.3475 / 0.2552 | 0.28 / 0.2552 | 0 | 0 | `0f23df25e564d03f` (match) |
| `warband_spear_lane_lancer_45s` | — / 0.2546 | 0.28 / 0.2546 | 0 | 0 | `5b3b2625bf9dd1b0` (match) |
