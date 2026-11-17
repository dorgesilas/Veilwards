> **Latest v4.30 ripple timing override:** The user confirmed 5-frame consecutive ripple-group offsets at 29.97fps with 10-frame downward and 31-frame recovery segments. The old 60%-of-cycle timing is superseded. See `PHASE2_KEYFRAME_TIMING_v430.md`.

> **Latest v4.28 override:** Wide Slash is now **three adjacent tiles horizontally across the row immediately ahead** (one tile of forward depth), sweeping left to right. The old 180-degree arc and v4.27 three-forward-depth lane are obsolete. Both Wide Slash and Whirlwind ripple starts follow the 60%-of-full-tile-cycle rule. See `PHASE2_PLAYTEST_FIXES_v428.md`.

> **v4.27 amendment:** The user replaced the earlier 180° 2-tile Wide Slash with a straight, 1-tile-wide, 3-cell forward lane. The latest decision takes precedence. Whirlwind terrain ripple speed also adjusted without changing damage or skill timing. See `PHASE2_PLAYTEST_FIXES_v427.md`.

# Veilwards — Phase 2 Approved Design Decisions (2026-11-06)

Canonical record of the user's three-at-a-time interview following Phase 1 v4.24. Existing gameplay defaults not addressed here must remain unchanged. Confirmed spreadsheet: `Veilwards datapool`, tab `Core gameplay`, Kael is the **lancer with a spear**.

## Round 1 — Scope (1–3)
1. Kael's next **regular spear basic attack** after the 5-second readiness threshold selects the furthest enemy in his normal 2-tile spear range. The spear **hit**, not an arrow, triggers coordination.
2. Replace/rebalance the first two Lone Hero skills rather than rename the old Sweeping Cut/Falling Blade effects.
3. Build and test **all three prototype upgrades in Training Ground first**; real stage rewards come after review.

## Round 2 — Geometry / activation (4–6)
4. **Wide Slash Q**: frontal **180°**, **2-tile** range.
5. **Whirlwind E**: 360° with **2.3-tile** radius.
6. **Both skills manual only**; no Lone Hero auto-casting.

## Round 3 — Damage / timings / animation (7–9)
7. Wide Slash deals **150%** of normal Lone Hero basic power per enemy; each Whirlwind spin **100%**.
8. Cooldowns: **Q=8s, E=12s**, independent.
9. Weighty/deliberate animations; the bonus Whirlwind spin follows rapidly after the first.

## Round 4 — Kael (10–12)
10. When there is no target in spear range, Kael **stays ready** and obeys existing movement/attack orders; never auto-chases to trigger.
11. His first 5-second timer starts **at combat start**, not from his first attack.
12. Tactical readout: small **ready icon** on Kael's portrait; on activation a **brief pulse** links him to participating squads. Use their normal basic attack animations.

## Round 5 — Archer Backup / Training UI (13–15)
13. Archers replace one **rear corner** melee figure per detachment (still 5 figures).
14. Standard bow animation, traveling-arrow appearance, and impact effects; no special arrow tint.
15. Compact, collapsible Training Ground upgrade controls and independently collapsible log.

## Round 6 — Training tools (16–18)
16. In Training Ground, upgrades can be granted before any eligible unit is deployed. Campaign draft eligibility remains intact.
17. Compact **expandable log entries** displaying time, actor, Main/Secondary, event, damage; expansion contains source/target. Filters combine actor, kind, event, **specific upgrade source**.
18. **Reset Combat Test** restores HP, cooldowns, attack/trigger timers, dummy health and combat logs; keeps positions and selected upgrades.

## Round 7 — More Training rules (19–21)
19. Archer corners **mirrored**: Q Alpha rear-left, E Bravo rear-right.
20. Add/remove upgrade during ongoing Training combat applies **immediately** (and updates models).
21. Optional **invincible training dummies**.

## Round 8 — Targeting / damage telemetry (22–24)
22. Wide Slash faces a **selected target** when one is present, otherwise the Hero's **current facing**. Important compatibility limitation: v4.24 lacks explicit user-facing enemy selection; Phase 2 supports a marked enemy ID when supplied, but does not invent a new touch gesture. Existing combat-facing supplies the default direction.
23. Both manual skills require at least **one valid enemy within the skill area at activation**, otherwise no cooldown.
24. Invincible dummies record **full calculated damage**, even when above remaining HP; actual HP never decreases while invincible.

## Round 9 — Skill execution (25–27)
25. Skills briefly **stop movement**, then resume the same prior route; no universal stand-still-to-attack rule for regular attacks.
26. Enemies checked **at sword impact**, not locked at activation; skill may miss despite consuming its cooldown.
27. If Q and E inputs overlap, **first skill wins**; ignore the second without consuming its cooldown.

## Round 10 — Final timing (28–30)
28. If target is selected, **track it during Wide Slash wind-up**, then **lock heading at impact**; targets can escape.
29. Skill cooldown begins at **valid cast activation**, regardless of eventual miss.
30. If a regular basic attack is underway, **finish its animation first**, then execute the requested skill provided it still has a valid target. Only one such pending skill; a concurrent second skill input is ignored.

## Existing approval preserved from v4.24 handoff
- Kael: timer per instance, same-owner allies within 9 tiles excluding Kael, each normal range must reach same target. His lethal hit consumes timer; if no eligible allies after a nonlethal hit, remain ready. One Secondary per Warband or Regiment half; ranged participants' arrows can arrive after target dies. Secondary damage 20% of surviving combined squad attack power. Independent Kaels; no Secondary recursion. Never reset basic attack timers.
- Archer Backup: each melee Regiment half has one rear archer using standard archer Regiment range and fire rate, 50% of regiment damage, its own independent Secondary attack, move-and-fire, nearest non-melee target preference. Archer survives last; when alone, melee stops; healing restores model. No backup shot from Kael's coordinated event.
- Extra Whirlwind: exactly one bonus spin from general pool, full spin damage, Secondary, current-range reevaluation. Later Ascension-only extras are not part of Phase 2.
- **No Phase 2 stage reward integration yet**: odd-stage draft rules remain approved for later stage, no Evolution/Guild/Ascension/Hope of the World implementation or baseline troop balancing.
