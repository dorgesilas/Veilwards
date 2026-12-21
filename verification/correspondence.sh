set -eo pipefail
git status -sb
git rev-parse HEAD HEAD:src HEAD:src/engine HEAD:tests
git merge-base --is-ancestor 24e8c34cbcd2dead6ecf3577d65383722f510287 HEAD
git diff --exit-code 24e8c34cbcd2dead6ecf3577d65383722f510287 HEAD -- src ':!src/experiments/infantry' tests
git diff --check 24e8c34cbcd2dead6ecf3577d65383722f510287 HEAD
git -C ../p6c4-delivery rev-parse HEAD HEAD^
(cd ../p6c4-delivery && sha256sum --quiet -c SHA256SUMS && sha256sum *Solo*)
git -C ../p6c5-build status -sb
node -p "require('../node_modules/three/package.json').version"
python3 tools/build_infantry.py ../node_modules/three/build
(cd ../p6c5-build && python3 tools/build_infantry.py ../node_modules/three/build)
cmp dist/*P06-C05*html ../p6c5-build/dist/*P06-C05*html
cmp dist/*P06-C05*html ../p6c5lab/offline/*P06-C05*html
unzip -p ../p6c5-delivery/*Solo.zip | cmp dist/*P06-C05*html -
for f in ../p6c5-delivery/*Solo*;do
 curl --retry 3 --retry-all-errors -fsSL "https://raw.githubusercontent.com/dorgesilas/Veilwards/286ace050242339eccec8d01c2c69403d33fc9b1/${f##*/}" |cmp "$f" -
 sha256sum "$f"
done
git ls-remote origin 'refs/heads/*p-vis-02-p06-c0[45]'
