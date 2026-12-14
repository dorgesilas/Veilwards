set -eo pipefail
base=4a7a44c437ea44d4df45a3ca7c300e292cf6536c
build=1e7342aee7bcb9b93daad144d49bd82304a6b1d9
artifact=86137db83e1f3dbaa8101bbca8c7150e06141133
git status -sb
git rev-parse HEAD HEAD:src HEAD:src/engine "$base":src "$base":src/engine
test "$(git rev-parse HEAD)" = "$build"
git merge-base --is-ancestor "$base" HEAD
git log --format='%H %s' "$base"..HEAD
git diff --exit-code "$base" -- src ':!src/experiments/infantry'
git diff --exit-code HEAD^ HEAD -- tools tests src ':!src/experiments/infantry/p05/silhouette.part'
git diff --check "$base" HEAD
git show "$base":src/experiments/infantry/p02/equipped.part | sed -n '/function applyEquipmentCarry/,$p'|cmp - <(sed -n '/function applyEquipmentCarry/,$p' src/experiments/infantry/p02/equipped.part)
git -C ../arc-delivery rev-parse HEAD HEAD^
(cd ../arc-delivery && sha256sum --quiet -c SHA256SUMS && sha256sum *Solo*)
cmp ../arc/dist/*P04-C01*html ../arc-delivery/*Solo.html
cmp dist/*P05*html ../p5-final/dist/*P05*html
cmp dist/*P05*html ../p5lab/offline/*html
curl -fsS http://127.0.0.1:3000/p05/ |cmp dist/*P05*html -
for f in ../p5-delivery/*Solo*;do
 curl --retry 3 --retry-all-errors -fsSL "https://raw.githubusercontent.com/dorgesilas/Veilwards/$artifact/${f##*/}" |cmp "$f" -
 sha256sum "$f"
done
git ls-remote origin 'refs/heads/*p-vis-02-p0[45]*'
echo 'Passed clean source, scope, ancestry, original artifact, two clean builds, extracted content, preview and remote payloads.'
