# Current AI handoff — Maintenance M1 review candidate

Read CURRENT_STATE, ARCHITECTURE, BUILD_AND_RECOVERY and M1_IMPLEMENTATION_REPORT at the root. Approved game release is v4.45.1; Combat Foundations Batch 1 is a separate, unnumbered development candidate. M1 itself awaits separate adoption approval. Do not start Batch 2 or infer game-development authorization from historical documents.

## Frozen boundary

All source files under both `versions/*/src`, their original regression/inventory/comparison tools, and original archives/manifests retain their original bytes. Do not edit them to make verification pass. Original game build identities, effects, input, controls and protocol are unchanged. M1's active Python scripts replace unsafe build/package paths without calling archived Python tools. Historical assertions remain only in archived evidence; active integrity checks use exceptions and fail under optimized Python too.

## Future session procedure

1. Verify this package against its separately delivered SHA-256, then read root documents.
2. Select the intended role in RELEASE_INDEX explicitly; never select by directory age/name or the existence of an old manifest.
3. Run the root build and verifier for that exact profile. Follow BUILD_AND_RECOVERY for full packaging, which requires both profile receipts in this dual-snapshot maintenance package.
4. Use archived designs as evidence within the latest user authorization. Original planning text, version deltas, old START_HERE files and obsolete generic architecture are not current operational instructions.
5. For future authorized development, make a separate workspace/candidate and deliberately review its source delta, identity, ordered input list, test inventory and expected outputs. This M1 toolchain intentionally pins two immutable identities; it will reject game edits. Do not disable checks, copy stale receipts, relabel a baseline as a candidate, or run a generic current-source rehash to bypass review.

No automatic adoption, publication or official numbered release occurs. A future source-changing candidate requires a separate reviewed manifest/identity transition and its own regression checkpoint. M1 contains no command that blesses arbitrary source files by regenerating their expected checksums.

## Continuing recovery and evidence

ARCHIVE_INDEX provides exact independent original archive references plus discovery paths inside immutable old ZIPs. Import/verify them into a separate store when full historical recovery is needed. The two current source snapshots, complete current test tools, archived docs and exact game distributions in M1 are sufficient to rebuild either current profile without those older kits. Older kits remain necessary only to reproduce historical versions and their old evidence.

M1_TEST_RESULTS documents maintenance cases separately from the 403/447 game suites; receipts bind their actual TAP and source. Existing browser logs are archived evidence only. Physical Android and actual WebRTC/mixed-build sessions remain unverified, especially inherited F3. Do not claim M1 resolves them or improves game performance.
