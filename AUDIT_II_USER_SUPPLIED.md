# Veilwards Independent Corrective Audit II

**BLOCKED.** The corrective candidate fixes the original single-target F-03 defect. Recovery can still depend on a distant army's execution clock when two armies are downed.

The candidate tag and development branch resolve to `a362443c269e31483cda7c11c9292fdfd4e4152d`. Its parent is `48d66d1a8043c1f1e94d35c427643b274c388466`. The registered source ID is `b917f6acbdb25eb8281df171266b1b9c2b183fbcfe08cff48ba62d38877fa5d5`. [Private delivery](https://github.com/dorgesilas/Veilwards/tree/delivery/cf2-batch2f-corrective-02)

## Remaining blocker

Use a single rescuer within range of two downed armies that are out of range of each other. Let the rescuer advance the first resurrection to 7.99 of the required 8 seconds through production updates. Give the second army 35 ms of DBNO time and place a fourth army outside rescue range of both. Run one 50 ms combat update.

| Distant army's remaining action lock | First army | Second army |
|---|---|---|
| 60 ms | Revived | Enters ordinary respawn |
| 20 ms | Revived | Stays in DBNO with 15 ms left and 0.00375 resurrection progress |

The distant army cannot assist either target. Its 20 ms unlock inserts a global boundary that settles the first resurrection and allows the rescuer to switch targets for the remaining 30 ms. Without that boundary, rescue is assigned only at the start of the 50 ms interval and the second army expires. Two external updates of 20 ms and 30 ms reproduce the second outcome even when the distant lock is 60 ms. The previous corrective commit produces the same result for both distant lock values with one 50 ms update. This distinguishes the newly introduced distant-lock dependency from the existing outer-update sensitivity.

Resolve the handoff from completed resurrection consistently with DBNO expiry, so unrelated execution locks cannot influence another army's recovery mode. Add a regression covering both distant lock values and equivalent update subdivisions. Keep the established initialization rule for fresh ordinary-respawn countdowns. [Lifecycle source](https://github.com/dorgesilas/Veilwards/blob/a362443c269e31483cda7c11c9292fdfd4e4152d/versions/cf2-batch2f-corrective-02/src/engine/03a_combat_effects_and_upgrade_registry.part#L699) · [Reproduction script](evidence/chronology.cjs) · [TAP](evidence/chronology.tap)

## Verified scope

- All 21 checks from the previous independent follow-up now pass. In the original 20 ms DBNO, 40 ms lock and 50 ms update case, the target entered respawn with zero resurrection progress for ordinary and instant active actions under automatic and explicit assistance. Earlier unlocks earned only eligible time and endpoint-only unlocks earned zero.
- Eight additional checks passed across those four combinations. Exact ties went to DBNO expiration. Three helpers with staggered unlocks produced the expected normalized progress and identical results under a single update and two different subdivisions for one downed army. The two-target checks above expose one remaining defect.
- F-01 and F-02 pass their original independent probes. The stage/checkpoint controller is byte-identical to the prior corrective commit. The gameplay diff is confined to action unlock and rescue accounting. The other source edits update labels and recorder provenance.
- All 878 inherited test names remain. The 46 additions exercise the F-03 boundaries. Of three adapted callbacks, two only update recorder provenance. The third now asserts zero progress at the endpoint unlock and exactly 25 ms worth of single-helper progress during the next 25 ms. The fixed-target partition tests preserve the declared fresh-respawn countdown behavior but do not cover a rescuer switching between targets after completion.
- Static verification and the clean-export candidate build and suite passed with 924/924. All 73 delivery checksums and the Recovery Kit CRC passed. Release and recovery receipts matched source identity, test counts and hashes for 10,986 checks across 17 profiles. All 85 registered artifacts matched the Git export and kit. This audit reused the substantiated all-profile execution evidence.
- Live WebRTC and physical Android acceptance are still outstanding.

[Previous probes replayed on this candidate](evidence/independent-replay.tap) · [Independent delivery validation](evidence/delivery-verification.log)
