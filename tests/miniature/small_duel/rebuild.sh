#!/usr/bin/env bash
set -eu
out=$1
export VEILWARDS_SOURCE_COMMIT=$(git rev-parse "$2")
mkdir "$out"
git archive "$VEILWARDS_SOURCE_COMMIT" | tar -x -C "$out"
cd "$out"
python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
python3 -B tools/build_small_duel.py "$PWD/dist/three"
wc -c dist/*P04-C07-A02*.html
sha256sum dist/*P04-C07-A02*.html
