# Reproduce the C03 candidate

The source branch is `experiment/p-vis-02-p07-p01-c03`. The artifact and evidence branch is `delivery/p-vis-02-p07-p01-c03`. The latter has separate history. Read the evidence commit from the pinned directory URL or run `git rev-parse HEAD` there. The artifact commit below contains the exact final files. Use the evidence tree for the comparison page.

| Item | Identity |
|---|---|
| Final source | `170bc2d87894a78a1a98d9682d51406f6eaf814a` |
| src | `cd7b3b3bb95eca07870c4cea56363e88abe9d13c` |
| Shared engine | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| Compatibility | Protocol 438 / Wire v10 |
| Final game files | `d4f4b96c1c26037a6e76cfd945d7610ed1eac687` |
| HTML · 2,546,611 bytes | `6f8be424729f270a7c47669931a13b92bf6da0314f46d6cfa832fee4ba223ea7` |
| ZIP · 693,764 bytes | `490a1cbd496e6dd170247655a96683d0472b3966032d66e5a8fda31121efd5d6` |

[Build receipt](log/source.log) · [Downloaded artifacts](log/artifact.log) · [Launch results](log/launch.log) · [Checksums](../SHA256SUMS)

## Starting references

| Build | Source and src | Artifact and evidence |
|---|---|---|
| C02 | `19095b3c565be643043bf654e3c6f7ee1514eb0e` · `8c648db65205f826495f35f4d2d896ee1d21b8f1` | `9b4e21f8438cd21766bef86261e7e20110ca96f7` · [9e27c8b3c0e21f6e8a2d90d272929c8e27f01915](https://github.com/dorgesilas/Veilwards/blob/9e27c8b3c0e21f6e8a2d90d272929c8e27f01915/verification/REPORT.md) |
| P06 C05 | `d9968809ae3ca7f658c64331844f1f7edb8df755` · `ea0cb23b2a119084fcafe36c9a4849835b9c249b` | `286ace050242339eccec8d01c2c69403d33fc9b1` · [3cbe5abf8f65b2e84f9191ea4ff516ebe4427bf1](https://github.com/dorgesilas/Veilwards/tree/3cbe5abf8f65b2e84f9191ea4ff516ebe4427bf1) |

The isolated source starts at the exact C02 source. Both earlier deliveries passed their checksum manifests. All three runtime trees have the same engine subtree. Only the experimental infantry inputs, assembly and tests changed. Three.js 0.180.0 is embedded. Both module digests are checked by the builder.

## Clean build and local use

Run from an empty directory with Git, Python 3, Node and npm. Pin the source before running the builder. It records the Git identity and dirty flag. Archive timestamps may change if you repackage the HTML.

```sh
git clone --branch experiment/p-vis-02-p07-p01-c03 https://github.com/dorgesilas/Veilwards.git found
git -C found switch --detach 170bc2d87894a78a1a98d9682d51406f6eaf814a
npm install --no-save three@0.180.0 playwright-core@1.62.1
cd found
git status --short
python3 tools/build_infantry.py ../node_modules/three/build
sha256sum dist/Veilwards_P-VIS-02-P07-P01-C03_Solo.html
```

Extract the downloaded ZIP and open the HTML in a WebGL2 browser. For browsers that restrict local files, serve the extracted folder with `python3 -m http.server 8000 --bind 127.0.0.1` and follow the file link at http://127.0.0.1:8000/. No internet connection is needed. In the full delivery checkout the same server also serves `compare.html`. Verify the delivery checkout with `sha256sum --quiet -c SHA256SUMS`.

## Targeted replay

The lab used Linux, Chromium 156.0.8078.79 at /usr/bin/chromium, SwiftShader, Playwright Core 1.62.1 and Node 24.22.3. Work from the clean source checkout. Put the evidence directory contents in sibling `f3`. Put the pinned C02 and C05 HTML files in siblings `par-delivery` and `p6c5-delivery`. Put extracted C03 in `f3/offline`. Keep an untouched evidence copy if rerunning. Extract `measurements.tar.gz` and `final-traces.tar.gz` inside f3 for archived JSON and step data. For the archived comparison page generator, copy the delivered views to f3/views and keep the delivery checkout at sibling found-delivery.

```sh
mkdir -p ../f3/log ../f3/views
node tests/individual-animation.mjs
node tools/infantry_lanes.cjs
node tools/infantry_spear.cjs
node tools/infantry_archer.cjs
python3 verify.py --test-name-pattern="$(cat ../f3/pattern.txt)"
node tools/infantry_smoke.cjs
node tools/captain_probe.cjs check
node tools/captain_probe.cjs parity
node ../f3/mixed.cjs mixed
node tools/arrival.cjs c02 swap
node tools/arrival.cjs c02 all
node tools/arrival.cjs c03 all ../f3 legacy
node ../f3/batch.cjs c03 scales
node ../f3/batch.cjs c03 gallery
node ../f3/batch.cjs c02 film
node ../f3/batch.cjs c03 film
node ../f3/recheck.cjs c02
node ../f3/recheck.cjs c03
node ../f3/cpu.cjs desktop
node ../f3/cpu.cjs mobile
node ../f3/cpu.cjs cpu
node ../f3/live.cjs c03
cd ../f3
node launch.cjs
python3 measure.py
python3 metrics.py
python3 validate.py
python3 profile.py check
python3 perf.py
python3 cpu_stats.py
python3 compare.py
```

### Provenance within the run

The early 100/115 C03 numerical replay used a development HTML with digest `6bb07837011e60a819dbfef35ce7d3bb7c908936e115902e2ad3f778bc24c604`. The next revision removed unreachable Training markup from the Showcase binder and two unused style rules. The first clean build was [5ec8237](https://github.com/dorgesilas/Veilwards/commit/5ec82378429a2a5db359ec81be8b861c6db0d77b), HTML digest `42e10123b0c3348b3f7dbcacf050c140b28c2d8f10ed8ad3aa8fb9b6086b53b8`. UI, same-pose parity, mixed, desktop counters, scale sweeps and stills came from that build. The only HTML changes after that checkpoint were the build identity and a condition that disables Warband scaling when a test forces the historical pre-parity finish. Active C03 always locks parity on. The retired 106/114 global preset probes now target only the historical Regiment fixture. The old off-mode comparison initially exposed the need for the guard. Both historical finish checks then passed.

The full early captures store individual cloth vertices by value. Their matrix array was shared inside each evaluation chunk, so it describes the chunk's last frame. Earlier 30-tick and 35-tick batches can differ in that matrix even with identical anchors and cloth vertices. Use the final per-frame copies in final-traces.tar.gz for banner transforms. The archived native probe runs on the final source now copy matrices on every sample. The active branch never reads these test instruments. All stills and movies use real WebGL draws. Numeric trajectories use a fixed clock and stop before GPU submission. The test-only swaps never change either downloadable game.


Use `marks.peer` and `anchor` for per-frame neighbor movement. The optional nested `neighbor.off` object reflects the last sample in each capture chunk. The recorded world positions, member gait, feet, heading and phase are individual samples. The supplied replay helper also copies this convenience field by value on future runs. The final validator checks every individual movement field used for comparison and the corrected cloth matrices. C02's normal-input clip comes from the [prior delivery](https://github.com/dorgesilas/Veilwards/tree/9e27c8b3c0e21f6e8a2d90d272929c8e27f01915). To re-encode with FFmpeg, run `node ../f3/live.cjs c02` and `node ../f3/live.cjs c03` from found, followed by `python3 paired.py live` from f3. Wall-clock timings depend on the machine. The canvas clips exclude the DOM overlay.

The published HTML, extracted ZIP and preview entry point compared byte for byte with the clean detached build. Chromium opened the extracted document over isolated loopback, rendered 25 imported figures and requested no other network resource. This managed browser denied direct file navigation with ERR_BLOCKED_BY_ADMINISTRATOR. Direct double-click launch remains unverified here.
