const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const baseline = process.argv[2] || 'http://127.0.0.1:3000/meshy03/';
const aligned = process.argv[3] || 'http://127.0.0.1:3000/anim01/';
const out = process.argv[4] || 'test-results/enemy-animation';
const artifact = process.env.ENEMY_VISUAL_HTML || path.join(__dirname, '../dist/Veilwards_EN-VIS-01-ANIM-01_Solo.html');
const makeFrames = process.argv.includes('--video');
const fixtures = [
  ['parallel-march', 36],
  ['turns', 52],
  ['combat-and-recovery', 108],
  ['terrain', 58],
  ['casualties', 20],
];

async function prepare(page, name) {
  await page.evaluate(name => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    const dev = window.__VEILWARDS_DEV__;
    dev.setShadows(false);
    lab.lineup();
    if (name === 'parallel-march' || name === 'turns') {
      const hero = lab.state().squads[0];
      lab.prepare('march', 3);
      const state = lab.state();
      if (name === 'parallel-march') {
        hero.x = 9;
        hero.z = 7.7;
        hero.heading = hero.bodyHeading = hero.turnTo = Math.PI / 2;
        hero.route = [{ x: 15, z: 7.7 }];
        state.squads = [hero];
      }
      state.enemies.forEach((e, index) => {
        e.x = 9 + index * .28;
        e.z = 3.7 + index * 1.45;
        e.heading = e.turnTo = Math.PI / 2;
        e.route = [{ x: 15, z: e.z }];
        e.trainingPatrol = { start: { x: 9, z: e.z }, end: { x: 15, z: e.z }, toEnd: true };
      });
      lab.focus(11.2, 5.7, name === 'turns' ? 6.6 : 6.2);
    } else if (name === 'combat-and-recovery') {
      const state = lab.state();
      const hero = state.squads[0];
      state.squads = [hero];
      state.trainingEnemyAttacks = true;
      document.getElementById('enemyLabAggressive').checked = true;
      hero.x = 11;
      hero.z = 7;
      hero.heading = hero.bodyHeading = -Math.PI / 2;
      state.enemies.forEach((e, index) => {
        e.x = 7.55 + index * .53;
        e.z = 5.8 + index * 1.25;
        e.attack = .39;
        e.heading = e.turnTo = Math.PI / 2;
      });
      lab.invincible(true);
      lab.focus(9.85, 7.05, 6.1);
    } else if (name === 'terrain') {
      lab.prepare('elevation', 3);
      lab.invincible(true);
      lab.focus(9, 5.7, 6.5);
    } else {
      lab.scaleLineup();
      lab.focus(11, 7, 4.6);
    }
    for (const enemy of lab.state().enemies) enemy.attack = .39;
    lab.draw();
  }, name);
}

async function advance(page, name, frame) {
  return page.evaluate(({ name, frame }) => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    const state = lab.state();
    const enemies = state.enemies;
    if (name === 'turns' && [13, 26, 39].includes(frame)) {
      for (const enemy of enemies) {
        const delta = frame === 26 ? -3 : 3;
        enemy.route = [{ x: enemy.x, z: enemy.z + delta }];
      }
    }
    if (name === 'combat-and-recovery' && frame === 42) {
      state.squads[0].route = [{ x: 10.6, z: 8.35 }];
    }
    if (name === 'combat-and-recovery' && frame === 74) {
      state.trainingEnemyAttacks = false;
      document.getElementById('enemyLabAggressive').checked = false;
      state.squads[0].route = [{ x: 14.5, z: 8 }];
      for (const enemy of enemies) {
        enemy.trainingPatrol = { start: { x: enemy.x - 4, z: enemy.z }, end: { x: enemy.x, z: enemy.z }, toEnd: false };
        enemy.route = [{ x: enemy.x - 4, z: enemy.z }];
      }
    }
    if (name === 'casualties' && frame === 5) {
      lab.hp(enemies[0], .55);
      lab.hp(enemies[1], .45);
      lab.hp(enemies[2], 0);
    }
    // Interleave identical authority steps with one render every five ticks.
    for (let i = 0; i < 5; i++) lab.step(1 / 60, i === 4);
    const profiles = Object.fromEntries(enemies.map(e => [e.kind, {
      authority: [e.x, e.z, e.heading, e.hp, e.attack, e.attackPulse, e.moveVelocity],
      members: (lab.pose(e) ?? []).map(m => ({
        slot: m.slot, station: m.stationSlot, x: e.x + m.x, y: m.y, z: e.z + m.z, visible: m.visible,
        yaw: m.yaw, phase: m.gaitPhase, gait: m.p, target: m.attackTarget, cueAt: m.attackAt,
        ground: lab.ground(e.x + m.x, e.z + m.z),
      })),
    }]));
    return { time: state.time, profiles, allied: lab.allyPose?.(state.squads[0]) ?? [],
      hitCount: lab.authority().ledger.filter(row => row[1] === 'enemy').length,
      stats: lab.checkStats() };
  }, { name, frame });
}

async function offlineCheck(browser, bytes) {
  const page = await browser.newPage({ offline: true, viewport: { width: 800, height: 480 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setContent(bytes.toString('utf8'));
    await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training().active &&
      window.__VEILWARDS_DEV__.rendererInstance.info.render.calls > 0);
    for (const kind of ['Swift', 'Wisp', 'Brute']) {
      assert.equal(await page.locator('#enemyLab' + kind + 'Model').inputValue(), 'meshy');
    }
    assert.equal(await page.locator('#enemyLabCount').textContent(), '3 enemies · 6 living models');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function checkClock(page) {
  return page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    function run(skip) {
      lab.prepare('turns', 3);
      lab.draw();
      const values = [];
      for (let i = 0; i < 84; i++) {
        lab.step(1 / 60, !skip || i % 7 === 6);
        if (i % 7 === 6) {
          values.push(lab.state().enemies.map(e => lab.pose(e).map(m => [
            m.stationSlot, m.x, m.y, m.z, m.yaw, m.gaitPhase, m.p,
          ])));
        }
      }
      return values;
    }
    return JSON.stringify(run(false)) === JSON.stringify(run(true));
  });
}

function verify(traces, clock) {
  assert.equal(clock, true);
  for (const [name] of fixtures) {
    const before = traces.baseline[name];
    const after = traces.aligned[name];
    assert.equal(before.authoritySha256, after.authoritySha256, name);
  }
  const march = traces.aligned['parallel-march'].frames;
  assert.ok(march.some(step => step.allied.some(m => m.gait > .35)));
  for (let slot = 0; slot < 3; slot++) {
    const samples = march.slice(4, 30).map(step => step.profiles.swift.members[slot]);
    assert.ok(samples.every(m => m.visible && m.gait > .30), 'march gait for Swift slot ' + slot);
    assert.ok(samples.at(-1).x - samples[0].x > 2, 'forward travel for Swift slot ' + slot);
  }
  const turns = traces.aligned.turns.frames;
  const stations = new Set(turns.map(step => step.profiles.swift.members.map(m => m.station).join(',')));
  assert.ok(stations.size >= 2, 'Swift remaps under substantial turns');
  for (const step of turns) assert.equal(new Set(step.profiles.swift.members.map(m => m.station)).size, 3);
  const combat = traces.aligned['combat-and-recovery'].frames;
  assert.ok(combat.slice(0, 74).some(step => step.profiles.swift.members.some(m => m.target !== null)));
  assert.ok(combat.slice(0, 74).some(step => new Set(step.profiles.swift.members.map(m => m.cueAt)).size === 3));
  assert.ok(combat.slice(77).some(step => step.profiles.swift.members.every(m => m.gait > .3)));
  for (const kind of ['swift', 'wisp', 'brute']) {
    assert.ok(combat.some(step => step.profiles[kind].authority[5] > 0), kind + ' strike');
  }
  const terrain = traces.aligned.terrain.frames;
  assert.ok(terrain.some(step => Object.values(step.profiles).some(e => e.members.some(m => m.y > .4))));
  assert.ok(terrain.some(step => Object.values(step.profiles).some(e => e.members.some(m => m.ground < .31))));
  const casualty = traces.aligned.casualties.frames;
  assert.ok(casualty.some(step => step.stats.falling === 3));
  assert.equal(casualty.at(-1).stats.falling, 0);
  assert.equal(casualty.at(-1).stats.enemies, 3);
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const bytes = fs.readFileSync(artifact);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync'],
  });
  try {
    const traces = {};
    const errors = [];
    let clock = false;
    for (const [variant, url] of Object.entries({ baseline, aligned })) {
      const page = await browser.newPage({ viewport: { width: 760, height: 430 } });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url + '?enemyLabTest=1');
      await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
      if (variant === 'aligned') {
        assert.deepEqual(await (await page.request.get(url)).body(), bytes);
        clock = await checkClock(page);
      }
      traces[variant] = {};
      for (const [name, length] of fixtures) {
        await prepare(page, name);
        const folder = path.join(out, 'frames', name, variant);
        if (makeFrames) fs.mkdirSync(folder, { recursive: true });
        const frames = [];
        for (let frame = 0; frame < length; frame++) {
          frames.push(await advance(page, name, frame));
          if (makeFrames) await page.screenshot({ path: path.join(folder, String(frame).padStart(3, '0') + '.jpg'),
            type: 'jpeg', quality: 82 });
        }
        const authority = await page.evaluate(() => window.__ENEMY_VISUAL_LAB__.authority());
        const authoritySha256 = createHash('sha256').update(JSON.stringify(authority)).digest('hex');
        traces[variant][name] = { authoritySha256, frames };
        console.log(variant, name, 'captured');
      }
      await page.close();
    }
    await offlineCheck(browser, bytes);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'verification.json'), JSON.stringify({
      htmlSha256: createHash('sha256').update(bytes).digest('hex'), offline: true, renderCadenceInvariant: clock, traces,
    }) + '\n');
    verify(traces, clock);
    console.log('Passed matched authority, Swift march, remapping, real strikes, recovery, terrain, casualties and offline boot.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
