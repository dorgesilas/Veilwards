# Release and recovery

## Release verification

For an official release, verify the exact intended Git revision in a fresh checkout. Build the Solo HTML and itch.io Multiplayer ZIP, run full current verification, and complete manual acceptance on the intended release build. Include physical Android testing and live WebRTC synchronization and same-peer reconnect. Exercise host-authoritative state during grace, Last Stand, and terminal failure. Use the [manual acceptance checklist](https://github.com/dorgesilas/Veilwards/blob/delivery/cf2-batch2f-audit-01/MANUAL_ACCEPTANCE.md) for gameplay coverage.

The [v4.49 release record](v4.49-release.md) records physical acceptance and the owner-approved deferrals. The [release index](release-index.md) links the official archives and verification evidence.

Create a current-version Recovery Kit at a milestone or official release. Select the committed revision explicitly. For v4.49, use `--ref v4.49 --output ../Veilwards_v4.49_Recovery_Kit.zip`.

```sh
python3 tools/package_release.py --ref <commit-or-tag> --output ../Veilwards_Recovery_Kit.zip
```

The command exports that revision and builds and verifies it in a temporary directory. The Kit contains the committed files, the five generated artifacts, TAP verification, the commit SHA, and checksums. Record the printed Kit SHA-256 with the release. Extract the Kit outside any Git checkout and run the following in its `Veilwards/` directory. The environment variable supplies the source identity that the build embeds in the playables.

```sh
sha256sum -c SHA256SUMS.txt
VEILWARDS_SOURCE_COMMIT="$(cat SOURCE_COMMIT.txt)" python3 verify.py
sha256sum -c SHA256SUMS.txt
```

For bitwise reproduction of the compressed distribution ZIP use the same Python and zlib versions. The ZIP member timestamps and permissions are fixed by the build.

## Historical recovery

| Reference | Purpose |
|---|---|
| [Accepted candidate](https://github.com/dorgesilas/Veilwards/tree/candidate/cf2-batch2f-corrective-04-delivery-01) | `6b313c7ff87f0867123d525e7c6aa73b90e06a38` preserves the legacy toolchain, all 20 profile trees, and accepted receipts and inventories. |
| [Accepted delivery](https://github.com/dorgesilas/Veilwards/tree/delivery/cf2-batch2f-corrective-04-delivery-01) | `6c8ab8224df58da9710164109b0f29b55aa5cd27` holds the exact delivery Kit, playable builds, and timing evidence. Kit SHA-256 is `dd1a4cd243862d7ecb464a7290f5317cd93feaad209c8b08e2ecbd74ca8c859d`. |
| [Official v4.46](https://github.com/dorgesilas/Veilwards/tree/v4.46) | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` has the official source, artifacts, and receipt. The [original Recovery Kit](https://drive.google.com/file/d/1VD2z35KNL-I2hqwmeSMXuX1_HkKtfOp1/view) has SHA-256 `56072fd0adbcbee191cbc3a58a0ebbf50517f66e65b91edd92aa2cd41445bc34`. |
| [Pre-cleanup Git bundle](https://drive.google.com/file/d/1-jKL3Z4uwFx5HSoa35wEemlUQ0VBcaHn/view) | Independent snapshot of the full history and original refs. SHA-256 is `864c3444a5d04082e9124a5fbf8c4ce96d7237560e12de1232dbac217031b8fa`. Restore all saved refs with `git clone --mirror <bundle-path> veilwards-recovered.git`. |
| [Original archive index](https://github.com/dorgesilas/Veilwards/blob/6b313c7ff87f0867123d525e7c6aa73b90e06a38/ARCHIVE_INDEX.json) | Downloads, SHA-256 values, and nested ZIP paths for legacy rollback through v4.37, the Batch 1 original, and Maintenance M1. |

For legacy tools, export the selected ref with `git archive` into an empty directory. The global legacy validator expects this exported layout. For a focused drill of the official release, export `v4.46`, run `python3 tools/verify.py --check-static` and `python3 build.py --source v4-46` there, and check the five outputs against the [official receipt](https://github.com/dorgesilas/Veilwards/blob/v4.46/verification/v4-46/receipt.json). Save the receipt from Git first because a legacy build clears the previous verification receipt.

To undo the migration on a shared branch, use ordinary Git reverts of the maintenance commits in reverse order. The accepted source tag is a ready-to-use reference for an independent legacy checkout. Reserve all-profile replay for concrete integrity concerns, affected shared tooling, or explicit historical recovery.

## Review the cleanup

From a fresh checkout of the maintenance branch, run `python3 verify.py`. Compare the source tree object at `HEAD:src` with the accepted tree object at `6b313c7:versions/cf2-batch2f-corrective-04-delivery-01/src` using `git rev-parse`. Compare the five files in `dist/` against the [accepted SHA-256 receipt](https://github.com/dorgesilas/Veilwards/blob/6b313c7ff87f0867123d525e7c6aa73b90e06a38/verification/cf2-batch2f-corrective-04-delivery-01/receipt.json).

Use `node tests/test_inventory.mjs tests/regression.test.mjs .` and compare its JSON with the [accepted inventory](https://github.com/dorgesilas/Veilwards/blob/6b313c7ff87f0867123d525e7c6aa73b90e06a38/verification/cf2-batch2f-corrective-04-delivery-01/inventory.json). For differential exports, point `VEILWARDS_RECOVERY_DIFFERENTIAL_DIR` and `VEILWARDS_LIFECYCLE_DIFFERENTIAL_DIR` at an existing output directory before running verification. Compare the resulting timing JSON files with the [accepted delivery evidence](https://github.com/dorgesilas/Veilwards/tree/delivery/cf2-batch2f-corrective-04-delivery-01/evidence/registered).

For the independent 18-case party-grace rerun, obtain the original audit inputs and execute them against `src/` using the current harness path `tests/regression.test.mjs`. The delivery tag separately holds the developer's 8-assertion grace reproduction under `evidence/`.
