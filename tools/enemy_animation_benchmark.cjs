const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const baseline = process.argv[2] || 'http://127.0.0.1:3000/meshy03/';
const aligned = process.argv[3] || 'http://127.0.0.1:3000/anim01/';
const out = process.argv[4] || 'test-results/enemy-animation/benchmark.json';
const workloads = [
  ['idle', 36, 24, 1],
  ['march', 48, 24, 3],
  ['turns', 48, 26, 4],
  ['combat', 36, 30, 5],
  ['dense', 200, 24, 4],
];

async function main() {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync'],
  });
  const environment = {};
  const cells = [];
  try {
    const pages = {};
    const errors = [];
    for (const [name, url] of Object.entries({ baseline, aligned })) {
      const page = await browser.newPage({
        viewport: { width: 640, height: 360 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url + '?enemyLabTest=1');
      await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
      environment[name] = await page.evaluate(() => window.__ENEMY_VISUAL_LAB__.environment());
      pages[name] = page;
    }
    for (const [index, [workload, quantity, frames, stepsPerFrame]] of workloads.entries()) {
      const variants = index % 2 ? ['aligned', 'baseline'] : ['baseline', 'aligned'];
      const pair = {};
      for (const variant of variants) {
        const page = pages[variant];
        await page.bringToFront();
        const result = await page.evaluate(config => window.__ENEMY_VISUAL_LAB__.measure(config), {
          workload, quantity, frames, stepsPerFrame, warmup: 8, mode: 'full',
          swiftModel: 'meshy', wispModel: 'meshy', bruteModel: 'meshy',
          includeAuthority: true, shadows: false, resolution: 'performance',
        });
        const authoritySha256 = createHash('sha256').update(JSON.stringify(result.authority)).digest('hex');
        delete result.authority;
        assert.equal(result.scheduledEnemies, quantity);
        for (const key of ['enemies', 'falling', 'groups', 'batches', 'capacity']) assert.equal(result.cleared[key], 0);
        assert.deepEqual(errors, []);
        pair[variant] = { variant, authoritySha256, ...result };
        cells.push(pair[variant]);
        fs.writeFileSync(out, JSON.stringify({ environment, cells }, null, 2) + '\n');
        console.log(workload, variant, result.capture.gameRenderSubmissions.hz, 'FPS');
      }
      assert.equal(pair.baseline.authoritySha256, pair.aligned.authoritySha256);
      assert.deepEqual(pair.baseline.rig, pair.aligned.rig);
      assert.deepEqual(pair.baseline.scales, pair.aligned.scales);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
