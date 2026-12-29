set -eu
T=tests/miniature/healer
U=tests/miniature/captains
D=evidence/P-VIS-03-P03-C08
python3 -B "$U/prepare.py"
for tag in ref8 P03-C08; do
 node $T/host.mjs "$tag" $U/authority.js
 sha256sum dist/"$tag"-authority.ndjson
done
cmp dist/ref8-authority.ndjson dist/P03-C08-authority.ndjson
node $T/host.mjs P03-C08 $U/performance.js >$D/performance.jsonl
node $T/host.mjs P03-C08 $U/ranks.js >$D/ranks.jsonl
bash $U/regress.sh
node $T/host.mjs P03-C08 $U/ranged.js >$D/ranged.jsonl
for tag in ref8 P03-C08; do node $T/host.mjs "$tag" $U/lifecycle.js >$D/$tag-ridge.jsonl; done
