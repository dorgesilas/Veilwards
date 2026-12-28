# A03 Contact Front • owner review

Open the [standalone HTML](Veilwards_P-VIS-03-P02-C09_A03_Contact_Front_Solo.html). Select Vanguard or Spearman and use **Reset + line** or **Reset + solo**. Each resets Training and attacks the center wisp. Try **Break away** during contact and tap a target to reissue. **RTS** restores normal zoom.

[Matched RTS crops](fronts.png) show corrected C08 on the left and A03 on the right at 3.4 seconds. The rows show Vanguard versus five, Vanguard versus one, then Spearman versus five. At three seconds against five, the outer Vanguard positions widened from about 0.72 to 1.50 tiles apart. Four soldiers formed a shallow line with one behind. Against one, the wings advanced about 0.22 tile beyond the inner pair. The Spearman curve is shallower because of the existing movement limit. Obstructions can close either flank. The flat-ground arrival refresh is disabled on the ridge. The original fighter selection, stroke reservation and gameplay systems remain in place.

## Focused checks

Ten paired 8-second Training runs at 40 ms covered both classes against a line, solo, vulnerable pair, surprise contact and ridge, including withdrawal and reissue. Serialized authority, RNG, events, hits and real attack cues matched for all 2,000 updates. No changed boot failed the sampled height or obstacle checks. Ridge poses matched C08, including its existing terrain-edge limitations. No new input delay was introduced by the planner. Input latency was not benchmarked.

**Weapon clearance failed the original 0.07-tile check.** The inherited shaft test found seven consecutive samples at 3.44–3.68 s in Vanguard surprise contact, slot 1 against slot 0, minimum 0.043529 tile. C08 had two samples at 3.60–3.64 s, minimum 0.048952. The sword was carried with zero swing. The warning cleared and did not recur in that run. No other drill crossed the threshold. The segment test cannot confirm mesh penetration. No gross overlap was apparent in the comparison frames.

Visual stroke traces differed for Vanguard against one, five and the vulnerable pair. The largest sampled increase in spear-tip distance to target relative to C08 was 0.595 tile during the single-target drill. Check reach during re-engagement. These are presentation risks for review. No full continuity, device, performance or release qualification was attempted. Offline Chromium exercised the unmodified HTML via set_content and clicked both drill controls, RTS, Break away and Spearman without page errors. Managed Chromium blocked direct file URL navigation.

Local branch experiment/a03-contact-front at d7c70fc57ad13464438ffe1a2b9ac1e6a88e4c6b. [Source patch](A03.patch) relative to preserved A02 97d85e7. HTML SHA-256 7d83ce60b86e5fe5f0147dbd5d4e2fb6252bb27021211de0142312a5d3118cfa. No integration or release.
