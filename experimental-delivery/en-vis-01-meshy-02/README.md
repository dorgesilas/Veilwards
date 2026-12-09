# Veilwards EN-VIS-01-MESHY-02

The standalone Solo HTML opens directly into the Enemy Visual Laboratory. To compare models on the same field, use the **Swift model** and **Wisp model** controls under either redesigned presentation mode. For size inspection, choose **Scale calibration → Load scale lineup**. The experimental and previous size presets keep your model selections. [Standalone Solo HTML](Veilwards_EN-VIS-01-MESHY-02_Solo.html)

| Scale lineup | Close-up | Animation |
| --- | --- | --- |
| [Experimental 110% / 150% / 180%](lineup-experimental.png) | [Three unarmed Swift models](swift-close.png) | [Turn on a flat field](swift-turn.png) |
| [Previous 90% / 120% / 150%](lineup-previous.png) | [Protected Swift retaliation](swift-attack-side.png) | [Swift collapse](swift-collapse.png) |
| [Compact touch viewport](lineup-touch-viewport.png) | | [Fixed-step verification](verification.json) |

The previous Wisp crown stood about 0.014 world units above the ordinary soldier's helmet. The lineup shows how horns, helmets and body proportions affect the comparison at a common camera depth. Brute uses its C02 geometry. The two presets change display scale and display stations, while the tested changes leave entity state and navigation footprints identical.

The Swift check confirmed five shared rigid sections, one shared material and three instances per section. At 55% HP, two living figures and one falling figure appeared. The falling instance disappeared from each section batch after collapse. Turn samples showed gait through heading changes and support steps while the enemy anchor barely moved. On the flat run, the lowest sampled boot stayed about 0.012 tile above the display ground. Swift also reached the 0.58-tile raised terrain. The protected attack registered arm movement while the Swift's route and position stayed fixed.

The offline browser check loaded the exact HTML bytes with networking disabled. The managed Chromium policy blocked direct `file://` navigation.

At the experimental sizes, front-pair stations are approximately 0.499 tiles apart for Swift and 0.603 for Wisp. Neighboring silhouettes can overlap in motion or dense combat. The captured turn and attack keep the arms and legs attached in the sampled poses. The rigid joints and approximate foot support can show seams or sliding depending on angle and terrain. Physical mobile acceptance is pending.

[Exact source](https://github.com/dorgesilas/Veilwards/commit/40b7996fa17bcfaf03e0c7b6be45a5731a73b3d0) · [Controls and reusable import procedure](../../docs/enemy-visual-meshy-02.md) · [MESHY-01 checkpoint](https://github.com/dorgesilas/Veilwards/tree/delivery/en-vis-01-meshy-01) · [SHA-256 receipt](SHA256SUMS)

[Matched performance report](benchmark.md) · [Raw captures](benchmark.json)
