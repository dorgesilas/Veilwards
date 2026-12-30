#!/bin/bash
# Checkpoint 2: Build P04-C06 & mixed9 and verify dueling movement, timing,
# return sequences, fixed-station 0.25 cap, curved-sweep clearance, yielding,
# matched authority byte-for-byte parity, command parity, and departure guards.
set -eu
python3 -B tools/build_dueling.py "$PWD/dist/three"
PYTHONPATH=tools python3 -B - <<'PY'
from pathlib import Path
from build_dueling import dueling
Path('dist/mixed9.html').write_text(dueling(Path('dist/mixed7.html').read_text()))
PY

# 1. Full directed test suite (95+ assertions covering CF-25..CF-33)
node tests/miniature/healer/host.mjs P04-C06 tests/miniature/dueling/directed.js

# 2. Matched authority byte-for-byte parity (Warband & Regiment across 0/40/100 solo/100 on)
T=tests/miniature
U=$T/dueling
sed -e "/ if(mode==='off')/r $U/hooks.js" -e "/ if(mode==='off')/,/^ launchStreak=/{ /^ launchStreak=/!d; }" -e 's/tag+mode/tag+"-duel-"+mode/g' "$T/footwork/matched.js" >dist/compare9.js
for pair in "P04-C05:P04-C06" "mixed8:mixed9"; do
 ref=${pair%:*}
 cand=${pair#*:}
 MODE=ref node "$T/healer/host.mjs" "$ref" dist/compare9.js
 for mode in on solo zero forty; do
  MODE=$mode node "$T/healer/host.mjs" "$cand" dist/compare9.js
  cmp "dist/$ref-duel-ref-authority" "dist/$cand-duel-$mode-authority"
 done
done
python3 tests/miniature/dueling/measure_cp2.py dist/P04-C06-duel-{zero,forty,solo,on}-visual dist/mixed9-duel-{solo,on}-visual

# 3. Command authority byte-for-byte parity
sed -e "s/-orders/-cmd9/" -e 's/i<63/i<145/' -e 's/i<target+19/i<target+100/' "$T/footwork/commands.js" >dist/cmd9.js
MODE=on node "$T/healer/host.mjs" P04-C05 dist/cmd9.js >dist/c05-cmd9.jsonl
MODE=on node "$T/healer/host.mjs" P04-C06 dist/cmd9.js >dist/c06-cmd9.jsonl
cmp dist/P04-C05on-cmd9 dist/P04-C06on-cmd9

# 4. Departure guard drills (zero departure regression)
python3 -B - <<'PY'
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
echo "CHECKPOINT 2 VERIFIED."
