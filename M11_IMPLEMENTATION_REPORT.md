# Veilwards — Maintenance M1.1 implementation report

Date: 2026-11-12. Status: maintenance candidate pending separate adoption review. No numbered game release, real Batch 2 profile, gameplay change or game-candidate acceptance is introduced.

## 1. Result and immutable boundary

M1.1 adds a controlled, reusable candidate lifecycle: verified parent → external draft → inspected proposal → registration in a new workspace → full verification → gated package → clean recovery. It also supplies separate controlled activation and maintenance-adoption transitions. It is no longer limited to a hardcoded third profile.

The delivered registry remains at revision 0 with exactly the two original profiles: latest official `v4451` and active development `cf-batch1`. Batch 1 remains a development candidate until separately accepted. M1.1 itself remains pending maintenance adoption. All fixture registrations, state transitions and candidate packages were disposable and removed after testing.

No original game file was edited. Both profiles' 13 source inputs, original regression tools and five output artifacts remain identical to their immutable original ZIP members. No combat, movement, controls, UI, network logic or dependency change occurs. Protocol 438, wire 10 and checkpoint 2 are preserved.

| Immutable archive | SHA-256 |
|---|---|
| Official v4.45.1 Recovery Kit | `49c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3` |
| Combat Foundations Batch 1 Recovery Kit | `37b79841d1eebf67cf69b3636a1c7800babcafc09626b1ae0bd022bdef87d5dc` |
| Delivered M1 rollback | `3bcb9fa1ad4e1f80964632f7d081deabdac580939e7a9568d1c63d4df6775af0` |

Original source IDs are preserved: `b7dd6aa595e5f07db161f6d9257907341e32949945f6aa536712288e910a028b` (v4.45.1) and `8e95782c8dadfadbf9f7d8d309f717dad93ad812080f94e61cfcdd042f0fbe7a` (Batch 1). The M1 ZIP is independently indexed, not embedded. Its original current documents/tools/seal are preserved under archive/m1; existing historical game documentation remains untouched.

## 2. Modified maintenance files

| File | Change |
|---|---|
| `build.py` | Uses the shared tools import consistently; supports explicit registered selection or --all through the core. |
| `tools/m1_core.py` | Registered profiles, exact inventory/manifest/history validation, staged deterministic rendering, declared comparisons, actual inventory matching, dynamic receipt/package coverage and --check-static/--all. Existing frozen-origin checks and output hashes remain enforced. |
| `tools/registration.py` | New constrained parent/archive validation, scope/diff/test accounting, source identities, staging proposals, immutable profile manifests and append-only state transitions. |
| `tools/candidate.py` | New operator CLI: start, prepare, register, activate, adopt. No generic refresh or official-promotion command. |
| `tools/archive_store.py` | Adds registered parent-package references to the independent external object catalogue. |
| `tools/test_m1.py` | Retains 40 M1 maintenance cases; adapts only their expected maintenance package-root path to M1.1. |
| `tools/test_m11.py` | 35 new disposable lifecycle and rejection cases, including two generations and clean recovery. |
| `RELEASE_INDEX.json`, `registry/`, `M1_MANIFEST.json` | Schema-2 current view, immutable profile/event records, current bounded static payload seal. |
| Root current docs | Updated navigation, architecture, handoff, build/recovery instructions, practical candidate guide and this report. |
| `ARCHIVE_INDEX.json`, `archive/INDEX.md`, `archive/m1/` | Preserve M1 rollback/history and separate it from current instructions. |

Comparison expected JSON is copied from original Batch 1 evidence into its explicitly hashed checks bundle. Original src files and original regression/inventory/comparison scripts are not changed. No Python package or game architecture refactor was needed.

## 3. Registration integrity

Start requires a current verified parent receipt and independent archive. Frozen parents must match the original known archive hash. Registered parent archives must pass CRC, exact sealed inventory/hashes, matching parent profile, source/test/output hashes, build recipe, archived receipt and evidence checks. A request records parent source ID, immutable profile hash and archive hash/size.

Drafts are external directories with exactly the inherited source/test inventory. New IDs must be unique safe slugs. Title, HUD brand and runtime Solo brand must explicitly identify the unique development candidate. New profiles cannot claim official status; protocol/source schema markers are checked against 438/10/2. The exact ordered ten engine filenames and all 13 source inputs remain enforced.

Authorization records include the candidate ID, parent source/archive hashes, authorizing authority, actual task/reference, bounded scope, literal permitted paths, named adapted test reasons and changed comparison/helper file reasons. Actual file hashes and a full unified diff are generated from the immutable parent. Extra, missing or unauthorized inputs fail. The inventory generator cannot be changed through game registration.

Preparation renders both formats in memory only after those checks, recording proposed output hashes, active build-recipe identity, test inventory and source identity. It creates no game distribution or success receipt. This resolves first-build hash capture without weakening final build verification. Operators inspect the proposal and supply its exact SHA-256 when registering.

Registration recomputes the proposal against current inputs and rejects stale source, tests, metadata, authorization, parent evidence or registry state. It writes only approved new profile/source/test/registration files, an appended event and the controlled current index. The new seal preserves every validated prior payload entry and adds only these explicit writes; no general rehash of arbitrary files is offered. A staged workspace must pass static validation before being renamed into a new external destination. Existing workspaces and immutable parent manifests remain unchanged.

## 4. Regression coverage and receipts

Every parent's registered test name must remain present. Unique callback inventory is collected using the unchanged parent inventory tool. Missing/duplicate names fail. Changed callback body hashes must exactly match the authorization's named adaptations and reasons; new names are recorded separately. Inherited comparison obligations cannot be removed through game registration. Authorized expected-value/helper changes require explicit file reasons.

The registered inventory/hash becomes an expected identity, not evidence of a passing test run. Verification checks it again, runs the actual Node callback suite and declared comparisons, requires zero failures/skips/cancellations/todos, and rechecks source/artifacts afterward. Only then does it issue a receipt binding source ID, toolchain/payload ID, release-index hash, test script/inventory, artifact hashes, actual TAP counts and evidence hashes.

Registration and state transitions change global index/seal identity and remove inherited build records/receipts from the new workspace. Rebuild and reverify every included profile. Rebuilding one profile also invalidates its receipt. Package gates revalidate current inputs, tools, outputs and evidence; registration success or static-only verification cannot substitute for game tests.

## 5. State control without promotion

Each transition appends a hash-linked immutable event with a complete index snapshot and explicit decision evidence. Replaying the history rejects unrelated state mutations. The root index is only the current view; old events and profile manifests cannot be overwritten by these commands.

`activate` requires a current verified development profile and changes only the active-development pointer. `adopt` requires every included profile's current receipt and records maintenance adoption only. Both produce a new workspace, preserve history and invalidate global receipts. No command changes latest official v4.45.1, accepts Batch 1 or promotes a development candidate. Availability of a decision command is not user approval to invoke it; current session authorization must support the recorded decision.

## 6. Packaging and independent recovery

The packager requires a current successful receipt for every included profile. A selected registered child supplies its unique package-root identity. Only sealed approved files and specifically named current artifact/evidence paths are captured. Captured source, output, receipt and evidence hashes are rechecked; unknown files, missing/stale receipts and tampered artifacts fail. Outputs must be new files outside the workspace.

No historical Recovery ZIP is embedded. The delivered M1.1 archive contains current source/test snapshots and current distributions plus current tools/docs/manifests/evidence. ARCHIVE_INDEX initially references twelve independent immutable archive objects: eleven original game kits and delivered M1. Registered child parent-package records extend that external catalogue. Existing original archives and Drive locations remain unchanged; no historical archive upload is needed for this update.

Every generation can be rebuilt from its registered snapshot. Prior full packages remain independently recoverable through their original hash/location references. The fixture suite verified a second-generation package after clean extraction and produced another gated package from that recovered workspace.

## 7. Exact test results and evidence

| Suite/check | Result |
|---|---|
| Retained M1 maintenance suite | **40/40 pass**, zero failures/skips; one expected package-root path adaptation, no case removed. |
| New M1.1 maintenance suite | **35/35 pass**, zero failures/skips. |
| Original approved gameplay suite | **403/403 pass**, zero failures/cancellations/skips/todos. |
| Original Batch 1 gameplay suite | **447/447 pass**, zero failures/cancellations/skips/todos. |
| Original Batch 1 numerical comparison | **7/7 scenarios match** original archived JSON. |
| First disposable registered candidate | **448/448 pass**: 447 parent cases retained, one fixture case added. |
| Subsequent disposable registered candidate | **449/449 pass**: all 448 parent cases retained, one callback explicitly adapted, one fixture case added. |
| Clean second-generation extraction | All four included profiles rebuild/verify and gated repackaging succeeds; no nested Recovery ZIPs. |
| Original game identity | Both sets of 13 inputs and five outputs match original archive members; original Recovery ZIPs and M1 hash unchanged. |

There are **75 maintenance cases total: 40 retained plus 35 new**. Original 403/447 suites overlap and are not 850 unique or new tests. Fixture 448/449 totals likewise retain parent coverage; only two harmless fixture cases were added, and they are not real game changes. Repeated verification does not increase these counts.

Evidence: verification/m1/unittest.log; verification/m11/unittest.log and evidence.json; per-profile regression.tap/inventory.json/build.json/receipt.json; Batch 1 comparison.json; IMMUTABILITY_CHECK.json. The separate evidence archive carries the same logs and manifests for review.

New cases cover successful registration, full build/verify/package, a second generation, clean recovery, unauthorized/unregistered changes, wrong parent source/archive, wrong labels/role, missing scope, removed mandatory coverage, undisclosed adaptation, inventory-tool changes, stale/wrong proposals, missing/stale receipts, changed tools/tests/artifacts, extra/missing drafts, duplicate identities, activation/adoption boundaries, unverified parents, optimized Python, no disablable assertions, intentionally failing/skipped game tests, direct state tampering, malformed timestamps and protocol-source disagreement. The intentionally failing/skipped fixtures are expected rejection tests; they never emit success receipts or become deliverables.

Test environment: Python 3.12.14, Node v24.22.1, Linux x86_64, zlib 1.3.2. No dependencies were installed or changed. The main delivered registry contains no test candidates or adoption/activation events.

## 8. Practical workflow

CANDIDATE_WORKFLOW.md contains implemented commands and complete authorization/decision formats. In order:

1. Verify the chosen parent and its independent archive, then start an external draft.
2. Apply only separately authorized changes and required explicit candidate labels.
3. Prepare an external proposal; inspect actual diff, authorization and retained/adapted/new test accounting.
4. Register the inspected proposal hash into a new workspace. This records identity only.
5. Build and verify all included profiles; then package with the selected child ID and verify clean recovery.
6. Record activation or maintenance adoption only under the actual user's separate decision, then rebuild/reverify that new workspace.
7. Repeat from the independently packaged verified parent with another unique ID; preserve every earlier archive unchanged.

No real Batch 2 command was run. The provided example-next names are placeholders. M1.1's adoption itself has not been recorded as approved.

## 9. Limits

- Authorization/decision records are auditable operator attestations, not authentication or digital signatures. A maintainer able to rewrite all tools/manifests/evidence can defeat consistency checks. Keep external package hashes and immutable parent archives as trust anchors.
- Name/body-hash accounting prevents silent test deletion/adaptation but cannot prove that an explicitly rewritten assertion preserves semantic coverage. Review the actual diff against the user's scope. Arbitrary new source filenames, test-framework replacements, mandatory test renames/removals, new comparison frameworks or protocol/schema changes require a separate tooling checkpoint.
- The toolchain intentionally pins 438/10/2 source markers and each child's active build recipe. Later maintenance that changes the recipe needs an explicit migration/checkpoint, not an unrestricted seal refresh.
- All registered source snapshots are included and their receipts globally invalidated after state/registration transitions. Source copies grow linearly; full historical index snapshots also accumulate metadata as the registry expands, and verification work increases. This keeps the extension small; it is not a source-history compaction or caching redesign.
- Registration needs the exact independently available parent package and current parent receipt. It does not infer game acceptance from a folder name or passing tests. Use a single writer per transition/workspace and preserve completed packages/checksums outside the workspace.
- Python/zlib differences can change compressed ZIP bytes; strict verification fails rather than silently accepting new compression output. Supported minimum runtime versions outside this tested environment were not independently exercised.
- No fresh browser/performance, physical Android, real WebRTC or mixed-build session was performed. Game bytes are unchanged, but inherited device/network gaps remain open, particularly v4.40 F3. M1.1 does not close them or claim gameplay performance improvements.

Stop after Maintenance M1.1 delivery. No Combat Foundations Batch 2 or unrelated refactor has begun.
