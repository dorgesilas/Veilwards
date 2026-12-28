# Post-MOV-02 formation review

## Playtest baseline

- [MOV-02 C08 playtest](https://github.com/dorgesilas/Veilwards/tree/e440f31b103533fdff2f17d25a8baa36621e1f7c) at `e440f31b103533fdff2f17d25a8baa36621e1f7c`, checked out clean and detached for the build. Source tree `924d2edd75e3f0795e7ab08ea40e61c132d5f74a`. The remote playtest branch matched this commit. Compared with the original C08 delivery, the two commits change two engine parts and the arrival and momentum builders.
- `Veilwards_MOV-02_C08_Continuous_Arrival_Solo.html`, 2,610,212 bytes, SHA-256 `d3b5ec4f877a08ed7296b5833af3d963ae59127137e19882053eaf13ac5edc25`. Built with `python3 -B tools/build_miniature_arrival.py /path/to/three`. The builder verified the two pinned Three.js 0.180.0 modules. The HTML reports `MOV-02-C08` and `dirty=false`. This identifies the rebuilt file. The owner-played download was a separate file whose bytes were unavailable for comparison.
- [Shared engine PR #21](https://github.com/dorgesilas/Veilwards/pull/21) was draft, open and unmerged. Head `a3931c40f97ef2715cefbfc5565e116be39b83db`, base ref `integration/act-i-foundations` at `9fe67ebcac4db05f931b13b3433c0988d2d8976b` when checked. The owner’s report that MOV-02 resolved the arrival snap stands. Prior travel and parity results are recorded in the [MOV-02 audit](https://github.com/dorgesilas/Veilwards/tree/60d2365e869536c0332486a20b36f8ce9d8ae2ca/docs/MOV-02/AUDIT-01).

## What ran

Chromium with SwiftShader in the cloud, 1024 × 720. The unchanged HTML ran offline through the Training panel, using RTS, March, Reverse and Stop. The browser policy blocked `file://` navigation, so the same HTML was loaded as page contents. A second pass added an in-memory observer of the rendered positions, facing and combat cues. It left the native animation loop and default game speed in use. Travel orders came from normal panel buttons and ground clicks.

Both roles started on the same Training map and ran short matched patterns. Each made a straight move, rested, made a diagonal move and rested again. From reset, each marched, redirected diagonally, reversed and received two contradictory orders in quick succession. From another reset, each attacked its lane target and withdrew after a visible weapon cue began. The fixture contains two five-figure Alpha detachments. It covers neither crowded multi-squad passage nor all formation types. Software rendering stretches wall-clock time, so this is a formation review. The hardware, live co-op and prior allocation and frame-pacing gates remain open.

## Findings

| Objective | What the two roles did |
|---|---|
| Empty-tile stops and rest | Both reached the selected straight and diagonal tiles. The four final root steps were 0.0004–0.0098 tile in this sample. Drawn centers stayed in place through 1.9–3.4 seconds of rest. Some internal station assignments changed at the quiet edge, without visible relocation of the figures. |
| Turns and contradictory orders | Both took the last reverse order and reached their reverse destinations. Soldier IDs retained their station assignments throughout both sequences. The closest sampled member centers during turns were about 0.48–0.49 tile apart. The traces showed no forced exchange or collapse in these maneuvers. These center samples do not establish limb or weapon clearance. |
| Contact, withdrawal and spacing | Both began a role-specific weapon cue before withdrawal. The closest drawn pair compressed to about 0.28 tile during retreat, then separated to about 0.43 for Vanguard and 0.40 for Spearman at the stop. The resulting arrangements were uneven and held their positions for the remaining 1.6–2.2 seconds. The sample establishes temporary compression and recovery. It does not qualify combat readability across ranks and terrain. |

## Decision

**Stop for owner review.** I did not reproduce a visual deficit that warrants a new experiment in this fixture. In a separate Spearman capture at RTS zoom, the figures remained distinguishable during the brief compression and separated on withdrawal. There is no defect capture to review. The short sequences support keeping the current turns, imperfect rests and spacing recovery for this baseline.

If a move still looks wrong in the corrected build, the useful next input is the class, destination or order sequence, and whether it occurs in an empty lane, during contact or in a crowd. A matching owner file would help if the rebuilt baseline behaves differently. A concrete, repeatable presentation issue would be grounds for an isolated visual A/B. Changes to shared travel, collisions, coordinated order destinations or combat authority would require separate Management authorization.
