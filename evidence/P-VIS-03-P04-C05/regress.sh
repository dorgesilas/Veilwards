set -eu
T=tests/miniature
D=evidence/P-VIS-03-P04-C05
bash "$T/refine/orders.sh"
for v in P04-C04 P04-C05;do
 node "$T/healer/host.mjs" "$v" "$D/bearings.js" >"$D/$v-bearings.jsonl"
done
bash "$D/run.sh"
node "$T/healer/host.mjs" mixed8 "$T/articulation/replay.js"
cmp dist/mixed7-authority10 dist/mixed8-authority10
python3 -B "$T/shared_motion/guards.py" mixed8 40 >"$D/mixed8-guards.txt"
