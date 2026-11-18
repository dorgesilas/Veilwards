# F-03 boundary correction — cf2-batch2f-corrective-02

Baseline: `48d66d1a8043c1f1e94d35c427643b274c388466`, candidate `cf2-batch2f-corrective-01`.

F-03 boundary defect corrected for independent review. On the exact parent, all four ordinary/instant-active × automatic/explicit reproductions retained DBNO and granted 0.00625 resurrection progress with 20 ms DBNO, a 40 ms lock and a 50 ms update. The correction requires ordinary respawn with zero rescue progress in all four cases. Parent reproduction JSON/log/script and candidate TAP are included.

The production update captures remaining execution locks before decrementing them. Only lifecycle accounting is partitioned at actual unlock times; helper assignment, DBNO suspension and resurrection progress use eligibility for each interval. The outer simulation timestep and execution locks are unchanged. Cast exclusion, overrides and established progress-reset behavior remain in place.

**Deterministic decision:** DBNO expiration wins an exact tie with helper unlock. Expiration is settled before admitting helpers at that boundary. A later unlock cannot reverse ordinary respawn. Unlock at update end establishes assistance immediately, with zero retrospective credit because no eligible time has elapsed.

| 50 ms update; one helper | Expected and asserted result |
|---|---|
| DBNO 20 ms, unlock 10 ms | DBNO remains with 10 ms; only 40 ms contributes: progress 0.005 |
| DBNO 20 ms, unlock 40 ms | Ordinary respawn; progress 0; fresh countdown |
| DBNO 20 ms, unlock 20 ms | Ordinary respawn by expiration precedence; progress 0 |
| DBNO 200 ms, unlock 50 ms | DBNO 150 ms; assigned at endpoint; progress 0 |

Respawn initialization is preserved: Hero 10 s, Lone 15 s, Regiment 5 s, with no decrement in the outer update that starts respawn. The next outer update ticks it. Thus one 50 ms update versus two 25 ms updates has equivalent rescue/DBNO/lifecycle results, while a respawn begun in the first subdivision legitimately has 25 ms deducted in the second. This inherited initialization quantization is explicitly asserted.

Targeted verification ran first: 59 F-03 checks passed. The suite adds 46 checks covering all requested timing/order combinations, both simultaneous lock fields, staggered helpers, a continuously eligible helper, retained progress, last-helper withdrawal/reset, partition equivalence and all three respawn initializations.

All 878 inherited names remain. Three callback adaptations are explicit: two only update mandatory recorder provenance; `F-03 exact lock boundary admits helper and preserves regeneration/passive ownership` now requires zero progress at the exact unlock endpoint, retains regeneration coverage, checks immediate assignment, then checks exactly 25 ms of subsequent contribution. All other 875 callback bodies are unchanged. No unrelated inherited assertion is weakened.

F-01/F-02 are not reopened: their controller source is byte-identical and their regression assertions remain unchanged. All 16 historical profiles/source snapshots and root tools remain byte-identical. Only two runtime modules, mandatory candidate labels/provenance and candidate regressions change. `F03_FOCUSED_SOURCE.diff` contains the runtime diff; full authorized registration diff is in the evidence.

Mandatory registered build/verification, packaging, clean Recovery Kit replay, artifact checksums and remote delivery checks are recorded in `DELIVERY_VERIFICATION.json` and `GIT_DELIVERY.json`. Build outputs are the updated Solo HTML and Itch Multiplayer ZIP. No fresh device, GPU or live transport certification is claimed. No Drive upload or v4.47 promotion. Stop for independent review.

Verified gate totals: **924/924 candidate checks; 10,986/10,986 across 17 profiles in both registered verification and clean Recovery Kit replay. All 85 artifact hashes match.** Archive SHA-256: `e2f4e3031bb6fdadd67e80f0282616c177532fd14c44a598d95c384736f8bed4`.

Source commit: `a362443c269e31483cda7c11c9292fdfd4e4152d`; tag: `candidate/cf2-batch2f-corrective-02`. Independent remote fetch verifies exact parent, profile, receipt and release index. Normal atomic push and committed-export static verification pass; main, v4.46 and preexisting historical references remain unchanged. Source identity: `b917f6acbdb25eb8281df171266b1b9c2b183fbcfe08cff48ba62d38877fa5d5`.
