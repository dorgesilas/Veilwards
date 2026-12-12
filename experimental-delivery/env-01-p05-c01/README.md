# Veilwards · ENV-01-P05-C01

[Play Solo](Veilwards_ENV-01-P05-C01_Solo.html) · [Gallery and measurement report](index.html) · [Field data](fields.json) · [Placement format](survey.md) · [Performance CSV](performance.csv)

This Tier 3 detached laboratory extends the accepted architecture experiment. Its purpose is to compare three larger fields under the same combat, movement and rendering rules. Each composition uses the P03-C02 road atlas and cliff renderer, P02/P03 vegetation and the P04 kit. No new model imports, production modifications, authored Campaign stages or scenario generator are included.

| Beachhead · 41 × 21 | Wilderness · 55 × 25 | Eastern Front · 51 × 25 |
|---|---|---|
| ![Landing](views/beach-wide.png) | ![Woodland clearing](views/wild-wide.png) | ![Fortified road](views/front-wide.png) |
| ![Tide line](views/beach-overview.png) | ![Forest trails](views/wild-overview.png) | ![Market district](views/front-overview.png) |
| ![Signal tower](views/beach-landmark.png) | ![Lost cloister](views/wild-landmark.png) | ![Frontier gate](views/front-landmark.png) |

## Controls and boundaries

Open the standalone HTML in a WebGL2 browser. Use the selector, **Landmark**, **Overview** or the center icon. Use **B** and **N** for architecture and nature. Terrain comparisons are inside Environment. Choose an army load and mode at lower left. Click a unit and right-click the ground or an enemy. Space pauses, drag pans, right-drag rotates and the wheel zooms. The three new compositions replace the small showcase selector. Its accepted version remains on the parent branch.

Choosing a different field redeploys both armies at the selected load. It applies the field palettes, centers the view and preserves quality and shadow choices. Modules remain adjustable. The maximum site envelope can hide some props even after shortening a wall. The map changes only on explicit field selection. The original pathfinding and occupancy code consumes the surveyed cliffs. Structures, trees, ground pigment and roads have no authority. Armies may pass through walls, under bridge decks or behind buildings. The extra surf mesh beyond the Beachhead edge cannot be ordered onto. The woodland timber deck sits over dry ground. Cosmetic crossings grant no traversal. Large module edits can run into the surrounding terrain. Each structure samples one ground anchor.

Building shadows start off. Enabling them uses the existing directional shadow pass for casting and softly weighted reception on the painted faces. Master shadows override the individual switches. Direction, army materials, map size, bias and filtering are preserved. Wider light coverage can soften small details or show stair steps. No separate receiver mesh or extra shadow texture is used for buildings.

## Source preservation

* [Experimental branch](https://github.com/dorgesilas/Veilwards/tree/experiment/env-01-battlefield-composition-p05-c01)
* Accepted P04 implementation `290560a6bbf60c06c678debff9a7a57e03e308af`
* Accepted P04 delivery `c079820531056566ce42ab64cf304d0abc979160`
* P04 Solo SHA-256 `9d1c6ec1c63904c9c57a3876ce1c048a24bf1de4312d89653b52b14407bdcccd`
* [P05 implementation](https://github.com/dorgesilas/Veilwards/commit/9fac14b5d4cf977156c3616bbf37b4e6a9b4c1a3) `9fac14b5d4cf977156c3616bbf37b4e6a9b4c1a3`
* P05 Solo SHA-256 `82e538d686a7646fa281e2c6c94c1378360bee74060bf43b5eeed0e48ea98e57`
* The next commit preserves this directory. Obtain its identity with `git log -1 --format=%H -- experimental-delivery/env-01-p05-c01` at the delivery tip. [Incremental bundle](ENV-01-P05-C01.bundle) requires the accepted P04 delivery. In a clone containing that parent, run `git bundle verify PATH/TO/ENV-01-P05-C01.bundle` and `git fetch PATH/TO/ENV-01-P05-C01.bundle refs/heads/experiment/env-01-battlefield-composition-p05-c01` to recover the implementation as FETCH_HEAD.

The build embeds Git identity. Reproduce from the clean implementation checkout with the Python build dependencies and the pinned npm distribution of Three.js including its license.

```sh
git clone --single-branch --branch experiment/env-01-battlefield-composition-p05-c01 https://github.com/dorgesilas/Veilwards.git expedition
cd expedition
(cd experimental-delivery/env-01-p05-c01 && sha256sum -c SHA256SUMS)
git switch --detach 9fac14b5d4cf977156c3616bbf37b4e6a9b4c1a3
npm install --prefix ../deps --ignore-scripts three@0.180.0
python3 tools/build_terrain.py --three-build-dir ../deps/node_modules/three/build
sha256sum dist/Veilwards_ENV-01-P05-C01_Solo.html
```

## Evidence

Use Node 24, Playwright 1.62.1 and Chromium 156. CHROMIUM overrides /usr/bin/chromium. Run scripts from a writable copy of this folder with the standalone adjacent. The gallery script writes to views/. The scripts use an offline browser context. A local intercepted navigation supplies the standalone test document. The live check loads the HTML bytes directly. No WebGL hardware or physical mobile results are claimed.

```sh
node verify.cjs
node shadows.cjs
node live.cjs
node profile.cjs
node stability.cjs
node scenes.cjs
```

From the repository root the scoped engine checks were run with the commands below.

```sh
node --test tests/navigation-occupancy.test.mjs tests/combined-anim-nav-campaign.test.mjs
node --test --test-name-pattern='pathfinder avoids blocked terrain|marching|spaced Defense' tests/regression.test.mjs
```

See [engine checks](navigation.txt), [field and army checks](verify.json), [shadow checks](shadows.json), [live controls](live.json), [performance samples](performance.json), [switching](stability.json), [view settings](scenes.json) and [checksums](SHA256SUMS). Production and full release suites were outside this experiment.
