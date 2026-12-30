#!/bin/bash
set -eu
T=tests/miniature
D=evidence/P-VIS-03-P04-C06
for v in P04-C05 P04-C06 mixed8 mixed9; do
 node "$T/healer/host.mjs" "$v" "$T/healer/raster.js" "$D/film.js" > "$D/$v-film.jsonl"
done
python3 "$D/encode.py" > "$D/videos.log"
cat "$D/videos.log"
