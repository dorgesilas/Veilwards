# Veilwards · Infantry cosmetic refinement

**P-VIS-02-P04 · Isolated Solo candidate for owner artistic review**

[Play in the cloud workspace](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p04/) · [Offline ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/159c21355ae9dcd24f0bacb7822e274ddc86c33e/Veilwards_P-VIS-02-P04_Solo.zip) · [Standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/159c21355ae9dcd24f0bacb7822e274ddc86c33e/Veilwards_P-VIS-02-P04_Solo.html) · [Motion comparison](Infantry-P04.mp4) · [Technical report](verification/REPORT.md) · [Implementation](https://github.com/dorgesilas/Veilwards/tree/df417aaab03349b756581f787a5f34e7a728dc8d)

The helmet now reads as one metal surface. The lighter rim and darker guard still pick up the chosen metal color. Narrower lower legs and lower boot uppers leave the **accepted tunic and overall leg length unchanged**.

![P03 and P04 helmets and lower silhouettes at matched scale](look-P04.png)

## Compare in the lab

1. Open the [starting view](views/solo.png). Leave **Equipped Infantry**, **114%**, **By class**, **P03 · Round**, **P03 · Compact** and **C03 · Stable rest** selected.
2. Scroll the Infantry panel to **Front** or **Side**. Switch **Finish** between **P03 · Original** and **P04 · Refined**. Watch the Vanguard nose guard, Lancer brim and width at the ankle. The hem stays in the same place.
3. Use **Lineup**, **March**, **Melee** and **Terrain** to judge the changes in play. Use **Tactical** to check distant silhouettes. The original Captain stays at center.

![Matched lineup and march at 114 percent](field-P04.png)

[Watch the seven-second comparison](Infantry-P04.mp4). P03 is on the left. The first two sequences follow the Vanguard and Lancer during idle and march. Combat starts at five seconds and plays at 60% speed.

## Matched views

| View | P03 | P04 |
| --- | --- | --- |
| Helmet · Front | [Before](views/beforekit-front.png) | [After](views/afterkit-front.png) |
| Helmet · Quarter | [Before](views/beforekit-quarter.png) | [After](views/afterkit-quarter.png) |
| Helmet · Side | [Before](views/beforekit-side.png) | [After](views/afterkit-side.png) |
| Helmet · Rear | [Before](views/beforekit-rear.png) | [After](views/afterkit-rear.png) |
| Bare Head · Side | [Before](views/beforebare-side.png) | [After](views/afterbare-side.png) |
| Scale · 106% | [Before](views/beforescale1.06.png) | [After](views/afterscale1.06.png) |
| Scale · 114% | [Before](views/beforescale1.14.png) | [After](views/afterscale1.14.png) |
| Scale · 122% | [Before](views/beforescale1.22.png) | [After](views/afterscale1.22.png) |
| Head color inheritance | [Before](views/beforepalette.png) | [After](views/afterpalette.png) |
| Helmet override | [Before](views/beforeoverride.png) | [After](views/afteroverride.png) |
| Matte cloth and helmet override | [Before](views/beforematte.png) | [After](views/aftermatte.png) |
| Tactical | [Before](views/beforetactical.png) | [After](views/aftertactical.png) |
| Dense march | [Before](views/beforedense.png) | [After](views/afterdense.png) |
| Vanguard · Idle | [Before](views/beforevanguard-idle.png) | [After](views/aftervanguard-idle.png) |
| Lancer · Idle | [Before](views/beforelancer-idle.png) | [After](views/afterlancer-idle.png) |
| Vanguard · March | [Before](views/beforevanguard-march.png) | [After](views/aftervanguard-march.png) |
| Lancer · March | [Before](views/beforelancer-march.png) | [After](views/afterlancer-march.png) |
| Vanguard · Turn | [Before](views/beforevanguard-turn.png) | [After](views/aftervanguard-turn.png) |
| Lancer · Turn | [Before](views/beforelancer-turn.png) | [After](views/afterlancer-turn.png) |
| Vanguard · Regroup | [Before](views/beforevanguard-regroup.png) | [After](views/aftervanguard-regroup.png) |
| Lancer · Regroup | [Before](views/beforelancer-regroup.png) | [After](views/afterlancer-regroup.png) |
| Vanguard · Settled | [Before](views/beforevanguard-settled.png) | [After](views/aftervanguard-settled.png) |
| Lancer · Settled | [Before](views/beforelancer-settled.png) | [After](views/afterlancer-settled.png) |
| Vanguard · Combat | [Before](views/beforevanguard-combat.png) | [After](views/aftervanguard-combat.png) |
| Lancer · Combat | [Before](views/beforelancer-combat.png) | [After](views/afterlancer-combat.png) |
| Vanguard · Terrain | [Before](views/beforevanguard-terrain.png) | [After](views/aftervanguard-terrain.png) |
| Lancer · Terrain | [Before](views/beforelancer-terrain.png) | [After](views/afterlancer-terrain.png) |

## Offline Solo

Extract the ZIP to its own folder. Run `python3 -m http.server 8000 --bind 127.0.0.1` there. Open [the local game](http://127.0.0.1:8000/Veilwards_P-VIS-02-P04_Solo.html) in a WebGL 2 browser in landscape. The renderer and model data are bundled. No internet connection is needed after download. Press Ctrl+C to stop the local server.

Artistic acceptance remains with the owner. This experiment has no production approval or integration.
