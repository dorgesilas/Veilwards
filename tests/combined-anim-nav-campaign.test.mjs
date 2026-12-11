/**
 * VEILWARDS INT-ACT-I-01-P02 — Combined Campaign × NAV-01 × ANIM-01 Integration Suite.
 *
 * Verifies:
 *  - Default OPT01-C09 ('warband-anchoring') animation mode without UI/URL opt-in
 *  - Authoritative gameplay & Wire v10 state equivalence between Original and C09 modes
 *  - Viewer-local animation boundary (zero collision entities, pathfinding, or cadence mutations)
 *  - All P00/P02 compatibility corrections (squadById, node-switch cleanup, battle keys,
 *    off-screen host cue isolation, Training dual-lab isolation, hostile-stalled route guard)
 *  - Combined NAV-01 × ANIM-01 interactions (allied pass-through, hostile blocking, chokepoints,
 *    formation transitions, casualties/restoration, banner anchoring, guest presentation, travel)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = name => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createCombinedHarness() {
  const elements = new Map();
  const makeEl = id => ({
    id, hidden: true, value: '', textContent: '', innerHTML: '', checked: false, disabled: false,
    dataset: {}, style: {},
    classList: {
      _set: new Set(),
      add(...c) { c.forEach(x => this._set.add(x)); },
      remove(...c) { c.forEach(x => this._set.delete(x)); },
      toggle(x, f) { if (f === undefined) { if (this._set.has(x)) this._set.delete(x); else this._set.add(x); } else if (f) this._set.add(x); else this._set.delete(x); },
      contains(x) { return this._set.has(x); },
    },
    click() { if (typeof this.onclick === 'function') this.onclick(); },
    focus() {}, blur() {}, setAttribute() {}, removeAttribute() {},
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }),
  });
  const $ = id => { if (!elements.has(id)) elements.set(id, makeEl(id)); return elements.get(id); };
  const fxOps = [];
  const fxCtx = {
    save() {}, restore() {}, clearRect() {}, beginPath() {}, closePath() {},
    moveTo(x, y) { fxOps.push(['M', x, y]); }, lineTo(x, y) { fxOps.push(['L', x, y]); },
    arc() {}, roundRect() {}, fill() {}, stroke() {}, fillRect() {}, clip() {},
    fillText() {}, measureText: t => ({ width: String(t).length * 7 }),
    setLineDash() {}, createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const noop = () => {};
  const ctx = createContext({
    console, Math, Date, Map, Set, WeakSet, WeakMap, Array, Object, Number, String, Boolean, JSON, Error, RegExp,
    Uint8Array, Uint32Array, Int32Array, Float64Array, Float32Array,
    performance: { now: () => 1000 },
    setTimeout: () => 1, clearTimeout: noop, requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    window: { location: { search: '', hash: '' }, innerWidth: 1280, innerHeight: 720, addEventListener: noop, removeEventListener: noop },
    document: { hidden: false, activeElement: null, addEventListener: noop, removeEventListener: noop, getElementById: $, pointerLockElement: null },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    BENCHMARK_BUILD: { commit: 'p02-combined-test', dirty: false, buildId: 'INT-ACT-I-01-P02' },
    $, fxCtx, playableView: { w: 1280, h: 720 },
    cameraRig: { x: 0, z: 0, yaw: 0.675, span: 16.6 },
    toastEl: makeEl('toast'), toastTimeout: 0,
    dirty: false, selected: -1, uiStamp: '', cardsStamp: '', lastTime: 1000,
    localMoveTargets: new Map(),
    selectedSquadIds: new Set(),
    net: {
      mode: 'solo', slot: 0, session: 1, navigationVersion: 2, manualTargetVersion: 1, tacticalVersion: 1,
      peers: new Map(), members: [{ slot: 0, name: 'Host' }], focusPeers: new Map(),
      pendingMoves: new Map(), pendingTargets: new Map(), remoteTargets: new Map(),
      disconnectedRunPeers: new Map(), snapshotTransfers: new Map(),
      frameFatal: false, frameRecovery: null, hostPeer: null,
    },
    colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
    ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
    fkeys: { z: 'shield', x: 'balanced', c: 'spear' },
    project: (x, y, z) => ({ x: 640 + (x - 9) * 32, y: 360 + (z - 7) * 28 - y * 30 }),
    world: (x, y, z) => [x - 9, y, z - 7],
    draw: noop, soldier: noop, drawIndependentBanner: noop, otherAllyColor: () => null,
    renderAppearance: null, cube: 'cube', ball: 'ball', shadowDisk: 'shadowDisk',
    p2pSend: noop, sendSnapshot: noop,
    clearViewerControls: noop, reconcileViewerControls: noop, replaceViewerSelection: noop,
    disarmTacticalCommand: noop, cancelSessionInput: noop, resetCameraView: noop,
    cancelCameraCenter: noop, stopCameraFollow: noop, updateCameraPose: noop,
    focusBattlefieldCanvas: noop, clearDesktopCameraKeys: noop,
    makeCards: noop, updateCards: noop, syncHUD: noop, renderFlow: noop,
    applyStageMap: mapId => {
      const m = ctx.POINT_CONTROL_MAPS?.[mapId];
      if (!m) return;
      ctx.activeMapId = m.id; ctx.W = m.width; ctx.H = m.height;
      ctx.MAP_CENTER = m.center; ctx.CRYSTAL_TILE = m.crystalTile;
      ctx.obstacles = m.obstacles; ctx.heights = m.heights;
    },
    restoreDefaultStageMap: () => {
      ctx.activeMapId = 'outpost-07'; ctx.W = ctx.OUTPOST_07_W; ctx.H = ctx.OUTPOST_07_H;
      ctx.MAP_CENTER = { ...ctx.OUTPOST_07_MAP_CENTER }; ctx.CRYSTAL_TILE = { ...ctx.OUTPOST_07_CRYSTAL_TILE };
      ctx.obstacles = ctx.OUTPOST_07_OBSTACLES; ctx.heights = ctx.OUTPOST_07_HEIGHTS;
    },
    stopCombatRecording: noop, closeVisualShowcase: noop,
    invalidatePlayableView: noop, updateTrainingControls: noop,
    resetTrainingCombatTest: noop, clearTrainingEventLog: noop,
    changeTrainingUpgrade: () => true, trainingDamageFocusSelected: noop,
    benchmarkTrainingLayout: () => ({ allies: [[5, 5]], enemies: [[8, 5]] }),
    trainingSpawnAt: (x, z) => {
      const fac = $('trainingFaction').value;
      if (fac === 'enemy') { ctx.spawn({ kind: $('trainingEnemyType').value || 'wisp', position: { x, z }, side: 0, trainingDummy: true, invulnerable: true }); return true; }
      const [arch, type] = ($('trainingUnit').value || 'hero:vanguard').split(':');
      return ctx.recruit(0, arch, type, { position: { x, z } });
    },
    localMutationHandler: (_name, fn) => fn,
    trainingPlacementArmed: false, trainingDamageTarget: null, trainingDamageLastHit: null, trainingDamagePickerStamp: '',
  });

  // Load authoritative simulation parts + ANIM-01 controller slice + network wire slice + Campaign + Training labs.
  runInContext(readPart('02_terrain_state_draft_and_shop.part'), ctx);
  runInContext(readPart('03_pathfinding_ai_and_combat.part'), ctx);
  runInContext(readPart('03a_combat_effects_and_upgrade_registry.part'), ctx);
  runInContext(readPart('03b_hero_focus.part'), ctx);
  runInContext(readPart('07_run_controller_and_encounters.part'), ctx);
  runInContext(readPart('07a_point_control_objectives.part'), ctx);
  runInContext(readPart('07g_act1_campaign.part'), ctx);

  const renderer = readPart('04_world_camera_and_rendering.part');
  const animSliceStart = renderer.indexOf('function localOff(lx,lz,heading){');
  const animSliceEnd = renderer.indexOf('function drawEnemy(e,t){', animSliceStart);
  assert.ok(animSliceStart >= 0 && animSliceEnd > animSliceStart);
  runInContext(renderer.slice(animSliceStart, animSliceEnd), ctx);
  const coordStart = renderer.indexOf('function drawCoordinatedStations(){');
  const coordEnd = renderer.indexOf('function drawOccupationArrows(', coordStart);
  assert.ok(coordStart >= 0 && coordEnd > coordStart);
  runInContext(renderer.slice(coordStart, coordEnd), ctx);

  const network = readPart('06_multiplayer_transport_and_sync.part');
  const wireStart = network.indexOf('const SQUAD_WIRE_KEYS=');
  const wireEnd = network.indexOf('function updateRosterAfterDeparture(', wireStart);
  assert.ok(wireStart >= 0 && wireEnd > wireStart);
  runInContext(network.slice(wireStart, wireEnd), ctx);

  // Load Training Ground lab helpers (ANIM-01 demo + NAV-01 Movement Lab)
  const training = readPart('07b_training_ground.part');
  const clearAllLine = training.indexOf("$('trainingClearAll').onclick=");
  const animLabEnd = training.indexOf('// Phase 2: training-only upgrade allocation.', clearAllLine);
  assert.ok(clearAllLine >= 0 && animLabEnd > clearAllLine);
  runInContext(training.slice(clearAllLine, animLabEnd), ctx);
  const navLabStart = training.indexOf('// -------- NAV-01 Experimental Movement Lab');
  assert.ok(navLabStart >= 0);
  runInContext(training.slice(navLabStart), ctx);

  // Stub minimal onclicks used by loadIndividualDemo
  $('trainingEnemyAttacks').onchange = () => { runInContext('state.trainingEnemyAttacks', ctx); runInContext(`state.trainingEnemyAttacks = ${!!$('trainingEnemyAttacks').checked};`, ctx); };
  $('trainingInvincible').onchange = () => { runInContext(`state.trainingDummyInvincible = ${!!$('trainingInvincible').checked};`, ctx); };
  const getState = () => runInContext('state', ctx);

  return { ctx, $, fxOps, getState };
}

test('P02 Gate D-1: default animation mode is warband-anchoring (C09) out of the box in Campaign', () => {
  const { ctx } = createCombinedHarness();
  assert.equal(runInContext('individualAnimationMode', ctx), 'warband-anchoring');
  assert.equal(ctx.startAct1Campaign(), true);
  assert.equal(runInContext('individualAnimationMode', ctx), 'warband-anchoring');
  runInContext('prepareIndividualVisuals(state.time)', ctx);
  const visCount = runInContext('individualVisuals.size', ctx);
  assert.ok(visCount > 0, 'C09 animation initializes viewer visuals immediately in Campaign without opt-in');
  // Original mode remains selectable and clears controller state cleanly.
  assert.equal(ctx.setIndividualAnimationMode('original'), true);
  runInContext('prepareIndividualVisuals(state.time)', ctx);
  assert.equal(runInContext('individualVisuals.size', ctx), 0);
});

test('P02 Section 6: Original vs C09 authoritative simulation, NAV-01 telemetry, and Wire v10 snapshots are identical', () => {
  function runDeterministicScenario(animMode) {
    const { ctx, getState } = createCombinedHarness();
    // Deterministic Math.random for exact simulation parity.
    let seed = 1337;
    ctx.Math = Object.create(Math);
    ctx.Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

    assert.equal(ctx.setIndividualAnimationMode(animMode), true);
    ctx.reset();
    const st = getState();
    st.phase = 'combat';
    st.wave = 1;
    st.players = [0];
    st.queue = [{ kind: 'wisp', side: 0, at: 999 }];
    ctx.recruit(0, 'hero', 'vanguard', { position: { x: 4, z: 7 } });
    ctx.recruit(0, 'regiment', 'lancer', { position: { x: 3, z: 7 } });
    ctx.recruit(0, 'lone', 'vanguard', { position: { x: 2, z: 7 } });
    ctx.spawn({ kind: 'brute', position: { x: 9, z: 7 }, side: 0 });
    ctx.spawn({ kind: 'wisp', position: { x: 10, z: 7 }, side: 0 });
    ctx.resetNavTelemetry(true);

    // Issue marches causing allied pass-through, hostile blocking, combat, and formation switches.
    ctx.applyAction(0, { type: 'move', x: 10, z: 7 }, 0);
    ctx.applyAction(1, { type: 'move', x: 10, z: 7 }, 0);
    ctx.applyAction(3, { type: 'move', x: 10, z: 7 }, 0);

    const wireSnapshots = [];
    for (let tick = 0; tick < 180; tick++) {
      if (tick === 25) ctx.applyAction(0, { type: 'formation', key: 'spear' }, 0);
      if (tick === 60) ctx.applyAction(0, { type: 'formation', key: 'shield' }, 0);
      if (tick === 95) ctx.applyAction(0, { type: 'formation', key: 'balanced' }, 0);
      ctx.update(0.05);
      // Run viewer-local animation controller every tick just like browser render()!
      runInContext('prepareIndividualVisuals(state.time)', ctx);
      if (tick % 30 === 29) {
        const pkt = ctx.packState();
        wireSnapshots.push(JSON.stringify(pkt));
      }
    }
    const navTel = ctx.getNavTelemetry();
    const ledger = ctx.combatLedger ? ctx.combatLedger() : [];
    const visSize = runInContext('individualVisuals.size', ctx);
    return {
      wireSnapshots,
      navRequests: {
        expandedNodes: navTel.expandedNodes,
        cacheHits: navTel.cacheHits,
        cacheMisses: navTel.cacheMisses,
        occupancyQueries: navTel.occupancyQueries,
        controlledRepaths: navTel.controlledRepaths,
      },
      squadCount: st.squads.length,
      enemyCount: st.enemies.length,
      ledgerCount: ledger.length,
      visSize,
    };
  }

  const orig = runDeterministicScenario('original');
  const c09 = runDeterministicScenario('warband-anchoring');
  assert.equal(orig.visSize, 0, 'Original mode has zero viewer animation visuals');
  assert.ok(c09.visSize > 0, 'C09 mode actively updates viewer animation visuals');
  assert.deepEqual(c09.wireSnapshots, orig.wireSnapshots, 'Wire v10 snapshots must be byte-identical between Original and C09');
  assert.deepEqual(c09.navRequests, orig.navRequests, 'NAV-01 pathfinding, occupancy queries, and repaths must be identical');
  assert.equal(c09.squadCount, orig.squadCount, 'No extra authoritative squad entities');
  assert.equal(c09.enemyCount, orig.enemyCount, 'No extra authoritative enemy entities');
  assert.equal(c09.ledgerCount, orig.ledgerCount, 'No extra authoritative attacks or damage cadence drift');
});

test('P02 Section 5.1–5.5: squadById in drawCoordinatedStations, viewer/guest node-switch visual cleanup, battle keys, and off-screen host cue isolation', () => {
  const { ctx, fxOps } = createCombinedHarness();
  assert.equal(ctx.startAct1Campaign({ players: [0, 1], labOccupancyMode: 'independent' }), true);
  // Unlock Wilderness A and travel P1 (slot 1) there while Host (slot 0) stays in Beachhead.
  runInContext(`
    act1Campaign.unlockedNodes.push('wilderness_a');
    for (const s of state.squads) {
      if (s.owner === 1) { s.x = act1Campaign.nodeContexts.get('beachhead').extractions[0].x; s.z = act1Campaign.nodeContexts.get('beachhead').extractions[0].z; s.lastCombatAt = -999; }
    }
  `, ctx);
  const travelP1 = ctx.travelCampaignOwner(1, 'wilderness_a');
  assert.equal(travelP1.ok, true);

  // Now Host (slot 0) views Beachhead; P1 is in Wilderness A with non-index squad IDs!
  // 1) Test off-screen host simulation does NOT contaminate viewer occupationAttacks.
  runInContext(`
    prepareIndividualVisuals(state.time);
    withCampaignNodeContext('wilderness_a', () => {
      const p1Squad = state.squads.find(s => s.owner === 1 && s.archetype !== 'lone');
      const dummyEnemy = { id: 999, x: p1Squad.x + 0.8, z: p1Squad.z, hp: 50, maxHp: 50 };
      rememberIndividualAttack(p1Squad, dummyEnemy, 'stab', false, state.time);
    });
  `, ctx);
  assert.equal(runInContext('occupationAttacks.size', ctx), 0, 'Background-node host simulation must not record viewer occupationAttacks');

  // 2) Test drawCoordinatedStations works with non-index squad.id in Wilderness A.
  runInContext(`
    activateViewerCampaignNode('wilderness_a', 1);
    prepareIndividualVisuals(state.time);
    const p1Squad = state.squads.find(s => s.owner === 1 && s.archetype !== 'lone');
    // Verify squad.id !== array index in Wilderness A!
    const idx = state.squads.indexOf(p1Squad);
    if (p1Squad.id === idx) throw Error('Expected non-index squad id in Wilderness A');
    selected = p1Squad.id;
  `, ctx);
  fxOps.length = 0;
  ctx.drawCoordinatedStations();
  assert.ok(fxOps.length > 0, 'drawCoordinatedStations must draw stations for non-index Campaign squad IDs via squadById');

  // 3) Test activateViewerCampaignNode clears viewer visuals even when destination node time >= current node time.
  runInContext(`
    act1Campaign.nodeContexts.get('beachhead').state.time = 50;
    state.time = 10;
    prepareIndividualVisuals(state.time);
  `, ctx);
  assert.ok(runInContext('individualVisuals.size', ctx) > 0);
  const keyWilderness = runInContext('individualAnimationBattleKey()', ctx);
  assert.ok(keyWilderness.includes('wilderness_a'));
  ctx.activateViewerCampaignNode('beachhead', 0);
  assert.equal(runInContext('individualVisuals.size', ctx), 0, 'activateViewerCampaignNode must clear viewer visuals immediately');
  const keyBeachhead = runInContext('individualAnimationBattleKey()', ctx);
  assert.notEqual(keyWilderness, keyBeachhead, 'Animation battle key must include Campaign nodeId');

  // 4) Test Guest syncAct1CampaignGuest clears animation state on node change.
  const pktWilderness = runInContext(`withCampaignNodeContext('wilderness_a', () => packState())`, ctx);
  const pktBeachhead = runInContext(`withCampaignNodeContext('beachhead', () => packState())`, ctx);
  runInContext(`net.mode = 'guest'; net.slot = 1;`, ctx);
  ctx.useGuestState(pktWilderness);
  runInContext('prepareIndividualVisuals(state.time)', ctx);
  assert.ok(runInContext('individualVisuals.size', ctx) > 0);
  const guestBattle1 = runInContext('occupationGuestBattle', ctx);
  assert.ok(guestBattle1.includes('wilderness_a'));
  ctx.useGuestState(pktBeachhead);
  assert.equal(runInContext('individualVisuals.size', ctx), 0, 'Guest node switch must clear individualVisuals immediately');
  runInContext('prepareIndividualVisuals(state.time)', ctx);
  const guestBattle2 = runInContext('occupationGuestBattle', ctx);
  assert.ok(guestBattle2.includes('beachhead'));
  assert.notEqual(guestBattle1, guestBattle2);
});

test('P02 Section 5.6–5.7: switching between NAV-01 Movement Lab and ANIM-01 Animation Lab isolates state cleanly', () => {
  const { ctx, $, getState } = createCombinedHarness();
  ctx.reset();
  const st = getState();
  st.phase = 'combat';
  st.training = true;

  // Load NAV-01 narrow-choke scenario with custom obstacles, visualization, and non-default config.
  assert.equal(ctx.loadMovementLabScenario('narrow-choke'), true);
  assert.equal(getState().trainingCustomObstacles, true);
  assert.equal(runInContext('activeMapId', ctx), 'nav-lab-choke');
  assert.equal(runInContext('navOccupancyVisualize', ctx), true);
  runInContext('navOccupancyConfig.penalties.regiment = 0.25; navOccupancyEnabled = false;', ctx);

  // Switch to ANIM-01 demo -> must clean up NAV-01 custom obstacles, penalties, overlay, and config!
  assert.equal(ctx.loadIndividualDemo('warband'), true);
  assert.equal(getState().trainingCustomObstacles, false);
  assert.equal(runInContext('activeMapId', ctx), 'outpost-07');
  assert.equal(runInContext('navOccupancyVisualize', ctx), false);
  assert.equal(runInContext('navOccupancyEnabled', ctx), true);
  assert.equal(runInContext('navOccupancyConfig.penalties.regiment', ctx), 0.60);
  assert.equal(runInContext('individualLoadedDemo', ctx), 'warband');

  // Enable ANIM-01 station debug, then switch back to Movement Lab -> must clear ANIM-01 demo & station debug!
  runInContext('coordinatedStationDebug = true;', ctx);
  $('individualStationDebug').checked = true;
  assert.equal(ctx.loadMovementLabScenario('opposing-meeting'), true);
  assert.equal(runInContext('individualLoadedDemo', ctx), null);
  assert.equal(runInContext('coordinatedStationDebug', ctx), false);
  assert.equal($('individualStationDebug').checked, false);
  assert.equal(runInContext('individualVisuals.size', ctx), 0);
});

test('P02 Gate D: NAV-01 hostile-stalled route preserves C09 combat occupation, attack gestures, and Warband banner anchoring', () => {
  const { ctx, getState } = createCombinedHarness();
  ctx.reset();
  const st = getState();
  st.phase = 'combat';
  st.players = [0];
  ctx.recruit(0, 'hero', 'vanguard', { position: { x: 5, z: 7 } });
  ctx.spawn({ kind: 'brute', position: { x: 7, z: 7 }, side: 0, invulnerable: true });

  // Order the Warband directly onto the Brute's tile so NAV-01 halts it physically at melee contact.
  ctx.applyAction(0, { type: 'move', x: 7, z: 7 }, 0);
  let sawHostileStallWithCombat = false;
  let maxSwingWhileBlocked = 0;
  let bannerStayedInWedge = true;

  for (let i = 0; i < 160; i++) {
    ctx.update(0.05);
    runInContext('prepareIndividualVisuals(state.time)', ctx);
    const snap = runInContext(`(() => {
      const s = squadById(0);
      const g = individualVisuals.get(0);
      if (!s || !g) return null;
      let maxSwing = 0;
      for (const m of g.members.values()) if (m.gesture?.swing > maxSwing) maxSwing = m.gesture.swing;
      return {
        routeLen: s.route?.length || 0,
        vel: s.moveVelocity || 0,
        blocked: !!s.navHostileBlocked,
        travelling: !!g.travelling,
        hasCue: occupationAttacks.has(0),
        maxSwing,
        banner: g.banner ? { x: g.banner.x, z: g.banner.z } : null,
      };
    })()`, ctx);
    if (snap && snap.banner) {
      // C09 Warband anchor wedge bounding box: x in [0.22, 0.30], z in [0.10, 0.20]
      if (snap.banner.x < 0.219 || snap.banner.x > 0.301 || snap.banner.z < 0.099 || snap.banner.z > 0.201) {
        bannerStayedInWedge = false;
      }
    }
    if (snap && snap.blocked && snap.routeLen > 0 && snap.vel <= 0.09) {
      if (!snap.travelling && snap.hasCue) sawHostileStallWithCombat = true;
      if (snap.maxSwing > maxSwingWhileBlocked) maxSwingWhileBlocked = snap.maxSwing;
    }
  }
  assert.equal(bannerStayedInWedge, true, 'C09 Warband banner must remain inside its tactical wedge throughout hostile blocking');
  assert.equal(sawHostileStallWithCombat, true, 'Hostile-blocked Warband must retain combat occupation cues while stalled');
  assert.ok(maxSwingWhileBlocked > 0.1, `Expected active attack gestures while hostile-blocked, got maxSwing=${maxSwingWhileBlocked}`);
});

test('P02 Gate D: friendly pass-through, formation transitions, casualties, and restoration interact cleanly under NAV-01 + C09', () => {
  const { ctx, getState } = createCombinedHarness();
  ctx.reset();
  const st = getState();
  st.phase = 'combat';
  st.wave = 1;
  st.players = [0];
  st.queue = [{ kind: 'wisp', side: 0, at: 999 }];
  ctx.recruit(0, 'hero', 'vanguard', { position: { x: 4, z: 7 } });
  ctx.recruit(0, 'hero', 'lancer', { position: { x: 7, z: 7 } }); // stationary ally on path
  ctx.applyAction(0, { type: 'move', x: 11, z: 7 }, 0);

  let sawSlowdown = false;
  let radiusBefore = ctx.navFootprintRadius(ctx.squadById(0), 'ally');
  for (let i = 0; i < 120; i++) {
    if (i === 40) ctx.applyAction(0, { type: 'formation', key: 'spear' }, 0);
    if (i === 65) ctx.applyAction(0, { type: 'formation', key: 'shield' }, 0);
    ctx.update(0.05);
    runInContext('prepareIndividualVisuals(state.time)', ctx);
    const s = ctx.squadById(0);
    if (s.navOccupancyMult < 0.5) sawSlowdown = true;
    assert.equal(ctx.navFootprintRadius(s, 'ally'), radiusBefore, 'Formation transitions must not alter frozen NAV-01 footprint radii');
  }
  assert.equal(sawSlowdown, true, 'Warband crossing ally must receive NAV-01 60% slowdown');

  // Casualties & restoration update C09 soldier slots cleanly without orphaned visuals.
  const s = ctx.squadById(0);
  s.soldiers = 2;
  runInContext('prepareIndividualVisuals(state.time + 0.05)', ctx);
  assert.equal(runInContext('individualVisuals.get(0).members.size', ctx), 2);
  s.soldiers = 4;
  runInContext('prepareIndividualVisuals(state.time + 0.10)', ctx);
  assert.equal(runInContext('individualVisuals.get(0).members.size', ctx), 4);
});

test('P02-C01 A02: all ordinary soldier archetypes (Warbands & Regiments) traverse 0.34 and 0.58 elevated terrain uphill, downhill, in combat, formations, and restoration without getting stuck', () => {
  const { ctx, getState } = createCombinedHarness();
  ctx.reset();
  const st = getState();
  st.phase = 'combat';
  st.wave = 1;
  st.players = [0, 1, 2];
  st.queue = [{ kind: 'wisp', side: 0, at: 999 }];

  // Author deterministic elevated map: col 6 -> 0.34, col 8 -> 0.58, col 12 -> blocked pillar (1.25)
  runInContext(`
    heights = Array.from({length: H}, (_, j) => Array.from({length: W}, (_, i) => {
      if (i === 12 && j === 7) return 1.25;
      if (i === 6) return 0.34;
      if (i === 8) return 0.58;
      return 0;
    }));
    obstacles = new ObstacleSet(['12,7']);
    invalidateNavigationCache();
  `, ctx);

  const cases = [
    [0, 'hero', 'vanguard', 3],
    [0, 'hero', 'lancer', 5],
    [0, 'hero', 'archer', 7],
    [1, 'hero', 'healer', 9],
    [1, 'regiment', 'vanguard', 2],
    [1, 'regiment', 'lancer', 4],
    [2, 'regiment', 'archer', 6],
    [2, 'regiment', 'knight', 10],
    [2, 'lone', 'vanguard', 12],
  ];
  const trackedIds = [];
  for (const [owner, arch, type, z] of cases) {
    assert.equal(ctx.recruit(owner, arch, type, { position: { x: 5, z } }), true);
    const added = arch === 'regiment' ? st.squads[st.squads.length - 2] : st.squads[st.squads.length - 1];
    if (arch === 'regiment') st.squads[st.squads.length - 1].retired = true;
    trackedIds.push(added.id);
  }

  // Verify uphill 0.0 -> 0.34 (x=6), downhill 0.34 -> 0.0 (x=7), uphill 0.0 -> 0.58 (x=8), downhill 0.58 -> 0.0 (x=9)
  const waypoints = [
    { x: 6, expectedY: 0.34 },
    { x: 7, expectedY: 0.00 },
    { x: 8, expectedY: 0.58 },
    { x: 9, expectedY: 0.00 },
  ];
  const terrainAt = runInContext('terrain', ctx);
  let simT = 0;
  for (const wp of waypoints) {
    for (const id of trackedIds) {
      const s = ctx.squadById(id);
      s.route = [{ x: wp.x, z: s.z }];
      s.moveVelocity = 1.2;
      s.heading = Math.PI / 2;
      s.bodyHeading = Math.PI / 2;
    }
    const startX = wp.x - 1;
    for (let f = 0; f < 160; f++) {
      simT += 1 / 60;
      st.time = simT;
      for (const id of trackedIds) {
        const s = ctx.squadById(id);
        if (f < 45) { s.x = startX + (f / 45); }
        else { s.x = wp.x; s.route = []; s.moveVelocity = 0; }
      }
      if (f === 70) {
        for (const id of trackedIds) {
          const s = ctx.squadById(id);
          if (s.archetype === 'hero') s.formation = wp.x % 2 === 0 ? 'spear' : 'shield';
        }
      }
      runInContext('prepareIndividualVisuals(state.time)', ctx);
    }
    for (const id of trackedIds) {
      const s = ctx.squadById(id);
      const armyY = terrainAt(s.x, s.z);
      assert.equal(armyY, wp.expectedY);
      if (s.archetype === 'lone') continue;
      const g = runInContext(`individualVisuals.get(${id})`, ctx);
      assert.ok(g && g.members.size > 0);
      for (const m of g.members.values()) {
        const gx = s.x + m.off.x, gz = s.z + m.off.z;
        const soldierY = terrainAt(gx, gz);
        assert.equal(soldierY, wp.expectedY,
          `${s.archetype}:${s.type} slot ${m.slot} stuck at y=${soldierY} (gx=${gx.toFixed(2)}) instead of y=${wp.expectedY} at x=${wp.x}`);
      }
      if (g.hero) {
        const heroY = terrainAt(s.x + g.hero.x, s.z + g.hero.z);
        assert.equal(heroY, wp.expectedY, `Warband hero stuck at y=${heroY} instead of ${wp.expectedY}`);
      }
    }
  }

  // Verify blocked impassable obstacle (12,7 height 1.25) is STILL rejected by occupationGroundOpen
  const checkBlocked = runInContext(`(() => {
    const s = squadById(${trackedIds[0]});
    s.x = 11; s.z = 7;
    return {
      walkableStep034: occupationGroundOpen({x:5.4,z:7}, 0.2, 0, -0.2, 0),
      walkableStep058: occupationGroundOpen({x:7.4,z:7}, 0.2, 0, -0.2, 0),
      blockedPillar: occupationGroundOpen(s, 0.9, 0, 0, 0),
    };
  })()`, ctx);
  assert.equal(checkBlocked.walkableStep034, true);
  assert.equal(checkBlocked.walkableStep058, true);
  assert.equal(checkBlocked.blockedPillar, false, 'Impassable 1.25+ obstacles must remain blocked');

  // Verify casualties & restoration on elevated 0.58 tile preserve exact elevation
  const regId = trackedIds[4];
  const reg = ctx.squadById(regId);
  reg.x = 8; reg.z = 2; reg.soldiers = 2;
  simT += 0.05; st.time = simT;
  runInContext('prepareIndividualVisuals(state.time)', ctx);
  assert.equal(runInContext(`individualVisuals.get(${regId}).members.size`, ctx), 2);
  reg.soldiers = 5;
  simT += 0.05; st.time = simT;
  runInContext('prepareIndividualVisuals(state.time)', ctx);
  const restoredYs = Array.from(runInContext(`[...individualVisuals.get(${regId}).members.values()].map(m => terrain(squadById(${regId}).x + m.off.x, squadById(${regId}).z + m.off.z))`, ctx));
  assert.deepEqual(restoredYs, [0.58, 0.58, 0.58, 0.58, 0.58]);
});

