# Controlled future-candidate workflow — M1.1

These commands are implemented. `example-next` is a placeholder, not a real Batch 2 registration. Actual development needs a separate user scope authorization. Verification does not accept or promote a game candidate. Select a parent supported by the user's actual acceptance/authorization, then verify it.

## 1. Verify and copy the parent

Check the maintenance ZIP's externally recorded checksum and extract it into a new directory. Confirm RELEASE_INDEX roles. Download the exact parent archive. Original Batch 1 archive SHA-256 is `37b79841d1eebf67cf69b3636a1c7800babcafc09626b1ae0bd022bdef87d5dc`; source ID is `8e95782c8dadfadbf9f7d8d309f717dad93ad812080f94e61cfcdd042f0fbe7a`.

```sh
python build.py --all
python tools/verify.py --all
python tools/candidate.py start --parent cf-batch1 --parent-archive /path/Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip --id example-next --label "Example Next" --workspace ../example-next-draft
```

Start requires the parent's successful current receipt and independent archive. Registered parents additionally require full archived payload/source/artifact/recipe/receipt verification. The request records parent source ID, immutable profile hash and archive hash/size. Start copies the 13 inputs and inherited test files to a new external draft; it neither edits the parent nor registers a child.

## 2. Apply authorized edits and explicit labels

Inspect generated CANDIDATE_REQUEST.json. Keep its schema, unique ID, development_candidate role and exact parent provenance. Replace the template title/HUD brand in `src/index.template.html` and the existing Solo `brand.textContent` assignment in `src/engine/08_game_loop_and_boot.part` with the exact three values from the request's labels object. Include these label edits in the authorization; do not change gameplay to satisfy a label check.

Edit only authorized inputs/tests. Preserve the ten-part ordered allowlist, 13 source files and inherited test file set. Add cases in `tools/regression.test.mjs`; keep every parent test name. Callback adaptations need exact-name reasons. The inventory generator cannot change during game registration. Comparison obligations are inherited. Authorized helper or expected-value changes need literal paths and reasons. Additional comparison frameworks or renamed/deleted mandatory tests require a separate tooling checkpoint.

Create an authorization JSON outside both workspaces, populated from the actual user instruction and exact parent hashes:

```json
{
  "schema": 1,
  "candidate_id": "example-next",
  "parent_source_id": "COPY_EXACT_PARENT_SOURCE_ID",
  "parent_archive_sha256": "COPY_EXACT_PARENT_ARCHIVE_SHA256",
  "authorized_by": "Actual authorizing user or recorded authority",
  "reference": "Exact task or approval record reference",
  "scope": "Actual bounded authorized changes",
  "permitted_paths": [
    "src/index.template.html",
    "src/engine/08_game_loop_and_boot.part",
    "tools/regression.test.mjs"
  ],
  "modified_tests": {},
  "changed_test_files": {}
}
```

Add only authorized literal paths; no wildcards/unrelated tools. `modified_tests` maps every adapted callback name to its reason. `changed_test_files` maps adapted comparison/helper paths to reasons. New tests are recorded automatically. Missing/duplicate tests, undisclosed adaptations, extra/missing files and unauthorized changes fail. The tool records approval evidence but cannot authenticate the author or judge a rewritten test's semantic adequacy.

## 3. Prepare and inspect

```sh
python tools/candidate.py prepare --workspace ../example-next-draft --authorization ../example-next-authorization.json --parent-archive /path/Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip --proposal ../example-next-proposal.json
```

Preparation validates parent/receipt, scope, explicit labels, exact inputs and real callback inventory. It renders both formats in memory from the same source and captures proposed hashes with a deterministic ZIP timestamp. The proposal includes authorization, parent receipt, unified diff, file hashes, active recipe identity and test accounting. It emits no game artifact or success receipt. Inspect source_diff, profile.changes, profile.test_accounting and authorization against the task. The printed SHA-256 identifies that exact proposal.

## 4. Register into a separate workspace

```sh
python tools/candidate.py register --workspace ../example-next-draft --proposal ../example-next-proposal.json --proposal-sha256 COPY_PRINTED_PROPOSAL_SHA256 --parent-archive /path/Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip --destination ../example-next-registered
```

Registration recomputes and rejects stale source/tests/authorization/registry/parent receipt/output identity. The destination must be new and external. It appends immutable profile, authorization, proposal, diff and registry event, validates a staged workspace, then commits it by rename. Existing workspace and parent manifests remain unchanged. There is no generic rehash. All inherited receipts/build records are removed from the new workspace because index/seal identity changed. The active pointer stays unchanged. Registration is neither test success nor candidate acceptance.

## 5. Build, verify, package and recover

From the registered workspace:

```sh
python build.py --all
python tools/verify.py --all
python tools/package_release.py --source example-next --output ../Veilwards_example-next_Development_Candidate.zip
```

Frozen profiles keep their original 403/447 expectations. The child's reviewed inventory supplies its exact total, with all parent names retained. Verification runs actual callback tests and inherited comparisons, requires zero failures/skips/cancellations/todos, and rechecks inputs/artifacts. Receipts bind source, index, toolchain, scripts/inventory, output hashes and actual logs. Failed/skipped tests never produce receipts; static checks cannot substitute.

Packaging requires valid receipts for every included profile, selects the child's unique root and includes only approved sealed files plus named evidence/artifacts. Historical Recovery ZIPs are excluded. Extract to a clean directory and rerun build/verification; compare output hashes and record an external package checksum. Rebuilding invalidates its receipt. Source/tool/test/output tampering fails packaging.

## 6. State decisions, when separately authorized

Decision JSON must contain nonempty authorized_by, reference and reason fields supported by an actual user instruction. Availability is not authorization to invent approval.

```sh
python tools/candidate.py activate --source example-next --decision ../activation-decision.json --destination ../example-next-active
python tools/candidate.py adopt --decision ../maintenance-adoption-decision.json --destination ../maintenance-adopted
```

Activation requires the target's current receipt and changes only the development pointer. Adoption requires every included profile's current receipt and changes only maintenance adoption. Neither accepts Batch 1, promotes an official release or changes v4.45.1. Each emits another workspace, preserves old manifests, appends an event and invalidates global receipts. Rebuild/verify all there before subsequent registration/packaging. For sequential decisions, run the next command from the newly created and reverified workspace; the second example does not automatically use the first's state.

## 7. Repeat and preserve rollback

Start another generation with a new unique ID, the new parent's current verified workspace and its independently completed package as parent-archive. The same commands support subsequent generations; no third-profile limit exists. Parent source/profile/archive identities are preserved in the child record.

Keep prior versions and M1 independently archived at their original locations with exact checksums. Registry events retain historical index snapshots. Do not embed old Recovery ZIPs, overwrite parent manifests or reclassify a development candidate. Source/test edits after registration require another candidate. Toolchain edits require a maintenance checkpoint because registered recipe hashes reject edited tools. M1.1 supplies no official-release promotion operation.
