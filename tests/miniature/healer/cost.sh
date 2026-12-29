#!/bin/bash
set -eu
T=tests/miniature/healer
for pair in P03-C02:archer P03-C03:archer P03-C03:healer P03-C03:healer P03-C03:archer P03-C02:archer; do
 KIND=${pair#*:} node --expose-gc "$T/host.mjs" "${pair%:*}" "$T/raster.js" "$T/stress.js"
done
