# Maintenance M1 test results

2026-11-12: **40 new maintenance tests passed; 0 failures, 0 skips**. Full unittest output is `verification/m1/unittest.log`. These are separate from the unchanged 403-case approved and 447-case Batch 1 suites. Each game verifier writes its exact TAP and source-bound receipt under `verification/<profile>/`; seven Batch 1 numerical scenarios match original evidence.

| Cases | Maintenance behavior verified |
|---|---|
| 01–02 | Valid inputs verify both real game suites; verified package preserves all artifact hashes and excludes Recovery ZIPs. |
| 03–04 | Explicit known source profile required. |
| 05–09 | Same-count wrong filename; missing engine/CSS; extra engine/other source. |
| 10–11 | Mixed approved/candidate source and corrupted source hash rejected. |
| 12–13 | Candidate title and HUD brand must carry explicit candidate identity. |
| 14–19 | Ordered allowlist, role, latest-approved pointer, index hash, original-manifest hash and protocol metadata. |
| 20–24 | Stale/missing/extra distribution, foreign root source and symlink. |
| 25–30 | Packaging without verification; tampered evidence; artifacts/source changed after verification; wrong-source receipt; rebuild invalidates receipt. |
| 31–33 | Optimized Python preserves integrity failures; active scripts contain no disablable assert statements. |
| 34 | Documentation drift fails the sealed payload check. |
| 35–38 | External archive storage boundary, missing/corrupt object and valid/safe ZIP path checks. |
| 39–40 | Output cannot be inside workspace; frozen regression-script identity enforced. |

No old game tests are counted as new M1 tests. No Android, real WebRTC, browser or performance certification is implied. Complete scope and limitations are in M1_IMPLEMENTATION_REPORT.md.
