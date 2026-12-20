set -eo pipefail
git status -sb
git rev-parse HEAD HEAD:src HEAD:src/engine HEAD:tests
git merge-base --is-ancestor d9bbd829a64a0bc06074f635247300ec186382fc HEAD
git diff --exit-code d9bbd829a64a0bc06074f635247300ec186382fc HEAD -- src ':!src/experiments/infantry'
git -C ../p6c1-delivery rev-parse HEAD HEAD^
(cd ../p6c1-delivery && sha256sum --quiet -c SHA256SUMS && sha256sum *Solo*)
cmp dist/*P06-C02*html ../p6c2-build/dist/*P06-C02*html
cmp dist/*P06-C02*html ../p6c2lab/offline/*P06-C02*html
curl -fsS http://127.0.0.1:3000/p06-c02/ |cmp dist/*P06-C02*html -
for f in ../p6c2-delivery/*Solo*;do
 curl --retry 3 --retry-all-errors -fsSL "https://raw.githubusercontent.com/dorgesilas/Veilwards/416b7c9deec1266db8aadf9eb2b14e891d98542a/${f##*/}" |cmp "$f" -
 sha256sum "$f"
done
git ls-remote origin 'refs/heads/*p-vis-02-p06-c0[12]'
