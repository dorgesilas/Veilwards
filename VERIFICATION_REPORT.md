# F-03 systemic timing correction — cf2-batch2f-corrective-03

Baseline: `a362443c269e31483cda7c11c9292fdfd4e4152d` / `cf2-batch2f-corrective-02` (924 checks). Candidate is for independent review only; F-01/F-02 remain preserved.

## Recovered audit and reproduction

The user supplied Independent Corrective Audit II and authorized reconstructing the unavailable chronology.cjs. `evidence/AUDIT_II_USER_SUPPLIED.md` preserves the report; `REPRODUCTION_PROVENANCE.md` distinguishes unavailable original artifacts from the reconstruction. No new independent audit is claimed. The script captures every initial and final squad record, positions, locks, assignments, timers and progress for four production-update runs.

The reconstructed fixture matches the parent report: first resurrection has advanced 7.99/8 through production updates; second DBNO has 35 ms; a single helper is in range of both targets, which cannot help each other. Distant 60 ms lock plus one 50 ms update makes the second target respawn. Distant 20 ms lock, or 20/30 ms updates, leaves 15 ms and progress .00375. All four chronological contract assertions fail on that parent. Corrective-03 completes the first at 10 ms and assists the second for the remaining 40 ms in all variants: DBNO 25 ms, progress .005. Four reconstructed assertions pass.

The separate evidence branch `audit/cf2-corrective-ii-evidence`, commit `a14c840d9177b985d1f47a0b5d44e3b9b86a006a`, publishes the recovered report and reconstructed fixture with parent results. All nine files passed independent Git readback. The original script and original audit TAP remain unavailable and are not mislabeled as recovered.

## Chronological recovery model

Recovery advances to the earliest event: execution unlock, unassisted DBNO expiration, assisted resurrection completion, preexisting ordinary-respawn completion, or the outer update's endpoint. With n helpers, resurrection integrates elapsed time / max(2,10−2n); with no helper, only the DBNO countdown advances. Each actual event can change assignments and rates, so the next event is recalculated. Unrelated unlocks can subdivide arithmetic but cannot delay completion or choose a handoff time.

At each event time the entire simultaneous transition batch settles before helper assignment. DBNO expiration takes precedence over completion/unlock handoffs, including exact ties. Resurrections and existing respawns then complete, releasing helpers and activating recovered armies; only then are assignments and rates reconciled. Valid assignments remain sticky, pending explicit requests retain precedence, and automatic selection remains nearest distance then target ID. Loss of the final helper retains the existing progress-reset rule. Casting, tactical/movement overrides and eligibility exclusions remain enforced.

Production supplies the update's start time without changing the outer timestep, action locks or other simulation phases. Completion uses its actual event time for regeneration's last-combat clock. Newly respawned protection advances only over the post-completion remainder. These are recovery integration changes, not a global simulation redesign. No persistent field or network protocol change is introduced.

## Verification and limits

148 targeted recovery/F-03 checks passed before full-profile work. Candidate preflight passes 940/940: all 924 inherited names plus 16 new checks. Only two inherited callback bodies change, exclusively for recorder provenance; all other inherited assertions, including previous F-03 fixes and F-01/F-02, remain unchanged.

Analytic cases cover the recovered handoff, expiration before/at/after completion, simultaneous completions, subsequent helper reassignment, changed rates, preexisting respawn availability/protection, ordinary and instant locks through inherited cases, and distance/ID priority under reversed traversal.

The deterministic differential check uses eight recorded seeds and 96 scenarios: 576 runs, 480 variant comparisons and 36,450 strict recovery-field comparisons. Variants include 50 ms, 20/30 ms, five 10 ms updates, seeded subdivisions, unrelated 6/20/60 ms locks and equivalent reindexed army layouts without distance ties. Lifecycle/alive state, assignments/pending intent/helper lists/counts, DBNO/progress, existing respawn timers, protection and recovery clocks are compared. Max strict difference is approximately 1.33e-15, below the declared 1e-10 tolerance. Machine-readable seeds, parameters and baseline results are included.

**Preserved limitation:** a DBNO army entering ordinary respawn receives its full archetype countdown and does not tick that timer until the next outer update. The test does not hide this subdivision sensitivity: 510 fresh-timer comparisons observed differences up to 0.04507465581110104 s, within the 50 ms outer-update bound, and 1,787 assertions check the exact per-partition initialization policy. The eligibility/DBNO/progress/lifecycle results must still agree. Existing ordinary respawns are integrated at their actual completion time.

**Scope of equivalence:** relevant state and externally delivered events must match. The differential fixture holds combat, movement, regeneration and new primary actions constant. It does not claim global timestep equivalence when other simulation phases deliver damage, orders, cast-completion callbacks or attacks at different outer-update times. In-progress casts remain excluded until their existing callback completes. Recorder transition timestamps retain inherited outer-clock resolution; they are not claimed as subframe timing measurements. The inherited expedition-grace/LastStand controller still runs in its established outer-update order (lifecycle settlement precedes the grace check). This correction and differential test do not certify subdivision equivalence across expedition-grace activation; the randomized scenarios retain active armies. Live WebRTC, physical Android and GPU performance remain uncertified.

All 17 historical source snapshots/profiles, the F-01/F-02 controller, and root build/verification/package tools are byte-identical. The focused diff contains two runtime modules and necessary recovery clock integration; other source changes are mandatory labels/provenance. Mandatory registered, packaging and clean Recovery Kit results are recorded in DELIVERY_VERIFICATION.json. No Drive upload or v4.47 promotion; stop for independent review.

Final mandatory gate totals: **940/940 candidate checks; 11,926/11,926 across 18 profiles in both registered verification and clean Recovery Kit replay. All 90 artifact hashes match.** Targeted, registered and recovered differential evidence is identical. Kit SHA-256: `e8137c1bc2413fa99a4e0fba0691b7f44f5bbdaf95ae4e849ebe02b45f360cb5`.

Source commit: `59e29738d337ccf129b96e5166c8a8ff9c2590e4`; tag: `candidate/cf2-batch2f-corrective-03`. Independent remote fetch verifies exact parent, profile, receipt and release index. Normal atomic push and committed-export static verification pass; main, v4.46 and all preexisting historical references remain unchanged. Source identity: `86b5abd43d43079a8b852bed5e1a4ac2efb2b1486e0cbd32e96e09e0eddd0e37`.
