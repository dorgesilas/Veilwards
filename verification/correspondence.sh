set -eo pipefail
git status -sb
git rev-parse HEAD HEAD:src HEAD:src/engine HEAD:tests
git merge-base --is-ancestor d8c1aaa18ad4775d7fea5c8612859b56fc20b41a HEAD
git diff --exit-code d8c1aaa18ad4775d7fea5c8612859b56fc20b41a HEAD -- src ':!src/experiments/infantry' tests
git diff --check d8c1aaa18ad4775d7fea5c8612859b56fc20b41a HEAD
git -C ../p6c2-delivery rev-parse HEAD HEAD^
(cd ../p6c2-delivery && sha256sum --quiet -c SHA256SUMS && sha256sum *Solo*)
git -C ../p6c3-build status -sb
node -p "require('../node_modules/three/package.json').version"
python3 tools/build_infantry.py ../node_modules/three/build
(cd ../p6c3-build && python3 tools/build_infantry.py ../node_modules/three/build)
cmp dist/*P06-C03*html ../p6c3-build/dist/*P06-C03*html
cmp dist/*P06-C03*html ../p6c3lab/offline/*P06-C03*html
unzip -p ../p6c3-delivery/*Solo.zip | cmp dist/*P06-C03*html -
for f in ../p6c3-delivery/*Solo*;do
 curl --retry 3 --retry-all-errors -fsSL "https://raw.githubusercontent.com/dorgesilas/Veilwards/bed56abadc49355526f36f95431b6f33623b2012/${f##*/}" |cmp "$f" -
 sha256sum "$f"
done
git ls-remote origin 'refs/heads/*p-vis-02-p06-c0[23]'
