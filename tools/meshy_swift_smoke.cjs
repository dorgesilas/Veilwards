const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const artifact = process.env.ENEMY_VISUAL_HTML || path.join(__dirname, '../dist/Veilwards_EN-VIS-01-MESHY-02_Solo.html');
const url = process.argv[2] || 'http://127.0.0.1:3000/meshy02/';
const out = process.argv[3] || 'test-results/meshy-swift';
const capture = (page, name) => page.screenshot({ path: path.join(out, name + '.png') });

async function inspectOffline(browser, bytes, errors) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1360, height: 800 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.setContent(bytes.toString('utf8'));
  await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training().active &&
    window.__VEILWARDS_DEV__.rendererInstance.info.render.calls > 0);
  assert.equal(await page.locator('#mainMenu').isVisible(), false);
  const swift = page.locator('#enemyLabSwiftModel');
  const wisp = page.locator('#enemyLabWispModel');
  const mode = page.locator('#enemyLabMode');
  const slider = kind => page.locator('#enemyLabScale-' + kind);
  const scales = () => Promise.all(['swift', 'wisp', 'brute'].map(kind => slider(kind).inputValue()));
  assert.equal(await swift.inputValue(), 'meshy');
  assert.equal(await wisp.inputValue(), 'meshy');
  assert.deepEqual(await scales(), ['110', '150', '180']);
  const scalePanel = page.locator('details:has(#enemyLabScaleLineup) > summary');
  await scalePanel.click();
  await page.locator('#enemyLabScaleLineup').click();
  await scalePanel.click();
  await page.waitForTimeout(150);
  await capture(page, 'lineup-experimental');
  await scalePanel.click();
  await page.locator('#enemyLabScaleOriginal').click();
  assert.deepEqual(await scales(), ['90', '120', '150']);
  await scalePanel.click();
  await page.waitForTimeout(150);
  await capture(page, 'lineup-previous');
  await scalePanel.click();
  await page.locator('#enemyLabScaleExperiment').click();
  await slider('wisp').focus();
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await scales(), ['110', '155', '180']);
  await page.locator('#enemyLabScaleExperiment').click();
  await scalePanel.click();
  await mode.selectOption('original');
  assert.ok(await swift.isDisabled() && await wisp.isDisabled());
  assert.equal(await page.locator('#enemyLabCount').textContent(), '3 enemies · 3 living models');
  await mode.selectOption('basic');
  assert.ok(await swift.isEnabled() && await wisp.isEnabled());
  await swift.selectOption('procedural');
  await wisp.selectOption('procedural');
  assert.equal(await page.locator('#enemyLabCount').textContent(), '3 enemies · 6 living models');
  await mode.selectOption('full');
  await swift.selectOption('meshy');
  await wisp.selectOption('meshy');
  await page.locator('#enemyLabClose').click();
  await capture(page, 'swift-close');
  await page.close();
}

async function inspectAnimation(page) {
  const rest = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    window.__VEILWARDS_DEV__.setShadows(false);
    lab.scaleLineup();
    lab.draw();
    const { enemies } = lab.state();
    const swift = enemies.find(enemy => enemy.kind === 'swift');
    const authority = JSON.stringify(lab.authority());
    const footprint = enemies.map(enemy => lab.radius(enemy));
    const sections = lab.sections();
    const scale = (kind, multiplier) => lab.setScale(kind, multiplier);
    const inspectBatches = (archetype) => lab.batches()
      .filter(batch => batch.geometry.userData.meshyModel === 'meshy-' + archetype)
      .map(batch => {
        const matrix = batch.matrixWorld.clone();
        batch.getMatrixAt(0, matrix);
        return { section: batch.geometry.userData.meshySection, count: batch.count,
          scale: Math.hypot(...matrix.elements.slice(0, 3)), material: batch.material.uuid };
      });
    const initial = { swift: inspectBatches('swift'), wisp: inspectBatches('wisp') };
    scale('swift', 1.6);
    scale('wisp', 1.95);
    scale('brute', 2.1);
    lab.draw();
    const resized = { swift: inspectBatches('swift'), wisp: inspectBatches('wisp') };
    const stations = Object.fromEntries(enemies.map(enemy => {
      const positions = lab.pose(enemy);
      return [enemy.kind, positions.length < 2 ? null :
        Math.hypot(positions[0].x - positions[1].x, positions[0].z - positions[1].z)];
    }));
    lab.model('swift', 'procedural');
    lab.model('wisp', 'procedural');
    lab.draw();
    const procedural = lab.sections().filter(part => ['swift', 'wisp'].includes(part.kind));
    const authorityUnchanged = authority === JSON.stringify(lab.authority());
    const footprintUnchanged = JSON.stringify(footprint) === JSON.stringify(enemies.map(enemy => lab.radius(enemy)));
    lab.model('swift', 'meshy');
    lab.model('wisp', 'meshy');
    scale('swift', 1.1);
    scale('wisp', 1.5);
    scale('brute', 1.8);
    lab.draw();
    lab.hp(swift, .55);
    lab.draw();
    const casualty = { living: lab.fractions(swift), falling: lab.checkStats().falling };
    for (let i = 0; i < 15; i++) lab.step(1 / 30, i === 14);
    casualty.survivorCounts = inspectBatches('swift').map(batch => batch.count);
    return { sections, procedural, initial, resized, stations, authorityUnchanged, footprintUnchanged, casualty,
      swiftAsset: lab.asset('swift'), wispAsset: lab.asset('wisp') };
  });
  const turn = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    lab.prepare('turns', 3);
    const swift = lab.state().enemies.find(enemy => enemy.kind === 'swift');
    lab.focus(swift.x + .7, swift.z, 4.4);
    lab.draw();
    let previous, followThrough = 0, supportSamples = 0, minFoot = Infinity, maxFoot = -Infinity;
    const matrix = lab.batches()[0].matrixWorld.clone();
    const samples = [];
    for (let i = 0; i < 100; i++) {
      lab.step(1 / 30, i % 4 === 0);
      if (i % 4) continue;
      const pose = lab.pose(swift)[0];
      if (previous && Math.abs(pose.yaw - previous.yaw) > .035 && pose.gaitPhase !== previous.gaitPhase) {
        followThrough++;
        if (Math.hypot(swift.x - previous.x, swift.z - previous.z) < .012 &&
            Math.hypot(pose.x - previous.ox, pose.z - previous.oz) > .001) supportSamples++;
      }
      if (i > 3 && pose.p > .30 && Math.abs(pose.bank) > .05) samples.push(i);
      previous = { yaw: pose.yaw, gaitPhase: pose.gaitPhase, x: swift.x, z: swift.z, ox: pose.x, oz: pose.z };
      let lowest = Infinity;
      for (const batch of lab.batches()) {
        const { meshySection, meshyModel } = batch.geometry.userData;
        if (meshyModel !== 'meshy-swift' || !meshySection.endsWith('_leg')) continue;
        const positions = batch.geometry.attributes.position;
        batch.getMatrixAt(0, matrix);
        const m = matrix.elements;
        for (let n = 0; n < positions.count; n++) lowest = Math.min(lowest,
          m[1] * positions.getX(n) + m[5] * positions.getY(n) + m[9] * positions.getZ(n) + m[13] - pose.y);
      }
      minFoot = Math.min(minFoot, lowest);
      maxFoot = Math.max(maxFoot, lowest);
    }
    lab.prepare('turns', 3);
    const turning = lab.state().enemies.find(enemy => enemy.kind === 'swift');
    lab.draw();
    for (let i = 0; i <= (samples[1] ?? 30); i++) lab.step(1 / 30, i % 4 === 0);
    lab.focus(turning.x, turning.z, 3.4);
    lab.draw();
    return { followThrough, supportSamples, minFoot, maxFoot, turningCaptureStep: samples[1] ?? 30 };
  });
  await capture(page, 'swift-turn');
  const terrain = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    lab.prepare('elevation', 3);
    lab.invincible(true);
    const swift = lab.state().enemies.find(enemy => enemy.kind === 'swift');
    let highestSampled = -Infinity, highestDisplay = -Infinity;
    for (let i = 0; i < 225; i++) {
      lab.step(1 / 30, i % 6 === 0);
      if (i % 6) continue;
      for (const member of lab.pose(swift) || []) {
        highestSampled = Math.max(highestSampled, lab.ground(swift.x + member.x, swift.z + member.z));
        highestDisplay = Math.max(highestDisplay, member.y);
      }
    }
    return { highestSampled, highestDisplay };
  });
  const attack = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    lab.lineup();
    lab.invincible(true);
    const swift = lab.state().enemies.find(enemy => enemy.kind === 'swift');
    lab.state().enemies = [swift];
    const [ally, healer] = lab.state().squads;
    const start = [swift.x, swift.z];
    ally.x = swift.x + .32;
    ally.z = swift.z + .69;
    healer.x -= 2;
    swift.attack = .35;
    lab.focus(swift.x + .10, swift.z + .2, 3.4);
    lab.draw();
    const armMatrix = () => {
      const arm = lab.batches().find(batch => batch.geometry.userData.meshySection === 'right_arm');
      const matrix = arm.matrixWorld.clone();
      arm.getMatrixAt(0, matrix);
      return matrix.elements.slice(0, 12);
    };
    let struck = false, armMovement = 0;
    for (let i = 0; i < 60; i++) {
      lab.step(1 / 60);
      if (swift.attackPulse > .20) {
        struck = true;
        const before = armMatrix();
        for (let j = 0; j < 7; j++) lab.step(1 / 60);
        armMovement = Math.hypot(...armMatrix().map((value, index) => value - before[index]));
        break;
      }
    }
    const retaliationStationary = swift.x === start[0] && swift.z === start[1] && swift.route.length === 0;
    return { struck, armMovement, retaliationStationary };
  });
  await capture(page, 'swift-attack');
  await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    lab.clear();
    lab.draw();
  });
  const cleared = await page.evaluate(() => window.__ENEMY_VISUAL_LAB__.checkStats());
  return { ...rest, turn, terrain, attack, cleared };
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync'],
  });
  const errors = [];
  try {
    const bytes = fs.readFileSync(artifact);
    await inspectOffline(browser, bytes, errors);
    const page = await browser.newPage({ viewport: { width: 1040, height: 640 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url + '?enemyLabTest=1');
    await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
    const served = Buffer.from(await (await page.request.get(url)).body());
    assert.deepEqual(served, bytes);
    const result = await inspectAnimation(page);
    fs.writeFileSync(path.join(out, 'verification.json'), JSON.stringify({
      htmlSha256: createHash('sha256').update(bytes).digest('hex'), offline: true, pageErrors: errors,
      ...result,
    }, null, 2) + '\n');
    const [swift, wisp] = ['meshy-swift', 'meshy-wisp'].map(kind => result.sections.find(part => part.kind === kind));
    assert.ok(result.sections.every(part => part.eye.circular && part.accentOnlyRed));
    assert.equal(swift.triangles, 454);
    assert.deepEqual(swift.equipment, []);
    assert.equal(wisp.triangles, 776);
    assert.deepEqual(wisp.equipment, ['sword']);
    assert.equal(result.wispAsset.sha256, '83010f33c5d111c46f3e7b91005d116a787f9b6ffab0676cc4dfd46ad2bf73df');
    assert.equal(result.swiftAsset.triangles, 454);
    for (const [archetype, count, initial, resized] of [['swift', 3, 1.1, 1.6], ['wisp', 2, 1.5, 1.95]]) {
      const original = result.initial[archetype];
      assert.equal(original.length, 5);
      assert.ok(original.every(batch => batch.count === count));
      assert.equal(new Set(original.map(batch => batch.material)).size, 1);
      assert.ok(original.every(batch => Math.abs(batch.scale - .49955 * initial) < .00001));
      assert.ok(result.resized[archetype].every(batch => Math.abs(batch.scale - .49955 * resized) < .00001));
    }
    assert.ok(result.authorityUnchanged && result.footprintUnchanged);
    assert.deepEqual(result.casualty, { living: 2, falling: 1, survivorCounts: [2, 2, 2, 2, 2] });
    assert.ok(result.turn.followThrough > 0 && result.turn.supportSamples > 0);
    assert.ok(result.turn.minFoot > -.012 && result.turn.maxFoot < .045);
    assert.ok(result.terrain.highestSampled > 0 && result.terrain.highestDisplay > 0);
    assert.ok(result.attack.struck && result.attack.armMovement > .12 && result.attack.retaliationStationary);
    assert.equal(result.cleared.batches, 0);
    assert.equal(result.cleared.groups, 0);
    assert.deepEqual(errors, []);
    console.log('Passed offline boot, scale controls, model comparison, Swift terrain and turning, retaliation, casualties and cleanup.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
