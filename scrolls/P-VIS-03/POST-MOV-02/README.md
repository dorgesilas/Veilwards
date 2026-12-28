# VEILWARDS — P-VIS-03 | Post-MOV-02 continuation
**Recipient:** Codex (other account) · 28 December 2026  
**Scope:** Resume visual development; short baseline and formation-behavior review only. No implementation authorization for a new candidate yet.

## 1. Read this first

The owner has playtested the MOV-02 continuous-arrival fix and reports that it works. Stop investigating the old arrival snap. It was caused by the shared march controller's `.025` tile waypoint shortcut, not by a need to discard grid-based navigation or fundamentally redesign formations.

C04–C06 produced meaningful improvements; C05 is the historical mid-weight technical checkpoint and C06 the preferred visual reference before the arrival fix. C07 was visually rejected. C08 eliminated delayed safe-rest regrouping and extensively tested combat anchors, but originally failed the owner's actual arrival-snap review. With the MOV-02 correction, the owner wants to move on to the remaining visual objectives. Do not treat this as blanket acceptance of every C08 change or authority to reopen the grid architecture.

Work exclusively in **dorgesilas/Veilwards**, not the historical MERC-2 account. Read AGENTS.md, DEV-EFF-01 and applicable contracts. Use pinned source identities. Do not integrate or merge into production.

## 2. Current baseline — two separate branches

| Purpose | Exact reference |
|---|---|
| Shared engine correction, pending integration | [Draft PR #21](https://github.com/dorgesilas/Veilwards/pull/21), head `a3931c40f97ef2715cefbfc5565e116be39b83db`, branch `fix/mov-02-continuous-arrival`, base `9fe67ebcac4db05f931b13b3433c0988d2d8976b` (integration/act-i-foundations). |
| **Visual playtest baseline for this assignment** | [MOV-02 C08 playtest](https://github.com/dorgesilas/Veilwards/tree/e440f31b103533fdff2f17d25a8baa36621e1f7c), branch `experiment/mov-02-c08-playtest`, commit `e440f31b103533fdff2f17d25a8baa36621e1f7c`. |
| C08 before root fix | `b824f8354e3dceafd9237a91f6ad2ba985a365db`, [final report](https://github.com/dorgesilas/Veilwards/blob/b824f8354e3dceafd9237a91f6ad2ba985a365db/evidence/P-VIS-03-P02-C08/candidate/REPORT.md). |
| Historical C06 | `5dc5f5c1dd9be0b7dc79387ed6caccb8d61c928a`, src tree `32d0e48e3ee3af4aec69f187ac02b1f20beed071`. |
| MOV-02 audit | [Report and evidence](https://github.com/dorgesilas/Veilwards/tree/60d2365e869536c0332486a20b36f8ce9d8ae2ca/docs/MOV-02/AUDIT-01). |

At handoff PR #21 is open, draft and unmerged. The playtest branch is two commits ahead of the original C08 delivery, changing only the two engine parts and the arrival/momentum experiment builders. Do not merge these branches together or assume the production PR alone includes the C05/C06/C08 experimental presentation. Confirm clean checkout, actual source/build and branch status. Start from the pinned playtest revision, not main, the old C08 HTML, or C06 without the fix.

Build using the existing opt-in `tools/build_miniature_arrival.py` with its required pinned renderer inputs (read the C08 RUN.md and builder). Output name: `Veilwards_MOV-02_C08_Continuous_Arrival_Solo.html`. The original owner-played file was supplied as a workspace download; its exact bytes/hash were not supplied to this department. Record the clean local build identity; ask the owner for their actual file if a correspondence or behavior discrepancy appears. Do not claim verified byte equivalence without evidence. Preserve all old builds.

## 3. Resolved issue and lessons

MOV-02 removes the unconditional nonzero waypoint snap; final and intermediate remainders obey the existing travel budget and applicable terrain/physical collision checks. Route/queue completion follows actual arrival. This **retains exact destinations reached by legitimate continuous motion** rather than introducing a fractional arrival radius. Do not reopen the proposed tolerance-based arrival contract or import Claude's separate threshold-only HTML edit.

The previous Codex reported 1,160 standard gameplay/navigation checks, 32 benchmarks, exact Batch 1 comparison, 39 separate NAV/RTS/combined checks and 12 paired browser cases. Spearman 20 ms final leftward step fell from .022505 to .000184 tile. First movement update matched; exact arrival took 80–140 ms longer during braking. These are reported results, not independently rerun here. Owner reports the visible snap is fixed. Physical Android qualification and live co-op remain open, as does integration review.

We previously spent excessive time on formation recovery and combat-anchor experiments before fixing root motion. Do not repeat that mistake. First isolate a concrete remaining visual issue with a small reproduction and direct evidence. Do not run huge replay matrices merely to prove an unconfirmed improvement.

## 4. Next item — focused formation review

Play the corrected Training Solo build at normal speed and RTS zoom, Vanguard and Spearman/Lancer. Try a few short matched sequences with ordinary controls:
- Straight/diagonal moves, turning during travel including about-face, and immediate contradictory orders. Check that individual soldiers turn from existing positions rather than unnecessarily swapping stations or crossing.
- Empty-tile stops and several seconds of rest. Check that comfortable imperfect arrangements stay still; mandatory geometric perfection or delayed shuffling is undesirable. Distinguish the initial terminal stop (fixed) from later recovery.
- While marching and in brief contact/withdrawal, check whether spacing naturally recovers as room becomes available without a forced regroup, extra delay, clipping severe enough to harm readability, or broken combat cues.

The owner-approved future visual direction remains soft, non-blocking personal space, flexible formation positions, gradual spacing recovery and individual facing continuity. Coordinated orders should retain their distributed destinations and common marching speed. Independent groups may partially intermingle, and chokepoints may compress or temporarily overlap visually. No per-soldier pathfinding or authoritative collision actors. These are design goals, not instruction to implement all of them now. The two-detachment fixture may not represent dense traffic or all integrated formation types; disclose limitations.

Use existing C04 movement assessment and C05/C07 reassessment reports only if needed to rank genuinely remaining opportunities. Do not restart the footage study, full audit, or broad architectural design. Compare against C06 only if useful to determine whether a C08 presentation feature is responsible; ensure MOV-02 is held constant when attributing differences.

### Preserve
- Existing MOV-02 shared arrival/travel rules, tactical grid, navigation, authoritative detachment positions, collision, speeds, queue, combat and capture semantics.
- C06 mid-weight responsiveness and staggered turning; C08's visual recovery and combat anchor behavior unless a concrete defect is identified and explicitly authorized for revision.
- Fighter selection, hit timing, relative weapon motion, reach/readability, grounded feet, established local bounds, batching and ownership. Prior C08 visual-anchor exception is isolated, not a license to alter other combat behavior.
- C06/C08 performance allocation/frame-pacing gates remain open. Do not silently close them, or launch an unrelated optimization effort.

## 5. Deliver and stop

This is a short review, not a full research campaign. Deliver a concise GitHub-pinned report on an isolated docs branch under `docs/P-VIS-03/POST-MOV-02-REVIEW/`:
1. Exact checked-out source and generated build identity, accessible playtest or existing artifact link if verified, what actually ran.
2. A brief normal-speed capture or marked frames only if useful to show concrete remaining behavior. State which objectives are already satisfactory and which are demonstrably not.
3. Rank no more than three next visual opportunities by owner-visible benefit, risk and relative effort. Recommend exactly one small next experiment, or recommend stopping if no meaningful defect is evident.
4. For the recommended experiment, identify the source mechanism and a minimal owner-visible A/B acceptance check. Separate visual-only improvements from any potential changes that require Management. No new architecture, no speculative rewrite, no broad rerun of prior verification.

If no concrete deficit can be reproduced, ask the owner to play the corrected build and indicate what still bothers them. If a clear issue is visible, show it to the owner before implementing a correction. Do not propose mandatory work just because it was on an earlier list.

**Stop for owner review. No C09 implementation, no changes to runtime, no production merge or integration.** Preserve the candidate and use a separate branch for any future expressly authorized experiment.
