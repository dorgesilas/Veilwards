set -eu
D=evidence/P-VIS-03-P04-C03
for t in P04-C02 P04-C03 mixed5;do
 node tests/miniature/healer/host.mjs "$t" "$D/watch.js"
 gzip -1c dist/"$t"-watch >"$D/$t-watch.gz"
done
