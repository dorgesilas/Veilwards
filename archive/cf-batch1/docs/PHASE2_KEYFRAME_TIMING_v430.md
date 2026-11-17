# Veilwards v4.30 — After Effects keyframe timing correction

User confirmed the exact ripple cohort offset: **5 frames at 29.97 fps**, not 60% of the previous motion cycle. The v4.29 approximation was too fast.

### Keyframe mapping (from user's original AE timeline)

- Individual tile/group initial position at relative frame **0**.
- Tile/group lowest position at relative frame **10**.
- Return to original position at relative frame **41** (10 frames downward plus 31 frames recovery).
- Successive groups start at relative frames **0, 5, 10**, and for Whirlwind's fourth group **15**.
- In seconds: downward **0.33367**, recovery **1.03437**, group offset **0.16683**. Total per-tile motion **1.36803**.
- Easing retains the reference-inspired sharp downward peak and soft trailing rebound from v4.29; only temporal keyframe spacing changed.
- Overall Whirlwind final ripple lasts the final group start (15 frames) plus the final group's own complete 41-frame cycle (total 56 frames), not a fixed 2-second target. Its existing post-cast 0.43 s visual lead remains unchanged.
- Wide Slash repeats this timing across its three horizontal tiles with starts 0/5/10 frames. Combat hitboxes, damage, cooldowns and skill activation are unchanged.

### No gameplay scope change

- Training Ground-only active cooldown option, Kael's spear-based Coordinated Attack, Archer Backup, and single-target Lone Hero basics remain unchanged.
- Whirlwind ripple uses red center (1), blue cardinal (4), yellow diagonal (4), purple outer cross (4); the referenced four-cohort cosmetic pattern has 13 visible tiles. No change to Whirlwind's 2.3-tile combat damage radius.
- Multiplayer protocol bumped to **417** so all clients share the same cosmetic timing. Wire schema remains v6.
- Source tests check all keyframe timings, recovery endpoints, 3-tile/13-tile footprints and unchanged combat behavior.

### Caveats

- The reference speed *shape* is estimated, not a direct export of After Effects graph handles. Frame start/peak/recovery and inter-group offset are now taken from user-confirmed keyframes.
- No live Android/WebGL or multiplayer execution has been verified. A separately labeled static/animated preview is useful for review but not a gameplay screenshot.
