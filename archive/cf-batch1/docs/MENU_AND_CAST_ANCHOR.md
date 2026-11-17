# Veilwards v4.22 — Title menu & cast-anchored skill effects

## Title screen
- `src/index.template.html` contains `#mainMenu` and its `.menuMinimal` panel. Display title `VEILWARDS` and subtitle `RTS - Roguelite` only. Preserve the `soloAiCount`, `startTraining`, `startSolo`, and `startMultiplayer` element IDs because scripts bind them directly.
- Menu-specific responsive styling is at the end of `src/styles.css`, scoped to `#mainMenu` so draft, shop, intermission and other panels are unaffected.
- Solo hides the Multiplayer button at runtime as before; the remaining menu still uses the same `aiSettings` dropdown and click handlers. Do not reinsert the removed promotional paragraphs during future UI changes.

## One-shot skill origin (no follow)
- `queueTerrainImpact(caster,kind,radius,center)` in `src/engine/03_pathfinding_ai_and_combat.part` creates **numeric** `castX`/`castZ` fields at the instant the ability fires, including targeted ability centers. Keep them immutable by convention.
- `queueSkillArea(caster,area)` snapshots independent `castX`/`castZ` values for the area cue. They deliberately use the skill's real **damage footprint**, whereas the terrain compression can use a separate stylized cross/diamond wave.
- `impactOrigin(event)` returns the captured coordinates; for older events, it falls back to x/z. `impactTileTime`, `skillAreaTiles`, and `renderSkillTimelineFx` consume this helper. No render animation should read the live caster's coordinates after an event is queued.
- Guest snapshots pass both new fields through the existing cosmetic event records with no protocol/wire-version change. `visualGuestImpacts` keys events by the **cast-time origin** and still adjusts a **visual time** only; do not recompute coordinates from synchronized squad snapshots.
- The world positions are fixed, but **camera panning/following** naturally changes their screen positions because `project()` uses the current view. That is expected and does not mean the effect is following the caster.

## Timing and performance
- Existing timings remain: upward flash ~0.105s, slash/circle ~0.300s, compression begins ~0.43s after cast, and area cue has its independent fade. Tile collision and physical terrain heights are unchanged.
- These effects are cosmetic; damage still occurs immediately. The snapshot impact list stays capped at 16 to limit networking/mobile overhead.

## Regression checks
- `tools/regression.test.mjs` tests the minimal menu and preserves AI/options buttons, moves a caster immediately after skill use and deliberately mutates legacy x/z fields to ensure castX/Z anchors both ripple and outline, projects the actual pre-ripple animation from the cast point, and checks a targeted skill whose enemy later moves.
- Run `python build.py && python tools/verify.py --baseline`; manual WebGL, Android and live P2P tests are still required.
