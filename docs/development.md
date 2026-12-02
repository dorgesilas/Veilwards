# Development workflow

Use [AGENTS.md](../AGENTS.md) for source boundaries and [current state](current-state.md) for the official baseline. Choose a tier by the effect of the change. Match verification to the affected contracts and record any gap.

## Choose a risk tier

| Tier | Typical work | Default inspection, checks and review |
|---|---|---|
| **1 · Routine** | Balance numbers, an existing upgrade parameter, small text changes | Read the affected source and check names. Run relevant targeted checks. Use a short completion report. Independent verification is outside the routine default. |
| **2 · Local feature** | An upgrade using existing mechanics, local UI, small Training Ground improvement | Check the relevant contract and implementation. Run targeted regression and affected browser checks. Summarize what changed and what ran. Add independent verification when justified by the risk. |
| **3 · System change** | New stage objective, campaign mechanic, significant combat behavior | State scope and acceptance criteria. Cover affected systems and their integration, including broader regression where warranted. Use independent verification when the risk warrants it. |
| **4 · Critical integration and release** | Multiplayer authority, damage architecture, reliability foundations, official promotion | Run full applicable verification, record source provenance and use independent verification where technically justified. Follow [release and recovery](release-and-recovery.md) for promotion and obtain explicit release authorization. |

A parameter that changes a shared combat formula, a change in checkpoint or wire semantics, or a UI change that changes accepted commands merits the tier for that wider effect. Test machine coverage and live or physical acceptance are distinct. Record the scope of each run.

## Assignment and completion

A routine assignment can be one line.

> Tier 1 per [Development workflow](development.md). Change [parameter] from [old] to [new] in [scope]. Preserve [affected behavior]. Accept when [observable result].

For wider work, add the source/base, acceptance criteria and any explicit scope limits. Include the expected integration and independent or physical checks when the risk calls for them.

A routine completion can also be one line.

> [Verdict and change]. [Branch/commit or PR]. [Check command or pattern, outcome/count]. [Gap or follow-up, if any].

For wider work, add affected contracts, evidence links, known limits and relevant source and artifact identities. Use the release record format when preparing an official release.

## Find and run checks

From the repository root, list registered gameplay names without running test callbacks. Generated cases appear with their actual names. Matching uses a case-sensitive JavaScript regular expression. Omit the expression to list all names.

```sh
node tests/test_inventory.mjs --names 'CF Batch1 Backup|Archer Backup|Backup arrow descriptions'
python3 verify.py --test-name-pattern='CF Batch1 Backup|Archer Backup|Backup arrow descriptions'
```

Use the same expression in both commands. Widen or narrow to the affected mechanic, then find the corresponding fixture or assertion by searching a distinctive name fragment in `tests/regression.test.mjs`. `verify.py` builds first and rejects a run with zero gameplay passes.

| Area | Example gameplay name expression |
|---|---|
| Upgrades and rewards | `upgrade eligibility\|remain player-owned\|reward/training listings\|upgrade ranks` |
| Damage and mitigation | `CF3 damage\|CF Batch1 snapshots` |
| Lifecycle and resurrection | `Lifecycle timing\|CF2C resurrection\|RES-01` |
| Hero Focus | `Hero Focus Wide Slash\|Hero Focus.*target\|Focus Pass 03.*target` |
| Movement and pathfinding | `pathfinding\|marching\|spaced Defense` |
| Stage objectives and transition | `critical objective\|ordinary capture objectives\|stage transition` |
| Multiplayer synchronization | `callback.*ack.*snapshot\|snapshots preserve\|Focus guest.*snapshot` |
| Tier 1 Damage Training balance | `Damage Training` |

Use `python3 verify.py` for all current gameplay and benchmark checks and exact Batch 1 comparison. The original `node tests/test_inventory.mjs tests/regression.test.mjs .` invocation still emits JSON names and callback hashes for release accounting. [Historical fixture provenance](../tests/fixtures/README.md)

### Browser and responsive HUD

Current browser suites are in `tests/*.browser.mjs`. Search the named suite for test titles. For example, build and run the roster cases below. Node needs to resolve `playwright-core` and the installed Three.js **0.180.0** package. Set `THREE_BUILD_DIR` to its `build/` directory if Node cannot resolve Three.js. The Chromium default is `/usr/bin/chromium`. Set `CHROMIUM_PATH` for another installation.

```sh
rg -n 'test\(.*(roomy desktop|compact mixed|RC4 roster)' tests/responsive-ui.browser.mjs
python3 build.py
node --test --test-name-pattern='roomy desktop|compact mixed|RC4 roster' tests/responsive-ui.browser.mjs
```

For camera, touch recovery or simulating Guest Room behavior, choose the corresponding responsive case. For Assist, see `tests/rescue-assistance.browser.mjs`. For transport, use the applicable cases in `tests/network-lifecycle.browser.mjs` and `tests/outline-recovery.browser.mjs` and read their setup for the selected mode. Some responsive comparisons need historical builds and evidence directories, declared near the top of the suite. Review the TAP results for selected test names, especially when a fixture enables optional cases. [Official browser selection](https://github.com/dorgesilas/Veilwards/tree/f93c4a6f30a2de87cdc81e26875daedf5bb4df8f/release-delivery/v4.49)
