const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright-core');

const base = process.argv[2] || 'http://127.0.0.1:3000/';
const output = process.argv[3] || 'test-results/enemy-visual-benchmark.json';
const profiles = [
  { name: 'desktop', width: 800, height: 450, deviceScaleFactor: 1, shadows: true, shadowSize: 512, resolution: 'performance' },
  { name: 'mobile-oriented', width: 640, height: 360, deviceScaleFactor: 2, shadows: false, resolution: 'performance' },
];
const workloads = [
  ['idle', 25, 38, 1],
  ['march', 50, 38, 3],
  ['turns', 50, 38, 4],
  ['combat', 25, 48, 4],
  ['mixed', 100, 44, 4],
  ['dense', 200, 42, 4],
  ['casualties', 100, 65, 3],
  ['stress', 100, 180, 10],
];
const modes = ['original', 'basic', 'full'];

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync', '--enable-precise-memory-info'],
  });
  const sessions = [];
  const errors = [];
  try {
    for (const profile of profiles) {
      const { width, height, deviceScaleFactor } = profile;
      const mobile = profile.name === 'mobile-oriented';
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor, isMobile: mobile, hasTouch: mobile });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '?enemyLabTest=1');
      await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
      const environment = await page.evaluate(() => window.__ENEMY_VISUAL_LAB__.environment());
      const session = { profile, environment, cells: [] };
      sessions.push(session);
      const selected = mobile ? workloads : [workloads[0]];
      for (const [index, [workload, quantity, frames, stepsPerFrame]] of selected.entries()) {
        const order = index % 2 ? [...modes].reverse() : modes;
        for (const mode of order) {
          const cell = await page.evaluate(config => window.__ENEMY_VISUAL_LAB__.measure(config),
            { workload, quantity, mode, frames, stepsPerFrame, warmup: 8,
              shadows: profile.shadows, shadowSize: profile.shadowSize, resolution: profile.resolution });
          assert.equal(cell.scheduledEnemies, quantity);
          assert.equal(cell.cleared.enemies, 0);
          assert.equal(cell.cleared.groups, 0);
          assert.equal(cell.cleared.capacity, 0);
          assert.deepEqual(errors, []);
          session.cells.push(cell);
          fs.mkdirSync(require('node:path').dirname(output), { recursive: true });
          fs.writeFileSync(output, JSON.stringify({ sessions }, null, 2) + '\n');
          process.stdout.write([profile.name, workload, quantity, mode].join(' ') + '\n');
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
