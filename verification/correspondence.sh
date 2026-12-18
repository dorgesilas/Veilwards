set -eo pipefail
git status -sb
git rev-parse HEAD HEAD:src HEAD:src/engine HEAD:tests
git merge-base --is-ancestor 21fcee9339f64ad4badaed23992e64b680df6897 HEAD
git diff --exit-code 21fcee9339f64ad4badaed23992e64b680df6897 HEAD -- src ':!src/experiments/infantry'
git -C ../p6-delivery rev-parse HEAD HEAD^
(cd ../p6-delivery && sha256sum --quiet -c SHA256SUMS && sha256sum *Solo*)
cmp dist/*P06-C01*html ../p6c1-final/dist/*P06-C01*html
cmp dist/*P06-C01*html ../p6c1lab/offline/*P06-C01*html
curl -fsS http://127.0.0.1:3000/p06-c01/ |cmp dist/*P06-C01*html -
for f in ../p6c1-delivery/*Solo*;do
 curl --retry 3 --retry-all-errors -fsSL "https://raw.githubusercontent.com/dorgesilas/Veilwards/26b436c45a8ce6720a512ce20d1f4962ca01241b/${f##*/}" |cmp "$f" -
 sha256sum "$f"
done
git ls-remote origin 'refs/heads/*p-vis-02-p06*'
