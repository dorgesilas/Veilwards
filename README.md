# Veilwards — corrective-04 final delivery for independent audit

**Use the HUD-fixed root builds and Kit:** `cf2-batch2f-corrective-04-delivery-01`, source commit [`6b313c7ff87f0867123d525e7c6aa73b90e06a38`](https://github.com/dorgesilas/Veilwards/commit/6b313c7ff87f0867123d525e7c6aa73b90e06a38).

The requested timing candidate `cf2-batch2f-corrective-04` was registered and pushed at `75b4a764167d9c67b4bd4d2e856ca91b937fea49`, directly on the authorized `59e29738d337ccf129b96e5166c8a8ff9c2590e4` baseline. Final review found its new pause path omitted an existing HUD refresh flag. Its published tag remains immutable. The delivery child restores that flag in **one production line** and adds one actual HUD-throttle regression. No timing rule changed; full seeded timing records are identical. [Original corrective-04 builds, Kit and evidence](baseline-corrective-04/) remain available for history.

Primary correction: **193 targeted checks, 985 candidate checks, 19 profiles / 12,911 checks**, all 95 artifact hashes matching clean recovery. Final delivery: **194 targeted checks, 986 candidate checks, 20 profiles / 13,897 checks**, all **100 artifact hashes** matching clean recovery. The final child retains all 985 parent names; the primary retains all 940 baseline names. Both differential harnesses pass: 192 combined seeded scenarios / 1,152 runs / 960 variant comparisons, with explicit fresh-respawn policy checks. Source and remote file verification are recorded.

Army recovery wins an exact grace tie; DBNO expiration still wins a helper-unlock tie. Later recovery cannot cancel expired grace. Last Stand stops live clocks at activation, uses its five unscaled seconds and resumes only for the post-restoration remainder. Fresh-respawn initialization and the prior fixes are preserved.

Use GitHub's **Download raw file** control for binaries. Solo retains the existing external Three.js dependency. Extract the Kit to a new directory and run `python build.py --all` and `python tools/verify.py --all` (Python 3.10+, Node 18+).

- [Veilwards_cf2-batch2f-corrective-04-delivery-01_Solo.html](Veilwards_cf2-batch2f-corrective-04-delivery-01_Solo.html)
- [Veilwards_cf2-batch2f-corrective-04-delivery-01_Itch_Multiplayer.zip](Veilwards_cf2-batch2f-corrective-04-delivery-01_Itch_Multiplayer.zip)
- [Veilwards_cf2-batch2f-corrective-04-delivery-01_Recovery_Kit.zip](Veilwards_cf2-batch2f-corrective-04-delivery-01_Recovery_Kit.zip)
- [Veilwards_cf2-batch2f-corrective-04-delivery-01_Review_Evidence.zip](Veilwards_cf2-batch2f-corrective-04-delivery-01_Review_Evidence.zip)
- [LIFECYCLE_FOCUSED_SOURCE.diff](LIFECYCLE_FOCUSED_SOURCE.diff)
- [HUD_DELIVERY_FIX.diff](HUD_DELIVERY_FIX.diff)
- [LIFECYCLE_TIMING_CONTRACT.md](LIFECYCLE_TIMING_CONTRACT.md)
- [VERIFICATION_REPORT.md](VERIFICATION_REPORT.md)
- [DELIVERY_VERIFICATION.json](DELIVERY_VERIFICATION.json)
- [GIT_DELIVERY.json](GIT_DELIVERY.json)
- [SHA256SUMS.txt](SHA256SUMS.txt)

[Evidence](evidence/) includes exact parent/corrected reproduction and states, both differential exports across all gates, recorder reports, original and HUD regression evidence, authorization, source diffs, receipts and mandatory logs. Review Evidence ZIP includes plain-text review evidence; playable builds and Kits are separate. Known external combat-phase timing boundaries and approved quantization are documented in the contract. Physical Android/live transport/GPU acceptance is not newly certified. Main, v4.46 and all historical candidates remain preserved. No Drive upload or promotion. Stop for independent audit.
