set -eu
T=tests/miniature
D=evidence/P-VIS-03-P04-C05
for v in P04-C04 P04-C05 mixed7 mixed8;do
 node "$T/healer/host.mjs" "$v" "$T/healer/raster.js" "$D/film.js" >"$D/$v-film.jsonl"
done
python3 "$D/encode.py"
