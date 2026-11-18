# Veilwards — Final F-03 boundary corrective candidate

Candidate `cf2-batch2f-corrective-02` for independent review. Source commit [`a362443c269e31483cda7c11c9292fdfd4e4152d`](https://github.com/dorgesilas/Veilwards/commit/a362443c269e31483cda7c11c9292fdfd4e4152d); exact parent `48d66d1a8043c1f1e94d35c427643b274c388466`.

F-03 assistance is credited only during eligible intervals. DBNO expiration wins simultaneous unlock. Fresh respawn countdowns begin ticking on the next outer update. F-01/F-02 remain unchanged. The previously premature boundary assertion is corrected and documented.

59 targeted F-03 checks passed first. Then **924/924 candidate checks**, with all 878 inherited names retained and 46 additions. **17 profiles / 10,986 checks** pass in both registered verification and clean Recovery Kit replay; all **85 artifact hashes** match. Source push/readback and protected/history reference checks pass. No Drive upload or v4.47 promotion. Stop for independent review.

Use GitHub's **Download raw file** control for binaries. Solo retains the existing external Three.js dependency; Itch ZIP is the multiplayer distribution. The Kit includes the complete source, root toolkit, builds and receipts. Extract to a new directory and run `python build.py --all` and `python tools/verify.py --all` (Python 3.10+, Node 18+).

- [Veilwards_cf2-batch2f-corrective-02_Solo.html](Veilwards_cf2-batch2f-corrective-02_Solo.html)
- [Veilwards_cf2-batch2f-corrective-02_Itch_Multiplayer.zip](Veilwards_cf2-batch2f-corrective-02_Itch_Multiplayer.zip)
- [Veilwards_cf2-batch2f-corrective-02_Recovery_Kit.zip](Veilwards_cf2-batch2f-corrective-02_Recovery_Kit.zip)
- [Veilwards_cf2-batch2f-corrective-02_Review_Evidence.zip](Veilwards_cf2-batch2f-corrective-02_Review_Evidence.zip)
- [F03_FOCUSED_SOURCE.diff](F03_FOCUSED_SOURCE.diff)
- [VERIFICATION_REPORT.md](VERIFICATION_REPORT.md)
- [DELIVERY_VERIFICATION.json](DELIVERY_VERIFICATION.json)
- [GIT_DELIVERY.json](GIT_DELIVERY.json)
- [SHA256SUMS.txt](SHA256SUMS.txt)

[Evidence](evidence/) contains exact-parent reproduction, targeted and full candidate TAP, authorization/full registration diff, all-profile receipts/logs, clean recovery replay receipts/logs and source remote checks. The Review Evidence ZIP bundles the focused diff, report and evidence; playable builds and Recovery Kit are separate. No new device/GPU/live transport certification is claimed.
