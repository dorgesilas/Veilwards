set -e
out=../p04/checks
python3 -B -m unittest discover -s tests -p 'test_prepare_soldier.py' -v > "$out"/prepare.log 2>&1
node tests/individual-animation.mjs > "$out"/animation.json
node --test tests/combined-anim-nav-campaign.test.mjs tests/navigation-occupancy.test.mjs > "$out"/integration.log
python3 verify.py > "$out"/verify.log 2>&1
node --test tests/visual-integration.browser.mjs > "$out"/visual.log 2>&1
