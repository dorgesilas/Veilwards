# VEILWARDS v4.44 — THE TACTICAL CONTROL & MOVEMENT REFINEMENT

## Mission

Continue Veilwards development from **v4.43 — Advanced Controls Phase 2**, using the latest Complete Recovery Kit in our shared Google Drive.

**This release is a stabilization and gameplay-refinement update. Do NOT begin multi-selection or Phase 3 yet.**

Read the current AI handoff, architecture documentation, Advanced Controls Implementation Plan, and v4.43 implementation notes before editing.

Preserve the existing Three.js browser engine, modular source structure, multiplayer authority model, and separate Solo/Multiplayer release formats.

The designer has now playtested v4.43 and identified five issues requiring attention.

---

## 1. CRITICAL — Tactical Commands Must Be One-Time Inputs

### The problem

Currently, Attack-Move or Defensive Position can remain armed after the player issues an order.

This creates a serious RTS usability problem: a player may attempt an ordinary retreat or repositioning movement, only for the squad to perform another Attack-Move because that command was still armed.

**The armed command must not persist after use.**

### Separate two independent states

**A. Assigned tactical behavior**

The actual current order belonging to a squad.

Possible values:

- Neutral
- Attack-Move
- Defensive Position

This state persists as appropriate until a new order overrides it.

**B. Armed command**

The player's selected instruction for their NEXT battlefield order.

Possible values:

- Neutral (default)
- Attack-Move
- Defensive Position

This is a temporary input state, NOT the squad's assigned behavior.

### Required behavior

1. All new squads begin with Neutral assigned.
2. The player's armed command begins as Neutral.
3. Pressing or clicking Attack-Move arms Attack-Move.
4. Clicking a valid battlefield target/destination issues that order.
5. **Immediately after the order is successfully issued, automatically rearm Neutral.**
6. The squad continues executing the assigned Attack-Move order. Rearming Neutral must NOT cancel that order.
7. A subsequent ordinary ground click issues a Neutral movement order, overriding the old Attack-Move.
8. Defensive Position follows exactly the same one-time input behavior.
9. Switching between selected squads should not carry over an armed Attack-Move or Defensive command. Neutral should be armed.
10. Clicking a tactical command icon only arms that command; it must not silently change the selected squad's existing behavior.
11. Cancelled or invalid destination clicks should not accidentally issue another order. Handle cancellation consistently and document it.

### Example

- Player selects Kael.
- Player presses Z.
- Player clicks a distant location.
- Kael begins Attack-Move.
- The armed command automatically returns to Neutral.
- Kael's assigned behavior remains Attack-Move.
- Player clicks a nearby safe location.
- Kael receives an ordinary Neutral movement order, cancelling his previous Attack-Move.

**The player must never need to manually switch back to Neutral after issuing an Attack-Move or Defensive order.**

### HUD feedback

Retain the distinction between:

- Assigned-mode outline/count.
- Brighter armed-command highlight.

After issuing an Attack-Move or Defensive order, the brighter highlight must return to the yellow Neutral icon while the appropriate assigned-mode outline remains visible.

Do not make the two indicators visually indistinguishable.

---

## 2. PC Keyboard Shortcuts — Z / X / C

Implement the following desktop keyboard shortcuts:

| Key | Command |
|---|---|
| Z | Arm Attack-Move |
| X | Arm Defensive Position |
| C | Arm Neutral |

These shortcuts must behave identically to clicking the corresponding HUD icons.

### HUD requirements

Add a small, readable shortcut hint directly beside each tactical icon in the existing right-side HUD.

The hints should be:

- `Z` beside the red sword.
- `X` beside the blue shield.
- `C` beside the yellow Neutral circle.

Keep the HUD compact and unobtrusive. Do not expand the entire command bar unnecessarily.

### Important restrictions

- Do not interfere with existing Q/E abilities.
- Do not interfere with camera controls or formation controls.
- Ignore tactical shortcuts while typing in text fields or other contexts where gameplay keyboard input should be suppressed.
- Avoid accidentally firing commands from key-repeat events.
- Preserve touch interaction on Android.

### Future alternative control scheme

The designer may eventually introduce a second layout using:

- A = Attack-Move
- S = Defensive Position
- D = Neutral

That alternative could conflict with WASD camera controls.

**Do not implement A/S/D yet.**

Only implement Z/X/C in v4.44, while keeping the input routing reasonably easy to configure in the future.

---

## 3. Eight-Directional Tile-Based Movement

### The problem

The current pathfinder uses four cardinal directions.

This can create awkward paths and excessive rerouting when following moving targets, particularly the Training Ground Patrol Scout.

### Desired behavior

Maintain the existing tile-based waypoint system, but allow movement between neighboring diagonal tiles.

The resulting navigation should support eight directions:

- North
- Northeast
- East
- Southeast
- South
- Southwest
- West
- Northwest

### Technical requirements

1. Preserve discrete tile-based navigation and the existing movement/momentum character.
2. Add diagonal neighbors to pathfinding.
3. Use geometrically appropriate diagonal travel costs, approximately √2 times the cost of cardinal movement.
4. Prevent diagonal corner-cutting through blocked terrain or occupied impassable spaces.
5. Preserve valid collision behavior for formations and multiple units.
6. Keep actual movement speed consistent across directions. Diagonal movement must not unintentionally increase unit speed.
7. Preserve the rule that units turn before marching, with existing quick-turn exceptions during combat.
8. Avoid introducing excessive pathfinding recalculations.
9. Keep navigation deterministic and compatible with host-authoritative multiplayer.
10. Do not change map scale, tile dimensions, attack statistics, or unit movement-speed balance.

The objective is smoother navigation, NOT faster units.

---

## 4. Fix the Endless Patrol-Chasing Dance

### Reproduction scenario

In Training Ground:

1. Deploy a melee squad, particularly Bran or a swords regiment.
2. Spawn or enable a moving Patrol Scout.
3. Issue an Attack-Move/manual-target order toward the scout.
4. Observe the behavior when the squad is around two tiles away.

The squad can repeatedly chase the scout's changing patrol route without entering a stable attack state, producing an endless-looking movement dance.

### Required investigation

Do not assume eight-directional pathfinding alone will solve this.

Inspect:

- Target acquisition and retention.
- Distance measurement versus actual attack range.
- Attack-range entry and exit thresholds.
- Pathfinding toward moving enemies.
- Pursuit destination updates.
- Path recalculation frequency.
- Unit turning and attack wind-up.
- Potential oscillation between movement and attack states.
- How patrol movement interacts with melee chase.

### Desired result

A melee unit should navigate naturally toward a reachable attack position and attack when it is legitimately in range.

Once in valid range, minor enemy movement or tile boundaries should not repeatedly cancel attacks unnecessarily.

Avoid oscillation caused by alternating pursuit and attack decisions around the same distance threshold.

Where appropriate, improve chase stability using attack-position pathing, sensible hysteresis, and restrained repathing.

**Do not solve the bug by:**

- Increasing Bran's movement speed.
- Increasing sword-regiment movement speed.
- Artificially enlarging melee attack range.
- Teleporting or snapping attackers onto enemies.
- Disabling patrol behavior.
- Allowing attacks against genuinely out-of-range enemies.

A faster enemy may legitimately escape a slower unit. That is acceptable. The bug to eliminate is artificial oscillation or failure to attack when the unit is actually in range.

Ensure the fix applies consistently to other melee units where relevant.

---

## 5. Direction-Independent Walking Animation

### The problem

The designer observed that Bran and the swords regiment show noticeably less movement animation when traveling toward the upper-left and upper-right portions of the screen.

Movement toward the lower-right and lower-left shows more noticeable sprite/model motion.

This makes some walking directions appear to glide or slide.

### Requirements

- Inspect the actual movement-animation implementation and camera projection.
- Make walking animation visible and reasonably consistent across all eight travel directions.
- Preserve existing character silhouettes and simple stylized presentation.
- Preserve formations and unit spacing.
- Keep the animation subtle, readable, and appropriate to Veilwards.
- Do not animate units as walking while completely stationary.
- Avoid foot sliding, excessive vertical bouncing, or exaggerated movement.
- Avoid unnecessary per-frame allocations.
- Ensure behavior is consistent on Android and PC.

Check Bran and swords regiments specifically, then verify that the correction does not break other unit archetypes.

This should be a visual correction, not a combat or movement-speed balance change.

---

## 6. Defensive Position — Improve the Radius Visualization

### Existing approved behavior

Defensive Position uses two distinct ranges:

- **Detection radius: 3 tiles**
- **Maximum automatic pursuit boundary: 4.5 tiles**

These are provisional configurable values.

The designer noticed that the visible defensive bubble appears larger than the area where the squad initially engages enemies.

This is because v4.43 displays the outer pursuit boundary.

**That underlying behavior is intentional. Do not arbitrarily shrink the gameplay radius.**

### Requested refinement

Make the distinction visually clearer while retaining the faint, minimalist style.

- Keep the outer boundary representing the actual 4.5-tile maximum automatic pursuit area.
- Make the outer circle thin and highly transparent.
- Consider an even subtler inner dashed/dotted circle representing the 3-tile detection area when the squad is selected.
- Keep both indicators centered on the fixed defensive anchor.
- Do not let the defensive circles follow the squad while it pursues enemies.
- Avoid two large opaque filled disks.
- Avoid battlefield clutter, particularly on mobile.
- Ensure both circles use the same central configuration values as their associated AI behavior.

If two circles prove visually cluttered, prioritize clarity of the outer pursuit boundary and document the decision.

Preserve the existing placement preview and selected-unit visibility rules.

Do not add additional permanent UI controls for configuring the radius during gameplay. The current requirement is centralized developer-configurable values.

---

## 7. Preserve Previously Approved Tactical Semantics

These rules are important and should not be accidentally changed by the movement refactor.

### Neutral

- Default mode for all existing and newly recruited units.
- Ordinary ground movement should prioritize relocation, not proactively perform Attack-Move behavior.
- Preserve reasonable automatic self-defense and existing combat rules without introducing an involuntary aggressive pursuit order.
- A manually selected enemy can still be prioritized and pursued.
- If that manual enemy dies, stop chasing its former location and return to normal automatic behavior.

### Attack-Move

- Move toward the commanded destination.
- Engage enemies encountered during the advance.
- Resume advancing after engagements.
- A manually designated enemy takes priority.
- If that enemy dies, continue toward the fixed destination.
- The destination must not drift with moving enemies.
- Remain assigned Attack-Move after reaching the destination until explicitly overridden, while avoiding pointless movement/repathing.

### Defensive Position

- Move toward the commanded anchor.
- Engage enemies while advancing according to the existing approved behavior.
- On arrival, defend the assigned territory.
- Automatically acquired targets are restricted by the defensive pursuit boundary.
- Return to the fixed anchor after automatic engagements.
- Explicit manual targeting can override the normal defensive pursuit restriction.
- When the manually targeted enemy dies, continue toward the original designated defensive anchor.
- Never allow enemy movement to drag the anchor to another position.

### Important distinction

**Armed command reset and assigned tactical order are different operations.**

Resetting the armed command to Neutral must NOT prematurely cancel a squad's existing Attack-Move or Defensive Position order.

Only issuing an actual replacement order should do that.

### Formation stances

Keep existing Defensive/Balanced/Offensive formation stances separate from tactical command modes.

Do not replace or merge formation stances with Attack-Move, Defensive Position, or Neutral.

---

## 8. Regression Tests and Verification

Extend the existing regression suite rather than replacing it.

At minimum, test:

**One-time commands**
- Z arms Attack-Move.
- X arms Defensive Position.
- C arms Neutral.
- Successful orders rearm Neutral.
- Assigned squad behavior persists after the armed command resets.
- Subsequent Neutral movement overrides prior Attack-Move.
- Subsequent Neutral movement overrides prior Defensive Position.
- Selecting another squad does not inherit an armed aggressive command.
- New recruits initialize with Neutral.
- Mouse and touch commands produce equivalent behavior.

**Pathfinding**
- All eight directions.
- Correct diagonal costs.
- No blocked-corner cutting.
- No diagonal speed advantage.
- No pathfinding infinite loops.
- Correct path replacement and cancellation.

**Combat pursuit**
- Patrol Scout reproduction.
- Attacks begin when legitimately within range.
- No repeated artificial movement/attack oscillation.
- Fast enemies can still escape legitimately.
- Manual target death produces correct behavior for Neutral, Attack-Move, and Defensive Position.
- Automatic Defensive pursuit respects the anchor and outer boundary.

**Visuals**
- Bran movement in all eight directions.
- Swords-regiment movement in all eight directions.
- Defensive inner/outer circles match their actual configuration.
- Indicator positioning does not drift with the squad.
- Icons and keyboard hints remain usable on desktop and touch layouts.

**Multiplayer**
- Maintain host authority for movement and combat orders.
- Prevent stale or rejected guest orders from creating misleading visual state.
- Preserve synchronized tactical behavior.
- Do not assume live WebRTC has been tested unless it actually has.

Run the entire regression suite and existing release verifier. Investigate any failures rather than bypassing them.

Perform browser smoke tests if available, including mobile viewport/touch emulation. Record the actual testing environment and any remaining limitations.

---

## 9. Strict Scope Restrictions

This release must NOT introduce:

- Multi-selection.
- Ctrl+1–4 control groups.
- Shift+1–4 group assignment.
- Regiment Alpha/Bravo group filtering.
- New Q/E skill-routing behavior.
- New upgrades, units, stages, or balancing.
- New formation systems.
- Unrelated shop UI refactoring.
- A rewrite of the engine.

Keep the code modular, documented, and maintainable for future AI-assisted development.

Prefer focused changes over widespread rewrites.

Preserve existing combat calculations, hero abilities, secondary-attack rules, upgrade mechanics, and multiplayer compatibility.

---

## 10. Delivery Requirements

Name the resulting release **Veilwards v4.44 — Tactical Control & Movement Refinement**.

Create a new versioned folder in the established shared Google Drive location.

Deliver the three standard artifacts:

1. **Veilwards_v444_Solo.html** — standalone Solo build without multiplayer controls.
2. **Veilwards_v444_Itch_Multiplayer.zip** — itch.io-compatible multiplayer build.
3. **Veilwards_v444_Complete_Recovery_Kit.zip** — complete source, documentation, tests, build tools, and recovery material.

Include:

- Updated AI handoff.
- Clear changelog.
- All regression-test results.
- Release verification results.
- Rollback instructions to v4.43.
- Explanation of the Patrol Scout root cause and actual fix.
- Any remaining known issues.
- Actual gameplay screenshots of the updated desktop and mobile HUD.

Do not claim to have tested physical Android hardware or real multiplayer networking unless those tests actually occurred.

**Stop after implementing v4.44. Do not proceed to multi-selection without a new instruction.**

## Final design principle

**Tactical behavior may persist. Tactical input must not.**

The player should be able to command an attack, then immediately retreat with an ordinary ground click, without fighting the control system.

Movement should be deliberate, readable, and consistent—not a battle against the pathfinder.