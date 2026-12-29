#!/bin/bash
set -eu
T=tests/miniature/healer
E=evidence/P-VIS-03-P03-C02
: >dist/heals.jsonl
for tag in P03-C02 P03-C03; do
 node "$T/host.mjs" "$tag" "$T/heals.js" >dist/"$tag"-heals.log
 node "$T/host.mjs" "$tag" "$T/onset.js" >dist/"$tag"-onset.log
 node "$T/host.mjs" "$tag" "$E/trials.js" "$E/drill.js" "$T/regression.js"
done
REF=forced node "$T/host.mjs" P03-C03 "$T/reference.js" "$T/onset.js" >dist/forced.log.tmp
node "$T/host.mjs" P03-C03 "$T/edges.js" >dist/edges.log
python3 "$T/report.py"
for view in 800x600 390x844 844x390; do
 TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} node "$T/host.mjs" P03-C03 "$T/controls.js"
done
