const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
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
const compareRoster = process.argv.includes('--compare-roster');
const compareBoth = process.argv.includes('--compare-models');
const compareWisp = compareBoth || process.argv.includes('--compare-wisp');
const matched = compareRoster || compareWisp;
const matchedWorkloads = [
  ['idle', 60, 24, 4],
  ['march', 60, 24, 4],
  ['turns', 60, 24, 4],
  ['combat', 36, 30, 5],
  ['dense', 200, 24, 4],
];
const rosterVariants = [
  { mode: 'original' },
  { mode: 'full', swiftModel: 'procedural', wispModel: 'procedural', bruteModel: 'procedural' },
  { mode: 'full', swiftModel: 'meshy', wispModel: 'meshy', bruteModel: 'meshy' },
];

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync', '--enable-precise-memory-info'],
  });
  const sessions = [];
  const errors = [];
  try {
    for (const profile of matched ? profiles.slice(1) : profiles) {
      const { width, height, deviceScaleFactor } = profile;
      const mobile = profile.name === 'mobile-oriented';
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor, isMobile: mobile, hasTouch: mobile });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '?enemyLabTest=1');
      await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
      const environment = await page.evaluate(() => window.__ENEMY_VISUAL_LAB__.environment());
      const session = { profile, environment, cells: [] };
      sessions.push(session);
      const selected = matched ? matchedWorkloads : mobile ? workloads : [workloads[0]];
      for (const [index, [workload, quantity, frames, stepsPerFrame]] of selected.entries()) {
        const variants = compareRoster ? rosterVariants.slice() : compareWisp
          ? [
              { mode: 'full', wispModel: 'procedural', swiftModel: 'procedural' },
              { mode: 'full', wispModel: 'meshy', swiftModel: 'procedural' },
            ]
          : modes.map(mode => ({ mode }));
        if (compareBoth && !compareRoster) variants.push({ mode: 'full', wispModel: 'meshy', swiftModel: 'meshy' });
        if (index % 2) variants.reverse();
        let matchedAuthority;
        for (const { mode, wispModel, swiftModel, bruteModel } of variants) {
          const cell = await page.evaluate(config => window.__ENEMY_VISUAL_LAB__.measure(config),
            { workload, quantity, mode, wispModel, swiftModel, bruteModel, frames, stepsPerFrame, warmup: 8, includeAuthority: matched,
              shadows: profile.shadows, shadowSize: profile.shadowSize, resolution: profile.resolution });
          assert.equal(cell.scheduledEnemies, quantity);
          assert.equal(cell.cleared.enemies, 0);
          assert.equal(cell.cleared.groups, 0);
          assert.equal(cell.cleared.batches, 0);
          assert.equal(cell.cleared.capacity, 0);
          assert.deepEqual(errors, []);
          if (matched) {
            const digest = createHash('sha256').update(JSON.stringify(cell.authority)).digest('hex');
            if (matchedAuthority) assert.equal(digest, matchedAuthority);
            matchedAuthority = cell.authoritySha256 = digest;
            delete cell.authority;
          }
          session.cells.push(cell);
          fs.mkdirSync(require('node:path').dirname(output), { recursive: true });
          fs.writeFileSync(output, JSON.stringify({ sessions }, null, 2) + '\n');
          process.stdout.write([profile.name, workload, quantity, mode, wispModel, swiftModel, bruteModel].filter(Boolean).join(' ') + '\n');
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
