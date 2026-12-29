#!/bin/bash
# Run in C02 archive with a sibling C10 replay directory (variable BASE).
set -eu
T=tests/miniature
D=evidence/P-VIS-03-P04-C02
BASE=${BASE:-../run}
host(){ node "$T/healer/host.mjs" "$@"; }
sed -e 's/measure=role;/measure=linkRole=role;linkPass++;/' -e "s/measure=null;/linkRole='';measure=null;/" "$T/stability/arms.js" >dist/sw.js
sed s/P03-C10/P04-C02/g $T/articulation/materials.js >dist/mat5.js
host P04-C02 $T/correction/links.js dist/mat5.js dist/sw.js >dist/linklog
grep '^\[' dist/linklog | gzip >"$D/P04-C02-links.gz"
grep '^{' dist/linklog >"$D/arms.jsonl"
python3 "$T/correction/sockets.py"
host P04-C02 dist/sockets.js >"$D/performance.jsonl"
host P04-C02 "$T/correction/wood.js" >"$D/P04-C02-wood.json"
host P04-C02 "$T/correction/clearance.js" >"$D/P04-C02-slots.json"
host P04-C02 "$T/correction/trace.js"
gzip -c dist/P04-C02-focus >"$D/P04-C02-focus.gz"
host P04-C02 "$T/articulation/replay.js"
for name in authority10;do
 cmp dist/P04-C02-$name "$BASE/dist/P03-C10-$name"
 sha256sum dist/P04-C02-$name
done
