# Controlled official release promotion

This extension retains adopted M1.1. Its new tooling identity includes the promotion and historical-execution modules. No gameplay changes or broad maintenance generation are introduced.

## Recovery and current state

Read CURRENT_STATE.md and RELEASE_INDEX.json. Explicitly select the intended profile. For an existing verified release:

```sh
python build.py --all
python tools/verify.py --all
python tools/package_release.py --source v4-46 --output ../unused-recovery.zip
```

All registered profiles must have current receipts. Recovery ZIPs do not embed older Recovery ZIPs. Store the independent archives and their checksums separately.

## Reusable promotion

Prepare a JSON authorization containing schema=1, operation="promote", authorized_by, reference, reason, candidate_id, candidate_source_id, candidate_archive_sha256, version (for example "4.46"), release_id ("v4-46"), expected_revision, expected_index_sha256 and expected_toolchain_id. Use actual verified values; do not normalize or hand-edit historical identities. The authorization is a recorded owner decision, not a cryptographic identity signature; trusted workspace access remains necessary.

Run from the verified toolkit:

```sh
python tools/promotion.py --authorization /path/to/decision.json --candidate-archive /path/to/accepted-candidate.zip --destination /path/to/new-publication
```

The destination must not exist. Publication contains `toolkit/`, `artifacts/` and `PROMOTION_RESULT.json`. The tool builds and verifies all profiles, packages the new release, extracts and rebuilds it, verifies all profiles again, and only then publishes the whole bundle using Linux renameat2(RENAME_NOREPLACE). There is no overwrite fallback. The operation preserves the original source workspace, compares its complete file inventory before publication and checks the expected registry/toolkit identity. Source workspaces are immutable inputs; external actors must not edit them concurrently. The final source check detects changes during staging; it is not a filesystem lock against hostile concurrent writers.

The publication boundary assumes a local filesystem supporting atomic renameat2 and fsync. Failure before publication leaves no official destination. A killed process can leave a hidden `.veilwards-promotion-*` staging directory; it is unaccepted and must never be used as an official baseline. A rerun uses a new stage and reexecutes verification. `--fail-at` exists solely for disposable failure tests and cannot cause publication.

Only template/HUD/Solo labels and the three recorder provenance literals may differ from the accepted candidate. Every test callback remains byte-identical. The release profile and promotion event are appended; old manifests/events/archives remain intact. The active development pointer is preserved.

## Future development from an official release

After separate authorization for development, explicitly start from the official profile and its exact independently stored Recovery ZIP:

```sh
python tools/candidate.py start --parent v4-46 --parent-archive /path/to/Veilwards_v4.46_Complete_Recovery.zip --id authorized-next-candidate --label "Authorized next candidate" --workspace /path/to/new-draft
```

Set the new draft's required candidate labels and recorder build/parent metadata, make only authorized changes, supply exact path/test-change authorization, then use candidate.py prepare → register → build.py --all → verify.py --all → package_release.py. Registration does not approve or activate a candidate. Activation is a separate `candidate.py activate` operation with a decision record. No Batch 2 candidate is created automatically by promotion.

## Historical compatibility

The original compatibility file and 35600c… recipe bytes are preserved. An additive record pins the 6c1d01… recipe and exact profile hashes for Recorder 01/final consolidation. Its original tools and compatibility dependencies are stored under compat/contexts/. Historical rendering runs with `python -I -B`, a temporary copy of the original dependency context, and only its own tools directory on the import path. It cannot import active toolkit modules through PYTHONPATH or redispatch through the active registration module. Every original recipe/context byte is checked before execution, and produced artifacts must match their historical manifests.

The historical original M1.1 34/35 diagnostic result and external diagnostic-adjusted 35/35 evidence remain preserved. New extension tests are accounted separately. Release acceptance is limited to documented gameplay coverage; physical Android/live WebRTC and the recorded gameplay/design issues remain outstanding.
