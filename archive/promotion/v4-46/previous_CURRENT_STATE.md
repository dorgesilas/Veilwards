# Current state — Maintenance M1.1

**Read RELEASE_INDEX for the current maintenance adoption state and active development candidate.** This document does not grant Batch 2 authorization.

[RELEASE_INDEX.json](RELEASE_INDEX.json) governs current registry revision, maintenance adoption and the active development pointer. Later authorized transitions may advance those fields; do not infer current values from this historical genesis table. The initial M1.1 delivery was pending adoption and began at revision 0:

| Role | Profile | Identity | Existing tests |
|---|---|---|---:|
| Latest official release | `v4451` | v4.45.1 | 403 |
| Initial active development candidate | `cf-batch1` | Combat Foundations Batch 1 | 447 |

Batch 1 remains a development candidate; verification and maintenance adoption do not accept or promote it. No disposable fixture profiles are in this delivered registry. Source IDs and original artifact hashes remain exactly those recorded in M1 and the original archives.

Read ARCHITECTURE, CANDIDATE_WORKFLOW, BUILD_AND_RECOVERY and M11_IMPLEMENTATION_REPORT at the root. `registry/profiles/` and append-only `registry/events/` preserve immutable identity and state history. Historical M1 navigation is under `archive/m1`; older game docs retain their existing archive locations.

Both original profiles' source and game artifacts remain byte-identical. M1.1 changes only tooling, metadata, documentation and maintenance tests. No gameplay, combat, UI, movement, control, network or dependency changes occur. Protocol 438, wire 10 and checkpoint 2 remain required.

Physical Android and actual WebRTC/mixed-build multiplayer remain unverified, including inherited v4.40 F3. M1.1 does not resolve that gap. Receipts apply only to their exact source/tool/index/artifact identities.
