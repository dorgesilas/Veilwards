# Veilwards v4.26 — Phase 2 corrective playtest build

**Based on actual v4.25 recovery kit, no redesign or reward flow migration.**

User reported four issues from v4.25:
1. Wide Slash looked like a partial 360° effect. Actual hit detection already used a 180° forward dot product, **but the old sweep terrain impact compressed tiles in the rear**, contradicting the true footprint. v4.26 applies a shared front half-plane to damage, area tiles, and terrain ripple. The slash still hits 150%, radius 2, manual Q, 8s cooldown. Rotational tests check front and rear.
2. Lone Hero's basic attack still used old innate AoE (`s.archetype==='lone'` forced `sweep=true`). v4.26 removes that automatic multi-target logic. Basic attacks hit **one nearest target**. Legacy cleave mutations for other units remain in place.
3. Each Whirlwind spin independently queued a circular terrain ripple and footprint. v4.26 queues **one** ripple and area cue only when the complete animation finishes (including upgraded Secondary spin), never at either hit. Each damage spin still resolves independently against targets in range.
4. Whirlwind final ripple uses center → cardinal ring → outer diamond. Each next ring starts after the previous is 60% down, using a **linear .42s press**, **.252s per ring stagger** (was .205), then a linear .87s recovery. Only the final Whirlwind uses this timing; earlier abilities retain their historical presentation timings. Increase this ripple's event duration so outer rings fully recover before being culled. No changes to true terrain height or pathfinding.

**Not changed:** Kael spear Coordinated Attack; Archer Backup; existing training upgrades and logs; Q/E Manual activation, skill damage/cooldowns; camera/touch controls; WebRTC protocol/wire version; movement mechanics; v4.25/v4.24/v4.23 rollback; old normal roguelite shop / stage reward deferral.

## Tests / caveats
- `node --test tools/regression.test.mjs` now includes four added v4.26 checks and adjusts three old checks to reflect deferred ripple. 139 total passing tests as of packaging.
- `python build.py`, `python tools/verify.py` reproduce/check release artifacts and rollback hashes.
- User should check real Android WebGL: front/back hit + ripple, first basic single target, and post-spin ring timing. Automated tests cannot certify display quality, device performance, or multiplayer WebRTC.
