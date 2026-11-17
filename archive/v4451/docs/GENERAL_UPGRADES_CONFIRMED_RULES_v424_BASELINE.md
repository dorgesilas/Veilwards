# Veilwards — Confirmed general-upgrade decisions (conversation handoff)

This file is intended to survive context resets. The user agreed to each of the rules below in individual questions. This is a DESIGN RECORD, not a statement that every mechanic is implemented in v4.24.

## Rewards and progression

- General upgrades after stages 1, 3, 5, 7 etc.; even stages are intended for Evolutions. During the prototype even stages provide the normal coin reward only.
- Each player independently gets three random general upgrade choices and picks one; future mechanics may increase the count. No duplicates within a selection. An acquired repeatable upgrade stays in future pools until its maximum level; capped upgrades are excluded.
- If the eligible pool is too small, fill missing slots with +1 coin fallback(s). If no eligible upgrades remain, show only one +1 coin option.
- General Hero upgrades affect every eligible owned Hero (including any acquired later); skill-specific upgrades apply to every Hero with that unlocked skill, including late recruits. Ownership always player-local, not a team vote.
- Choices apply immediately. In multiplayer all connected players finish choosing before next stage starts, without a timer. If someone disconnects, the host may continue; their upgrade stays pending and must be chosen before they rejoin combat.
- Disconnected player's army is removed from active combat and preserved, rejoining near the team's crystal at unchanged HP and cooldowns. No healing bonus. **This is planned behavior, not implemented by the Phase 1 framework.**

## Combat event semantics

- Main Attack counters advance on regular **basic attack actions only**, regardless of misses. Multi-target attacks count once per attack action, not once per target. Offensive skills do not advance Main Attack counters.
- Secondary attacks do not trigger additional upgrades unless specifically authorized. They should not cause accidental recursive attacks or reset existing normal basic attack cooldowns.
- Training Ground is planned to support adding/removing upgrades freely, Reset All Upgrades without resetting soldiers/dummies, and a toggleable event log (Main/Secondary, damage, healing, trigger, enemy events). Log filters must combine attack type, unit, event type and **specific upgrade source**.

## Lone Hero

- Starting skills per spreadsheet must become **Wide Slash** (wide arc in front, Q) and **Whirlwind** (360° surrounding attack, E). Existing v4.23 still contains Sweeping Cut and Falling Blade; the full ability migration must be implemented separately without making up arc width, cooldown or damage changes.
- Additional Whirlwind Spin: one additional spin only from general upgrade pool; quick back-to-back animation; second spin checks currently-in-range enemies, deals 100% normal spin damage, classified Secondary. Further spin stacking is exclusive to Ascension, not the general pool.

## Kael, Warbands (Party)

- **Kael is the spear-wielding lancer, not an archer.** His five-second coordination timer is **independent per Kael**. When ready, it waits for Kael's next **regular Main Attack**; it does not create a free extra strike. For that ready attack he selects the **furthest eligible enemy within his normal spear attack range** (currently two tiles). The coordination trigger occurs when **his spear strike actually hits**, not when an arrow/projectile arrives. If the spear hit kills the enemy, the follow-up fails and the timer resets. If no eligible allied attackers exist when he hits, the ability remains ready.
- All participating allies are units belonging to **Kael's owner only**, within 9 tiles of Kael; they attack the **same target** Kael just hit (they do not independently substitute another/furthest target). Each must normally be in range; a Warband qualifies if **any living member** is in range.
- Coordinated attacks resolve immediately on activation (no waiting for individual animation cooldown), use ordinary basic attack appearance, do not reset cooldowns. Ranged participants still fire normal traveling arrows, and can fail if target dies before arrival. Participant's damage is 20% of that squad's combined surviving member damage, even if only one Warband member is in range. The hero retains own damage contribution when soldiers die; each dead soldier contributes zero.
- Each Warband contributes **one** Secondary attack, not one per soldier. Each Regiment detachment Q/E can contribute one independently. Multiple Kaels have independent timers; a Kael can participate in another Kael's coordination as a Secondary without activating their own coordination. One unit may join two different Kael activations if both are eligible.

## Regiment Archer Backup

- Applies to **both** detachments of a melee Regiment, replacing exactly one rear melee figure per detachment; no added visible soldier count, archers never in the front row.
- Independent cooldowns for Alpha Q / Bravo E. Each backup archer uses the same range and attack speed as a regular archer Regiment, deals 50% of its regiment's damage and is a Secondary attacker. Can attack while moving as in the current game. Moving units may need a separate stationary-to-fire system later, but NOT in this prototype.
- Independently target nearest enemy relative to the detachment, preferring someone **not** currently attacked by its own melee soldiers; if no such target, use the melee target. If melee has no target, just attack nearest eligible enemy.
- The backup archer is the **last surviving figure** when that detachment loses soldiers; if the archer dies its backup attack stops, and healing that restores a soldier can recover it. If only the archer survives, the detachment's melee attacks cease. This rule is provisional until a later reinforcement overhaul.
- Kael's coordination triggers only the Regiment's basic melee Secondary Attack. Backup archer does not fire as part of the coordinated event; it remains free to shoot on its own regular cooldown if a target exists.

## Boundaries

General upgrades only for v4.24 Phase 1 / subsequent Phase 2 prototype. Do not implement Ascension, Guild, Hope of the World, or the full upgrade library without a new approval. Large stat balancing and base troop damage are not approved for changes.
