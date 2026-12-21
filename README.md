# Veilwards · Captain arrival review

[Play C01 in the review workspace](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p07-p01-c01/) · [Step through the comparison](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p07-p01-c01/compare.html) · [Evidence and build instructions](verification/REPORT.md)

The workspace links require access to the running preview. For independent use, download the [standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/815e1fa6dc118de51137a665fcf0a6007b16e57a/Veilwards_P-VIS-02-P07-P01-C01_Solo.html) or [ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/815e1fa6dc118de51137a665fcf0a6007b16e57a/Veilwards_P-VIS-02-P07-P01-C01_Solo.zip) and extract it. In a browser that restricts file navigation, run `python3 -m http.server 8000 --bind 127.0.0.1` in the extracted folder and open [the game](http://127.0.0.1:8000/Veilwards_P-VIS-02-P07-P01-C01_Solo.html). No external assets are required. The comparison page also works with its adjacent views directory in a checkout of this delivery.

### What to review

Choose **Captains** in Training and order the group forward a few tiles. Compare the new default finish with the P01 finish. Watch the spear and torso as Kael arrives. Try a short move immediately after stopping. Check **Battle** for Wren's bow. Select **Regiments** to compare against the accepted Soldier scale.

The new finish retains the path, destination and arrival carry. It releases the articulated pose over eight ticks. Captains remain at 115%. Bran and Kael still have 114% followers under Option B. Wren is the central figure in her group, with the Light profile and provisional helmet. The other four are procedural Archers.

|View|P01|C01|
|---|---|---|
|Kael on arrival|![P01 arrival](views/over-p01-120.png)|![C01 arrival](views/over-c01-120.png)|
|One tick later|![P01 next](views/over-p01-121.png)|![C01 next](views/over-c01-121.png)|
|Gameplay camera|![P01 RTS](views/rts-p01-121.png)|![C01 RTS](views/rts-c01-121.png)|
|Bran, Kael, Wren, Bran as Knight study, Mira|![P01 groups](views/defaults-field-p01.png)|![C01 groups](views/defaults-field-c01.png)|
|Manual Archer spawn|![P01 Wren](views/archer-wren-p01.png)|![C01 Wren](views/archer-wren-c01.png)|
|Battle at tick 20|![P01 Battle](views/battle-wren-p01.png)|![C01 Battle](views/battle-wren-c01.png)|
|Regiment reference|![P01 Regiments](views/reference-field-p01.png)|![C01 Regiments](views/reference-field-c01.png)|

**Frozen C05 references** · [Procedural Kael](views/rts-c05-121.png) · [Warbands with two Brans](views/defaults-field-c05.png) · [Original Wren](views/archer-wren-c05.png) · [Regiments](views/reference-field-c05.png)

[Implementation](https://github.com/dorgesilas/Veilwards/commit/c623334f09ab56ea6d919817bef90f0bf0b944eb) · [Artifact commit](https://github.com/dorgesilas/Veilwards/commit/815e1fa6dc118de51137a665fcf0a6007b16e57a) · [Checksums](SHA256SUMS)
