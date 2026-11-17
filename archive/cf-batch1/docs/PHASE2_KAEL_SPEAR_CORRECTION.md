# Veilwards Phase 2 — Kael Coordinated Attack correction (2026-11-06)

**Status:** Design correction only. v4.24 Phase 1 still has this upgrade disabled; this archive does **not** implement or activate it, change unit stats, or modify any release binaries. This note is binding for upcoming Phase 2 implementation.

**Reference:** [Veilwards datapool — Core gameplay, Kael passive, row 26](https://docs.google.com/spreadsheets/d/1i4q8AOljs_P649mzHO25Yiq2jbiasvYKMadHNbxqzL8/edit?gid=1620275594#gid=1620275594).

- Kael's archetype is `hero` with unit type `lancer`. His normal basic attack is a **spear strike** with the game's existing two-tile range, not a bow or projectile.
- After his **individual five-second timer** is ready, the next *regular basic Main Attack* chooses the **furthest eligible enemy currently within his normal spear range**. This is a target-priority adjustment while the passive is ready, not a bonus attack, ranged spear throw, teleport or change to base troop damage.
- Resolve Kael's spear **hit** first. If it kills the target, consume/reset the timer and create no coordinated follow-ups. If it hits and the target survives, all *eligible* own-player allied units within 9 tiles of Kael (excluding Kael himself) follow up against **that same enemy**, provided their normal attack range reaches it. If there are no eligible allies, the ready state persists.
- Warbands perform one Secondary basic action at 20% of **total surviving squad damage**, not one per member. Each Regiment detachment can independently contribute one Secondary basic melee attack. An allied ranged unit's coordinated arrow may travel and fail if the target dies first; **Kael's trigger itself is a melee spear hit and has no arrow flight**. Do not reset participants' regular cooldowns or allow Secondary follow-ups to chain the ability.
- Per-owner eligibility, per-Kael timers, the existing no-eligible-allies / target-death handling and no cross-player participation remain as confirmed.

This correction supersedes any references to "Kael's arrow" or "Kael's projectile" in older handoff prose. It does *not* change the legitimate use of arrows by participating ranged units.
