# Veilwards — Deferred Performance Backlog

Recorded: 2026-11-07
Baseline: v4.33, solo + AI, regiment-heavy scene (user screenshots)
Status: DEFERRED — investigation and optimization postponed by design decision.

## Agreed project order

1. Finish non-Ascension gameplay and progression systems (current Phase 2 focus).
2. Dedicated performance/optimization pass.
3. Ascension development.

Do not divert current Phase 2 development into a major renderer rewrite. Only revisit performance early if it becomes a blocker to testing or playing core gameplay.

## Performance evidence

User reports sustained, not spiky, slowdown when many regiments are active, including with four human players. Shadows OFF substantially improves FPS, repeatedly.

v4.33 screenshots, solo + AI:

| Metric | Shadows ON | Shadows OFF |
|---|---:|---:|
| FPS | 28–29 | 75 (possibly capped) |
| Reported draw time | 33.5–35.5 ms | 11.1–14.3 ms |
| Draw calls | 7,306–7,779 | 4,150–4,457 |
| Shadow casters | 982–1,110 | 0 |
| Reported simulation time | 0.1 ms | 0.1–0.2 ms |

The profiling counters are not a direct GPU trace; do not assume the bottleneck's exact internal cause or promise a specific speedup.

## Planned investigation when performance phase starts

- Establish comparable 4-player scenes on PC and Android, record FPS, frame time, draw calls, shadow casters, shadows ON/OFF, and devices.
- First evaluate cheaper shadow casting: simplified per-soldier shadow proxies, limiting unnecessary shadow parts, and shadow quality/distance options.
- Evaluate batching/instancing or mesh consolidation for repeated soldiers as warranted by profiling.
- Preserve soldier counts, movement/animations, readable silhouettes, and cross-platform compatibility.
- Keep shadow ON/OFF option for users.

## Separate gameplay bug to monitor

User previously observed applying Archer Backup could leave all friendly AI squads (including Hero Warbands and Lone Heroes) stationary until the next stage while enemies continued moving. v4.33 added movement/timer protections and tests, but real-device confirmation of the fix is outstanding. Treat as a gameplay regression if it reoccurs, not as the sustained FPS issue.

## Scope guard

No v4.34 shadow overhaul is authorized by this note. Return to non-Ascension Phase 2 work first. Ascension remains out of scope until the intervening performance pass is complete, unless the user explicitly revises the order.
