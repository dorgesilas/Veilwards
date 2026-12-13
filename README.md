# Veilwards · Vanguard sword rest stability

**P-VIS-02-P02-C03 · Solo experiment for owner artistic review**

[Play in the cloud workspace](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p02-c03/) · [Offline ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/13d6eaa093ed8c17cb49b8efd164f0e5f9ffe0a4/Veilwards_P-VIS-02-P02-C03_Solo.zip) · [Standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/13d6eaa093ed8c17cb49b8efd164f0e5f9ffe0a4/Veilwards_P-VIS-02-P02-C03_Solo.html) · [Motion comparison](Vanguard-P02-C03.mp4) · [Technical report](verification/REPORT.md) · [Source](https://github.com/dorgesilas/Veilwards/tree/3202d7a576ce0d6fa010dfa39277f405505877fb)

The equipped Vanguard keeps the C02 front rest as it steps off, changes speed, turns and stops. Watch the tip in relation to the same boot. The hand still moves with the stride. Attack gestures take over and return to front rest.

![Matched C02 and C03 frames through a live march](Vanguard-P02-C03.png)

## Inspect in the lab

1. Leave **P02 · Equipped** at **114%**. Choose **Vanguard** and then **March**. Use the **Sword** selector to compare **C02 · Front rest** with **C03 · Stable rest**. **C01 · Previous** retains the earlier carry.
2. Use **Lineup** for the original Captain, **Melee** for attack recovery and **Terrain** for elevation changes. Try 106% and 122%. **Front**, **Side** and **Rear** show the stationary pair.
3. In the [12-second movie](Vanguard-P02-C03.mp4), C02 is on the left and C03 on the right. The first sequence follows the same Soldier through a live start and stop. The next two show a turn and live combat. The final two isolate a measured ANIM-01 attack gesture at rest and during full gait.

| Matched view | C02 | C03 |
| --- | --- | --- |
| March · 114% | [Previous](views/before023.png) | [Stable](views/after023.png) |
| Turn | [Previous](views/before060.png) | [Stable](views/after060.png) |
| Attack endpoint during gait | [Previous](views/before132.png) | [Stable](views/after132.png) |
| Recovered during gait | [Previous](views/before145.png) | [Stable](views/after145.png) |
| Close · 106% | [Previous](views/before148.png) | [Stable](views/after148.png) |
| Close · 114% | [Previous](views/before155.png) | [Stable](views/after155.png) |
| Close · 122% | [Previous](views/before162.png) | [Stable](views/after162.png) |
| Tactical · 106% | [Previous](views/before152.png) | [Stable](views/after152.png) |
| Tactical · 114% | [Previous](views/before159.png) | [Stable](views/after159.png) |
| Tactical · 122% | [Previous](views/before166.png) | [Stable](views/after166.png) |

![Measured hand and tip positions relative to the moving Soldier](views/trace.png)

## Offline Solo

Extract the ZIP to its own folder. Run `python3 -m http.server 8000 --bind 127.0.0.1` there and open [the local game](http://127.0.0.1:8000/Veilwards_P-VIS-02-P02-C03_Solo.html) in a WebGL 2 browser. Press Ctrl+C to stop the server. The renderer and models are embedded. The local game requires no internet connection after download. This environment blocks direct file URLs.

This candidate is isolated. Artistic acceptance, any further visual work and production integration remain separate decisions.
