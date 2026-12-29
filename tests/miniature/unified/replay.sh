set -eu
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C05
U=tests/miniature/unified
sed -e "s/\['archer','healer','vanguard','arrival'\]/['vanguard','arrival']/" -e '/^ take4(\|^take4(\|^  take4(/d' tests/miniature/ranged/film.js >dist/arrival5.js
for v in P03-C04 focused5;do
 node $T/host.mjs $v $T/raster.js dist/arrival5.js
done
for role in vanguard arrival;do cmp dist/P03-C04$role.json dist/focused5$role.json;done
for v in reference4 P03-C05;do node $T/host.mjs $v $U/field.js >$D/$v-field.json;done
cmp dist/reference4-field.json dist/P03-C05-field.json
for view in 800x600 390x844 844x390;do
 TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} node $T/host.mjs P03-C05 $T/controls.js
done
