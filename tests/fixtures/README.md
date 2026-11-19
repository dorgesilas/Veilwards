# Historical test fixtures

- `cf2-batch2d-02/` supplies the original engine and harness used by the F-02 tests to generate real legacy checkpoints. The files come from `versions/cf2-batch2d-02/` at commit `0068388080c56c2adfd93ffc4da6f1713232e24e`. [Candidate tag](https://github.com/dorgesilas/Veilwards/tree/candidate/cf2-batch2d-02)
- `v4451/` supplies the original engine and harness used by the seven Batch 1 numerical comparisons. The files match the independently checksummed v4.45.1 Recovery Kit and the `versions/v4451/` snapshot at the `v4.46` tag. [Git snapshot](https://github.com/dorgesilas/Veilwards/tree/56bc127d1aeaab1f94ae30b52843a64c2a1663b1/versions/v4451) · [Original Kit](https://drive.google.com/file/d/1UE4jpz4vlVJElL2tq8DVv2E6Rk-deg6Y/view)
- `batch1-comparison.json` is the accepted candidate's `checks/batch1.json`. [Accepted revision](https://github.com/dorgesilas/Veilwards/commit/6b313c7ff87f0867123d525e7c6aa73b90e06a38)

Each historical fixture contains the unchanged harness and the seven engine parts read when loading it and executing the selected callbacks. The current tests load those functions with historical test registration disabled. Full historical profile testing uses the original Git refs or Recovery Kits.
