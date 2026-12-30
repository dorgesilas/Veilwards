set -ex
D=evidence/P-VIS-03-P04-C04
U=tests/miniature/footwork
bash $U/control.sh
for v in P04-C03:ref P04-C04:off P04-C04:on; do
 MODE=${v#*:} node tests/miniature/healer/host.mjs ${v%:*} $U/commands.js >dist/${v%:*}${v#*:}.orders
done
cp dist/P04-C04on.orders $D/commands.jsonl
for trio in 'P04-C03ref P04-C04off P04-C04on' 'mixed5ref mixed7off mixed7on';do
 set -- $trio
 for test in "$2" "$3"; do
  cmp dist/$1-authority dist/$test-authority
  if [[ $1 != mixed* ]];then cmp dist/$1-orders dist/$test-orders;fi
 done
 cmp dist/$1-visual dist/$2-visual
 for tag in "$@";do sha256sum dist/$tag-authority dist/$tag-visual;done
 for tag in "$1" "$3";do gzip -1c dist/$tag-visual >$D/$tag.gz;done
done
sha256sum dist/P04-C0*{ref,off,on}-orders 2>/dev/null || true
