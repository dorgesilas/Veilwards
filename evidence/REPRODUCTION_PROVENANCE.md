# Recovered audit reproduction provenance

AUDIT_II_USER_SUPPLIED.md preserves the report text supplied by the user. Relative links inside that recovered report name original artifacts that remain unavailable; they are not claims that those original files have been recovered. This delivery does not create another independent audit.

The user explicitly authorized reconstructing chronology.cjs from the report. chronology-reconstructed.cjs is that reconstruction, not the original script. It loads the exact candidate's production callbacks through its existing harness without executing the registered suite. Original full initial states/coordinates were not supplied; the reconstructed layout preserves every reported timing and range constraint and reproduces the reported results. parent-chronology.json contains every initial squad record and complete final records for all four runs.

Reconstructed positions: helper #0 (8,7); first DBNO #1 (6,7); second DBNO #2 (10,7); distant #3 (18,14). The two DBNO targets are 4 units apart, outside rescue range 3. The helper is 2 units from each. All are owner 0 Heroes, first helper Bran and three recruited archers; stats and state are captured in JSON. No enemy, movement order or regeneration is active.

Warm-up: enter first DBNO, then run 159 × 50 ms plus 40 ms production updates (7.99 s). First DBNO remains 20 s while assisted; progress is 7.99/8. Helper is assigned to #1 with zero execution locks. Enter second DBNO and set its timer to 35 ms and progress to zero. Set distant ordinary lock to 60 ms or 20 ms; all other execution locks are zero. Run either [50 ms] or [20 ms,30 ms].

Parent observations match the report: distant 60 ms plus one update sends #2 to fresh 10-second respawn; all other variants leave #2 with 15 ms and progress .00375. Correct chronological expectation is completion of #1 at 10 ms, then #0 helps #2 for 40 ms: DBNO 25 ms and progress .005 in every variant.

To reproduce the parent, check out a362443c269e31483cda7c11c9292fdfd4e4152d, then run:

    node chronology-reconstructed.cjs /path/to/checkout/versions/cf2-batch2f-corrective-02 parent.json
    VEILWARDS_CHRONOLOGY_JSON=parent.json node --test --test-reporter=tap chronology-contract.cjs

The four chronological assertions fail on the parent as recorded in parent-chronology.tap. Replace the candidate path with corrective-03 to obtain corrected records and four passing assertions. Python build/verification is separate; these scripts do not run the full suite.
