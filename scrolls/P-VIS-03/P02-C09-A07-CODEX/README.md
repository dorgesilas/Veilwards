# VEILWARDS — P-VIS-03 / P02-C09-A07
## Codex assignment: Melee Presentation Recovery

**Owner-authorized bounded experiment.** Executor: GPT2 Codex in **dorgesilas/Veilwards**. No production promotion, merge or release. Read this README and [MANAGEMENT-AUTHORIZATION.md](MANAGEMENT-AUTHORIZATION.md) before editing. The owner subsequently directed the return from MERC-2-Lab to the original repo because GPT3 was running out of allowance. This routing directive supersedes only the original authorization's repository/executor restrictions (including its no-original-repository implementation wording); all technical scope and acceptance gates remain in force. No MERC access is required.

## 1. Baseline and evidence

The previously transferred A06 history is available in this repository at `handoff/p-vis-03-a06-return`, delivery commit `7d7d32e20f3c02670b6a751508575ab08a0074a1`. This documentation branch is not an implementation baseline. Follow repository AGENTS.md, DEV-EFF-01 and relevant contracts.

| Reference | Exact source commit | Full tree | src tree |
|---|---|---|---|
| M01 movement | 942dd8c69052647294cf05c39d82afb78769a464 | 10fa61e4b07416d20ae5b48d5eadfb2b98c1fcd7 | c9d374b559098d6f1d1dde26d6660c36b363038d |
| A06 CP1 | ed374726d6558d964e6a3631b443318e01f3ceae | 06d81c4fd3c42ee99d9ebd98f280db91970ecdd0 | 821e62d71985610bf092567cdccabe96626b099a |
| A06 CP2 | 07e0efc6b29574ec56d76ed0fe99ebf6bf2ff511 | d10619dd9bbb08b5a511e709dc7bef5b39921936 | 1f38780eb9184453f9a86013caabf9b4ff697865 |

- [M01 delivery and evidence](https://github.com/dorgesilas/Veilwards/tree/54252f1715188278785e08860c76366df0ff9d88/evidence/P-VIS-03-P02-C09-A04-M01)
- [A05 evidence](https://github.com/dorgesilas/Veilwards/tree/398fabbe81931dadb09bf1e3318d04e9331fd712/evidence/P-VIS-03-P02-C09-A05), including members.csv.
- [A06 report, scripts and evidence](https://github.com/dorgesilas/Veilwards/tree/7d7d32e20f3c02670b6a751508575ab08a0074a1/evidence/P-VIS-03-P02-C09-A06).
- [M01 playable](https://github.com/dorgesilas/Veilwards/blob/54252f1715188278785e08860c76366df0ff9d88/artifacts/P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html)
- [CP1 playable](https://github.com/dorgesilas/Veilwards/blob/7d7d32e20f3c02670b6a751508575ab08a0074a1/artifacts/P-VIS-03-P02-C09-A06/Veilwards_P-VIS-03-P02-C09-A06_CP1_Readiness_Solo.html)
- [CP2 rejected comparison](https://github.com/dorgesilas/Veilwards/blob/7d7d32e20f3c02670b6a751508575ab08a0074a1/artifacts/P-VIS-03-P02-C09-A06/Veilwards_P-VIS-03-P02-C09-A06_Adaptive_Engagement_Readiness_Solo.html)

The authority file records report-declared artifact hashes; verify identities and clean builds rather than assuming them. The department verified that the six source/evidence/delivery commits exist in the original repo after transfer, not independent artifact rebuilds.

Owner feedback: M01 spacing and CP1 individual threat-facing are good; **no visible weapon draw was observed in CP1**, even if code has a subtle pose. CP2 is rejected: damage with no visible attack is unacceptable as a normal presentation. CP2 recorded 37 of 74 sampled genuine hits with zero visual starts (not a global gameplay rate); 13 cues showed credible three-member participation. A05 exposed deliberate two-actor allocation. The goal is convincing visible melee activity without unnecessary positional planning, not exact mesh contact for every strike.

Inspect both CP2 assignment and playback filters before choosing the smaller change. Prefer CP2 minimal recovery if genuinely smaller and safe; CP1 source plus narrow adaptive recovery is also explicitly authorized. Verify chosen full commit/tree/src identities and log the reason, stop if mismatch. Create new isolated `experiment/p-vis-03-p02-c09-a07-melee-recovery` (or a unique equivalent) from that exact source. Preserve all reference branches and artifacts. Do not merge this documentation branch or unrelated history to obtain source.

## 2. Implement only two corrections

### A. Visibly ready weapons, independent of facing

Reuse CP1 threat lookup and persistent individual locks: nearest eligible observable enemy in 360 degrees, acquire within 3 tiles, retain valid lock to 3.9. No secondary target attack, no new detection or actual reach. Keep CP1 facing awareness even when outside weapon-readiness range.

Measure displayed member to valid locked threat: Vanguard enters weapon readiness at 2 tiles, exits beyond 2.3; Spearman enters at 3, exits beyond 3.3; retain in hysteresis band. Blend carry to an unmistakable weapon-pointing/guard pose at ordinary RTS zoom. Reuse existing preparation/ready animation elements; hold the pose, not a looping strike. Actual committed attack overrides readiness. Smooth return to appropriate guard/carry on recovery/loss of lock. Can face and hold weapon ready while marching, retreating or standing still, but do not add any approach, pursuit, stopping, attack or locomotion authority.

### B. Recover credible strikes from genuine hit cues

Keep CP2 adaptive actor count (zero to living count, no arbitrary cap or fixed quotas), real cue timing and target, natural stagger, cancellation and recovery. Inspect the existing viewer-local guards and response sequence (on CP2: `src/experiments/miniature/adaptive/guard.part` and `participation.part`; functions such as watchThreat, guardMember, drawGuard, strikeFit, assignResponses, playResponse). Check both initial assignment and playback revalidation; ensure friendly clearance still evaluated independently if strict enemy intersection is no longer a hard gate.

Use reach to rank and judge plausibility, permit only modest visually credible shortfalls. No mandatory mesh intersection gate; no gross air strikes. Record actual measured criterion/tolerance and why; no particular tolerance is preapproved (the auditor's 0.2 tile suggestion was only a hypothesis). Keep accurate measured mesh contact separate from plausible visual strokes. Prefer safe, aligned reachable actors and allow more than two if credible.

**Owner-selected Option A:** obstructed/far rear members use the recognizable ready stance when in range, otherwise carry. No supporting attack gestures, forced lunges, flag/squad jolts, extra attacks or synthetic cues. Aim for at least one safe visible strike per genuine hit, but if nobody can safely perform a credible stroke, log the unresolved case; never fake contact or force unsafe motion. Do not promise universal coverage. One genuine cue can drive multiple cosmetic strokes without extra gameplay hits.

Use A05/A06 traces to diagnose Spearman direct vs close-then-Attack shortfall (similar squad stop distance, different front-member reach); opening actors may be unsettled and rear actors genuinely out of reach. Diagnosis only; no changing spacing, weapon length, range, formation, stop distances or movement to repair it. If such a change is necessary, stop for design. Keep M01 explicit close-Attack backstep, ordinary Move, corrected C08 continuous arrival and C05/C06 responsiveness untouched.

## 3. Boundaries

Training Solo opt-in Vanguard/Spearman Alpha detachments only; full and representative casualty count. Preserve exact authoritative commands, position/path/trajectory, actual hit and target identity/timing/damage, RNG/state/ownership and shared detachment HP. Keep current grounding, body/separation/friendly weapon and lowered-shaft clearance thresholds (including 0.07/0.15 where applicable), no silent weakening. Maintain existing geometry, weapon sizes, enemy profiles, body sizes, collision and terrain constraints. No new position planner, individual pathfinding, grid change, pursuit, entities, reservation system, network fields, member-by-all-enemies scan, changed other roles/modes, Campaign or production. Reuse CP1 bounded lookups and batching. Don't reopen earlier arrival/formation experiments.

## 4. Budget and verification

**One implementation pass, followed by at most one focused tuning round.** Test the two owner-visible symptoms early at normal zoom and speed, before investing in wider verification. Do not spend hours on a broad investigation, massive paired samples or full legacy suite. Use existing A05/A06 focused harnesses and minimum additions. Existing scripts in A06 evidence (check.py, verify.py, film.py, cost.py, smoke.py, watch.js, contact.py) are starting points; inspect actual source/build instructions. Preserve original fixtures and document any intentionally replaced visual assertion; never weaken authority or safety.

- Both classes direct and close-then-Attack, at least four actual hits where feasible, opening/settled/post-backstep, including previously silent CP2 cases. Record per cue hit/target, armed/started/completed actors, rejection reason, measured contact vs credible shortfall. Compare M01/CP2. No forced three-of-five criterion.
- Both roles readiness entry/exit and hysteresis, lock persistence/change/loss, neutral march, approach and withdrawal, reissue, priority of genuine strike, no actual attack or strike from ready alone. Show the actual visible weapon pose, not only facing metrics.
- Representative casualties, cancellation, variable update intervals, body/grounding/friendly weapon clearance, exact paired authority against chosen baseline and M01 movement. Keep focus narrow.
- Brief bounded performance check: unnecessary allocations, bounded lookup/assignment, draw calls and path request counts. Report actual environment and deferred physical devices/network. 
- Review normal-speed/normal-zoom evidence for silent damage, crowd members standing idle, obviously empty swings and weapon readiness legibility. If meaningful zero-stroke remains after the one permitted tuning round, stop and report; no second round. If movement/authority/safety fails, stop, preserve evidence and do not publish an unsafe candidate as passing.

## 5. Delivery

Provide ONE uniquely named A07 standalone Training Solo HTML, suggested path `artifacts/P-VIS-03-P02-C09-A07/Veilwards_P-VIS-03-P02-C09-A07_Melee_Presentation_Recovery_Solo.html`, if safety and authority permit. Clean source build using existing isolated builders (inspect tools/build_miniature_readiness.py and build_miniature_adaptive.py); do not hand-edit generated HTML. Verify exact source-to-artifact correspondence and downloaded hash. Provide immutable original-repo links to candidate and M01/CP1 references, CP2 comparison evidence, and `evidence/P-VIS-03-P02-C09-A07/README.md` with concise per-cue results, actual readiness/shortfall criterion, remaining zero-stroke reasons, normal-zoom/speed clip, parity/safety/performance, exact baseline/implementation/delivery SHA and full/runtime trees, HTML SHA-256, intentional visual test changes and any tuning. If technically safe but visually unresolved, clearly label unaccepted and report residuals. If hard gate prevents delivery, publish evidence only. Verify remote branch and artifact; no overwrite of existing baselines.

Return for owner playtest; no integration, merge or release. Full Campaign, crowd, actual mobile/desktop and multiplayer qualification deferred, not waived. Stop after this bounded assignment.
