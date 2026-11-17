# AI handoff — v4.41 F4 descriptions

Start at START_HERE_v441.md. Consult unchanged CODEX_AUDIT_v438.md / AI_HANDOFF_v438.md for baseline architecture, and AI_HANDOFF_v440.md for preserved movement correction. Their version/test-count statements are historical.

## Structured presentation contract (engine section 05 only)

`rewardNumericData(owner,id,options)` is read-only presentation. It returns currentRank, displayed rank/context, effectMetrics and per-unit entries with typed metrics `{label,value,unit}` and explicit conditional notes. It never parses rendered strings, grants ranks, modifies units, resolves attacks or aggregates unlike quantities.

- Default context is `owned`: read current upgradeLevel exactly, ignoring requested preview ranks.
- Offers explicitly use `{context:'offer',rank:offer.level}` from the actual card. Do not silently apply that rank to another offer or to the live state.
- `rewardNumericRows` formats the structured entries; `rewardSummary` builds a concise effect summary and exposes the numeric model. No combined estimated-damage total remains.
- Mira displays HP/target and target count separately. Nominal healing is capped by missing HP and availability; extra targets are not damage.
- Lone Damage Training shows the rank multiplier/additive percentage plus conditional examples (basic, Wide Slash, Whirlwind). It reads current surviving power/stance/aura and reproduces the existing action-rounding THEN final Lone-multiplier rounding, without modifying combat. Other damaging skills also receive training; examples are not a complete move list.
- Extra spin and Kael Lone participant examples include currently OWNED Damage Training, never another offer's proposed rank. Kael values are per potential participant and target-dependent, without a meaningful combined total.
- Inspired uses rank-scaled casualty-adjusted Secondary splash power, excludes a second center hit; Veterancy separates extra-target counts from each Secondary hit's power. Wren uses 70% surviving power. Backup deliberately uses 50% stored base damage, not invented formation/aura scaling.
- Movement descriptions do not reapply an already-owned multiplier. Regeneration uses HP/tick, percent max HP and first-tick timing. Control upgrades use explicit speed multipliers/target limits.
- Unknown effects/ranks and absent eligible rosters provide no invented estimate. Nonfinite metrics format as unavailable, never NaN/Infinity. Numerical damage rows are conditional snapshot potential, not guaranteed HP loss or encounter totals.

No CSS/layout/control redesign: existing card summary, collapsed detail, and acquired-ledger containers are retained. Historical descriptions/design records are not rewritten.

## Tests and scope

226 tests = retained v440 212 plus 14 F4 tests. New tests execute actual data functions, actual reward-card/ledger rendering in a small DOM harness, compare Lone/Kael preview values with real hit resolution, and assert descriptions do not mutate state. Exact effects/rounding remain owned by combat code; UI helpers must mirror approved behavior rather than force combat to match prose.

Only src/engine/05_ui_input_and_screen_flow.part changes. Build/manifest/verify/package tools have v441 output names/counts; documentation adds this entry point/changelog and preserves historical records. v440 rollback is untouched.

Protocol 438, wire 10, app ID v438 and checkpoint schema 2 remain unchanged. **v440 movement correction still requires real WebRTC and physical Android verification. No v441 result should be presented as resolving that gap.**

Before another feature: preserve baseline; trace state ownership/lifetimes, UI/network/checkpoint/Training consumers; add behavior tests; change one domain; run full suite and both builds/verification; inspect diff; state untested conditions. Do not add units, targeting, multiselection or balancing under a maintenance description fix.
