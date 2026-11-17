# Test results — Combat Foundations Batch1 candidate

## Automated results

Original baseline verifier re-run in this task:403/403, zero fail/skip/cancel, exact rebuild/hashes/rollback checks passed (BASELINE_VERIFICATION_BATCH1.log). Original archive SHA25649c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3.

Candidate: **447/447 passed**, zero failures/skips/cancellations,44 new plus403 retained. Thirteen retained callbacks were adapted only for approved fractional/casualty/Backup expectations. All390 other retained callback registrations/bodies remain exact; source-preservation verification independently protects controls, movement, HP, networking and skills. UPDATED_EXISTING_TESTS_BATCH1.json names exact indices and before/after labels. Full TAP: REGRESSION_BATCH1.tap. Candidate test duration is recorded in the TAP; this is test-run timing, not game performance.

New 44 cases cover all six Regiment counts and five Warband soldier counts; Lone independence;42/96; flat/percentage/hero-targeted inputs; fractional damage and HP subtraction; zero-model prevention before ledger/counters; one consolidated ordinary attack; Backup1–5 and0; offense capture before attack effects; changed casualties/stats/formations/auras/upgrades after commitment; actual delayed support arrows including dead shooter/target; Lone windup/bonus reuse; Wren multi-target; Inspired/Veterancy nonrecursive children; live target stance/Knight defenses; participant-owned Kael power; nonzero healer support ATK without offense; actual shop/Training tier precision; fixed skill coefficients/cooldowns; all-owner host updates; actual host/guest command/state callbacks; preview purity/current-versus-offered ranks; invalid values; actual Training Reset/Clear All and checkpoint exclusion of transient casts/offense. Retained controls/selection/tactical/guest reconstruction tests all pass.

Initial migrated suite failures were investigated:13 superseded numeric expectations; one unbuilt dist fixture resolved by building; and one nonfinite-preview regression fixed in production, retaining the original unavailable-preview test. The first new-test run had one incorrect test assumption about Champion Whirl's cooldown; actual existing15s cooldown was checked and preserved. No production cooldown change, test skip or unrelated assertion removal occurred.

## Numerical comparisons

Actual baseline/candidate callbacks reproduce all seven required values; NUMERICAL_REPORT_BATCH1.md and raw JSON include conditions, exact raw values and reproducible command. Float comparison tolerance1e-9 handles binary64 tails and HP subtraction, not whole-number rounding. No authoritative toFixed/rounding was introduced.

## Browser results

**Four of four cases passed** with zero uncaught page errors: candidate Solo and Multiplayer each on desktop1280×800 and touch-emulated844×390/390×844. The preserved controls checks cover native selection/checkboxes, hidden Group8 creation, Set/Add/recall, insertion [Kael1,Bran2], stable order, unavailable membership/revival, four Regiment cards/four capacity/eight independent numbers, Defense one-shot reset and unobstructed group/picker/camera/tactical controls in both orientations. Each case additionally observed actual hero-only Wren Main damage16.8 through authoritative update and damage ledger. BROWSER_SMOKE_BATCH1.log contains all four outputs. Actual desktop/touch screenshots are in reference/batch1. Test runtime: Node24.22.1, Playwright1.62.1, Chromium156.0.8078.79, Python3.12.14.

The test uses actual rendered Solo and unpacked Multiplayer builds with native mouse/touch taps and obstruction assertions. Select options use Playwright selectOption (real input/change callbacks); placement and group/Apply/card/battlefield actions use native input. Controlled Training fixtures explicitly pause the simulation, adjust model count/death state, and create a finite dummy to observe actual Wren ordinary damage16.8 through update/ledger. Physical dropdown/device behavior is not certified. Shadows are switched off via the existing diagnostic option for software rendering only. Pinned Three.js is obtained by TLS-verified curl and routed byte-for-byte to work around cloud browser CA trust. No shipped dependencies or rendering settings changed. Screenshots under reference/batch1 are actual candidate renders.

## Candidate verification

The bounded candidate verifier passed 447/447 and: exact disposable rebuild of five outputs, Multiplayer ZIP root/byte parity, actual-source numerical comparison, original baseline archive/release/manifest parity, source/document hashes and explicit source preservation checks. The complete ZIP passed CRC validation and the same verifier from a fresh extracted kit. Final packaging after this evidence is also extracted and verified before upload. RELEASE_VERIFICATION_BATCH1.log records the checks. Baseline403 plus current 447 cases are distinct runs; only44 are new coverage.

## Verification limits

No physical Android, actual live WebRTC, mixed-version, actual Firefox/Windows/macOS, real-device GPU or sustained game-performance benchmark. Host/guest callback tests and touch emulation do not close these gaps. v4.40's F3 correction still needs Android/WebRTC verification. No gains in FPS or simulation speed are claimed. Known deferred mechanics and the pre-existing healer-only coordination-readiness observation are in KNOWN_LIMITATIONS_BATCH1.md.
