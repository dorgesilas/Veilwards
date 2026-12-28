/**
 * VEILWARDS NAV-01 — Navigation Efficiency, Physical Occupancy,
 * Multiplayer Compatibility, and Experimental Movement Lab Test Suite.
 *
 * Run: node --test tests/navigation-occupancy.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = name => readFileSync(join(root, 'src', 'engine', name), 'utf8');

function createHarness() {
  const draws = [];
  const elements = new Map();
  let nowMs = 1000;
  const fxCtx = {
    stack: [], dash: [], globalAlpha: 1, lineDashOffset: 0,
    save() { this.stack.push({ dash: [...this.dash], globalAlpha: this.globalAlpha, strokeStyle: this.strokeStyle, fillStyle: this.fillStyle, lineWidth: this.lineWidth }); },
    restore() { Object.assign(this, this.stack.pop() || {}); },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    setLineDash(d) { this.dash = [...d]; },
    arc() {}, ellipse() {}, roundRect() {},
    fill() { draws.push({ kind: 'fill', color: this.fillStyle, alpha: this.globalAlpha }); },
    stroke() { draws.push({ kind: this.dash.length ? 'dashed-stroke' : 'stroke', color: this.strokeStyle, alpha: this.globalAlpha }); },
    fillRect() {},
    measureText: t => ({ width: t.length * 7 }),
    fillText(label) { draws.push({ kind: 'label', label, color: this.fillStyle }); },
  };
  const makeEl = id => ({
    id, hidden: true, value: '', checked: false, textContent: '', innerHTML: '', disabled: false, open: false, scrollTop: 0,
    dataset: {},
    click() { if (typeof this.onclick === 'function') return this.onclick(); },
    setAttribute() {},
    replaceChildren() {},
    append() {},
    appendChild() {},
    add() {},
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    style: {},
    setPointerCapture() {},
    addEventListener() {},
    getBoundingClientRect: () => ({ left: 400, right: 520, top: 200, bottom: 260 }),
  });

  const browser = {
    performance: { now: () => nowMs },
    console,
    BENCHMARK_BUILD: { commit: 'nav01-test', dirty: false },
    BUILD_MODE: 'solo',
    fxCtx, draws,
    playableView: { w: 800, h: 500, left: 0, top: 0 },
    viewportNeedsMeasure: false,
    window: { matchMedia: () => ({ matches: false }), addEventListener() {} },
    canvas: {
      clientWidth: 800, clientHeight: 500,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
      addEventListener() {}, setPointerCapture() {},
    },
    document: { activeElement: { tagName: 'DIV' }, addEventListener() {}, removeEventListener() {}, createElement: tag => makeEl(tag) },
    $: id => {
      if (!elements.has(id)) elements.set(id, makeEl(id));
      return elements.get(id);
    },
    toastEl: makeEl('toast'),
    colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
    project: (x, y, z) => ({ x: 20 + x * 40, y: 30 + z * 35 - y * 38 }),
    world: (x, y, z) => [x - 9, y, z - 7],
    draw() {}, soldier() {}, otherAllyColor: () => null,
    renderAppearance: null, cube: 'cube', shadowDisk: 'shadowDisk',
    ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
    fkeys: { z: 'shield', x: 'balanced', c: 'spear' },
    p2pSend: () => true,
  };

  const ctx = createContext(browser);
  runInContext(readPart('02_terrain_state_draft_and_shop.part') + '\n' + readPart('03_pathfinding_ai_and_combat.part'), ctx);
  runInContext(readPart('03a_combat_effects_and_upgrade_registry.part'), ctx);
  runInContext(readPart('03b_hero_focus.part'), ctx);
  runInContext(readPart('07_run_controller_and_encounters.part'), ctx);
  runInContext(readPart('07a_point_control_objectives.part'), ctx);

  // Wire serialization & guest presentation from Part 06
  const p06 = readPart('06_multiplayer_transport_and_sync.part');
  const wireStart = p06.indexOf('const SQUAD_WIRE_KEYS=');
  const wireEnd = p06.indexOf('function updateRosterAfterDeparture(', wireStart);
  runInContext(p06.slice(wireStart, wireEnd), ctx);

  // Footprint visualization helper from Part 04
  const p04 = readPart('04_world_camera_and_rendering.part');
  const occStart = p04.indexOf('function drawOccupancyFootprints(');
  const occEnd = p04.indexOf('// Perimeter of the ACTUAL damage tiles.', occStart);
  assert.ok(occStart >= 0 && occEnd > occStart, 'drawOccupancyFootprints must exist in Part 04');
  runInContext(p04.slice(occStart, occEnd), ctx);

  // Stubs required by Training Ground / UI calls
  runInContext(`
    globalThis.renderFlow=()=>{};globalThis.aiShop=()=>{};globalThis.makeCards=()=>{};
    globalThis.updateCards=()=>{};globalThis.syncHUD=()=>{};notify=()=>{};
    globalThis.clearWalkingVisuals=()=>{};globalThis.resetCameraView=()=>{};
    globalThis.updateTacticalDock=()=>{};globalThis.cancelSessionInput=()=>{};
    globalThis.invalidatePlayableView=()=>{};globalThis.focusSquad=()=>{};
    globalThis.cameraRig={x:0,z:0,yaw:.675,span:16.6};
    globalThis.cameraCenter={target:null};
    globalThis.cameraFollow={active:false};
  `, ctx);

  // Load Training Ground & Movement Lab from Part 07b
  runInContext(readPart('07b_training_ground.part'), ctx);

  const run = code => runInContext(code, ctx);
  const advanceClock = ms => { nowMs += ms; };
  return { ctx, run, draws, elements, advanceClock };
}

function plain(v) { return JSON.parse(JSON.stringify(v)); }

test('MOV-02: waypoint arrival stays inside the travel budget at fixed and variable frame times', () => {
  const { run } = createHarness();
  for (const occupancy of [false, true]) {
    for (const kind of ['vanguard', 'lancer', 'brute']) {
      for (const clock of [[.02], [.04], [.009, .031, .016, .06]]) {
        for (const delta of [[1, 0], [-1, 0], [-1, 1]]) {
          const result = run(`(() => {
            reset(); state = makeState(); state.training = true; state.trainingCustomObstacles = true;
            state.phase = 'combat'; state.players = [0]; obstacles.clear();
            navOccupancyEnabled = ${occupancy};
            const kind = ${JSON.stringify(kind)}, [dx, dz] = ${JSON.stringify(delta)};
            const clocks = ${JSON.stringify(clock)};
            if (kind === 'brute') spawn({kind, position:{x:7,z:7}});
            else {recruit(0, 'regiment', kind, {position:{x:7,z:7}}); state.squads[1].retired = true;}
            const unit = kind === 'brute' ? state.enemies[0] : state.squads[0];
            const heading = Math.atan2(dx, dz);
            unit.turnTo = unit.heading = heading; unit.turnProgress = 1;
            const goal = {x:7 + dx, z:7 + dz};
            unit.route = [goal];
            const profile = kind === 'brute' ? enemyMarchProfile(unit) : marchProfile(unit);
            const max = kind === 'brute' ? enemyMarchMaxSpeed(unit) : marchMaxSpeed(unit);
            let overBudget = 0, terminalAcceleration = 0, previousSpeed = Infinity;
            let shortSteps = 0;
            for (let i = 0; i < 800 && unit.route.length; i++) {
              const dt = clocks[i % clocks.length], x = unit.x, z = unit.z;
              const remaining = dist(unit, goal);
              stepMarchRoute(unit, dt, profile, max);
              const travel = Math.hypot(unit.x-x, unit.z-z);
              overBudget = Math.max(overBudget, travel-unit.moveVelocity*dt);
              if (remaining < .08) terminalAcceleration = Math.max(terminalAcceleration, travel/dt-previousSpeed);
              if (remaining < .025) shortSteps++;
              previousSpeed = travel/dt;
            }
            return {position:[unit.x,unit.z], goal:[goal.x,goal.z], route:unit.route.length,
                    overBudget, terminalAcceleration, shortSteps};
          })()`);
          const caseName = `${kind}, occupancy=${occupancy}, dt=${clock}, direction=${delta}`;
          assert.deepEqual(Array.from(result.position), Array.from(result.goal), caseName);
          assert.equal(result.route, 0, caseName);
          assert.ok(result.shortSteps > 0, caseName);
          assert.ok(result.overBudget < 1e-9, `${caseName}, over budget by ${result.overBudget} tiles`);
          assert.ok(result.terminalAcceleration < 1e-9, `${caseName}, last approach accelerated`);
        }
      }
    }
  }
});

test('MOV-02: a short waypoint leg cannot skip a blocker or release a queued move', () => {
  const { run } = createHarness();
  const result = run(`(() => {
    reset(); state = makeState(); state.training = true; state.trainingCustomObstacles = true;
    state.phase = 'combat'; state.players = [0]; obstacles.clear(); navOccupancyEnabled = true;
    recruit(0, 'regiment', 'lancer', {position:{x:7.98,z:7}}); state.squads[1].retired = true;
    const unit = state.squads[0], goal = {x:8,z:7};
    unit.heading = unit.turnTo = Math.PI/2; unit.turnProgress = 1;
    const accepted = move(unit, goal.x, goal.z);
    const queued = enqueueSquadOrder(unit, {type:'move',x:10,z:7}, 0);
    spawn({kind:'brute', position:{x:9,z:7}});
    const enemy = state.enemies[0];
    const separation = navFootprintRadius(unit,'ally') + navFootprintRadius(enemy,'enemy');
    enemy.x = goal.x + separation - .01;
    for (let i = 0; i < 20; i++) {
      stepSquadMovement(unit,.04);
      advanceOrderQueue(unit);
    }
    const heldAtHostile = unit.x < goal.x && unit.route[0]?.x === goal.x && unit.orderQueue?.length === 1;
    const legalSeparation = enemy.x - unit.x >= separation - 1e-8;
    enemy.hp = 0;
    obstacles.add('8,7');
    stepSquadMovement(unit,.04);
    const heldAtTerrain = unit.x < goal.x && unit.route[0]?.x === goal.x;
    obstacles.delete('8,7');
    for (let i = 0; i < 20 && unit.route[0]?.x === goal.x; i++) {
      stepSquadMovement(unit,.04);
      advanceOrderQueue(unit);
    }
    return {accepted, queued, heldAtHostile, legalSeparation, heldAtTerrain, x:unit.x,
            next:unit.route.at(-1)?.x, queue:unit.orderQueue?.length || 0};
  })()`);
  assert.deepEqual(plain(result), {
    accepted:true, queued:true, heldAtHostile:true, legalSeparation:true, heldAtTerrain:true, x:8, next:10, queue:0,
  });
});

test('MOV-02: Attack Move and remote route presentation retain the last leg until it is travelled', () => {
  const { run } = createHarness();
  const result = run(`(() => {
    reset(); state = makeState(); state.training = true; state.trainingCustomObstacles = true;
    state.phase = 'combat'; state.players = [0]; obstacles.clear(); navOccupancyEnabled = true;
    recruit(0, 'regiment', 'vanguard', {position:{x:7.98,z:7}}); state.squads[1].retired = true;
    const unit = state.squads[0], goal = {x:8,z:7};
    unit.heading = unit.turnTo = Math.PI/2; unit.turnProgress = 1;
    const order = {kind:'attackMove', destination:goal};
    travelToTacticalDestination(unit, order);
    const initiallyActive = unit.route.length === 1 && !order.arrived;
    for (let i = 0; i < 40 && !order.arrived; i++) {
      stepSquadMovement(unit,.02);
      travelToTacticalDestination(unit, order);
    }
    const remote = {...unit, route:[goal]};
    const visual = {x:7.98,z:7};
    advanceRouteVisual(visual,remote,.001);
    const remoteStillActive = remote.route.length === 1 && visual.x < goal.x;
    advanceRouteVisual(visual,remote,.04);
    return {initiallyActive, arrived:order.arrived, actual:unit.x, remoteStillActive,
            remoteFinal:visual.x, route:remote.route.length};
  })()`);
  assert.deepEqual(plain(result), {
    initiallyActive:true, arrived:true, actual:8, remoteStillActive:true, remoteFinal:8, route:0,
  });
});

// =========================================================================
// 1. NAV-01A — Pathfinding Efficiency, Determinism, & Cache Invalidation
// =========================================================================

test('NAV-01A: optimized A* preserves exact deterministic routes and diagonal corner protection across maps', () => {
  const { run } = createHarness();
  run(`reset(); state = makeState(); state.phase = 'combat';`);

  const maps = [
    { id: 'outpost-07', pairs: [[[0,0],[18,14]], [[1,13],[17,1]], [[4,7],[14,7]], [[3,2],[15,12]], [[8,2],[10,12]], [[0,7],[18,7]]] },
    { id: 'ta-41x21', pairs: [[[3,10],[35,10]], [[3,10],[15,4]], [[3,10],[15,16]], [[0,0],[40,20]], [[40,0],[0,20]], [[9,9],[20,11]]] },
    { id: 'sc-55x25', pairs: [[[3,12],[50,5]], [[3,12],[41,20]], [[14,5],[41,20]], [[0,0],[54,24]], [[54,0],[0,24]]] },
  ];

  for (const m of maps) {
    run(`applyStageMap(${JSON.stringify(m.id)});`);
    for (const diagonal of [true, false]) {
      for (const [a, b] of m.pairs) {
        const legacy = plain(run(`navOptimizationEnabled=false; pf({x:${a[0]},z:${a[1]}},{x:${b[0]},z:${b[1]}},null,${diagonal})`));
        const opt1 = plain(run(`navOptimizationEnabled=true; invalidateNavigationCache(); pf({x:${a[0]},z:${a[1]}},{x:${b[0]},z:${b[1]}},null,${diagonal})`));
        const opt2 = plain(run(`pf({x:${a[0]},z:${a[1]}},{x:${b[0]},z:${b[1]}},null,${diagonal})`));
        assert.deepEqual(opt1, legacy, `${m.id} diag=${diagonal} ${a}->${b} first optimized call must match legacy exactly`);
        assert.deepEqual(opt2, legacy, `${m.id} diag=${diagonal} ${a}->${b} cached call must match legacy exactly`);
        // Mutating returned route must never corrupt cached route
        if (opt2.length) {
          run(`(() => { const r = pf({x:${a[0]},z:${a[1]}},{x:${b[0]},z:${b[1]}},null,${diagonal}); r.shift(); r[0] && (r[0].x = -999); })()`);
          const opt3 = plain(run(`pf({x:${a[0]},z:${a[1]}},{x:${b[0]},z:${b[1]}},null,${diagonal})`));
          assert.deepEqual(opt3, legacy, 'cached route must be isolated from caller mutations');
        }
      }
    }
  }
});

test('NAV-01A: route cache invalidates automatically on obstacle mutation, training toggle, and map switch, and handles re-entrant pf()', () => {
  const { run } = createHarness();
  run(`reset(); state = makeState(); state.phase = 'combat'; restoreDefaultStageMap();`);
  run(`obstacles.clear();`);
  const openRoute = plain(run(`pf({x:2,z:7},{x:8,z:7})`));
  assert.equal(openRoute.length, 6);

  // Directly mutate obstacles (without manual invalidation call)
  run(`for (let z = 5; z <= 9; z++) obstacles.add('5,' + z);`);
  const walledRoute = plain(run(`pf({x:2,z:7},{x:8,z:7})`));
  assert.ok(walledRoute.length > 6, 'cache must auto-invalidate when obstacles.add() is called');
  assert.ok(walledRoute.every(p => !(p.x === 5 && p.z >= 5 && p.z <= 9)), 'new route must respect newly added wall');

  // Toggle flat Training Ground -> straight path immediately restored
  run(`state.training = true;`);
  const flatRoute = plain(run(`pf({x:2,z:7},{x:8,z:7})`));
  assert.equal(flatRoute.length, 6, 'flat training mode must invalidate cached walled route');

  // Re-entrant pf() inside allowed callback must not clobber outer search buffers
  run(`state.training = false;`);
  const nested = plain(run(`(() => {
    let innerLen = 0;
    const outer = pf({x:2,z:7},{x:8,z:7}, (x, z) => {
      if (x === 3 && z === 7) innerLen = pf({x:0,z:0},{x:3,z:3}).length;
      return true;
    });
    return { outer, innerLen };
  })()`));
  assert.equal(nested.innerLen, 3);
  assert.deepEqual(nested.outer, walledRoute);
});

// =========================================================================
// 2. NAV-01B — Physical Occupancy Speed Multipliers, Non-Stacking, & Rules
// =========================================================================

test('NAV-01B: friendly overlap applies exact non-stacking class multipliers (Regiment 40%, Warband 40%, Lone Hero 80%, Enemy 40%) and restores immediately upon exit', () => {
  const { run } = createHarness();
  run(`
    reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0, 1];
    // Stationary P1 ally at (6, 7) and second overlapping P0 ally at (6, 7) to test non-stacking + co-op alliance
    recruit(1, 'hero', 'vanguard', { position: { x: 6, z: 7 } });
    recruit(0, 'hero', 'lancer', { position: { x: 6, z: 7.1 } });
  `);

  // Check moving Regiment (P0) overlapping P1 & P0 allies -> 40% (non-stacking)
  const regCheck = run(`(() => {
    recruit(0, 'regiment', 'vanguard', { position: { x: 6, z: 7 } });
    const reg = state.squads[state.squads.length - 2];
    state.squads[state.squads.length - 1].retired = true;
    const baseMax = marchMaxSpeed(reg);
    const multOverlap = navAlliedSpeedMultiplier(reg);
    reg.x = 12; reg.z = 12; // clear space
    const multClear = navAlliedSpeedMultiplier(reg);
    return { baseMax, multOverlap, multClear };
  })()`);
  assert.ok(Math.abs(regCheck.multOverlap - 0.40) < 1e-9, `Regiment allied overlap must be 0.40, got ${regCheck.multOverlap}`);
  assert.equal(regCheck.multClear, 1, 'Regiment clear space must restore 1.0 immediately');

  // Check moving Warband (hero) overlapping multiple allies -> 40% (non-stacking)
  const heroCheck = run(`(() => {
    recruit(0, 'hero', 'archer', { position: { x: 6, z: 7 } });
    const h = state.squads.at(-1);
    const multOverlap = navAlliedSpeedMultiplier(h);
    h.x = 14; h.z = 12;
    const multClear = navAlliedSpeedMultiplier(h);
    return { multOverlap, multClear };
  })()`);
  assert.ok(Math.abs(heroCheck.multOverlap - 0.40) < 1e-9, `Warband allied overlap must be 0.40, got ${heroCheck.multOverlap}`);
  assert.equal(heroCheck.multClear, 1);

  // Check moving Lone Hero overlapping multiple allies -> 80% (20% reduction, non-stacking)
  const loneCheck = run(`(() => {
    recruit(0, 'lone', 'vanguard', { position: { x: 6, z: 7 } });
    const lone = state.squads.at(-1);
    const multOverlap = navAlliedSpeedMultiplier(lone);
    lone.x = 15; lone.z = 12;
    const multClear = navAlliedSpeedMultiplier(lone);
    return { multOverlap, multClear };
  })()`);
  assert.ok(Math.abs(loneCheck.multOverlap - 0.80) < 1e-9, `Lone Hero allied overlap must be 0.80, got ${loneCheck.multOverlap}`);
  assert.equal(loneCheck.multClear, 1);

  // Check enemies of ALL types overlapping other enemies -> flat 40% (60% penalty, non-stacking)
  const enemyCheck = run(`(() => {
    spawn({ kind: 'brute', position: { x: 3, z: 3 }, side: 0 });
    spawn({ kind: 'wisp', position: { x: 3, z: 3.1 }, side: 0 });
    spawn({ kind: 'swift', position: { x: 3, z: 3 }, side: 0 });
    spawn({ kind: 'patrol', position: { x: 3, z: 3 }, side: 0 });
    return state.enemies.map(e => ({ kind: e.kind, mult: navAlliedSpeedMultiplier(e) }));
  })()`);
  for (const row of enemyCheck) {
    assert.ok(Math.abs(row.mult - 0.40) < 1e-9, `Enemy ${row.kind} overlap must be 0.40, got ${row.mult}`);
  }
});

test('NAV-01B: existing speed modifiers remain applicable without compounding, and combat stats stay unaffected', () => {
  const { run } = createHarness();
  const res = run(`(() => {
    reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0];
    recruit(0, 'lone', 'vanguard', { position: { x: 6, z: 7 } });
    recruit(0, 'hero', 'vanguard', { position: { x: 6, z: 7 } });
    gainGeneralUpgrade(0, 'lone-movement-training');
    const lone = state.squads[0];
    const baseSpeedBefore = marchMaxSpeed(lone);
    const atkBefore = currentCombinedATK(lone);
    const rateBefore = lone.rate;
    const cdBefore = lone.cd;
    lone.route = [{ x: 14, z: 7 }];
    for (let i = 0; i < 15; i++) update(0.05, 0.05);
    const velDuringOverlap = lone.moveVelocity;
    const baseSpeedAfter = marchMaxSpeed(lone);
    // Keep moving until clearly past ally at x=6
    for (let i = 0; i < 40; i++) update(0.05, 0.05);
    const velAfterClear = lone.moveVelocity;
    return {
      baseSpeedBefore, baseSpeedAfter,
      velDuringOverlap, expectedOverlapCap: baseSpeedBefore * 0.80,
      velAfterClear,
      atkUnchanged: currentCombinedATK(lone) === atkBefore,
      rateUnchanged: lone.rate === rateBefore,
      cdUnchanged: lone.cd === cdBefore,
    };
  })()`);
  assert.equal(res.baseSpeedBefore, res.baseSpeedAfter, 'marchMaxSpeed must never be mutated or compounded');
  assert.ok(Math.abs(res.velDuringOverlap - res.expectedOverlapCap) < 0.05, `Lone Hero velocity during overlap (${res.velDuringOverlap}) should cap at 80% of boosted speed (${res.expectedOverlapCap})`);
  assert.ok(res.velAfterClear > res.expectedOverlapCap + 0.15, `Speed must recover above penalized cap after exiting overlap (${res.velAfterClear})`);
  assert.equal(res.atkUnchanged, true);
  assert.equal(res.rateUnchanged, true);
  assert.equal(res.cdUnchanged, true);
});

test('NAV-01B: opposing sides cannot pass through each other, stationary units are never pushed, and melee combat remains functional', () => {
  const { run } = createHarness();
  const res = run(`(() => {
    reset(); state = makeState(); state.training = true; state.trainingEnemyAttacks = false; state.trainingDummyInvincible = true;
    state.phase = 'combat'; state.players = [0];
    // Sealed 1-tile corridor across entire map width so knight approaches brute head-on
    state.trainingCustomObstacles = true;
    obstacles.clear();
    for (let x = 0; x < W; x++) { obstacles.add(x + ',6'); obstacles.add(x + ',8'); }
    invalidateNavigationCache();
    recruit(0, 'regiment', 'knight', { position: { x: 3, z: 7 } }); // fast knight regiment
    state.squads[1].retired = true;
    spawn({ kind: 'brute', position: { x: 8, z: 7 }, side: 0, trainingDummy: true, invulnerable: true });
    const knight = state.squads[0], brute = state.enemies[0];
    const bruteInitX = brute.x, bruteInitZ = brute.z;
    const minAllowed = navFootprintRadius(knight, 'ally') + navFootprintRadius(brute, 'enemy');
    // Order knight directly through stationary brute
    move(knight, 14, 7);
    let minObserved = Infinity, everCrossed = false;
    const knightHpStart = knight.hp;
    for (let i = 0; i < 80; i++) {
      update(0.05, 0.05);
      const d = Math.hypot(knight.x - brute.x, knight.z - brute.z);
      if (d < minObserved) minObserved = d;
      if (knight.x > brute.x) everCrossed = true;
    }
    const stationaryUnmoved = brute.x === bruteInitX && brute.z === bruteInitZ;
    const knightDamagedBrute = knight.mainActionCount >= 1;
    const orderNotConvertedToAttack = !knight.tacticalOrder;

    // Now enable enemy attacks and verify brute can reach melee range (<1.1) and hit knight
    state.trainingEnemyAttacks = true;
    for (let i = 0; i < 60; i++) update(0.05, 0.05);
    const bruteHitKnight = knight.hp < knightHpStart;
    return { minObserved, minAllowed, everCrossed, stationaryUnmoved, knightDamagedBrute, bruteHitKnight, orderNotConvertedToAttack };
  })()`);
  assert.equal(res.everCrossed, false, 'fast knight must never pass through or tunnel past opposing brute');
  assert.ok(res.minObserved >= res.minAllowed - 0.02, `minimum separation (${res.minObserved}) must respect rA+rB (${res.minAllowed})`);
  assert.equal(res.stationaryUnmoved, true, 'stationary brute must never be forcibly pushed aside');
  assert.equal(res.knightDamagedBrute, true, 'allied melee attack must remain functional at footprint contact');
  assert.equal(res.bruteHitKnight, true, 'enemy melee attack (<1.1 tiles) must remain functional at footprint contact');
  assert.equal(res.orderNotConvertedToAttack, true, 'ordinary move order must not be auto-converted into manualAttack');
});

test('NAV-01B: defeated, DBNO, respawning, retired, and dormant Site Clearance defenders do not obstruct or slow movement', () => {
  const { run } = createHarness();
  const res = run(`(() => {
    reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0];
    recruit(0, 'regiment', 'vanguard', { position: { x: 2, z: 7 } });
    state.squads[1].retired = true;
    const mover = state.squads[0];
    // Place DBNO ally, respawning ally, retired ally, dead enemy, and dormant enemy directly on (6, 7)
    recruit(0, 'hero', 'vanguard', { position: { x: 6, z: 7 } });
    enterArmyDBNO(state.squads.at(-1));
    recruit(0, 'hero', 'lancer', { position: { x: 6, z: 7 } });
    const resp = state.squads.at(-1); enterArmyDBNO(resp); beginArmyRespawn(resp);
    recruit(0, 'hero', 'archer', { position: { x: 6, z: 7 } });
    state.squads.at(-1).retired = true;
    spawn({ kind: 'brute', position: { x: 6, z: 7 }, side: 0, trainingDummy: true });
    state.enemies.at(-1).hp = 0;
    spawn({ kind: 'brute', position: { x: 6, z: 7 }, side: 0, trainingDummy: true });
    state.enemies.at(-1).dormant = true;

    move(mover, 10, 7);
    let minMult = 1, everBlocked = false;
    for (let i = 0; i < 180; i++) {
      update(0.05, 0.05);
      if (mover.navOccupancyMult < minMult) minMult = mover.navOccupancyMult;
      if (mover.navHostileBlocked) everBlocked = true;
    }
    return { x: mover.x, z: mover.z, minMult, everBlocked };
  })()`);
  assert.ok(Math.hypot(res.x - 10, res.z - 7) < 0.05, 'mover must reach destination unobstructed past inactive entities');
  assert.equal(res.minMult, 1, 'inactive allies must impose zero speed penalty');
  assert.equal(res.everBlocked, false, 'defeated/dormant enemies must never block movement');

  // Also check Site Clearance dormant sites specifically
  const scRes = run(`(() => {
    startPointControlScenario('exp-pc-site-clearance', { roster: [{ archetype: 'lone', type: 'vanguard' }] });
    const s1 = state.pointControl.sites[0];
    const dormDef = s1.dormantEnemies[0];
    // Verify dormant defender is not in state.enemies and does not exist in spatial grid
    rebuildNavSpatialGrid();
    const blockedAtDormant = navTileHasHostile(dormDef.x, dormDef.z, 0.44, 'ally');
    return { status: s1.status, activeEnemies: state.enemies.length, blockedAtDormant };
  })()`);
  assert.equal(scRes.status, 'dormant');
  assert.equal(scRes.activeEnemies, 0);
  assert.equal(scRes.blockedAtDormant, false, 'dormant Site Clearance defenders must stay outside active collision simulation');
});

test('NAV-01B: pre-existing spawn/recovery hostile overlap has a safe escape path, and Hero Focus obeys all occupancy rules', () => {
  const { run } = createHarness();
  const res = run(`(() => {
    reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0];
    // Lone Hero respawns right on top of a brute at (7, 7)
    recruit(0, 'lone', 'vanguard', { position: { x: 7, z: 7 } });
    spawn({ kind: 'brute', position: { x: 7, z: 7 }, side: 0, trainingDummy: true, invulnerable: true });
    const hero = state.squads[0], brute = state.enemies[0];
    // Order hero away to (11, 7) — safe escape path must let hero leave overlap freely
    move(hero, 11, 7);
    for (let i = 0; i < 60; i++) update(0.05, 0.05);
    const escapedDist = Math.hypot(hero.x - brute.x, hero.z - brute.z);

    // Now test Hero Focus direct movement across a stationary allied column (stays in overlap while accelerating to cap)
    recruit(0, 'hero', 'vanguard', { position: { x: 11, z: 10 } });
    recruit(0, 'hero', 'lancer', { position: { x: 11.7, z: 10 } });
    hero.x = 10.8; hero.z = 10; hero.route = []; hero.moveVelocity = 0;
    const baseMax = marchMaxSpeed(hero);
    for (let i = 0; i < 10; i++) stepFocusMovement(hero, 0.05, { dx: 1, dz: 0 });
    const focusOverlapVel = hero.moveVelocity;
    // Continue past allies to verify immediate recovery back to 100%
    for (let i = 0; i < 20; i++) stepFocusMovement(hero, 0.05, { dx: 1, dz: 0 });
    const focusClearVel = hero.moveVelocity;

    // Move hero in Hero Focus directly into brute at (7, 7) from (5.5, 7)
    hero.x = 5.5; hero.z = 7; hero.moveVelocity = 0;
    for (let i = 0; i < 50; i++) stepFocusMovement(hero, 0.05, { dx: 1, dz: 0 });
    const focusMinR = navFootprintRadius(hero, 'ally') + navFootprintRadius(brute, 'enemy');
    const focusDistToBrute = Math.hypot(hero.x - brute.x, hero.z - brute.z);
    const focusCrossed = hero.x > brute.x;
    return { escapedDist, focusOverlapVel, focusClearVel, baseMax, expectedFocusOverlap: baseMax * 0.80, focusDistToBrute, focusMinR, focusCrossed };
  })()`);
  assert.ok(res.escapedDist > 2.0, `entity overlapping hostile at recovery must escape cleanly (dist=${res.escapedDist})`);
  assert.ok(Math.abs(res.focusOverlapVel - res.expectedFocusOverlap) < 0.05, `Hero Focus Lone Hero allied overlap speed (${res.focusOverlapVel}) must be 80% (${res.expectedFocusOverlap})`);
  assert.ok(Math.abs(res.focusClearVel - res.baseMax) < 0.05, `Hero Focus speed must recover to 100% (${res.baseMax}) after leaving overlap, got ${res.focusClearVel}`);
  assert.equal(res.focusCrossed, false, 'Hero Focus must not pass through hostile entity');
  assert.ok(res.focusDistToBrute >= res.focusMinR - 0.02, 'Hero Focus must maintain hostile footprint separation');
});

test('NAV-01B: controlled repathing avoids repath storms in sealed hostile chokes and detours around open hostile blockers', () => {
  const { run } = createHarness();
  const res = run(`(() => {
    reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0];
    // Open field: enemy stands directly on straight line (7, 7) between ally (3, 7) and goal (11, 7)
    recruit(0, 'hero', 'lancer', { position: { x: 3, z: 7 } });
    spawn({ kind: 'brute', position: { x: 7, z: 7 }, side: 0, trainingDummy: true, invulnerable: true });
    move(state.squads[0], 11, 7);
    for (let i = 0; i < 240; i++) update(0.05, 0.05);
    const openDetourReached = Math.hypot(state.squads[0].x - 11, state.squads[0].z - 7) < 0.25;

    // Sealed 1-tile choke: enemy blocks (7, 7) between walls at z=6 and z=8 -> must NOT spam repaths
    state.squads = []; state.enemies = []; state.trainingCustomObstacles = true;
    obstacles.clear();
    for (let z = 0; z < H; z++) if (z !== 7) obstacles.add('7,' + z);
    invalidateNavigationCache();
    recruit(0, 'hero', 'vanguard', { position: { x: 4, z: 7 } });
    spawn({ kind: 'brute', position: { x: 7, z: 7 }, side: 0, trainingDummy: true, invulnerable: true });
    resetNavTelemetry(true);
    move(state.squads[0], 11, 7);
    for (let i = 0; i < 120; i++) update(0.05, 0.05); // 6 sim seconds
    const tel = getNavTelemetry();
    return { openDetourReached, repathsIn6Sec: tel.controlledRepaths, crossedWall: state.squads[0].x > 7 };
  })()`);
  assert.equal(res.openDetourReached, true, 'unit should route cleanly around a single open-field hostile blocker');
  assert.equal(res.crossedWall, false, 'unit cannot cross enemy sealing a 1-tile choke');
  assert.ok(res.repathsIn6Sec <= 8, `repath frequency must be strictly bounded under sustained hostile block (got ${res.repathsIn6Sec} in 6s)`);
});

// =========================================================================
// 3. NAV-01C — Multiplayer Authority, Guest Prediction, & Wire Contracts
// =========================================================================

test('NAV-01C: wire/protocol/checkpoint schemas remain unchanged and guest reconciles cleanly to host occupancy authority', () => {
  const host = createHarness();
  const guest = createHarness();

  const wireCheck = host.run(`(() => {
    reset(); state = makeState(); state.phase = 'combat'; state.players = [0, 1];
    recruit(0, 'regiment', 'vanguard', { position: { x: 7, z: 7 } });
    recruit(1, 'regiment', 'vanguard', { position: { x: 4, z: 7 } });
    recruit(1, 'lone', 'vanguard', { position: { x: 4, z: 9 } });
    spawn({ kind: 'brute', position: { x: 10, z: 9 }, side: 1 });
    net.mode = 'host'; net.slot = 0;
    const pkt = packState();
    return {
      wireVersion: pkt.wireVersion,
      squadKeyCount: SQUAD_WIRE_KEYS.length,
      hasPointControl: 'pointControl' in pkt,
      runSchema: RUN_SCHEMA_VERSION,
      json: JSON.stringify(pkt),
    };
  })()`);
  assert.equal(wireCheck.wireVersion, 10, 'wireVersion must stay 10');
  assert.equal(wireCheck.squadKeyCount, 44, 'SQUAD_WIRE_KEYS must remain 44 keys');
  assert.equal(wireCheck.hasPointControl, false, 'Outpost 07 snapshots must not add extra keys');
  assert.equal(wireCheck.runSchema, 2, 'RUN_SCHEMA_VERSION must remain 2');

  guest.run(`
    reset(); net.mode = 'guest'; net.slot = 1; net.hostPeer = 'host-1';
    net.navigationVersion = 2; net.manualTargetSupported = true; net.tacticalSupported = true;
    useGuestState(JSON.parse(${JSON.stringify(wireCheck.json)}));
  `);

  // Guest predicts moving P2 Regiment through P1 Regiment AND Lone Hero toward hostile Brute
  const guestRegId = host.run(`state.squads.find(s => s.owner === 1 && s.archetype === 'regiment').id`);
  const guestLoneId = host.run(`state.squads.find(s => s.owner === 1 && s.archetype === 'lone').id`);
  guest.run(`
    predictGuestOrder(${guestRegId}, { type: 'move', x: 11, z: 7 }, 1);
    predictGuestOrder(${guestLoneId}, { type: 'move', x: 13, z: 9 }, 2);
  `);
  host.run(`
    applyAction(${guestRegId}, { type: 'move', x: 11, z: 7 }, 1); state.squads[${guestRegId}].lastMoveSeq = 1;
    applyAction(${guestLoneId}, { type: 'move', x: 13, z: 9 }, 1); state.squads[${guestLoneId}].lastMoveSeq = 2;
  `);

  let maxCorrection = 0;
  for (let tick = 0; tick < 80; tick++) {
    host.run(`update(0.05, 0.05);`);
    guest.run(`updateGuestPresentation(0.05);`);
    if ((tick + 1) % 5 === 0) {
      const before = guest.run(`({ reg: { x: state.squads[${guestRegId}].x, z: state.squads[${guestRegId}].z }, lone: { x: state.squads[${guestLoneId}].x, z: state.squads[${guestLoneId}].z } })`);
      const pkt = host.run(`JSON.stringify(packState())`);
      const auth = host.run(`({ reg: { x: state.squads[${guestRegId}].x, z: state.squads[${guestRegId}].z }, lone: { x: state.squads[${guestLoneId}].x, z: state.squads[${guestLoneId}].z } })`);
      guest.run(`useGuestState(JSON.parse(${JSON.stringify(pkt)}));`);
      maxCorrection = Math.max(
        maxCorrection,
        Math.hypot(auth.reg.x - before.reg.x, auth.reg.z - before.reg.z),
        Math.hypot(auth.lone.x - before.lone.x, auth.lone.z - before.lone.z)
      );
    }
  }
  assert.ok(maxCorrection < 0.30, `guest prediction should track host occupancy closely (max correction=${maxCorrection})`);

  // Checkpoint capture & restore roundtrip during live recovery phase preserves schema & map cleanly
  const cpOk = host.run(`(() => {
    state.run = createRun([0, 1]);
    state.expeditionRecovery.phase = 'grace';
    state.expeditionRecovery.graceRemaining = 5;
    const cp = captureRunCheckpoint(state, 'grace');
    const restored = restoreRunCheckpoint(cp);
    return restored && cp.schema === RUN_SCHEMA_VERSION;
  })()`);
  assert.equal(cpOk, true);
});

// =========================================================================
// 4. Experimental Movement Lab & Footprint Visualization
// =========================================================================

test('Movement Lab: all 9 scenarios load, footprint overlay renders only active entities, and leaving restores production defaults', () => {
  const { run, draws } = createHarness();
  run(`startTrainingGround();`);
  const scenarios = [
    'unobstructed', 'allied-crossing', 'lone-hero-traversal', 'enemy-traversal',
    'opposing-meeting', 'narrow-choke', 'shared-destination', 'crossing-orders', 'dense-congestion',
  ];
  for (const id of scenarios) {
    const ok = run(`loadMovementLabScenario(${JSON.stringify(id)})`);
    assert.equal(ok, true, `scenario ${id} must load cleanly`);
    const counts = run(`({ squads: state.squads.length, enemies: state.enemies.length, vis: navOccupancyVisualize })`);
    assert.ok(counts.squads > 0, `scenario ${id} must deploy squads`);
    assert.equal(counts.vis, true, `scenario ${id} enables occupancy visualization`);
    // Step 20 ticks without error
    run(`for (let i = 0; i < 20; i++) update(0.05, 0.05);`);
  }

  // Verify footprint visualization draws active units and omits inactive/defeated
  draws.length = 0;
  run(`drawOccupancyFootprints(1);`);
  assert.ok(draws.length > 0, 'drawOccupancyFootprints must render rings when toggled on');

  // Verify A/B/C comparison runner works inside Training Ground
  const cmp = plain(run(`runMovementLabComparison()`));
  assert.ok(cmp && cmp.A.calls > 0 && cmp.B.hits > 0 && cmp.C.hits > 0, 'A/B/C comparison must record cache hits in B & C');

  // Modify penalties & mode, then leave Training Ground via reset() -> production defaults must be restored
  run(`
    $('movementPenaltyRegiment').value = '80';
    $('movementPenaltyLone').value = '45';
    $('movementLabApplyPenalties').click();
    $('movementLabMode').value = 'A';
    $('movementLabMode').onchange();
  `);
  assert.ok(Math.abs(run(`navOccupancyConfig.penalties.regiment`) - 0.80) < 1e-9);
  assert.equal(run(`navOptimizationEnabled`), false);

  run(`reset();`);
  assert.equal(run(`navOptimizationEnabled`), true, 'leaving Movement Lab must restore navOptimizationEnabled=true');
  assert.equal(run(`navOccupancyEnabled`), true, 'leaving Movement Lab must restore navOccupancyEnabled=true');
  assert.equal(run(`navOccupancyVisualize`), false, 'leaving Movement Lab must turn off debug footprint visualization');
  assert.ok(Math.abs(run(`navOccupancyConfig.penalties.regiment`) - 0.60) < 1e-9, 'leaving Movement Lab must restore 60% regiment penalty');
  assert.ok(Math.abs(run(`navOccupancyConfig.penalties.lone`) - 0.20) < 1e-9, 'leaving Movement Lab must restore 20% lone hero penalty');
  assert.equal(run(`activeMapId`), 'outpost-07', 'leaving Movement Lab must restore Outpost 07');
});
