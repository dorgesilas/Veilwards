set -eu
D=evidence/P-VIS-03-P04-C05
T=tests/miniature
bash "$D/run.sh"
node "$T/healer/host.mjs" mixed8 "$T/articulation/replay.js"
cmp dist/mixed7-authority10 dist/mixed8-authority10
for tag in P04-C05 mixed8;do
 node "$T/healer/host.mjs" "$tag" "$D/work.js"
done
node "$T/healer/host.mjs" P04-C05 "$D/bearings.js" >"$D/P04-C05-bearings.jsonl"
python3 "$D/metrics.py" >"$D/metrics.md"
python3 "$D/compare.py" >"$D/compare.log"
python3 "$D/audit.py" "$1" >"$D/audit.log"
