set -eu
T=tests/miniature
D=evidence/P-VIS-03-P04-C03
mkdir -p "$D"
sed -e 's/measure=role;/measure=trackRole=role;pass++;/' -e "s/measure=null;/trackRole=null;/" "$T/stability/arms.js" >dist/compactSweep.js
sed "s/P03-C10/$1/g" "$T/articulation/materials.js" >dist/compactPaint.js
node $T/healer/host.mjs "$1" $T/compact/poses.js dist/compactPaint.js dist/compactSweep.js >"$D/$1-arms.jsonl"
for k in points kael; do gzip -c "dist/$1-$k" >"$D/$1-$k.gz";done
