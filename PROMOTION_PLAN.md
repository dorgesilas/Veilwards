# Controlled v4.47 promotion plan — NOT EXECUTED

**Hold:** Current candidate is BLOCKED by F-01/F-02/F-03. This document is a reviewable plan, not an authorization record. Do not run promotion against the audited candidate merely because its existing gates pass.

## Exact audited baseline

| Identity | Value |
|---|---|
| Repository | https://github.com/dorgesilas/Veilwards |
| Development branch | dev/combat-foundations-ii |
| Required candidate tag | candidate/cf2-batch2e-02 |
| Commit | b3383ad54f7d0547f727a257b4f8b96d74ea9c4a |
| Registered source | 02e5043a9bc8c072f39fbe1f5e07d7f8e4ad06fc61506481694b4924d8d06aed |
| Recovery archive SHA-256 | 0400332fcf290bc95db67c6832b77dc09d5cd3c12b329e7e4dba1a487e282929 |
| Registry revision | 14 |
| RELEASE_INDEX.json SHA-256 | 507a1337d54ea85bd6cefd2e86b9f0f3e8d0b538bc0442d7bd49034c70d5f0b6 |
| Toolkit identity | 8dd2a77758a9bc2cc02f1c22727df93d58c54382f2875038ef9e862b2c478dd9 |
| Main / peeled v4.46 commit | 56bc127d1aeaab1f94ae30b52843a64c2a1663b1 |
| Original v4.46 tag object | d6b82c3e8a4f290f9c68ea5c7f981ddc73639347 |
| Official registered source | b7f5a16cdddc7f52b40b41a63d70005bb11cea87997b93dd4fa64b45de42b4f5 |

Current candidate distributable hashes are in evidence/artifact-verification.json. Prior delivery remains unchanged. After corrections these identities are historical references, **not** the authorization values for the corrected source.

## Preconditions and candidate preparation

1. Obtain explicit bounded correction authorization for the three findings and associated regression additions. Resolve the rescue execution policy without changing the approved no-overlap rule. Work from the pinned candidate on a distinct correction branch; never edit its registered profile or historical tag.
2. Follow existing `candidate.py start → prepare → register` workflow with the exact parent Recovery Kit. Use a fresh candidate ID, reviewed path/test authorizations and a separate destination. Keep the root integrity toolkit unchanged. Build/verify/package the new candidate and independently extract/replay its recovery archive. Add an immutable new candidate tag after normal Git push and verify the remote tree.
3. Repeat the 60-row traceability audit and F-01/F-02/F-03 tests, including live device/manual limits. Any claimed exception requires explicit acceptance with a stated limitation; it cannot silently override a Major contract failure.
4. Record the final accepted candidate's exact commit, source ID, archive SHA-256, revision/index hash and toolkit ID from its successful receipts. Obtain a separate owner promotion decision naming that candidate and official version 4.47. The reconstructed design register and this audit do not authorize promotion.

## Registry publication operations after separate authorization

Use the existing PROMOTION_WORKFLOW.md and `tools/promotion.py`. Create a real decision JSON containing schema=1, operation="promote", actual authorized_by/reference/reason, accepted candidate_id/candidate_source_id/candidate_archive_sha256, version="4.47", release_id="v4-47", and freshly verified expected_revision/expected_index_sha256/expected_toolchain_id. Do not copy the obsolete revision-14 fields after registering fixes.

From the verified accepted toolkit run:

```sh
python tools/promotion.py --authorization /approved/decision.json --candidate-archive /verified/accepted-candidate.zip --destination /new/v4.47-publication
```

The destination must be new. Let the existing tool append the official profile/promotion event, update the official registry pointer and preserve historical profiles/events and the development pointer. It permits only release labels and recorder provenance changes, keeps callback bodies identical, rebuilds/verifies all profiles, packages, extracts and verifies recovery before atomic publication. Inspect `PROMOTION_RESULT.json`, `toolkit/` and `artifacts/`; do not hand-edit index/manifests or run a generic rehash. Reject partial staging directories as unaccepted.

## Git and private artifact delivery

1. Re-read remote refs before any push. Confirm main/v4.46 still match recorded identities, or explicitly review intervening changes. Never force-push or move historical tags.
2. Commit the successfully published toolkit on a dedicated `release/v4.47` branch from the accepted candidate lineage. Check its clean Git export with the mandatory static/build/verification gates and compare all registered artifact hashes to publication results.
3. Open a reviewable PR to main describing the accepted source, authorized promotion decision, label-only release changes, gate results and known limitations. Merge/main update requires the separate explicit authorization; this audit performs neither.
4. After approved merge, create a new annotated `v4.47` tag on the verified release commit and push normally. If the name already exists, stop and inspect; never overwrite. Keep v4.46 and all candidate/delivery tags intact.
5. Use the existing private Git artifact delivery workflow with a distinct `delivery/v4.47` tag, containing release artifacts, independent Recovery Kit, final report and SHA256SUMS. Do not upload unchanged old candidate archives again or use Google Drive without separate authorization. Independently fetch the remote delivery ref, compare every delivered blob hash and ZIP payload to the local verified outputs, and record the source/delivery commits externally. Do not claim release-asset upload unless it succeeds.

## Rollback

Before publication: retain the original verified candidate and official v4.46 refs/artifacts. Tool failure before atomic publication leaves no official destination; quarantine any `.veilwards-promotion-*` staging data and rerun in a fresh destination only after diagnosing the failure.

After publication but before Git/user distribution: withhold the publication and release/tag operations; the source workspace and official remote refs remain unchanged. Do not adopt a partial bundle.

After an authorized release is distributed: restore the previously verified v4.46 deployment/download target if needed, communicate the rollback, and preserve v4.47 as historical evidence. Do not move v4.46, rewrite released candidate tags, delete promotion history or hand-edit a registry pointer. Any repository revert, withdrawn-release annotation or corrective release must be separately authorized and reviewed. Keep both recovery packages and external checksums so state can be reproduced independently.
