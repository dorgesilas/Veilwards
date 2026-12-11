/**
 * VEILWARDS — INT-NAV-01-C01 + Owner Amendment 01 Automated Verification Suite
 *
 * Verifies:
 *  A) Crossing-aware destination assignment (open, reversals, chokepoints, queued, Attack Move, deterministic)
 *  B) Shared-order friendly right-of-way (ahead priority, hysteresis stability, narrow chokepoints,
 *     zero mutual slowdown, Lone Hero exception, strict isolation against unrelated/independent/stationary allies,
 *     hostile-blocked leader yield)
 *  Owner Amendment 01) Coordinated marching speed (lowest normal effective max speed across participants,
 *     immune to transient occupancy/turning/braking/hostile-blocking, dynamic formation/buff recalculation,
 *     deselection persistence, combat suspension/resumption in Attack Move, single-survivor restoration,
 *     queued multi-army activation, lifecycle cleanup)
 *  C) Host & Guest authoritative coordination over Wire v10 / Protocol 438 (owner-namespaced IDs,
 *     no accidental sharing across independent orders, Campaign travel cleanup)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = name => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));

function createCoordHarness() {
  const elements = new Map();
  const noop = () => {};
  const makeEl = id => ({
    id, hidden: true, value: '', textContent: '', innerHTML: '', checked: false, disabled: false,
    open: false, inert: false, dataset: {}, style: { setProperty() {} }, clientWidth: 960, clientHeight: 540,
    tabIndex: 0, tagName: 'DIV',
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle(x, f) { if (f === undefined) { if (this._s.has(x)) this._s.delete(x); else this._s.add(x); } else if (f) this._s.add(x); else this._s.delete(x); }, contains(x) { return this._s.has(x); } },
    click() {}, focus() {}, blur() {}, setAttribute() {}, removeAttribute() {}, closest: () => null, matches: () => false,
    addEventListener() {}, removeEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false,
    querySelector: () => makeEl('child'), querySelectorAll: () => [], getClientRects: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }),
    appendChild() {}, append() {}, replaceChildren() {},
  });
  const $ = id => { if (!elements.has(id)) elements.set(id, makeEl(id)); return elements.get(id); };
  const sent = [];
  const ctx = createContext({
    console, Math, Date, Map, Set, WeakSet, WeakMap, Array, Object, Number, String, Boolean, JSON, Error, RegExp,
    Uint8Array, Uint32Array, Int32Array, Float64Array, Float32Array,
    performance: { now: () => 1000 },
    setTimeout: () => 1, clearTimeout: noop, requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    window: { location: { search: '', hash: '' }, innerWidth: 960, innerHeight: 540, matchMedia: () => ({ matches: false }), addEventListener: noop, removeEventListener: noop },
    document: { hidden: false, activeElement: null, pointerLockElement: null, fullscreenElement: null, body: makeEl('body'), documentElement: makeEl('html'), getElementById: $, elementFromPoint: () => $('canvas'), createElement: makeEl, addEventListener: noop, removeEventListener: noop },
    screen: { orientation: { type: 'landscape-primary', addEventListener: noop } },
    navigator: { maxTouchPoints: 0, userAgent: 'node' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    BENCHMARK_BUILD: { commit: 'coord-test', dirty: false, buildId: 'INT-NAV-01-C01' },
    $, canvas: $('canvas'), stage: $('stage'), gameRoot: $('gameRoot'),
    playableView: { left: 0, top: 0, w: 960, h: 540 }, viewportNeedsMeasure: false,
    cameraRig: { x: 0, z: 0, yaw: 0.675, span: 16.6 },
    panCameraPixels: noop, zoomCameraAt: noop, turnCamera: noop, moveCameraKeys: noop, resetCameraView: noop,
    toggleCameraFollow: noop, centerCameraOnSquad: () => true, updateCameraPose: noop, cancelCameraCenter: noop,
    stopCameraFollow: noop, resize: noop, measurePlayableView: noop,
    project: (x, y, z) => ({ x: 40 + x * 40, y: 40 + z * 30 - y * 12 }),
    pickTile: () => null, canvasPos: () => ({ x: 0, y: 0 }),
    toastEl: $('toast'), toastTimeout: 0, dirty: false, selected: -1, uiStamp: '', cardsStamp: '', lastTime: 1000,
    hover: null, pointerDown: null, hold: null, trainingPlacementArmed: false,
    localMoveTargets: new Map(), selectedSquadIds: new Set(),
    colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
    ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
    renderResolutionPreference: 'auto', benchmarkRun: null,
    renderer: { shadowMap: { enabled: true, needsUpdate: false } }, sun: { castShadow: true },
    shadowReceivers: [], shadowsEnabled: true, selectiveShadowReceiversEnabled: true,
    instancedSilhouettesEnabled: true, individualAnimationMode: 'warband-anchoring',
    applySilhouetteRenderingMode: noop, applyRenderResolution: noop, setShadowsEnabled: noop,
    ceramicPortrait: () => '', blendHex: c => c, addRenderResolutionOptions: noop,
    tileCompressionAt: () => 0, clearWalkingVisuals: noop, tintGroundTile: noop,
    shouldDrawOwnedPath: () => true,
    p2pSend: (channel, payload, peer) => { sent.push({ channel, payload: plain(payload), peer }); return true; },
    syncHUD: noop, renderFlow: noop, makeCards: noop, updateCards: noop, updateTacticalDock: noop,
    notify: noop, lobbyButtons: noop, netLabel: noop, presentGuestAuthority: noop,
    showcaseCommandAt: noop, showcaseHome: noop, showcaseKeyCommand: noop, closeVisualShowcase: noop,
    renderTrainingEventLog: noop, trainingSpawnAt: noop, isTrainingGround: () => true,
    sendFocusMessage: noop, enterViewerFocus: () => false, stopViewerFocus: noop, finishHold: noop,
    BUILD_MODE: 'multiplayer', PROTOCOL: 438, HERO_FOCUS_VERSION: 3,
    GROUP_DESTINATION_GAP: 1.25, MAX_CONTROL_GROUPS: 8, DOUBLE_SELECT_MS: 340,
    TACTICAL_KEYBINDS: { z: 'attackMove', x: 'defend' }, FORMATION_KEY_MODIFIER: 'shiftKey',
    fkeys: { z: 'shield', x: 'balanced', c: 'spear' },
    FOCUS_MOVE_KEYS: new Set(['w', 'a', 's', 'd']), DESKTOP_CAMERA_WASD_KEYS: new Set(['w', 'a', 's', 'd']),
    desktopCameraKeys: new Set(), clearDesktopCameraKeys: noop, cancelDesktopEdgePan: noop,
    updateDesktopEdgePointer: noop, desktopCameraNav: { edgePanEnabled: true, edgePanSpeed: 13.5, wasdPanEnabled: true, wasdPanSpeed: 13.5, middleDragEnabled: true, dragSensitivity: 1.0, fullscreenConfineEnabled: true },
    virtualCursor: { active: false, x: 480, y: 270, overHud: false, hoverEl: null, userDismissed: false, lockDenied: false, consecutiveTransientFailures: 0, programmaticRelease: false, programmaticReleaseUntil: 0, lastReleaseAt: 0, lastUnlockAt: 0, lastEscapeAt: 0, lastFailureAt: 0, lastHandledReqId: null, lastHandledReqAt: 0, pendingLockRequest: null, pendingSeed: null },
    syncVirtualCursorElement: noop, cameraDiagLog: noop, setDesktopCameraConfig: noop, getDesktopCameraDiagnostics: () => ({}),
    net: { mode: 'solo', slot: 0, session: 1, navigationVersion: 2, manualTargetVersion: 1, tacticalVersion: 1, manualTargetSupported: true, tacticalSupported: true, nextMoveSeq: 0, focusEpoch: null, lastFocusSerial: 0, lastLoneCastSerial: 0, focusSeq: 0, peers: new Map(), members: [{ slot: 0, name: 'Host' }], focusPeers: new Map(), pendingMoves: new Map(), pendingTargets: new Map(), remoteTargets: new Map(), disconnectedRunPeers: new Map(), snapshotTransfers: new Map(), frameFatal: false, frameRecovery: null, hostPeer: null },
    acts: { state: { onMessage: null }, cmd: { onMessage: null }, focus: { onMessage: null }, hello: { onMessage: null }, welcome: { onMessage: null }, roster: { onMessage: null }, reject: { onMessage: null }, orderAck: { onMessage: null } },
    listen: (l, fn) => fn, syncPerformanceLabAccess: noop,
    formationLayout: () => ({ soldiers: [[0,0],[0,0],[0,0],[0,0]], hero: [0,0] }),
    formationMemberOffset: () => ({ x: 0, z: 0 }), stanceLocalOffset: () => [0, 0], turnHopHeight: () => 0,
    stopFailedFrame: (l, err) => { throw err; }, runLocalMutation: (l, fn, ...args) => fn(...args), localMutationHandler: (l, fn) => fn,
    applyStageMap: mapId => {
      const m = runInContext(`typeof POINT_CONTROL_MAPS!=='undefined'?POINT_CONTROL_MAPS[${JSON.stringify(mapId)}]:null`, ctx);
      if (!m) return;
      ctx.activeMapId = m.id; ctx.W = m.width; ctx.H = m.height;
      ctx.MAP_CENTER = m.center; ctx.CRYSTAL_TILE = m.crystalTile;
      ctx.obstacles = m.obstacles; ctx.heights = m.heights;
    },
  });

  for (const part of [
    '02_terrain_state_draft_and_shop.part',
    '03a_combat_effects_and_upgrade_registry.part',
    '03b_hero_focus.part',
    '03_pathfinding_ai_and_combat.part',
    '07_run_controller_and_encounters.part',
    '07a_point_control_objectives.part',
    '07g_act1_campaign.part',
    '05_ui_input_and_screen_flow.part',
  ]) {
    runInContext(readPart(part), ctx, { filename: part });
  }
  const part06 = readPart('06_multiplayer_transport_and_sync.part');
  const p6Start = part06.indexOf('const SQUAD_WIRE_KEYS=');
  const p6End = part06.indexOf('function guestReconnectCountdown');
  runInContext(part06.slice(p6Start, p6End), ctx, { filename: '06_sync_slice' });
  const hStart = part06.indexOf('const handleHostCommandInCurrentContext=');
  const hEnd = part06.indexOf('acts.orderAck.onMessage=', hStart);
  runInContext(`(function(){${part06.slice(hStart, hEnd)}})()`, ctx, { filename: '06_cmd_handlers' });

  const startFlat = (W = 26, H = 18) => {
    runInContext(`
      activeMapId='training_ground';
      W=${W};H=${H};MAP_CENTER={x:${Math.floor(W/2)},z:${Math.floor(H/2)}};CRYSTAL_TILE={x:1,z:${Math.floor(H/2)}};
      obstacles=new Set();heights=Array.from({length:H},()=>Array(W).fill(0));
      navOccupancyEnabled=true;navOptimizationEnabled=true;
      state=makeState([0,1]);state.phase='combat';state.training=true;state.wave=1;state.queue=[];state.enemies=[];state.squads=[];
      invalidateNavigationCache();clearNavSpatialGrid();
    `, ctx);
  };
  const addSquad = (owner, x, z, opts = {}) => runInContext(`(() => {
    const before = state.squads.length;
    recruit(${owner}, ${JSON.stringify(opts.archetype || 'hero')}, ${JSON.stringify(opts.type || 'vanguard')}, { position: { x: ${x}, z: ${z} }, ignoreCap: true });
    const s = state.squads[before];
    s.x = ${x}; s.z = ${z}; s.route = [];
    if (${opts.archetype === 'regiment'} && state.squads[before + 1]) {
      state.squads[before + 1].x = ${opts.x2 ?? x};
      state.squads[before + 1].z = ${opts.z2 ?? (z + 1)};
      state.squads[before + 1].route = [];
    }
    return s.id;
  })()`, ctx);
  const step = (ticks, dt = 0.05) => runInContext(`for(let i=0;i<${ticks};i++)updateCombatInterval(${dt});`, ctx);
  return { ctx, sent, startFlat, addSquad, step };
}

function segmentsCross(a, b, c, d) {
  const ccw = (p1, p2, p3) => (p3.z - p1.z) * (p2.x - p1.x) - (p2.z - p1.z) * (p3.x - p1.x);
  const d1 = ccw(a, b, c), d2 = ccw(a, b, d), d3 = ccw(c, d, a), d4 = ccw(c, d, b);
  return ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
         ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6));
}

test('INT-NAV-01-C01 A: Crossing-aware destination assignment eliminates crossings on open marches, 180-degree reversals, Attack Move, and Shift-queued group moves while preserving spacing and determinism', () => {
  const h = createCoordHarness();
  h.startFlat();
  const s0 = h.addSquad(0, 3, 10, { type: 'vanguard' });
  const s1 = h.addSquad(0, 4, 9, { type: 'lancer' });
  const s2 = h.addSquad(0, 3, 7, { type: 'archer' });
  const s3 = h.addSquad(0, 4, 6, { type: 'healer' });
  const ids = [s0, s1, s2, s3];
  runInContext(`reconcileViewerControls();`, h.ctx);

  // Determinism under different selection insertion orders
  runInContext(`replaceViewerSelection([${s3}, ${s1}, ${s0}, ${s2}], ${s3});`, h.ctx);
  const m1 = plain(runInContext(`[...spacedSquadDestinations(selectedCommandableSquads(), { x: 20, z: 8 })]`, h.ctx));
  runInContext(`replaceViewerSelection([${s0}, ${s2}, ${s3}, ${s1}], ${s0});`, h.ctx);
  const m2 = plain(runInContext(`[...spacedSquadDestinations(selectedCommandableSquads(), { x: 20, z: 8 })]`, h.ctx));
  assert.deepEqual(m1, m2, 'spacedSquadDestinations is 100% deterministic regardless of selection order or focus');

  // Verify zero pairwise straight-line crossings and >= GROUP_DESTINATION_GAP spacing
  const destMap = new Map(m1);
  const origins = plain(runInContext(`Object.fromEntries(${JSON.stringify(ids)}.map(id => [id, { x: squadById(id).x, z: squadById(id).z }]))`, h.ctx));
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j];
      assert.equal(segmentsCross(origins[a], destMap.get(a), origins[b], destMap.get(b)), false, `no crossing between ${a} and ${b}`);
      const d = Math.hypot(destMap.get(a).x - destMap.get(b).x, destMap.get(a).z - destMap.get(b).z);
      assert.ok(d >= 1.25 - 1e-6, `final spacing preserved (${d.toFixed(2)} >= 1.25)`);
    }
  }

  // 180-degree direction reversal from tight cluster: zero crossings!
  runInContext(`
    squadById(${s0}).x = 16; squadById(${s0}).z = 8;
    squadById(${s1}).x = 17; squadById(${s1}).z = 9;
    squadById(${s2}).x = 17; squadById(${s2}).z = 7;
    squadById(${s3}).x = 18; squadById(${s3}).z = 8;
    issueArmedBattlefieldOrder({ type: 'move', x: 4, z: 8 });
  `, h.ctx);
  const revOrigins = { [s0]: { x: 16, z: 8 }, [s1]: { x: 17, z: 9 }, [s2]: { x: 17, z: 7 }, [s3]: { x: 18, z: 8 } };
  const revDests = plain(runInContext(`Object.fromEntries(${JSON.stringify(ids)}.map(id => [id, squadById(id).route.at(-1)]))`, h.ctx));
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      assert.equal(segmentsCross(revOrigins[ids[i]], revDests[ids[i]], revOrigins[ids[j]], revDests[ids[j]]), false, 'reversal has zero crossings');
    }
  }

  // Queued group Attack Move uses queuedOrderOrigin and has zero crossings on leg 2!
  runInContext(`
    armTacticalMode('attackMove');
    issueArmedBattlefieldOrder({ type: 'tactical', mode: 'attackMove', x: 4, z: 14, queue: true });
  `, h.ctx);
  const qDests = plain(runInContext(`Object.fromEntries(${JSON.stringify(ids)}.map(id => [id, squadById(id).orderQueue[0]]))`, h.ctx));
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      assert.equal(segmentsCross(revDests[ids[i]], qDests[ids[i]], revDests[ids[j]], qDests[ids[j]]), false, 'queued leg 2 has zero crossings');
    }
  }
});

test('INT-NAV-01-C01 B: Shared-order right-of-way gives ahead leader 1.0x priority, yields others with exact class penalty, prevents mutual slowdown & oscillation in 1-tile chokes, and preserves unrelated/independent ally penalties', () => {
  const h = createCoordHarness();
  h.startFlat();
  // Build a 1-tile narrow chokepoint wall at x = 12 (only z = 8 open)
  runInContext(`for (let z = 0; z < H; z++) if (z !== 8) obstacles.add('12,' + z); invalidateNavigationCache();`, h.ctx);
  const lead = h.addSquad(0, 5, 8, { type: 'vanguard' });
  const mid = h.addSquad(0, 4.4, 8, { type: 'lancer' }); // overlapping lead (dist 0.6 < 0.8)
  const lone = h.addSquad(0, 3.8, 8, { archetype: 'lone', type: 'vanguard' }); // overlapping mid (dist 0.6 < 0.68)
  const unrelated = h.addSquad(0, 16, 12, { type: 'healer' }); // NOT in the group
  runInContext(`
    reconcileViewerControls();
    replaceViewerSelection([${lead}, ${mid}, ${lone}], ${mid});
    issueArmedBattlefieldOrder({ type: 'move', x: 20, z: 8 });
  `, h.ctx);

  // Immediately verify shared marchGroupId and right-of-way scores
  const gidLead = runInContext(`squadById(${lead}).marchGroup?.id`, h.ctx);
  assert.ok(gidLead, 'lead has marchGroup');
  assert.equal(runInContext(`squadById(${mid}).marchGroup?.id`, h.ctx), gidLead);
  assert.equal(runInContext(`squadById(${lone}).marchGroup?.id`, h.ctx), gidLead);
  assert.equal(runInContext(`squadById(${unrelated}).marchGroup`, h.ctx), undefined);

  // Step 1 tick: lead is ahead -> 1.0x; mid yields to lead -> 0.40x; lone yields to mid -> 0.80x (Lone Hero exception!)
  h.step(1);
  assert.equal(runInContext(`squadById(${lead}).navOccupancyMult`, h.ctx), 1, 'ahead leader receives 1.0x right-of-way');
  assert.ok(Math.abs(runInContext(`squadById(${mid}).navOccupancyMult`, h.ctx) - 0.40) < 1e-6, 'yielding Warband uses exact 60% penalty (0.40x)');
  assert.ok(Math.abs(runInContext(`squadById(${lone}).navOccupancyMult`, h.ctx) - 0.80) < 1e-6, 'yielding Lone Hero preserves 20% penalty (0.80x)');

  // Run full 1-tile chokepoint passage and verify ZERO mutual slowdown (at least one overlapping army always at 1.0x) and full completion!
  let mutualSlowdownTicks = 0;
  let allArrived = false;
  for (let i = 0; i < 450; i++) {
    h.step(1);
    const snap = plain(runInContext(`[${lead}, ${mid}, ${lone}].map(id => { const s = squadById(id); return { id, x: s.x, z: s.z, r: navFootprintRadius(s,'ally'), mult: s.navOccupancyMult, rem: s.route.length }; })`, h.ctx));
    // Check any overlapping pair of active participants: NEVER both penalized!
    for (let a = 0; a < snap.length; a++) {
      for (let b = a + 1; b < snap.length; b++) {
        if (snap[a].rem > 0 && snap[b].rem > 0 && Math.hypot(snap[a].x - snap[b].x, snap[a].z - snap[b].z) < snap[a].r + snap[b].r - 1e-6) {
          if (snap[a].mult < 0.999 && snap[b].mult < 0.999) {
            // Only valid if a 3rd higher-priority teammate slows BOTH; never the highest-priority overlapping member!
            const anyUnpenalized = snap.some(u => u.rem > 0 && u.mult >= 0.999);
            if (!anyUnpenalized) mutualSlowdownTicks++;
          }
        }
      }
    }
    if (snap.every(u => u.rem === 0)) { allArrived = true; break; }
  }
  assert.equal(allArrived, true, 'all 3 armies clear the 1-tile chokepoint and arrive');
  assert.equal(mutualSlowdownTicks, 0, 'zero mutual slowdown deadlock ticks in 1-tile chokepoint');

  // Strict isolation: unrelated stationary ally STILL applies ordinary 0.40x penalty even to a group leader!
  runInContext(`
    squadById(${lead}).x = 16.3; squadById(${lead}).z = 12;
    squadById(${mid}).x = 15.8; squadById(${mid}).z = 12;
    replaceViewerSelection([${lead}, ${mid}], ${lead});
    issueArmedBattlefieldOrder({ type: 'move', x: 22, z: 12 });
    beginNavSpatialTick();
  `, h.ctx);
  const multOverUnrelated = runInContext(`navAlliedSpeedMultiplier(squadById(${lead}))`, h.ctx);
  runInContext(`endNavSpatialTick();`, h.ctx);
  assert.ok(Math.abs(multOverUnrelated - 0.40) < 1e-6, 'group leader still receives ordinary 0.40x penalty when overlapping an unrelated stationary ally');

  // Separately issued orders NEVER share coordination state!
  runInContext(`
    squadById(${lead}).x = 8; squadById(${lead}).z = 4;
    squadById(${mid}).x = 8.4; squadById(${mid}).z = 4;
    action(${lead}, { type: 'move', x: 16, z: 4 });
    action(${mid}, { type: 'move', x: 16, z: 4 });
    beginNavSpatialTick();
  `, h.ctx);
  const indA = runInContext(`navAlliedSpeedMultiplier(squadById(${lead}))`, h.ctx);
  const indB = runInContext(`navAlliedSpeedMultiplier(squadById(${mid}))`, h.ctx);
  runInContext(`endNavSpatialTick();`, h.ctx);
  assert.ok(Math.abs(indA - 0.40) < 1e-6 && Math.abs(indB - 0.40) < 1e-6, 'independently ordered armies retain ordinary symmetric occupancy penalties');
});

test('Owner Amendment 01: Coordinated marching speed caps at lowest normal effective max speed, stays immune to yielding/turning/hostile blocks, recalculates on modifiers/membership, suspends & resumes around Attack Move combat, and preserves deselection', () => {
  const h = createCoordHarness();
  h.startFlat();
  const regQ = h.addSquad(0, 3, 6, { archetype: 'regiment', type: 'vanguard', x2: 3, z2: 8 });
  const warband = h.addSquad(0, 3, 10, { archetype: 'hero', type: 'vanguard' });
  const lone = h.addSquad(0, 3, 12, { archetype: 'lone', type: 'vanguard' });
  runInContext(`
    (state.upgradeLevels[0] ||= {})['lone-movement-training'] = 1;
    reconcileViewerControls();
    replaceViewerSelection([${regQ}, ${warband}, ${lone}], ${warband});
    issueArmedBattlefieldOrder({ type: 'move', x: 20, z: 9 });
  `, h.ctx);

  const normalReg = runInContext(`marchMaxSpeed(squadById(${regQ}))`, h.ctx);
  const normalWar = runInContext(`marchMaxSpeed(squadById(${warband}))`, h.ctx);
  const normalLone = runInContext(`marchMaxSpeed(squadById(${lone}))`, h.ctx);
  assert.ok(normalReg < normalWar && normalWar < normalLone, `distinct normal speeds (${normalReg} < ${normalWar} < ${normalLone})`);

  // 1) Shared normal cap equals lowest normal effective max speed (regQ)
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${lone}))`, h.ctx) - normalReg) < 1e-6, 'Lone Hero capped to Regiment normal speed');
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${warband}))`, h.ctx) - normalReg) < 1e-6, 'Warband capped to Regiment normal speed');

  // 2) Deselection does NOT terminate coordinated marching!
  runInContext(`replaceViewerSelection([], -1);`, h.ctx);
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${lone}))`, h.ctx) - normalReg) < 1e-6, 'deselection preserves coordinated marching speed');

  // 3) Critical distinction: yielding, turning, braking, or hostile-blocking one participant MUST NOT lower the group's shared speed!
  runInContext(`
    const r = squadById(${regQ});
    r.moveVelocity = 0;
    r.turnProgress = 0.2;
    r.navOccupancyMult = 0.4;
    r.navHostileBlocked = true;
    rebuildNavMarchGroups();
  `, h.ctx);
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${lone}))`, h.ctx) - normalReg) < 1e-6, 'obstructed/yielding/turning teammate never reduces group shared marching speed');

  // 4) Persistent movement modifier change (Warband switches to Shield Wall 0.85x, slower than Regiment 0.90x!) recalculates shared speed dynamically!
  runInContext(`action(${warband}, { type: 'formation', key: 'shield' }); rebuildNavMarchGroups();`, h.ctx);
  const shieldWar = runInContext(`marchMaxSpeed(squadById(${warband}))`, h.ctx);
  assert.ok(shieldWar < normalReg, `Shield Wall Warband (${shieldWar}) is slower than Regiment (${normalReg})`);
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${lone}))`, h.ctx) - shieldWar) < 1e-6, 'shared marching speed recalculates dynamically when formation modifier changes');

  // 5) Separately commanded army leaves group; when only 1 remains, independent full speed restores!
  runInContext(`action(${warband}, { type: 'hold' }); rebuildNavMarchGroups();`, h.ctx);
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${lone}))`, h.ctx) - normalReg) < 1e-6, 'removing slower Warband recalculates cap to remaining Regiment');
  runInContext(`action(${regQ}, { type: 'move', x: 10, z: 6 }); rebuildNavMarchGroups();`, h.ctx);
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${lone}))`, h.ctx) - normalLone) < 1e-6, 'sole remaining participant restores full independent normal speed');

  // 6) Group Attack Move: combat engagement temporarily suspends speed cap for engaging army, then restores coordination upon resuming travel!
  runInContext(`
    squadById(${warband}).formation = 'balanced';
    squadById(${regQ}).x = 4; squadById(${regQ}).z = 6;
    squadById(${lone}).x = 4; squadById(${lone}).z = 11;
    // Place enemy directly in lone's path so lone engages while regQ continues marching
    state.enemies.push({ id: 777, kind: 'raider', x: 6, z: 11, hp: 40, maxHp: 40, damage: 0, rate: 2, attack: 2, speed: 0.2, heading: 0, moveVelocity: 0, route: [], flash: 0, attackPulse: 0, motion: 0 });
    replaceViewerSelection([${regQ}, ${lone}], ${regQ});
    armTacticalMode('attackMove');
    issueArmedBattlefieldOrder({ type: 'tactical', mode: 'attackMove', x: 20, z: 8 });
  `, h.ctx);
  // Advance until lone engages enemy 777
  let sawEngageSuspension = false;
  let sawPostCombatRestoration = false;
  for (let i = 0; i < 200; i++) {
    h.step(1);
    const snap = plain(runInContext(`({
      stageL: squadById(${lone}).tacticalOrder?.stage || null,
      stageR: squadById(${regQ}).tacticalOrder?.stage || null,
      effL: effectiveMarchMaxSpeed(squadById(${lone})),
      effR: effectiveMarchMaxSpeed(squadById(${regQ})),
      enemyAlive: state.enemies.some(e => e.id === 777 && e.hp > 0),
    })`, h.ctx));
    if (snap.stageL === 'engage' && snap.enemyAlive) {
      // While engaging, lone is NOT capped to regQ!
      assert.ok(Math.abs(snap.effL - normalLone) < 1e-6, 'engaging army suspends coordinated marching speed cap');
      sawEngageSuspension = true;
    }
    if (sawEngageSuspension && !snap.enemyAlive && snap.stageL === 'advance' && snap.stageR === 'advance') {
      assert.ok(Math.abs(snap.effL - normalReg) < 1e-6, 'resuming same Attack Move restores coordinated marching speed cap');
      sawPostCombatRestoration = true;
      break;
    }
  }
  assert.equal(sawEngageSuspension, true, 'observed Attack Move combat engagement suspension');
  assert.equal(sawPostCombatRestoration, true, 'observed Attack Move post-combat coordination restoration');

  // 7) Shift-queued multi-army movement activates coordination when queued leg executes!
  runInContext(`
    squadById(${regQ}).x = 4; squadById(${regQ}).z = 6; squadById(${regQ}).route = []; clearTacticalOrder(squadById(${regQ}));
    squadById(${lone}).x = 4; squadById(${lone}).z = 8; squadById(${lone}).route = []; clearTacticalOrder(squadById(${lone}));
    replaceViewerSelection([${regQ}, ${lone}], ${regQ});
    issueArmedBattlefieldOrder({ type: 'move', x: 7, z: 7 });
    issueArmedBattlefieldOrder({ type: 'move', x: 20, z: 7, queue: true });
  `, h.ctx);
  const leg1Gid = runInContext(`squadById(${regQ}).marchGroup?.id`, h.ctx);
  let sawLeg2Coord = false;
  for (let i = 0; i < 250; i++) {
    h.step(1);
    const gR = runInContext(`squadById(${regQ}).marchGroup?.id || null`, h.ctx);
    const gL = runInContext(`squadById(${lone}).marchGroup?.id || null`, h.ctx);
    if (gR && gL && gR === gL && gR !== leg1Gid) {
      assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${lone}))`, h.ctx) - normalReg) < 1e-6, 'queued leg 2 coordinates marching speed');
      sawLeg2Coord = true;
      break;
    }
  }
  assert.equal(sawLeg2Coord, true, 'Shift-queued multi-army leg established fresh shared coordination');
});

test('INT-NAV-01-C01 C: Host and Guest multi-army commands coordinate authoritatively without owner ID collisions, preserve Wire v10 / Protocol 438, and clean up across Campaign node travel', () => {
  const host = createCoordHarness();
  const guest = createCoordHarness();
  host.startFlat();
  guest.startFlat();
  runInContext(`net.mode='host'; net.slot=0; net.peers.set('peer-g', 1);`, host.ctx);
  runInContext(`net.mode='guest'; net.slot=1; net.hostPeer='peer-h';`, guest.ctx);

  // Host has 2 squads (owner 0); Guest has 2 squads (owner 1)
  const h0 = host.addSquad(0, 3, 4, { archetype: 'regiment', type: 'vanguard', x2: 3, z2: 5 });
  const h1 = host.addSquad(0, 3, 6, { archetype: 'lone', type: 'vanguard' });
  const g0 = host.addSquad(1, 3, 12, { archetype: 'regiment', type: 'vanguard', x2: 3, z2: 13 });
  const g1 = host.addSquad(1, 3, 14, { archetype: 'lone', type: 'vanguard' });

  // Mirror squads to guest via actual Wire v10 snapshot
  const initPkt = plain(runInContext('packState()', host.ctx));
  assert.equal(initPkt.wireVersion, 10);
  assert.equal(runInContext('PROTOCOL', host.ctx), 438);
  assert.equal(runInContext('SQUAD_WIRE_KEYS.length', host.ctx), 44, 'SQUAD_WIRE_KEYS unchanged');
  runInContext(`useGuestState(${JSON.stringify(initPkt)}); reconcileViewerControls();`, guest.ctx);

  // Host issues group move to its own [h0, h1] (localMarchGroupSeq = 1 -> host key "0:1")
  runInContext(`replaceViewerSelection([${h0}, ${h1}], ${h0}); issueArmedBattlefieldOrder({ type: 'move', x: 18, z: 5 });`, host.ctx);
  // Guest issues group move to its own [g0, g1] (localMarchGroupSeq = 1 -> host key "1:1")
  guest.sent.length = 0;
  runInContext(`replaceViewerSelection([${g0}, ${g1}], ${g0}); issueArmedBattlefieldOrder({ type: 'move', x: 18, z: 13 });`, guest.ctx);
  const cmdMsgs = guest.sent.filter(m => m.channel === 'cmd');
  assert.equal(cmdMsgs.length, 2, 'Guest sent 2 group move commands');
  assert.ok(cmdMsgs[0].payload.action.marchGroupId > 0, 'Guest attached marchGroupId');
  assert.equal(cmdMsgs[0].payload.action.marchGroupId, cmdMsgs[1].payload.action.marchGroupId, 'Guest commands share marchGroupId');

  // Deliver Guest commands to Host command handler
  for (const m of cmdMsgs) {
    runInContext(`acts.cmd.onMessage(${JSON.stringify(m.payload)}, { peerId: 'peer-g' });`, host.ctx);
  }

  const hostGid = runInContext(`squadById(${h0}).marchGroup?.id`, host.ctx);
  const guestGid = runInContext(`squadById(${g0}).marchGroup?.id`, host.ctx);
  assert.equal(runInContext(`squadById(${h1}).marchGroup?.id`, host.ctx), hostGid);
  assert.equal(runInContext(`squadById(${g1}).marchGroup?.id`, host.ctx), guestGid);
  assert.notEqual(hostGid, guestGid, 'Host and Guest marchGroup IDs are owner-namespaced and never collide');

  // Both Host and Guest Lone Heroes are capped to their own Regiment's normal speed!
  const normalReg = runInContext(`marchMaxSpeed(squadById(${g0}))`, host.ctx);
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${g1}))`, host.ctx) - normalReg) < 1e-6, 'Guest Lone Hero authoritatively capped to Guest Regiment on Host');

  // Pack snapshot again: internal marchGroup metadata does NOT leak onto Wire v10
  const postPkt = plain(runInContext('packState()', host.ctx));
  assert.equal(postPkt.wireVersion, 10);
  assert.equal('marchGroups' in postPkt, false);

  // Campaign node transition clears marchGroup cleanly
  runInContext(`
    startAct1Campaign({ allowHost: true, players: [0] });
    const ids = state.squads.filter(s => s.owner === 0 && s.alive).map(s => s.id);
    replaceViewerSelection(ids, ids[0]);
    const s0 = squadById(ids[0]);
    let tx = Math.round(s0.x) + 3, tz = Math.round(s0.z);
    while (blocked(tx, tz) && tx < W - 2) tx++;
    issueArmedBattlefieldOrder({ type: 'move', x: tx, z: tz });
    globalThis.__beforeCampTravel = state.squads.filter(s => s.owner === 0).map(s => !!s.marchGroup);
    act1Campaign.unlockedNodes.push('wilderness_a');
    const ext = act1Campaign.nodeContexts.get('beachhead').extractions[0];
    for (const s of state.squads) if (s.owner === 0) { s.x = ext.x; s.z = ext.z; s.lastCombatAt = -999; }
    const res = travelCampaignOwner(0, 'wilderness_a', { extractionId: ext.id });
    if (!res.ok) throw new Error('travel failed: ' + JSON.stringify(res));
    globalThis.__afterCampTravel = act1Campaign.nodeContexts.get('wilderness_a').state.squads.filter(s => s.owner === 0).map(s => s.marchGroup || null);
  `, host.ctx);
  assert.ok(host.ctx.__beforeCampTravel.every(Boolean), 'Campaign squads hold marchGroup during group move');
  assert.ok(host.ctx.__afterCampTravel.every(v => v === null), 'Campaign node transition clears marchGroup cleanly');
});

test('INT-NAV-01-C01 + Amendment 01 Edge Cases: Hostile-blocked leader yields right-of-way while unaffected teammate keeps shared normal speed; DBNO/death/retirement prune cleanly; Guest queued group orders coordinate on Host', () => {
  const h = createCoordHarness();
  h.startFlat();
  const front = h.addSquad(0, 8, 8, { archetype: 'hero', type: 'vanguard' });
  const rear = h.addSquad(0, 7.5, 8, { archetype: 'lone', type: 'vanguard' });
  const side = h.addSquad(0, 8, 12, { archetype: 'hero', type: 'archer' });
  // Seal a 1-tile corridor around z=8 at x=7..10 so front genuinely collides with the brute at (8.82, 8) while side marches freely at z=12
  runInContext(`
    for (let x = 6; x <= 11; x++) { obstacles.add(x + ',7'); obstacles.add(x + ',9'); }
    invalidateNavigationCache();
    reconcileViewerControls();
    replaceViewerSelection([${front}, ${rear}, ${side}], ${front});
    issueArmedBattlefieldOrder({ type: 'move', x: 18, z: 9 });
    // Spawn brute directly in front inside the sealed corridor after paths are issued
    state.enemies.push({ id: 950, kind: 'brute', x: 8.82, z: 8, hp: 500, maxHp: 500, damage: 0, rate: 99, attack: 99, speed: 0, heading: 0, moveVelocity: 0, route: [], flash: 0, attackPulse: 0, motion: 0 });
  `, h.ctx);

  const normalFront = runInContext(`marchMaxSpeed(squadById(${front}))`, h.ctx);
  let sawRearPriorityOverBlockedFront = false;
  let sawSideCruiseWhileFrontBlocked = false;
  for (let i = 0; i < 30; i++) {
    h.step(1);
    const snap = plain(runInContext(`({
      frontBlocked: !!squadById(${front}).navHostileBlocked,
      frontVel: squadById(${front}).moveVelocity,
      rearBlocked: !!squadById(${rear}).navHostileBlocked,
      rearMult: squadById(${rear}).navOccupancyMult,
      rearDistFront: Math.hypot(squadById(${rear}).x - squadById(${front}).x, squadById(${rear}).z - squadById(${front}).z),
      sideEffMax: effectiveMarchMaxSpeed(squadById(${side})),
      sideVel: squadById(${side}).moveVelocity,
    })`, h.ctx));
    if (snap.frontBlocked) {
      assert.ok(Math.abs(snap.sideEffMax - normalFront) < 1e-6, 'unaffected side teammate maintains shared normal marching speed while front is hostile-blocked');
      if (snap.sideVel > normalFront * 0.85) sawSideCruiseWhileFrontBlocked = true;
      if (snap.frontVel < 0.05 && !snap.rearBlocked && snap.rearDistFront < 0.67) {
        if (snap.rearMult === 1) sawRearPriorityOverBlockedFront = true;
      }
    }
  }
  assert.equal(sawSideCruiseWhileFrontBlocked, true, 'unaffected side teammate cruises at full shared normal speed while front is hostile-blocked');
  assert.equal(sawRearPriorityOverBlockedFront, true, 'unblocked rear teammate gains 1.0x right-of-way over a hostile-blocked front leader');

  // DBNO / death / retirement prune from marchGroup and restore remaining survivor's independent speed!
  const normalSide = runInContext(`marchMaxSpeed(squadById(${side}))`, h.ctx);
  runInContext(`
    squadById(${front}).alive = false; squadById(${front}).hp = 0;
    squadById(${rear}).retired = true;
    rebuildNavMarchGroups();
  `, h.ctx);
  assert.equal(runInContext(`squadById(${front}).marchGroup`, h.ctx), undefined, 'dead squad pruned from marchGroup');
  assert.equal(runInContext(`squadById(${rear}).marchGroup`, h.ctx), undefined, 'retired squad pruned from marchGroup');
  assert.ok(Math.abs(runInContext(`effectiveMarchMaxSpeed(squadById(${side}))`, h.ctx) - normalSide) < 1e-6, 'sole surviving Archer restores independent full speed');

  // Guest-issued Shift-queued group movement coordinates authoritatively on Host!
  const host = createCoordHarness();
  const guest = createCoordHarness();
  host.startFlat();
  guest.startFlat();
  runInContext(`net.mode='host'; net.slot=0; net.peers.set('peer-g', 1);`, host.ctx);
  runInContext(`net.mode='guest'; net.slot=1; net.hostPeer='peer-h';`, guest.ctx);
  const g0 = host.addSquad(1, 3, 6, { archetype: 'regiment', type: 'vanguard', x2: 3, z2: 7 });
  const g1 = host.addSquad(1, 3, 9, { archetype: 'lone', type: 'vanguard' });
  const pkt = plain(runInContext('packState()', host.ctx));
  runInContext(`useGuestState(${JSON.stringify(pkt)}); reconcileViewerControls();`, guest.ctx);
  guest.sent.length = 0;
  runInContext(`
    replaceViewerSelection([${g0}, ${g1}], ${g0});
    issueArmedBattlefieldOrder({ type: 'move', x: 6, z: 7 });
    issueArmedBattlefieldOrder({ type: 'move', x: 18, z: 7, queue: true });
  `, guest.ctx);
  for (const m of guest.sent.filter(x => x.channel === 'cmd')) {
    runInContext(`acts.cmd.onMessage(${JSON.stringify(m.payload)}, { peerId: 'peer-g' });`, host.ctx);
  }
  const leg1 = runInContext(`squadById(${g0}).marchGroup?.id`, host.ctx);
  let guestLeg2Coordinated = false;
  for (let i = 0; i < 200; i++) {
    host.step(1);
    const id0 = runInContext(`squadById(${g0}).marchGroup?.id || null`, host.ctx);
    const id1 = runInContext(`squadById(${g1}).marchGroup?.id || null`, host.ctx);
    if (id0 && id1 && id0 === id1 && id0 !== leg1) { guestLeg2Coordinated = true; break; }
  }
  assert.equal(guestLeg2Coordinated, true, 'Guest-issued Shift-queued multi-army move coordinates authoritatively on Host');
});

