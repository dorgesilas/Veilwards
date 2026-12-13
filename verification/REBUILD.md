# Recovering the P04 review build

Use a fresh checkout of dorgesilas/Veilwards with the experimental and delivery refs fetched. The layout below places Three.js 0.180.0 and playwright-core 1.62.1 under the shared parent node_modules directory. The builder checks the two pinned Three.js files. Validation used Python 3.12.14, Node 24.22.3 and Chromium 156 at /usr/bin/chromium. ImageMagick and FFmpeg are used for the contact sheets and video.

## Exact source and artifact

```bash
git worktree add --detach ../polish df417aaab03349b756581f787a5f34e7a728dc8d
git worktree add --detach ../round-delivery 4d1dddcad8ccbec1a094b4693a47708af67740b3
git worktree add --detach ../polish-delivery origin/delivery/p-vis-02-p04
cd ../polish
git rev-parse HEAD HEAD:src HEAD:src/engine
git diff --check 4a398b4b777f2db54e3079f93be7513d44497dea
(cd ../round-delivery && sha256sum -c --quiet SHA256SUMS)
(cd ../polish-delivery && sha256sum -c --quiet SHA256SUMS)
git worktree add --detach ../polish-build HEAD
python3 tools/build_infantry.py ../node_modules/three/build
(cd ../polish-build && python3 -B tools/prepare_equipment.py && python3 -B tools/prepare_roundness.py && git diff --exit-code && python3 tools/build_infantry.py ../node_modules/three/build)
file=Veilwards_P-VIS-02-P04_Solo.html
cmp dist/$file ../polish-build/dist/$file
cmp dist/$file ../polish-delivery/$file
mkdir -p ../p04/checks
python3 -m zipfile -e ../polish-delivery/Veilwards_P-VIS-02-P04_Solo.zip ../p04/offline
cmp dist/$file ../p04/offline/$file
sha256sum dist/$file
```

The published archive has one member. The exact packaging command below writes an independent copy in the scratch directory.

```bash
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
f=Path('dist/Veilwards_P-VIS-02-P04_Solo.html')
with ZipFile('../p04/'+f.stem+'.zip','w') as z:
    z.writestr(ZipInfo(f.name,(2026,12,13,0,0,0)),f.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=9)
PY
cmp ../p04/Veilwards_P-VIS-02-P04_Solo.zip ../polish-delivery/Veilwards_P-VIS-02-P04_Solo.zip
```

## Checks and comparison media

Run the dedicated checks from the same polish worktree. Run the benchmark separately from other CPU-intensive checks. Timing and individual pixels can vary by platform. The shared suite uses the standard engine build, so the experiment has its own browser runs.

```bash
cp ../polish-delivery/verification/{presentation.cjs,launch.cjs,landscape.cjs,stats.py,match.py,sheet.sh,clip.py} ../p04/
node tools/infantry_refinement.cjs
node tools/infantry_fit.cjs --round --refined
node tools/infantry_standby.cjs --refined
node ../p04/presentation.cjs bench ../p04/bench
node ../p04/presentation.cjs gallery ../p04/gallery
node ../p04/presentation.cjs history ../p04/history
node ../p04/presentation.cjs film ../p04/film
node tools/infantry_smoke.cjs ../p04/smoke
node tools/infantry_review.cjs stability ../p04/sword
node tools/infantry_review.cjs review ../p04/review
node tools/infantry_review.cjs measure ../p04/measure
cd ../p04
node launch.cjs
node landscape.cjs
cp bench/bench.json gallery/gallery.json history/history.json film/film.json sword/stability.json review/review.json smoke/standalone.json measure/measure.json .
python3 match.py
python3 stats.py
```

For separate media copies, set the output path in the scratch copies of sheet.sh and clip.py to a new directory before running them. The [shared verification script](standard.sh) runs from the implementation directory. [Original correspondence checks](correspondence.sh) include environment-specific comparison paths for the author's preview and downloaded files.
