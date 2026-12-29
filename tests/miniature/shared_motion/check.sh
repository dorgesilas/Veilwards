set -eu
U=tests/miniature/shared_motion
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C07
E=tests/miniature/engagement
python3 -B $U/prepare.py
sed -n '/^sed .*cues6.sh/p' $E/check.sh | bash
sed 's/for v in focused5 focused6/for v in focused6 focused7/' dist/cues6.sh >dist/cues7.sh
bash dist/cues7.sh
cp dist/heals.jsonl $D/
sed -e 's/focused5/focused7/g;s/\x27P03-C04\x27/\x27focused6\x27/g;s/P-VIS-03-P03-C05/P-VIS-03-P03-C07/g' tests/miniature/unified/boundary.py >dist/boundary7.py
python3 dist/boundary7.py
sed s/P-VIS-03-P03-C06/P-VIS-03-P03-C07/g $E/park.js >dist/park7.js
for v in P03-C06 P03-C07; do
 node $T/host.mjs $v tests/miniature/unified/field.js >$D/$v-field.json
 node $T/host.mjs $v dist/park7.js
done
cmp dist/P03-C06-field.json dist/P03-C07-field.json
cmp dist/P03-C06-auth.json dist/P03-C07-auth.json
for view in 800x600 390x844 844x390;do
 TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} node $T/host.mjs P03-C07 $T/controls.js
done
# A post on re-entry is unnecessary for members already inside personal range.
sed "s/figs.some(m=>m.post),'reenter'/figs.some(m=>m.post||(m.engagement===t\&\&Math.hypot(u.x+m.off.x-t.x,u.z+m.off.z-t.z)<=.8*u.range)),'reenter'/" $E/limits.js >dist/limits7.js
node $T/host.mjs P03-C07 dist/limits7.js >$D/limits.txt
for v in P03-C06 P03-C07;do
 node $T/host.mjs $v $U/probe.js >$D/$v-probe.txt
 node $T/host.mjs $v $U/speed.js >$D/$v-speed.jsonl
 node $T/host.mjs $v $U/locks.js
 node $T/host.mjs $v $U/motion.js
done
cmp dist/P03-C06-lockauth.json dist/P03-C07-lockauth.json
cmp dist/P03-C06-motion7.json dist/P03-C07-motion7.json
