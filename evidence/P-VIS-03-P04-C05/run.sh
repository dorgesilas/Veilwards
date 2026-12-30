set -ex
D=evidence/P-VIS-03-P04-C05
T=tests/miniature
U=$T/refine
host(){ node $T/healer/host.mjs P04-C05 "$@"; }
host $T/articulation/replay.js
bash $U/regression.sh
host $T/correction/clearance.js >$D/slots.json
host $D/bowhands.js $D/span.js $T/correction/wood.js >$D/wood.jsonl
python3 $T/correction/sockets.py
host dist/sockets.js >$D/performance.jsonl
bash $D/sweep.sh P04-C05
host $T/correction/trace.js
gzip -c dist/P04-C05-focus >$D/P04-C05-focus.gz
