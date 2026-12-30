set -eu
T=tests/miniature
U=$T/footwork
for v in P04-C03:ref P04-C04:off P04-C04:on mixed5:ref mixed7:off mixed7:on;do
 echo "$v"
 MODE=${v#*:} node "$T/healer/host.mjs" "${v%:*}" "$U/matched.js"
done
