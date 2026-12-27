# C07 replay

Use a disposable clean checkout of the isolated review branch with the implementation and Stage 1 objects available. The historical harnesses write to their original evidence directories. Run from the repository root. This run used Python 3.12, Playwright, Chromium at /usr/bin/chromium, Node 24, playwright-core, Pillow, DejaVu Sans, ffmpeg and zstd.

```bash
set -e
T=tests/miniature
R=$T/recovery
python3 -B "$R/prepare.py"
python3 -B "$R/buildproof.py"
mkdir -p dist/pinned/tests/miniature
python3 -B "$T/momentum/trial.py"
python3 -B "$T/momentum/check.py"
python3 -B "$T/momentum/extra.py"
python3 -B "$T/prep/capture.py"
python3 -B "$T/prep/check.py"
python3 -B "$T/prep/extra.py"
python3 -B "$T/prep/review.py"
python3 -B "$R/observe.py" 5 6 7
python3 -B "$R/mousecheck.py"
python3 -B "$R/candidate.py"
python3 -B "$R/more.py"
python3 -B "$R/compare.py"
python3 -B "$R/edges.py"
python3 -B "$R/orders.py"
python3 -B "$R/terrain.py"
python3 -B "$R/pack.py" 40 20 mixed
python3 -B "$R/film.py" 5 6 7
python3 -B "$R/idle.py"
python3 -B "$R/video.py"
python3 -B "$R/offline.py" dist/returned/*C07*html
python3 -B "$R/cost.py" render cpu heap
python3 -B "$R/repeat.py"
python3 -B "$R/collect_gc.py"
python3 -B "$R/hot.py"
python3 verify.py
node tests/individual-animation.mjs
THREE_BUILD_DIR="$PWD/dist/three" node --require ./tests/miniature/prep/navigation.cjs --test tests/training-damage-containment.browser.mjs
```

The preparation script recovers the two Three.js files and license from C03. The builder verifies both hashes. It checks the Stage 1 plus C04 and C05 trees in a disposable index. It uses historical commit stamps only for the ignored historical loaders and verifies their exact published hashes. The archived playables in dist/returned keep the new stamps. The returned C06 and historical C06 differ only in the commit field. The C06 in the three-way clock files comes from the byte-normalized original suite. The mouse, additional recovery, order, cost and film runs use returned bytes. The body matrices in film must equal those of the matching clock file.

## Reading the records

Each role TSV is zstd-compressed. Each line has the case and build tag, a tab, then one unmodified JSON array from the browser. A, B, C suffixes here mean C05, C06, C07 respectively. Added cases have B and C only. Use the [original schema](../prep/README.md). The submitted body center is root[12] and root[14] in each member. The visible array starts with the underlying station coordinates. Subtract the squad root from the submitted center for the visible local offset. The off and home fields remain the C06 scoring and rematching values. The optional pose field records gait, left and right lift, bounce and ground. Each mouse gzip is a single array with the build number in its filename.

To recheck archived clock streams without recapturing, run prepare.py first. Restore each raw array in dist/sealed, then run compare.py and edges.py. For the historical prep/check.py, run it before moving its output to the inherited directory used in the report.

```python
import gzip, pathlib, subprocess
for file in pathlib.Path('evidence/P-VIS-03-P02-C07').glob('*.tsv.zst'):
    dest = pathlib.Path('dist/sealed') / file.name.split('-')[0]
    dest.mkdir(parents=True, exist_ok=True)
    with subprocess.Popen(['zstd', '-dc', str(file)], stdout=subprocess.PIPE) as proc:
        for line in proc.stdout:
            name, row = line.rstrip(b'\n').split(b'\t', 1)
            (dest / (name.decode() + '.gz')).write_bytes(gzip.compress(row, mtime=0))
    assert proc.returncode == 0
```

Order ZIPs use pair-local A/B tags. The inherited directory compares C05/C06, the top level compares C06/C07. CPU and render JSON arrays are in build order 5, 6, 7. Fields are viewer ms, complete tick ms, calls, triangles, geometries, textures, displayed count, Vanguard route length and Spearman route length. Only render runs submit to the GPU. Heap summaries give sampled total and named function self estimates in bytes. GC samples are independent of timing and allocation sampling.
