# Veilwards EN-VIS-01-MESHY-01

[Download the offline Solo HTML](Veilwards_EN-VIS-01-MESHY-01_Solo.html). It opens directly into the Enemy Visual Laboratory. In **Wisp model**, choose **Meshy** or **C02 procedural** under Basic or Full to compare the two models in the current battle.

| Tactical view | Meshy close-up | C02 close-up | Meshy attack |
| --- | --- | --- | --- |
| [Opening field](tactical.png) | [Imported Wisp pair](meshy-close.png) | [Procedural Wisp pair](procedural-close.png) | [Protected retaliation](meshy-attack.png) |

Offline browser verification loaded the exact HTML, switched models without changing the battle, and confirmed five shared sections with two Wisp instances. On the sampled flat-ground turns, the lowest boot stayed about 0.01 tile above the visual ground plane. The trace showed weight-shift steps and a changing gait through turns. The right arm carried its sword through a retaliation swipe. The damaged pair displayed one living model and one collapse before clearing the fallen model. The boot correction uses one ground sample per model, so lateral foot sliding and clipping near terrain edges remain possible. [Verification data](verification.json)

[Source commit](https://github.com/dorgesilas/Veilwards/commit/8128bb42f9d70d5cc44a984e72f2477ec479e8c7) · [Reusable integration procedure](../../docs/enemy-visual-meshy-wisp.md) · [SHA-256 receipt](SHA256SUMS)

[Matched performance report](benchmark.md) · [Raw captures](benchmark.json)
