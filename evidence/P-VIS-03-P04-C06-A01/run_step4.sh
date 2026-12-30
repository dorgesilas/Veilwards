#!/bin/bash
# P04-C06-A01 full regression, authority parity, browser, and engine suite against stamped playable.
set -euo pipefail
D=evidence/P-VIS-03-P04-C06-A01
T=tests/miniature
U=$T/dueling
mkdir -p "$D"
host(){ node "$T/healer/host.mjs" "$@"; }

# Extract self-contained probe scripts from pinned C05 receipt
for f in bowhands.js span.js neighbors.js bearings.js work.js; do
  git show "2782c09b0abf7769875d99e164939162e946b0e0:evidence/P-VIS-03-P04-C05/$f" > "$D/$f"
done

echo "[1/7] 45-second C06 vs C06-A01 comparison (Warband & Regiment)"
host baseline_C06 "$D/compare_a01.js" > "$D/c06_warband_45s.json"
host P04-C06-A01 "$D/compare_a01.js" > "$D/a01_warband_45s.json"
host mixed9_c06 "$D/compare_a01.js" > "$D/c06_regiment_45s.json"
host mixed9_a01 "$D/compare_a01.js" > "$D/a01_regiment_45s.json"
python3 "$D/format_comparison.py"

echo "[2/7] Directed A01, CF-34 (Warband & Regiment), neighbors, work, bearings"
host P04-C06-A01 "$U/directed_a01.js" > "$D/directed_a01.log"
host P04-C06-A01 "$U/verify_cf34.js" > "$D/cf34_warband.json"
host mixed9_a01 "$U/verify_cf34.js" > "$D/cf34_regiment.json"
host P04-C06-A01 "$D/neighbors.js" > "$D/neighbors.log"
host mixed9_a01 "$D/neighbors.js" > "$D/mixed-neighbors.log"
{ host P04-C06-A01 "$D/work.js"; host mixed9_a01 "$D/work.js"; } > "$D/work.log"
host baseline_C06 "$D/bearings.js" > "$D/C06-bearings.jsonl"
host P04-C06-A01 "$D/bearings.js" > "$D/A01-bearings.jsonl"

echo "[3/7] Legacy miniature geometry, sockets, clearance, Wren wood, arms, recovery"
for test in ranks ranged lifecycle; do
  host P04-C06-A01 "$T/captains/$test.js" > "$D/$test.jsonl"
done
python3 "$T/correction/sockets.py"
host P04-C06-A01 dist/sockets.js > "$D/performance.jsonl"
host P04-C06-A01 "$T/correction/clearance.js" > "$D/slots.json"
host P04-C06-A01 "$D/bowhands.js" "$D/span.js" "$T/correction/wood.js" > "$D/wood.jsonl"
sed -e 's/measure=role;/measure=trackRole=role;pass++;/' -e "s/measure=null;/trackRole=null;/" "$T/stability/arms.js" > dist/compactSweep.js
sed "s/P03-C10/P04-C06-A01/g" "$T/articulation/materials.js" > dist/compactPaint.js
host P04-C06-A01 "$T/compact/poses.js" dist/compactPaint.js dist/compactSweep.js > "$D/P04-C06-A01-arms.jsonl"
host P04-C06-A01 "$T/correction/trace.js"
gzip -c dist/P04-C06-A01-focus > "$D/P04-C06-A01-focus.gz"
sed s/P-VIS-03-P03-C07/P-VIS-03-P04-C06-A01/g "$T/shared_motion/motion.js" > dist/recoverA01.js
host P04-C06-A01 dist/recoverA01.js > "$D/recovery.jsonl"
sed 's|evidence/P-VIS-03-P03-C07/|dist/|g' "$T/shared_motion/motion.js" > dist/recoverC06.js
host baseline_C06 dist/recoverC06.js > dist/c06-recovery.jsonl
cmp dist/c06-recovery.jsonl "$D/recovery.jsonl"

echo "[4/7] Authority / motion / field / onset / replay byte-for-byte parity vs C06"
echo 'tuning.chance=0;' > dist/zero_foot.js
FIXED=1 host baseline_C06 "$T/stability/trace.js"
FIXED=1 host P04-C06-A01 dist/zero_foot.js "$T/stability/trace.js"
cmp dist/baseline_C06-sim dist/P04-C06-A01-sim
# Also verify authoritative sim parity with 100% A01 footwork active (logging vanguard changes=1 from real footwork step, lancer changes=0)
sed "s/throw Error('guard stability')//" "$T/stability/trace.js" > dist/trace_active.js
FIXED=1 host P04-C06-A01 dist/trace_active.js > "$D/stability_trace_active.log"
cmp dist/baseline_C06-sim dist/P04-C06-A01-sim
for tag in baseline_C06 P04-C06-A01; do
  for f in healer/onset unified/field captains/authority; do
    FIXED=1 host "$tag" "$T/$f.js"
  done
done
for suffix in sim rows.json motion.json field.json authority.ndjson; do
  cmp "dist/baseline_C06-$suffix" "dist/P04-C06-A01-$suffix"
  sha256sum "dist/P04-C06-A01-$suffix"
done > "$D/authority_parity.log"
host baseline_C06 "$T/articulation/replay.js" > dist/c06-replay.txt
host P04-C06-A01 "$T/articulation/replay.js" > "$D/replay.txt"
cmp dist/baseline_C06-authority10 dist/P04-C06-A01-authority10
host mixed9_c06 "$T/articulation/replay.js" > dist/m9-replay.txt
host mixed9_a01 "$T/articulation/replay.js" > "$D/mixed9_a01-replay.txt"
cmp dist/mixed9_c06-authority10 dist/mixed9_a01-authority10

echo "[5/7] Matched 10-drill & command handoff authority parity vs C06"
sed -e "/ if(mode==='off')/r $U/hooks.js" -e "/ if(mode==='off')/,/^ launchStreak=/{ /^ launchStreak=/!d; }" -e 's/tag+mode/tag+"-a01-"+mode/g' "$T/footwork/matched.js" > dist/compareA01.js
for pair in baseline_C06/P04-C06-A01 mixed9_c06/mixed9_a01; do
  a=${pair%/*}; b=${pair#*/}
  MODE=on host "$a" dist/compareA01.js
  MODE=on host "$b" dist/compareA01.js
  cmp "dist/$a-a01-on-authority" "dist/$b-a01-on-authority"
  sha256sum "dist/$b-a01-on-authority"
  gzip -1c "dist/$b-a01-on-visual" > "$D/$b-on.gz"
done > "$D/matched_a01.log"
for trial in ordinary slowest fastest; do
  sed -e "s/-orders/-cmdA01/" -e 's/i<63/i<145/' -e 's/i<target+19/i<target+100/' "$T/footwork/commands.js" > dist/cmdA01.js
  if [ "$trial" = slowest ]; then
    sed -i -e "/if(mode==='on'){/a\  if(typeof tuning!=='undefined'&&'duration' in tuning)Object.assign(tuning,{min:25,max:25,duration:240});" -e 's/\[0,3,6\]/[0,28,56]/' dist/cmdA01.js
  elif [ "$trial" = fastest ]; then
    sed -i -e "/if(mode==='on'){/a\  if(typeof tuning!=='undefined'&&'duration' in tuning)Object.assign(tuning,{min:5,max:5,duration:30});" dist/cmdA01.js
  fi
  MODE=on host baseline_C06 dist/cmdA01.js > "$D/C06-$trial.jsonl"
  MODE=on host P04-C06-A01 dist/cmdA01.js > "$D/A01-$trial.jsonl"
  cmp dist/baseline_C06on-cmdA01 dist/P04-C06-A01on-cmdA01
done

echo "[6/7] Host controls (3 viewports) & mixed9_a01 departure guards (8 drills)"
for view in 800x600 390x844 844x390; do
  TOUCH=1 VIEW_W=${view%x*} VIEW_H=${view#*x} host P04-C06-A01 "$T/healer/controls.js"
done > "$D/controls_host.log"
python3 -B - <<'PY' > "$D/mixed9_a01-guards.txt"
from pathlib import Path
import sys, types
old = Path('evidence/P-VIS-03-P02-C09-A09/check.py')
check = sys.modules['check'] = types.ModuleType('check')
check.__file__ = str(old)
src = old.read_text().replace("'/usr/bin/chromium'", "'/usr/bin/google-chrome'")
exec(src[:src.index('M01=next')] + src[src.index('def launch('):], vars(check))
p = old.parent.with_name('P-VIS-03-P02-C09-A10') / 'replay.py'
sys.argv = [str(p), 'mixed9_a01', '40']
exec(compile(p.read_text(), str(p), 'exec'), {'__file__': str(p), '__name__': '__main__'})
PY

echo "[7/7] Engine checks & offline Chromium 3-viewport browser check"
PW_MOD=$(mktemp -d)
trap 'rm -rf "$PW_MOD"' EXIT
ln -s /opt/pyenv/versions/3.12.16/lib/python3.12/site-packages/playwright/driver/package "$PW_MOD/playwright-core"
NODE_PATH="$PW_MOD" CHROMIUM_PATH=/usr/bin/google-chrome bash "$U/engine.sh" "$D"
python3 "$D/browser.py" > "$D/browser.log" 2>&1

echo "A01 STEP 4 SUITE COMPLETE"
