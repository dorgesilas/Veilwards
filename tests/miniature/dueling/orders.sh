set -eu
D=evidence/P-VIS-03-P04-C06
T=tests/miniature
mkdir -p "$D"
for trial in ordinary slowest fastest;do
 sed -e "s/-orders/-cmd9/" -e 's/i<63/i<145/' -e 's/i<target+19/i<target+100/' "$T/footwork/commands.js" >dist/cmd9.js
 if [ "$trial" = slowest ];then
  sed -i -e "/if(mode==='on'){/a\  if(typeof tuning!=='undefined'&&'duration' in tuning)Object.assign(tuning,{min:25,max:25,duration:240});" -e 's/\[0,3,6\]/[0,28,56]/' dist/cmd9.js
 elif [ "$trial" = fastest ];then
  sed -i -e "/if(mode==='on'){/a\  if(typeof tuning!=='undefined'&&'duration' in tuning)Object.assign(tuning,{min:5,max:5,duration:30});" dist/cmd9.js
 fi
 for tag in P04-C05 P04-C06;do
  MODE=on node "$T/healer/host.mjs" "$tag" dist/cmd9.js >"$D/$tag-$trial.jsonl"
 done
 cmp dist/P04-C05on-cmd9 dist/P04-C06on-cmd9
 sha256sum dist/*on-cmd9
done
