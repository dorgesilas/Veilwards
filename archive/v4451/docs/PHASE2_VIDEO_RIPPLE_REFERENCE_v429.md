# Veilwards v4.29 — Video-referenced skill-ripple animation

Source: two user-supplied gameplay-style animation references and a speed graph, received 2026-11-06. These are **reference videos**, not captures of Veilwards itself. Preserve raw videos under `reference/user_video_*.mp4` and the image under `reference/user_speed_graph.png`.

## What was actually visible

- The colored demonstration shows four cohorts: red center (1 cell), cyan/blue cardinal cross (4), yellow diagonal corners (4), and purple further-out cardinal cross (4). That totals **13 visibly colored tiles**, although the user described the effect as nine tiles. The implementation follows the four colored cohorts as shown; the colored tile-count ambiguity remains open for review.
- The second video demonstrates a **three-step** depression and recovery pattern. Wide Slash continues to use three consecutive horizontal tiles, from left to right relative to the Hero's facing direction, as approved in v4.28.
- The velocity graph shows a sharp first acceleration/depression followed by a smaller, softer decelerating rebound. v4.28 used LINEAR down/up, which looked noticeably slow. We now use two smooth non-linear phases.

## Implementation (cosmetic only)

- Red stage 0: center. Blue stage 1: four cardinal neighbors. Yellow stage 2: four diagonal neighbors. Purple stage 3: cardinal tiles two tiles away. No new combat damage area; Whirlwind still hits by its unchanged Euclidean range (2.3).
- Each tile's action is a fast `0.095s` press followed by `0.230s` soft recovery (`0.325s` total). Next cohort starts at `60% * 0.325s = 0.195s` after the preceding cohort. All four stages finish independently; no forced 2-second duration.
- **Ease shapes:** down displacement fraction `u^3 * (4-3u)` (peaked velocity late); recovery returned fraction `1-(1-u)^3*(1+3u)` (early smaller rebound velocity hump, long gentle tail). These are **estimated presets inspired by the uploaded reference**, not measured camera/Bezier points copied exactly from its animation editor.
- Wide Slash keeps its three transverse cells and its one-time terrain ripple after the sword stroke; each starts 0.195s after the prior one.
- Whirlwind still triggers exactly one post-cast terrain ripple after all its spin motion (including bonus spin). The ripple's new four groups replace the previous center/inner/combined-outer three-group timing. No damage, cooldown, camera, selection, or movement change.
- The new visual rhythm is stamped as `video-cross-60` in host-authoritative snapshots. Multiplayer protocol 416 replaces 415; all players need the same release. Existing packet schema stays 6.

## Validation

- 148 isolated regression tests, including group counts 1/4/4/4, exact ripple order/delay, eased press/recovery, no unrequested tile movement, and preserved original Phase 2 combat mechanics.
- A code-derived GIF preview (not a live browser/WebGL screenshot) is included under `reference/`.
- **Not verified:** real Android WebGL appearance, actual display refresh cadence, live WebRTC, comparison against the reference played in the same engine. Please review the visual rhythm before treating this as final.

## Rollbacks

v4.28 full editable release snapshot added at `rollback/v4.28/`. Existing v4.27/v4.26/v4.25/v4.24/v4.23 remain untouched.
