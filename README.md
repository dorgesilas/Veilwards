# Veilwards CF2 Batch 2D — private artifact delivery

Development candidate `cf2-batch2d-02`.

Verified source commit: `0068388080c56c2adfd93ffc4da6f1713232e24e` on `dev/combat-foundations-ii`.
Candidate tag: `candidate/cf2-batch2d-02`.
Source identity: `d4e49f8ddbf5773f4b919453fca72dae248fa89292a8ba66a4b0754330bf0bf1`.

This separate delivery tag holds built files and the independent milestone backup. It does not replace the verified candidate tree. Release asset uploads were rejected with HTTP 401 by the available connection; these files were delivered using normal authenticated Git instead.

- [Standalone Solo HTML](Veilwards_cf2-batch2d-02_Solo.html)
- [itch.io Multiplayer ZIP](Veilwards_cf2-batch2d-02_Itch_Multiplayer.zip)
- [Independent full Recovery Kit](Veilwards_cf2-batch2d-02_Recovery_Kit.zip)
- [Review evidence: screenshots, recorder exports, test/gate logs and registration evidence](Veilwards_cf2-batch2d-02_Review_Evidence.zip)
- [Implementation and verification report](IMPLEMENTATION_AND_VERIFICATION_REPORT.md)
- [Manual gameplay checklist](MANUAL_GAMEPLAY_CHECKLIST.md)
- [SHA-256 checksums](SHA256SUMS.txt)
- [Git delivery record](GIT_DELIVERY.json)
- [Last Stand screenshot](batch2d-last-stand-desktop.png)
- [Mobile grace screenshot](batch2d-grace-mobile-390.png)

795/795 candidate checks; all 750 inherited plus 45 new. All 14 profiles pass 8,335 checks, including clean Recovery Kit extraction/rebuild/reverification. Eight real software-rendered Chromium checks passed. Physical Android and live WebRTC sessions were not tested. Same-tab, same-peer re-entry is covered through actual transport callbacks; host migration/page-reload identity recovery are not implemented.

Download each file with GitHub's **Download raw file** control. GitHub also offers a source ZIP of this artifact tag. The Recovery Kit is independently checksummed and contains all source/build/verification material required by the toolkit. SHA256SUMS additionally lists the individual review-evidence files stored inside the Review Evidence ZIP. No official promotion or main/v4.46 modification.
