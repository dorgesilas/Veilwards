# Corrective-04 final delivery verification

Primary timing candidate `cf2-batch2f-corrective-04`; final review target `cf2-batch2f-corrective-04-delivery-01` (one-line HUD repair). Exact parent: `59e29738d337ccf129b96e5166c8a8ff9c2590e4`, inherited 940 checks.

## Reproduction before implementation

`evidence/grace-reproduction.cjs` runs actual parent callbacks. The only army is put into ordinary respawn at 5.020 s while party grace ends at 5.000 s. Production updates advance to 4.980 s, then run one 50 ms or two 25 ms updates with available/spent charges. Full initial/final army and recovery records are saved.

On the exact parent, both single updates incorrectly cancel grace and revive the army at simulation time 5.030. Split updates select Last Stand/failure, but late at 5.005, leaving 15 ms respawn and (with charge) 4.975 s pause. Two reported phase assertions and all four exact-clock assertions fail: parent TAP has 2 pass / 6 fail.

Corrective-04 gives both subdivisions the same outcome: activation/failure at simulation time 5.000, no army return, 20 ms respawn left and (with charge) 4.970 s pause after the full 50 ms real interval. Corrected reproduction TAP passes 8/8. Expected/observed JSON, runnable script and assertions are included; no separate independent audit is claimed.

## Implementation and review

Party grace is now a deadline in the corrective-03 army event loop. Army transitions at a shared endpoint settle before grace is decided. The outer recovery coordinator stops ordinary simulation at a real pause/failure boundary, consumes unscaled pause time and resumes only the post-restoration remainder. A shared per-outer-update respawn set preserves the approved fresh-countdown initialization policy. It does not globally reduce timesteps or rewrite combat phases. The concise normative contract is LIFECYCLE_TIMING_CONTRACT.md; the two-runtime-module diff is LIFECYCLE_FOCUSED_SOURCE.diff.

The chronological review covered lock expiry, DBNO expiry, helper eligibility/rates/handoffs, resurrection and ordinary respawn, grace initiation/cancellation/expiry, Last Stand activation/completion and terminal failure. No new gameplay tie was needed. Existing empty campaign/Training behavior is retained. Resurrection as the first fully inactive-party return is unreachable: it already requires an active helper. A reachable ordinary-respawn → grace cancellation → resurrection handoff is tested.

193 targeted recovery/lifecycle checks passed before full-profile verification. Full candidate preflight passes 985/985. All 940 inherited names are retained; 45 additions cover the new contract. Only two inherited callback bodies change, for mandatory recorder build/parent provenance. No gameplay assertion adaptation or weakening was needed.

Targeted coverage includes before/tied/after respawns under both charge states, simultaneous army/DBNO/grace ties, staggered recoveries, final defeat through actual enemy update, pause/failure suppression, pause restoration at three speeds with manual pause, known/actual objective failure, active-grace checkpoint restoration and recorder on/off equality. Existing F-03 handoff/lock tests, casualty/healing, host/guest, cadence and checkpoint checks remain passing. F-01/F-02 controller and root toolkit are unchanged.

## Differential evidence and limits

Both bounded, deterministic harnesses pass. The retained corrective-03 harness runs 96 scenarios / 576 runs / 480 comparisons; max strict error is about 1.33e-15. The extended party harness adds 96 scenarios / 576 runs / 480 comparisons with inactive parties, grace, spent/available charges, Last Stand, terminal failure, checkpoints, reversed traversal, speed and pause. It compares global phase, charge/activation, simulation/grace/pause clocks, HP/lifecycle, helper assignments/progress, timers, cooldown and cadence fields. Max strict error is about 2.84e-14 at a declared 1e-10 tolerance. Seeds, partitions, parameters and baseline results are published.

Fresh-respawn quantization remains deliberately non-invariant under externally subdivided updates. The party harness makes 554 exact per-step initialization assertions; 210 fresh-timer comparisons have max difference 0.08118444242862388 simulation seconds within a 50 ms real interval at up to 2× speed. The retained harness separately checks its original policy. These differences are explicitly recorded, not normalized away without an oracle.

Other world events must be delivered equivalently for recovery comparisons. Differential fixtures hold ordinary combat/movement inputs constant; targeted tests separately exercise actual enemy transitions. Existing combat/cast callback ordering and diagnostic timestamp resolution are preserved; full-world timestep equivalence is not claimed. Physical Android, live WebRTC and GPU performance are not newly certified. These are verification boundaries, not newly selected gameplay rules.

Mandatory registered, packaging, clean Recovery Kit and remote Git results are in DELIVERY_VERIFICATION.json and GIT_DELIVERY.json. Standard builds, Kit and SHA256 checksums accompany the evidence. Main, v4.46 and historical candidates remain preserved. No Drive upload or promotion. Stop for independent audit.

Final mandatory totals: **985/985 candidate checks; 12,911/12,911 across 19 profiles in both registered verification and clean Recovery Kit replay. All 95 artifact hashes match.** Both targeted/registered/recovered differential summaries agree. Kit SHA-256: `ccf4795efcbae0992962741916b7d4e1beda2bf1779c6d40df1165379308e837`.

Primary timing source commit: `75b4a764167d9c67b4bd4d2e856ca91b937fea49`; tag: `candidate/cf2-batch2f-corrective-04`. Independent remote fetch verifies exact parent, registered profile, receipt and release index. Normal atomic push and committed-export static verification pass. Main, v4.46 and all preexisting historical references remain unchanged. Source identity: `e6e0fe17890c947b93d7b07f05f62e38a5628569f6356772996f741ba72b7a43`.

## Immutable delivery follow-up

Final review after publishing corrective-04 found a HUD refresh omission in its new pause path. The clock remained correct but the displayed countdown could stay at 5s. Published source tag/commit `candidate/cf2-batch2f-corrective-04` / `75b4a764167d9c67b4bd4d2e856ca91b937fea49` are preserved. Final playable delivery uses the distinct child `cf2-batch2f-corrective-04-delivery-01`, restoring the existing dirty/HUD flag in one production line. No timing rule changes. One new actual production HUD-throttle regression verifies visible 5s → 4s after 1.1 seconds while simulation time stays frozen and pause remaining is 3.9s. HUD_DELIVERY_FIX.diff and before/after probe records are included. Its 194 targeted checks pass; all 985 inherited names remain and only the two mandatory provenance callbacks adapt.

Final mandatory totals: **986/986 candidate checks; 13,897/13,897 across 20 profiles in both registered verification and clean Recovery Kit replay. All 100 artifact hashes match.** Both targeted/registered/recovered differential summaries agree. Kit SHA-256: `dd1a4cd243862d7ecb464a7290f5317cd93feaad209c8b08e2ecbd74ca8c859d`.

Source commit: `6b313c7ff87f0867123d525e7c6aa73b90e06a38`; tag: `candidate/cf2-batch2f-corrective-04-delivery-01`. Independent remote fetch verifies exact parent, registered profile, receipt and release index. Normal atomic push and committed-export static verification pass. Main, v4.46 and all preexisting historical references remain unchanged. Source identity: `b25405593b276f4a67f1cd16c6610ca4fae2c718864a0ba6a0a5ed702cdd7f3d`.
