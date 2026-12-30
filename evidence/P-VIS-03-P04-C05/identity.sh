set -eu
D=evidence/P-VIS-03-P04-C05
A=artifacts/P-VIS-03-P04-C05
base=7462fbf37c0253c4014c66b2201855d08a8b9e2f
start=6b756a76f62f3fa6c0b26268a5b09f71d932afb0
source=22cb9a47096cb6c167906fd55b4ab5f912b0a692
delivery=429bdc49f92152514efd1a73ef1b8781021a619a
test "$(git rev-parse "$start^")" = "$base"
git merge-base --is-ancestor "$start" "$source"
test "$(git rev-parse "$delivery^")" = "$source"
for c in "$base" "$start" "$source" "$delivery";do git log -1 --format='%H %T %s' "$c";done
cmp ../base8/dist/*P04-C04*html artifacts/P-VIS-03-P04-C04/*html
sha256sum ../base8/dist/*P04-C04*html
git -C ../verify.git show "c8revised:$(echo "$A"/*html)" | cmp - dist/*P04-C05*html
cmp ../fresh8c/dist/*P04-C05*html dist/*P04-C05*html
cmp ../clean8c/dist/*P04-C05*html dist/*P04-C05*html
cmp "$A"/*html dist/*P04-C05*html
wc -c dist/*P04-C05*html
sha256sum dist/*P04-C05*html
grep -o 'const BENCHMARK_BUILD=[^;]*' dist/*P04-C05*html
