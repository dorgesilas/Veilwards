# Experimental Veilwards builds

| File | Source commit |
|---|---|
| Veilwards_Hero_Focus_PC_Checkpoint.html | `5d6b4de89fcddabe4ec640da5de8fd40206b46f0` |
| [Veilwards_Hero_Focus_Solo.html](Veilwards_Hero_Focus_Solo.html) | `265d94be2c54b5aa628f11ea142ad911a9ce2eb6` |
| [Veilwards_Hero_Focus_Multiplayer.zip](Veilwards_Hero_Focus_Multiplayer.zip) | `265d94be2c54b5aa628f11ea142ad911a9ce2eb6` |

Download the raw file on GitHub. See the [controls and acceptance notes](../../docs/hero-focus-experiment.md) for how to run it.

Pass 03.1 includes 1,077 passing regression tests, 17 passing benchmark tests, 16 passing Chromium suite tests, one passing emulated mobile guest check, and the Batch 1 numerical comparison. The archive includes the full logs and matched PC and touch guest measurements with no extra delay, 80 ms one-way delay, and jitter. Physical mobile multiplayer acceptance is pending. [Pass 03.1 verification archive](Hero_Focus_Pass_03_1_Verification.zip)

Pass 03 includes 1,073 passing regression tests, 17 passing benchmark tests, 16 passing Chromium tests, and the Batch 1 numerical comparison. The archive contains the full logs, baseline reproductions, and raw performance samples. Physical Android and live WebRTC are pending. [Pass 03 verification archive](Hero_Focus_Pass_03_Verification.zip)

In paired 640 × 360 Chromium SwiftShader runs with shadows off, median simulation cost per update went from 0.076 to 0.057 ms with one focused hero and from 0.171 to 0.195 ms with four. Median scene preparation stayed at 2.55 ms with one and went from 3.45 to 2.85 ms with four. Draw counts and mesh counts were identical in each pair. These short samples describe CPU work in the measured scenes. Hardware frame rate remains unverified.

The Pass 02 archive includes the full Node and Chromium logs, baseline timeout reproduction, raw Whirlwind performance samples, and before-and-after captures. [Pass 02 verification archive](Hero_Focus_Pass_02_Verification.zip)

The Pass 01 archive retains the earlier control reproduction and verification. [Pass 01 verification archive](Hero_Focus_Controls_Verification.zip)
