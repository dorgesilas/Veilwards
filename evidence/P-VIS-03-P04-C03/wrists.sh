set -eu
D=evidence/P-VIS-03-P04-C03
T=tests/miniature
sed 's/record,shaft,legs,boots/record,shaft,legs,boots,cuffs/; /const shaft=relative/a\   const cuffs=[-1,-2].map(i=>relative(wrists,i).toArray());' $T/compact/poses.js >dist/wristPose.js
sed -e 's/for(const role of Object.keys(lanes))/for(const role of ["lancer"])/' dist/compactSweep.js >dist/spearOnly.js
for v in P04-C02 P04-C03;do
 sed "s/+tag+'-kael'/+tag+'-wrists'/;s/+tag+'-points'/+tag+'-lance'/" dist/wristPose.js >dist/wristTest.js
 node $T/healer/host.mjs "$v" dist/wristTest.js dist/spearOnly.js
 sha256sum dist/$v-wrists
done
cmp dist/P04-C0{2,3}-wrists
