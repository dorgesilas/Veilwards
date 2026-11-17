# Build and recovery — M1.1

Python 3.10+ standard library and Node 18+ are required. See the report for tested versions. Solo still uses its existing external Three.js import; it embeds engine/CSS, not transport. Dependencies are unchanged.

From an extracted registered workspace:

```sh
python tools/verify.py --check-static
python build.py --all
python tools/verify.py --all
python tools/package_release.py --output ../Veilwards_Maintenance_M11_Candidate.zip
```

Use explicit `--source <registered-id>` to build/verify one profile. Explicit `--all` processes every registered profile. Packaging requires current receipts for every included profile; it never guesses the latest version. For a child package, use `--source <child-id>` to select its unique package-root identity. Outputs must be new files outside the workspace. Static-only checks never issue test receipts.

Future candidates follow CANDIDATE_WORKFLOW. Direct manifest/index edits and unrestricted rehash are unsupported. Failures use `E_...` diagnostics. Restore a verified snapshot or start a new authorized candidate; do not disable checks. Transitions remove invalid inherited receipts/build records from the new workspace.

Maintenance tests:

```sh
python tools/test_m1.py
python tools/test_m11.py --parent-archive /path/Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip --evidence ../m11-test-evidence.json
```

The M1.1 suite requires the exact independent original Batch 1 ZIP. Missing archives fail instead of skipping tests. It uses disposable copies, registers two fixture generations, tests state transitions, runs all included game suites and checks clean extraction. No real Batch 2 identity is registered.

Historical recovery uses indexed independent archives outside the package:

```sh
python tools/archive_store.py --store ../veilwards_archive_store --import-archive /path/Veilwards_v4451_Complete_Recovery_Kit.zip
python tools/archive_store.py --store ../veilwards_archive_store --import-archive /path/Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip
python tools/archive_store.py --store ../veilwards_archive_store --import-archive /path/Veilwards_Maintenance_M1_Candidate.zip
python tools/archive_store.py --store ../veilwards_archive_store --verify
```

The initial collection has 12 objects: eleven game Recovery ZIPs plus M1. Registered parent-package hashes extend it. Import checks SHA-256, size, CRC and paths without rewriting originals. Old ZIPs retain their historical internal nesting; new packages exclude old Recovery ZIPs entirely.

Keep completed package checksums externally. These manifests protect accidental consistency, not a malicious maintainer rewriting tools/evidence. Parent acceptance and permitted scope require actual user authorization. All registered source snapshots are included, and transitions invalidate global receipts: this costs extra local verification but keeps the extension small and fail-closed. Browser/performance, Android and live WebRTC certification are outside this tooling work.
