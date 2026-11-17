# Current state — Maintenance M1

Status: **maintenance candidate, pending user review and adoption**. No new official game release. No Combat Foundations Batch 2 authorization.

## Authority and source selection

| Role | Exact profile | Game identity | Source directory | Existing regression cases |
|---|---|---|---|---:|
| Latest approved release | `v4451` | v4.45.1 | `versions/v4451/src` | 403 |
| Current development candidate | `cf-batch1` | Combat Foundations Batch 1, v4.45.1 baseline; not an official release | `versions/cf-batch1/src` | 447 |

[RELEASE_INDEX.json](RELEASE_INDEX.json) is the machine-readable identity and build-input index. It records the original archive and Drive folder, original manifest/build hashes, exact ordered inputs and checksums, regression identity, output names/hashes, and protocol metadata for each profile. A directory name alone is never proof of source identity. Both snapshots remain frozen in this M1 candidate.

Approved archive SHA-256: `49c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3`.

Batch 1 archive SHA-256: `37b79841d1eebf67cf69b3636a1c7800babcafc09626b1ae0bd022bdef87d5dc`.

## Read in this order

1. This document, then [AI_HANDOFF.md](AI_HANDOFF.md) for task boundaries.
2. [ARCHITECTURE.md](ARCHITECTURE.md) for source navigation and authority.
3. [BUILD_AND_RECOVERY.md](BUILD_AND_RECOVERY.md) for the mandatory verify/package workflow.
4. [M1_IMPLEMENTATION_REPORT.md](M1_IMPLEMENTATION_REPORT.md) for changes, evidence, limitations and testing.
5. [archive/INDEX.md](archive/INDEX.md) when historical design or original evidence is needed.

These root files are the only current navigation/architecture/handoff authority in M1. Similarly named files in `archive/` describe prior snapshots or contain recorded drift; do not follow their current-version claims or run their scripts.

## Verification and remaining gaps

Source, output, and test receipts are under `verification/<profile>/`. A receipt applies only to the hashes and profile it records. Run the root verifier again before adoption or redistribution. Counts are separate suites; 447 includes retained/adapted cases from the earlier 403, so they are not 850 unique or new tests.

Game artifacts reproduce the already distributed bytes. M1 makes no gameplay, UI, engine, control, combat, or multiplayer protocol changes. No fresh browser/performance run is required to establish byte identity, and none is claimed. Physical Android and real WebRTC/mixed-build multiplayer remain unverified, including v4.40's F3 movement correction. M1 does not close those gaps.
