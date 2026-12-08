const assert = require('node:assert/strict');
const { readFileSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const artifact = process.env.ENEMY_VISUAL_HTML || path.join(root, 'dist', 'Veilwards_EN-VIS-01-P01_Solo.html');
const base = process.argv[2] || 'http://127.0.0.1:3000/';
const evidence = process.argv[3] || path.join(root, 'test-results', 'enemy-visual');
const screenshot = (page, name) => page.screenshot({ path: path.join(evidence, name + '.png') });

async function main() {
  mkdirSync(evidence, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync'],
  });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1160, height: 720 }, offline: true });
    const offline = await context.newPage();
    offline.on('pageerror', error => errors.push(error.message));
    // Exercise the exact standalone bytes on an opaque origin with networking disabled.
    await offline.setContent(readFileSync(artifact, 'utf8'));
    await offline.waitForFunction(() => window.__VEILWARDS_DEV__?.training().active);
    await offline.waitForFunction(() => window.__VEILWARDS_DEV__.rendererInstance.info.render.calls > 0);
    assert.equal(await offline.locator('#mainMenu').isVisible(), false);
    assert.equal(await offline.locator('#trainingPanel').isVisible(), true);
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '3 enemies · 6 living models');
    await screenshot(offline, 'tactical');
    for (const [index, name] of ['swift', 'wisp', 'brute'].entries()) {
      await offline.locator('#enemyLabTarget').selectOption(String(index + 1));
      await offline.locator('#enemyLabClose').click();
      await offline.waitForTimeout(150);
      const dev = await offline.evaluate(() => ({
        failure: window.__VEILWARDS_DEV__.runtimeFailure().fatal,
        span: window.__VEILWARDS_DEV__.cameraFollow().span,
      }));
      assert.deepEqual(dev, { failure: null, span: 3.4 });
      await screenshot(offline, name);
    }
    await offline.locator('#enemyLabTactical').click();
    await offline.locator('#enemyLabTarget').selectOption('1');
    await offline.locator('#enemyLabHealth').fill('33');
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '3 enemies · 4 living models');
    await offline.locator('#enemyLabResetCombat').click();
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '3 enemies · 6 living models');
    await offline.locator('#enemyLabMode').selectOption('original');
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '3 enemies · 3 living models');
    await offline.locator('#enemyLabMode').selectOption('basic');
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '3 enemies · 6 living models');
    await offline.locator('#enemyLabAggressive').check();
    assert.equal(await offline.evaluate(() => window.__VEILWARDS_DEV__.training().enemyAttacks), true);
    await offline.locator('#enemyLabClear').click();
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '0 enemies · 0 living models');
    await offline.locator('#enemyLabQuantity').fill('2');
    for (const kind of ['swift', 'wisp', 'brute', 'mixed']) await offline.locator(`[data-kind="${kind}"]`).click();
    assert.equal(await offline.evaluate(() => window.__VEILWARDS_DEV__.training().dummyCount), 8);
    await offline.locator('#resetBtn').click();
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '3 enemies · 6 living models');
    await offline.locator('#enemyLabAllies summary').click();
    await offline.locator('#trainingUnit').selectOption('regiment:vanguard');
    await offline.locator('#trainingPlace').click();
    const tile = await offline.evaluate(() => window.__VEILWARDS_DEV__.project(6, 0, 6));
    const canvas = await offline.locator('#scene').boundingBox();
    await offline.mouse.click(canvas.x + tile.x, canvas.y + tile.y);
    assert.equal(await offline.evaluate(() => window.__VEILWARDS_DEV__.training().squadCount), 3);
    await context.close();

    const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '?enemyLabTest=1');
    await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
    const findings = await page.evaluate(() => {
      const lab = window.__ENEMY_VISUAL_LAB__;
      lab.draw();
      const sections = lab.sections();
      const [swift, wisp, brute] = lab.state().enemies;
      const stats = [swift, wisp, brute].map(e => [e.maxHp, e.damage, e.speed, e.rate, lab.radius(e)]);
      const thresholds = [1, .66, .50, .33, 0].map(fraction => {
        for (const e of [swift, wisp, brute]) lab.hp(e, fraction);
        lab.draw();
        return [swift, wisp, brute].map(e => lab.fractions(e));
      });
      const falling = lab.checkStats().falling;
      for (let i = 0; i < 18; i++) lab.step(1 / 30, i === 17);
      const dead = lab.checkStats();
      for (const e of [swift, wisp, brute]) lab.hp(e, 1);
      lab.draw();
      const restored = lab.checkStats();

      const unchanged = JSON.stringify(lab.authority());
      lab.modes('original');
      lab.draw();
      lab.modes('basic');
      lab.draw();
      lab.modes('full');
      lab.draw();
      const modeSwitchUnchanged = unchanged === JSON.stringify(lab.authority());

      const scenarios = {};
      let elevation = null;
      for (const workload of ['combat', 'turns', 'dense', 'elevation']) {
        const runs = {};
        for (const mode of ['original', 'basic', 'full']) {
          lab.modes(mode);
          lab.prepare(workload, workload === 'elevation' ? 3 : 25);
          const positions = [], nav = { routing: false, occupancy: false, hostileBlock: false };
          for (let i = 0; i < 225; i++) {
            lab.step(1 / 30, i % 24 === 0);
            for (const e of lab.state().enemies) {
              nav.routing ||= e.route.length > 0;
              nav.occupancy ||= e.navOccupancyMult !== undefined;
              nav.hostileBlock ||= !!e.navHostileBlocked;
            }
            if (mode === 'full' && workload === 'elevation' && i % 24 === 0) {
              const e = lab.state().enemies[0];
              positions.push({ x: e.x, feet: lab.pose(e)?.map(m => m.y) ?? [] });
            }
          }
          if (positions.length) elevation = positions;
          const authority = lab.authority();
          runs[mode] = { authority, nav };
        }
        scenarios[workload] = {
          equal: JSON.stringify(runs.original) === JSON.stringify(runs.basic) && JSON.stringify(runs.basic) === JSON.stringify(runs.full),
          actions: runs.full.authority.ledger.filter(event => event[1] === 'enemy').length,
          damageEvents: runs.full.authority.ledger.filter(event => event[0] === 'damage' && event[1] === 'enemy').length,
          defeated: runs.full.authority.defeated,
          nav: runs.full.nav,
        };
      }
      lab.clear();
      lab.draw();
      return { stats, thresholds, falling, dead, restored, modeSwitchUnchanged, sections, scenarios, elevation, cleared: lab.checkStats() };
    });
    assert.deepEqual(findings.stats.map(entry => entry.slice(0, 4)), [[45, 7, 1.8, .95], [55, 7, 1.2, 1.2], [120, 11, .82, 1.3]]);
    assert.deepEqual(findings.thresholds, [[3, 2, 1], [2, 2, 1], [2, 1, 1], [1, 1, 1], [0, 0, 0]]);
    assert.equal(findings.falling, 6);
    assert.equal(findings.dead.groups, 0);
    assert.equal(findings.dead.batches, 0);
    assert.equal(findings.restored.enemies, 6);
    assert.equal(findings.modeSwitchUnchanged, true);
    assert.deepEqual(findings.sections.map(model => model.scale), [.90, 1.20, 1.50]);
    for (const scenario of Object.values(findings.scenarios)) assert.equal(scenario.equal, true);
    assert.ok(findings.scenarios.combat.damageEvents > 0);
    assert.ok(findings.scenarios.dense.nav.routing);
    assert.ok(findings.scenarios.dense.nav.occupancy);
    assert.ok(findings.elevation.some(sample => sample.feet.some(y => y > .15)));
    assert.equal(findings.cleared.groups, 0);
    assert.equal(findings.cleared.batches, 0);
    assert.deepEqual(errors, []);
    require('node:fs').writeFileSync(path.join(evidence, 'smoke.json'), JSON.stringify(findings, null, 2) + '\n');
    console.log('Passed offline boot, UI, model thresholds, cleanups, elevation, and authority comparisons.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
