set -eu
D=evidence/P-VIS-03-P04-C05
T=tests/miniature
for trial in ordinary longest;do
 sed -e "s/-orders/-cmd8/" -e 's/i<63/i<145/' -e 's/i<target+19/i<target+100/' "$T/footwork/commands.js" >dist/cmd8.js
 if [ "$trial" = longest ];then
  sed -i -e "/if(mode==='on'){/a\  if(typeof tuning!=='undefined')Object.assign(tuning,{min:40,max:50,speed:10});" -e 's/\[0,3,6\]/[0,28,56]/' dist/cmd8.js
 fi
 for tag in P04-C04 P04-C05;do
  MODE=on node "$T/healer/host.mjs" "$tag" dist/cmd8.js >"$D/$tag-$trial.jsonl"
 done
 cmp dist/P04-C04on-cmd8 dist/P04-C05on-cmd8
 sha256sum dist/*on-cmd8
done
