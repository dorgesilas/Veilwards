set -ex
D=evidence/P-VIS-03-P04-C03
T=tests/miniature
U=$T/compact
host(){ node "$T/healer/host.mjs" "$@"; }
tag=P04-C03
bash $U/sweep.sh "$tag"
cmp dist/P04-C0{2,3}-kael
for c in P04-C02 P04-C03;do
 host "$c" $D/span.js $T/correction/wood.js >"$D/$c-wood.jsonl"
 host "$c" $D/bowhands.js $T/correction/wood.js >"$D/$c-contact.jsonl"
done
host "$tag" $T/correction/clearance.js >$D/slots.json
python3 $T/correction/sockets.py
host "$tag" dist/sockets.js >$D/performance.jsonl
host "$tag" $T/correction/trace.js
cmp dist/P04-C0{2,3}-focus
for v in P04-C02 P04-C03;do gzip -c dist/$v-focus >$D/$v-focus.gz;done
host "$tag" $T/articulation/replay.js
bash $D/regression.sh
python3 -B $T/shared_motion/guards.py mixed5 40 >$D/mixed5-guards.txt
python3 $D/compare.py
