# Mira and Kael · P07 P02 P03

[Download the Training candidate](https://raw.githubusercontent.com/dorgesilas/Veilwards/44b479324b65448c9f0dc8827c1880cf2bfbb38e/Veilwards_P-VIS-02-P07-P02-P03_Solo.html) · [Download the 19-view comparison ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/44b479324b65448c9f0dc8827c1880cf2bfbb38e/Veilwards_P-VIS-02-P07-P02-P03_review.zip)

Extract the ZIP and open review.html. In Solo, choose **Battle**. Watch group 2 through successive attacks on the same dummy. Group 5 heals the injured ally in group 4. Choose **Captains** to restore the lineup. Expand **Mira colors** to try the robe, sash, hair, wood and crystal. The healer company shares the cloth, trim, face and mitt settings. Where a browser blocks local files, run `python3 -m http.server 8000 --bind 127.0.0.1` in the extracted directory and open http://127.0.0.1:8000/review.html.

## Visual decisions

Mira keeps Light anatomy and the existing cast. Her rounded bob and bangs join the featureless face. Her hood folds down behind the neck. Four followers use a separate rounded hood opening and simpler sleeves. Both retain the compact boots. Cream #fff0cf, rose #bb687b and the existing violet trim identify the group. The chestnut hair #784437 is provisional. The rounded wooden crook uses #925735 with a turquoise crystal #58c8be. The curved shaft passes through the old palm anchor at .545. Named colors are editable and the follower style has a distinct cache entry.

Kael keeps the original attachment and spearhead. Shaft and grip widths are .02546 and .03551 respectively, 67% of P02. The original scope was visual. The diff is limited to Training experiments and their build and review tools.

## What changed in Battle

In the scripted P02 Battle the initial target drew three separate upright Captain strokes. The owner's clear first thrust did not occur in this particular baseline run. The fixed horizontal width at 80/130 was .138 before hysteresis. The front follower was about .115 from the lateral lane center. P02 therefore counted the follower without examining the height or the radial profile. A first pass using one box per follower still included empty space. In a subsequent trial a brief brim overlap at tick 35 left a follower behind the palm inside the expanded rectangular test through the next strike.

P03 reads the actual submitted torso matrices, including stance, lunge, terrain, tile offsets, bob from gait and turn hop. A cached radial profile bounds triangles in .05 local-height bands. On a clearance refresh, the existing draw equations measure the ready and peak hand poses without submitting new geometry. The test bounds the forward sweep, uses a larger radius at the point and rounds the ends. The extra margin is .002 equipment units on entry and .025 while blocked. It examines only the displayed members of the same group. The existing latch, blend and timing remain in charge. Ordinary followers use the prior lane test.

## Provenance

| Identity | Git value |
|---|---|
| Scroll | 6632c8d85b13787e5ce4eabcb65fce18c59dac48 |
| P02 implementation | b110ba20e1bb5bbbdd2e9c5a8bb05ecd800dda17 |
| P02 src | 399a75aa994a4dcbbe31884ae064af23e02f8866 |
| P02 artifact / evidence | 57b5bd5b9070de27710b7319237dacae806ed5c8 / 4aa6643607b80ddd559b49ab6f6717b530d81d2c |
| Frozen C05 / src | d9968809ae3ca7f658c64331844f1f7edb8df755 / ea0cb23b2a119084fcafe36c9a4849835b9c249b |
| P03 implementation | cab3fc9791da654c6ecc20dcf47430593a368b65 |
| P03 src | dede0735269ce3ae9e63ce8aeb06e619673f70e0 |
| Shared engine | 637ba67b4e661681a80891a4956c9a92c4e7f53a |
| P03 artifact | 44b479324b65448c9f0dc8827c1880cf2bfbb38e |

The evidence commit introduces this report on delivery/p-vis-02-p07-p02-p03. Resolve with `git log -1 --format=%H -- verification/REPORT.md`. The immutable evidence permalink accompanies delivery. Source branch experiment/p-vis-02-p07-p02-p03 starts at P02. Protocol 438 / Wire v10, the camera and edge-pan paths are retained by source comparison. The [prior fullscreen input evidence](https://github.com/dorgesilas/Veilwards/blob/f9c7e6300777c6618da41a8bbdf578db4a6e1a07/verification/REPORT.md) applies.

## Tier 3 visual integration checks

- The same-seed default Battle recorded 430 simulation ticks in each build. Kael’s visible swing crossed .05 at ticks 8, 128 and 248 against target 2, and tick 368 against replacement target 5. In P02 all four had zero readiness. In P03 readiness was .9873, 1, 1 and 1. The spear returned upright after enemies were cleared. At the first clearance sample the front-left brim had a lateral offset of .11491 against a combined width of about .1045. Its height overlapped the shaft. That natural lane was clear to the side. The dedicated height case below exercises passing overhead.
- Controlled slope fixture, using actual displayed matrices and a synthetic .26 world-unit height difference. A follower was aligned .39 ahead and within .0001 laterally. At tick 0 the lowered peer’s highest occupied band reached .1726 and the candidate lower bound there was .3155. At tick 65 the same peer on level ground occupied .3296–.3502 against .3126–.3723. The second stroke was a latched upright bash. Dropping the peer again restored full readiness by tick 180. This is an imposed ground step, separate from normal Battle.
- The 340-tick walk covered arrival, reversal and a redirected order. Across all 770 matched ticks, authority digests, strike data, squad HP, heal clocks, target IDs, member counts, displayed roots, phases, headings, feet, torso transforms, flag poles and cloth matched P02. All four healer followers had changed torso fingerprints while both leg fingerprints matched. All unaffected weapons and ordinary Lancer poses matched. The largest staff-to-palm residual was below 0.00000024. Kael’s radial ratio error stayed below 0.00000008 and the spearhead transforms matched when both stances agreed.
- Mira healed the same damaged fourth group at ticks 0, 120, 240 and 360. The patient HP samples were 110.39474, 128.28947, 146.18421 and 165.92895 in both versions. Every other recorded squad had the same HP and cooldown trace as P02. This covers the existing eligible patient and surrounding full-health allies.
- Browser probes exercised 26 individual color edits and resets, alternate team tint, hit flash, profile overrides, the Knight study and clear/repopulate. Geometry and batch checks used the submitted instance buffers. The shared controls retained 70–100% followers and 100–130% Captains with 80/130 defaults. Regiment scale stayed at 100%.
- The gallery uses paired camera positions. Combat captures advance the readiness state across multiple display frames before taking each picture. Use **Heal** for the clearest view of the crook. The flag partially covers the crystal in the front and portrait views. In the rear view it can overlap the head. Nearby followers can hide part of the staff or spear. No exhaustive intersection, physical device, mobile GPU or WAN test was performed. The lane model covers the torso and head profile and uses the current displayed neighbors. It does not predict future peer motion or test individual weapon collisions.

### Scale and timing limits

At 70/100 with uneven steps (one to four simulation ticks per displayed sample) all four distinct attacks selected the thrust. At 100/130 the first attack used a thrust and the later attack used a bash after the larger peer entered the measured clearance margin at tick 35. The controlled horizontal fixture forced a clear lane, then a direct blocker at tick 75, then reopened the lane at 155. The three cases and default run recorded no choice change within a continuing stroke lock. The largest default readiness step was .174. At uneven sampling the largest displayed change was .630, so a low frame rate can still make the transition look abrupt. The original rate limits are retained. The smallest measured Kael butt clearance was .01428 above the displayed ground sample. The largest shaft-axis residual was below .00000013. The exact measured data are in [the trace summary](log/compare.log).

### Delivery checks

The source was built twice from a clean detached checkout with identical bytes. The downloaded standalone and ZIP both matched the isolated artifact commit. The HTML extracted from the retrieved archive matched the clean build byte for byte. The launch probe allowed the local document and its embedded resources and blocked external access.

The matched C05, P02 and P03 Regiment screenshots had identical PNG bytes, SHA-256 d3126248b11694f7fb94bc190b557666eb5320c96251f4a506b633d4441b8313. [Frozen C05](ref-reg.png) · [P03](../views/mi-reg.png). All 19 paired gallery views decoded and the layout fit a 375-pixel viewport. The camera and movement screenshot probes use an instrumented offline copy. Owner acceptance is pending.

Downloaded Solo opened over loopback with 25 imported figures, 128 calls, 60,528 triangles and zero page errors. The browser made one request for the document. Slider ranges and reset passed. Managed Chromium returned ERR_BLOCKED_BY_ADMINISTRATOR for file URLs before page execution. Double-click launch remains unverified here.

The complete C05 differential matched all 665 sampled frames on authoritative state hashes, rendered model records, weapon transforms, pose, root positions and banner data. See [Regiment comparison](log/regiment.log).

## Matched rendering workload

| Training | Draw calls P02 → P03 | Triangles | Visible geometry bytes | Infantry batches |
|---|---:|---:|---:|---:|
| line | 129 → 128 | 59,212 → 60,528 | 599,744 → 739,501 | 45 → 45 |
| march | 129 → 128 | 59,212 → 60,528 | 599,744 → 739,501 | 45 → 45 |
| battle | 194 → 193 | 68,116 → 69,432 | 817,760 → 949,741 | 45 → 45 |
| heal | 194 → 193 | 68,116 → 69,432 | 817,760 → 949,741 | 45 → 45 |
| recovery | 170 → 169 | 67,732 → 69,048 | 816,608 → 948,589 | 45 → 45 |
| reg | 79 → 79 | 61,180 → 61,180 | 201,450 → 201,450 | 15 → 15 |

The new robe and head surfaces, cloned sleeve shapes and staff account for the additional visible geometry. Both healer torso variants and their sleeves are cached. The staff combines the shaft and curved head into one mesh, with a second piece for the crystal. The counters are from Chromium with SwiftShader, including a moving formation and active encounter. Timings reflect a shared software renderer.

## Files

SHA-256 of both retrieved files

```
d3526ac4306ad10334d8cdaee6cdc47bec710421815bbac55af21f1831300723  Veilwards_P-VIS-02-P07-P02-P03_Solo.html
1d44c93cb2aa70435be9a8ea56d82ec271ffbc7d385881b0a5f5d5ad36fd9e01  Veilwards_P-VIS-02-P07-P02-P03_review.zip
```

## Reproduction

Use Three.js 0.180.0 at ../node_modules/three, Playwright Core and /usr/bin/chromium. From the P03 commit place the verification scripts in ../ml, the P02 standalone in ../kw-delivery, and the C05 standalone in ../p6c5-delivery. The C05 reference trace was retained from the [P02 measurements](https://github.com/dorgesilas/Veilwards/blob/4aa6643607b80ddd559b49ab6f6717b530d81d2c/verification/traces.tar.gz). Start with empty output directories. The instrumentation runs in memory. Each trace row contains tick, authority digest, squad status, banner data, models and any clearance samples. The model fields are group, slot, type, XYZ, heading, phase, gait, feet, geometry fingerprints, torso matrix, hand, grip error, readiness, swing, equipment, blocked and locked. The equipment fields are region, low point relative to the ground sample, and world matrix. To check the included traces directly, extract traces.tar.gz into verification and run compare.py and regiment.py there.

```sh
python3 tools/build_infantry.py ../node_modules/three/build
node tools/infantry_spear.cjs
node tools/infantry_archer.cjs
node tools/infantry_lanes.cjs
mkdir -p ../ml/accepted/log ../ml/accepted/views
node ../ml/review.cjs old trace ../ml/accepted
node ../ml/review.cjs mi trace ../ml/accepted
node ../ml/special.cjs old photos ../ml/accepted
node ../ml/review.cjs mi photos ../ml/accepted
node ../ml/special.cjs mi photos ../ml/accepted
node ../ml/attack.cjs old photos ../ml/accepted
node ../ml/attack.cjs mi photos ../ml/accepted
node ../ml/extend.cjs mi reg ../ml/accepted
node ../ml/frozen.cjs ref photos ../ml/accepted
cd ../ml/accepted
# Place the frozen ref-reg.jsonl in log/
python3 ../compare.py
python3 ../regiment.py
# Extract the review ZIP under offline/
node ../decode.cjs
node ../launch.cjs
```
