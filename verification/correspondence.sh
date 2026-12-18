set -eo pipefail
git status -sb
git rev-parse HEAD HEAD:src HEAD:src/engine HEAD:tests
git log --format='%H %s' -3
git -C ../p5-delivery rev-parse HEAD HEAD^
(cd ../p5-delivery && sha256sum --quiet -c SHA256SUMS && sha256sum *Solo*)
git diff --exit-code 1e7342aee7bcb9b93daad144d49bd82304a6b1d9 HEAD -- src ':!src/experiments/infantry'
git diff --exit-code HEAD^ HEAD -- ':!src/experiments/infantry/c02/pose.part'
cmp dist/*P06*html ../p6-final/dist/*P06*html
cmp dist/*P06*html ../p6lab/offline/*html
curl -fsS http://127.0.0.1:3000/p06/ | cmp dist/*P06*html -
for f in ../p6-delivery/*Solo*;do
 curl --retry 3 --retry-all-errors -fsSL "https://raw.githubusercontent.com/dorgesilas/Veilwards/73e28654848427645f4f3b3d22c430f2ac50b8e9/${f##*/}" |cmp "$f" -
 sha256sum "$f"
done
git ls-remote origin 'refs/heads/*p-vis-02-p0[56]*'
