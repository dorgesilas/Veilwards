# Batch1 measured numerical comparison

Actual source callbacks ran independently against the original v4.45.1 and candidate, using identical balanced/no-aura fixtures. These are intentional mathematics corrections, not balance tuning. Raw binary64 values are retained in BATCH1_NUMERICAL_COMPARISON.json; this table formats only for presentation.

| Scenario | v4.45.1 | Candidate | Required |
|---|---:|---:|---:|
| Wren ordinary, hero only | 28 | 16.8 | 16.8 |
| Wren survivor helper, hero only | 5.6 | 16.8 | 16.8 |
| Wren piercing, hero only | 4 | 11.76 | 11.76 |
| Swords ordinary, three models | 17 | 10.2 | 10.2 |
| Backup arrow, three models | 9 | 5.1 | 5.1 |
| 49 damage with +10% Damage Training | 54 | 53.9 | 53.9 |
| 49 offensive stat promoted ×1.16 | 57 | 56.84 | 56.84 |

All seven match the authorization and audit E.5. Extra regression cases verify `(50+20)*3/5=42`, `(100+20)*.8=96`, percentages, targeted versus general flat inputs and actual fractional HP subtraction. No arbitrary base-stat or enemy-HP compensation was applied. Full-strength default ordinary damage remains equivalent before removal of integer rounding; casualty and precision differences are expected.

To reproduce, extract rollback/v4.45.1/Veilwards_v4451_Complete_Recovery_Kit.zip separately and run `node tools/compare_batch1.mjs /path/to/Veilwards_Recovery_Kit_v4451`. The candidate verifier also performs this comparison automatically from the immutable archive.
