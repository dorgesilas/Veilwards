# Reproduce C02

[Source receipt](source.log) · [Published artifacts](artifact.log) · [Precommit comparison](precommit.log) · [Checksums](../SHA256SUMS)

|Reference|Source|src tree|Artifact|Evidence|
|---|---|---|---|---|
|C05|d9968809ae3ca7f658c64331844f1f7edb8df755|ea0cb23b2a119084fcafe36c9a4849835b9c249b|286ace050242339eccec8d01c2c69403d33fc9b1|[3cbe5ab](https://github.com/dorgesilas/Veilwards/tree/3cbe5abf8f65b2e84f9191ea4ff516ebe4427bf1)|
|C01 parent|c623334f09ab56ea6d919817bef90f0bf0b944eb|1ff08a67dfd891ea13c684be628663421c254904|815e1fa6dc118de51137a665fcf0a6007b16e57a|[eaa2fe5](https://github.com/dorgesilas/Veilwards/tree/eaa2fe5bf92d710273189a441e87125082f189b6)|
|C02|19095b3c565be643043bf654e3c6f7ee1514eb0e|8c648db65205f826495f35f4d2d896ee1d21b8f1|9b4e21f8438cd21766bef86261e7e20110ca96f7|This file's commit on delivery/p-vis-02-p07-p01-c02|

All three share engine tree 637ba67b4e661681a80891a4956c9a92c4e7f53a. Protocol 438 / Wire v10. Source branch experiment/p-vis-02-p07-p01-c02. Tier 2 local presentation. Verified C01 and C05 receipts and trees before editing.

|File|Bytes|SHA-256|
|---|---:|---|
|Veilwards_P-VIS-02-P07-P01-C02_Solo.html|2553167|ce0d80e253a1e9b56a35cf18751baae0eef51aafe130ee935e44347dd56d99cb|
|Veilwards_P-VIS-02-P07-P01-C02_Solo.zip|695305|bce054af2a6ad89cc4de87ad6ba5da259705e70e441ad52eb7bff648a229cd6b|

Clean build in a new parent directory. The builder checks both Three.js 0.180.0 module hashes. Archive timestamps can change when repacked. The delivered ZIP and HTML were read back from GitHub and compared to their local counterparts. The extracted HTML matches the clean detached build. Precommit C02 numerical traces, parity and UI sweep have hash e11183fdc6339bea972613cb831445e8cef957da624a0517e37f37cd77283fdf. A byte comparison excluding only the BENCHMARK_BUILD provenance line matched the final clean version. The launch test used the downloaded ZIP.

```sh
git clone --branch experiment/p-vis-02-p07-p01-c02 https://github.com/dorgesilas/Veilwards.git source
npm install --no-save three@0.180.0 playwright-core@1.62.1
cd source
git switch --detach 19095b3c565be643043bf654e3c6f7ee1514eb0e
git rev-parse HEAD HEAD:src HEAD:src/engine
python3 tools/build_infantry.py ../node_modules/three/build
(cd dist && sha256sum *P07-P01-C02*html && zip -Xq Veilwards_P-VIS-02-P07-P01-C02_Solo.zip Veilwards_P-VIS-02-P07-P01-C02_Solo.html)
```

Run from source with Chromium at /usr/bin/chromium, FFmpeg and DejaVu Sans installed. Pin the evidence checkout to the delivery note SHA if the branch moves. The timings depend on the renderer and host load.

```sh
git worktree add --detach ../p6c5-delivery 3cbe5abf8f65b2e84f9191ea4ff516ebe4427bf1
git worktree add --detach ../compat-delivery eaa2fe5bf92d710273189a441e87125082f189b6
git worktree add --detach ../par-delivery origin/delivery/p-vis-02-p07-p01-c02
mkdir -p ../parlab/log ../parlab/views ../parlab/offline
cp ../par-delivery/verification/*.py ../par-delivery/verification/*.cjs ../parlab/
unzip ../par-delivery/*Solo.zip -d ../parlab/offline
python3 verify.py --test-name-pattern="$(cat ../par-delivery/verification/pattern.txt)"
node tests/individual-animation.mjs
node tools/infantry_lanes.cjs
node tools/infantry_archer.cjs
node tools/infantry_spear.cjs
node tools/infantry_fit.cjs
node tools/infantry_fit.cjs --round
node tools/infantry_smoke.cjs ../parlab/log
node tools/captain_probe.cjs parity
node tools/captain_probe.cjs check
python3 ../parlab/mixed.py
node ../parlab/mixed.cjs mixed
python3 ../parlab/films.py
python3 ../parlab/perfbuild.py
node ../parlab/films.cjs c05 lineup
for b in c01 c02
do
 node tools/arrival.cjs "$b" all
 node ../parlab/films.cjs "$b" photos
 node ../parlab/live.cjs "$b"
 node ../parlab/redirect.cjs "$b"
done
for m in desktop mobile cpu
do
 node ../parlab/cpu.cjs "$m" ../parlab
done
cd ../parlab
python3 measure.py
python3 compare.py
python3 profile.py check
python3 perf.py
python3 cpu_stats.py
node launch.cjs
```

To regenerate the media in a disposable delivery checkout, run `python3 media.py` from parlab. To reanalyze archived evidence, unpack traces.tar.gz into parlab and run measure.py and compare.py. The companion test gallery.cjs expects the delivery directory served at /p07-p01-c02/ on loopback port 3000.

After both live runs, use `python3 paired.py live redirect` in parlab to encode the paired browser-order clips at simulation speed. The recorded simulations advanced .06 seconds per captured frame on this software renderer. The pairing script verifies that interval before encoding. For faster machines use the measured simulation timestamps. The standalone launch check and the browser-order records are distinct. The latter instrument only a temporary page copy for camera placement, selection and recording, leaving the frame scheduler active.
