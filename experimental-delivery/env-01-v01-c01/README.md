# Veilwards · Wilderness pilot

[Standalone HTML](Veilwards_ENV-01-V01-C01_Solo.html) · [Review atlas and recorded marches](index.html) · [Full verification report](verification.md) · [Performance CSV](performance.csv)

| W01 · Woodland Crossing | W02 · Broken Highlands |
|---|---|
| ![Woodland Crossing](views/W01-top.png) | ![Broken Highlands](views/W02-top.png) |
| **W03 · Forgotten Settlement** | **W04 · Deepwood** |
| ![Forgotten Settlement](views/W03-top.png) | ![Deepwood](views/W04-top.png) |

Download the Solo HTML or save the entire evidence directory to open the atlas locally. Use a WebGL2 browser. Beachhead is the default. Select a named layout or press Random. Open Performance for the current ID and selection seed. New runs discard pending orders. Foliage density and visibility do not remove obstacles.

## ENV-DEV-01 source record

* [Frozen P05-C02](https://github.com/dorgesilas/Veilwards/tree/experiment/env-01-battlefield-composition-p05-c02) · implementation and direct parent `0485a5b9f54d8ce12fb2b5ace47968ce9bed8d30` · delivery `2044810ce33a5ad95a51ef5be53d58a8f9dcfd14`
* Parent Solo SHA-256 `f10a09e56b858269a2adcc451955252ce8831cf9efb756ca7686e29b9503c56b`
* [V01-C01 branch](https://github.com/dorgesilas/Veilwards/tree/experiment/env-01-v01-wilderness-variants) · [implementation](https://github.com/dorgesilas/Veilwards/commit/7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca) `7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca`
* Implementation Git tree `5292ea14384ffa8403547775255858691168a3e5` · runtime tree (HEAD:src) `352a7fa710d4225786ff5ef04516e84e41dc37a3`
* Solo SHA-256 `7da8c876ef90bf42609f3592be888325af926983e94a8ee4b05ba08dfc11ab9a`
* The delivery commit adds only this directory. Find its identity with the log command below. The [incremental bundle](ENV-01-V01-C01.bundle) requires the frozen parent implementation. Verify it with git bundle verify, then fetch its refs/heads/experiment/env-01-v01-wilderness-variants ref to recover the implementation as FETCH_HEAD.

## Reproduction

The build embeds Git identity. Use the clean implementation revision. The following clones the delivery, verifies it, preserves its evidence in a separate directory and rebuilds at the source commit.

```sh
git clone --single-branch --branch experiment/env-01-v01-wilderness-variants https://github.com/dorgesilas/Veilwards.git wilderness
cd wilderness
git log -1 --format=%H -- experimental-delivery/env-01-v01-c01
cp -R experimental-delivery/env-01-v01-c01 ../evidence
(cd ../evidence && sha256sum -c SHA256SUMS)
git switch --detach 7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca
npm install --prefix ../deps --ignore-scripts three@0.180.0
python3 tools/build_terrain.py --three-build-dir ../deps/node_modules/three/build
cmp dist/Veilwards_ENV-01-V01-C01_Solo.html ../evidence/Veilwards_ENV-01-V01-C01_Solo.html
node --test tests/navigation-occupancy.test.mjs tests/combined-anim-nav-campaign.test.mjs
node --test --test-name-pattern='pathfinder avoids blocked terrain|marching|spaced Defense' tests/regression.test.mjs
cd ../evidence
python3 audit.py
```

The check scripts use Node 24, Playwright 1.62.1 and Chromium 156. CHROMIUM overrides /usr/bin/chromium. Run from a writable copy with the standalone adjacent. Scripts write new dumps to stdout. The views and move checks also write images and trace files. The common harness intercepts the local document in an offline browser. The live harness loads the unmodified bytes directly. The admin restriction on file navigation and software renderer limitations are detailed in the report.

```sh
for s in survey move controls edits turn legacy live views profile ticks recheck
do
  node "$s.cjs" > "new-$s.json"
done
REVERSE=1 node recheck.cjs > new-reverse.json
# Set BASELINE=1 and SOLO to the frozen P05-C02 HTML for profile, ticks and recheck.
```

The accepted parent branch is unchanged. No production or Campaign integration is included. The candidate awaits owner review.
