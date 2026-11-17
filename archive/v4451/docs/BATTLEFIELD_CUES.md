## v4.22.1 — AoE perimeter opacity hotfix (2026-11-04)

- **Only** the shared ability-area outline was softened from **72%** to **38% opacity** and from 1.9 to 1.35 CSS pixels. The fill remains 15%, so the perimeter stays readable but is less dominant. Both use the same existing fade envelope (hold .78 s after start; fade .45 s).
- The selected character's true screen-space silhouette, selected ground circle, enemy lines, and all gameplay are intentionally untouched. Damage radius and 13-cell radial ground compression are also unchanged.
- Shared source file: `src/engine/04_world_camera_and_rendering.part` constants `SKILL_AREA_OUTLINE_ALPHA` and `SKILL_AREA_OUTLINE_WIDTH`. These can be tuned later without changing any gameplay logic.
- v4.22 complete editable rollback is at `archive/previous_v4_22/`. Multiplayer wire protocol remains 414/6. Validate visually on Android and PC.

## v4.21 — Outlined skill footprint and cross-shaped circular abilities

- Successful skill indicator color comes from the caster type. **Fill alpha .15**, **outer perimeter alpha .72**, 1.9 CSS-pixel line. `skillAreaBoundaryEdges(tiles)` omits every side shared by adjacent highlighted tiles. Border follows the actual damage-tile footprint, not the stylized compression footprint. Targeted skills still show exactly one tile; internal tile grid edges are not drawn.
- Start = `SKILL_AREA_START=SKILL_RIPPLE_START=.430s` after cast, hold for `SKILL_AREA_HOLD_TIME=.78s`, then fade over `SKILL_AREA_FADE_TIME=.45s` (end = 1.66s after cast). The hold is intended to remain legible while the ground ripples; both fill and perimeter fade together. Event duration is computed from constants, sent on the existing optional `skillAreas` payload; guest local start clocks remain separate and unchanged.
- The indicator is presentation-only, drawn in the projected 2D FX layer, using ground-height correction for the moving visual columns. It does **not** change damage, pathfinding, collision, cursor picking, or map geometry. Keep other players' skill cues public and their unit orders private.
- The first Lone Hero `Sweeping Cut` and Vanguard `Roundhouse` are **all-around** hit-radius abilities: use `queueTerrainImpact(...,'radial',...)`. They start their terrain ripple at the **center**, then all four cardinal cells together, then eight outer diamond cells. The left-to-right `sweep` helper is only for future genuinely directional attacks. Never regress first skill to `sweep` just because its display name contains the word Sweeping.
- The 97 isolated tests validate the 13-step sequence, directional independence, exterior-only border, increased alpha, mid-ripple retention, expiry, immediate damage, and cosmetic packet behavior. Visual appearance and 4-player performance still need device verification.

# Battlefield cues, ability controls and ripple — v4.20 (2026-11-04)

## Why
Training Ground permits up to 32 deployments. A fixed 260px Lone Hero card previously squeezed up to 4 ability buttons into a few pixels, especially on mobile. Skill compression was also too rapid to read in mixed-player combat. The selected squad used opaque box-shaped floor plates despite its separately implemented screen-space silhouette outline.

## Training Lone Hero controls
- In `src/styles.css`, `.stage.training-active .bar .loneCard` reads `--training-lone-width` and `--training-lone-width-mobile`, assigned from the actual skill count when the card is created (176 + 126 × count px on desktop; 160 + 118 × count px in mobile portrait). `.loneAbilityGrid` reserves at least **112px per button** and can overflow the horizontally scrollable `.bar`.
- Training panel remains on the right, and the game still uses the regular ability list and shortcuts Q/E/R/Shift+F. No special fake Training skill logic or upgrades were added.
- On small portrait screens, players may need to horizontally scroll the bottom roster to reach all four buttons. Touch size should remain usable even at the cost of showing fewer cards at once.

## Selected unit circle
- `drawSelectedUnitCircle()` projects a 36-segment radius-.43 ground circle using the same `project()` function as other 2D cues. A faint interior and thin class-colored edge replace the previous two 3D square/cube plates.
- It appears **only for the locally selected, owned, living squad**, including one Q/E regiment half at a time. It sits slightly above the cosmetic compressed tile top; no changes to hitboxes, silhouette outline, movement commands, camera or network serialization. It is deliberately subtle, not a full-screen glow.
- Do not reintroduce the obsolete `.87`-wide `draw(cube)` selection floor plate in `drawSquad()`.

## Exact ability range highlight
- `skill()` assigns `areaPlan` only after an ability succeeds. `queueSkillArea()` stores `{x,z,radius,kind,color,at,duration}` in `state.skillAreas`, capped at 16 events. `kind:'aoe'` covers ground tiles with **Euclidean distance <= the actual `strikeEnemies(range,...)` radius**, excluding impassable cells. `kind:'target'` covers exactly one tile for Falling Blade / Long Thrust / Bullseye / Focused Mend.
- The tint begins at `SKILL_AREA_START=.395` seconds, after most of the strike animation. It fades across `SKILL_AREA_DURATION=.78` seconds (maximum fill alpha .19 and edge .26, falling smoothly). Color is the caster's class tint. It is visible to all viewers (like the impact itself). NO lingering range tiles or change to damage rules.
- This is **not** the stylized 13-cell compression pattern. The damage radius of Legendfall is 3.2 map units; its visual deformation is still a smaller 13-cell diamond. Mixing those two up would misrepresent gameplay.

## Slower ground compression
- Flash 0.105s, slash 0.300s, ripple starts .430s (unchanged). New `TERRAIN_PRESS_TIME=.155`, `TERRAIN_RELEASE_TIME=.87`, `TERRAIN_IMPACT_DURATION=2.10` (previous .052/.32/1.04). The wave is a deliberate traveling depression with ease-out release; it never rises above original surface.
- Directional slash delay grows to .42s from left to right **relative to caster facing**; center-outward ring delays are .205s per Manhattan ring. Maximum combined visual depth stays .42 tiles; 16 simultaneous impact events maximum.
- Game terrain `heights`, pathfinding, combat damage, target detection, server authoritative coordinates, collision, camera and physics unchanged. Units visual-bob with the projected terrain, as in v4.19.

## Multiplayer and life cycle
- The existing compact `packState()` includes a recent `skillAreas` event array, with no tile list or extra network action. It remains optional under **PROTOCOL 414 / wire v6**. The guest uses a *separate* `guestAreaClock` to begin newly seen short-lived highlight cues on receipt (same technique as `guestImpactClock`); it does not alter authoritative damage or time.
- New encounter, reset and Training Ground clear discard `skillAreas` as well as `terrainImpacts`; simulation prunes expired events. Other player's skill effects are visible but other player's movement orders remain private.
- Old protocol-compatible clients may not display the optional highlight. Do not assume cross-version visual parity without a version lock.

## QA and limitations
- 94 isolated Node tests (not a real GPU/browser capture) cover skill area footprint, target tile vs radius, delayed tint/expiry, immediate damage, wave travel/ease/recovery, local-only ring, CSS scaling, host packet and reset.
- **Manual must-test:** 4-skill Legend in phone portrait and landscape, camera zoom/rotation ring projection, crowd of overlapping skill casts, actual WebGL performance on Android, and host/guest shared AoE tint. No real screenshot was captured for this release.
