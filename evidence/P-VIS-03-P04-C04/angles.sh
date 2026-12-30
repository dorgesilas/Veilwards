set -eu
D=evidence/P-VIS-03-P04-C04
T=tests/miniature
# Reverse the camera for the command comparison. This puts the dummy behind Bran.
sed -e "s/for(const name of mixed?.*/for(const name of ['march','plant']){/" -e "s/yaw:0/yaw:2.85/" -e "s/-film7.rgb/-angles.rgb/" "$D/film.js" >dist/angles.js
for t in P04-C03 P04-C04;do
 node $T/healer/host.mjs $t $T/healer/raster.js dist/angles.js >$D/$t-angles.jsonl
done
