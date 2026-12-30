set -eu
D=evidence/P-VIS-03-P04-C04
T=tests/miniature
sed -e 's/i<63/i<108/' -e 's/i<target+19/i<target+85/' -e 's/-orders/-extended/' $T/footwork/commands.js >dist/extended.js
for tag in P04-C03 P04-C04;do
 node $T/healer/host.mjs "$tag" $D/bearings.js >$D/$tag-bearings.jsonl
 mode=ref
 if [ "$tag" = P04-C04 ];then mode=on;fi
 MODE=$mode node $T/healer/host.mjs "$tag" dist/extended.js >$D/$tag-extended.jsonl
done
cmp dist/P04-C03ref-extended dist/P04-C04on-extended
sha256sum dist/*-extended
