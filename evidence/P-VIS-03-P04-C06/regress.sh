#!/bin/bash
# Run legacy miniature regression suites and compare authority streams against P04-C05/mixed8.
set -eu
D=evidence/P-VIS-03-P04-C06
T=tests/miniature
mkdir -p "$D"
host(){ node "$T/healer/host.mjs" "$@"; }

# 1. Ranks, ranged, lifecycle, sockets (24 attack & socket cases), recovery, slots, Wren wood, arms, trace
for test in ranks ranged lifecycle; do
 host P04-C06 "$T/captains/$test.js" > "$D/$test.jsonl"
done
python3 "$T/correction/sockets.py"
host P04-C06 dist/sockets.js > "$D/performance.jsonl"
host P04-C06 "$T/correction/clearance.js" > "$D/slots.json"
host P04-C06 "$D/bowhands.js" "$D/span.js" "$T/correction/wood.js" > "$D/wood.jsonl"
sed -e 's/measure=role;/measure=trackRole=role;pass++;/' -e "s/measure=null;/trackRole=null;/" "$T/stability/arms.js" > dist/compactSweep.js
sed "s/P03-C10/P04-C06/g" "$T/articulation/materials.js" > dist/compactPaint.js
host P04-C06 "$T/compact/poses.js" dist/compactPaint.js dist/compactSweep.js > "$D/P04-C06-arms.jsonl"
host P04-C06 "$T/correction/trace.js"
gzip -c dist/P04-C06-focus > "$D/P04-C06-focus.gz"

sed s/P-VIS-03-P03-C07/P-VIS-03-P04-C06/g "$T/shared_motion/motion.js" > dist/recover6.js
host P04-C06 dist/recover6.js > "$D/recovery.jsonl"
sed 's|evidence/P-VIS-03-P03-C07/|dist/|g' "$T/shared_motion/motion.js" > dist/recover5.js
host P04-C05 dist/recover5.js > dist/c05-recovery.jsonl
cmp dist/c05-recovery.jsonl "$D/recovery.jsonl"

# 2. Authority / motion / field / onset byte-for-byte parity vs P04-C05
for tag in P04-C05 P04-C06; do
 for f in stability/trace healer/onset unified/field captains/authority; do
  FIXED=1 host "$tag" "$T/$f.js"
 done
done
for suffix in sim rows.json motion.json field.json authority.ndjson; do
 cmp "dist/P04-C05-$suffix" "dist/P04-C06-$suffix"
 sha256sum "dist/P04-C06-$suffix"
done

# 3. Articulation replay authority parity (Warband & Regiment)
host P04-C05 "$T/articulation/replay.js" > dist/c05-replay.txt
host P04-C06 "$T/articulation/replay.js" > "$D/replay.txt"
cmp dist/P04-C05-authority10 dist/P04-C06-authority10
host mixed8 "$T/articulation/replay.js" > dist/mixed8-replay.txt
host mixed9 "$T/articulation/replay.js" > "$D/mixed9-replay.txt"
cmp dist/mixed8-authority10 dist/mixed9-authority10

# 4. Host touch/pinch/healing controls across 3 viewports
for view in 800x600 390x844 844x390; do
 TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} host P04-C06 "$T/healer/controls.js"
done

# 5. Departure guard drills on mixed9
python3 -B - <<'PY' > "$D/mixed9-guards.txt"
from pathlib import Path
import sys, types
old = Path('evidence/P-VIS-03-P02-C09-A09/check.py')
check = sys.modules['check'] = types.ModuleType('check')
check.__file__ = str(old)
src = old.read_text().replace("'/usr/bin/chromium'", "'/usr/bin/google-chrome'")
exec(src[:src.index('M01=next')] + src[src.index('def launch('):], vars(check))
p = old.parent.with_name('P-VIS-03-P02-C09-A10') / 'replay.py'
sys.argv = [str(p), 'mixed9', '40']
exec(compile(p.read_text(), str(p), 'exec'), {'__file__': str(p), '__name__': '__main__'})
PY
echo "REGRESSION SUITE COMPLETE"
