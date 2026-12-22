# Veilwards · C02 Warband review

[Play the candidate](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p07-p01-c02/) · [Compare the builds and step through arrival](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p07-p01-c02/compare.html) · [Verification report](verification/REPORT.md) · [Reproduce](verification/BUILD.md)

The review workspace requires signed-in access. For an independent copy, download the [offline ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/9b4e21f8438cd21766bef86261e7e20110ca96f7/Veilwards_P-VIS-02-P07-P01-C02_Solo.zip) or [standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/9b4e21f8438cd21766bef86261e7e20110ca96f7/Veilwards_P-VIS-02-P07-P01-C02_Solo.html). Extract the ZIP and open the HTML. If local files are restricted, run `python3 -m http.server 8000 --bind 127.0.0.1` in the extracted folder and [open the game](http://127.0.0.1:8000/Veilwards_P-VIS-02-P07-P01-C02_Solo.html). No downloaded dependencies are required to play.

**Owner review** · Keep the default 100% scale. Switch between C02 and C01 in Training. Check Wren’s four hooded followers, Bran’s tall helmets, Kael’s boots and Mira’s unchanged Healers. Try Battle and a short move followed by a second order during recovery. In the [matched arrival clip](views/arrival.mp4), compare Mira and Wren as they reach their destinations. The banner still advances farther than the Captain on the last step.

|Frozen C05|Previous C01|C02 candidate|
|---|---|---|
|![C05 groups](views/owner-field-c05.png)|![C01 groups](views/owner-field-c01.png)|![C02 groups](views/owner-field-c02.png)|
|![C05 Wren](views/archer-wren-c05.png)|![C01 Wren](views/archer-wren-c01.png)|![C02 Wren](views/archer-wren-c02.png)|
|![C05 two Brans](views/defaults-field-c05.png)|![C01 Knight study](views/defaults-field-c01.png)|![C02 Knight study](views/defaults-field-c02.png)|
|![C05 Regiments](views/reference-field-c05.png)|![C01 Regiments](views/reference-field-c01.png)|![C02 Regiments](views/reference-field-c02.png)|

The first row recreates the requested arrangement with actual Training spawns. The third row has a second Bran in slot four. Only P01 and later Captain finishes show the Heavy Knight study. C05 remains the ordinary Soldier reference.

[Implementation](https://github.com/dorgesilas/Veilwards/commit/19095b3c565be643043bf654e3c6f7ee1514eb0e) · [Artifact](https://github.com/dorgesilas/Veilwards/commit/9b4e21f8438cd21766bef86261e7e20110ca96f7) · [Checksums](SHA256SUMS)

**Browser orders at game speed** · [Wren moves forward](views/live-pair.mp4) · [Wren reverses direction](views/redirect-pair.mp4). The left side shows C01 and the right shows C02. These play back recorded browser frames at the rate of simulation time. For the slow wall-clock captures see the [verification report](verification/REPORT.md).
