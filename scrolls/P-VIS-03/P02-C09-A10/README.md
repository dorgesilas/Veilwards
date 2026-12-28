# VEILWARDS · P-VIS-03 / P02-C09-A10
## Independent guards, steady weapons and organic fighting positions

**Recipient** Codex · Player Visual · isolated Training Solo experiment for owner review

Build and test one candidate in dorgesilas/Veilwards. Read repository AGENTS.md, DEV-EFF-01 and applicable viewer contracts. Use a new experiment branch from **bc7e36c01c62b8513e65952493983b86750db9dd** (A09 review, implementation 97159a1e5f8e25317f68ee3e9fe2f23c08ecbcaf). Read evidence/P-VIS-03-P02-C09-A09/README.md and its turn repro. A09 is diagnostic and failed two blade checks. Preserve it and owner-playtested A08 (f9ddd5695cff601585859fa1b894496b939cdca6). Start from tools/build_miniature_polish.py and trace the composed viewer. Work in source, never patch a delivered HTML. No production, merge, release or changes to earlier builds.

### Establish the failure first

Run A09 at normal RTS zoom and speed in the actual six-dummy layout before changing code. Existing isolated legacy drills miss the first-contact sequence. Make a short repeatable replay per role. Reset, approach the gap between two fresh dummies slightly off centre so one enters detection first, attack that one, switch to the other, then approach the fresh trio without resetting. Mirror approach order. Include a single target control and a crowded turn. Record first approach, first cue, recovery and next cue. Owner video landmarks if available (optional) are ~23 s spears facing one way between two threats, ~38 s uneven trio coverage and ~69–77 s swords splitting attention. A ring alone cannot identify who is committed.

For the affected frames capture member ID, displayed position, distances, nearest/held threat, response pending/started/cancelled, heading, requested and displayed weapon pose, safety clamp and blocking peer, contact goal and actual displacement. Use debug-only traces. Compare identical inputs before/after. Identify the decision that changes each visible symptom. These source observations are leads, not proven causes in the recording. Proceed directly to focused fixes where reproduced. Report any unreproduced symptom honestly and avoid speculative rewrites.

### 1 · First contact must work without a second order

In adaptive/guard.part, watchThreat returns early for a held target inside 1.30 × detection. An early approach lock can therefore survive a much closer flank threat. In simplified_melee/participation.part, playResponse can write the struck enemy to guardTarget on completion. Check effective builder substitutions and update order, including pending responses which never start.

- Use the existing viewer-local 360° nearest observable threat search from each displayed soldier. On first engagement with a new group give free soldiers a bounded opportunity to reconsider their approach lock once nearby threats are present. Test a staggered arrival of the second threat. Prefer an event or existing scan cadence with a meaningful distance advantage. Preserve a valid lock on ties or trivial differences. Keep existing acquisition/retention radii (3/3.9), weapon thresholds and stable single-target behavior. No per-frame global searches, random scanning or forced coverage quotas.
- A real response temporarily owns the required wind-up, stroke and recovery. Preserve personal awareness separately. On release or cancellation resume a valid personal lock or reacquire promptly. Avoid a one-frame turn away between consecutive committed strokes. Guarding never confers another attack, target or damage. Do not reduce participation just to create more guards.
- Prove a free flank member with a clearly nearer eligible second threat can watch it on fresh contact before any switch. Identify actual free windows separately from pending and active strokes. If everyone is committed, say so and test a genuinely free member too. Show no unstable swaps in a near tie.

### 2 · Weapon continuity and safe turns

In polish/pose.part, settleShaft can reduce draw repeatedly by .125 and write back to preparation state. protectBlade can close by repeated .1 increments while reopening each update. Check for repeated close/reopen cycles, yaw changes, cue-angle resets and pose handoffs. Distinguish deliberate thrusts and recovery from involuntary pops.

- Prefer a continuous safe grip or compact pose while crowded. Ease reopening after stable clearance, anticipate a crossing before turning where feasible. Keep the immediate safety fallback. Never smooth through a teammate or delay a real hit. Keep spear ready pulled back horizontally, sword forward draw, pullback, strike and half-raised rest. Preserve A09 flexible visual aim around the target and A08 participation. Exact centre contact is unnecessary.
- Rerun turns.py and inherited swept checks including 40 ms row 5.10 s slot 4 vs 0 and switch 3.54 s slot 3 vs 4. Both endpoints previously passed while intermediate samples failed. Preserve .07 blade and .15 lowered shaft limits and all other existing checks. Show before/after pose reversals outside genuine strokes, worst abrupt change and synchronized normal-speed footage. Never hide a failure by checking endpoints alone.

### 3 · Keep a useful position while remaining free to move

A09 reported identical member base positions to A08 and disabled the optional lateral step. Inspect organicContact, goal assignment, fluidStep and the final pose separately. Determine whether the visible squeeze comes from feet converging, body lean, or weapons aiming at one point. Compare lateral spread across the approach axis, inward travel after viable contact, and repeated goal changes with the root stationary. Fix only the demonstrated source.

Prefer a soldier’s current useful position over a marginal gain toward centre. Preserve organic approach, lateral spacing, natural wrapping where useful and prompt adaptation when a lane closes, the target moves, a casualty opens space or an order changes. Allow bounded existing local adjustment for a real benefit. Keep ground, cohesion, target exclusion, planted strikes, withdrawal, reversal and continuous arrival intact. No fixed slot reset, freeze, forced ring, extra crowd solver, new path requests or blind activation of A09's rejected sidestep. A guard threat alone never pulls a soldier out of formation. If only aim converges, address presentation without changing feet.

### Scope, evidence and delivery

Only local Vanguard and Spearman Alpha presentation in Training Solo, including casualties. Keep M01 movement, authoritative target, range, orders, ownership, RNG, hit timing, damage, events and path requests identical for matched inputs. Preserve 1/2 selection, pinch without accidental orders, six dummies and ridge reset. No other modes, assets, balancing or network changes.

Start with short visual comparisons. Then run applicable standard verification and paired A09 drills at 20/40 ms and irregular timing. Retain the original tests and report any intentional viewer-position differences separately from strict authority parity. Check zero silent hits against the established 74/74 sample, participant distribution, visible full strokes vs compact responses, no invented strokes, no extra clipping, grounding or drift. Include fresh-station drills separately. Verify switches, movement, cancellation, backstep, target death, casualty, ridge and neutral march. Smoke-test controls. Distinguish simulated touch from hardware. Keep tracing out of release builds. Limit to one focused correction pass after initial comparison. If an issue persists, isolate it and document the smallest remaining decision.

Publish isolated source, uniquely named clean offline Solo HTML and concise evidence under artifacts/ and evidence/ using P-VIS-03-P02-C09-A10. Include one normal-speed matched A09/A10 clip showing both classes, the first contact before switching, crowded turns and spacing. Provide exact baseline, source and delivery SHAs, clean build command, hashes matched against downloaded bytes, pinned links, test results and remaining risks. Verify remote branch. If a safety check fails, preserve diagnostic evidence and label the build clearly as failed, never promote it. Stop for owner review.
