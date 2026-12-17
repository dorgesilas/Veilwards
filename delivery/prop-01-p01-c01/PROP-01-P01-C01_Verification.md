# Veilwards · PROP-01-P01-C01 verification

**PASS for isolated implementation verification. Owner review pending.** The C01 lab covers 20 roles and 55 unique GLBs. Its renderer and metadata have no gameplay authority. Performance remains a review concern on software rendering.

## Provenance

- Repository `dorgesilas/Veilwards`, local branch `experiment/prop-01-p01`
- Authorized parent `7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca`
- Parent tree `5292ea14384ffa8403547775255858691168a3e5`, parent src `352a7fa710d4225786ff5ef04516e84e41dc37a3`
- Reviewed commit `b60927a819bae62305ddf08300c6322aa19845b5`
- Full tree `eb0ef3e75f44f711c6a4c2e8d3cbda603949c0cc`, src `ed7d4bcb0b546fd4370516ad321892993aa30fa2`
- Assets ZIP SHA-256 `52e6d7c6342ee962c807e6a681a5f356433ecc3ec0dad872e2c691de4d366ebe`
- Manifest SHA-256 `0680b5709f913edd624ea44bc2ddee1dc74045912007c566ab9b2db49c255da5`
- Standalone HTML SHA-256 `2d119014447962c3b66e538e1c771db8b84ab0340e0ef9d6b375e19bc576aa6c`

The project owner confirmed the exact ENV commit for P01 only. Both the initial and final branch status were clean. The distinct Campaign research commit `3cd07310d52cdfb69e7588f83cf18d8036c0d53e` had tree `bc0a640608b0e5e0c3cf117bc061829dd76f6ff6` and src `280205e5cee3c0847cdf54bdcf39a187053431fa`. It was not merged. There is no remote push, tag or promotion. The transfer includes a verified Git bundle with one commit and the authorized parent as prerequisite. In an existing clone with that parent, inspect with `git bundle verify PATH/PROP-01-P01-C01.bundle` and fetch into a fresh local branch with `git fetch PATH/PROP-01-P01-C01.bundle refs/heads/experiment/prop-01-p01:refs/heads/review/prop-01-p01-c01`.

### Complete change inventory

```
A	src/experiments/props/README.md
A	src/experiments/props/build.cjs
A	src/experiments/props/check.cjs
A	src/experiments/props/example.cjs
A	src/experiments/props/format.cjs
A	src/experiments/props/index.html
A	src/experiments/props/package-lock.json
A	src/experiments/props/package.json
A	src/experiments/props/recipes.cjs
A	src/experiments/props/reference.cjs
A	src/experiments/props/review.cjs
A	src/experiments/props/viewer.js
```

Tier 2 local feature per AGENTS.md. No changes to shared engine, ENV kit, NAV, ANIM, Campaign, fixtures, production build or delivery files. Only the isolated lab ran. Production gameplay regression, Batch 1, benchmark and battle tests were outside this risk scope.

## Inventory and geometry

| Role | Static XYZ envelope in tiles | Proposed collision | Density | Triangles L / M / H |
|---|---|---|---|---|
| `tent-small` | 1.470 × 0.928 × 1.312 | solid | always | 500 / 596 / 644 |
| `tent-large` | 1.990 × 1.278 × 1.672 | solid | always | 596 / 764 / 812 |
| `campfire` | 0.555 × 0.358 × 0.558 | passable | decorative | 440 / 528 / 544 |
| `bedroll` | 0.352 × 0.221 × 0.681 | passable | decorative | 120 / 192 / 240 |
| `cooking-pot` | 0.352 × 0.382 × 0.314 | passable | decorative | 260 / 420 / 516 |
| `bench` | 0.850 × 0.262 × 0.223 | passable | decorative | 48 / 60 / 60 |
| `crate` | 0.400 × 0.340 × 0.400 | passable | decorative | 180 / 252 / 300 |
| `barrel` | 0.358 × 0.424 × 0.358 | passable | decorative | 160 / 336 / 640 |
| `sack` | 0.320 × 0.357 × 0.323 | passable | decorative | 124 / 184 / 232 |
| `cart` | 0.623 × 0.393 × 0.952 | passable | decorative | 348 / 508 / 572 |
| `weapon-rack` | 0.780 × 0.575 × 0.320 | passable | decorative | 240 / 324 / 372 |
| `fence-light` | 1.200 × 0.468 × 0.140 | solid | always | 48 / 96 / 96 |
| `barricade` | 1.154 × 0.573 × 0.505 | solid | always | 72 / 96 / 96 |
| `stakes` | 1.000 × 0.591 × 0.161 | solid | always | 252 / 264 / 264 |
| `guard-shelter` | 0.981 × 0.978 × 0.912 | solid | always | 388 / 436 / 484 |
| `banner` | 0.498 × 1.183 × 0.250 | passable | always | 140 / 180 / 196 |
| `capture-standard` | 0.799 × 1.183 × 0.418 | passable | always | 128 / 156 / 172 |
| `medical-station` | 0.493 × 0.868 × 0.393 | passable | always | 168 / 248 / 248 |
| `extraction-beacon` | 0.506 × 1.302 × 0.472 | passable | always | 176 / 256 / 288 |
| `treasure-chest` | 0.499 × 0.373 × 0.347 | passable | always | 156 / 216 / 264 |

All 60 tier assignments were validated with Khronos glTF Validator 2.0.0-dev.3.10. No errors or warnings. Each distinct exported file has one opaque matte primitive and one material. Counts and SHA-256 are per file in manifest.json. Positions are finite, each triangle has nonzero area, local minimum Y is zero, and each tier edge differs from the union bounds by less than 0.04 tile. The medium and high tiers are byte-identical for bench, fence-light, barricade, stakes and medical-station. These reuse the medium GLB. The compact cart is proposed passable. Stakes use only the solid definition. The large tent has general command trim. The separate station provides the medical identity. No custom medical tent variant or opening chest animation is claimed.

Each role has close, RTS and three-tier images in previews/. The ordinary span is 16.6 tiles. The soldier is a scale reference. The banner hangs vertically with a pointed hem, the capture standard extends horizontally with a forked fly, the beacon has two raised arms around a tapered crystal, and the medical station has a squared plaque and contrasting cross. These silhouettes remain distinct at the tested desktop span. Small supply details disappear at that scale. The slope and reverse checks show a rigid 5° plane with the same local seating. The shadow is a simple planar projection. Irregular terrain, terrain following, combat readability and actual battlefield placement remain unverified.

## Replacement and UI

- `node check.cjs` rebuilt the standard library and a banded crate from an independently exported indexed GLB. Scale, rotation and unknown material fixtures were rejected. The original high crate SHA-256 is `bc06a33c6833ca7c88f51094ad4cd251f4f6383cdb9b8e7e6834c495d7589204`. The replacement SHA-256 is `41c5f7e025e9e572632ecb9f25bc4ea051fc472f3a3e13e0aa909539f8895d5b`.
- Both previews drew two independent instances in one prop batch at yaw 0° and 145°. Both hashes changed while the IDs and complete matrices matched. The footprint remained empty, the envelope stayed 0.4 × 0.34 × 0.4, and all 19 unrelated definitions and GLB hashes matched. See previews/checks.json and the two crate captures. Open the replacement HTML and choose Supply crate, Compare, Two placements.
- Twelve palette changes left the loaded geometry cache at 44 keys. The three palettes index one shared uniform table. At 600 placements, switching to low and halving decoration left 465 drawn with the same 330 protected placements and transforms.
- Chromium 156.0.8078.79, 1280 × 800 desktop, 1220 × 780 preview captures and 390 × 844 desktop emulation. Library selection, settings, bounds, reverse and next were exercised. No console or page errors. No physical phone or multi-touch measurement. Managed Chromium denied direct file navigation. Playwright fulfilled only the HTML route from the local build and rejected other requests. No network dependency was observed. File launch on unrestricted devices remains unverified.

## Matched software-renderer measurements

Two CPU quota cores in Cloud Linux, headless Chromium 156.0.8078.79, ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver), Three r180, 1024 × 640 viewport, 574 × 534 render surface, DPR 1 and antialiasing. Initialization to first submitted frame took 527.1 ms in the benchmark session, excluding page transfer and parsing. Fixed 30 × 20 placement grid permuted by (193i + 283) mod 600. Same camera, field, viewport and no overlays. Counts are test workloads. Three warm-up frames precede each sample. Two passes in reverse order with at least 1.8 seconds per sample, ending on the next frame. FPS and nearest-rank p95 interval shown separately for each pass, pooled mean interval in ms. Raw frames, elapsed times and renderer memory object counts are in measurements.json. GPU memory in bytes was unavailable.

| Placed / drawn | Tier | Shadows / FX | FPS 1 / 2 | Mean ms | p95 ms 1 / 2 | Calls | Triangles | Prop batches / scene materials |
|---|---|---|---|---|---|---|---|---|
| 0 / 0 | high | on / on | 38.89 / 37.22 | 26.3 | 50.0 / 50.1 | 1 | 2 | 0 / 1 |
| 20 / 20 | high | on / on | 23.67 / 25.56 | 40.6 | 66.7 / 83.3 | 42 | 14,102 | 20 / 3 |
| 100 / 100 | high | on / on | 9.73 / 12.00 | 92.1 | 266.7 / 150.0 | 42 | 70,502 | 20 / 3 |
| 300 / 300 | high | on / on | 4.29 / 4.22 | 235.3 | 433.4 / 433.3 | 42 | 211,502 | 20 / 3 |
| 600 / 600 | high | on / on | 1.86 / 2.19 | 492.6 | 800.0 / 766.7 | 42 | 423,002 | 20 / 3 |
| 300 / 300 | medium | on / on | 4.70 / 6.05 | 185.7 | 333.4 / 216.6 | 42 | 183,662 | 20 / 3 |
| 300 / 300 | low | on / static | 6.61 / 6.00 | 158.7 | 200.0 / 316.6 | 41 | 136,322 | 20 / 3 |
| 300 / 300 | high | off / on | 7.24 / 6.55 | 145.1 | 266.8 / 300.0 | 22 | 105,902 | 20 / 2 |
| 300 / 300 | high | on / off | 4.17 / 4.36 | 234.4 | 433.2 / 433.4 | 41 | 211,202 | 20 / 3 |
| 300 / 300 | high | off / off | 6.61 / 5.84 | 160.9 | 366.6 / 299.9 | 21 | 105,602 | 20 / 2 |
| 300 / 228 | low half decor | off / off | 10.56 / 11.11 | 92.3 | 183.4 / 166.7 | 21 | 52,802 | 20 / 2 |

One unique mesh per prop batch in the stress scene. All calls and submitted triangles include the ground, optional projected shadows and shared smoke batch. The baseline contains only the ground. The fully enabled path stays at 42 calls for 20–600 instances. Triangles grow linearly. Shadows account for 20 additional calls and approximately double the submitted geometry. At 300 high, disabling shadows improves both runs. The effect-only difference is within run variation. The low static mode with reduced decoration is the fastest 300-placement case. The 600-placement runs have very few frames, so p95 is particularly noisy. These results do not establish real GPU, mobile or Campaign budgets.

## Checks and limitations

1. Git 2.56.1, Node 24.22.3, Python 3.12.14. Preflight `node tools/export_architecture.cjs ../env-check` passed 33 modules, 99 files, 233 variants and 2,859 joint checks. `python3 tools/build_terrain.py --three-build-dir ../node_modules/three/build --output ../env-check/terrain.html` built the reference lab. Compared with the historical P04 manifest, the authorized ENV source regenerated 48 different GLB hashes. Gate flank medium/high and both high bay sizes differed in triangle count. No historical files were edited. The source kit supplied the scale display.
2. A detached clean worktree at the reviewed commit ran `node check.cjs` from src/experiments/props, then `node review.cjs ../../../dist/check PATH_TO_PREVIEWS`. The timing harness ran with the additional `bench` argument on the identical HTML before the clean rebuild. Playwright 1.62.1 was available on the host. The portable lockfile pins 1.56.1 for independent use.
3. In a separate portable copy, `npm ci`, `node build.cjs ../reproduced` and `node check.cjs ../rechecks` succeeded. Recursive byte comparison against the clean Git build matched all generated files, including the replacement, source snapshots and HTML. Replacement HTML SHA-256 `debd3626c14eaf8b1ba113a5481e7e1a89c9b76b1dc2bb8611f45d737bc222fd`. Each ZIP has relative paths and SHA256SUMS. The outer receipt identifies both archives.
4. This is a review build. No real-time model importer, external generation, production playables, obstacle insertion, gameplay changes or composition work is included. Verify physical device performance and visual acceptance before considering integration.
