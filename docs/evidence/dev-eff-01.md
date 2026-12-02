# DEV-EFF-01 evidence

## Official baseline

The remote production branch and the peeled annotated `v4.49` tag both resolve to `1a921831b31d97bab57a8a6459e53b3774729487`. The full tree is `2a583ec6e3285426a530a283f4493f0ec7115161` and `src` is `72e352cbc9f214195e45dc382571d07774e8779e`. The dedicated branch starts at that revision. The release receipt records 1,111 gameplay checks, 31 benchmarks, exact Batch 1, 16 selected browser contracts plus 23 responsive cases, and five byte-identical rebuilt distribution files. [Immutable release receipt](https://github.com/dorgesilas/Veilwards/blob/f93c4a6f30a2de87cdc81e26875daedf5bb4df8f/release-delivery/v4.49/RELEASE-VERIFICATION.md)

| RC6 finding | Official v4.49 observation |
|---|---|
| Concatenated engine | 17 parts, one lexical scope, 11,525 newline-terminated lines and 651,176 bytes |
| Regression and historical volume | 8,161 lines and 619,179 bytes in the gameplay harness. The 25 tracked fixture files total 1,371,411 bytes, including comparison and appearance data. |
| Navigation | No root `AGENTS.md` or function-level index. The map omitted part 03b. The current-state handoff named v4.48. |
| Contract overlap | Versioned wording, release status, historical tool paths and unresolved design were interleaved. |
| Long source lines | 58 engine lines exceeded 300 bytes, 18 in the UI part. The longest was 1,176 bytes. |
| Existing infrastructure | Targeted verification, callback inventory, deterministic builds and Recovery Kit packaging were available. |

## Navigation replay

A single operator ran scripted shell traces in the pinned baseline and the improved checkout. Each trace sought the implementation, applicable rule and test entry point needed to answer the same read-only assignment. Both traces used scoped searches or source windows, with the improved trace following the new maps. The named test inventory queried actual registered test names. There was no agent token telemetry. UTF-8 stdout bytes and lines are proxies for material presented during navigation. They include file names and search prefixes and exclude shell input, hidden I/O, caching, reasoning, generation and billing. File counts are distinct paths presented or explicitly read **per task**, including name-only results. Search counts include `rg`, file listing and test inventory queries. Reads count toward operations.

| Assignment | Paths before → after | Operations before → after | Searches before → after | Output bytes before → after | Output lines before → after | Source output bytes before → after |
|---|---:|---:|---:|---:|---:|---:|
| Archer Backup | 10 → 5 | 7 → 5 | 5 → 2 | 6,423 → 3,813 | 85 → 63 | 3,702 → 1,715 |
| New General Upgrade | 11 → 8 | 6 → 6 | 4 → 3 | 12,765 → 8,909 | 138 → 106 | 8,227 → 3,735 |
| Hero Focus targeting | 19 → 6 | 6 → 6 | 3 → 3 | 14,559 → 8,361 | 162 → 96 | 4,911 → 2,784 |
| Responsive HUD | 41 → 8 | 5 → 7 | 4 → 4 | 14,003 → 3,463 | 154 → 31 | 7,330 → 327 |
| Small balance verification | 5 → 2 | 5 → 2 | 2 → 1 | 7,605 → 2,978 | 104 → 26 | 0 → 0 |
| **Sum** | **86 → 29** | **29 → 26** | **18 → 13** | **55,355 → 27,524** | **643 → 322** | **24,170 → 8,561** |

The trace emitted 50.3% fewer bytes and 27.8% fewer searches. Charging the 3,747-byte `AGENTS.md` once for the five tasks gives **43.5%** fewer bytes overall. Charging it to each task gives **16.4%** fewer bytes. Across the five tasks there were 61 unique paths before and 18 after, plus the shared entry file. Output fell even though the responsive trace used two additional narrow operations. Different first searches, independent agents, or a full close read of the optional maps can change these estimates. These measurements describe a same-operator replay and expose the startup overhead. They do not measure agent reasoning, tokens or subscription savings.

### What each replay found

- **Archer Backup.** The initial scan surfaced older “50% of regiment damage” wording and two preservation-only records. The map led to Batch 1's explicit combined detachment ATK rule and retained the older targeting and cadence provenance. The path leads through `phase2UpdateBackupArcher`, `currentCombinedATK`, `beginCombatAction` and the impact resolver. The inventory emitted 10 relevant names, including all five generated survivor-count cases, without expanding their test bodies.
- **General Upgrade.** The search first returned unrelated version and change-history references. The mapped path identifies registry and eligibility, the existing combat hook or modifier, reward descriptors, Training labels and the live stage claim flow. The v4.38 example covers player ownership, ranks and presentation across modes. Five matching names covered eligibility, persistence, ownership and reward or Training presentation. One legacy implementation comment over the offer functions describes a pre-integration state. The live callers in part 07 establish the shipped path.
- **Hero Focus.** The source map now points to `acquireFocusTarget`, `acquireFocusSlash` and `wideSlashSweepCells`. The contract row points to current keyboard and touch rules, authority boundaries and v4.49 corrections. The replay surfaced five gameplay names and the desktop explicit-click and pinch browser cases. The old broad search also surfaced release summaries and pre-v4.49 handoffs.
- **Responsive HUD.** The route goes straight to template, CSS, the mapped UI and canvas functions, and three roster cases in the current responsive suite. The initial inventory listed unrelated harnesses and much of the engine. The v4.49 behavior section provides the responsive and orientation constraints.
- **Balance verification.** The workflow gives a Tier 1 default and the exact targeted invocation. Three `Damage Training` names surfaced. The initial trace opened a versioned upgrade QA command, the verifier implementation and a release procedure to determine which step applied.

### Assignment and report size example

This constructed Tier 1 example holds the fictional balance task and results constant. It compares repeating the routine procedure and verbose result narration with the reusable formats. Counts are whitespace-delimited words, including command arguments and the reference.

| Text | Inline procedure or verbose report | Repository procedure or short report |
|---|---|---|
| Assignment | 61 words. “Change Lone Hero Damage Training from 10% to 8% damage per rank. Preserve its five-rank cap and single application per hit. Accept when the five-rank bonus is 40%. Locate the modifier and related tests in the current checkout. Inspect only relevant code, run the affected targeted gameplay checks, and report changes and results briefly. Independent verification is outside this routine scope.” | 30 words. “Tier 1 per docs/development.md. Change Lone Hero Damage Training from 10% to 8% per rank. Preserve its five-rank cap and single application per hit. Accept when five ranks add 40%.” |
| Completion | 62 words. “Verdict PASS. Lone Hero Damage Training now grants 8% per rank and 40% at rank five. The five-rank cap and single application per hit were verified. The implementation is on dev/sample at commit abc1234. I ran python3 verify.py --test-name-pattern='Damage Training' from the repository root. All three selected gameplay tests passed. Independent verification was outside the routine scope. No remaining issues were identified.” | 25 words. “PASS. Damage Training 8% per rank, 40% at rank five. Cap and single application preserved. dev/sample @ abc1234. verify.py / Damage Training — 3 passed.” |

### Reproduce the navigation traces

Run the before blocks at official v4.49 and the after blocks at the DEV-EFF-01 changes. The line windows reproduce this snapshot's measurements. For later revisions use the documented symbols and headings.

<details>
<summary>Backup Archer</summary>

```sh
# Before
rg -l -i 'backup archer|archer backup' docs
rg -n -i 'backup archer|archer backup|regiment-archer-backup' src/engine
rg -n -i 'backup archer|archer backup|backup:' docs/contracts
rg -n -i 'backup archer|archer backup|backup:' tests/regression.test.mjs
rg -n '^function (currentCombinedATK|evaluateUnitCombinedATK|captureOffense|resolveCombatEnemyHit)' src/engine
sed -n '548,564p;642,656p' src/engine/03_pathfinding_ai_and_combat.part
sed -n '403,421p' docs/contracts/COMBAT_FOUNDATIONS_BATCH1_AUTHORIZATION.md

# After
sed -n '29p' docs/architecture.md
rg '^\| Combined ATK' docs/contracts/README.md
sed -n '548,564p;642,656p' src/engine/03_pathfinding_ai_and_combat.part
sed -n '403,421p' docs/contracts/COMBAT_FOUNDATIONS_BATCH1_AUTHORIZATION.md
node tests/test_inventory.mjs --names 'CF Batch1 Backup|Archer Backup|Backup arrow descriptions'

```

</details>

<details>
<summary>General Upgrade</summary>

```sh
# Before
rg -l -i 'general upgrade' docs
rg -n '^(function .*Upgrade|registerUpgradeDefinition)' src/engine
rg -n 'regiment-veterancy-training' src/engine
rg -n -i '^test.*(upgrade eligibility|remain player-owned|reward/training listings|upgrade ranks)' tests/regression.test.mjs
sed -n '269,301p;319,346p' src/engine/03a_combat_effects_and_upgrade_registry.part
sed -n '22,52p' docs/contracts/PHASE2_GENERAL_UPGRADES_v438.md

# After
sed -n '30p' docs/architecture.md
rg '^\| General Upgrades' docs/contracts/README.md
rg -no '^(registerUpgradeDefinition.*regiment-veterancy-training|const (REWARD_INFO|PHASE2_TRAINING_LABELS)|function (openEncounterUpgradeRewards|claimEncounterReward|eligibleForUpgrade|gainGeneralUpgrade))' src/engine
sed -n '269,301p;319,346p' src/engine/03a_combat_effects_and_upgrade_registry.part
sed -n '22,52p' docs/contracts/PHASE2_GENERAL_UPGRADES_v438.md
node tests/test_inventory.mjs --names 'upgrade eligibility|remain player-owned|reward/training listings|upgrade ranks'

```

</details>

<details>
<summary>Hero Focus</summary>

```sh
# Before
cat docs/architecture.md
rg -l -i 'hero focus|wide slash' docs
rg -n '^function .*(Focus.*(Attack|Target|Slash)|wideSlashSweepCells)' src/engine
rg -n -i '^test.*(wide slash|(hero focus|c04|focus pass).*(target|acquisit))' tests/regression.test.mjs tests/responsive-ui.browser.mjs
sed -n '212,227p;238,261p;315,331p' src/engine/03b_hero_focus.part
cat docs/hero-focus-controls.md

# After
sed -n '13p;31p' docs/architecture.md
rg '^\| Hero Focus and responsive HUD' docs/contracts/README.md
sed -n '212,227p;238,261p;315,331p' src/engine/03b_hero_focus.part
cat docs/hero-focus-controls.md
node tests/test_inventory.mjs --names 'Hero Focus Wide Slash|Hero Focus.*target|Focus Pass 03.*target'
rg -n '^test.*(C04 desktop body click|RC4 pinch)' tests/responsive-ui.browser.mjs

```

</details>

<details>
<summary>Responsive HUD</summary>

```sh
# Before
rg --files src tests -g '!fixtures/**' -g '!**/fixtures/**'
rg -n 'hudLayout|hudRoster' src/index.template.html src/styles.css
rg -n '^function (syncHUD|updateCards|syncMobileOrientation|resize)' src/engine
rg -n '^[[:space:]]*(for.*)?test\(' tests/responsive-ui.browser.mjs
sed -n '15,21p' docs/v4.49-release.md

# After
sed -n '32p' docs/architecture.md
sed -n '54,62p' docs/development.md
rg -no 'hudLayout|hudRoster' src/index.template.html
rg -no '^\.hudLayout|^\.hudRoster' src/styles.css -m 5
rg -no '^function (updateCards|syncMobileOrientation|resize)' src/engine/04_world_camera_and_rendering.part src/engine/05_ui_input_and_screen_flow.part
rg -n 'test\(.*(roomy desktop|compact mixed|RC4 roster)' tests/responsive-ui.browser.mjs
sed -n '15,21p' docs/v4.49-release.md

```

</details>

<details>
<summary>Balance verification</summary>

```sh
# Before
cat README.md
rg -n -i '(verification|build|reward|balance)' docs/contracts/PHASE2_GENERAL_UPGRADES_v438.md
cat verify.py
sed -n '1,16p' docs/release-and-recovery.md
rg -n '^test.*Damage Training' tests/regression.test.mjs

# After
sed -n '5,14p;30,39p;50,52p' docs/development.md
node tests/test_inventory.mjs --names 'Damage Training'

```

</details>

## Remaining maintenance

Update the existing source-map seed when a system entry point moves and the contract-map row when an approved decision changes. The maps store no line numbers and scoped `rg` resolves names and callers on demand. The test inventory depends on the same harness registration setup as the existing release tool. Keep that binding in sync if the harness changes its load-time dependencies.

The largest source part is UI/input at 96,689 bytes. The five traces reached the required code by symbol and source windows. Long lines inflate whole-line snippets, especially in CSS and UI. Use `rg -no` for location-only results. The replay provides no basis for broad formatting or file separation. A targeted runtime readability change would require a separate assignment and evidence from the affected work.

## Verification

- **Full verification.** The pinned baseline and the implementation checkout each passed 1,111 gameplay checks, 31 benchmark checks and the exact Batch 1 comparison with Python 3.12.14, zlib 1.3.2 and Node 24.22.3.
- **Discovery and targeted verification.** All 1,111 names matched the legacy JSON inventory in registration order. The legacy JSON, including every callback hash, was byte-identical to the v4.49 inventory. SHA-256 `7cb5fbc4dd1a66606dddb429decd4b2811f12e97058c94b4ec115000f0857806`. The documented Archer Backup targeted command passed 10 checks. All eight gameplay table queries returned names, and the 130 distinct matches passed in the full run. Invalid and empty-match expressions failed clearly. Local navigation links, heading anchors, all 17 mapped engine parts and listed part symbols resolved.
- **Browser replay.** Chromium 156 with local Three.js 0.180.0 and software WebGL replayed the 16 selected contracts with zero failures or skips. The 23-case responsive run passed 22 cases, including the six first-tap exits and three documented roster cases. The Guest rotation case timed out after 3 seconds waiting for the host to receive the held attack before rotation. It passed in isolation against the official distribution with the same test and timeout. The browser checks cover emulation and local fixtures. [Exact case lists in the official TAP files](https://github.com/dorgesilas/Veilwards/tree/f93c4a6f30a2de87cdc81e26875daedf5bb4df8f/release-delivery/v4.49)
- **Source and fixtures.** The working diff contains no changes to `src/`, `tests/fixtures/`, the regression or benchmark suites, the numerical comparison, build scripts or packaging code. The fixture tree object is `eb1df23e44992a621899fd4e4f95287cbc74f950`.
- **Distribution and recovery.** All five official files matched the immutable manifest. The official Kit passed its internal manifest before and after a replay using its `SOURCE_COMMIT.txt`, reconstructing all five files byte-for-byte. The implementation build matched official `index.html` and `p2p_transport.mjs` byte-for-byte. The Solo and module outputs matched after normalizing just the `BENCHMARK_BUILD` provenance declaration. The Multiplayer ZIP retains identical entry order, timestamps, permissions, flags and compression, and its members match the standalone files. Its packed bytes reflect the provenance in the engine module. [Recovery reproduction](../release-and-recovery.md#release-verification)
