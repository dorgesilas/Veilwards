set -eu
U=tests/miniature/engagement
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C06
python3 -B $U/prepare.py
# Exercise the same C05 80% independent membership checks for both revisions.
sed -e 's/P03-C04 focused5/focused5 focused6/' -e 's/focused5-heals/*-heals/' -e 's/if \[ "\$v-\$test" = \*-heals \]/if [ "$test" = heals ]/' -e '/^for f in/,$d' tests/miniature/unified/check.sh >dist/cues6.sh
bash dist/cues6.sh
cp dist/heals.jsonl $D/
sed -e 's/focused5/focused6/g;s/P03-C04/focused5/g' -e 's/P-VIS-03-focused5/P-VIS-03-P03-C04/g;s/P-VIS-03-P03-C05/P-VIS-03-P03-C06/g' tests/miniature/unified/boundary.py >dist/boundary6.py
python3 dist/boundary6.py
sed 's/focused5/focused6/g;s/P03-C04/focused5/g;s/P03-C05/P03-C06/g;s/reference4/P03-C05/g' tests/miniature/unified/replay.sh >dist/replay6.sh
bash dist/replay6.sh
for v in P03-C05 P03-C06;do node $T/host.mjs $v $U/park.js;done
cmp dist/P03-C05-auth.json dist/P03-C06-auth.json
node $T/host.mjs P03-C06 $U/limits.js >$D/limits.txt
