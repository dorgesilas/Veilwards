export CHROMIUM_PATH=/usr/bin/chromium THREE_BUILD_DIR=/tmp/vw-browser-deps/node_modules/three/build
dir=/workspace/comparison/$1-$2
mkdir -p "$dir"
export C02_EVIDENCE_DIR="$dir" C03_EVIDENCE_DIR="$dir"
cd "$3"
node --test --test-name-pattern='Browser 2' tests/prop-01-p02-${1,,}.browser.mjs >"$dir/run.log" 2>&1
