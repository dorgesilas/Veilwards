#!/bin/bash
# In a clean, stamped archive with the historical artifacts in dist/.
set -eu
T=tests/miniature/healer
C=tests/miniature/captains
V=tests/miniature/stability
U=tests/miniature/articulation
D=evidence/P-VIS-03-P03-C10
mkdir -p "$D"
python3 -B tools/build_miniature_articulation.py "$PWD/dist/three"
PYTHONPATH=tools python3 -B - <<'PY'
from pathlib import Path
from build_miniature_articulation import stability,articulation
for tag,build in [('mixed9',stability),('mixed10',articulation)]:
    Path('dist/'+tag+'.html').write_bytes(build(Path('dist/three').resolve(),mixed=True))
PY
host(){ node "$T/host.mjs" "$@"; }
for tag in mixed9 mixed10 P03-C09 P03-C10;do
 echo "$tag"
 host "$tag" "$U/replay.js" >dist/"$tag"-replay.txt
 FIXED=1 host "$tag" "$V/trace.js"
 host "$tag" "$T/onset.js" >dist/"$tag"-onset
done
python3 "$U/compare.py"
python3 "$U/extract.py" P03-C10 mixed10
REF=forced host P03-C10 "$V/controller.js" "$T/onset.js" >dist/forced-onset
for key in rows.json motion.json sim;do
 cmp dist/mixed{9,10}-$key
 cmp dist/P03-C{09,10}-$key
 sha256sum dist/{mixed10,P03-C10}-$key
 if [ "$key" != sim ];then cmp dist/{forced,P03-C10}-$key;fi
done
for tag in P03-C09 P03-C10;do
 host "$tag" tests/miniature/unified/field.js
 host "$tag" "$C/authority.js"
 host "$tag" "$U/materials.js" "$V/arms.js" >"$D/$tag-arms.jsonl"
done
cmp dist/P03-C{09,10}-field.json
cmp dist/P03-C{09,10}-authority.ndjson
sha256sum dist/P03-C10-authority.ndjson
for test in performance ranks ranged lifecycle; do
 host P03-C10 "$C/$test.js" >"$D/$test.jsonl"
done
for view in 800x600 390x844 844x390;do
 TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} host P03-C10 "$T/controls.js"
done
sed s/P-VIS-03-P03-C07/P-VIS-03-P03-C10/g tests/miniature/shared_motion/motion.js >dist/recover10.js
host P03-C10 dist/recover10.js >"$D/recovery.jsonl"
sed -n '/^python3 - <</,$p' "$V/check.sh" |sed s/P03-C09/P03-C10/g |bash -e
echo "C10 replay checks passed"
