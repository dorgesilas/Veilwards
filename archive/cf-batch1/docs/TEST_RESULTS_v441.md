# v4.41 test results

Command: `node --test --test-reporter=tap tools/regression.test.mjs`.
Environment: Node v24.22.1, Python 3.12.14.

```
1..226
# tests 226
# suites 0
# pass 226
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

Existing 212 tests are retained verbatim. New tests 213–226:

1. Mira: explicit HP/target, owned and offered ranks.
2. Healing target counts separated from damage and primary healing.
3. Lone Damage Training two-stage rounding, current aura, actual hit comparison.
4. Extra Whirlwind current Lone multiplier applied once.
5. Kael potential Lone follow-up matches actual resolution, without a combined total.
6. Inspired current/offered rank, surviving power and no duplicate center hit.
7. Veterancy target count separated from per-target damage.
8. Backup base-damage formula, without invented formation/aura scaling.
9. Wren casualty-adjusted per-target power.
10. Movement/regeneration units and no reapplication of an owned multiplier.
11. Actual mixed reward cards use card rank and appropriate quantity types.
12. Actual acquired ledger uses current rank rather than next-rank preview.
13. Unknown upgrades, absent roster and nonfinite inputs do not invent totals.
14. Description generation is read-only and offers do not grant each other's multipliers.

`python tools/verify.py` additionally checks source/release hashes, syntax, ZIP contents, an exact disposable rebuild and untouched v440 rollback. Verification is repeated after extracting the recovery archive before delivery.

Browser smoke covers both release entry points and controlled reward/ledger DOM fixtures; responsive viewport checks are documented in CHANGELOG_v441.md. An additional mobile-emulation index run passed placement by tap and the same description/width checks. Physical Android and real WebRTC remain unverified, including v440's F3 movement correction.
