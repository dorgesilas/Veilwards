const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const baseline = process.argv[2] || 'http://127.0.0.1:3000/anim01/';
const corrected = process.argv[3] || 'http://127.0.0.1:3000/anim01c01/';
const out = process.argv[4] || 'test-results/enemy-engagement';
const html = process.env.ENEMY_VISUAL_HTML || path.join(__dirname, '../dist/Veilwards_EN-VIS-01-ANIM-01-C01_Solo.html');
const capture = process.argv.includes('--video');
const kinds = ['swift', 'wisp', 'brute'];
const directions = [['N', 0, -1], ['NE', 1, -1], ['E', 1, 0], ['SE', 1, 1],
  ['S', 0, 1], ['SW', -1, 1], ['W', -1, 0], ['NW', -1, -1]];
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');

async function loadFixtures(page) {
  await page.evaluate(() => {
    const lab = window.__ENEMY_VISUAL_LAB__;
    const views = window.__VEILWARDS_DEV__;
    const dt = 1 / 60;
    views.setShadows(false);
    function duel(kind, x, z, immediate = false) {
      lab.lineup();
      const ally = lab.state().squads[0];
      lab.prepare('idle', 3);
      const state = lab.state();
      const enemy = state.enemies.find(e => e.kind === kind);
      state.squads = [ally];
      state.enemies = [enemy];
      state.trainingEnemyAttacks = true;
      document.getElementById('enemyLabAggressive').checked = true;
      ally.x = 18; ally.z = 10; ally.attack = 100;
      const span = immediate ? .88 : 2.8;
      const length = Math.hypot(x, z);
      enemy.x = ally.x + x * span / length; enemy.z = ally.z + z * span / length;
      enemy.attack = immediate ? 0 : .64;
      enemy.heading = enemy.turnTo = Math.atan2(-x, -z);
      lab.focus(18 + x * .8 / length, 10 + z * .8 / length, 3.7);
      lab.draw();
      return { state, enemy, ally };
    }
    function guard() {
      lab.lineup();
      const state = lab.state();
      const [ally, neutral] = state.squads;
      const [enemy] = state.enemies;
      state.enemies = [enemy];
      ally.x = enemy.x + .71; ally.z = enemy.z + .20; ally.attack = 100;
      neutral.x = enemy.x + .5; neutral.z = enemy.z - .22; neutral.heal = 100;
      enemy.attack = .18;
      lab.invincible(true);
      lab.focus(enemy.x + .22, enemy.z, 3.7);
      lab.draw();
      return { state, enemy, ally, neutral };
    }
    function step(count, renderEvery = 0) {
      for (let i = 0; i < count; i++) lab.step(dt, !!renderEvery && (i + 1) % renderEvery === 0);
    }
    function provoke({ ally }) {
      ally.attack = 0; ally.ordinaryBusyRemaining = 0;
      step(1);
      ally.attack = 100;
    }
    function angle(a, b) { return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); }
    function attackTimes(kind) {
      return lab.authority().ledger.filter(row => row[0] === 'attack' && row[1] === kind).map(row => row[2]);
    }
    function read(enemy, ally) {
      return lab.pose(enemy).filter(m => m.visible).map(m => {
        const x = enemy.x + m.x, z = enemy.z + m.z;
        return {
          id: m.slot, seat: m.stationSlot, x, y: m.y, z, gait: m.p, phase: m.gaitPhase,
          heading: m.yaw, facingError: angle(m.yaw, Math.atan2(ally.x - x, ally.z - z)),
          target: m.attackTarget, distance: Math.hypot(ally.x - x, ally.z - z),
          goalRange: Math.hypot(ally.x - enemy.x - m.goalX, ally.z - enemy.z - m.goalZ),
          goalHeight: lab.ground(enemy.x + m.goalX, enemy.z + m.goalZ),
          attackHeading: m.attackHeading ?? null, contactAt: Number.isFinite(m.contactAt) ? m.contactAt : null,
          load: m.cue?.load ?? 0, drive: m.cue?.drive ?? 0, follow: m.cue?.follow ?? 0,
        };
      });
    }
    function compass(kind, [name, x, z], immediate = false) {
      const { state, enemy, ally } = duel(kind, x, z, immediate);
      const strikes = [], trace = [];
      let lastAttack = enemy.attack, firstPreparation = null, approachPreparation = 0;
      for (let i = 0; i < 432; i++) {
        step(1);
        const poses = read(enemy, ally);
        const preparing = poses.some(m => m.load > .18);
        if (preparing && !strikes.length) {
          firstPreparation ??= state.time;
          if (enemy.moveVelocity > .09 && enemy.route.length) approachPreparation++;
        }
        if (enemy.attackPulse > 0 && enemy.attack > lastAttack) {
          const lead = poses.filter(p => p.contactAt !== null).sort((a, b) => a.contactAt - b.contactAt)[0];
          const heading = Math.atan2(ally.x - enemy.x, ally.z - enemy.z);
          const poseError = lead && lead.attackHeading !== null ?
            angle(lead.attackHeading, Math.atan2(ally.x - lead.x, ally.z - lead.z)) : null;
          strikes.push({
            time: state.time, range: Math.hypot(ally.x - enemy.x, ally.z - enemy.z),
            aimError: angle(heading, Math.atan2(enemy.strikeDir.x, enemy.strikeDir.z)),
            contactDelay: lead ? lead.contactAt - state.time : null, poseError, poses,
          });
        }
        lastAttack = enemy.attack;
        if (i % 6 === 5) trace.push({
          t: state.time, x: enemy.x, z: enemy.z, hp: ally.hp, move: enemy.moveVelocity,
          engaged: lab.occupation?.(enemy) ?? null, poses,
        });
      }
      const sustained = trace.filter(sample => sample.t > strikes[0]?.time + 1.1);
      return {
        name, kind, immediate, rate: enemy.rate, firstPreparation, approachPreparation, strikes, trace,
        stationaryRanges: sustained.at(-1)?.poses.map(p => p.distance) ?? [],
        stationaryYawError: Math.max(...sustained.flatMap(s => s.poses.map(p => p.facingError))),
        authority: lab.authority(),
      };
    }
    function retaliation() {
      const combat = guard();
      const { ally, neutral, enemy, state } = combat;
      const start = [enemy.x, enemy.z, ally.hp, enemy.hp];
      step(78);
      const neutralStrikes = attackTimes('enemy');
      provoke(combat);
      const provokedAt = state.time;
      const targets = [lab.pose(enemy)[0].attackTarget];
      let previousAttack = enemy.attack;
      for (let tick = 0; tick < 450; tick++) {
        step(1);
        if (enemy.attackPulse > 0 && enemy.attack > previousAttack) targets.push(lab.pose(enemy)[0].attackTarget);
        previousAttack = enemy.attack;
      }
      const sustained = attackTimes('enemy');
      const realAttacks = attackTimes('main');
      const rear = read(enemy, ally);
      const protectedHealth = ally.hp === start[2] && enemy.hp === start[3];
      const oldX = ally.x, oldZ = ally.z;
      ally.x += 2;
      step(90);
      const leavingCount = attackTimes('enemy').length;
      ally.x = oldX; ally.z = oldZ;
      step(90);
      const returningCount = attackTimes('enemy').length;
      provoke(combat);
      step(66);
      const reengagedCount = attackTimes('enemy').length;
      ally.hp = 0; ally.alive = false; ally.lifecycle = 'dbno'; ally.dbnoRemaining = 20;
      step(90);
      const defeatedCount = attackTimes('enemy').length;
      const guardedPosition = enemy.x === start[0] && enemy.z === start[1] && enemy.route.length === 0;
      document.getElementById('enemyLabResetCombat').click();
      ally.attack = 100; neutral.attack = 100; neutral.heal = 100;
      step(135);
      const resetStrikes = attackTimes('enemy');
      return { neutralStrikes, provokedAt, sustained, realAttacks, targets, attacker: ally.id, neutral: neutral.id,
        protectedHealth, leavingCount, returningCount, reengagedCount, defeatedCount, guardedPosition, resetStrikes,
        resetTime: state.time, rate: enemy.rate, rear };
    }
    function startRaised() {
      lab.prepare('elevation', 6);
      const s = lab.state();
      // Let the authored scenario issue its first orders, then place an
      // opponent across the lip and begin the measured approach.
      step(1);
      const hero = s.squads[0];
      hero.x = 9.5; hero.z = 5.45; hero.route = []; hero.moveVelocity = 0;
      const enemy = s.enemies.find(e => e.kind === 'swift');
      enemy.x = 7.20; enemy.z = 4.6; enemy.route = []; enemy.moveVelocity = 0;
      enemy.heading = enemy.turnTo = Math.atan2(hero.x - enemy.x, hero.z - enemy.z);
      enemy.turnProgress = 1; enemy.attack = .60;
      lab.invincible(true);
      lab.focus(9, 5.9, 6.5);
      lab.draw();
      return { s, enemy };
    }
    function raised(renderEvery = 0, total = 432) {
      const { s, enemy } = startRaised();
      const events = [];
      for (let i = 0; i < total; i++) {
        // Command a turn during the approach, then release the enemy to the
        // ordinary march controller during the final withdrawal.
        raisedOrders(i);
        lab.step(dt, renderEvery > 0 && (i + 1) % renderEvery === 0);
        if (i % 6 === 5) {
          const occupation = lab.occupation?.(enemy);
          const target = occupation?.target ?? null;
          const ally = s.squads.find(unit => unit.id === target) ?? s.squads[0];
          events.push({
            t: s.time, anchor: [enemy.x, enemy.z], enemies: s.enemies.filter(e => e.hp > 0).length,
            poses: read(enemy, ally), target, blocked: occupation?.blocked ?? null,
            roster: s.enemies.map(unit => ({
              id: unit.id, kind: unit.kind, anchor: [unit.x, unit.z],
              poses: read(unit, ally), occupation: lab.occupation?.(unit) ?? null,
            })),
            strikes: lab.authority().ledger.filter(row => row[0] === 'attack' && row[1] === 'enemy' && row[3] === enemy.id).length,
          });
        }
      }
      return { events, authority: lab.authority() };
    }
    function raisedOrders(tick) {
      const s = lab.state();
      if (tick === 50) s.squads[0].route = [{ x: 10.2, z: 7 }];
      if (tick === 310) {
        s.trainingEnemyAttacks = false;
        s.enemies.forEach((e, index) => {
          const from = { x: e.x, z: e.z };
          const to = { x: 11.6 + (index % 2) * .7, z: e.z };
          e.trainingPatrol = { start: from, end: to, toEnd: true };
          e.route = [to];
        });
      }
    }
    function captureScene(name, tick) {
      if (tick === 0) {
        if (name === 'guard') guard();
        else if (name === 'terrain') startRaised();
        else duel(name, 1, -1);
      }
      if (name === 'guard' && tick === 30) provoke({ ally: lab.state().squads[0] });
      if (name === 'terrain') raisedOrders(tick);
      step(5, 5);
    }
    window.engagementFixture = { compass, retaliation, raised, captureScene, duel, step, read };
  });
}

async function recordClips(page, side) {
  for (const [name, length] of [['swift', 41], ['wisp', 47], ['brute', 55], ['terrain', 87], ['guard', 108]]) {
    const folder = path.join(out, 'frames', name, side);
    fs.mkdirSync(folder, { recursive: true });
    for (let frame = 0; frame < length; frame++) {
      await page.evaluate(({ name, frame }) => window.engagementFixture.captureScene(name, frame * 5), { name, frame });
      await page.screenshot({ path: path.join(folder, String(frame).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 86 });
    }
    console.log(side, name, 'recorded');
  }
}

function verify(before, after) {
  for (let i = 0; i < after.compass.length; i++) {
    const a = before.compass[i], b = after.compass[i];
    const description = b.kind + ' ' + b.name;
    assert.equal(a.authority, b.authority, description + ' authoritative snapshots');
    assert.deepEqual(a.strikes.map(s => s.time), b.strikes.map(s => s.time), description + ' hit timing');
    assert.ok(b.strikes.length >= 4, description + ' sustained attacks');
    assert.ok(b.strikes.every(({ time }, index) => !index ||
      Math.abs(time - b.strikes[index - 1].time - b.rate) <= 1 / 60 + 1e-8), description + ' attack cadence');
    assert.ok(b.strikes.every(s => s.range < 1.1 && s.aimError < 1e-7), description + ' authoritative range and facing');
    assert.ok(b.strikes.every(s => s.contactDelay >= -1e-8 && s.contactDelay <= .085 && s.poseError < .12),
      description + ' cosmetic contact synchronized with real hit and aimed at the committed target');
    assert.ok(b.stationaryRanges.every(distance => distance < 1.02), description + ' occupied front');
    assert.ok(b.stationaryYawError < .14, description + ' sustained target facing');
    assert.ok(b.firstPreparation !== null && b.firstPreparation < b.strikes[0].time && b.approachPreparation > 0,
      description + ' first-hit preparation on approach');
    if (b.kind === 'swift') {
      assert.ok(b.strikes.slice(1).every(s => new Set(s.poses.map(p => p.contactAt)).size === 3),
        description + ' all Swift members strike with distinct cosmetic timing');
      assert.ok(a.stationaryRanges[2] - b.stationaryRanges[2] > .26, description + ' rear reaches an active combat seat');
    }
  }
  assert.equal(before.immediate.authority, after.immediate.authority);
  assert.equal(after.immediate.strikes[0].time, 1 / 60);
  assert.ok(after.immediate.strikes[0].contactDelay <= .085 && after.immediate.firstPreparation === null);
  assert.deepEqual(before.retaliation.neutralStrikes, []);
  assert.deepEqual(after.retaliation.neutralStrikes, []);
  assert.equal(after.retaliation.realAttacks.length, 1);
  assert.ok(before.retaliation.sustained.length < after.retaliation.sustained.length);
  const guard = after.retaliation, times = guard.sustained;
  assert.ok(times.at(-1) - guard.provokedAt > 6);
  assert.equal(guard.targets.length, times.length);
  assert.ok(guard.targets.every(id => id === guard.attacker));
  assert.ok(times.every((time, i) => !i || Math.abs(time - times[i - 1] - guard.rate) < 1 / 60 + 1e-8));
  assert.equal(guard.leavingCount, times.length);
  assert.equal(guard.returningCount, times.length);
  assert.ok(guard.reengagedCount > times.length);
  assert.equal(guard.defeatedCount, guard.reengagedCount);
  assert.equal(guard.guardedPosition && guard.protectedHealth, true);
  assert.deepEqual(guard.resetStrikes, []);
  assert.equal(after.renderCadenceInvariant, true);
  assert.equal(before.raised.authority, after.raised.authority);
  assert.ok(after.raised.events.some(f => f.poses.some(m => m.y > .4)));
  assert.ok(after.raised.events.some(f => f.enemies > 3 && f.target !== null && f.strikes > 0));
  assert.ok(after.raised.events.slice(-10).some(f => f.poses.length === 3 && f.poses.every(m => m.gait > .45)));
  assert.deepEqual(after.assets, before.assets);
}

async function offlineCheck(browser, bytes) {
  const page = await browser.newPage({ offline: true, viewport: { width: 820, height: 500 } });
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

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const bytes = fs.readFileSync(html);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync'],
  });
  const results = {};
  try {
    const errors = [];
    for (const [side, url] of Object.entries({ baseline, corrected })) {
      const page = await browser.newPage({ viewport: { width: 828, height: 480 } });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url + '?enemyLabTest=1');
      await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
      if (side === 'corrected') assert.deepEqual(await (await page.request.get(url)).body(), bytes);
      if (capture) await page.addStyleTag({ content: '#toast{visibility:hidden!important}' });
      await loadFixtures(page);
      const compass = [];
      for (const kind of kinds) {
        for (const direction of directions) {
          const result = await page.evaluate(({ kind, direction }) => window.engagementFixture.compass(kind, direction), { kind, direction });
          result.authority = digest(result.authority);
          compass.push(result);
          if (capture && side === 'corrected' && kind === 'swift') {
            const folder = path.join(out, 'compass');
            fs.mkdirSync(folder, { recursive: true });
            await page.evaluate(() => window.__ENEMY_VISUAL_LAB__.draw());
            await page.screenshot({ path: path.join(folder, direction[0] + '.png') });
          }
        }
        console.log(side, kind, 'compass checked');
      }
      const immediate = await page.evaluate(() => window.engagementFixture.compass('brute', ['NE', 1, -1], true));
      immediate.authority = digest(immediate.authority);
      const raised = await page.evaluate(() => window.engagementFixture.raised());
      raised.authority = digest(raised.authority);
      const retaliation = await page.evaluate(() => window.engagementFixture.retaliation());
      const assets = await page.evaluate(kinds => kinds.map(k => window.__ENEMY_VISUAL_LAB__.asset(k)), kinds);
      const renderCadenceInvariant = side === 'corrected' && await page.evaluate(() => {
        const fixture = window.engagementFixture;
        const full = fixture.raised(1, 244), sparse = fixture.raised(7, 244);
        return JSON.stringify(full) === JSON.stringify(sparse);
      });
      results[side] = { compass, immediate, retaliation, raised, assets, renderCadenceInvariant };
      if (capture) await recordClips(page, side);
      await page.close();
    }
    await offlineCheck(browser, bytes);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'verification.json'), JSON.stringify({
      htmlSha256: createHash('sha256').update(bytes).digest('hex'),
      offline: true, ...results,
    }) + '\n');
    verify(results.baseline, results.corrected);
    console.log('Passed 24 matched compass cases, anticipation, Swift stations, guard persistence, render cadence and offline boot.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
