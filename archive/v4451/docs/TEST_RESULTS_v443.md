# Test results — v4.43 Advanced Controls Phase 2

Date: 2026-11-10. Python 3.12.14 / Node 24.22.1. Baseline: original v442 Complete Recovery Kit, SHA-256 `14a418a3940df16c5e97d7c85b1b1c1718604137f249e815942feca12861e56c`.

## Exact automated result

**290 passed, 0 failed, 0 skipped, 0 cancelled.** Command: `node --test --test-reporter=tap tools/regression.test.mjs`. Original baseline run: 255 passed. Current total = **255 existing cases (five updated) +35 genuinely new cases**. None of the old cases is counted as new. The entire original v441 226-test/harness prefix is byte-identical. REGRESSION_v443.tap records the complete result.

Five Phase 1 cases were adapted for the explicit mode-dependent fallback: Neutral now stops; Attack-Move retains/resumes its endpoint and stays assigned. No case was removed. The verifier whitelists exactly these five changes:

- v4.42: target death resumes the captured tile instead of its latest position
- v4.42: target removal falls back, and a new enemy is never silently substituted
- v4.42: static unreachable target falls back only after firing-tile reachability fails
- v4.42: fallback arrival and unreachable fallback finish without altering formation or timers
- v4.42: confirmed marker follows target, fallback marks fixed destination, new move hides stale target

## New tests (35)

1. v4.43 Training: defeated retained dummies do not draw a model or health bar
2. v4.43 Training: Reset Combat revives the same dummy record and makes it visible again
3. v4.43 modes: arming is local, persistent and independent from assigned-mode counts
4. v4.43 modes: Neutral manual death/removal/unreachability stops travel and retains ordinary autoattack
5. v4.43 modes: Attack-Move reaches its endpoint and stays assigned after arrival
6. v4.43 modes: Attack-Move acquires, fights in existing range and resumes the fixed endpoint
7. v4.43 modes: Attack-Move resumes after repeated engagements and acquires again after arrival
8. v4.43 modes: manual Attack-Move overrides acquisition, then resumes its captured new destination
9. v4.43 defense: configured detection is measured from the fixed anchor
10. v4.43 defense: automatic pursuit, every waypoint and actual motion remain inside the radius
11. v4.43 defense: leaving the boundary drops automatic pursuit and returns to the same anchor
12. v4.43 defense: pathfinding cannot detour outside a circular pursuit boundary
13. v4.43 defense: manual target ignores the boundary but never drifts its newly designated anchor
14. v4.43 defense: outbound squads engage in range without pursuing outside the anchor boundary
15. v4.43 defense: a target death returns first; nearby new targets do not drag the anchor
16. v4.43 defense: ranged units keep existing stationary basic range and attack cadence
17. v4.43 modes: Hold cancels assignment; right-click ground orders use the persistent armed choice
18. v4.43 modes: invalid replacement preserves the assignment and fixed anchor
19. v4.43 modes: assigned behavior and anchor survive shop/wave suspension but not encounter restoration
20. v4.43 visual: selected circle samples the exact configured world radius and faint style
21. v4.43 visual: changing pursuit configuration changes both host restriction and displayed radius
22. v4.43 defense: detection and pursuit are separate adjustable parameters
23. v4.43 visual: the circle is selected-owner-only and updates on replacement/death/removal
24. v4.43 visual: defense preview and pointer press issue no order until release confirms the destination
25. v4.43 visual: cancelled/dragged/pinched previews disappear without issuing an order
26. v4.43 network: actual host callback rejects malformed, foreign and stale tactical commands
27. v4.43 network: a full guest command/host callback/ack/snapshot roundtrip confirms mode and anchor
28. v4.43 network: host configuration drives the guest boundary without changing positional wire records
29. v4.43 network: old-host capabilities disable only new modes, retaining legacy commands
30. v4.43 network: late rejection cannot erase a newer tactical request or accepted anchor
31. v4.43 network: tactical timeout removes bookkeeping without inventing a route or assignment
32. v4.43 modes: formation and skills remain orthogonal, with no free Main action on assignment
33. v4.43 preservation: automatic mode acquisition retains Kael farthest-basic targeting
34. v4.43 preservation: regiment detachments retain independent modes, anchors and selection
35. v4.43 preservation: Mira travels and heals in both modes without an unresolvable offensive chase

## Confirmed Training defect / independent repair

The unchanged baseline keeps HP-zero Training dummy records for Reset Combat. Actual `drawEnemy` formerly emitted a figure/health-bar draw for that record, while picker/combat required HP > 0. The targeted pre-fix run has **1 failed, 1 passed**: the dead record produced two draw records instead of zero; revival already worked. After the two-line renderer guard, **2 passed, 0 failed**. See TRAINING_GHOST_BEFORE/AFTER_v443.tap. Reset Combat revives the same ID/object with full HP and visible drawing; records/upgrades/log behavior are preserved. The full-suite zero-skip result above is separate from these filtered probes.

## Browser checks actually completed

**4/4 controlled scenarios passed, zero page errors:** Solo HTML and Multiplayer index.html, each at desktop 1280×800 and touch/mobile emulation 844×390. Both touch scenarios additionally checked 390×844 portrait: six dock layout/hit-target checks in total. Browser: Chromium 156.0.8078.79 built on Debian GNU/Linux 13 (trixie).

The smoke runs real HUD buttons, canvas mouse/touch preview down/up confirmation, armed-versus-assigned state/counts, fixed anchor, Attack-Move assignment, Neutral stop after a controlled target-loss fixture, dead-model disappearance (render triangle count drops), and actual Reset Combat revival. Desktop additionally checks right-click applies the armed ground mode. All three dock buttons remain inside the viewport and receive hit tests in landscape/portrait. reference/v443 contains actual desktop/touch preview/assignment screenshots, not mockups. Node tests separately inspect every circle vertex against the configured radius and exercise authoritative callback/ack/snapshot/guest-render roundtrips.

Limitations: controlled passive-enemy/state fixtures, not organic full runs. Pinned Three.js 0.180.0 modules were fulfilled with exact TLS-verified curl bytes to work around the cloud Chromium/proxy CA trust-store issue. Software Chromium used the existing shadow-off diagnostic toggle to reduce rendering cost. This is not ordinary end-user CDN delivery, physical GPU performance evidence, or physical touch validation. Script and completed output: tools/browser_smoke_v443.cjs and BROWSER_SMOKE_v443.log.

## Release and preservation verification

`python tools/verify.py` checks source/docs/tools/reference hashes, JS syntax, the exact 290-test accounting, unchanged original v442 rollback archive/direct releases/manifest, multiplayer ZIP byte parity, and an exact disposable rebuild of both release formats from src/. The packaged Recovery Kit is also extracted into a clean directory and verified before delivery. The original working baseline inventory remains byte-identical.

Protected code checks: movement controller and stat/formation constants, the entire basic-hit calculation block, combat-effect/upgrade registry and run/checkpoint controller remain byte-for-byte. Existing key bindings remain unchanged. `pf` has only an optional constraint for defensive pursuit; legacy two-argument paths retain their behavior.

Modified engine parts: **02** state/config/lifecycle; **03** validated mode orders and bounded automatic decisions; **04** selected/preview circle and separate dead-model rendering guard; **05** armed/assigned HUD and command dispatch; **06** optional capability/metadata/callback handling; **08** current Solo build label only. Template/CSS add the dock, leave room beside Training controls and update release labels. No combat-effect, rank/balance or formation redesign.

## Still unverified / outside scope

- Real host/guest WebRTC, NAT/TURN, live mixed-version rooms and itch.io iframe delivery. Callback/packet tests use mocked transport.
- Physical Android/PC hardware, long-run performance, an organic complete six-wave playthrough and exhaustive upgrade combinations. Touch emulation is not Android signoff.
- **v440's multiplayer movement correction still requires real WebRTC and physical Android verification. v441/v442/v443 do not close that gap.**
- Secure reconnect, host migration, durable saves and application-wide snapshot ordering were not added. No multi-selection, control groups or Q/E rerouting; stop after Phase 2.
