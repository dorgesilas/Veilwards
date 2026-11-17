# Veilwards — Batch 2F corrective private delivery

Candidate `cf2-batch2f-corrective-01`; source commit [`48d66d1a8043c1f1e94d35c427643b274c388466`](https://github.com/dorgesilas/Veilwards/commit/48d66d1a8043c1f1e94d35c427643b274c388466). Exact parent `b3383ad54f7d0547f727a257b4f8b96d74ea9c4a` (`candidate/cf2-batch2e-02`).

**F-01 resolved; F-02 resolved; F-03 resolved.** The four audit assertions first fail against the pinned parent, then pass in the corrective suite. All 849 inherited checks retained, plus 29 additions: **878/878 candidate checks**. All **16 profiles / 10,062 checks** pass both registered verification and clean Recovery Kit replay. All 80 artifact hashes match in both trees. No failures, skips, cancellations or todos.

Source identity: `89cbdf8602db9e1b6907352898d5bd29a6fe06165197984fbd1e287b36e7ff15`.

Source branch: `dev/combat-foundations-ii`; source tag: `candidate/cf2-batch2f-corrective-01`. This separate tag, `delivery/cf2-batch2f-corrective-01`, contains distributables and review evidence. Main, v4.46 and all historical candidates are preserved. No promotion or Google Drive upload.

Use GitHub's **Download raw file** control for each file. Download Solo HTML to run locally with the existing reachable Three.js dependency; upload the Itch ZIP using the established multiplayer hosting workflow. The Recovery Kit includes every registered source, root toolkit, all builds and verification receipts. Extract to a new directory and run `python build.py --all` and `python tools/verify.py --all` (Python 3.10+ and Node 18+).

- [Veilwards_cf2-batch2f-corrective-01_Solo.html](Veilwards_cf2-batch2f-corrective-01_Solo.html)
- [Veilwards_cf2-batch2f-corrective-01_Itch_Multiplayer.zip](Veilwards_cf2-batch2f-corrective-01_Itch_Multiplayer.zip)
- [Veilwards_cf2-batch2f-corrective-01_Recovery_Kit.zip](Veilwards_cf2-batch2f-corrective-01_Recovery_Kit.zip)
- [Veilwards_cf2-batch2f-corrective-01_Review_Evidence.zip](Veilwards_cf2-batch2f-corrective-01_Review_Evidence.zip)
- [CORRECTION_REPORT.md](CORRECTION_REPORT.md)
- [MANUAL_GAMEPLAY_CHECKLIST.md](MANUAL_GAMEPLAY_CHECKLIST.md)
- [DELIVERY_VERIFICATION.json](DELIVERY_VERIFICATION.json)
- [GIT_DELIVERY.json](GIT_DELIVERY.json)
- [browser-verification.json](browser-verification.json)
- [batch2f-cadence-desktop.png](batch2f-cadence-desktop.png)
- [batch2f-cadence-mobile-390.png](batch2f-cadence-mobile-390.png)
- [batch2f-cadence-mobile-320.png](batch2f-cadence-mobile-320.png)
- [SHA256SUMS.txt](SHA256SUMS.txt)

[Full evidence directory](evidence/) includes exact-parent failing reproduction, audit/design references and probes, source diff, authorization/proposal, 878-test TAP, all-profile receipts and logs, clean Recovery Kit replay receipts/logs, historical/root-tool preservation comparison and source remote readback. Review Evidence ZIP provides the same review material in one download; playable builds and Kit are separate. SHA256SUMS covers all delivered files except itself.

Seven software-rendered Chromium smoke checks pass on registered artifact bytes. Screenshots are observational: 320px/390px checks measure horizontal container bounds and may show inherited height clipping. Physical Android, GPU performance and live WebRTC synchronization/rejoin are not certified. The prior audit's dependency certificate failure remains a transport verification limitation. Full scope and acceptance limits are in the correction report and manual checklist. Independent review and promotion are separate; stop at this corrective delivery.
