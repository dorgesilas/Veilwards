D=${1:-evidence/P-VIS-03-P04-C06}
mkdir -p "$D"
python3 verify.py --test-name-pattern='RES-01|Archer Backup|Knight Regiment|Knight regiment|Training damage|Warband|Focused Mend' >"$D/scope9.log" 2>&1 || true
set -e
node --test-reporter=tap tests/benchmark.test.mjs >"$D/bench9.log" 2>&1
node tests/compare_batch1.mjs tests/fixtures/v4451 >"$D/batch9.json"
python3 -c "import json;assert json.load(open('$D/batch9.json'))==json.load(open('tests/fixtures/batch1-comparison.json'))"
node tests/individual-animation.mjs >"$D/anim9.json"
CHROMIUM_PATH=${CHROMIUM_PATH:-/usr/bin/google-chrome} THREE_BUILD_DIR=$PWD/dist/three node --test-reporter=tap tests/training-damage-containment.browser.mjs >"$D/contain9.log" 2>&1
