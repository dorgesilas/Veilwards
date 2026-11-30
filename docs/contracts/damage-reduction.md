# Combat Foundations III · Damage Reduction

The combined v4.47 release uses one defensive calculation on Solo and the multiplayer host for armies, enemies, and damageable objectives. The neutral defaults are zero DR, vulnerability, and Defense Ignore, with immunity off. Army formations and auras apply only to friendly armies.

## Calculation

All percentages are fractions. For one hit, the committed offensive snapshot supplies raw damage and the sum of applicable Defense Ignore. Resolve target DR, vulnerability, and immunity at impact.

```text
accumulatedDR = 1 - product(1 - sourceDR)
uncappedNetDR = accumulatedDR - sum(vulnerabilitySources) - defenseIgnore
netDR = min(0.95, uncappedNetDR)
resolvedDamage = invulnerable ? 0 : rawDamage * (1 - netDR)
```

Each aggregated DR source is limited to 100%. Identical defensive upgrades sum into one source before that limit. Copy `n` contributes `baseRate * 0.75 ** (n - 1)`. Three copies of a 20% upgrade contribute 46.25%. Independent sources, including active temporary sources, combine multiplicatively. The 95% net cap applies after subtracting vulnerability and ignore. Accumulated DR above 95% remains available on every hit. Negative net DR amplifies damage, and there is no flat damage floor or gameplay ceiling on vulnerability and ignore.

Negative, malformed, and non-finite modifier entries contribute zero. Hits with an unrepresentable raw or resulting amount are rejected before HP mutation. Internal damage and HP retain fractional precision.

## Existing mechanics

- Shieldwall supplies 30% independent DR. Balanced is neutral. Spearhead supplies 45 percentage points of vulnerability. Their offensive and movement modifiers retain their existing values.
- Each active Knight detachment within 2.6 tiles between army centers lends 13 percentage points to one shared aura source capped at 45%. Both detachments and other owners' Knights can contribute. The target itself, inactive detachments, and retired detachments are ineligible. A surviving detachment supplies its full strength regardless of model count.
- Multi-hit and projectile actions retain their committed offensive values. Secondary and coordinated attacks retain the existing ownership and snapshot rules. Defense Ignore leaves target statistics intact.
- Immunity prevents all HP loss. Respawn protection uses its existing duration and cancellation rules. Combat pauses and Last Stand freezes retain their lifecycle behavior. Invulnerable Training dummies retain the legacy committed-hit display, with zero actual damage and lifesteal.
- Resolved damage feeds the existing casualty, overkill, sustain, DBNO, and defeat paths. Lifesteal uses actual hostile HP removed. Training Lethal Hit derives its raw input from the authoritative multiplier and respects immunity. Explicit Training fixture operations retain their separate behavior.
- The Combat Diagnostic Recorder reports raw and resolved damage, the contributing defensive sources, accumulated DR, vulnerability, committed ignore, net DR before and after the cap, immunity, actual HP loss, and overkill within its existing limits.

## Numerical acceptance

All rows use 100 raw damage unless noted.

| DR sources | Vulnerability | Defense Ignore | Resolved damage |
|---|---:|---:|---:|
| None | 0% | 0% | 100 |
| 30%, 20% | 0% | 0% | 56 |
| 70% | 20% | 20% | 70 |
| 50% | 20% | 50% | 120 |
| 98% | 0% | 0% | 5 |
| 98% | 3% | 0% | 5 |
| 98% | 5% | 0% | 7 |
| 98% | 20% | 20% | 42 |
| None | 20% | 20% | 140 |
| Shieldwall, two Knights, 20% upgrade | 25% | 0% | 66.44 |
| Two Knights | 45% from Spearhead | 0% | 119 |
| Immune | Any | Any | 0 |
| 95%, with 1 raw damage | 0% | 0% | 0.05 |

See the `CF3 damage` cases in [regression.test.mjs](../../tests/regression.test.mjs). Physical Android, live WebRTC, and reconnect remain deferred for v4.47. See the [release limitations](../v4.47-release.md#deferred-obligations).
