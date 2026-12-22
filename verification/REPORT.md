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

## Verification and recovery

C01 source d3b0b0e9453e8bc8156b32c6f312290a00a43c4a, source tree 63dc747e0fc7e1465189047bf6630c07bfb0177d, artifact 824f1115b2daa125c79ed5a58b7ac001a6a5029a, evidence f9c7e6300777c6618da41a8bbdf578db4a6e1a07. Frozen C05 source d9968809ae3ca7f658c64331844f1f7edb8df755.

C02 artifact commit 019ca14ce3aee327f268e3bd9daad5c62f8fa13c. The evidence commit is the commit introducing this report on delivery/p-vis-02-p07-p02-p01-c02. Its immutable permalink is provided with the delivery. The source branch is experiment/p-vis-02-p07-p02-p01-c02. A second build at the detached source commit reproduced the same HTML. Both remote downloads matched their published files, and the extracted standalone matched the clean build. Review ZIP SHA-256 b7ee9ad1a3cc3d9be1e263e2038fedac5c0142148ece83ad8cc741473cf569ee.

- The 165-frame formation trace matched C01 simulation state, banner fabric and pole, feet, hand, weapon and torso transforms. Only the default Bran torso geometry fingerprint changed among the recorded models. All 161 frozen Regiment trace frames matched. C01 fullscreen/input evidence is retained in [the prior report](https://github.com/dorgesilas/Veilwards/blob/f9c7e6300777c6618da41a8bbdf578db4a6e1a07/verification/REPORT.md).
- At sword-strike frame 13 both builds recorded swing 0.909632 and grip error 5.77e−8. The close melee view shows partial screen-space overlap with neighboring Soldiers and the banner pole.
- Forty controlled follower comparisons against frozen C05 matched equipment, body transforms and compact boots. The slider sweep exercised seven scale pairs in idle, movement and combat. The kit resolver still requires default Vanguard and excludes overrides and the Knight study.
- Independent edits to coat, cloth, hair, metal, face and mitts resolved to their expected palettes. Non-Bran palette snapshots matched before and after edits. Reset restored the defaults. The local and team-tinted palettes and a hit-flash frame are recorded. The matched field retained 15 infantry batches and 11 materials. Reported resident infantry geometry decreased from 180,369 to 152,055 bytes.
- All nine gallery pairs decoded and the layout fit a 375-pixel viewport. Review prerequisites were C01 and frozen C05 standalone fixtures, pinned Three.js, Playwright Core and Chromium with SwiftShader.

From the source worktree, place these probes in ../hairlab and create log/ and views/ there. Place the C01 standalone in ../vanfix-delivery and C05 standalone in ../p6c5-delivery. The comparison reuses C01 movement traces in the measurements archive.

```sh
python3 tools/build_infantry.py ../node_modules/three/build
node tools/captain_probe.cjs parity ../hairlab
node ../hairlab/review.cjs old photos ../hairlab
node ../hairlab/review.cjs van photos ../hairlab
node ../hairlab/strike.cjs old photos ../hairlab
node ../hairlab/strike.cjs van photos ../hairlab
node ../hairlab/tint.cjs van photos ../hairlab
cd ../hairlab
tar -xzf measurements.tar.gz
python3 check.py
python3 verify-strike.py
```

The downloaded standalone ran from loopback with external requests blocked. Chromium drew 25 imported figures at the default 80/130 scales, 128 calls and 58,424 triangles without page errors. Managed Chromium blocked direct file-URL navigation before loading the page. A double-click launch remains unverified in this environment.
