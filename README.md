# Veilwards — F-03 systemic timing corrective candidate

Candidate `cf2-batch2f-corrective-03` for independent review. Source commit [`59e29738d337ccf129b96e5166c8a8ff9c2590e4`](https://github.com/dorgesilas/Veilwards/commit/59e29738d337ccf129b96e5166c8a8ff9c2590e4); exact parent `a362443c269e31483cda7c11c9292fdfd4e4152d`.

Recovery now advances through actual lock, DBNO, resurrection and preexisting respawn events; helper release/reassignment and rates are recalculated after simultaneous transitions settle. DBNO expiration wins ties. Fresh respawn initialization remains unchanged. F-01/F-02 are preserved.

148 targeted checks passed, then **940/940 candidate checks** (all 924 inherited names retained, 16 additions). **18 profiles / 11,926 checks** pass both registered verification and clean Recovery Kit replay, with all **90 artifact hashes** matching. Deterministic differential: 96 scenarios / 576 runs / 480 comparisons; seeds and limitations are published. Fresh-respawn countdown quantization is explicitly checked. See the report for the boundary of recovery equivalence; this is not global timestep certification.

[Recovered Independent Corrective Audit II handoff](https://github.com/dorgesilas/Veilwards/tree/audit/cf2-corrective-ii-evidence) is separately published at `a14c840d9177b985d1f47a0b5d44e3b9b86a006a`. The original script/TAP were unavailable; this bundle distinguishes the user-supplied report from the explicitly authorized reconstruction. Parent observations match the report, and all four corrected chronological assertions pass.

Use GitHub's **Download raw file** control for binaries. Solo retains the existing external Three.js dependency. The Kit includes source, root toolkit, builds and receipts; extract to a new directory and run `python build.py --all` and `python tools/verify.py --all` (Python 3.10+, Node 18+).

- [Veilwards_cf2-batch2f-corrective-03_Solo.html](Veilwards_cf2-batch2f-corrective-03_Solo.html)
- [Veilwards_cf2-batch2f-corrective-03_Itch_Multiplayer.zip](Veilwards_cf2-batch2f-corrective-03_Itch_Multiplayer.zip)
- [Veilwards_cf2-batch2f-corrective-03_Recovery_Kit.zip](Veilwards_cf2-batch2f-corrective-03_Recovery_Kit.zip)
- [Veilwards_cf2-batch2f-corrective-03_Review_Evidence.zip](Veilwards_cf2-batch2f-corrective-03_Review_Evidence.zip)
- [F03_FOCUSED_SOURCE.diff](F03_FOCUSED_SOURCE.diff)
- [VERIFICATION_REPORT.md](VERIFICATION_REPORT.md)
- [DELIVERY_VERIFICATION.json](DELIVERY_VERIFICATION.json)
- [GIT_DELIVERY.json](GIT_DELIVERY.json)
- [SHA256SUMS.txt](SHA256SUMS.txt)

[Evidence](evidence/) contains recovered audit/provenance, reconstructed runnable fixture with complete states and failing/passing TAP, differential JSON from targeted/registered/recovered runs, full candidate TAP, authorization/diff, all-profile receipts and logs, clean recovery evidence and Git checks. Review Evidence ZIP bundles review files; playable builds and Kit are separate. Main, official v4.46 and historical candidates remain preserved. No Drive upload, infrastructure redesign or v4.47 promotion. Stop for independent review.
