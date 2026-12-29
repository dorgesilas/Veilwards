#!/bin/bash
set -eu
U=tests/miniature/articulation
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C10
for t in "mixed$1" "$(printf "P03-C%02d" "$1")"; do
 FILM=1 node "$T/host.mjs" "$t" "$T/raster.js" "$U/replay.js"
done
