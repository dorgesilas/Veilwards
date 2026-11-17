# Veilwards v4.28 — Horizontal Wide Slash and 60%-cycle ripples

**Baseline:** v4.27 source, all 146 automated regression tests green. Original v4.27 complete source + release and older v4.26/v4.25/v4.24/v4.23 backups are retained under `rollback/`.

## Exact Wide Slash correction

- The approved "three tiles in front" means a **three-tile horizontal row across the direction of facing** at **one tile forward**, not three deep. For north (+z) facing and a Hero on (8,7), the only damage cells are `(7,8), (8,8), (9,8)`.
- This footprint rotates through eight snapped compass directions, including diagonals, and is shared by hit tests, cast eligibility, skill-area highlights, impact-tile compression and the moving sword stroke.
- The stroke travels **left to right**, never outward as a thrust, and remains a weighty, manual, 150%-damage Q skill with 8-second cooldown.
- Earlier 180-degree arc and three-forward-depth designs are superseded; historical design documents remain archived rather than rewritten.

## Ripple interpretation (user's final instruction)

- A ripple consists of the **entire individual down + recovery** animation, not just its downward press.
- The next tile/ring begins at **60% of the previous ripple's full lifetime**, even when the previous tile is already recovering. Every ripple has its *own* start and finish; there is **no forced overall 2-second completion target**.
- v4.27 per-tile motion was 0.155s downward + 0.870s recovery. v4.28 makes both **15% faster**: downward ≈0.13478s, recovery ≈0.75652s, lifetime ≈0.89130s. Successive starts ≈0.53478s apart (60% of the complete lifetime). All durations are derived from these parameters.
- Wide Slash: left tile -> center tile -> right tile, after the attack stroke. Whirlwind: Hero center -> cardinal inner ring -> outer diamond ring, **once** and only after all of its spin motion, including any bonus spin.
- Both use **linear** downward motion and linear release, affecting only visual terrain. Actual ground/collision remains untouched.
- Both send their `rhythm:'full-cycle-60'` visual event to guests. Game protocol is now **415** (from 414) so host and guest must both use v4.28; wire schema remains 6.

## Non-changes

- Lone Hero basic attacks remain single target.
- Kael's spear-based coordinated attacks and Archer Backup stay unchanged.
- Training active-cooldown toggle, Training Ground logs/reset, squad selection, camera and the older stage/shop system stay unchanged.
- Still NO roguelite draft reward interface or broader progression-system migration.

## Testing and caveats

- `python build.py && node --test tools/regression.test.mjs && python tools/verify.py` from the recovered root.
- The 146 regression tests now cover all eight facing directions, three horizontal damage cells, non-hitting second/third forward rows, a lateral VFX stroke, a 15% faster full-cycle ripple and 60%-overlapping offsets, and preservation of the one Whirlwind post-cast ripple.
- HTML/CSS-only menu screenshots are not live 3D combat validation. Android real gameplay and WebRTC interoperability should be checked before calling the mechanics fully visually verified.
