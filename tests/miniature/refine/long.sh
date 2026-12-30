set -eu
D=evidence/P-VIS-03-P04-C05
# After matched.sh, extend the two-target and shield drills to 45 seconds.
sed -e "s/for(name of .*/for(name of ['pair','crowd']){/" -e 's/for(const steps of .*/for(const steps of [[40]]){/' -e 's/state.time<(name.*;step++)/state.time<45;step++)/' -e 's/-refine-/-long-/g' dist/compare8.js >dist/long8.js
for pair in P04-C04/P04-C05 mixed7/mixed8;do
 a=${pair%/*}
 b=${pair#*/}
 MODE=ref node tests/miniature/healer/host.mjs "$a" dist/long8.js
 MODE=on node tests/miniature/healer/host.mjs "$b" dist/long8.js
 cmp dist/$a-long-ref-authority dist/$b-long-on-authority
 sha256sum dist/$a-long-ref-authority dist/$b-long-on-authority
 for name in $a-long-ref $b-long-on;do
  gzip -1c dist/$name-visual >$D/$name.gz
 done
done
