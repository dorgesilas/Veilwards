# VEILWARDS v4.45.1 — THE EIGHT GROUPS & SMART ROSTER INSERTION UPDATE

## MISSION

Continue development from **Veilwards v4.45 — Multi-Selection & Persistent Control Groups**.

Use the latest Complete Recovery Kit from the established shared Google Drive location.

Read the current AI handoff, architecture documentation, relevant control-system documentation, v4.45 changelog, and regression tests before editing.

The designer has playtested v4.45 and approves the general multi-selection functionality.

This update makes three focused refinements:

1. Expand numbered control groups from 4 to 8.
2. Hide empty control-group buttons.
3. Replace hero-first roster sorting with an automatic, one-time insertion system based on newly assigned control-group numbers.

**Do not start advanced Q/E skill routing or manual drag-and-drop roster switching.**

Preserve everything that already works in v4.45.

---

# 1. EXPAND CONTROL GROUPS TO 1–8

Currently, Veilwards supports four numbered control groups.

Expand that to **eight independent groups**.

### Required keyboard controls

| Input | Action |
|---|---|
| 1–8 | Recall corresponding group |
| Ctrl + 1–8 | Replace group with current selection |
| Shift + 1–8 | Add current selection to group |
| Ctrl + A | Select all commandable owned squads |
| Shift + Click | Add/remove individual squad from selection |

Keep the ability to assign several squads to the same group.

A squad may belong to only one numbered group at a time.

Manually assigning an occupied number should retain the existing v4.45 Set/Add semantics.

Expanding to eight groups must not modify the four-slot deployment-capacity system.

### Browser shortcut compatibility

Investigate whether `Ctrl + 1–8` is intercepted by Chrome, Firefox, or other supported browsers for tab switching.

Do not assume `preventDefault()` reliably overrides reserved browser shortcuts.

If browser limitations prevent reliable use, preserve the intended group actions through the on-screen controls and document a sensible additional keyboard alternative. Do not silently change established bindings.

### Architecture

Avoid eight separate copies of logic.

Use shared loops, indexed group storage, and centralized limits.

Prefer a configuration such as:

`MAX_CONTROL_GROUPS = 8`

Do not hardcode four-group assumptions elsewhere in the UI, recruitment logic, cleanup logic, or regression suite.

---

# 2. HIDE EMPTY CONTROL-GROUP BUTTONS

The bottom control-group bar should no longer permanently display every possible number.

**Only display groups that have actually been assigned.**

### Examples

If Groups 1, 3, and 4 contain assigned squads:

Display:

`[Select All] [1] [3] [4]`

Do not display:

`[Select All] [1] [2] [3] [4] [5] [6] [7] [8]`

If Groups 2 and 7 are the only occupied groups, show:

`[Select All] [2] [7]`

Render visible group buttons in ascending numeric order, regardless of the order in which those groups were created.

### Automatic groups count

A group automatically assigned during recruitment is a real group and should appear in the bar.

The designer specifically wants automatic numbering to remain.

**Do not remove automatic group assignment.**

### Empty versus temporarily unavailable

Distinguish:

- A truly empty group with no assigned squad identities.
- A group whose members are temporarily dead or otherwise non-commandable.
- A group containing surviving commandable squads.

Do not erase a group's membership just because all its members are temporarily dead if revival is supported.

Temporarily unavailable groups may remain visible in a subdued state. A genuinely empty group should be hidden.

Retired or permanently removed units should be cleaned up according to the established v4.45 persistence rules.

### Mobile controls

Keep the existing Select / Set / Add interaction available.

Mobile players must still be able to assign a squad to any number from 1 to 8, including a group whose button is currently hidden.

A hidden group cannot be impossible to create.

Avoid adding eight permanent buttons or another oversized toolbar.

Retain compact and touch-friendly controls.

---

# 3. AUTOMATIC NUMBERING — LOWEST AVAILABLE GROUP

When a new deployment is recruited, automatically assign its squad or detachments to the **smallest genuinely unoccupied control-group number**.

### Example A

Current occupied groups:

`1, 2, 4, 5`

New recruit receives:

`3`

Not 6.

### Example B

Current occupied groups:

`1, 3, 4, 7`

New recruit receives:

`2`

### Example C

All Groups 1–8 are occupied.

The new squad remains unassigned:

`?`

Do not steal an existing group's number, replace its members, or create Group 9.

The player can later manually add the squad to an existing group.

### Manual assignments

Players may still freely reassign squads.

If the player moves the only member of Group 1 into Group 4, Group 1 becomes available again.

The next newly recruited squad should receive Group 1.

If Group 4 already has other members, respect the existing manual assignment semantics rather than replacing that group unexpectedly.

A group containing assigned squad identities is occupied, even if its members are temporarily unavailable for commands.

---

# 4. REGIMENTS CONSUME TWO AUTO-GROUP NUMBERS

This is important.

A regiment uses **one deployment card and one deployment-capacity slot**, but contains two independently commandable detachments:

- Alpha
- Bravo

At first recruitment, assign each detachment its own lowest available empty control-group number.

### Example A — First deployment is a Swords Regiment

Swords Regiment:
- Alpha → Group 1
- Bravo → Group 2

Next recruited Warband:
- Group 3

Do not insert two separate regiment cards.

The original regiment remains a single deployment card with both Alpha and Bravo inside it.

### Example B — Existing groups have gaps

Occupied groups:

`1, 3, 6`

Recruit a regiment.

Assign:
- Alpha → Group 2
- Bravo → Group 4

Do not require two consecutive available group numbers.

### Example C — Only one free number remains

Assign the first detachment the available number.

The other becomes unassigned.

Do not overwrite an existing group.

Regiment detachments must remain independently reassignable after recruitment.

Preserve the existing Regiment Alpha/Bravo simulation identity and selection controls.

---

# 5. REMOVE HERO-FIRST ROSTER PRIORITY

The designer is explicitly cancelling the previous rule that heroes and Warbands always appear first in the deployment-card roster.

Inspect the v4.45 roster implementation, particularly the presentation-order sorting that prioritizes hero deployments above regiments.

Remove that special sorting behavior.

A newly recruited hero must NOT jump ahead of existing regiments just because it is a hero.

A newly recruited regiment must NOT automatically move behind all existing heroes.

Instead, use the smart insertion mechanism described below.

### Important distinction

Veilwards has three separate concepts:

1. **Squad ID:** Stable simulation identity used for combat, targeting and multiplayer.
2. **Control-group number:** The player's selectable group, now 1–8.
3. **Roster-card position:** The visible left-to-right ordering of deployment cards.

These must remain independent.

Do not change squad IDs to rearrange cards.

Do not treat a group number as a deployment-capacity index.

Do not change the four-slot capacity system.

---

# 6. SMART ROSTER INSERTION — THE PARTY TRICK

This is the centerpiece of v4.45.1.

When a new deployment is recruited, use its automatically assigned control-group number to determine where its card should be inserted relative to existing cards.

**Only the new deployment triggers automatic insertion.**

The existing cards shift as needed to make space, without changing their squad IDs or group assignments.

Do not permanently sort the roster every frame.

Do not resort the entire roster on every selection, wave transition, shop opening, or encounter transition.

### Example 1 — Recruit into Group 1 before Group 2

The first unit, Bran, initially receives Group 1.

The player manually reassigns Bran to Group 2.

The current roster contains:

`[Bran: 2]`

The player recruits Kael.

Group 1 is the lowest available group.

The new roster becomes:

`[Kael: 1] [Bran: 2]`

Kael inserts before Bran.

Bran's original squad ID remains unchanged.

### Example 2 — Regiment first

The player recruits Swords Regiment.

Automatic assignments:

- Alpha = 1
- Bravo = 2

Current cards:

`[Swords Regiment: 1/2]`

The player recruits Bran.

Bran automatically receives Group 3.

Result:

`[Swords Regiment: 1/2] [Bran: 3]`

**The regiment occupies one visible card, not two.**

Bran moves one card position to the right of the regiment, not two.

### Example 3 — Insert between Group 1 and Group 4

Current roster:

`[Bran: 1] [Wren: 4]`

Groups 2 and 3 are empty.

The player recruits Kael.

Kael receives Group 2.

Result:

`[Bran: 1] [Kael: 2] [Wren: 4]`

Kael's roster-card position is second.

Its group number is 2.

Wren shifts from the second visible card position to the third, while retaining Group 4.

### Example 4 — Fill the next gap

Previous result:

`[Bran: 1] [Kael: 2] [Wren: 4]`

Recruit Mira.

Mira receives Group 3.

Result:

`[Bran: 1] [Kael: 2] [Mira: 3] [Wren: 4]`

Wren shifts one visible position right.

All existing group numbers remain unchanged.

### Example 5 — Recruitment after retirement

Current roster:

`[Bran: 1] [Kael: 2] [Mira: 3] [Wren: 4]`

Kael is retired.

Result:

`[Bran: 1] [Mira: 3] [Wren: 4]`

Group 2 becomes available.

Recruit a Swords Regiment.

Alpha receives Group 2.

Bravo receives the next available number, Group 5, because Groups 1, 3, and 4 are occupied.

Insert the new regiment card after Bran and before Mira:

`[Bran: 1] [Swords Regiment: 2/5] [Mira: 3] [Wren: 4]`

Do not split the regiment card because its two group numbers differ.

### Example 6 — Manual group changes before later recruitment

Manual group reassignment changes group membership immediately.

It must also affect which group number is available for the next recruit.

However, changing a group number by itself must not invoke an endless automatic resort of existing cards.

For this release, use automatic **insertion at recruitment**, not permanent automatic sorting.

If manual reassignment results in an unusual card order, preserve the current cards' relative positions and insert the next recruit at the most appropriate location consistent with its group number.

If there is no perfect insertion point without rearranging existing cards, prioritize preserving their established order.

Document any deterministic fallback.

---

# 7. REGIMENT CARD INSERTION RULE

A regiment is a special case because it can have two different control-group numbers while remaining one card.

For automatic card insertion, use the **lowest assigned group number belonging to that regiment** as its initial placement reference.

For example:

- Alpha = Group 2
- Bravo = Group 6

The regiment uses Group 2 as its card-insertion reference.

It still belongs to both groups through its separate detachments.

The second group number must remain visible and usable for selection.

Do not split the regiment into two cards.

Do not count its two group numbers as two deployment cards.

If one detachment is unassigned, use the assigned detachment's number.

If both are unassigned, append the new card after the existing cards without modifying their relative order.

---

# 8. CRITICAL — THIS IS NOT PERMANENT AUTO-SORTING

The designer specifically clarified that the smart insertion behavior is only for the moment a new unit is recruited.

That is an intentional future-compatibility requirement.

We plan to implement manual deployment-card switching or reordering in a later release.

Once that system exists, manually rearranged positions must be respected.

### Therefore:

- Recruitment may insert a new card between existing cards.
- Recruitment may shift existing cards to the right.
- Recruitment must not renumber existing control groups.
- Ordinary selection must not rearrange cards.
- Issuing orders must not rearrange cards.
- Stage transitions must not rearrange cards.
- Group recall must not rearrange cards.
- Changing a squad's group must not continuously force it into a numerically sorted card position.
- Future manual card switching must be able to override the automatic layout.
- Future recruitment must still use the new unit's group number to choose a sensible insertion position.

**Keep an explicit roster-order representation rather than relying on a comparator that repeatedly sorts units by group number.**

The implementation must be able to preserve player-chosen card order later without another architectural rewrite.

---

# 9. KEEP FOUR DEPLOYMENT-CAPACITY SLOTS

Do not confuse expanded control groups with expanded recruitment capacity.

Veilwards still has a maximum deployment capacity of four.

Current rules remain:

- Warband/Hero + Army = 1 capacity slot.
- Regiment = 1 capacity slot, containing two detachments.
- Lone Hero = 2 capacity slots.
- Existing Lone Hero promotion costs and capacity rules remain unchanged.

Examples:

Four regiments can use eight different group numbers but still consume only four capacity slots.

A Lone Hero assigned Group 7 still consumes its existing two capacity slots.

Roster display ordering must not change capacity calculation.

Keep existing free-capacity indicators accurate.

Do not introduce additional deployment slots.

---

# 10. PRESERVE GROUPS AND ROSTER ORDER ACROSS ALL STAGES

Both control-group membership and the new explicit roster order must persist through the entire current run.

Preserve them across:

- Wave transitions.
- Shop phases.
- Reward selection.
- Intermissions.
- Subsequent encounters.
- Existing and future stage transitions.
- Recruitment.
- Formation changes.
- Tactical orders.
- Temporary deselection.

A newly recruited unit may be inserted into the established roster order, but existing units should not be spontaneously reordered when a stage changes.

### Example

Before entering the next encounter:

`[Bran: 1] [Kael: 3] [Wren: 4]`

After entering the next encounter:

`[Bran: 1] [Kael: 3] [Wren: 4]`

The same surviving units retain the same group numbers and left-to-right card arrangement.

If the player later recruits Mira, her automatic group number and insertion point are calculated from the current persistent organization.

Starting an entirely new run may reset the layout and group assignments.

No cross-session save system is required.

---

# 11. MULTIPLAYER REQUIREMENTS

Preserve host-authoritative simulation behavior.

Control-group assignments and visible roster order are player-specific organization, not combat authority.

- Player 1's control groups must not affect Player 2's organization.
- A guest must never assign another player's squad.
- Squad IDs must remain stable.
- Multiplayer movement orders must continue using actual squad identities.
- Reordering cards must not change unit ownership.
- Keep client-side group organization consistent through host snapshots and encounter transitions.

Pay particular attention to guest-state replacement.

If the host sends a reconstructed squad array, the local guest's control-group assignments and roster order must remain intact for surviving matching identities.

Do not introduce a server or database for this feature.

---

# 12. VISUAL REQUIREMENTS

Keep the v4.45 HUD layout compact.

### Bottom selection bar

Only show occupied group buttons, sorted by number.

Example:

`Select All   1  3  5  8`

No empty placeholders for Groups 2, 4, 6, or 7.

The existing Select/Set/Add interface must remain usable.

Avoid making the group bar disproportionately large on mobile.

### Roster cards

Display cards in the persistent insertion order.

Keep regiment Alpha/Bravo together.

Preserve:
- Existing formation controls.
- Selection checkboxes.
- Health indicators.
- Skills.
- Tactical controls.
- Card functionality.

### Battlefield labels

Show actual group numbers 1–8.

Unassigned units display `?`.

Regiment detachments display their own group number.

Do not confuse battlefield labels with visible roster positions.

---

# 13. REGRESSION TESTS

Extend the existing v4.45 regression suite.

### Eight groups

Verify:
- Groups 1–8 can be created, recalled, replaced, and extended.
- A squad belongs to no more than one group.
- Set/Add actions have the correct semantics.
- Existing groups are not overwritten during automatic recruitment.
- Unassigned fallback works when all eight groups are occupied.

### Conditional group bar

Verify:
- Empty groups are hidden.
- Nonconsecutive occupied groups display correctly.
- The bar remains sorted numerically.
- The mobile interface can create hidden groups.
- Dead-group preservation does not silently lose membership.
- Retired groups become available when appropriate.

### Automatic numbering

Verify:
- First Warband gets Group 1.
- First Regiment gets Groups 1 and 2.
- Subsequent Warband gets Group 3.
- A new recruit always takes the smallest genuinely empty number.
- Gaps are filled before higher numbers.
- Regiment detachments may receive nonconsecutive group numbers.
- Manual reassignment correctly frees an old group when it becomes empty.
- Automatic assignment never steals a manually configured group.

### Roster insertion

Test the examples in Section 6 explicitly.

Verify:
- New Group 1 recruits can insert before Group 2 cards.
- New Group 2 recruits can insert between Groups 1 and 4.
- New Group 3 recruits can insert before Group 4.
- Existing squad IDs do not change.
- Existing cards shift without being reconstructed as new simulation entities.
- Hero-first and regiment-last sorting are removed.
- Regiment Alpha/Bravo remain one card.
- A regiment with Groups 2 and 5 uses the correct insertion reference.
- Retiring a unit does not cause an unrelated roster shuffle.
- Manual group reassignment does not trigger unwanted continuous card sorting.

### Persistence

Verify:
- Group membership survives a full encounter transition.
- Roster order survives the same transition.
- A new recruit after that transition inserts according to the correct current state.
- Guest snapshot replacement does not destroy local organization.
- New runs reset organization appropriately.

### Existing controls

Retest:
- Multi-selection.
- Ctrl+A.
- Shift-click.
- Normal movement.
- Attack-Move.
- Defensive Position.
- Manual target orders.
- One-time armed-command reset.
- Regiment Alpha/Bravo selection.
- Lone Hero skills.
- PC keyboard shortcuts.
- Android touch controls.

Run the full test suite and release verifier.

Investigate failures rather than bypassing them.

---

# 14. STRICT SCOPE

Do not implement:

- Manual drag-and-drop roster sorting.
- Advanced multi-squad Q/E ability routing.
- New units.
- New skills.
- New upgrades.
- New stages.
- New maps.
- Combat balance changes.
- New movement physics.
- A new deployment-capacity system.
- An engine rewrite.

This is a focused control-organization patch.

Do not regress v4.44 tactical behavior or v4.45 multi-selection.

---

# 15. DELIVERY

Release as:

**Veilwards v4.45.1 — Eight Groups & Smart Roster Insertion**

Create a new versioned release folder in the existing shared Google Drive location.

Deliver:

1. `Veilwards_v4451_Solo.html`
2. `Veilwards_v4451_Itch_Multiplayer.zip`
3. `Veilwards_v4451_Complete_Recovery_Kit.zip`

Include:

- Updated source and architecture notes.
- Updated AI handoff.
- Changelog.
- Full regression results.
- Release verification results.
- Known limitations.
- Rollback instructions to v4.45.
- Actual desktop screenshot.
- Actual mobile/touch-emulated screenshot.
- Explanation of the browser Ctrl+number shortcut compatibility findings.

Do not claim physical Android or live WebRTC tests unless those were actually performed.

Stop after v4.45.1.

Do not start v4.46 automatically.

---

# FINAL DESIGN PRINCIPLE

**Control-group numbers determine where NEW units are inserted, not where existing units are permanently forced to stay.**

The game automatically fills the smallest available control-group number and inserts newly recruited deployment cards intelligently.

Existing squad identities, manual group assignments, and established roster positions must remain stable.

The eventual manual card-switching system must be able to take priority over this automatic behavior without requiring another redesign.