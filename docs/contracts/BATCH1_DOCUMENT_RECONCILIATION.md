# Combat Foundations Batch 1 — pre-implementation reconciliation

Completed before editing production source. All four texts read: consolidated v0.3; original Post-v4.45.1 Integration Audit & Controlled Implementation Handoff; current Batch1 Implementation Authorization; completed Integration Audit (Section E). The user explicitly clarified that the original pasted handoff plus the later authorization are the second reconciliation source, and supplied the full original handoff again. No content was reconstructed from the audit.

| Topic | v0.3 | Original handoff | Authorization | Integration audit | Result |
|---|---|---|---|---|---|
| Regiment and flat ATK | §3 | §4 | §3.1 | E.1/E.5 | (B+F)*(M/Mmax)*(1+P); exact42 example. |
| Warband shares | §3/#3/#31 | §4 | §3.2–3.4 | E.1/E.5 | .60 hero+.10 per surviving soldier, general flat before contribution; exact96; separate hero-targeted inputs and HP profile. |
| Precision | §2.3 | §4 | §4 | E.3/E.5 | Fractional offense and resolved damage; display rounding only. HP migration explicitly deferred. |
| Commitment | §2.5/#24 | §4 | §5 | E.4 | Capture authoritative offense at actual release, before attack-effect dispatch; impact-time defenses; shared committed multi-hit offense; participant-owned Kael offense. |
| Skills and action taxonomy | §2.2/§8 | §4/§11 | §6/§7 | E.2/E.6 | Consolidated Main/Secondary and recursion, timing, target checks and coefficients preserved. Backup=.5 combined ATK. |
| Upgrades/DR | §2 | §5/§13 | §8 | E.1/E.5/F | Preserve current ranks/progression; generic inputs default 0; DR/diminishing returns/percent-family aggregation remain later work. |
| Healing/HP/lifecycle | §4–7 | §6–10/§13 | §2/§3.4/§7/§17 | E boundary/E.6/F | Established future design remains valid; intentionally out of Batch1. No new HP reserves, recovery, Mira conversion, DBNO or LAST STAND. |
| Controls/authority | §7 | §2/§13 | §9/§10 | D/E.8 | Stable IDs, private groups/roster, four capacity, movement and host authority preserved. |
| Approval chronology | no implementation authority | §15/§16 request audit then approval | §1/§2 approve Batch1 after reconciliation | historical approval checkpoint | The read-only task was completed; current explicit Batch1 authorization applies, with no additional approval checkpoint. Not a contradictory gameplay rule. |

No material Batch1 contradiction found. Differences between current code and approved mathematics are migration targets, not conflicting approved rules. Provisional roster values/two-second intervals are not applied. Precise grouping of future percentage-ATK items is deferred; no new family aggregation is activated. Existing fixed skill amounts remain fixed, not converted to new ATK coefficients.

Proceed with the bounded Section E candidate only. Immutable baseline archive SHA256:49c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3. Production changes limited primarily to02/03/03a/05/07b and necessary candidate build metadata/tests/docs. No public version increment; no Batch2. Unexpected major dependency or newly found material conflict requires stopping before expansion.
