# Veilwards v4.27 — Phase 2 Playtest Corrections II

**Source baseline:** exact v4.26 modular recovery kit. The original v4.26 playable artifacts are preserved in `rollback/v4.26/`, together with older v4.25/v4.24/v4.23 rollback trees.

## User-requested changes

1. **Wide Slash (Q):** The previous 180° half-circle proved too broad. Superseded by exactly **three successive grid cells directly ahead**, one tile wide. Facing is snapped to the nearest of eight grid directions (including diagonals) for this discrete lane. The same three cells determine cast eligibility, damage, highlighted tiles and cosmetic terrain compression. Damage remains 150%, manual Q, normal cooldown 8s. The visible swing stroke now moves *along the lane*, not in a circular cue.
2. **Wide Slash ripple:** Keep existing fast downward press (.155s) and recovery (.87s), but stagger each successive forward cell by **.34s** rather than the previous short sweep offsets. Visual effect lifetime accommodates the complete 3-step sequence.
3. **Whirlwind (E):** Keeps 360° damage in 2.3-tile radius, 100% per spin and the approved single post-animation ripple even with bonus spin. Its ripple remains centered on Hero and travels **center→first ring→second ring**; downward compression is now **linear .155s** (previously .42s), with next ring beginning when prior is 60% pressed (.093s delay). This specifically addresses sluggish ring descent; does not change Whirlwind damage or animation duration. Recovery remains linear .87s.
4. **Training Ground ACTIVE cooldown toggle:** Off by default and local-sandbox-only. When enabled, Q/E/R/fourth Lone Hero skills and active Warband skills get **1s cooldowns**; existing cooldowns are clamped to ≤1s immediately. Disabling restores normal cooldown for future casts. Does **not** affect ordinary basic attack intervals, passive heal ticks, Kael's 5s coordination timer, autonomous Archer Backup or any campaign/multiplayer progression.
5. **Training menu scroll:** The side panel and nested event list previously had multiple scroll containers, and the live event log rebuilt during scroll. Now the panel is the only vertical scroller; overscroll/anchor behavior is stabilized. Live log rendering pauses while scrolled away from top, with an explicit Refresh log button. This should address the observed shaking but needs real Android confirmation.
6. **Squad selection:** Preserve precise body hits, add a modest central ground circle and an occupied-tile selection fallback. Tapping a unit's feet or its own tile should select it rather than issue an unintended move command. Right-click explicit forced movement and normal empty-tile movement are unchanged.
7. **Unchanged:** Single-target Lone Hero basics; Kael and Archer Backup damage/trigger behavior; pathfinding, camera gestures, network wire version and old stage/shop reward flow.

## QA
- Automated source tests updated for the 3-tile lane, stagger timing, Training toggle, unit tap behavior, and panel scrolling.
- Run `python build.py`, `node --test tools/regression.test.mjs`, then `python tools/verify.py` after packaging.
- Browser/WebGL scene, Android touch/scroll and live WebRTC need human testing. Any static HTML/CSS menu screenshot is *not* proof of combat visuals.
