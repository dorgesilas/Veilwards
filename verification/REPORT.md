# P-VIS-02-P07-P02-P02 · Owner review

[Download the review ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/57b5bd5b9070de27710b7319237dacae806ed5c8/Veilwards_P-VIS-02-P07-P02-P02_review.zip) · [Standalone Training HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/57b5bd5b9070de27710b7319237dacae806ed5c8/Veilwards_P-VIS-02-P07-P02-P02_Solo.html)

Extract the ZIP and open review.html for 18 paired views. For a browser that blocks local files, run `python3 -m http.server 8000 --bind 127.0.0.1` from the extracted folder and open http://127.0.0.1:8000/review.html. Use Battle to watch the forward spears stay lowered between attacks. Kael often has a friendly figure between himself and the target at the default scales. The low endpoint (70% / 100%) also demonstrates his clear thrust.

## Artwork and equipment

- Kael uses the Standard profile with shoulder-length swept panels, a faceted mantle and a reinforced jerkin. Provisional hair #bf894e, mantle #827568, leather #74412b. The eight-sided spear point retains the .33 axial height and tapers from a .066 maximum radius. The grip is dark #49352a. Shaft length, sockets and equipment factor are inherited.
- Wren uses Light, a layered #628784 wrap, #d3954c sash and #744436 asymmetric guard. The recurve uses the original tip centers, stationary string and hand anchor. The rigid forward shot was already active. The sleeve, bow, arrow and release paths were retained.
- Bran’s sword is uniformly 0.94× about the socket. The gripping sleeve and palm advance .018 in local Z, about .01205 world units at 130%. The five body geometry fingerprints matched C02. The maximum measured sword ratio error was 2.63e−9.
- All 18 color inputs were edited and reset individually. Other palette snapshots stayed equal. Flash, secondary team tint, all three explicit profile overrides, Knight, Mira and clear/repopulation were exercised. The kit geometry is built once. Each named palette has its own cached style and batches.

## Spear behavior and regression evidence

Tier 3 focused visual integration. C02 supplied Regiment occupation readiness only to Regiments. Followers had zero readiness even during 124 positive stroke samples above .1. The leader used a transient pulse. P02 calls the existing group blend once, then uses the existing latch and hysteresis with separate Captain station and member identities. The Warband lane test uses displayed offsets, lunges, heading, role-scaled grip and reach, plus peer radius. Each refresh checks at most four neighbors. No extra target search. The source diff is confined to experiments and tools.

- At 80/130, 665 fixed-step browser samples covered rest, march, arrival, first contact, cooldown, reversal, a redirect, pursuit, target replacement and disengagement. Followers supplied 63 fully lowered and 61 upright positive stroke samples, with 299 ready samples outside the stroke. These are per-figure frame counts. The obstructed Captain supplied 24 upright stroke samples. A controlled lane opening produced 12 lowered Captain stroke samples. A display-only fixture also removed and restored a follower (4 → 3 → 4). The natural damage command alone left four slots. The separate local test covers swapped forward/rear obstruction, both transitions, same-time reuse, retarget and stroke retention.
- Additional runs covered 70/100 at 30 Hz and 100/130 with uneven one-to-four-tick steps. No sampled locked choice changed under a continuing lock. Smallest shaft clearance above the local root was .00624. Maximum shaft-axis to hand residual was under 0.0000003. These measurements use the rendered matrices and flat Training terrain. In the trace the shaft axis is the normalized second matrix column, butt is the shaft transform of (0,−.5,0), and point is the first tip transform of (0,.33,0).
- Across the matched C02/P02 665 frames, packed simulation and strike hashes, root, heading, gait, phase, torso matrices, feet, pole and cloth matched by value. The separate C05/P02 Regiment comparison matched every recorded model, equipment transform, readiness, state hash and flag across 665 frames. Wren and ordinary Archer weapon matrices, released flags and bow poses matched C02. Maximum recurve/string endpoint separation was below 1e−14 across the trace, including 24 Wren draw samples. The fixed combat gallery images capture the encounter at a common time. The per-frame logs cover full attacks and recovery.
- The unchanged engine and camera paths retain Protocol 438, Wire v10 and the [C01 fullscreen checks](https://github.com/dorgesilas/Veilwards/blob/f9c7e6300777c6618da41a8bbdf578db4a6e1a07/verification/REPORT.md). Fullscreen behavior was carried forward by source comparison. No new physical GPU, WAN or fullscreen input run.

| Matched view | Calls C02 → P02 | Triangles C02 → P02 | Geometry bytes C02 → P02 | Infantry batches |
|---|---:|---:|---:|---:|
| Captain lineup | 128 → 129 | 58,424 → 59,212 | 432,164 → 599,744 | 45 |
| March | 85 → 86 | 36,368 → 37,156 | 337,654 → 472,105 | 30 |
| Battle | 191 → 192 | 67,328 → 68,116 | 630,308 → 788,816 | 45 |
| Regiments | 79 → 79 | 61,180 → 61,180 | 201,450 → 201,450 | 15 |

Chromium with SwiftShader rendered the gallery. The lineup used 13 programs against 11. Timings in the logs reflect shared software rendering. At some angles the banner overlaps the Captain in projection, Wren’s upper bow crosses the face, and neighboring weapons hide parts of the grip. A thin light seam can appear at Kael’s rear hairline. No obvious new sword contact or arrival jump was visible in sampled views. This is a sampled clearance review. Extreme slopes, exhaustive intersections and every intermediate pose remain unverified.

## Provenance and reproduction

| Item | Git identity |
|---|---|
| C02 source | e15a434170eac18d0293ffd0c7121492ec56fdf2 |
| C02 src | af64533fdc4ca6d30e984f49d1f95950a2f2e33e |
| C02 artifact / evidence | 019ca14ce3aee327f268e3bd9daad5c62f8fa13c / aa7b536dee29234d419893945b70d2321db429aa |
| C05 source / src | d9968809ae3ca7f658c64331844f1f7edb8df755 / ea0cb23b2a119084fcafe36c9a4849835b9c249b |
| P02 art | 909c9c82f233bdfb45a2ccbead9fb7da3f33ea40 |
| P02 source | b110ba20e1bb5bbbdd2e9c5a8bb05ecd800dda17 |
| P02 src | 399a75aa994a4dcbbe31884ae064af23e02f8866 |
| Shared engine | 637ba67b4e661681a80891a4956c9a92c4e7f53a |
| P02 artifact | 57b5bd5b9070de27710b7319237dacae806ed5c8 |

Evidence is the commit introducing this report. Resolve with `git log -1 --format=%H -- verification/REPORT.md` on delivery/p-vis-02-p07-p02-p02. The default motion trace was recorded immediately before the animation commit. Stripping only the BENCHMARK_BUILD metadata line produced identical HTML bytes. Gallery, extended cases and launch checks used the clean commit build. A second clean build, both immutable downloads and extracted HTML passed byte comparison. The unmodified downloaded Solo rendered 25 figures over loopback with external requests blocked. Role defaults, ranges and reset passed. Chromium denied file URL navigation with ERR_BLOCKED_BY_ADMINISTRATOR. All 18 gallery pairs decoded and the 375px layout fit.

SHA-256

```
20a2de2c580b3a8dae1b1b5e742dca32995352882f1fcb74a28c15cea814f61b  Veilwards_P-VIS-02-P07-P02-P02_Solo.html
629d33ed83ad295311c539346a7941fe97015e95a403e9f52b9a5c13077776de  Veilwards_P-VIS-02-P07-P02-P02_review.zip
```

Use Three.js 0.180.0 in ../node_modules, Chromium at /usr/bin/chromium and Playwright Core. Copy verification into ../kl, create ../kl/views, and put the C02 and frozen C05 standalone files in ../hair-delivery and ../p6c5-delivery. Run in a fresh workspace with empty trace outputs. To analyze saved measurements directly, extract traces.tar.gz in verification and run the three Python checks there.

```sh
python3 tools/build_infantry.py ../node_modules/three/build
node tools/infantry_spear.cjs
node tools/infantry_archer.cjs
node tools/infantry_lanes.cjs
node ../kl/test.cjs old base ../kl
node ../kl/test.cjs new base ../kl
node ../kl/test.cjs ref reg ../kl
node ../kl/extend.cjs kw base ../kl
node ../kl/gallery.cjs old photos ../kl
node ../kl/gallery.cjs kw photos ../kl
node ../kl/variants.cjs kw base ../kl
cd ../kl
python3 check.py old-base new-base ref-reg
python3 weapons.py
python3 regiment.py
# Extract the review ZIP into offline/ before launching
node decode.cjs
node launch.cjs
```
