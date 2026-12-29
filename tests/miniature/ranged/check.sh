set -eu
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C04
for v in P03-C03 P03-C04;do
 for test in onset heals regression controls edges;do
  args=""
  if [ "$test" = regression ];then args="evidence/P-VIS-03-P03-C02/trials.js evidence/P-VIS-03-P03-C02/drill.js";fi
  node $T/host.mjs $v $args $T/$test.js >dist/$v-$test.out
 done
 TOUCH=1 VIEW_W=390 VIEW_H=844 node $T/host.mjs $v $T/controls.js
done
: >$D/stress.jsonl
for v in 3 4 4 3;do
 for kind in healer archer;do
  KIND=$kind node --expose-gc $T/host.mjs P03-C0$v $T/raster.js $T/stress.js >>$D/stress.jsonl
 done
done
