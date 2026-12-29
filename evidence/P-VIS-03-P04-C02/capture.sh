set -e
T=tests/miniature
D=evidence/P-VIS-03-P04-C02
sed 's/color.copy(tint);/if(g.attributes.teamBand\&\&!g.attributes.teamBand.getX(a))color.set(0xffffff);else color.copy(tint);/' $T/healer/raster.js >dist/paint5.js
for tag in P04-C01 P04-C02;do
 node $T/healer/host.mjs $tag dist/paint5.js $D/views.js >$D/$tag-poses.jsonl
done
set -e
D=evidence/P-VIS-03-P04-C02
for tag in P04-C01 P04-C02;do
 node tests/miniature/healer/host.mjs $tag dist/paint5.js $D/stills.js >$D/$tag-inspection.jsonl
done
python3 "$D/gallery.py"
python3 "$D/mounted.py"
