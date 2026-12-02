# Working in Veilwards

Start with the assigned branch and source revision. Use [current state](docs/current-state.md) for the latest official baseline and its open acceptance items. Make implementation changes on a development branch. Integration into production and numbered releases require explicit release authorization.

## Find the smallest relevant surface

- Edit runtime code in `src/`. The [source map](docs/architecture.md) points to systems and entry functions. `build.py` defines the order of the 17 JavaScript engine parts. They share one lexical scope, so check call sites when changing a shared function or constant. The template, styles and peer transport are also under `src/`.
- Start gameplay rule lookups in the [contract map](docs/contracts/README.md). Follow the row for the affected rule and check any listed later corrections. Keep historical decisions as provenance. Raise material ambiguity between applicable decisions before changing the disputed behavior.
- Use `rg -n 'symbol' src` or limit the query to the mapped part. For test names, use `node tests/test_inventory.mjs --names 'REGEX'`. The [test discovery guide](docs/development.md#find-and-run-checks) has patterns for the main systems.
- Scope routine searches to editable source and named current test files. `tests/regression.test.mjs` is the current gameplay harness. `tests/benchmark.test.mjs` and `tests/*.browser.mjs` are current specialized suites. Avoid broad reads of the harness, generated `dist/`, old engines in `tests/fixtures/`, release evidence, Recovery Kit exports and archived decision branches. The [fixture notes](tests/fixtures/README.md) and [release index](docs/release-index.md) identify those materials when a task needs them.

## Choose verification by risk

Use the [four development tiers](docs/development.md#choose-a-risk-tier) and their [short assignment and report formats](docs/development.md#assignment-and-completion). Routine balance, parameter and text adjustments call for narrow reads and targeted checks. Local features add relevant contract checks and browser coverage for UI or input. System changes need scoped acceptance criteria and integration coverage. Critical authority, damage, reliability and release work needs full applicable verification, provenance and independent verification when justified. Escalate coverage if the actual change crosses a wider boundary.

Run `python3 build.py` to generate the Solo HTML and Multiplayer ZIP. Run `python3 verify.py --test-name-pattern='REGEX'` for matching gameplay tests, or `python3 verify.py` for all gameplay and benchmark checks and the exact Batch 1 numerical comparison. Both verification modes build first. Browser checks run separately against the current build. Use the [release and recovery guide](docs/release-and-recovery.md) when working on a milestone, reproducing a previous release or preparing authorized promotion.

## Preserve established behavior

Solo and the host own simulation and acceptance of gameplay commands. Guests send intent and predict presentation. Keep local selection, control groups, and camera state within their existing ownership boundary. Check compatibility when touching wire fields, checkpoint data or per-peer and room lifecycle. Keep existing IDs and legacy restore coverage unless the assignment explicitly changes that contract.

Preserve current regression checks, historical fixtures, numerical precision and deterministic build and Recovery Kit behavior. Edit source inputs and build tooling when the assignment calls for them. Treat generated playables, release receipts and Recovery Kits as build or verification artifacts. Report what actually ran, any verification gap, and the identities relevant to review.
