set -eo pipefail
git status -sb
git rev-parse HEAD HEAD:src HEAD:src/engine HEAD:tests
git merge-base --is-ancestor 1b2e22eebdd502e081d8ba8aeb4a8c26ebba2af5 HEAD
git diff --exit-code 1b2e22eebdd502e081d8ba8aeb4a8c26ebba2af5 HEAD -- src ':!src/experiments/infantry' tests
git diff --check 1b2e22eebdd502e081d8ba8aeb4a8c26ebba2af5 HEAD
git -C ../p6c3-delivery rev-parse HEAD HEAD^
(cd ../p6c3-delivery && sha256sum --quiet -c SHA256SUMS && sha256sum *Solo*)
git -C ../p6c4-build status -sb
node -p "require('../node_modules/three/package.json').version"
python3 tools/build_infantry.py ../node_modules/three/build
(cd ../p6c4-build && python3 tools/build_infantry.py ../node_modules/three/build)
cmp dist/*P06-C04*html ../p6c4-build/dist/*P06-C04*html
cmp dist/*P06-C04*html ../p6c4lab/offline/*P06-C04*html
unzip -p ../p6c4-delivery/*Solo.zip | cmp dist/*P06-C04*html -
for f in ../p6c4-delivery/*Solo*;do
 curl --retry 3 --retry-all-errors -fsSL "https://raw.githubusercontent.com/dorgesilas/Veilwards/1a76b3bb77b808e27a1ee830e227c9f53ee22beb/${f##*/}" |cmp "$f" -
 sha256sum "$f"
done
git ls-remote origin 'refs/heads/*p-vis-02-p06-c0[34]'
