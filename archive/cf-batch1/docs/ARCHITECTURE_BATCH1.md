# Architecture changes — Combat Foundations Batch1

The original ten-part concatenation and host authority remain. Function names are stable navigation points; actual edits are in SOURCE_DIFF_BATCH1.patch and MODIFIED_SOURCE_BATCH1.json.

| Source | Changed responsibility | Protected boundary |
|---|---|---|
| 02 | COMBAT_ATK_PROFILE, fractional offensive promotion multiplier | Entire part unchanged after removing the profile and reversing the one offensive multiplication edit; controls/roster/data/HP protected. |
| 03 | evaluateCombinedATK -> evaluateUnitCombinedATK -> currentCombinedATK; contribution/capability; captureOffense; existing basic/Wren/Backup/Kael/Lone/fixed-skill callers | Pathfinding/physics/AI, actual windup scheduler, reach/coordination discovery, manual targeting/tactical movement, enemy stats and encounter ending unchanged. |
| 03a | Attach action.offense before attack effects, resolve committed multiplier once; Inspired/Veterancy parent power | Existing ledger taxonomy/recursion, HP/model loss/healing, upgrade IDs/ranks, regeneration and Kael impact activation unchanged. |
| 05 | Pure precise rewardNumericData and Backup description | Selection/card order/input/command dispatch and actual reward/acquired/shop flows unchanged. |
| 07b | Fractional offensive tier setup | All other Training placement/heal/reset/log behavior unchanged. |
| 08/template/build | Candidate labels and candidate artifact names/date | No frame-loop/renderer/CSS/protocol changes. |

Data flow: authoritative attack release -> frozen numeric offense -> beginCombatAction ledger/counters/effects -> committed nominal amount -> existing target validation and impact-time defenses -> fractional HP subtraction -> existing sequential damage effects. Same-actor effects explicitly share committed offense; independent Kael participants capture their own. Lone casts capture at first swing, not input time, and carry one snapshot through their extra spin.

No state-field/wire/checkpoint schema was added. Generic effective modifiers are optional calculation inputs only; all current callers default 0 until approved owner-wide progression integration. No per-model actions, duplicated registry or persistent cache was created. No viewer-local organization is read for eligibility or mathematical results. Mutable units remain authoritative shared HP + model count; their old HP thresholds remain until Batch2.

Current skill fixed values, cooldowns, effect coefficients, targets and trigger classifications remain. Target-defense code still evaluates live at the existing impact path. Broad DR/upgrades, healing conversion and lifecycle remain later batches. Read AI_HANDOFF_BATCH1 for exact input and lifecycle contracts.
