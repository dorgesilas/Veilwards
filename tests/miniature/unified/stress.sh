set -eu
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C05
: >$D/stress.jsonl
for v in P03-C04 P03-C05 P03-C05 P03-C04; do
 for kind in healer archer; do
  KIND=$kind node --expose-gc $T/host.mjs $v $T/raster.js $T/stress.js >>$D/stress.jsonl
 done
done
for kind in healer archer;do
 KIND=$kind node --expose-gc $T/host.mjs P03-C05 $T/raster.js tests/miniature/ranged/pending.js $T/stress.js
done >$D/pending.jsonl
