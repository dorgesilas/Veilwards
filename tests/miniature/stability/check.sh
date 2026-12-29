#!/bin/bash
# Run in a clean executable archive with VEILWARDS_SOURCE_COMMIT and the
# pinned dist/three inputs, as described in the C09 receipt.
set -eu
T=tests/miniature/healer
C=tests/miniature/captains
U=tests/miniature/stability
D=evidence/P-VIS-03-P03-C09
mkdir -p "$D"
cp artifacts/*/*P03-C0[78]*html dist/
python3 -B tools/build_miniature_stability.py "$PWD/dist/three"
PYTHONPATH=tools python3 -B - <<'PY'
from pathlib import Path
from build_miniature_stability import captains,stability
three=Path('dist/three').resolve()
Path('dist/mixed8.html').write_bytes(captains(three,mixed=True))
for k,opts in [('mixed9',dict(mixed=True)),('stage1',dict(march=False)),('stage2',{})]:
    Path('dist/'+k+'.html').write_bytes(stability(three,dress=False,**opts))
PY
host(){ node "$T/host.mjs" "$@"; }
for tag in P03-C07 mixed8 P03-C08; do host "$tag" "$U/trace.js"; done
for tag in mixed9 stage1 P03-C09; do FIXED=1 host "$tag" "$U/trace.js"; done
cmp dist/P03-C07-trace dist/mixed8-trace
cmp dist/P03-C07-sim dist/mixed9-sim
cmp dist/P03-C08-sim dist/stage1-sim
for tag in stage1 stage2 mixed9; do host "$tag" "$T/onset.js"; done
REF=forced host stage2 "$U/controller.js" "$T/onset.js"
host stage1 "$U/controller.js" "$C/authority.js"
host stage2 "$C/authority.js"
python3 "$U/march.py"
for test in authority performance ranks ranged lifecycle; do
 host P03-C09 "$C/$test.js" >"$D/$test.jsonl"
done
cmp dist/stage2-authority.ndjson dist/P03-C09-authority.ndjson
host P03-C09 "$U/arms.js" >"$D/arms.jsonl"
sed s/P-VIS-03-P03-C07/P-VIS-03-P03-C09/g tests/miniature/shared_motion/motion.js >dist/recover.js
host P03-C09 dist/recover.js >"$D/recovery.jsonl"
python3 - <<'PY'
import json
from pathlib import Path
rows=Path("evidence/P-VIS-03-P03-C09/recovery.jsonl").read_text().splitlines()
assert len(rows)==12
for row in rows:
    r=json.loads(row)
    assert r['maxAngle']<=37.5 and r['maxStep']<.16 and r['maxReturn']<=.85 and r['late']<.001 and r['expanded']>0
PY
