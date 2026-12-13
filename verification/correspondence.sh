set -e
base=4a398b4b777f2db54e3079f93be7513d44497dea
f=Veilwards_P-VIS-02-P04_Solo.html
git status -sb
git log --format='%H %s' "$base"..HEAD
git rev-parse HEAD:src "$base":src HEAD:src/engine "$base":src/engine
git merge-base --is-ancestor "$base" HEAD
git diff --exit-code "$base" -- src ':!src/experiments/infantry'
git diff --exit-code "$base" -- src/experiments/infantry/{c02,p02,p03}
git diff --check "$base"
git diff --stat "$base"
git show "$base":src/experiments/infantry/p02/equipped.part | sed -n '/function applyEquipmentCarry/,$p' | cmp - <(sed -n '/function applyEquipmentCarry/,$p' src/experiments/infantry/p02/equipped.part)
git -C ../round-delivery rev-parse HEAD HEAD^
(cd ../round-delivery && sha256sum --quiet -c SHA256SUMS)
sha256sum ../round-delivery/*Solo.html
cmp dist/$f ../polish-build/dist/$f
cmp dist/$f ../polish-delivery/$f
cmp dist/$f ../p04/offline/$f
cmp dist/$f ../p04/readback.html
cmp ../polish-delivery/*Solo.zip ../p04/readback.zip
curl -fsS http://127.0.0.1:3000/p04/ | cmp dist/$f -
sha256sum ../p04/readback.* ../p04/offline/$f
echo 'Passed ancestry, source exclusions, carry, historical hashes, two builds, delivery, extracted payload, remote readbacks and local preview'
