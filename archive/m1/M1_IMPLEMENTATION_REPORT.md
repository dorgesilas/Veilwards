# Veilwards — Maintenance M1 implementation report

Date: 2026-11-12. Status: **bounded maintenance candidate for separate user review; not adopted and not an official numbered game release**.

## 1. Result and preserved boundary

Implemented documentation navigation and fail-closed build/package integrity in a separate maintenance workspace. Latest approved release remains **v4.45.1**. Current development candidate remains **Combat Foundations Batch 1**, based on v4.45.1. No Batch 2 work was started.

No game input changed: both profiles' 13 source files are byte-identical to their immutable original archives. All five generated artifacts per profile match the original manifest and distributed archive bytes. The four player-facing Solo/Multiplayer files retain their original names and SHA-256 values. Original ZIPs, original working source trees and existing Drive release/candidate files were not overwritten.

M1 adds no gameplay formulas, combat changes, movement/control changes, UI changes, multiplayer commands, schema changes or dependency changes. Protocol 438, wire version 10 and checkpoint schema 2 remain unchanged.

## 2. Exact source-of-truth inventory

| Role | Frozen profile | Original Recovery ZIP | Original SHA-256 |
|---|---|---|---|
| Latest approved | `v4451` | `Veilwards_v4451_Complete_Recovery_Kit.zip` | `49c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3` |
| Current development candidate | `cf-batch1` | `Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip` | `37b79841d1eebf67cf69b3636a1c7800babcafc09626b1ae0bd022bdef87d5dc` |

Approved original: [Drive archive](https://drive.google.com/file/d/1UE4jpz4vlVJElL2tq8DVv2E6Rk-deg6Y/view), [Drive folder](https://drive.google.com/drive/folders/1X4V5PZVh1XAILdITWPqAfKCjIk-yQ8fX).

Candidate original: [Drive archive](https://drive.google.com/file/d/1AzmcBzUQZRnk1EGOnpAQPD_LtN9uZfYR/view), [Drive folder](https://drive.google.com/drive/folders/1rrqFRyu89iHIac1h7Vhq1fWtyCLJ3At8).

The original manifest hashes are `8180c0644ea19f2e001b0d821f17f0959422ae394f54173a9b836f7a82b1f4fa` (approved) and `3ec78e26ffca2456e6504c54b76c4564585b60f7e34ad85bb1638aef65062c44` (candidate). Full literal paths/hashes, ordered inputs, original build/regression hashes and each of the ten artifact records are in RELEASE_INDEX.json. Source IDs derive from canonical JSON of source-input hashes, the original builder hash and original regression-script hash; they are identities, not version numbers:

| Profile | Source ID |
|---|---|
| `v4451` | `b7dd6aa595e5f07db161f6d9257907341e32949945f6aa536712288e910a028b` |
| `cf-batch1` | `8e95782c8dadfadbf9f7d8d309f717dad93ad812080f94e61cfcdd042f0fbe7a` |

IMMUTABILITY_CHECK.json records comparison against original ZIP members: 13 source files plus five outputs per profile; 142 approved and 165 candidate archived evidence files are exact original bytes. The preserved Source-of-Truth audit is `archive/SOURCE_OF_TRUTH_AUDIT.md`.

## 3. Documentation reconciliation

| Confirmed problem | M1 correction |
|---|---|
| Generic CURRENT_STATE/ARCHITECTURE/SOURCE_MAP opened with v4.41/226-test claims in newer kits; outdated engine-section count | One root CURRENT_STATE, ARCHITECTURE and AI_HANDOFF; correct ten-part map and explicit two-role state. Original texts preserved below archive. |
| Current navigation mixed versioned handoffs/deltas with old generic instructions | Root README points directly to current entry point and build workflow; ARCHIVE_INDEX and archive/INDEX separate recovery evidence from current instructions. |
| START_HERE incorrectly claimed Solo embeds multiplayer transport | Current build/recovery instructions state CSS and engine are embedded, transport is not; existing Three.js remote dependency is explicit. |
| Root old manifests/prototype HTML were easy to mistake for build inputs | Preserved under the corresponding archive snapshot; exact current source inventory excludes them. |
| Architecture files for latest versions were deltas rather than complete navigation | Root ARCHITECTURE maps all ten sections, three other inputs, host/viewer boundaries, controls and Batch 1 distinction. |

Historical design documents, versioned changelogs and old test results were not rewritten as current rules. Historical age is not treated as an error. All original current-version docs and original tools are preserved as evidence. Their old current-version claims are explicitly superseded by root M1 navigation, not silently edited inside the immutable originals.

## 4. Active tools and safeguards

| Active file | Responsibility |
|---|---|
| `build.py` | Mandatory explicit profile selection; calls the shared checked builder. |
| `tools/m1_core.py` | Ordered input allowlist, 13-file inventory, source/origin/index checks, positive labels, sealed payload, deterministic generation, artifact/ZIP parity, test execution and receipt validation. |
| `tools/verify.py` | Full selected-profile verification, existing game suite, unique callback inventory and candidate numerical comparison. |
| `tools/package_release.py` | Requires both successful profile receipts and current matching inputs, outputs and evidence; packages an allowlist of captured validated bytes; never uses recursive workspace inclusion. |
| `tools/archive_store.py` | Imports indexed original ZIPs into independent SHA-named external storage; verifies hashes, sizes, CRC and safe member paths; rejects a store inside M1. |
| `tools/test_m1.py` | Forty new maintenance regression cases in disposable copies, including a successful end-to-end build/verify/package fixture and deliberate rejection cases. |
| `RELEASE_INDEX.json`, `M1_MANIFEST.json` | Version/role/source/output identity and a separate exact static-payload checksum seal/toolchain ID. |

Source inputs are checked against their original pinned manifest, not inferred from directory names. The engine order is fixed both in code and the index; a same-count rename or reorder fails. Additional `.part`, other source, root foreign source, unapproved distributions and symlinks fail. Shared unchanged source between the two profiles is legitimate.

Candidate title and HUD build brand must appear positively and exactly once. Baseline labels cannot pass through text replacement/normalization. Original metadata explicitly distinguishes official release from candidate and its v4.45.1 baseline. Hash checks protect all other code/version labels. Failure diagnostics use stable `E_...` codes plus profile/file context.

Active Python tools use explicit condition checks/exceptions; no integrity-critical Python assertion remains in active code. AST regression checks enforce absence of Python `assert` statements across active scripts. `python -O` negative tests prove missing receipts and corrupted source still fail. Archived original tools retain their original assertions as historical evidence; active build/verify/package never executes them.

The deterministic byte recipe and fixed original ZIP timestamps retain original hashes. Existing protections that already worked—source checksums, exact rebuild identity, Solo/Multiplayer parity, real callback tests, unique test accounting and immutable rollback pins—remain covered rather than replaced by mere version-name checks. Frozen whole-file source/test hashes also protect all existing gameplay boundaries checked by the legacy per-function verifier.

## 5. Packaging gate and evidence lifetime

Build preflight validates the complete sealed static payload and both source profiles. Only after all staged output bytes match the original expected hashes does it write the selected five outputs. Rebuilding invalidates that profile's verification receipt. It cannot silently package as part of build.

Verification requires the current builder record, exact regenerated artifacts, complete registered callback inventory and a full passing unskipped game suite. Batch 1 also reruns its seven archived actual-callback numerical scenarios against the approved snapshot. Inputs/artifacts are checked again after tests. A success receipt binds profile, source ID, toolchain ID, release-index hash, artifact hashes, original test-script hash, TAP counts and evidence hashes.

Packaging has no bypass flag. Both profile receipts must match current bytes and successful test counts; missing/stale evidence fails. The packager checks fresh source/artifact identity, captures only explicitly allowed package members, checks captured static/artifact/evidence/receipt bytes, and writes outside the workspace without overwriting an existing package. Unknown files fail rather than becoming accidental package inputs. Existing historical archive ZIPs are excluded entirely. The only ZIPs inside M1 are the two original multiplayer distributions.

## 6. Verification results

| Check | Result and evidence |
|---|---|
| New M1 maintenance suite | **40/40 pass**, zero failures/skips. Full output: `verification/m1/unittest.log`; case mapping: M1_TEST_RESULTS.md. |
| Approved source game suite | **403/403 pass**, zero failures/cancellations/skips/todos. `verification/v4451/regression.tap` and receipt. |
| Batch 1 game suite | **447/447 pass**, zero failures/cancellations/skips/todos. `verification/cf-batch1/regression.tap` and receipt. |
| Batch 1 numerical comparisons | **7/7 match** the original archived JSON using actual source callbacks; `verification/cf-batch1/comparison.json`. |
| Input/archive identity | Both original Recovery ZIP hashes unchanged; all 26 source-file copies exact; archived documents/tools exact. IMMUTABILITY_CHECK.json. |
| Build identity | All ten output files (five per profile) match original size/hash and exact original ZIP member bytes, including all four delivered game formats. RELEASE_INDEX and receipts. |
| Independent recovery collection | **11/11** original ZIP objects verified locally for SHA-256, size, CRC and safe paths. ARCHIVE_INDEX records identities and retrieval/discovery paths. |
| Recovery/package check | New package excludes nested Recovery ZIPs; fresh extraction uses the same build/verify/package workflow. Both source profiles remain recoverable from M1 without fetching older kits. |

The 403 and 447 suites overlap by design; they are not 850 unique cases and are not counted as new M1 tests. The new cases are specifically the 40 maintenance tests. Repeated verification does not increase the test count.

Deliberate rejection coverage includes wrong engine filename with the same count, missing/extra source, swapped approved/candidate source, wrong label/role/latest pointer/protocol, wrong expected hash, tampered archived manifest, stale/missing/extra distribution, foreign root source, symlink, no receipt, stale receipt, modified TAP, rebuild-invalidated receipt, changed regression script/document, unsafe or corrupt archive object, nested archive store, and output inside the workspace. Critical failures are also tested under optimized Python.

## 7. Recovery packaging and historical preservation

M1's two frozen source snapshots include their current build inputs, full original regression/inventory tools, candidate comparison harness and exact current distributions. Original documentation and all original tools are separately archived. That is sufficient current recovery without any recursive older-kit embedding.

ARCHIVE_INDEX lists eleven independent immutable objects from v4.37 through v4.45.1 plus Batch 1. Nine already independently delivered Recovery ZIPs are referenced on Drive in their original locations. v4.37/v4.38 remain recoverable via exact indexed member paths inside the preserved old archives; all eleven also exist as individually hash-verified local objects. The import tool materializes that collection from the untouched approved and candidate archives. Existing old ZIPs retain their historical internal nesting; M1 neither rewrites nor deletes them. New future kits should carry source/tests/docs/current artifacts plus the index, and reference separately stored rollback ZIPs.

Automatic approval review rejected an attempted standalone v4.37 ZIP upload to the new independent-archive folder because export of that specific historical payload to that destination was not specifically authorized. No historical archive was uploaded by that rejected action, and no workaround was attempted. This does not prevent M1 recovery: exact discovery paths and the existing original Drive archives remain available. The reserved new independent-archive folder may be empty; it is not claimed as a complete hosted mirror.

## 8. Demonstrated workflow and future sessions

From the extracted M1 root, select the intended profile in RELEASE_INDEX and execute:

```sh
python build.py --source v4451
python tools/verify.py --source v4451
python build.py --source cf-batch1
python tools/verify.py --source cf-batch1
python tools/test_m1.py
python tools/package_release.py --output ../Veilwards_Maintenance_M1_Candidate.zip
```

The positive M1 test fixture independently runs the two builds and both full verifiers before packaging, then checks original artifact hashes and absence of Recovery ZIP members. Wrong/missing input and receipt cases fail as described above. BUILD_AND_RECOVERY includes full external archive import/verify commands and operational recovery instructions.

The manifest seal was prepared for this bounded candidate from independently checked original inputs and reviewed maintenance files. A generic self-blessing manifest-refresh command is deliberately absent. Future authorized source changes require a separate candidate workspace, explicit reviewed labels/role/input/output identity, appropriate test accounting, and a new sealed manifest. Existing approved/candidate archives must remain immutable. Editing any sealed tool/doc invalidates old receipts; do not disable the seal or reuse stale results.

## 9. Limits and unverified behavior

SHA-256 manifests and receipts detect accidental drift, not a malicious maintainer who can rewrite all tools, manifests and evidence. The externally delivered package hash and independently preserved original archives remain trust anchors. There is no digital signature or remote test attestation. Receipt checks reuse a successful test run bound to identical bytes rather than rerunning tests during every package operation.

Identity checks pin these two known snapshots. They cannot infer authorization or correctness of future gameplay changes. Runtime external CDN/service availability is not frozen or newly certified. A different Python/zlib compressor may alter ZIP bytes; verification intentionally fails instead of silently accepting different compressed artifacts. Node/Python compatibility outside the tested environment may require a separate tooling checkpoint.

No fresh browser smoke/performance, physical Android, real WebRTC or mixed-build multiplayer test was performed for M1. Archived browser evidence belongs to the same unchanged game artifact hashes and remains historical evidence. In particular, **v4.40's F3 multiplayer movement correction still requires physical Android and real WebRTC verification**. M1 does not resolve or claim to resolve that gap. No game performance improvement is claimed.

Maintenance M1 stops here for user review. It is not adopted automatically; official v4.45.1 and the completed Batch 1 candidate remain unchanged. No subsequent Combat Foundations batch was begun.
