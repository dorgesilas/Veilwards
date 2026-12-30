#!/bin/bash
# Checkpoint 1: Verify pinned C05 baseline identity, byte-for-byte rebuild,
# and run timing, crowded-blocker, and leg-articulation baseline audits.
set -eu
test "$(git rev-parse 22cb9a47096cb6c167906fd55b4ab5f912b0a692^{tree})" = "f9003bec3553ccdc528375d2f69b9974f613db02"
test "$(git rev-parse 429bdc49f92152514efd1a73ef1b8781021a619a^{tree})" = "8b6ecbb98b6706f1287c18556b3785ec86acf964"
git merge-base --is-ancestor 22cb9a47096cb6c167906fd55b4ab5f912b0a692 429bdc49f92152514efd1a73ef1b8781021a619a

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
bash tests/miniature/refine/rebuild.sh "$work/c05" 22cb9a47096cb6c167906fd55b4ab5f912b0a692
built="$work/c05/dist/Veilwards_P-VIS-03-P04-C05_Combat_Footwork_Refinement_Solo.html"
pinned="artifacts/P-VIS-03-P04-C05/Veilwards_P-VIS-03-P04-C05_Combat_Footwork_Refinement_Solo.html"
cmp "$built" "$pinned"
test "$(wc -c < "$built")" = "2720953"
test "$(sha256sum "$built" | awk '{print $1}')" = "66e9d551a1dbe35ecb927ff9035a485a51d2fcc7373b8c0998782cfde33a8ee2"

if [ ! -d dist/three ]; then
 python3 -B -c "exec(open('tests/miniature/recovery/prepare.py').read().split('shutil.copytree')[0])"
fi
cp "$pinned" dist/
if [ ! -f dist/mixed8.html ]; then
 PYTHONPATH=tools python3 -B - <<'PY'
from pathlib import Path
from build_miniature_articulation import articulation
from build_captain_facing import facing
from build_footwork import footwork
from build_refinement import refine
three = Path('dist/three').resolve()
m10 = articulation(three, mixed=True).decode()
Path('dist/mixed10.html').write_text(m10)
m7 = footwork(facing(m10, True))
Path('dist/mixed7.html').write_text(m7)
Path('dist/mixed8.html').write_text(refine(m7))
PY
fi

node tests/miniature/healer/host.mjs P04-C05 tests/miniature/dueling/baseline_audit.js > dist/c05_warband_audit.json
node tests/miniature/healer/host.mjs mixed8 tests/miniature/dueling/baseline_audit.js > dist/c05_regiment_audit.json
echo "CHECKPOINT 1 VERIFIED: C05 byte parity, timing windows, crowded blockers, and leg drift audited."
