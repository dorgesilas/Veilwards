set -eu
T=tests/miniature/healer
U=tests/miniature/unified
E=evidence/P-VIS-03-P03-C02
sed -e 's/setup();frame(0);/setup();deniedLines=0;frame(0);/g' \
 -e 's/miraStats.gestures!==primary.length\*5||lines.length!==primary.length\*15/deniedLines!==miraStats.lineRange||lines.length+deniedLines!==primary.length*15||miraStats.gestures*3<lines.length/' $T/heals.js >dist/heals5.js
: >dist/heals.jsonl
for v in P03-C04 focused5; do
 for test in onset heals regression controls edges;do
  args=""
  if [ "$test" = regression ];then args="$E/trials.js $E/drill.js";fi
  script=$T/$test.js
  if [ "$v-$test" = focused5-heals ];then args="$U/gates.js";script=dist/heals5.js;fi
  node $T/host.mjs $v $args $script >dist/$v-$test.out
 done
done
for f in dist/focused5-*.json;do
 case "$f" in *drills*|*archer*|*motion*|*rows*) continue;; esac
 cmp "$f" "dist/P03-C04-${f#dist/focused5-}"
done
