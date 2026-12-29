set -ex
D=evidence/P-VIS-03-P04-C01
mkdir -p "$D"
T=tests/miniature
host(){ node $T/healer/host.mjs "$@"; }
tag=P04-C01
sed "s/P03-C10/$tag/g" $T/articulation/materials.js >dist/mat4.js
host $tag dist/mat4.js $T/stability/arms.js >$D/arms.jsonl
for test in performance ranks ranged lifecycle; do host $tag $T/captains/$test.js >$D/$test.jsonl;done
sed s/P-VIS-03-P03-C07/P-VIS-03-P04-C01/g $T/shared_motion/motion.js >dist/recover4.js
host $tag dist/recover4.js >$D/recovery.jsonl
cmp ../C10/evidence/P-VIS-03-P03-C10/recovery.jsonl $D/recovery.jsonl
for f in articulation/replay stability/trace healer/onset unified/field captains/authority; do FIXED=1 host $tag $T/$f.js; done
for suffix in authority10 sim rows.json motion.json field.json authority.ndjson; do
 cmp dist/$tag-$suffix ../C10/dist/P03-C10-$suffix
 sha256sum dist/$tag-$suffix
done
for view in 800x600 390x844 844x390;do
 TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} host $tag $T/healer/controls.js
done
cp ../C10/dist/P03-C10-{authority10,recovery,replay.txt} dist/
host $tag $T/articulation/replay.js >dist/P04-C01-replay.txt
python3 "$D/compare.py"
node "$T/healer/host.mjs" "$tag" "$D/clearance.js"
for build in P03-C10 P04-C01;do
 host "$build" "$T/mounted/wren.js"
done
