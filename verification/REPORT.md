# Veilwards · Vanguard C01 corrections

**P-VIS-02-P07-P02-P01-C01 · Tier 2 review candidate**

[Paired gallery](../review.html) · [Checksums](../SHA256SUMS)

## Bran’s crown and scarf

The crown uses the upper faces of the accepted ordinary Vanguard’s rounded nasal helmet after its tall crown transform. The original proportions of that section are retained and seated at Bran’s previous helmet height. The stronger rim, cheek coverage and featureless face remain. The scarf folds and helmet band have the same muted cream default, #c7b99b. The swatch uses a separate palette region on Bran’s kit. Edited coat and scarf were exercised in sequence. Metal, face and mitts were then edited, and Reset colors restored the original palette. The other active palettes matched at each step. Selection and hit flash were sampled. Owner review remains the visual acceptance gate.

The matched gallery covers close, rear, formation, tactical, march and battle views, with a separate Heavy Knight study comparison. Captains remain at 130%, Warband Soldiers at 80% and frozen Regiments at 100%. The scale sweep exercised both existing ranges. Forty controlled ordinary figure comparisons matched C05 body, equipment and compact boots. The sweep covered 504 models across idle, march and combat. The final trace matched the prior appearance for ordinary Vanguard, Lancer, Archer, the Knight study, Mira and the Regiment. Selected and crowded poses can overlap from some camera angles. The sampled poses showed no obvious new clipping. There was no exhaustive intersection analysis.

## Edge pan

Training now reads the actual fullscreen state when no saved manual choice is present. The existing checkbox records an explicit preference. Use fullscreen default removes its precedence while retaining the sensitivity slider. Legacy true is ambiguous because earlier builds saved it with unrelated settings, so it takes the automatic Training default. Legacy false had to differ from the old default and is honored. New explicit choices are marked in the existing camera record. Entering and exiting fullscreen refreshes the checkbox. This build uses the existing camera input and fullscreen handlers.

Chromium entered native fullscreen on the actual game root. On mouse motion at the displayed edge, camera X held at 0 in windowed play, moved in fullscreen and held at −0.796 after exit. WASD movement, manual on across reload, manual off in fullscreen, reset, sensitivity and both legacy preference cases passed. The test instrumented the page to read camera state. The browser generated the fullscreen and mouse events. [Desktop input log](log/camera-final.log)

## Accepted motion and geometry checks

165 matched frames on the accepted Warband arrival route agreed in gameplay state, banner home and offset, displayed pole and cloth, Captain roots, feet and weapons. All 161 Regiment samples matched state, pole and cloth. The model snapshots retained equipment transforms and section transforms. Only default Bran’s torso geometry changed. This is a regression of the previously accepted fix.

| View | Draw calls | Triangles | Shadow calls | Visible geometry bytes |
|---|---:|---:|---:|---:|
| Vanguard and Regiment | 41 → 41 | 35,068 → 34,976 | 10 → 10 | 214,047 → 208,665 |
| Five Warbands | 128 → 128 | 59,000 → 58,908 | 29 → 29 | 465,860 → 460,478 |
| Battle sample | 177 → 175 | 67,648 → 67,556 | 38 → 37 | 676,964 → 658,622 |

The torso submitted 46 fewer triangles, plus 46 fewer in the shadow pass. Bran uses a kit-specific palette cache. Counters are single matched views with software WebGL. Hardware frame rate and WAN were outside the verification run.

The paired Vanguard strike matched gameplay, hand position and sword transforms at tick 13. The measured grip displacement from its socket was below 6 × 10⁻⁸. The team-tint probe changed player ownership in the test fixture and confirmed that team tint takes precedence over Bran’s editable swatches. [Strike pose](../views/van-strike.png) · [Tint trace](log/tint.log)

## Identities and reproduction

| Item | Git revision |
|---|---|
| Accepted P02-P01 source | `89ea7c50821d8a28d876dbf95c16e76cf160fa37` |
| Accepted src tree | `2dd60fcc69729a2bc36fb47a0121e4dd556c5013` |
| Accepted artifact and evidence | `41d47ead21adcf11284f17f8e53caecc836a0e4a` · `864f0439a6dd0f408824a81374ec975b96283a19` |
| Frozen C05 source | `d9968809ae3ca7f658c64331844f1f7edb8df755` |
| C01 implementation | `d3b0b0e9453e8bc8156b32c6f312290a00a43c4a` |
| C01 src tree | `63dc747e0fc7e1465189047bf6630c07bfb0177d` |
| Shared engine tree | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C01 artifact | `824f1115b2daa125c79ed5a58b7ac001a6a5029a` |
| C01 evidence | This report’s commit on delivery/p-vis-02-p07-p02-p01-c01 |

Compatibility remains Protocol 438 / Wire v10. Local Git identities and the accepted delivery checksum manifest matched. The experimental worktree starts at the accepted source commit. The delivery branch has separate history.

- HTML SHA-256 `3f952e6f0ac3cc719eaf08a434c25d891bd1b11f3d08ea976428d2e043b7c86d`
- Review ZIP SHA-256 `f0321f94cd2168a13ca0a32975e9de564357ce51c97638a99bead400974cc25b`

```sh
git clone -b experiment/p-vis-02-p07-p02-p01-c01 https://github.com/dorgesilas/Veilwards.git vanfix
npm install --no-save three@0.180.0 playwright-core@1.62.1
cd vanfix
git switch --detach d3b0b0e9453e8bc8156b32c6f312290a00a43c4a
git status --short
python3 tools/build_infantry.py ../node_modules/three/build
sha256sum dist/Veilwards_P-VIS-02-P07-P02-P01-C01_Solo.html
```

The clean rebuild, preview, downloaded HTML and archive entry matched byte for byte. Extract the ZIP and open review.html for the gallery. For a browser that restricts local file access, run `python3 -m http.server 8000 --bind 127.0.0.1` in the extracted folder and open http://127.0.0.1:8000/review.html.

Chromium launched the downloaded and extracted game over isolated loopback. It requested only the document, with zero page errors, and rendered 25 imported figures at 80/130. Direct file navigation was blocked by the managed browser. The archive gallery passed all seven view pairs and fit at 375 pixels. [Launch log](log/launch.log) · [Gallery log](log/gallery.log)

The scale sweep used the earlier crown seat, before the final height adjustment. The adjustment only moved the upper helmet surface. Close, tactical, color, strike and movement captures were repeated with the final torso.

The supplied probes use Linux, Chromium at /usr/bin/chromium and SwiftShader. Run commands from the source worktree with this verification directory copied to ../vf and the frozen C05 artifact in ../p6c5-delivery. Old trace and screenshot provenance is in the [accepted P02-P01 report](https://github.com/dorgesilas/Veilwards/blob/864f0439a6dd0f408824a81374ec975b96283a19/verification/REPORT.md).

```sh
mkdir -p ../vf/final/log ../vf/final/views ../vf/log ../vf/views
node tools/captain_probe.cjs parity ../vf
node ../vf/review.cjs van all ../vf/final
node ../vf/camera.cjs
node ../vf/strike.cjs van
cd ../vf
tar -xzf measurements.tar.gz
python3 check.py
```

The archive supplies both sets of trace inputs for check.py. The full baseline gameplay and network matrices belong to the accepted P02 evidence. This assignment exercised the affected display and input paths. Owner review remains open.
