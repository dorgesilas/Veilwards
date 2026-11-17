# v4.44 — 2026-11-10

- Tactical commands are one-use viewer input. Successful local/queued guest orders rearm Neutral immediately, preserving the assigned mode. Selection changes, cancelled gestures/invalid field clicks and Escape cancel arming without issuing a replacement order. A subsequent ordinary ground order is Neutral.
- Plain Z/X/C arm Attack-Move/Defense/Neutral; **Shift+Z/X/C retains formation selection**, explicitly chosen by the designer. Small adjacent hints; existing formation buttons/touch, Q/E and camera controls retained. Typing/IME/browser modifiers/repeat suppressed.
- Deterministic weighted eight-neighbor A* replaces cardinal BFS. Diagonal cost √2, both neighboring cardinal cells must be passable. Same tile grid, normalized marching speed, turn-before-motion and profiles. No dynamic squad collision/reservation system added.
- Tactical pursuit chooses reachable attack-position tiles, settles inside legal range, resumes outside it, throttles changed-goal replanning to 0.25s while a valid route exists, and avoids final-destination braking for a moving pursuit goal. Actual hit ranges, timers, skills, damage/healing and speeds are unchanged.
- Walking gait follows displayed distance rather than world-coordinate phase; Bran/swords have equal travel-direction amplitude. Stationary entities retain subtle breathing only. Stable-ID visual cache handles guest hydration and is pruned/cleared with entity lifecycle.
- Selected Defense shows a faint 4.5-tile pursuit perimeter plus fainter dashed 3-tile detection circle, both from the existing centralized provisional config and fixed anchor. Placement preview remains confirmation-only.
- Optional navigationVersion:2 metadata keeps new guests on cardinal route prediction/reconstruction under older hosts. Protocol 438, wire 10, app ID v438, checkpoint schema 2 and positional records unchanged.
- Added 36 tests; 290 existing retained, 10 adapted. v443 preserved byte-for-byte. No multi-selection, control groups, Q/E rerouting, combat/balance/formation redesign or Phase 3.

See TEST_RESULTS_v444.md for exact verified results and limits. Physical Android/live WebRTC remain unverified, including the inherited v440 movement gap.
