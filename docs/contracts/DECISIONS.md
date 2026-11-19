
## v4.34 — 2026-11-07

Phase 2 general upgrade expansion: Lone Hero Damage Training (+10% additive per rank up to +50%, all damaging actions); Wren Piercing Strike (every fifth Main Attack replaces normal with one five-tile line for 70% effective Warband power per enemy, already casualty-scaled); Regiment Inspired Strike (every third Main Attack independently for Alpha/Bravo; 10–40% surviving power; center Main impact + FOUR cardinal neighbor Secondary splash, kills do not cancel). Normal odd-stage rewards and Training Ground both support all three. **174/174** source-level tests green. Multiplayer protocol 434 and room app ID v434. Performance optimization and Ascension deliberately postponed. Details: `docs/PHASE2_GENERAL_UPGRADES_v434.md`. Real-device WebGL/Android/WebRTC QA pending.

## CURRENT v4.33 — 2026-11-07

Solo AI scheduling/path safeguards, nearest-target update reductions, fewer shadow-casting accessories while preserving all soldier models and animations, plus sustained-FPS diagnostics in the existing combat HUD. Regression suite **169/169 passed**. Protocol 433 / wireVersion 8 / checkpoint schema 2. Root cause of original ally freeze and performance improvement on Android/4-player multiplayer require real-device verification. See `docs/AI_AND_PERFORMANCE_v433.md`. Full v4.32 rollback at `rollback/v4.32/`.

## CURRENT v4.32 — 2026-11-07

Unified three-card random shop (recruit Warbands/Regiments or promoted Lone Hero), single-use offers, player-independent shop rolls, confirmation/Cancel before spending, roster retirement side menu and discounted rerolls when an unpurchased offer becomes invalid. Separate odd-stage general upgrades and +3 wave supplies remain intact. Rerolls currently use provisional **2 supplies** (discounted **1 supply**). One +1-supply fallback per wave shop when the eligible distinct offer pool has fewer than three options. Protocol **432**, wire version **8**, checkpoint schema **2**. **164/164** automated checks pass; Android/WebGL/WebRTC device testing still pending. See `docs/PHASE2C_THREE_CARD_SHOP_v432.md`. Full v4.31 rollback now included in `rollback/v4.31/`.

## v4.31 Phase 2B decisions
See `PHASE2B_CONFIRMED_DECISIONS_v431.md` for user-confirmed rules 31–45. Previous decisions remain in effect.

## v4.31 Phase 2B decisions
See `PHASE2B_CONFIRMED_DECISIONS_v431.md` for user-confirmed rules 31–45. Previous decisions remain in effect.

- **2026-11-04, v4.23:** Use compact per-player keyboard roster numbering independent from deployment capacity; prioritize newest heroes in HUD, keep regiment Q/E pairing, never mutate squad IDs for display ordering. See ROSTER_SELECTION.md.

## v4.22 UI and skill VFX decisions
- Keep the opening menu intentionally minimal: VEILWARDS, RTS - Roguelite, AI dropdown, existing play options only. Do not remove functionality.
- Terrain impact visuals are *one-shot in world space*, not glued to the caster. Snapshot world origin at skill use and use it for all delayed visuals.
- Preserve world-space anchor even when camera follows a moving hero; screen projection can change with the camera.

## Decision — 2026-11-04 — v4.21 readable combat AoE timing

All-round attacks must use center-first, cross/ring terrain VFX even if their naming suggests a sweep. `Sweeping Cut` and `Roundhouse` are mechanically radial; reserve left-to-right only for genuinely directional arcs. The **real attack footprint** is highlighted with a low-opacity fill and stronger external perimeter without interior tile seams. Delay fade until midway through the terrain wave for other-player readability; preserve presentation-only semantics and existing protocol. Document any new directional ability explicitly.

## Decision — 2026-11-04 — v4.20 readable combat cues

Show the **actual** skill footprint with a separately timed low-opacity overlay, rather than treating the cinematic 13-tile compression diamond as the game mechanics. All effects cosmetic. Keep the existing silhouette outline and replace only the ground selection *box* with a circle. Prefer wider scrollable Training Lone Hero cards to four unusably narrow ability buttons. Maintain PROTOCOL 414/wire v6 with optional event fields, no extra authority or damage change.

## Decision — 2026-11-04 — v4.19 Training Ground

Keep Training Ground separate from the roguelite Run Controller and multiplayer sessions. Reuse the real combat loop with `state.training=true`, flat visual/navigation terrain, no victory/failure waves, and unkillable dummy flags instead of fake huge numeric HP. Leave abilities usable while disabling draft, shop and upgrades. Training spawner allows arbitrary local unit types but imposes model-count safety caps for mobile. Normal map and P2P protocol remain unchanged. Track all sandbox lifecycle in `07b_training_ground.part` and explain it in `docs/TRAINING_GROUND.md`.

## v4.18 — Presentation-only skill impact sequence

Keep damage immediate and authoritative, while staging a 0.105s flash, 0.30s slash/circular VFX and post-slash ground depression. The user's provided diagram is a **13-cell** diamond with three Manhattan-distance rings (1/4/8), not a 3×3 square. Larger radial skills use the diamond; small target impacts use only inner rings; `square9` stays exact for a future 3×3 spell. Do not modify actual tile heights/physics or add camera shake. Preserve Android performance bounds and v4.14 multiplayer protocol. Full parameters in `TERRAIN_COMPRESSION.md`.

## v4.16 — RTS-style camera focus

Use double-press number/double-tap unit icon for one-off camera centering; preserve F for continuous follow. Do not change zoom or formation/attack logic. Keep portrait taps selection-only to avoid unintended ability casts. All camera state remains viewer-local.

## v4.15 decision — Local Selected-Unit Focus Camera

- `F` toggles a closer orthographic camera following the selected **owned living** squad. This is strictly viewer-local; all combat, network and unit movement remain unchanged. Second `F` eases to original pose (no snap); manual pan or Home drops follow. Selecting another own unit retargets automatically.
- **Shortcut collision:** Previously F was the 4th ability for a 4-slot Lone Hero. Remap only that skill to `Shift+F`, retaining the UI button, because F has the clearer standalone camera intent. Other Q/E/R skills unchanged.
- Add an accessible touch `◎` follow button rather than making camera focus PC-exclusive. Do not build a third-person action camera that changes movement or attacks without a separate design decision.
- Same PROTOCOL 414/wire v6 as v4.14, because only local rendering/input mappings changed.

## v4.14 decisions (November 4, 2026)

1. **Build the run architecture before the node map.** Two encounters on the same stage prove a useful transition without freezing campaign design or inventing a procedural map.
2. **Live encounter state remains mutable and host-owned.** Long-lived fields are copied to an explicit, versioned checkpoint only at the boundary. Future relics/upgrades extend the allowlist deliberately.
3. **All active players must be ready** at intermission; AI companions are automatically ready. No voting/tie-break yet.
4. **No forced healing/resurrection on stage travel.** Surviving HP carries, defeated squads remain defeated, and the crystal/temporary effects reset.
5. **Regiment visual clarity:** five independent ceramic figures per living detachment, center figure carries a slightly enlarged banner; no giant hero. Soldier losses remain represented in abstract stats/HP rather than removing rendered members, avoiding ambiguous figure counts.
6. **v4.14 metadata and network:** host-only checkpoint; guest-safe run metadata; intentionally break network protocol to 414/6 as run phases changed.

# Decision log and preservation constraints

This file records choices to retain across new chats. Entries describe through v4.8 and the user's expressed future direction; not all future features are already implemented.

| ID | Decision / requirement | Why it matters | Status |
| --- | --- | --- | --- |
| D-001 | **Single shared gameplay source** and two outputs: standalone solo HTML; itch.io multiplayer ZIP | Prevent edition divergence | Implemented v4.4 |
| D-002 | Target both Android browsers and desktop browsers, with PC/Android multiplayer together | UI, graphics load, WebRTC and controls must be cross-device | Design requirement; needs real QA |
| D-003 | Solo may run with 0–3 rule-based AI allies | User can experience 1–4 side composition without peers | Prototype in v4.4 |
| D-004 | Keep the 16:9 battlefield and adaptive HUD, compact PC controls and touch-sized mobile controls | Maximum scene visibility without losing usability | Ongoing UX constraint |
| D-005 | Provide a real screenshot or explicitly labeled preview for future visual builds | Easier visual review on phone; avoids misrepresenting concept art | Release requirement |
| D-006 | Host authority for multiplayer combat; guests may predict movement visually | Reduces divergence and order latency | Implemented v4.4, still to validate on real networks |
| D-007 | Retain old stable builds and archive original project, with source maps and handoff docs | Memory and chat history are not reliable source control | Recovery kit, Nov 3 2026 |
| D-008 | Pursue more stages/units/upgrades/terrain varieties without abandoning browser stack | Extensibility goal | Planned, not engine ceiling |
| D-009 | Do not replace squad/block control with individual-soldier micromanagement without deliberate design review | Core of Mist Sequence-like inspiration | Design constraint |
| D-010 | **v4.4 recovery organization pass must not alter gameplay** | Reduce regression risk before feature expansion | Archived original SHA-256 preserved |
| D-011 | Movement path presentation is low-opacity, unit class-colored and **local-player-only** (all their currently moving squads) | Allows tactical planning without exposing allied commands | Implemented v4.5 |
| D-012 | On-field deployment badges show stable slot numbers, regiment A/B suffixes and P-number for other owners | Lets players map units to HUD without slot collision | Implemented v4.5 |
| D-013 | For regiments, selected slot `Q` means Alpha, `E` means Bravo; normal Q/E abilities on heroes retained | Faster hardcore micro without dynamic slot renumbering | Implemented v4.5; Shift+slot retained |
| D-014 | Reduce path prominence: alpha 0.13, slow dash drift, dim class-colored destination tile; still viewable by its owner only | Tactical clarity without motion distraction | Implemented v4.6 |
| D-015 | Crystal has a two-tile passive support zone, 5 HP/second for all living allied squads, controlled by combat host | Last-stand counterplay; no resurrection or objective repair | Implemented v4.6 |
| D-016 | Make Mira available as a guaranteed three-supply hero + squad shop recruit, not an initial non-attacking sole unit | Restore intended healer role without soft-locking wave one | Implemented v4.6 |
| D-017 | Deliberate turn-and-accelerate marching; heroes and mounted groups move faster, but endgame builds can eventually achieve extreme mobility | Tactical positioning should matter without permanently forbidding high-speed power fantasy | Implemented v4.7 first tuning pass |
| D-018 | Units face combat targets/attackers much faster than they turn to march; threat-facing never forces formation rank reposition | Avoid burdensome micro while retaining positional strategy | Implemented v4.7 |
| D-019 | Hero + squad formations independently change member stations for hard turns; 180° ranks cross with passing lanes; lone/regiment exempt | Formation should not behave like a rigid sliding object | Implemented v4.7 procedurally |
| D-020 | Archer shots visibly fly in a parabolic arc, retaining host-immediate damage for now | Physical readability without network/damage regression | Implemented v4.7 |
| D-021 | Version multiplayer wire/protocol/app ID when compact schema changes | Prevent joining incompatible versions | v4.8 uses wire v4, PROTOCOL 48 |

| D-022 | Enemies share deliberate marching/turning and movement acceleration with allied units, but brute and swift profiles remain different | Tactical path planning should feel fair and enemy identity must remain readable | Implemented v4.8, tuning provisional |
| D-023 | Show only a short very dim *public* enemy intent line, without stacking many identical paths | Telegraph enemy approaches while avoiding clutter; friendly player path privacy unaffected | Implemented v4.8, max ten routes |

## Deliberately unresolved

- How many distinct stages after three-wave prototype? Continuous map, wave breaks, branching stage routes, or roguelite act map?
- Whether procedural maps should change tile obstacles/heights only or require deformable terrain rendering and pathfinding updates.
- Save/load / deterministic random seeds, and whether a run needs reconnect or resume handling.
- Whether Mira should later appear in more advanced starting drafts *alongside* an offensive force (currently guaranteed only after wave 1).
- More advanced bot tactics and skill choice, without moving gameplay authority off host.

## How to record a new decision

Append the next numbered row with date, user request/decision, and whether implemented. Avoid presenting brainstormed ideas as shipped features. Record code location in `SOURCE_MAP.md` when applicable.

| D-024 | Stagger hero and soldiers into a new hero-led stance, maintaining continuity on rapid repeated stance changes; stats remain immediate | Express tactical formation shifts without delaying command response | Implemented v4.9 |
| D-025 | Extend and slightly clarify public enemy approach lines while capping duplicate clutter; preserve local player-path privacy | Existing two-tile 0.095-alpha previews were imperceptible at normal game zoom | Implemented v4.9 |
| D-026 | Only selected unit gets ground selection and its destination tint; remove permanent regiment glow | Unselected unit floor lighting obscures what the player has selected | Implemented v4.9 |

| D-027 | Prioritize tapping a visible squad member or field badge over ground movement; use rendered formation stations for hit-testing, remember pointerdown target | Prevent accidentally ordering the old squad to move when tapping moving or spread-out soldiers, on desktop and touch | Implemented v4.10 |
| D-028 | Show slot number plus Q/E on regiment detachments (instead of A/B) | Match established regiment shortcuts while preserving numbered slot identification | Implemented v4.10 |

| D-029 | Use screen-projected, torso-centered elliptical hit areas rather than full-height capsules; overhead labels are display-only | Avoid selecting units in front through spear tips while keeping individual soldier clicking practical on PC/Android | Implemented v4.11 |
| D-030 | Keep wire v5 / PROTOCOL 410 for a client-local input patch | Enable v4.10/v4.11 mixed-version co-op without unnecessary network partition | Implemented v4.11 |


## v4.12 visual clarity decision
- Do NOT replace other owners' models with simple dots. Simplify only overhead names/slot badges.
- Only local owner should see an on-figure selected outline; the other-owner appearance remains fully modeled and team-tinted.
- Treat object occlusion as a viewer-local material presentation effect. It must not modify collision, terrain height, network state, or fog of war. Do not mutate shared Three.js materials per tile.
- Preserve staggered body moves and a clear front/rear rank exchange, even when performing a 180-degree march turn.
- Do not embed historical recovery ZIPs recursively in new recovery kits. Preserve an immediate non-nested source/binary rollback plus v4.4 baseline.

## v4.12.1 selection rim render-order decision

Keep the outline as a narrow opaque, depth-tested back-face shell rendered *before* regular character models. Avoid transparent, after-model outlines: they appeared to cover and inflate the figure. Maintain unaltered character geometry and no other player outlines. Keep selectable torso hitboxes independent of outline meshes.

## Selected unit outline strategy — v4.12.2

Do not approximate a silhouette with enlarged models. The outline effect should not change the body color/size. Chosen implementation: off-screen selected unit mask + edge-only WebGL composite. Only locally selected live figures included, no weapons/slot labels; GPU work only when selected, reduced resolution for touch. Android/WebGL QA still required. Previous outline method deprecated.

## v4.13 — camera and larger static stage

- Keep an **orthographic 3D orbit camera**, not switch to a new rendering engine. Camera state is viewer-local; gestures must not emit move orders.
- Expand authored stage now (13×10 → 19×15); defer procedural generation and geometry deformation until maps are data-driven and validated for connectivity.
- Preserve full 3D unit appearance, local selection screen-space outline and other-owner HUD dots.
- Version network APP_ID/PROTOCOL to 413 because world dimensions and crystal location changed; wire field layout unchanged.
