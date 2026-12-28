# A08 · Simplified melee presentation

**Candidate for owner playtest.** This Training Solo experiment covers the viewer-local Vanguard and Spearman Alpha detachments, including casualties. It implements the owner's A08 simplification amendment for the subsequent Central Management handoff. Acceptance is pending. Campaign, crowd, physical device and multiplayer qualification remain deferred.

Open the standalone HTML locally and use the RTS view at standard speed. Reset between drills. The 1× comparison uses the default camera span of 16.6, a center crop from each 640×480 view and a frame every 80 ms of simulation. The first segment shows both guards from the side as targets enter and withdraw. The second shows Vanguard direct Attack and Spearman Move then Attack at 3.40 s. [A08 playable](../../artifacts/P-VIS-03-P02-C09-A08/Veilwards_P-VIS-03-P02-C09-A08_Simplified_Melee_Solo.html) · [A07 playable](https://github.com/dorgesilas/Veilwards/blob/088702a769d30298ce3e6ae09c0c484bd36a724e/artifacts/P-VIS-03-P02-C09-A07/Veilwards_P-VIS-03-P02-C09-A07_Melee_Presentation_Recovery_Solo.html) · [1× comparison](comparison.mp4)

## What changed

Vanguard draws into the sword's existing pulled-back anticipation key. Spearman lowers the shaft to 1.45 radians from vertical with the point forward, then holds the forward grip about .093 tiles farther back than carry in the measured fixture. Both roles ease into preparation over 450 ms and return to carry over 350 ms. Reversed blends start at the displayed pose. A genuine cue can accelerate an unfinished draw over 120 ms while the original committed turn and stroke sequencer run. Across completed strong strokes that returned to clear guard, the observed peak-to-5%-swing return took 160–193 ms with a 160 ms median for both roles. This reused the original stroke envelope within the 200 ms visual recovery target. The focused replay observed eight Vanguard and six Spearman starts before the draw settled. A genuine shaft obstruction can fold the spear to compact carry immediately. [Pose and boundary checks](poses.log) · [Per-cue starts and recovery](actions.csv)

Awareness retains the A07 360° acquisition at 3 tiles and retention at 3.9 tiles. Readiness enters at 2 tiles for Vanguard and 3 for Spearman and exits beyond 2.3 and 3.3 respectively. Both reservation and playback now use displayed-member distance to the authoritative cue target within 2 or 3 tiles, respectively, alongside lock-independent cue validity, the existing turn, ground and friendly lane checks, and spear clearance. The allocator fits eligible members into the existing 40–200 ms lead window, with 40 ms between reservations and priority for faster turns. Playback redirects to the cue target, and subsequent order changes or target invalidation cancel the response. Prepared guards alone produced no attacks. [Source](../../src/experiments/miniature/simplified_melee)

## Cue coverage

All 74 sampled hits started a visual response, including all 23 that were silent in A07. These are repeated fixture counts. There were 366 living and nearby member opportunities, 296 eligible after initial clearance, 294 reservations, 286 starts and 258 normal completions. Friendly lanes excluded 70 at reservation and six at playback. Two missed the reservation window, and two reservations were canceled before starting on order changes. After starting, 20 were canceled on order changes and eight on target invalidation. The boundary probe also rejects both roles 0.001 tile outside their participation radii. [All cues and per-slot reasons](actions.csv)

| 40 ms drill | Actual hit times, s | A07 starts per hit | A08 starts per hit | A08 strong samples per hit |
|---|---|---|---|---|
| Vanguard direct | 1.56, 3.56, 5.56, 7.56 | 0, 3, 3, 3 | 5, 5, 5, 5 | 5, 5, 5, 5 |
| Vanguard Move then Attack | 1.56, 3.56, 5.56, 7.56 | 0, 3, 3, 3 | 5, 5, 5, 5 | 5, 5, 5, 5 |
| Spearman direct | 1.12, 3.12, 5.12, 7.12 | 0, 3, 3, 3 | 3, 3, 3, 3 | 3, 3, 3, 3 |
| Spearman Move then Attack | 1.12, 3.12, 5.12, 7.12 | 0, 3, 2, 2 | 3, 3, 3, 3 | 3, 0, 3, 3 |

A strong sample has swing above .8 and, for Spearman, draw above .95. Six cues had starts without a strong sample. Three coincided with the Move-then-Attack reissue at different frame steps, two with target cancellation and one with target switch. The openings visibly animate in the comparison, though the latter Vanguard stations and some spear thrusts can read as short at default scale. Flags and health bars obscure some grips. The owner should judge the remaining gaps and legibility in play. Individual enemy mesh contact is outside the A08 visual criterion. [A07 reference report](https://github.com/dorgesilas/Veilwards/blob/b136e75249eedac301de33f6c6aac45da649fe15/evidence/P-VIS-03-P02-C09-A07/README.md)

## Verification

Tier 2 viewer experiment. The 38 paired drills ran 7,620 updates and issued 72 path requests per build using 40 ms, paired 20 ms and irregular steps. A08 matched both A07 and M01 exactly for serialized authority, RNG, ownership, roots, paths, attack and damage ledger, physical movement and M01 backstep state. Base station drift was zero. The neutral march matrices matched. Coverage included hold, approach, withdrawal, re-entry, lock change/loss, reissue, target switch/death and 50% damage with three survivors. Both roles passed the standalone offline control smoke. The 178 selected gameplay tests passed. [Paired results](summary.csv) · [Detailed safety checks](checks.log) · [Offline smoke](smoke.log) · [Gameplay regression](regression.log)

One targeted tuning round added a probe at the displayed spear station for the full axial slide and anchored peers. The first pass missed the lowered-shaft limit after closing, reversing or switching in four drill variants. The unchanged safety checks passed after tuning. Measured minima were .25985 body, .17720 boots, .10271 weapon and .17504 lowered shaft, against the original .19/.05/.07/.15 limits. Ground failures and committed plant drift were zero. The checks sample weapon matrices between frames and cannot establish continuous clearance. [First pass](first-pass-checks.log) · [Final checks](checks.log)

Debian 13 x86-64, headless Chromium 156 with SwiftShader. The 120-step cost smoke sampled eight frames per build. A07 and A08 each recorded 77 draw calls per frame, 128 neighbor grids and 1,580 observability checks. The median measured viewer work was .3 ms for both in this run. Software-rendered frame times and heap varied with concurrent browser jobs. Per-cue work and the extra shaft probe use the same detachment members and existing cells and batches. [Cost smoke](cost.log)

## Provenance and reproduction

| Revision | Commit | Full tree | Runtime tree |
|---|---|---|---|
| M01 | `942dd8c69052647294cf05c39d82afb78769a464` | `10fa61e4b07416d20ae5b48d5eadfb2b98c1fcd7` | `c9d374b559098d6f1d1dde26d6660c36b363038d` |
| A07 tuned source | `71ab20660d4d6581bee8073daead17c7d830bde4` | `3e5366c945145df6c002ef0eb1b5c0565efcac49` | `dd30c2c97ff3ae348e97c36c09ea0c23d4884dc1` |
| A08 implementation | `f9ddd5695cff601585859fa1b894496b939cdca6` | `f7d1c23220b584c1cfe77628210e31cdcc6fd6b4` | `e7f54b4769a2b9242580bf7f61efc5ee8dd5fa10` |

A08 clean build and independent detached rebuild matched byte for byte. SHA-256 **f6b4be5a13d80012353b1ee2886624b6f8c9be77216dfede7c056c2f2ed14971**. The freshly downloaded A07 reference matched **95120d41332a8e64ac32e679047e65935dafed3e263d6bb323214d1570deec17**.

Build A08 at the implementation commit in a clean worktree. Stage the pinned Three.js with the setup prefix of `tests/miniature/recovery/prepare.py`, through the write to `dist/LICENSE`. Run `python3 -B tools/build_miniature_simplified_melee.py dist/three`. The standalone embeds the source commit, so run the clean rebuild at that same revision. At the evidence revision, place the playable in `dist`, make the pinned A07 report and reference Git objects available, then run `replay.py check > dist/A08-checks.log` and `verify.py` from the repo root using the scripts in this directory. The runner stages the A07 fixtures and supports `poses`, `cost`, `smoke` and `film 3` / `film 2` for the two comparison segments. The gameplay check used `verify.py --test-name-pattern='v4.4[2345]|NAV-01|MOV-02|[Hh]ostile block'` from the repository root. [A08 assignment](https://github.com/dorgesilas/Veilwards/blob/ac809c05e3ee7503df9dced0ca4a10aaef413845/scrolls/P-VIS-03/P02-C09-A08/README.md)
