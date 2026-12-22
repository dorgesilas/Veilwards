# Bran · Hair and half-cape

Open review.html to toggle nine matched C01/C02 views. Open the Solo HTML to play Training and expand **Bran colors** to edit Hair and Scarf/Cape. To serve the extracted folder locally, run `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/review.html.

The helmet, metal rim and forehead band are removed. The shallow walnut hair meets the face on the same surface. The head retains its original center and radius of 0.146 torso units. The charcoal neck wrap passes over the free shoulder into a rigid half-cape. Its lowest point is −0.260 in torso space, just above the coat edge at −0.276. The rear comparison shows both boots, the stepped shoulder guard and the coat visible beneath the drape.

In the front and side views, neighboring Soldiers, their weapons and the overhead unit marker can obscure part of Bran. From tactical distance the hair reads mainly as a brown mass. Use the rear view to judge the cloth length and the side view to judge the hairline. The sampled movement and attack poses showed no obvious new weapon or banner contact. These views do not establish clearance at every intermediate pose.

| Matched Training formation | C01 | C02 |
|---|---:|---:|
| Draw calls | 41 | 41 |
| Submitted triangles | 34,976 | 34,492 |
| Warband Soldier / Captain / Regiment scale | 80 / 130 / 100% | 80 / 130 / 100% |

Source `e15a434170eac18d0293ffd0c7121492ec56fdf2` · runtime src `af64533fdc4ca6d30e984f49d1f95950a2f2e33e` · shared engine `637ba67b4e661681a80891a4956c9a92c4e7f53a` · Protocol 438 / Wire v10.

The source build uses Three.js 0.180.0 and its pinned renderer hashes. Run `python3 tools/build_infantry.py ../node_modules/three/build` in a clean checkout of the source commit. Solo HTML SHA-256 is `5f6367419c7f2b162859e479144fc03c88436bdc1590d8c59444bb253f5c5872`.

Chromium rendered the comparisons with SwiftShader. Device GPU performance, WAN play and exhaustive mesh intersections were outside this verification. Owner artistic review is pending.

[Verification report and commands](verification/REPORT.md) · [Standalone download](https://raw.githubusercontent.com/dorgesilas/Veilwards/019ca14ce3aee327f268e3bd9daad5c62f8fa13c/Veilwards_P-VIS-02-P07-P02-P01-C02_Solo.html) · [Review ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/019ca14ce3aee327f268e3bd9daad5c62f8fa13c/Veilwards_P-VIS-02-P07-P02-P01-C02_review.zip)
