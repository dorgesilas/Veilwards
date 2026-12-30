set -eu
T=tests/miniature
D=evidence/P-VIS-03-P04-C03
host(){ node $T/healer/host.mjs "$1" $T/healer/raster.js "$2"; }
for tag in P04-C02 P04-C03; do
 host "$tag" "$D/review.js" >"$D/$tag-frames.jsonl"
done
FILM=1 host P04-C02 $T/compact/look.js
for tag in P04-C02 P04-C03; do
 host "$tag" "$D/extra.js" >"$D/$tag-extra.jsonl"
done
python3 "$D/sheets.py"
bash "$D/encode.sh"
