# Game design and mechanics snapshot — v4.8

**Genre:** accessible RTS/tactical roguelite with controllable block-like squads and ceramic/miniature figures. Hero-led formations, army development, and defending a central beacon. Plays solo, solo with optional bots, or WebRTC multiplayer hosted by a player.

## Match loop

1. Select number of solo AI companions (0–3) **or** host/join a multiplayer room with up to four players.
2. Opening draft: pick **Lone Swordsman** (strong single unit), **Hero squad**, or **Regiment** from randomized offers.
3. Defend the beacon against a wave; micro-control movement, formations, and abilities.
4. Visit the **Supply Caravan**: recruit, upgrade, promote a lone swordsman, retire units, or save supplies.
5. Press Ready to begin the next wave. After surviving all three waves and the final ready/finish action, complete the run.

Beacon starts at 220 HP (`makeState`). A run ends in defeat if the beacon falls or every squad is routed. There are currently **three waves**. New persistent progression, saves, and proc-gen stages are not implemented.

## Starting hero specifications

| Character | Source `type` | Role | Base HP | Damage | Range |
| --- | --- | --- | ---: | ---: | ---: |
| Bran | `vanguard` | AoE melee | 185 | 19 | 1.5 |
| Kael | `lancer` | Two-tile spear | 169 | 31 | 2 |
| Wren | `archer` | Four-tile bow | 125 | 28 | 4 |
| Mira | `healer` | Three-tile single-target heal | 140 | 0 | 3 |

**v4.6 availability:** The opening draft intentionally only rolls `vanguard`, `lancer` and `archer` so the first squad can attack. From the first Supply Caravan onward, every player gets a guaranteed 3-supply **Mira + Squad** recruit option (one deployment slot), alongside one offensive hero and one regiment. Mira heals allies and has no damage. Army/regiment roles also include `knight`.

## Defensive crystal healing zone

The crystal at tile `(6,5)` passively restores **5 HP per game-second** to each living, non-retired allied squad with Euclidean distance **≤ 2 tiles** during combat. All players' units benefit; the host applies healing so multiplayer values synchronize automatically. Enemies, fallen squads, and the crystal itself are not healed. The radius covers 13 tile centers (no blocked tiles in the current map). A faint mint ground overlay shows the safe area.

## Formation multipliers

| Formation | Source key | Outgoing damage | Incoming damage | Movement speed |
| --- | --- | ---: | ---: | ---: |
| Shieldwall | `shield` | ×0.76 | ×0.70 | ×0.82 |
| Balanced | `balanced` | ×1.00 | ×1.00 | ×1.00 |
| Spearhead | `spear` | ×1.32 | ×1.45 | ×1.25 |

In design language: Defensive = hero behind soldiers, Balanced = hero centered, Offensive = hero ahead; historical gameplay data currently uses these numeric multipliers and a visible formation arrangement. Avoid assuming detailed hitboxes per soldier: combat is calculated at the squad level.

## Deployment and upgrade economy

- **Four deployment slots per player.** Hero squads/regiments consume one slot; a lone swordsman begins at two and can be promoted to occupy three or four. A regiment represents two independently moving detachments but one slot.
- Supply Caravan gives **+3 supplies per wave** to each player (`enterShop()`). Purchasing a hero/regiment offer costs 3, leveling a deployment costs 2, promotion of a lone swordsman costs 3, and retiring costs 2.
- Upgrades increase damage and HP; hero upgrade can add an ability mutation. Promotions increase strength and unlock additional lone skills.
- Formation switching is for hero-style squads; regiments have different control/display constraints.

## Wave scaling

Base enemy counts for solo are **[3, 6, 10]** across waves 1–3. Scaling with human players plus bots uses factors **[1.00, 1.75, 2.25, 2.75]** for 1–4 participants, rounded to whole enemy counts. Counts increase; enemy base damage/HP do not scale via this formula. Roster changes apply to the *next* wave because `wavePlan` is locked when a wave starts.

## Solo bots

Each bot drafts automatically, chooses/shop-spends supplies, readies, and reacts approximately once per 1.05 game seconds. Simple heuristic: pursue nearest threats, fire abilities when in range, guard anchors when idle. **Rule-based, prototype AI; not machine learning.** Bots occupy participant slots for scaling.

## Controls (current code)

- **PC:** left click on squad to select; left click destination to move selected squad; right click destination to force movement; keys 1–4 for squad slots, Q/E/R/F for abilities, Z/X/C for formation, H to hold, Space/Esc for pause.
- **Touch:** pointer interactions on battlefield and bottom unit bar; formation tap/hold popup. In the source, holding a formation control around 350 ms opens a radial-style selection popup.
- **Desktop/mobile UX expectation:** compact pointer-driven controls for PC, larger touch-friendly controls on mobile, preserve gameplay area. Responsive 16:9 scene and HUD already exist, but real-device testing is still required.

## Art direction

Painted low-poly ceramic/chess-piece silhouettes with matte colors, hard directional light/shadows, readable team ownership and a glowing, rotated hexagonal plumbob. Own forces display class colors; other players' allies are tinted by owner (cobalt, crimson, lime, magenta). Both use the same combat objects. Visual reference image supplied in `reference/` is a **preview**, not confirmed native game-render capture.

## Long-term design interests (not implemented)

More stages and encounters; more unit classes and different soldier layouts; more upgrades and specialization; maps with different obstruction/height patterns; possibly terrain displacement/procedural generation; multiplayer expansion with mobile performance in mind. Requirements should be checked against simulator/grid assumptions before implementation.

## v4.7 movement feel rules

- **Movement is a commitment:** units accelerate to marching speed, slow or stop for hard turns, and brake to rest. Unit type affects base pace; speed builds should still grow into the late-game fantasy of extreme mobility, not be permanently capped.
- **Combat is responsive:** rapid autonomous body-facing towards nearby enemies or attackers; no required manual facing controls. Attack-facing does not reorder hero/soldier stations.
- **Hero + soldiers:** Shieldwall = hero in rear and frontline ahead, Spearhead = hero ahead and soldiers rear, Balanced = hero central. Turning 90° or 180° causes each member to relocate; a 180° exchange is choreographed, not a rigid rotation. These are visual stations around a single squad center/hitbox.
- **Exceptions:** lone heroes have no ranks; regiment detachments pivot rather than simulate hero/frontline exchange. Knight regiments have a mounted march bonus.
- **Archer shots:** bow projectiles are visually ballistic/parabolic, but damage remains immediate; a future full projectile hit/dodge mechanic would require a separate combat design decision.

## Enemy march pacing and public path forecast (v4.8)

The existing enemy base HP/damage/rate/speeds are unchanged, but visible travel now uses the accelerated tile marcher and role-specific multipliers. Grunts: base `speed=1.2`, `pace=.86`; brutes: `speed=.82`, `pace=.86` with slower acceleration/turning; swift: `speed=1.8`, `pace=.91` with rapid acceleration/turning. These values are first-pass tuning and should be checked against player pace and crystal healing.

A faint coral dashed line previews the next two actual pathfinder waypoints from each approaching enemy. Show up to ten closest threats, coalesce duplicate near-identical segments, and omit during noncombat phases. This is a *public telegraph* on all clients, unlike each player's private own-squad destination paths. Enemies can change destinations when a target becomes available, so do not portray the preview as a permanent script.
