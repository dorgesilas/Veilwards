set -e
out=../p5lab/log
node tools/infantry_compact.cjs > $out/compact.json
node tools/infantry_compact.cjs --p05 > $out/slender.json
node tools/infantry_fit.cjs --round --refined --compact > $out/c01-fit.json
node tools/infantry_fit.cjs --round --refined --compact --p05 > $out/fit.json
node tools/infantry_refinement.cjs > $out/refinement.json
node tools/infantry_standby.cjs --refined > $out/standby.json
