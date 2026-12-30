set -eu
T=tests/miniature
U=$T/refine
D=evidence/P-VIS-03-P04-C05
mkdir -p "$D"
# Preserve the C04 scenario driver, all gameplay fields and redraw assertions.
sed -e "/ if(mode==='off')/r $U/hooks.js" -e "/ if(mode==='off')/,/^ launchStreak=/{ /^ launchStreak=/!d; }" -e 's/tag+mode/tag+"-refine-"+mode/g' "$T/footwork/matched.js" >dist/compare8.js
for tag in P04-C05 mixed8;do
 ref=P04-C04
 if [ "$tag" = mixed8 ];then ref=mixed7;fi
 for mode in ${MODES:-ref solo on zero forty};do
  file=$tag
  if [ "$mode" = ref ];then file=$ref;fi
  echo "$file $mode"
  name=dist/$file-refine-$mode
  MODE=$mode node "$T/healer/host.mjs" "$file" dist/compare8.js
  sha256sum "$name-authority"
  cmp "dist/$ref-refine-ref-authority" "$name-authority"
  gzip -1c "$name-visual" >"$D/$file-$mode.gz"
 done
done
