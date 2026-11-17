# VEILWARDS v4.45 — MULTI-SELECTION & PERSISTENT CONTROL GROUPS

## Mission

Continue development from **Veilwards v4.44 — Tactical Control & Movement Refinement**.

Use the latest verified Complete Recovery Kit from our shared Google Drive. Read the AI handoff, architecture documentation, Advanced Controls Implementation Plan, and v4.44 changelog before making changes.

The designer has playtested v4.44 and considers the basic tactical controls satisfactory.

The next goal is to allow players to command multiple squads together and organize them into persistent numbered control groups.

**Critical requirement: Control-group assignments must survive every wave, shop phase, encounter transition, and subsequent stage within the same run.**

Do not implement advanced Q/E skill routing in this release.

---

## 1. Multi-Selection — Core Functionality

Replace the current single-selection limitation with a multi-selection system while preserving existing single-unit controls.

### PC controls

- Normal click on a friendly unit: replace selection with that unit.
- Shift + Click on a friendly unit: add or remove that unit from the current selection.
- Shift + Click on a deployment card: toggle its corresponding squad or detachment.
- Ctrl + A: select all living, commandable squads owned by the local player.
- Provide a compact on-screen Select All button.

Select All must never include:
- Enemy units.
- Another player's squads.
- Retired squads.
- Defeated or otherwise non-commandable squads.

Selection must not change squad ownership or gameplay identity.

### Regiment handling

Each regiment has two separately commandable detachments, Alpha and Bravo.

- Both detachments can be selected together.
- Alpha can be selected independently.
- Bravo can be selected independently.
- A regiment's card/header may select both detachments together.
- Each detachment must remain an independent command target.

Do not merge the two detachments into a single simulation entity.

### Mobile controls

Introduce small multi-selection checkboxes inside the existing deployment cards.

- Warbands: checkbox beside the existing formation controls.
- Regiments: separate checkboxes for Alpha and Bravo.
- Lone Heroes: one checkbox.
- Checking adds a squad to the selection.
- Unchecking removes it.
- Normal tapping on a unit/card still allows immediate single-unit selection.
- The on-screen Select All control must be touch-friendly.

Do not overload the battlefield with additional large floating buttons.

Keep long-press available for future card-reordering functionality.

### Selection feedback

- Every selected squad receives the existing selection silhouette treatment.
- Preserve readable battlefield banners and labels.
- Distinguish a primary/focused squad for information panels.
- Ensure multiple outlines do not cause excessive rendering overhead on Android.

The game's existing one-unit behavior must remain available.

---

## 2. Command Multiple Squads Simultaneously

All currently selected commandable squads should receive battlefield orders together.

Supported commands:

- Ordinary Neutral movement.
- Attack-Move.
- Defensive Position.
- Direct manual enemy targeting.
- Hold, where applicable.

### Preserve v4.44 tactical controls

- Z = Attack-Move.
- X = Defensive Position.
- C = Neutral.
- Armed commands remain one-time inputs.
- After successfully issuing a command, the armed command returns to Neutral.
- Rearming Neutral does not cancel existing assigned orders.
- The next ordinary ground click issues a Neutral relocation order.
- Existing formation stances remain independent of tactical orders.

**Never make Attack-Move sticky again.**

### Multi-unit destinations

When several squads receive a move order, do not send every squad to exactly the same tile.

Implement sensible, deterministic destination spacing.

Requirements:

- Keep squads near the clicked destination.
- Maintain their independent identities.
- Avoid blocked terrain.
- Prevent unnecessary overlap or destination conflicts.
- Avoid endless circling caused by competition for one destination.
- Preserve the eight-directional pathfinding introduced in v4.44.
- Preserve existing movement speeds, turning behavior, and momentum.
- Do not teleport squads.
- Do not introduce expensive per-frame destination searches.

For Defensive Position, each squad should receive a valid anchor near the commanded location, rather than creating an unavoidable pileup.

Do not change the approved defensive detection and pursuit radii.

### Direct manual targeting

Clicking an enemy with several squads selected should prioritize that enemy for every eligible selected squad.

Preserve each squad's underlying tactical behavior and existing destination/anchor semantics. An ordinary enemy click must not silently turn all selected squads into Neutral just because Neutral is currently armed.

After the target dies, each squad resumes according to its own assigned mode.

Maintain the host-authoritative combat model.

---

## 3. Persistent Numbered Control Groups — CRITICAL

Implement four player-defined control groups.

### PC shortcuts

| Input | Behavior |
|---|---|
| Ctrl + 1 | Replace Group 1 with current selection |
| Ctrl + 2 | Replace Group 2 with current selection |
| Ctrl + 3 | Replace Group 3 with current selection |
| Ctrl + 4 | Replace Group 4 with current selection |
| Shift + 1–4 | Add current selection to the specified group |
| 1–4 | Select the corresponding control group |
| Ctrl + A | Select all owned commandable squads |

### Assignment rules

1. Every commandable squad or detachment may belong to at most one numbered group.
2. Assigning it to a new group removes it from the previous group.
3. Ctrl + number replaces the entire membership of that group.
4. Previously assigned members displaced by replacement become unassigned unless they already have a new valid assignment.
5. Shift + number adds the current selection without removing existing members from the destination group.
6. Empty groups are allowed.
7. Group membership must not modify squad IDs, squad ownership, deployment cost, or combat data.

### Initial assignment

Preserve the familiar numbered control behavior when starting a run.

Starting deployments should receive sensible default group assignments using available numbers 1–4.

Both halves of a newly recruited regiment may initially share one available group number, but they must remain independently assignable afterward.

New recruits may receive an unused default group number if available.

**Never silently displace an existing player-defined group to accommodate a new recruit.**

If all four groups are occupied, new recruits remain unassigned until the player assigns them.

Do not automatically renumber existing groups when the visible roster changes.

---

## 4. CONTROL GROUP PERSISTENCE ACROSS STAGES

**This is an explicit requirement from the designer, not an optional enhancement.**

Suppose the player has:

- Group 1: Bran and Kael.
- Group 2: Swords Regiment Alpha.
- Group 3: Swords Regiment Bravo and Wren.
- Group 4: Lone Hero.

After finishing a wave, visiting the shop, and entering the next stage, pressing each number must select the SAME surviving squads.

The player should not need to assign those groups again.

### Required persistence boundaries

Preserve assignments through:

- Wave 1 → Wave 2 → Wave 3.
- Combat → reward selection.
- Combat → shop.
- Shop → next combat wave.
- Encounter completion.
- Intermission screens.
- Transition to the next encounter or stage.
- Future map transitions within the same run.
- Recruiting additional units.
- Formation changes.
- Ordinary movement and tactical orders.
- Temporary deselection.
- Switching between control groups.

An active selection should also be restored after stage transitions where its members are still valid, instead of being unnecessarily forgotten.

### Important implementation requirement

**Group identity must belong to the squad's persistent gameplay identity, not its position in the HUD.**

Do not use:
- Current card ordering.
- Display slot index.
- Array sorting position.
- Current formation.
- Current selected squad.

as the authoritative identity of a group member.

The v4.44 code already separates stable squad IDs from presentation ordering. Preserve that separation.

If stage transitions reconstruct squad objects, preserve or explicitly migrate the stable identity and control-group associations.

### Death and retirement

- A dead squad must not receive orders.
- A retired squad must be removed from active group selection.
- Removing one squad must not disband its entire group.
- If a group becomes empty, its number remains available for later assignment.
- Do not accidentally reuse a retired squad's identity for another recruit.
- If revival or restoration is supported, respect the squad's preserved identity and document the membership behavior.

### Run boundaries

Group assignments persist throughout **one run**, including all its encounters.

Starting an entirely new run may reset groups to their default assignments.

Do not persist old-run groups into an unrelated new run.

Do not add cloud saving, accounts, or permanent cross-session storage for this feature.

---

## 5. Battlefield Group Numbers

Previously agreed UI behavior:

Every friendly squad's battlefield banner displays its assigned control-group number.

Examples:

- Group 1 members display `1`.
- Group 2 members display `2`.
- Group 3 members display `3`.
- Group 4 members display `4`.
- Unassigned squads display `?`.

Both regiment detachments must display their actual assigned group, even if Alpha and Bravo belong to different groups.

A control-group number is not the same as a deployment capacity number.

Do not change the squad's actual game identity or underlying array position to manipulate these labels.

Preserve the existing reduced visual treatment for other players' squads in multiplayer.

Keep the labels legible and unobtrusive on mobile.

---

## 6. Tactical HUD With Multi-Selection

Retain the existing three compact tactical icons:

- Red sword — Attack-Move.
- Blue shield — Defensive Position.
- Yellow circle — Neutral.

When multiple squads are selected, show a small count representing how many selected commandable squads currently have each tactical mode assigned.

Example:

The player selects 10 squads:
- 4 assigned Attack-Move.
- 3 assigned Defensive Position.
- 3 assigned Neutral.

The tactical icons should display `4`, `3`, and `3`.

These are counts of **squads/detachments**, not soldiers or deployment capacity.

Do not count unselected squads.

The highlighted armed command remains separate from the assigned-mode counts.

Avoid expensive HUD rebuilds every frame.

### Defensive area visualization

Preserve the existing faint detection and pursuit circles.

With multiple defenders selected, avoid displaying sixteen bright overlapping circles.

Prefer showing the focused squad's area, or a similarly restrained presentation.

Do not change defensive AI behavior solely to simplify rendering.

---

## 7. Keyboard and Ability Compatibility

This release introduces new selection controls but must not break existing combat skills.

Current controls already include:
- Z/X/C tactical commands.
- Existing formation shortcuts.
- Q/E regiment detachment shortcuts.
- Lone Hero active skills.
- Other skill shortcuts.
- Camera controls.

### v4.45 scope

Implement group selection and ordering.

Do not implement advanced multi-selection skill routing.

When multiple squads are selected, avoid accidentally triggering several different hero skills from one Q/E press.

Use a safe, documented focused-squad fallback or suppress ambiguous activations with clear UI feedback.

Preserve existing single-squad skill behavior.

### Reserved for v4.46

Do not yet implement:

- Q/E Alpha/Bravo filtering across entire control groups.
- Mixed-group ability priority routing.
- Automatic scanning of eligible Warband/Lone Hero skills.
- Glowing next-skill priority indicators.
- New skill casting mechanics.

These belong to the following development phase.

---

## 8. Multiplayer and Authority

Veilwards supports cooperative PC and Android players.

Maintain the current host-authoritative architecture.

- Local players may select only their own squads.
- A control group must not contain another player's units.
- Guests can issue group commands to their own selected squads.
- The host validates individual squad orders and ownership.
- Invalid or rejected commands must not create permanent fake visual routes.
- Preserve correct per-squad destinations and manual target priorities.
- Avoid introducing a new multiplayer service or database.

Control groups are player-specific UI organization. They do not need to be shared as gameplay authority unless the existing architecture requires it.

Keep networking changes as narrow as possible.

---

## 9. Regression Tests

Extend the existing test suite.

Test at least:

### Selection
- Single-click replaces selection.
- Shift-click adds/removes.
- Ctrl+A selects all owned living squads.
- Mobile checkboxes behave correctly.
- Regiment Alpha/Bravo can be selected independently.
- Dead, retired, and enemy units are excluded.

### Group assignments
- Ctrl+1–4 replaces groups correctly.
- Shift+1–4 adds correctly.
- A squad cannot belong to two groups.
- Reassigning a squad updates its banner.
- Removed members display `?`.
- Default assignments do not overwrite custom groups.

### Stage persistence
Simulate actual gameplay transitions, not just isolated object copying.

Verify control groups survive:
- Consecutive waves.
- Shop entry and exit.
- Intermission.
- Next encounter.
- Additional recruitment.
- Retirement.
- Roster reorder or presentation changes.

**Create a specific automated test where a player assigns two squads to Group 1, completes an encounter, enters the next stage, presses 1, and receives those same two surviving squads.**

Verify that an entirely new run resets membership appropriately.

### Multi-unit tactical behavior
- Normal movement.
- Attack-Move.
- Defensive Position.
- Direct manual attack.
- One-time armed-command reset.
- Mixed assigned-mode counts.
- Destination spacing.
- Blocked destinations.
- Correct defensive anchors.
- No unintended movement-speed changes.

### Multiplayer
- Host validates commands for every squad.
- Guests cannot command other players' units.
- Rejected orders do not remain visually active.
- Group membership remains player-local.

Run all existing regression tests and the release verifier.

Do not bypass failing tests.

---

## 10. Scope Restrictions

Do not add:

- New units.
- New stages.
- New upgrades.
- New balance systems.
- Procedural maps.
- Roster drag-and-drop.
- Advanced Q/E routing.
- Unrelated refactoring.
- Engine rewrites.

Maintain the current visual style and performance requirements.

Preserve all combat formulas, unit statistics, formation mechanics, tactical behavior, attack taxonomy, and the v4.44 movement refinements.

This update is about **selecting and commanding groups**, not redesigning the underlying game.

---

## 11. Delivery

Release as:

**Veilwards v4.45 — Multi-Selection & Persistent Control Groups**

Upload into a new versioned folder in the established shared Google Drive location.

Provide:

1. `Veilwards_v445_Solo.html`
2. `Veilwards_v445_Itch_Multiplayer.zip`
3. `Veilwards_v445_Complete_Recovery_Kit.zip`

Include:

- Updated AI handoff.
- Source code.
- Build scripts.
- Regression tests and results.
- Release verification.
- Changelog.
- Known limitations.
- Rollback instructions to v4.44.
- Actual desktop and mobile-emulation screenshots.

Do not claim physical Android or live WebRTC verification unless those tests actually occurred.

Stop after v4.45. Do not begin advanced Q/E routing without explicit approval.

## Final design principle

**A control group is a persistent collection of squads, not a temporary selection of HUD slots.**

Players should organize their army once, command it throughout the run, and keep those assignments as the expedition advances.