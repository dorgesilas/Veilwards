# Veilwards v4.33 — Companion AI safeguards and sustained-performance investigation

## Purpose and incident

User playtested v4.32 in solo mode with multiple AI teammates. After buying/claiming Archer Backup, every friendly AI teammate (regiments, Hero Warbands and Lone Heroes) appeared to stop issuing movement, while enemies continued. Allies did not recover before a new stage. In separate four-player co-op play with many regiments, framerate slowed *continuously*, not as sporadic spikes; disabling shadows improved performance substantially.

**Root cause is not yet proven.** The current upgrade-rank handler mutates player upgrade levels and the recipient regiment's backupAttack timer, and no code path was found that directly clears all friendly AI orders. Changes below are preventive fixes to two genuine shared AI scheduling/path issues, not a claim that every possible device-side cause has been reproduced.

## v4.33 code changes

1. **Companion AI timer defense**: per-wave/encounter restart re-arms the AI think clock. If a stale `aiNextThink` deadline is >1.06s ahead of game time, the companion AI repairs it rather than silently remaining inactive. This is host-side solo AI only.
2. **Companion route retention**: AI-controlled squads only reissue their pursuit order when the destination tile changes or the route finishes. This eliminates repeated identical tile-path resets that could stall acceleration, especially during repeated tactical ticks.
3. **CPU targeting efficiency**: nearest alive enemy / ally lookup in continuous squad combat and enemy attack target selection uses one pass instead of allocating and sorting a new array per squad and enemy every simulation frame. Tie order and eligible range are maintained.
4. **Shadow-depth workload**: all soldier body parts, animations, weapons, helmets, and colors remain visible. Shadow-casting soldier pieces are limited to ceramic body, head, hat and hero cape, rather than also rendering shoulders and class-specific weapons in the sun's extra depth pass. Does *not* reduce unit counts or weapon models. Elevated walls and objective casters remain.
5. **Perf diagnostics**: existing multiplayer FPS overlay now includes average CPU simulation/draw time, WebGL renderer calls, active shadow-caster count, and the shadow toggle state. It is also shown in solo runs with AI companions. `window.__VEILWARDS_DEV__.performance()` provides current one-second samples, and `.companionAI()` exposes AI command scheduling/route state. CPU draw timing includes renderer calls and possible driver wait; it is **not** a direct GPU timer. Capture readings with shadows ON/OFF and identical camera/army load to compare.
6. **Protocol**: 433 (wire payload still version 8; only compatible clients may join).

## Verification

- 169 Node regression tests pass, including a focused same-wave Archer Backup scenario with living enemies and independent regiment/Hero/Lone companion AI units, AI deadline repair, preserved routes, and source assertions for shadow and diagnostics changes.
- Production HTML/CSS previews for desktop and Android landscape use **sample performance numbers** and deliberately leave the WebGL scene blank. They are *not live gameplay screenshots* and are not real performance measurements.
- No real 4-player Android/Windows WebRTC or WebGL hardware benchmark has been completed. Actual FPS improvements and final disappearance of the ally-freeze symptom remain **unverified on user devices**.

## Suggested device checks

1. Run a solo stage with 2–3 AI teammates; buy/claim Archer Backup when available, and verify that all friendly AI units continue taking new movement orders during any subsequent combat. If it reoccurs, note which wave/stage, whether it is reward or training, and whether the AI remains frozen while enemies attack.
2. Run the same 4-player regiment-heavy scene with shadows ON and OFF, at the same camera angle and zoom. Record after 10 seconds of stable play the displayed FPS, `sim ms`, `draw ms`, `calls`, and `casters`. An FPS deficit with high draw ms but low sim ms points toward rendering overhead, but measurements need hardware confirmation.
3. Check Android landscape HUD readability, clicking/selecting troops, animations, mobile camera controls and shadow toggle.
4. Host + three guests must all use v4.33. Check snapshot sync, friend troop positions, purchases and transitions; these are not proven by Node-only tests.

## Unchanged

Three-card wave shop, optional rerolls and discounted fees, general rewards after odd encounters, exact unit balance and damage calculations, 3 supplies/wave, original solo HTML and itch ZIP formats, stage progression. The 2-supply reroll base cost remains provisional.
