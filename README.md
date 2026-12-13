# Veilwards · Infantry in formation

**P-VIS-02-P03 · Experimental Solo candidate for owner artistic review**

[Play in the cloud workspace](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p03/) · [Download the ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/b50662e75c5cb77457f057e35dd6267eec81fc86/Veilwards_P-VIS-02-P03_Solo.zip) · [Standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/b50662e75c5cb77457f057e35dd6267eec81fc86/Veilwards_P-VIS-02-P03_Solo.html) · [Motion comparison](Formations-P03.mp4) · [Technical report](verification/REPORT.md) · [Source](https://github.com/dorgesilas/Veilwards/tree/4a398b4b777f2db54e3079f93be7513d44497dea)

## Review the silhouette

Leave **P02 · Equipped** and **114%** selected. Under **Infantry · P03**, choose **Side** and switch **Headwear** off. Toggle **Head profile** to compare the cheek, crown and back of the head. Restore **By class** and try **Front**. The lower crown leaves a simpler, rounder silhouette with the same featureless face.

![Bare profile and both helmets at the same camera and scale](head-P03.png)

## Review the spacing

Choose **Lineup** and switch **Footprint** between **P02 · Original** and **P03 · Compact**. Watch the two nearest Soldiers from different detachments. **March** makes the center pair of Lancers especially useful. Their shafts still cross other silhouettes at some angles. Use **Tactical** to judge how much of the difference survives at gameplay distance.

![Vanguard lineup and Lancer march at the detachment boundary](field-P03.png)

[Play the 8.8-second comparison](Formations-P03.mp4). Both halves follow the same four detachments. The march starts at 0.50 s, the turn at 3.33 s and regrouping at 6.08 s. The return still has brief overlaps. For the accepted C03 view, set both comparison controls to **P02 · Original** and leave **C03 · Stable rest** selected.

## Matched gallery

| View | P02 C03 | P03 |
| --- | --- | --- |
| Bare Head · Front | [Before](views/beforebare-front.png) | [After](views/afterbare-front.png) |
| Bare Head · Quarter | [Before](views/beforebare-quarter.png) | [After](views/afterbare-quarter.png) |
| Bare Head · Side | [Before](views/beforebare-side.png) | [After](views/afterbare-side.png) |
| Bare Head · Rear | [Before](views/beforebare-rear.png) | [After](views/afterbare-rear.png) |
| Helmet · Front | [Before](views/beforekit-front.png) | [After](views/afterkit-front.png) |
| Helmet · Quarter | [Before](views/beforekit-quarter.png) | [After](views/afterkit-quarter.png) |
| Helmet · Side | [Before](views/beforekit-side.png) | [After](views/afterkit-side.png) |
| Helmet · Rear | [Before](views/beforekit-rear.png) | [After](views/afterkit-rear.png) |
| Scale · 106% | [Before](views/beforescale1.06.png) | [After](views/afterscale1.06.png) |
| Scale · 114% | [Before](views/beforescale1.14.png) | [After](views/afterscale1.14.png) |
| Scale · 122% | [Before](views/beforescale1.22.png) | [After](views/afterscale1.22.png) |
| Tactical | [Before](views/beforetactical.png) | [After](views/aftertactical.png) |
| Dense | [Before](views/beforedense.png) | [After](views/afterdense.png) |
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

The [procedural Vanguard](views/vanguard-original.png) and [procedural Lancer](views/lancer-original.png) show the earlier spacing. With [only the new Vanguard head](views/vanguard-head-only.png) or [only the new Lancer head](views/lancer-head-only.png), the neighbors still crowd each other.

## Offline Solo

Extract the ZIP into a folder. Run `python3 -m http.server 8000 --bind 127.0.0.1` there and open [Veilwards on this computer](http://127.0.0.1:8000/Veilwards_P-VIS-02-P03_Solo.html) in a WebGL 2 browser. The HTML embeds the renderer and models. No internet connection is needed after download. Stop the server with Ctrl+C.

The [starting screen](views/solo.png) shows the controls. Use landscape orientation. This is an isolated experiment. Production integration and acceptance remain with the owner.
