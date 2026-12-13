set -e
base=3202d7a576ce0d6fa010dfa39277f405505877fb
f=Veilwards_P-VIS-02-P03_Solo.html
git status -sb
git log --format='%H %s' "$base"..HEAD
git rev-parse HEAD:src "$base":src HEAD:src/engine "$base":src/engine
git merge-base --is-ancestor "$base" HEAD
git diff --exit-code "$base" -- src ':!src/experiments/infantry'
git diff --check "$base"
git diff --stat "$base"
git show "$base":src/experiments/infantry/p02/equipped.part | sed -n '/function applyEquipmentCarry/,$p' | cmp - <(sed -n '/function applyEquipmentCarry/,$p' src/experiments/infantry/p02/equipped.part)
git -C ../steady-delivery rev-parse HEAD HEAD^
(cd ../steady-delivery && sha256sum --quiet -c SHA256SUMS)
sha256sum ../steady-delivery/*Solo.html
cmp dist/$f ../round-build/dist/$f
cmp dist/$f ../round-delivery/$f
cmp dist/$f ../p03/offline/$f
cmp dist/$f ../p03/readback.html
cmp ../round-delivery/*Solo.zip ../p03/readback.zip
curl -fsS http://127.0.0.1:3000/p03/ | cmp dist/$f -
sha256sum ../p03/readback.* ../p03/offline/$f
echo 'Passed ancestry, source exclusions, carry, historical hashes, two builds, delivery, extracted payload, remote readbacks and local preview'
