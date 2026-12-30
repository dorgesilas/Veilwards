python3 verify.py --test-name-pattern='RES-01|Archer Backup|Knight Regiment|Knight regiment|Training damage|Warband|Focused Mend' >../scope8.log 2>&1
set -e
node --test-reporter=tap tests/benchmark.test.mjs >../bench8.log 2>&1
node tests/compare_batch1.mjs tests/fixtures/v4451 >../batch8.json
python3 -c "import json;assert json.load(open('../batch8.json'))==json.load(open('tests/fixtures/batch1-comparison.json'))"
node tests/individual-animation.mjs >../anim8.json
THREE_BUILD_DIR=$PWD/dist/three node --test-reporter=tap tests/training-damage-containment.browser.mjs >../contain8.log 2>&1
