set -eu
D=evidence/P-VIS-03-P04-C04
T=tests/miniature
host(){ node "$T/healer/host.mjs" "$@"; }
printf '%s\n' 'combatFootwork=()=>{};' >dist/disabled.js
host P04-C04 dist/disabled.js $T/articulation/replay.js
cmp dist/P04-C04-recovery dist/P04-C03-recovery
mv dist/P04-C04-recovery dist/disabled7-recovery
host P04-C04 "$T/articulation/replay.js"
host mixed7 "$T/articulation/replay.js"
cmp dist/mixed7-authority10 dist/mixed5-authority10
python3 -B "$T/shared_motion/guards.py" mixed7 40 >$D/mixed7-guards.txt
