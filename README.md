# Veilwards · Infantry P04-C01

**Experimental Solo candidate for owner artistic review** · Protocol 438 / Wire v10

[Play in the current workspace](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p04-c01/) · [Download Solo ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/6b593c86bc513641fb3c98780c2ec29cf9f1bf80/Veilwards_P-VIS-02-P04-C01_Solo.zip) · [Save standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/6b593c86bc513641fb3c98780c2ec29cf9f1bf80/Veilwards_P-VIS-02-P04-C01_Solo.html) · [Verification report](verification/REPORT.md) · [Checksums](SHA256SUMS)

The workspace preview is temporary. For offline play, extract the ZIP or save the HTML in an empty folder. From that folder run `python3 -m http.server 8000 --bind 127.0.0.1` and [open Solo on this computer](http://127.0.0.1:8000/Veilwards_P-VIS-02-P04-C01_Solo.html). The game is self-contained. The browser here blocked direct file opening. Use landscape orientation for Showcase.

## Compare the silhouettes

Use equipped Infantry. Switch **Finish** between **P04 · Refined** and **C01 · Compact**. Leave **Sword** on **C03 · Stable rest**, and keep the P03 round head and compact footprint. Try the side view at 114% first. Look at the toe projection on the leading foot, then compare both classes in formation at 106% and 122%. P03 · Original remains available.

![Matched close views of Vanguard and Lancer](look-P04-C01.png)

## Watch the hand through recovery

[Download the normal-speed comparison video](Vanguard-P04-C01.mp4) · 6 seconds · 114% · P04 left, C01 right

The first two seconds isolate the standing and full-gait poses using a recorded gesture signal. Seconds 2–4 show live melee followed by a move order during combat. The last two seconds repeat the isolated views. Timing is one frame per three simulation ticks at 20 fps. Watch the right hand relative to the torso as the figure turns.

![Five stages of the matched Vanguard gesture](cue-P04-C01.png)

## Check the formation

![Matched field views](field-P04-C01.png)

[Implementation](https://github.com/dorgesilas/Veilwards/commit/4a7a44c437ea44d4df45a3ca7c300e292cf6536c) · [Pinned playable files](https://github.com/dorgesilas/Veilwards/tree/6b593c86bc513641fb3c98780c2ec29cf9f1bf80) · [Reviewed P04 archive](https://github.com/dorgesilas/Veilwards/tree/901cb4a278ed3f0f1b5129c8c6370e54a75e66fb) · [Solo launch](views/solo.png)

## Full-resolution pairs

Each row compares the same view using the two finishes in C01. Close walk and combat views are pose replays. Field and tactical views use simulation frames. The [historical check](verification/match.txt) compares the P04 selector to the published P04 build.

| View | Reviewed | Candidate |
|---|---|---|
| 106% · Standing · front | [P04](views/beforefront1.06.png) | [C01](views/afterfront1.06.png) |
| 106% · Standing · side | [P04](views/beforeside1.06.png) | [C01](views/afterside1.06.png) |
| 106% · Standing · oblique | [P04](views/beforeoblique1.06.png) | [C01](views/afteroblique1.06.png) |
| 106% · Stride · front | [P04](views/beforewalk-front1.06.png) | [C01](views/afterwalk-front1.06.png) |
| 106% · Stride · side | [P04](views/beforewalk-side1.06.png) | [C01](views/afterwalk-side1.06.png) |
| 106% · Stride · oblique | [P04](views/beforewalk-oblique1.06.png) | [C01](views/afterwalk-oblique1.06.png) |
| 106% · Gesture · front | [P04](views/beforecombat-front1.06.png) | [C01](views/aftercombat-front1.06.png) |
| 106% · Gesture · side | [P04](views/beforecombat-side1.06.png) | [C01](views/aftercombat-side1.06.png) |
| 106% · Gesture · oblique | [P04](views/beforecombat-oblique1.06.png) | [C01](views/aftercombat-oblique1.06.png) |
| 106% · Field · idle | [P04](views/beforefield-idle1.06.png) | [C01](views/afterfield-idle1.06.png) |
| 106% · Field · walk | [P04](views/beforefield-walk1.06.png) | [C01](views/afterfield-walk1.06.png) |
| 106% · Field · combat | [P04](views/beforefield-combat1.06.png) | [C01](views/afterfield-combat1.06.png) |
| 106% · Tactical · idle | [P04](views/beforeidle1.06.png) | [C01](views/afteridle1.06.png) |
| 106% · Tactical · walk | [P04](views/beforewalk1.06.png) | [C01](views/afterwalk1.06.png) |
| 106% · Tactical · combat | [P04](views/beforecombat1.06.png) | [C01](views/aftercombat1.06.png) |
| 114% · Standing · front | [P04](views/beforefront1.14.png) | [C01](views/afterfront1.14.png) |
| 114% · Standing · side | [P04](views/beforeside1.14.png) | [C01](views/afterside1.14.png) |
| 114% · Standing · oblique | [P04](views/beforeoblique1.14.png) | [C01](views/afteroblique1.14.png) |
| 114% · Stride · front | [P04](views/beforewalk-front1.14.png) | [C01](views/afterwalk-front1.14.png) |
| 114% · Stride · side | [P04](views/beforewalk-side1.14.png) | [C01](views/afterwalk-side1.14.png) |
| 114% · Stride · oblique | [P04](views/beforewalk-oblique1.14.png) | [C01](views/afterwalk-oblique1.14.png) |
| 114% · Gesture · front | [P04](views/beforecombat-front1.14.png) | [C01](views/aftercombat-front1.14.png) |
| 114% · Gesture · side | [P04](views/beforecombat-side1.14.png) | [C01](views/aftercombat-side1.14.png) |
| 114% · Gesture · oblique | [P04](views/beforecombat-oblique1.14.png) | [C01](views/aftercombat-oblique1.14.png) |
| 114% · Field · idle | [P04](views/beforefield-idle1.14.png) | [C01](views/afterfield-idle1.14.png) |
| 114% · Field · walk | [P04](views/beforefield-walk1.14.png) | [C01](views/afterfield-walk1.14.png) |
| 114% · Field · combat | [P04](views/beforefield-combat1.14.png) | [C01](views/afterfield-combat1.14.png) |
| 114% · Tactical · idle | [P04](views/beforeidle1.14.png) | [C01](views/afteridle1.14.png) |
| 114% · Tactical · walk | [P04](views/beforewalk1.14.png) | [C01](views/afterwalk1.14.png) |
| 114% · Tactical · combat | [P04](views/beforecombat1.14.png) | [C01](views/aftercombat1.14.png) |
| 122% · Standing · front | [P04](views/beforefront1.22.png) | [C01](views/afterfront1.22.png) |
| 122% · Standing · side | [P04](views/beforeside1.22.png) | [C01](views/afterside1.22.png) |
| 122% · Standing · oblique | [P04](views/beforeoblique1.22.png) | [C01](views/afteroblique1.22.png) |
| 122% · Stride · front | [P04](views/beforewalk-front1.22.png) | [C01](views/afterwalk-front1.22.png) |
| 122% · Stride · side | [P04](views/beforewalk-side1.22.png) | [C01](views/afterwalk-side1.22.png) |
| 122% · Stride · oblique | [P04](views/beforewalk-oblique1.22.png) | [C01](views/afterwalk-oblique1.22.png) |
| 122% · Gesture · front | [P04](views/beforecombat-front1.22.png) | [C01](views/aftercombat-front1.22.png) |
| 122% · Gesture · side | [P04](views/beforecombat-side1.22.png) | [C01](views/aftercombat-side1.22.png) |
| 122% · Gesture · oblique | [P04](views/beforecombat-oblique1.22.png) | [C01](views/aftercombat-oblique1.22.png) |
| 122% · Field · idle | [P04](views/beforefield-idle1.22.png) | [C01](views/afterfield-idle1.22.png) |
| 122% · Field · walk | [P04](views/beforefield-walk1.22.png) | [C01](views/afterfield-walk1.22.png) |
| 122% · Field · combat | [P04](views/beforefield-combat1.22.png) | [C01](views/afterfield-combat1.22.png) |
| 122% · Tactical · idle | [P04](views/beforeidle1.22.png) | [C01](views/afteridle1.22.png) |
| 122% · Tactical · walk | [P04](views/beforewalk1.22.png) | [C01](views/afterwalk1.22.png) |
| 122% · Tactical · combat | [P04](views/beforecombat1.22.png) | [C01](views/aftercombat1.22.png) |
| Bare · side | [P04](views/beforebare-side.png) | [C01](views/afterbare-side.png) |
| Dense | [P04](views/beforedense.png) | [C01](views/afterdense.png) |
| Helmet | [P04](views/beforehelmet.png) | [C01](views/afterhelmet.png) |
| Kit · front | [P04](views/beforekit-front.png) | [C01](views/afterkit-front.png) |
| Kit · quarter | [P04](views/beforekit-quarter.png) | [C01](views/afterkit-quarter.png) |
| Kit · rear | [P04](views/beforekit-rear.png) | [C01](views/afterkit-rear.png) |
| Kit · side | [P04](views/beforekit-side.png) | [C01](views/afterkit-side.png) |
| Lancer · combat | [P04](views/beforelancer-combat.png) | [C01](views/afterlancer-combat.png) |
| Lancer · idle | [P04](views/beforelancer-idle.png) | [C01](views/afterlancer-idle.png) |
| Lancer · march | [P04](views/beforelancer-march.png) | [C01](views/afterlancer-march.png) |
| Lancer · regroup | [P04](views/beforelancer-regroup.png) | [C01](views/afterlancer-regroup.png) |
| Lancer · settled | [P04](views/beforelancer-settled.png) | [C01](views/afterlancer-settled.png) |
| Lancer · terrain | [P04](views/beforelancer-terrain.png) | [C01](views/afterlancer-terrain.png) |
| Lancer · turn | [P04](views/beforelancer-turn.png) | [C01](views/afterlancer-turn.png) |
| Matte | [P04](views/beforematte.png) | [C01](views/aftermatte.png) |
| Palette | [P04](views/beforepalette.png) | [C01](views/afterpalette.png) |
| Tactical | [P04](views/beforetactical.png) | [C01](views/aftertactical.png) |
| Vanguard · combat | [P04](views/beforevanguard-combat.png) | [C01](views/aftervanguard-combat.png) |
| Vanguard · idle | [P04](views/beforevanguard-idle.png) | [C01](views/aftervanguard-idle.png) |
| Vanguard · march | [P04](views/beforevanguard-march.png) | [C01](views/aftervanguard-march.png) |
| Vanguard · regroup | [P04](views/beforevanguard-regroup.png) | [C01](views/aftervanguard-regroup.png) |
| Vanguard · settled | [P04](views/beforevanguard-settled.png) | [C01](views/aftervanguard-settled.png) |
| Vanguard · terrain | [P04](views/beforevanguard-terrain.png) | [C01](views/aftervanguard-terrain.png) |
| Vanguard · turn | [P04](views/beforevanguard-turn.png) | [C01](views/aftervanguard-turn.png) |
