# Veilwards v4.25 — Phase 2 Training Prototype

## Implemented in the experimental playable source
- New manual Lone Hero Wide Slash (180°, radius 2, 150% of current normal attack power, 8s cooldown) and Whirlwind (360°, radius 2.3, 100% per spin, 12s cooldown). Timed windup/impact, cooldown at cast, misses possible, movement paused and resumed. Existing basic attack executes before a queued skill. No auto-casting by AI. No universal stand-still attack rule.
- Additional Whirlwind Spin upgrade adds one Secondary full-damage spin. Rechecks targets at second impact and does not increment Main Attack counter.
- Kael Coordination upgrade: per-Kael five-second readiness starts at combat start; next basic spear hit selects farthest enemy within his 2-tile range. If living target remains and there are same-owner eligible nearby allies, one Secondary attack per allied Warband/regiment half; range/damage/scoping constraints enforced. Ranged follow-ups use 0.58-second travelling presentation and delayed authoritative damage; a dead target avoids later hits. Portrait ready cue and brief field pulse.
- Archer Backup upgrade: replaces one rear model per melee detachment, mirrored across halves. Independent bow-target selection and rate; Secondary attacks apply 50% of detachment damage. Last-survivor archer rule. Restored from healing or upgrade change.
- Training Ground: grant/remove before recruitment and during combat, Reset All Upgrades, Reset Combat Test, invincibility toggle preserving full calculated damage in logs, collapsible upgrade list and log with combined kind/unit/event/upgrade-source filters and expandable entries.
- General upgrades are **enabled in the registry** so that future stage draft mechanics can use them, but stage offer UI remains disconnected in this v4.25 milestone.

## Formula / implementation assumptions (do not silently rebalance)
- The existing `s.damage` for each Warband/Regiment is treated as its **five-member combined damage** at full strength. Kael Secondary participant power is pro-rated by surviving members (hero plus soldiers for a Warband; melee members for a Regiment). This retains full-health baseline attack power rather than inventing individual soldier stats. Actual base attack power and troop balancing remain unchanged.
- Weighty animation timings are provisional cosmetic timings (Q windup 0.37s/total 0.77s; E first spin 0.42s and extra 0.26s after). Cooldown values are approved.
- No new enemy-selection gesture. `selectedEnemyId` can be set by future targeted-selection UI; when absent the current `bodyHeading` is used for Wide Slash, matching the interview's fallback rule.

## Tests / delivery limitations
- 135 isolated Node regression tests pass, including 12 dedicated Phase 2 cases.
- `node --check` for game module passes. Existing transport protocol 414 and wireVersion 6 retained, with a backward-compatible optional top-level `coordinationDueById` visual cue.
- Screenshots provided are of **actual HTML/CSS menu layouts with JavaScript disabled**, not a live WebGL combat or multiplayer verification. The provided browser runtime blocks local page navigation; real Android, desktop WebGL and WebRTC hardware checks remain necessary.
- Original v4.24 playable release and v4.23 historical rollback are retained in the recovery kit.

## Follow-up review checkpoint
Test real input latency and animations, coordinated ranged arrow timing, action readability, and log behavior on Android+desktop before implementing the odd-stage general-upgrade draft (no timer, owner-local choices). Do not add full Ascension, Guild, Hope of the World, or broad stat balance.
