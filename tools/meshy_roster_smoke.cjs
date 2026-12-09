const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const artifact = process.env.ENEMY_VISUAL_HTML || path.join(__dirname, '../dist/Veilwards_EN-VIS-01-MESHY-03_Solo.html');
const url = process.argv[2] || 'http://127.0.0.1:3000/meshy03/';
const out = process.argv[3] || 'test-results/meshy-roster';
const kinds = ['Swift', 'Wisp', 'Brute'];
const screenshot = (page, name) => page.screenshot({ path: path.join(out, name + '.png') });

async function checkOffline(browser, html, errors) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 760 } });
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setContent(html);
    await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training().active &&
      window.__VEILWARDS_DEV__.rendererInstance.info.render.calls > 0);
    assert.equal(await page.locator('#mainMenu').isVisible(), false);
    const selectors = kinds.map(kind => page.locator('#enemyLab' + kind + 'Model'));
    const mode = page.locator('#enemyLabMode');
    for (const selector of selectors) assert.equal(await selector.inputValue(), 'meshy');
    await mode.selectOption('original');
    for (const selector of selectors) assert.ok(await selector.isDisabled());
    assert.match(await page.locator('#enemyLabCount').textContent(), /3 living models/);
    await mode.selectOption('basic');
    for (let index = 0; index < selectors.length; index++) {
      assert.ok(await selectors[index].isEnabled());
      await selectors[index].selectOption('procedural');
      for (let other = 0; other < selectors.length; other++) {
        assert.equal(await selectors[other].inputValue(), index === other ? 'procedural' : 'meshy');
      }
      await selectors[index].selectOption('meshy');
    }
    await mode.selectOption('full');
    assert.match(await page.locator('#enemyLabCount').textContent(), /6 living models/);
    await page.locator('#enemyLabScaleControls > summary').click();
    await page.locator('#enemyLabScaleLineup').click();
    await page.locator('#enemyLabScaleOriginal').click();
    assert.equal(await page.locator('#enemyLabScale-brute').inputValue(), '150');
    await page.locator('#enemyLabScaleExperiment').click();
    assert.equal(await page.locator('#enemyLabScale-brute').inputValue(), '180');
  } finally {
    await page.close();
  }
}

async function captureLineup(page) {
  const result = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    lab.scaleLineup();
    lab.draw();
    const enemies = lab.state().enemies;
    const original = JSON.stringify(lab.authority());
    const footprint = enemies.map(enemy => lab.radius(enemy));
    const inspect = () => lab.batches().map(batch => {
      const { meshyModel, meshySection } = batch.geometry.userData;
      const matrix = batch.matrixWorld.clone();
      batch.getMatrixAt(0, matrix);
      return { kind: meshyModel, section: meshySection, count: batch.count,
        scale: Math.hypot(...matrix.elements.slice(0, 3)), material: batch.material.uuid };
    });
    const rest = inspect();
    const mesh = lab.sections();
    const [swift, wisp, brute] = enemies;
    const coordinates = enemy => lab.pose(enemy).map(({ x, z }) => [x, z]);
    const stations = { swift: coordinates(swift), wisp: coordinates(wisp), brute: coordinates(brute) };
    const asset = lab.asset('brute');
    lab.setScale('brute', 2.15);
    lab.draw();
    const resized = inspect().filter(batch => batch.kind === 'meshy-brute');
    for (const enemy of enemies) lab.model(enemy.kind, 'procedural');
    lab.draw();
    const procedural = lab.sections().filter(part => enemies.some(enemy => enemy.kind === part.kind));
    const sameAuthority = original === JSON.stringify(lab.authority()) &&
      enemies.every((enemy, index) => lab.radius(enemy) === footprint[index]);
    for (const enemy of enemies) lab.model(enemy.kind, 'meshy');
    lab.setScale('brute', 1.8);
    lab.draw();
    return { rest, mesh, resized, asset, stations, procedural, sameAuthority };
  });
  await screenshot(page, 'tactical-roster');
  await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    lab.focus(9, 7, 5.95);
    lab.draw();
  });
  await screenshot(page, 'roster-and-allies');
  for (const [kind, x] of [['swift', 9], ['wisp', 11], ['brute', 13]]) {
    await page.evaluate(x => {
      const lab = window.__ENEMY_VISUAL_LAB__;
      lab.focus(x, 7, 3.15);
      lab.draw();
    }, x);
    await screenshot(page, kind + '-close');
  }
  return result;
}

async function checkBruteMotion(page) {
  const march = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    window.__VEILWARDS_DEV__.setShadows(false);
    lab.prepare('turns', 3);
    const brute = lab.state().enemies.find(enemy => enemy.kind === 'brute');
    lab.focus(brute.x, brute.z, 4.4);
    lab.draw();
    const matrix = lab.batches()[0].matrixWorld.clone();
    let minBoot = Infinity, maxBoot = -Infinity, turnSamples = 0;
    let maxTravel = 0, previous, captureStep = 0;
    const start = brute.x;
    for (let i = 0; i < 96; i++) {
      lab.step(1 / 30, i % 5 === 0);
      if (i % 5) continue;
      const pose = lab.pose(brute)[0];
      maxTravel = Math.max(maxTravel, Math.abs(brute.x - start));
      if (previous && Math.abs(pose.yaw - previous.yaw) > .035 && pose.gaitPhase !== previous.gaitPhase) {
        turnSamples++;
        if (!captureStep && i > 10 && turnSamples >= 2) captureStep = i;
      }
      previous = pose;
      let lowest = Infinity;
      for (const batch of lab.batches()) {
        const { meshyModel, meshySection } = batch.geometry.userData;
        if (meshyModel !== 'meshy-brute' || !meshySection.endsWith('_leg')) continue;
        batch.getMatrixAt(0, matrix);
        const m = matrix.elements, p = batch.geometry.attributes.position;
        for (let j = 0; j < p.count; j++) lowest = Math.min(lowest,
          m[1] * p.getX(j) + m[5] * p.getY(j) + m[9] * p.getZ(j) + m[13] - pose.y);
      }
      minBoot = Math.min(minBoot, lowest);
      maxBoot = Math.max(maxBoot, lowest);
    }
    lab.prepare('turns', 3);
    const turning = lab.state().enemies.find(enemy => enemy.kind === 'brute');
    lab.draw();
    for (let i = 0; i <= captureStep; i++) lab.step(1 / 30, i % 5 === 0);
    lab.focus(turning.x, turning.z, 3.4);
    lab.draw();
    return { minBoot, maxBoot, turnSamples, maxTravel, captureStep };
  });
  await screenshot(page, 'brute-march-and-turn');
  const attack = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    lab.lineup();
    lab.invincible(true);
    const brute = lab.state().enemies.find(enemy => enemy.kind === 'brute');
    const [ally] = lab.state().squads;
    lab.state().enemies = [brute];
    lab.state().squads = [ally];
    ally.x = brute.x + .65;
    ally.z = brute.z + .48;
    ally.soldiers = 0;
    brute.attack = .35;
    const rotate = document.getElementById('cameraRotate');
    for (let i = 0; i < 7; i++) rotate.click();
    lab.focus(brute.x + .25, brute.z + .28, 3.3);
    lab.draw();
    const base = [brute.x, brute.z];
    const axis = section => {
      const batch = lab.batches().find(batch => batch.geometry.userData.meshySection === section);
      const matrix = batch.matrixWorld.clone();
      batch.getMatrixAt(0, matrix);
      return matrix.elements.slice(4, 7);
    };
    const armAngle = section => {
      const arm = axis(section), body = axis('body');
      const cosine = arm.reduce((sum, value, index) => sum + value * body[index], 0) /
        (Math.hypot(...arm) * Math.hypot(...body));
      return Math.acos(Math.max(-1, Math.min(1, cosine)));
    };
    let struck = false;
    for (let i = 0; i < 60; i++) {
      lab.step(1 / 60);
      if (brute.attackPulse > .20) {
        struck = true;
        for (let j = 0; j < 11; j++) lab.step(1 / 60);
        break;
      }
    }
    const { x, z } = lab.pose(brute)[0];
    return { struck, rightArm: armAngle('right_arm'), leftArm: armAngle('left_arm'),
      cosmeticLunge: Math.hypot(x, z), retaliationStationary: brute.x === base[0] && brute.z === base[1] && !brute.route.length };
  });
  await screenshot(page, 'brute-retaliation');
  const cleanup = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    const brute = lab.state().enemies[0];
    lab.hp(brute, 0);
    lab.draw();
    const falling = lab.checkStats().falling;
    for (let i = 0; i < 9; i++) lab.step(1 / 30, i === 8);
    return { falling };
  });
  await screenshot(page, 'brute-collapse');
  const cleared = await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    for (let i = 0; i < 19; i++) lab.step(1 / 30, i === 18);
    const afterCollapse = lab.checkStats();
    lab.clear();
    lab.draw();
    return { afterCollapse, reset: lab.checkStats() };
  });
  return { march, attack, cleanup, cleared };
}

async function main() {
  const bytes = fs.readFileSync(artifact);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync'],
  });
  const errors = [];
  try {
    await checkOffline(browser, bytes.toString('utf8'), errors);
    const page = await browser.newPage({ viewport: { width: 1600, height: 830 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url + '?enemyLabTest=1');
    await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
    assert.deepEqual(await (await page.request.get(url)).body(), bytes);
    const result = await captureLineup(page);
    const motion = await checkBruteMotion(page);
    fs.writeFileSync(path.join(out, 'verification.json'), JSON.stringify({
      htmlSha256: createHash('sha256').update(bytes).digest('hex'), offline: true, pageErrors: errors,
      ...result, ...motion,
    }, null, 2) + '\n');
    const expected = [['swift', 3, 454, 1.1], ['wisp', 2, 776, 1.5], ['brute', 1, 936, 1.8]];
    for (const [kind, count, triangles, scale] of expected) {
      const key = 'meshy-' + kind;
      const model = result.mesh.find(part => part.kind === key);
      assert.equal(model.triangles, triangles);
      assert.ok(model.accentOnlyRed && model.eye.circular);
      assert.deepEqual(model.equipment, kind === 'wisp' ? ['sword'] : []);
      const parts = result.rest.filter(batch => batch.kind === key);
      assert.equal(parts.length, 5);
      assert.ok(parts.every(batch => batch.count === count && Math.abs(batch.scale - .49955 * scale) < .00001));
    }
    assert.equal(new Set(result.rest.map(batch => batch.material)).size, 1);
    assert.equal(result.asset.sha256, '6d2c37613ade82f4c7ebcd504aa3e9989889115f4ece0f29af97ebb4c175edb3');
    assert.ok(result.resized.every(batch => Math.abs(batch.scale - .49955 * 2.15) < .00001));
    assert.ok(result.sameAuthority);
    const [[, front], , [, rear]] = result.stations.swift;
    assert.ok(front - rear > .48);
    assert.ok(result.stations.wisp[1][1] - result.stations.wisp[0][1] > .16);
    assert.ok(motion.march.turnSamples > 0 && motion.march.maxTravel > .5);
    assert.ok(motion.march.minBoot > -.02 && motion.march.maxBoot < .05);
    assert.ok(motion.attack.struck && motion.attack.retaliationStationary);
    assert.ok(motion.attack.rightArm > .5 && motion.attack.rightArm > motion.attack.leftArm * 1.5);
    assert.equal(motion.cleanup.falling, 1);
    for (const check of Object.values(motion.cleared)) {
      for (const key of ['enemies', 'falling', 'groups', 'batches', 'capacity']) assert.equal(check[key], 0);
    }
    assert.deepEqual(errors, []);
    console.log('Passed offline roster, independent selectors, fixed-scale batches, Brute march, retaliation, collapse and cleanup.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
