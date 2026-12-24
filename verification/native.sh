set -eu
v=../mount/verification
o=../mount/out
mkdir -p "$o/log" "$o/views"
for t in spear archer lanes; do node tools/infantry_$t.cjs > "$v/log/$t.log"; done
node "$v/native-review.cjs" candidate trace "$o"
node "$v/native-extend.cjs" candidate reg "$o"
node "$v/native-foot.cjs" candidate reg "$o"
node "$v/native-special.cjs" c02 photos "$o" > "$v/log/special.log"
for t in ../closure/out/log/c02-*.jsonl; do
 f="$o/log/candidate-${t##*c02-}"
 cmp "$t" "$f"
 wc -l "$f"
 sha256sum "$t" "$f"
done
