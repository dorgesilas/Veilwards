set -e
base=df417aaab03349b756581f787a5f34e7a728dc8d
f=Veilwards_P-VIS-02-P04-C01_Solo.html
git status -sb
git log --format='%H %s' "$base"..HEAD
git rev-parse HEAD:src "$base":src HEAD:src/engine "$base":src/engine
git merge-base --is-ancestor "$base" HEAD
git diff --exit-code "$base" -- src ':!src/experiments/infantry'
git diff --exit-code "$base" -- src/experiments/infantry/{c02/soldier.json,p02,p03,p04}
git diff --check "$base"
git diff --stat "$base"
git show "$base":src/experiments/infantry/p02/equipped.part | sed -n '/function applyEquipmentCarry/,$p' | cmp - <(sed -n '/function applyEquipmentCarry/,$p' src/experiments/infantry/p02/equipped.part)
git -C ../polish-delivery rev-parse HEAD HEAD^
(cd ../polish-delivery && sha256sum --quiet -c SHA256SUMS)
sha256sum ../polish-delivery/*Solo.html
cmp dist/$f ../arc-build/dist/$f
cmp dist/$f ../arc-delivery/$f
cmp dist/$f ../a1/offline/$f
cmp dist/$f ../a1/readback.html
cmp ../arc-delivery/*Solo.zip ../a1/readback.zip
curl -fsS http://127.0.0.1:3000/p04-c01/ | cmp dist/$f -
sha256sum ../a1/readback.* ../a1/offline/$f
echo 'Passed ancestry, source exclusions, carry, historical hashes, two builds, delivery, extracted payload, remote readbacks and local preview'
