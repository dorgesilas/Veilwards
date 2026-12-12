# Veilwards · ENV-01-P04-C01

[Play Solo](Veilwards_ENV-01-P04-C01_Solo.html) · [Review gallery and performance report](index.html) · [Reusable GLBs and tools](ENV-01-P04-C01-assets.zip) · [Specifications](kit.md) · [Geometry counts](triangles.csv) · [Frame measurements](matrix.csv)

Download Solo and open it locally in a WebGL2 browser. For the offline report, keep index.html beside views/ and the evidence files. Press **B** for buildings or **N** for nature. Select **Module showcase**, choose an assembly and use **Inspect**. Size changes persist across layouts until Defaults or reset. A gate has narrow and wide versions. Building width changes bay and roof families. The remaining sliders add matching parts.

| West gate | Small settlement |
|---|---|
| ![Gate and towers](views/outpost.png) | ![Homes](views/settlement.png) |
| **Abandoned ruins** | **Component showcase** |
| ![Ruin](views/ruins.png) | ![Bridge and houses](views/gallery-east.png) |

## Scope

Detached presentation experiment, Tier 3. The parent is the accepted road correction. No changes to roads, cliffs, tree geometry, elevation, occupancy, pathfinding, health, army logic, production entry points or network code. The four arrangements are provisional. Visible props are filtered by optional static site envelopes. Turning clearance off preserves original placements, with possible clipping. The default outpost shows 144 of 155 natural props.

Units may walk or fight inside decorative buildings, through gate pillars and under decks. Structures never participate in selection, orders or collision. Towers can conceal units. Stacking or extending parts can intersect existing cliffs or a neighboring site. Terrain slopes can expose a corner or bury a footing. Small fascia and cap details can alias at long distance. When a layout changes in the same frame that building shadows turn off, some instances can retain their prior transforms for one frame. Captures use the second render after changing settings. Shadows remain dark in some views and start disabled for architecture. The material uses flat directional coloring and casting via the existing shadow pass. There are no new shadow receivers. No physical mobile test, GPU acceptance, Campaign or production authorization.

## Experimental source

* [Branch](https://github.com/dorgesilas/Veilwards/tree/experiment/env-01-modular-architecture-p04-c01)
* [Accepted parent](https://github.com/dorgesilas/Veilwards/commit/4fe7358adbeb5366be6d1b7e8b1adca383efa696) at `4fe7358adbeb5366be6d1b7e8b1adca383efa696`
* [Implementation](https://github.com/dorgesilas/Veilwards/commit/290560a6bbf60c06c678debff9a7a57e03e308af) at `290560a6bbf60c06c678debff9a7a57e03e308af`
* Solo SHA-256 `9d1c6ec1c63904c9c57a3876ce1c048a24bf1de4312d89653b52b14407bdcccd`
* The following commit adds this delivery directory. Run `git log -1 --format=%H -- experimental-delivery/env-01-p04-c01` at the delivery tip for its identity. The [bundle](ENV-01-P04-C01.bundle) contains the implementation delta. Run `git bundle verify PATH/TO/ENV-01-P04-C01.bundle` in a clone containing the parent, then `git fetch PATH/TO/ENV-01-P04-C01.bundle refs/heads/experiment/env-01-modular-architecture-p04-c01` to restore the implementation.

The build embeds Git identity. Rebuild in a clean checkout of the implementation with the pinned npm Three.js distribution and its LICENSE. Use the repository Python dependencies. The following commands assume a sibling dependencies directory.

```sh
git clone --single-branch --branch experiment/env-01-modular-architecture-p04-c01 https://github.com/dorgesilas/Veilwards.git laboratory
cd laboratory
(cd experimental-delivery/env-01-p04-c01 && sha256sum -c SHA256SUMS)
git switch --detach 290560a6bbf60c06c678debff9a7a57e03e308af
npm install --prefix ../dependencies --ignore-scripts three@0.180.0
python3 tools/build_terrain.py --three-build-dir ../dependencies/node_modules/three/build
sha256sum dist/Veilwards_ENV-01-P04-C01_Solo.html
node tools/export_architecture.cjs ../architecture
```

## Verification

At the delivery checkout, with Playwright 1.62.1, Chromium 156 and gltf-validator 2.0.0-dev.3.10 available, use the following commands. Set CHROMIUM to override /usr/bin/chromium. The scripts intercept the HTML request and run the standalone in Chromium with SwiftShader. An empty network list in the functional tests means no external subresource was requested.

```sh
d=experimental-delivery/env-01-p04-c01
before=experimental-delivery/env-01-p03-c02/Veilwards_ENV-01-P03-C02_Solo.html
after=$d/Veilwards_ENV-01-P04-C01_Solo.html
node tools/export_architecture.cjs ../architecture
node "$d/validate.cjs" ../architecture
node "$d/verify.cjs" "$before" "$after" ../recheck
node "$d/stability.cjs" "$after"
node "$d/profile.cjs" "$before" "$after"
node --test tests/navigation-occupancy.test.mjs tests/combined-anim-nav-campaign.test.mjs
node --test --test-name-pattern='pathfinder avoids blocked terrain' tests/regression.test.mjs
```

The report contains the original comparison matrix and captures. Timings are machine-specific, with synchronous readback and short samples. Renderer memory counters track cached assets, so compare them after warmup. Architecture needs one shared material, no texture and one batch per active module ID. Metadata for future footprints is descriptive only. No complete production suite or release validation was run.

A separate offline check loading the HTML bytes into Chromium with setContent used `node "$d/offline.cjs" "$after"`. Managed Chromium blocks file URLs here, so direct double-click launch is unverified. The published implementation was fetched into a new three-commit shallow clone. Its clean build matched Solo byte for byte, and all regenerated module files, plans and metadata matched the exported library.
