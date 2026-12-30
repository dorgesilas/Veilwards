set -eu
T=tests/miniature
D=evidence/P-VIS-03-P04-C04
for v in P04-C03 P04-C04 mixed5 mixed7;do
 node "$T/healer/host.mjs" "$v" "$T/healer/raster.js" "$D/film.js" >"$D/$v-film.jsonl"
done
