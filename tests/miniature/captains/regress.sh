set -eu
T=tests/miniature/healer
U=tests/miniature/shared_motion
export E=tests/miniature/engagement
D=evidence/P-VIS-03-P03-C08
sed s/P-VIS-03-P03-C06/P-VIS-03-P03-C08/g $E/park.js >dist/park8.js
for v in ref8 P03-C08; do
 node $T/host.mjs "$v" tests/miniature/unified/field.js >$D/$v-field.json
 node $T/host.mjs "$v" dist/park8.js
 node $T/host.mjs "$v" $U/blocked.js >$D/$v-blocked.json
done
for t in field auth;do cmp dist/ref8-$t.json dist/P03-C08-$t.json;done
cmp $D/ref8-blocked.json $D/P03-C08-blocked.json
for view in 800x600 390x844 844x390;do
 TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} node $T/host.mjs P03-C08 $T/controls.js
done
sed -n '/^sed .*limits7.js/p' $U/check.sh |bash
node $T/host.mjs P03-C08 dist/limits7.js
for test in probe more locks motion speed priority; do
 sed s/P-VIS-03-P03-C07/P-VIS-03-P03-C08/g $U/$test.js >dist/$test-8.js
 node $T/host.mjs P03-C08 dist/$test-8.js
done
