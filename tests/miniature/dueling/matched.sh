set -eu
T=tests/miniature
U=$T/dueling
D=evidence/P-VIS-03-P04-C06
mkdir -p "$D"
# Preserve the C04 scenario driver, all gameplay fields and redraw assertions.
sed -e "/ if(mode==='off')/r $U/hooks.js" -e "/ if(mode==='off')/,/^ launchStreak=/{ /^ launchStreak=/!d; }" -e 's/tag+mode/tag+"-duel-"+mode/g' "$T/footwork/matched.js" >dist/compare9.js
for tag in P04-C06 mixed9;do
 ref=P04-C05
 if [ "$tag" = mixed9 ];then ref=mixed8;fi
 for mode in ${MODES:-ref solo on zero forty};do
  file=$tag
  if [ "$mode" = ref ];then file=$ref;fi
  echo "$file $mode"
  name=dist/$file-duel-$mode
  MODE=$mode node "$T/healer/host.mjs" "$file" dist/compare9.js
  sha256sum "$name-authority"
  cmp "dist/$ref-duel-ref-authority" "$name-authority"
  gzip -1c "$name-visual" >"$D/$file-$mode.gz"
 done
done
