# AI handoff — v4.39 maintenance overlay

Read [START_HERE_v439.md](START_HERE_v439.md) first; then use [AI_HANDOFF_v438.md](AI_HANDOFF_v438.md) for architecture and gameplay invariants. That document is an unchanged historical baseline, not the current build procedure.

## Changes to carry forward

- Clear all in 07b clears `state.pendingSecondaryArrows` before deleting entities/resetting IDs. Clear log still clears only ledger presentation/history; selected ranks persist.
- `change` in 03 and accepted-command validation in 06 each check an explicit three-name formation enum. No coercion of objects/arrays or inherited object-property names.
- 202 tests: original 200 retained (one deterministic RNG fixture correction) plus two appended v439 behavioral tests. The F2 test runs actual `configureActions` callbacks using a mocked room, verifies rejection before dispatch, independently tests the mutator, all valid formations, owner isolation and finite damage. It is not a live transport test.
- Protocol/app ID/wire/checkpoint versions unchanged. No changed numeric combat formulas, controls, visuals, F3 or F4 fixes.
- Current build outputs use v439 filenames. Tools explicitly select TAP, compare rebuilds with source, verify new source/release hashes and the untouched original v438 rollback.
- Audit line numbers refer to original v438; search symbols in current source. Added documentation headers shift historical document line numbers.

## Next developer checklist

Preserve released baseline; state feature scope; trace state owner/lifetime, UI, network, checkpoint and Training consumers; add behavioral coverage; make one small change; test/build/verify both releases; inspect diff; report untested device/network behavior. See START_HERE for commands, packaging, rollback and acceptance limits.

F3 rejected guest-route intent and F4 numeric reward summaries remain known open defects. No additional gameplay change is authorized by this handoff. Do not normalize casualty formulas or add units. Remaining upgrade/node design must come from current confirmed decisions, not old aspirations.

## Pre-existing test fixture correction

The existing checkpoint test at tools/regression.test.mjs near line 2543 assumed its three random reward cards always included Additional Whirlwind Spin, although four Lone upgrades are eligible. A diagnostic run reproduced this old assertion failure (test 163). Its VM-local RNG is now fixed to zero for this one case, preserving every assertion and actual gameplay RNG. This is a correction to one of the original 200 tests, NOT a third new test or gameplay fix. The verifier prints captured test diagnostics on failure and never retries or ignores failures.
