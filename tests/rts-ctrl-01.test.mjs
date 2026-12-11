/**
 * VEILWARDS RTS-CTRL-01 — Basic RTS Command & Selection Verification Suite.
 *
 * Covers:
 *  - B01: Shift command queue (move, attack, mixed chains, invalid target skipping,
 *         NAV-01 temporary hostile blocking non-completion, hold/replace clearing,
 *         bounded capacity, and cleanup on defeat/resurrection/Hero Focus/travel/reset)
 *  - B02: Desktop LMB rectangular box selection (replaces desktop LMB drag pan;
 *         click vs drag threshold; Shift+LMB additive click & drag; excludes enemies
 *         & foreign allies; army-level only; preserves middle-mouse, touch, Alt-orbit,
 *         virtual fullscreen cursor, and Hero Focus)
 *  - B03: RMB enemy group target selection (drag rect, closest marked enemy first,
 *         committed target retention despite distance changes, sequential progression
 *         to next nearest surviving marked enemy, excludes unmarked enemies, multi-army
 *         shared targeting, Shift+RMB drag queue append, empty rect no-op, normal RMB
 *         click & Shift+RMB click preserved, virtual fullscreen cursor support)
 *  - B04: Drag cancellation safety (Escape, blur, Hero Focus, cancelSessionInput,
 *         pointercancel) and Host/Guest Wire v10 additive authority & sync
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

function createRtsHarness() {
  const elements = new Map();
  const pointerHandlers = new Map();
  const windowHandlers = new Map();
  const docHandlers = new Map();

  const makeEl = id => {
    const el = {
      id, hidden: true, value: '', textContent: '', innerHTML: '', checked: false, disabled: false,
      open: false, inert: false, dataset: {}, style: { setProperty() {} }, clientWidth: 960, clientHeight: 540,
      tabIndex: 0, tagName: 'DIV',
      classList: {
        _set: new Set(),
        add(...c) { c.forEach(x => this._set.add(x)); },
        remove(...c) { c.forEach(x => this._set.delete(x)); },
        toggle(x, f) { if (f === undefined) { if (this._set.has(x)) this._set.delete(x); else this._set.add(x); } else if (f) this._set.add(x); else this._set.delete(x); },
        contains(x) { return this._set.has(x); },
      },
      click() { if (typeof this.onclick === 'function') this.onclick(); },
      focus() { doc.activeElement = this; },
      blur() {},
      setAttribute() {}, removeAttribute() {},
      closest() { return null; },
      matches() { return false; },
      addEventListener(type, fn) {
        if (id === 'canvas') pointerHandlers.set(type, fn);
      },
      removeEventListener() {},
      setPointerCapture() {},
      releasePointerCapture() {},
      hasPointerCapture() { return false; },
      querySelector: () => makeEl('child'),
      querySelectorAll: () => [],
      getClientRects: () => [{ width: 10, height: 10 }],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }),
      appendChild() {},
      append() {},
      replaceChildren() {},
    };
    return el;
  };
  const $ = id => { if (!elements.has(id)) elements.set(id, makeEl(id)); return elements.get(id); };
  const canvas = $('canvas');
  const stage = $('stage');
  const gameRoot = $('gameRoot');
  const doc = {
    hidden: false, activeElement: null, pointerLockElement: null, fullscreenElement: null,
    body: makeEl('body'), documentElement: makeEl('html'),
    getElementById: $,
    elementFromPoint: () => canvas,
    createElement: tag => makeEl(tag),
    addEventListener(type, fn) { docHandlers.set(type, fn); },
    removeEventListener() {},
  };
  const win = {
    location: { search: '', hash: '' }, innerWidth: 960, innerHeight: 540,
    matchMedia: () => ({ matches: false }),
    addEventListener(type, fn) {
      if (!windowHandlers.has(type)) windowHandlers.set(type, []);
      windowHandlers.get(type).push(fn);
    },
    removeEventListener() {},
  };

  let nowMs = 1000;
  const fxOps = [];
  const fxCtx = {
    save() {}, restore() {}, clearRect() {}, beginPath() {}, closePath() {},
    moveTo(x, y) { fxOps.push(['M', x, y]); }, lineTo(x, y) { fxOps.push(['L', x, y]); },
    arc(x, y, r) { fxOps.push(['arc', x, y, r]); },
    roundRect() {}, fill() {}, stroke() { fxOps.push(['stroke']); },
    fillRect(x, y, w, h) { fxOps.push(['fillRect', x, y, w, h]); },
    strokeRect(x, y, w, h) { fxOps.push(['strokeRect', x, y, w, h]); },
    clip() {}, fillText() {}, measureText: t => ({ width: String(t).length * 7 }),
    setLineDash() {}, createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };

  const sent = [];
  const cameraOperations = [];
  const noop = () => {};

  // Deterministic orthographic-like projection: x -> 40 + x*40, z -> 40 + z*30 - y*12
  const project = (x, y, z) => ({ x: 40 + x * 40, y: 40 + z * 30 - y * 12 });
  const pickTile = p => {
    const x = Math.round((p.x - 40) / 40);
    const z = Math.round((p.y - 40) / 30);
    const w = runInContext('W', ctx), h = runInContext('H', ctx);
    return x >= 0 && x < w && z >= 0 && z < h ? { x, z } : null;
  };

  const ctx = createContext({
    console, Math, Date, Map, Set, WeakSet, WeakMap, Array, Object, Number, String, Boolean, JSON, Error, RegExp,
    Uint8Array, Uint32Array, Int32Array, Float64Array, Float32Array,
    performance: { now: () => nowMs },
    setTimeout: () => 1, clearTimeout: noop, requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    window: win, document: doc,
    screen: { orientation: { type: 'landscape-primary', addEventListener: noop } },
    navigator: { maxTouchPoints: 0, userAgent: 'node' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    BENCHMARK_BUILD: { commit: 'rts-ctrl-01-test', dirty: false, buildId: 'INT-ACT-I-01-P02-C01-RTS01' },
    $, canvas, stage, gameRoot, fxCtx,
    playableView: { left: 0, top: 0, w: 960, h: 540 },
    viewportNeedsMeasure: false,
    cameraRig: { x: 0, z: 0, yaw: 0.675, span: 16.6 },
    cameraOperations,
    panCameraPixels: (a, b) => cameraOperations.push(['pan', a.x, a.y, b.x, b.y]),
    zoomCameraAt: (s, p) => cameraOperations.push(['zoom', s, p.x, p.y]),
    turnCamera: d => cameraOperations.push(['turn', d]),
    moveCameraKeys: (x, z) => cameraOperations.push(['keys', x, z]),
    resetCameraView: () => cameraOperations.push(['reset']),
    toggleCameraFollow: () => cameraOperations.push(['follow']),
    centerCameraOnSquad: id => { cameraOperations.push(['center', id]); return true; },
    updateCameraPose: noop,
    cancelCameraCenter: noop,
    stopCameraFollow: noop,
    resize: noop,
    measurePlayableView: noop,
    applyStageMap: mapId => {
      const m = runInContext(`typeof POINT_CONTROL_MAPS!=='undefined'?POINT_CONTROL_MAPS[${JSON.stringify(mapId)}]:null`, ctx);
      if (!m) return;
      ctx.activeMapId = m.id; ctx.W = m.width; ctx.H = m.height;
      ctx.MAP_CENTER = m.center; ctx.CRYSTAL_TILE = m.crystalTile;
      ctx.obstacles = m.obstacles; ctx.heights = m.heights;
    },
    project, pickTile,
    canvasPos: e => {
      if (ctx.virtualCursor?.active) return { x: ctx.virtualCursor.x, y: ctx.virtualCursor.y };
      return { x: e.clientX ?? 0, y: e.clientY ?? 0 };
    },
    toastEl: $('toast'), toastTimeout: 0,
    dirty: false, selected: -1, uiStamp: '', cardsStamp: '', lastTime: 1000,
    hover: null, pointerDown: null, hold: null, trainingPlacementArmed: false,
    localMoveTargets: new Map(),
    selectedSquadIds: new Set(),
    colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
    ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
    renderResolutionPreference: 'auto',
    benchmarkRun: null,
    renderer: { shadowMap: { enabled: true, needsUpdate: false } },
    sun: { castShadow: true },
    shadowReceivers: [],
    shadowsEnabled: true,
    selectiveShadowReceiversEnabled: true,
    instancedSilhouettesEnabled: true,
    individualAnimationMode: 'warband-anchoring',
    applySilhouetteRenderingMode: noop,
    applyRenderResolution: noop,
    setShadowsEnabled: noop,
    ceramicPortrait: () => '',
    blendHex: c => c,
    addRenderResolutionOptions: noop,
    tileCompressionAt: () => 0,
    clearWalkingVisuals: noop,
    tintGroundTile: noop,
    shouldDrawOwnedPath: s => !!s && s.alive && !s.retired && s.owner === ctx.net.slot,
    p2pSend: (channel, payload, peer) => { sent.push({ channel, payload: plain(payload), peer }); return true; },
    syncHUD: noop, renderFlow: noop, makeCards: noop, updateCards: noop, updateTacticalDock: noop,
    notify: noop, lobbyButtons: noop, netLabel: noop, presentGuestAuthority: noop,
    showcaseCommandAt: noop, showcaseHome: noop, showcaseKeyCommand: noop, closeVisualShowcase: noop,
    renderTrainingEventLog: noop, trainingSpawnAt: noop, isTrainingGround: () => false,
    sendFocusMessage: noop, enterViewerFocus: () => false, stopViewerFocus: noop,
    finishHold: noop,
    BUILD_MODE: 'multiplayer',
    PROTOCOL: 438,
    HERO_FOCUS_VERSION: 3,
    GROUP_DESTINATION_GAP: 1.05,
    MAX_CONTROL_GROUPS: 5,
    DOUBLE_SELECT_MS: 380,
    TACTICAL_KEYBINDS: { z: 'attackMove', x: 'defend' },
    FORMATION_KEY_MODIFIER: 'shiftKey',
    fkeys: { z: 'shield', x: 'balanced', c: 'spear' },
    FOCUS_MOVE_KEYS: new Set(['w', 'a', 's', 'd']),
    DESKTOP_CAMERA_WASD_KEYS: new Set(['w', 'a', 's', 'd']),
    desktopCameraKeys: new Set(),
    clearDesktopCameraKeys: noop,
    cancelDesktopEdgePan: noop,
    updateDesktopEdgePointer: noop,
    desktopCameraNav: {
      edgePanEnabled: true, edgePanSpeed: 13.5, wasdPanEnabled: true, wasdPanSpeed: 13.5,
      middleDragEnabled: true, dragSensitivity: 1.0, fullscreenConfineEnabled: true,
    },
    virtualCursor: {
      active: false, x: 480, y: 270, overHud: false, hoverEl: null,
      userDismissed: false, lockDenied: false, consecutiveTransientFailures: 0,
      programmaticRelease: false, programmaticReleaseUntil: 0,
      lastReleaseAt: 0, lastUnlockAt: 0, lastEscapeAt: 0, lastFailureAt: 0,
      lastHandledReqId: null, lastHandledReqAt: 0, pendingLockRequest: null, pendingSeed: null,
    },
    moveVirtualCursorBy: (dx, dy) => {
      const vc = ctx.virtualCursor;
      vc.x = Math.max(0, Math.min(ctx.playableView.w - 1, vc.x + dx));
      vc.y = Math.max(0, Math.min(ctx.playableView.h - 1, vc.y + dy));
      return { x: vc.x, y: vc.y };
    },
    syncVirtualCursorElement: noop,
    cameraDiagLog: noop,
    setDesktopCameraConfig: patch => Object.assign(ctx.desktopCameraNav, patch),
    getDesktopCameraDiagnostics: () => ({}),
    net: {
      mode: 'solo', slot: 0, session: 1, navigationVersion: 2, manualTargetVersion: 1, tacticalVersion: 1,
      manualTargetSupported: true, tacticalSupported: true,
      nextMoveSeq: 0, focusEpoch: null, lastFocusSerial: 0, lastLoneCastSerial: 0, focusSeq: 0,
      peers: new Map(), members: [{ slot: 0, name: 'Host' }], focusPeers: new Map(),
      pendingMoves: new Map(), pendingTargets: new Map(), remoteTargets: new Map(),
      disconnectedRunPeers: new Map(), snapshotTransfers: new Map(),
      frameFatal: false, frameRecovery: null, hostPeer: null,
    },
    acts: {
      state: { onMessage: null }, cmd: { onMessage: null }, focus: { onMessage: null },
      hello: { onMessage: null }, welcome: { onMessage: null }, roster: { onMessage: null },
      reject: { onMessage: null }, orderAck: { onMessage: null },
    },
    listen: (label, fn) => fn,
    syncPerformanceLabAccess: noop,
    formationLayout: () => ({ soldiers: [[0, 0], [0, 0], [0, 0], [0, 0]], hero: [0, 0] }),
    formationMemberOffset: () => ({ x: 0, z: 0 }),
    stanceLocalOffset: () => [0, 0],
    turnHopHeight: () => 0,
    stopFailedFrame: (label, err) => { throw err; },
    runLocalMutation: (label, fn, ...args) => fn(...args),
    localMutationHandler: (label, fn) => fn,
  });

  // Load core engine parts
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

  // Also load drawTargetRingAt, drawManualTargetOrder, drawOwnedPaths, drawRtsDragOverlay from Part 04
  const part04 = readPart('04_world_camera_and_rendering.part');
  const extractFn = (src, name) => {
    const start = src.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `found function ${name}`);
    let depth = 0, i = src.indexOf('{', start);
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
    }
    throw new Error(`unclosed ${name}`);
  };
  for (const fn of ['drawTargetRingAt', 'drawManualTargetOrder', 'drawOwnedPaths', 'drawRtsDragOverlay']) {
    runInContext(extractFn(part04, fn), ctx, { filename: `04:${fn}` });
  }

  // Load packState, useGuestState, and registerHostHandlers helper from Part 06
  const part06 = readPart('06_multiplayer_transport_and_sync.part');
  const p6Start = part06.indexOf('const SQUAD_WIRE_KEYS=');
  const p6End = part06.indexOf('function guestReconnectCountdown');
  runInContext(part06.slice(p6Start, p6End), ctx, { filename: '06_sync_slice' });
  const hStart = part06.indexOf('const handleHostCommandInCurrentContext=');
  const hEnd = part06.indexOf('acts.orderAck.onMessage=', hStart);
  runInContext(`(function(){${part06.slice(hStart, hEnd)}})()`, ctx, { filename: '06_cmd_handlers' });

  const startFlatCombat = () => {
    runInContext(`
      activeMapId='training_ground';
      W=19;H=15;MAP_CENTER={x:9,z:7};CRYSTAL_TILE={x:9,z:12};
      obstacles=new Set();heights=Array.from({length:H},()=>Array(W).fill(0));
      navOccupancyEnabled=true;
      state=makeState([0,1]);
      state.phase='combat';
      state.wave=1;
      state.queue=[];
      state.enemies=[];
      state.squads=[];
      invalidateNavigationCache();
      clearNavSpatialGrid();
    `, ctx);
  };

  const addSquad = (owner, x, z, opts = {}) => runInContext(`(() => {
    const before = state.squads.length;
    recruit(${owner}, ${JSON.stringify(opts.archetype || 'hero')}, ${JSON.stringify(opts.type || 'vanguard')}, { position: { x: ${x}, z: ${z} }, ignoreCap: true });
    const s = state.squads[before];
    s.x = ${x}; s.z = ${z}; s.route = [];
    if (${opts.range !== undefined}) s.range = ${opts.range ?? 1};
    if (${opts.damage !== undefined}) s.damage = ${opts.damage ?? 10};
    if (${opts.hp !== undefined}) { s.hp = ${opts.hp ?? 100}; s.maxHp = ${opts.hp ?? 100}; }
    return s.id;
  })()`, ctx);

  const addEnemy = (id, x, z, hp = 80, extra = {}) => runInContext(`(() => {
    const e = {
      id: ${id}, kind: 'raider', x: ${x}, z: ${z}, hp: ${hp}, maxHp: ${hp},
      damage: ${extra.damage ?? 1}, rate: 2.0, attack: 2.0, speed: 1.5,
      heading: 0, moveVelocity: 0, route: [], flash: 0, attackPulse: 0, motion: 0,
      dormant: ${!!extra.dormant}
    };
    state.enemies.push(e);
    return e.id;
  })()`, ctx);

  const step = (ticks, dt = 0.05) => runInContext(`for(let i=0;i<${ticks};i++)updateCombatInterval(${dt});`, ctx);

  const pointer = (type, props = {}) => {
    const fn = pointerHandlers.get(type);
    assert.ok(fn, `handler ${type} exists`);
    fn({
      pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : (props.button === 2 ? 2 : props.button === 1 ? 4 : 1),
      clientX: 0, clientY: 0, movementX: 0, movementY: 0,
      altKey: false, shiftKey: false, ctrlKey: false, metaKey: false,
      cancelable: true, preventDefault() {},
      ...props,
    });
  };

  const keydown = (key, props = {}) => {
    for (const fn of windowHandlers.get('keydown') || []) {
      fn({ key, code: props.code || '', repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, isComposing: false, preventDefault() {}, ...props });
    }
  };

  const keyup = (key, props = {}) => {
    for (const fn of windowHandlers.get('keyup') || []) {
      fn({ key, code: props.code || '', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, preventDefault() {}, ...props });
    }
  };

  const windowEvent = (type, props = {}) => {
    for (const fn of windowHandlers.get(type) || []) {
      fn({
        pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : (props.button === 2 ? 2 : 1),
        clientX: 0, clientY: 0, target: $('hudOverlay'),
        altKey: false, shiftKey: false, ctrlKey: false, metaKey: false,
        cancelable: true, preventDefault() {},
        ...props,
      });
    }
  };

  return {
    ctx, pointerHandlers, windowHandlers, docHandlers, sent, fxOps, cameraOperations,
    advanceNow: ms => { nowMs += ms; },
    startFlatCombat, addSquad, addEnemy, step, pointer, keydown, keyup, windowEvent, project,
  };
}

test('RTS-CTRL-01 B01: Shift command queue executes move/attack sequentially, skips invalid targets, respects capacity & hold/replace clearing', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 2, 7, { type: 'archer', range: 4.5, damage: 45 });
  const e1 = h.addEnemy(101, 10, 7, 35);
  const eDead = h.addEnemy(102, 12, 7, 35);
  const e2 = h.addEnemy(103, 14, 7, 40);
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);

  // 1) Normal RMB move + Shift+RMB chained move waypoints
  assert.equal(runInContext(`action(${s0}, {type:'move', x:5, z:7})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'move', x:5, z:4, queue:true})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'attack', targetId:${e1}, x:10, z:7, queue:true})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'attack', targetId:${eDead}, x:12, z:7, queue:true})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'move', x:8, z:4, queue:true})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'attack', targetId:${e2}, x:14, z:7, queue:true})`, h.ctx), true);

  assert.equal(runInContext(`squadById(${s0}).orderQueue.length`, h.ctx), 5, '5 orders queued behind active move');

  // Kill eDead before the squad ever reaches that queue slot
  runInContext(`state.enemies.find(e=>e.id===${eDead}).hp = 0;`, h.ctx);

  // Step until squad reaches (5,7) and transitions to (5,4)
  let visited5_7 = false, visited5_4 = false, attackedE1 = false, visited8_4 = false, attackedE2 = false;
  for (let tick = 0; tick < 500; tick++) {
    h.step(1, 0.05);
    const snap = plain(runInContext(`(() => {
      const s = squadById(${s0});
      return { x: s.x, z: s.z, order: s.tacticalOrder || null, qLen: s.orderQueue?.length || 0 };
    })()`, h.ctx));
    if (Math.hypot(snap.x - 5, snap.z - 7) < 0.15) visited5_7 = true;
    if (visited5_7 && Math.hypot(snap.x - 5, snap.z - 4) < 0.15) visited5_4 = true;
    if (visited5_4 && snap.order?.kind === 'manualAttack' && snap.order.targetId === e1) attackedE1 = true;
    if (attackedE1 && Math.hypot(snap.x - 8, snap.z - 4) < 0.15) visited8_4 = true;
    if (visited8_4 && snap.order?.kind === 'manualAttack' && snap.order.targetId === e2) { attackedE2 = true; break; }
  }
  assert.equal(visited5_7, true, 'completed first move waypoint (5,7)');
  assert.equal(visited5_4, true, 'completed queued second move waypoint (5,4) after first');
  assert.equal(attackedE1, true, 'advanced to queued attack on e1 after moves');
  assert.equal(visited8_4, true, 'safely skipped defeated queued target eDead and moved to (8,4)');
  assert.equal(attackedE2, true, 'advanced to final queued attack on e2');

  // 2) Normal non-Shift order replaces active order AND clears queue
  assert.equal(runInContext(`action(${s0}, {type:'move', x:3, z:7})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'move', x:3, z:9, queue:true})`, h.ctx), true);
  assert.equal(runInContext(`squadById(${s0}).orderQueue.length`, h.ctx), 1);
  assert.equal(runInContext(`action(${s0}, {type:'move', x:4, z:7})`, h.ctx), true);
  assert.equal(runInContext(`squadById(${s0}).orderQueue`, h.ctx), undefined, 'normal order clears queue');

  // 3) Hold clears queue and stops movement
  assert.equal(runInContext(`action(${s0}, {type:'move', x:4, z:10, queue:true})`, h.ctx), true);
  assert.equal(runInContext(`squadById(${s0}).orderQueue.length`, h.ctx), 1);
  assert.equal(runInContext(`action(${s0}, {type:'hold'})`, h.ctx), true);
  assert.equal(runInContext(`squadById(${s0}).orderQueue`, h.ctx), undefined, 'hold clears queue');
  assert.equal(runInContext(`squadById(${s0}).route.length`, h.ctx), 0, 'hold stops movement');

  // 4) Bounded queue capacity (MAX_ORDER_QUEUE = 12)
  assert.equal(runInContext(`action(${s0}, {type:'move', x:12, z:7})`, h.ctx), true);
  for (let i = 0; i < 12; i++) {
    assert.equal(runInContext(`action(${s0}, {type:'move', x:${2 + (i % 10)}, z:${2 + (i % 6)}, queue:true})`, h.ctx), true, `queue slot ${i + 1} accepted`);
  }
  assert.equal(runInContext(`action(${s0}, {type:'move', x:6, z:6, queue:true})`, h.ctx), false, '13th queued order rejected at MAX_ORDER_QUEUE');
  assert.equal(runInContext(`squadById(${s0}).orderQueue.length`, h.ctx), 12);
});

test('RTS-CTRL-01 B01: NAV-01 temporary hostile blocking never prematurely completes a queued move; lifecycle transitions clean up queues', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  // Create a 1-tile corridor along z=7 from x=2 to x=9 so hostile at x=5 strictly blocks movement.
  runInContext(`
    for (let x = 2; x <= 10; x++) { obstacles.add(x + ',6'); obstacles.add(x + ',8'); }
    invalidateNavigationCache();
  `, h.ctx);
  const s0 = h.addSquad(0, 3, 7, { type: 'vanguard', range: 1.0, damage: 1, hp: 500 });
  // Keep a distant enemy alive so removing the corridor blocker doesn't end the wave mid-test
  h.addEnemy(299, 18, 0, 5000, { damage: 0 });
  // Place enemy directly on waypoint 1 (5,7) with high HP so it temporarily blocks the corridor
  const blocker = h.addEnemy(201, 5, 7, 5000, { damage: 0 });
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);

  assert.equal(runInContext(`action(${s0}, {type:'move', x:5, z:7})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'move', x:8, z:7, queue:true})`, h.ctx), true);
  assert.equal(runInContext(`squadById(${s0}).orderQueue.length`, h.ctx), 1);

  // Step while hostile blocks (5,7)
  h.step(50, 0.05);
  const blockedState = plain(runInContext(`(() => {
    const s = squadById(${s0});
    return { x: s.x, routeLen: s.route.length, blocked: !!s.navHostileBlocked, qLen: s.orderQueue?.length || 0, q0: s.orderQueue?.[0] || null };
  })()`, h.ctx));
  assert.equal(blockedState.qLen, 1, 'queued waypoint (8,7) must NOT pop prematurely while hostile blocks (5,7)');
  assert.ok(blockedState.routeLen > 0, 'active route to (5,7) remains active while blocked');
  assert.equal(blockedState.q0.x, 8);

  // Remove the blocking hostile -> squad finishes (5,7) and THEN advances to (8,7)!
  runInContext(`state.enemies = state.enemies.filter(e => e.id !== ${blocker});`, h.ctx);
  h.step(140, 0.05);
  const afterClear = plain(runInContext(`(() => {
    const s = squadById(${s0});
    return { x: s.x, z: s.z, routeLen: s.route.length, qLen: s.orderQueue?.length || 0 };
  })()`, h.ctx));
  assert.ok(Math.hypot(afterClear.x - 8, afterClear.z - 7) < 0.1, `arrived at queued (8,7) after blocker cleared (got ${afterClear.x.toFixed(2)},${afterClear.z.toFixed(2)})`);
  assert.equal(afterClear.qLen, 0);

  // Lifecycle cleanup checks: DBNO -> Respawn -> Recovery, Hero Focus, and reset()
  assert.equal(runInContext(`action(${s0}, {type:'move', x:3, z:7})`, h.ctx), true);
  assert.equal(runInContext(`action(${s0}, {type:'move', x:8, z:7, queue:true})`, h.ctx), true);
  runInContext(`enterArmyDBNO(squadById(${s0}));`, h.ctx);
  assert.equal(runInContext(`squadById(${s0}).orderQueue`, h.ctx), undefined, 'DBNO clears orderQueue');

  // Resurrection leaves queue clean
  runInContext(`squadById(${s0}).orderQueue=[{type:'move',x:4,z:7}]; completeArmyRecovery(squadById(${s0}), true);`, h.ctx);
  assert.equal(runInContext(`squadById(${s0}).orderQueue`, h.ctx), undefined, 'completeArmyRecovery clears orderQueue');

  // Hero Focus entry (Lone Hero) clears queue
  const lone = h.addSquad(0, 4, 7, { archetype: 'lone', type: 'vanguard', hp: 500 });
  assert.equal(runInContext(`action(${lone}, {type:'move', x:3, z:7})`, h.ctx), true);
  assert.equal(runInContext(`action(${lone}, {type:'move', x:8, z:7, queue:true})`, h.ctx), true);
  assert.ok(runInContext(`!!beginHeroFocus(squadById(${lone}), 0, 'pc')`, h.ctx), 'Lone Hero enters Hero Focus');
  assert.equal(runInContext(`squadById(${lone}).orderQueue`, h.ctx), undefined, 'Hero Focus entry clears orderQueue');
  runInContext(`endHeroFocus(heroFocusSessions.get(0), 'test');`, h.ctx);

  // Campaign node travel clears queue
  runInContext(`
    startAct1Campaign([0]);
    const cid = ownSquads(0)[0].id;
    act1Campaign.unlockedNodes.push('wilderness_a');
    const u = squadById(cid);
    const ext = act1Campaign.nodeContexts.get('beachhead').extractions[0];
    u.x = ext.x; u.z = ext.z; u.lastCombatAt = -999;
    u.orderQueue = [{type:'move', x:ext.x+1, z:ext.z}];
    const res = travelCampaignOwner(0, 'wilderness_a', { extractionId: ext.id });
    if (!res.ok) throw new Error('travel failed: ' + JSON.stringify(res));
    globalThis.__travelQ = act1Campaign.nodeContexts.get('wilderness_a').state.squads.find(x => x.id === cid).orderQueue;
  `, h.ctx);
  assert.equal(h.ctx.__travelQ, undefined, 'Campaign travel clears orderQueue');
});

test('RTS-CTRL-01 B02: Desktop LMB box selection replaces LMB pan, supports Shift+LMB additive & virtual cursor, excludes enemies/foreign allies, preserves middle-mouse & touch', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 3, 5);
  const s1 = h.addSquad(0, 6, 5);
  const s2 = h.addSquad(0, 12, 5);
  const foreign = h.addSquad(1, 5, 5);
  const dead = h.addSquad(0, 4, 5);
  runInContext(`squadById(${dead}).alive = false;`, h.ctx);
  h.addEnemy(301, 5, 5, 100);
  runInContext(`replaceViewerSelection([${s2}], ${s2});`, h.ctx);

  // 1) Desktop LMB drag box around x=2..7, z=4..6 -> selects ONLY controllable friendly s0 & s1 (excludes foreign, dead, enemy, s2)
  const pStart = h.project(2, 0, 4);
  const pEnd = h.project(7, 0, 6);
  h.cameraOperations.length = 0;
  h.pointer('pointerdown', { pointerId: 10, button: 0, clientX: pStart.x, clientY: pStart.y });
  h.pointer('pointermove', { pointerId: 10, button: 0, clientX: pEnd.x, clientY: pEnd.y });
  // Mid-drag overlay should render rectangle cleanly
  h.fxOps.length = 0;
  runInContext('drawRtsDragOverlay(1);', h.ctx);
  assert.ok(h.fxOps.some(op => op[0] === 'strokeRect'), 'active LMB drag renders selection box');
  h.pointer('pointerup', { pointerId: 10, button: 0, clientX: pEnd.x, clientY: pEnd.y });

  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [s0, s1], 'LMB box selects controllable friendly armies only');
  assert.equal(h.cameraOperations.some(op => op[0] === 'pan'), false, 'desktop LMB drag never pans camera');
  assert.equal(runInContext(`squadById(${s0}).route.length`, h.ctx), 0, 'LMB drag never triggers move order');
  assert.equal(runInContext(`squadById(${s2}).route.length`, h.ctx), 0, 'LMB drag never triggers move order on previously selected squad');

  // 2) Shift + LMB drag over s2 adds s2 to existing [s0, s1]
  const pS2a = h.project(11, 0, 4), pS2b = h.project(13, 0, 6);
  h.pointer('pointerdown', { pointerId: 11, button: 0, shiftKey: true, clientX: pS2a.x, clientY: pS2a.y });
  h.pointer('pointermove', { pointerId: 11, button: 0, shiftKey: true, clientX: pS2b.x, clientY: pS2b.y });
  h.pointer('pointerup', { pointerId: 11, button: 0, shiftKey: true, clientX: pS2b.x, clientY: pS2b.y });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [s0, s1, s2], 'Shift+LMB box adds to selection');

  // 3) Middle-mouse drag and touch drag STILL pan camera cleanly without altering selection
  h.cameraOperations.length = 0;
  h.pointer('pointerdown', { pointerId: 12, button: 1, buttons: 4, clientX: 200, clientY: 200 });
  h.pointer('pointermove', { pointerId: 12, button: 1, buttons: 4, clientX: 260, clientY: 220 });
  h.pointer('pointerup', { pointerId: 12, button: 1, buttons: 0, clientX: 260, clientY: 220 });
  assert.ok(h.cameraOperations.some(op => op[0] === 'pan'), 'middle-mouse drag still pans');

  h.cameraOperations.length = 0;
  h.pointer('pointerdown', { pointerId: 13, pointerType: 'touch', button: 0, buttons: 1, clientX: 200, clientY: 200 });
  h.pointer('pointermove', { pointerId: 13, pointerType: 'touch', button: 0, buttons: 1, clientX: 250, clientY: 230 });
  h.pointer('pointerup', { pointerId: 13, pointerType: 'touch', button: 0, buttons: 0, clientX: 250, clientY: 230 });
  assert.ok(h.cameraOperations.some(op => op[0] === 'pan'), 'touch single-finger drag still pans');

  // 4) Fullscreen virtual RTS cursor LMB box selection works accurately without panning
  h.cameraOperations.length = 0;
  runInContext(`virtualCursor.active = true; virtualCursor.x = ${pS2a.x}; virtualCursor.y = ${pS2a.y}; virtualCursor.overHud = false;`, h.ctx);
  h.pointer('pointerdown', { pointerId: 14, button: 0, buttons: 1 });
  h.pointer('pointermove', { pointerId: 14, button: 0, buttons: 1, movementX: pS2b.x - pS2a.x, movementY: pS2b.y - pS2a.y });
  h.pointer('pointerup', { pointerId: 14, button: 0, buttons: 0 });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds]', h.ctx)), [s2], 'virtual cursor LMB drag box-selects s2');
  assert.equal(h.cameraOperations.some(op => op[0] === 'pan'), false, 'virtual cursor LMB drag does not pan camera');
  runInContext('virtualCursor.active = false;', h.ctx);
  assert.ok(!plain(runInContext('[...selectedSquadIds]', h.ctx)).includes(foreign));
});

test('RTS-CTRL-01 B03: RMB enemy group drag commits nearest marked target, retains commitment, advances to next nearest, ignores unmarked, supports Shift+RMB queue & empty no-op', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 2, 7, { type: 'archer', range: 4.5, damage: 45 });
  const s1 = h.addSquad(0, 2, 8, { type: 'archer', range: 4.5, damage: 45 });
  // Marked group: eNear at (5,7) and eFar at (7,7); Unmarked: eUnmarked at (12,7)
  const eNear = h.addEnemy(401, 5, 7, 500, { damage: 0 });
  const eFar = h.addEnemy(402, 7, 7, 500, { damage: 0 });
  const eUnmarked = h.addEnemy(403, 12, 7, 500, { damage: 0 });
  runInContext(`replaceViewerSelection([${s0}, ${s1}], ${s0});`, h.ctx);

  // 1) Empty RMB drag rectangle (over empty area x=1..2, z=1..2) -> issues NO order
  const emptyA = h.project(1, 0, 1), emptyB = h.project(2.5, 0, 2.5);
  h.pointer('pointerdown', { pointerId: 20, button: 2, buttons: 2, clientX: emptyA.x, clientY: emptyA.y });
  h.pointer('pointermove', { pointerId: 20, button: 2, buttons: 2, clientX: emptyB.x, clientY: emptyB.y });
  h.pointer('pointerup', { pointerId: 20, button: 2, buttons: 0, clientX: emptyB.x, clientY: emptyB.y });
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder`, h.ctx), undefined, 'empty RMB drag issues no order');
  assert.equal(runInContext(`squadById(${s0}).route.length`, h.ctx), 0, 'empty RMB drag issues no move');

  // 2) RMB drag over [eNear, eFar] -> both selected squads commit to nearest marked enemy (eNear)
  const boxA = h.project(4, 0, 6), boxB = h.project(8, 0, 8);
  h.pointer('pointerdown', { pointerId: 21, button: 2, buttons: 2, clientX: boxA.x, clientY: boxA.y });
  h.pointer('pointermove', { pointerId: 21, button: 2, buttons: 2, clientX: boxB.x, clientY: boxB.y });
  h.pointer('pointerup', { pointerId: 21, button: 2, buttons: 0, clientX: boxB.x, clientY: boxB.y });

  const o0 = plain(runInContext(`squadById(${s0}).tacticalOrder`, h.ctx));
  const o1 = plain(runInContext(`squadById(${s1}).tacticalOrder`, h.ctx));
  assert.equal(o0.kind, 'attackGroup');
  assert.deepEqual(o0.targetIds, [eNear, eFar]);
  assert.equal(o0.targetId, eNear, 's0 starts committed to nearest marked enemy');
  assert.equal(o1.targetId, eNear, 'multiple armies may target the same marked enemy');

  // 3) Move eFar and eUnmarked MUCH closer than eNear -> committed target MUST remain eNear!
  runInContext(`
    state.enemies.find(e=>e.id===${eFar}).x = 3.2;
    state.enemies.find(e=>e.id===${eUnmarked}).x = 2.8;
    state.enemies.find(e=>e.id===${eNear}).x = 6.0;
  `, h.ctx);
  h.step(5, 0.05);
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder.targetId`, h.ctx), eNear, 'retains committed target even when another marked or unmarked enemy moves closer');

  // 4) Defeat eNear -> squad automatically switches to eFar (NOT unmarked eUnmarked, even though eUnmarked is closer!)
  runInContext(`state.enemies.find(e=>e.id===${eNear}).hp = 0;`, h.ctx);
  h.step(1, 0.05);
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder.targetId`, h.ctx), eFar, 'advances to next nearest surviving marked enemy eFar');

  // 5) Defeat eFar -> attackGroup completes cleanly without adding unmarked eUnmarked!
  runInContext(`state.enemies.find(e=>e.id===${eFar}).hp = 0;`, h.ctx);
  h.step(1, 0.05);
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder`, h.ctx), undefined, 'attackGroup clears once all marked targets are defeated');

  // 6) Shift + RMB drag appends attackGroup behind an active move order
  runInContext(`state.enemies.find(e=>e.id===${eUnmarked}).z = 1;`, h.ctx);
  const e4 = h.addEnemy(404, 14, 7, 500, { damage: 0 });
  runInContext(`replaceViewerSelection([${s0}], ${s0}); action(${s0}, {type:'move', x:6, z:7});`, h.ctx);
  const gA = h.project(13, 0, 6), gB = h.project(15, 0, 8);
  h.pointer('pointerdown', { pointerId: 22, button: 2, buttons: 2, shiftKey: true, clientX: gA.x, clientY: gA.y });
  h.pointer('pointermove', { pointerId: 22, button: 2, buttons: 2, shiftKey: true, clientX: gB.x, clientY: gB.y });
  h.pointer('pointerup', { pointerId: 22, button: 2, buttons: 0, shiftKey: true, clientX: gB.x, clientY: gB.y });
  const queued = plain(runInContext(`squadById(${s0}).orderQueue`, h.ctx));
  assert.equal(queued.length, 1);
  assert.equal(queued[0].type, 'attackGroup');
  assert.deepEqual(queued[0].targetIds, [e4]);

  // Step until move finishes -> queued attackGroup activates
  h.step(100, 0.05);
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.kind`, h.ctx), 'attackGroup', 'queued attackGroup executes after move arrival');
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.targetId`, h.ctx), e4);

  // 7) Normal RMB click on empty ground replaces order; Shift+RMB click on enemy queues attack
  const tileP = h.project(1, 0, 12);
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 23, button: 2, buttons: 2, clientX: tileP.x, clientY: tileP.y });
  h.pointer('pointerup', { pointerId: 23, button: 2, buttons: 0, clientX: tileP.x, clientY: tileP.y });
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder`, h.ctx), undefined, 'normal RMB click on ground clears attackGroup');
  assert.equal(runInContext(`squadById(${s0}).route.at(-1).x`, h.ctx), 1, 'normal RMB click issues ground move');

  const e4Pos = plain(runInContext(`(() => { const e = state.enemies.find(x=>x.id===${e4}); return { x: e.x, z: e.z }; })()`, h.ctx));
  const e4P = h.project(e4Pos.x, 0.5, e4Pos.z);
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 24, button: 2, buttons: 2, shiftKey: true, clientX: e4P.x, clientY: e4P.y });
  h.pointer('pointerup', { pointerId: 24, button: 2, buttons: 0, shiftKey: true, clientX: e4P.x, clientY: e4P.y });
  assert.equal(runInContext(`squadById(${s0}).orderQueue?.[0]?.type`, h.ctx), 'attack', 'Shift+RMB click on enemy queues attack');
  assert.equal(runInContext(`squadById(${s0}).orderQueue?.[0]?.targetId`, h.ctx), e4);
});

test('RTS-CTRL-01 B04: Drag cancellation safety, zero per-frame pathfinding in queue visuals, and Host/Guest Wire v10 additive authority', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 3, 7);
  const sGuest = h.addSquad(1, 5, 7);
  const e1 = h.addEnemy(501, 10, 7, 80, { damage: 0 });
  const e2 = h.addEnemy(502, 12, 7, 80, { damage: 0 });
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);

  // 1) Escape cancels active LMB drag without changing selection or toggling pause
  let pauses = 0;
  h.ctx.$('pauseBtn').click = () => { pauses++; };
  const pA = h.project(2, 0, 6), pB = h.project(6, 0, 8);
  h.pointer('pointerdown', { pointerId: 30, button: 0, clientX: pA.x, clientY: pA.y });
  h.pointer('pointermove', { pointerId: 30, button: 0, clientX: pB.x, clientY: pB.y });
  assert.equal(runInContext('cameraGesture?.dragged', h.ctx), true);
  h.keydown('Escape');
  assert.equal(runInContext('cameraGesture', h.ctx), null, 'Escape cancels active LMB drag');
  assert.equal(pauses, 0, 'Escape cancelling drag does not toggle pause');

  // 2) Window blur cancels active RMB drag without issuing any order
  const gA = h.project(9, 0, 6), gB = h.project(13, 0, 8);
  h.pointer('pointerdown', { pointerId: 31, button: 2, buttons: 2, clientX: gA.x, clientY: gA.y });
  h.pointer('pointermove', { pointerId: 31, button: 2, buttons: 2, clientX: gB.x, clientY: gB.y });
  runInContext('handleWindowBlur();', h.ctx);
  assert.equal(runInContext('cameraGesture', h.ctx), null, 'blur cancels active RMB drag');
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder`, h.ctx), undefined, 'cancelled RMB drag issues no order');

  // 3) Queued-order visualization performs ZERO per-frame pf() calls
  runInContext(`
    action(${s0}, {type:'move', x:6, z:7});
    action(${s0}, {type:'move', x:8, z:7, queue:true});
    action(${s0}, {type:'attackGroup', targetIds:[${e1}, ${e2}], queue:true});
    let pfCalls = 0;
    const origPf = pf;
    pf = (...args) => { pfCalls++; return origPf(...args); };
    drawOwnedPaths(1);
    drawManualTargetOrder();
    pf = origPf;
    globalThis.__pfCallsDuringRender = pfCalls;
  `, h.ctx);
  assert.equal(h.ctx.__pfCallsDuringRender, 0, 'queue & target visualization must never invoke pathfinding per frame');

  // 4) Host/Guest Wire v10 additive authority & snapshot sync
  runInContext(`
    net.mode = 'host'; net.slot = 0;
    net.peers.set('peer-guest', 1);
  `, h.ctx);
  h.sent.length = 0;

  // Forged command from guest targeting Host's squad s0 MUST be rejected!
  runInContext(`acts.cmd.onMessage({ squadId: ${s0}, seq: 1, action: { type: 'attackGroup', targetIds: [${e1}, ${e2}] } }, { peerId: 'peer-guest' });`, h.ctx);
  assert.equal(h.sent.at(-1).payload.accepted, false, 'Host rejects foreign-owned attackGroup');

  // Valid guest commands: move + queued move + queued attackGroup
  runInContext(`acts.cmd.onMessage({ squadId: ${sGuest}, seq: 1, action: { type: 'move', x: 7, z: 7 } }, { peerId: 'peer-guest' });`, h.ctx);
  assert.equal(h.sent.at(-1).payload.accepted, true, 'Host accepts guest move');
  runInContext(`acts.cmd.onMessage({ squadId: ${sGuest}, seq: 2, action: { type: 'move', x: 8, z: 7, queue: true } }, { peerId: 'peer-guest' });`, h.ctx);
  assert.equal(h.sent.at(-1).payload.accepted, true, 'Host accepts guest queued move');
  runInContext(`acts.cmd.onMessage({ squadId: ${sGuest}, seq: 3, action: { type: 'attackGroup', targetIds: [${e1}, ${e2}], queue: true } }, { peerId: 'peer-guest' });`, h.ctx);
  assert.equal(h.sent.at(-1).payload.accepted, true, 'Host accepts guest queued attackGroup');

  const packet = plain(runInContext('packState()', h.ctx));
  assert.equal(packet.wireVersion, 10, 'Wire version stays strictly additive v10');
  assert.equal(packet.orderQueuesById[sGuest].length, 2, 'packState includes guest orderQueue additively');
  assert.deepEqual(packet.orderQueuesById[sGuest][1], { type: 'attackGroup', targetIds: [e1, e2] });

  // Apply snapshot onto a Guest client and verify restoration
  const g = createRtsHarness();
  g.startFlatCombat();
  runInContext(`net.mode = 'guest'; net.slot = 1; net.hostPeer = 'host'; net.manualTargetSupported = true; net.tacticalSupported = true;`, g.ctx);
  runInContext(`useGuestState(${JSON.stringify(packet)});`, g.ctx);
  const restoredQueue = plain(runInContext(`squadById(${sGuest}).orderQueue`, g.ctx));
  assert.equal(restoredQueue.length, 2, 'Guest restores queued orders from Wire v10 snapshot');
  assert.deepEqual(restoredQueue[1], { type: 'attackGroup', targetIds: [e1, e2] });

  // Also test Host transitioning guest squad into active attackGroup and syncing targetIds
  runInContext(`applyAction(${sGuest}, { type: 'attackGroup', targetIds: [${e1}, ${e2}] }, 1);`, h.ctx);
  const pkt2 = plain(runInContext('packState()', h.ctx));
  assert.equal(pkt2.tacticalOrdersById[sGuest].kind, 'attackGroup');
  assert.deepEqual(pkt2.tacticalOrdersById[sGuest].targetIds, [e1, e2]);
  runInContext(`useGuestState(${JSON.stringify(pkt2)});`, g.ctx);
  const gOrder = plain(runInContext(`squadById(${sGuest}).tacticalOrder`, g.ctx));
  assert.equal(gOrder.kind, 'attackGroup', 'Guest restores active attackGroup order');
  assert.deepEqual(gOrder.targetIds, [e1, e2], 'Guest restores active attackGroup targetIds');
});

test('RTS-CTRL-01-C01-B: Shift Attack Move queuing (LMB & RMB), mode preservation, sequential execution, combat interruption/resumption, mixed sequences, multi-army spacing, and Wire v10 guest sync', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 2, 7, { type: 'archer', range: 3.5, damage: 45 });
  const s1 = h.addSquad(0, 2, 9, { type: 'vanguard', range: 1.2, damage: 30 });
  const eMid = h.addEnemy(701, 6, 4, 35, { damage: 0 });
  h.addEnemy(799, 17, 13, 500, { damage: 0 }); // keep combat phase active after eMid is defeated
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);

  // 1) Arm Attack Move (Z), Shift+LMB waypoint A (6,7), Shift+LMB waypoint B (11,7), release Shift
  h.keydown('z', { code: 'KeyZ' });
  assert.equal(runInContext('armedTacticalMode', h.ctx), 'attackMove', 'Z arms attackMove');
  const wpA = h.project(6, 0, 7);
  const wpB = h.project(11, 0, 7);
  const wpC = h.project(11, 0, 3);
  h.pointer('pointerdown', { pointerId: 40, button: 0, buttons: 1, shiftKey: true, clientX: wpA.x, clientY: wpA.y });
  h.pointer('pointerup', { pointerId: 40, button: 0, buttons: 0, shiftKey: true, clientX: wpA.x, clientY: wpA.y });
  assert.equal(runInContext('armedTacticalMode', h.ctx), 'attackMove', 'Shift+LMB keeps attackMove armed');
  assert.deepEqual(plain(runInContext(`squadById(${s0}).tacticalOrder?.destination`, h.ctx)), { x: 6, z: 7 }, 'first Shift+LMB sets active attackMove to A');
  assert.equal(runInContext(`squadById(${s0}).orderQueue`, h.ctx), undefined, 'no extra queue entry yet for active order');

  h.pointer('pointerdown', { pointerId: 41, button: 0, buttons: 1, shiftKey: true, clientX: wpB.x, clientY: wpB.y });
  h.pointer('pointerup', { pointerId: 41, button: 0, buttons: 0, shiftKey: true, clientX: wpB.x, clientY: wpB.y });
  assert.equal(runInContext('armedTacticalMode', h.ctx), 'attackMove', 'second Shift+LMB still keeps attackMove armed');
  assert.deepEqual(plain(runInContext(`squadById(${s0}).tacticalOrder?.destination`, h.ctx)), { x: 6, z: 7 }, 'active destination A must NOT be replaced by B');
  assert.deepEqual(plain(runInContext(`squadById(${s0}).orderQueue`, h.ctx)), [{ type: 'tactical', mode: 'attackMove', x: 11, z: 7 }], 'B is queued as attackMove behind A');

  // Releasing Shift disarms cleanly without altering active or queued orders
  h.keyup('Shift');
  assert.equal(runInContext('armedTacticalMode', h.ctx), 'neutral', 'releasing Shift disarms tactical mode');

  // 2) Step through A: squad engages en-route enemy eMid (6,4), kills it, resumes A (6,7), then advances to B (11,7)
  let visitedA = false, engagedMid = false;
  for (let i = 0; i < 420; i++) {
    h.step(1, 0.05);
    const snap = plain(runInContext(`(() => { const s = squadById(${s0}); return { x: s.x, z: s.z, stage: s.tacticalOrder?.stage, arrived: !!s.tacticalOrder?.arrived, dest: s.tacticalOrder?.destination, qLen: s.orderQueue?.length || 0, eHp: state.enemies.find(e=>e.id===${eMid})?.hp ?? 0 }; })()`, h.ctx));
    if (snap.stage === 'engage') engagedMid = true;
    if (Math.hypot(snap.x - 6, snap.z - 7) < 0.25) visitedA = true;
    if (visitedA && Math.hypot(snap.x - 11, snap.z - 7) < 0.05 && snap.arrived && snap.qLen === 0) break;
  }
  assert.equal(engagedMid, true, 'attackMove engages enemy encountered along the route');
  assert.equal(visitedA, true, 'squad reaches intermediate attackMove destination A without skipping it');
  assert.equal(runInContext(`(state.enemies.find(e=>e.id===${eMid})?.hp ?? 0) <= 0`, h.ctx), true, 'en-route enemy was defeated');
  const afterAB = plain(runInContext(`(() => { const s = squadById(${s0}); return { x: s.x, z: s.z, qLen: s.orderQueue?.length || 0, arrived: s.tacticalOrder?.arrived }; })()`, h.ctx));
  assert.ok(Math.hypot(afterAB.x - 11, afterAB.z - 7) < 0.15, 'squad sequentially arrives at queued attackMove destination B');
  assert.equal(afterAB.qLen, 0, 'queue drains after B completes');
  assert.equal(afterAB.arrived, true, 'final attackMove remains arrived');

  // 3) Mixed sequence: Move -> Attack Move -> Move (verifies finished attackMove yields to queued Move without pulling back)
  const pM1 = h.project(9, 0, 7);
  const pAM = h.project(9, 0, 4);
  const pM2 = h.project(6, 0, 4);
  h.advanceNow(150);
  // Ordinary RMB move to (9,7)
  h.pointer('pointerdown', { pointerId: 42, button: 2, buttons: 2, clientX: pM1.x, clientY: pM1.y });
  h.pointer('pointerup', { pointerId: 42, button: 2, buttons: 0, clientX: pM1.x, clientY: pM1.y });
  // Arm Z + Shift+RMB Attack Move to (9,4)
  h.keydown('z', { code: 'KeyZ' });
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 43, button: 2, buttons: 2, shiftKey: true, clientX: pAM.x, clientY: pAM.y });
  h.pointer('pointerup', { pointerId: 43, button: 2, buttons: 0, shiftKey: true, clientX: pAM.x, clientY: pAM.y });
  assert.equal(runInContext('armedTacticalMode', h.ctx), 'attackMove', 'Shift+RMB keeps attackMove armed');
  h.keyup('Shift');
  assert.equal(runInContext('armedTacticalMode', h.ctx), 'neutral', 'Shift keyup disarms after Shift+RMB');
  // Shift+RMB ordinary Move to (6,4)
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 44, button: 2, buttons: 2, shiftKey: true, clientX: pM2.x, clientY: pM2.y });
  h.pointer('pointerup', { pointerId: 44, button: 2, buttons: 0, shiftKey: true, clientX: pM2.x, clientY: pM2.y });

  const mixedQ = plain(runInContext(`squadById(${s0}).orderQueue`, h.ctx));
  assert.deepEqual(mixedQ, [
    { type: 'tactical', mode: 'attackMove', x: 9, z: 4 },
    { type: 'move', x: 6, z: 4 },
  ], 'Move -> Attack Move -> Move queues both entries with preserved types');

  let hitM1 = false, hitAM = false;
  for (let i = 0; i < 360; i++) {
    h.step(1, 0.05);
    const s = plain(runInContext(`(() => { const u = squadById(${s0}); return { x: u.x, z: u.z, kind: u.tacticalOrder?.kind || null, qLen: u.orderQueue?.length || 0, rLen: u.route.length }; })()`, h.ctx));
    if (Math.hypot(s.x - 9, s.z - 7) < 0.25) hitM1 = true;
    if (hitM1 && Math.hypot(s.x - 9, s.z - 4) < 0.25) hitAM = true;
    if (hitAM && Math.hypot(s.x - 6, s.z - 4) < 0.15 && s.rLen === 0 && s.qLen === 0) break;
  }
  assert.equal(hitM1, true, 'mixed sequence reaches initial Move tile');
  assert.equal(hitAM, true, 'mixed sequence reaches intermediate Attack Move tile');
  const endMixed = plain(runInContext(`(() => { const u = squadById(${s0}); return { x: u.x, z: u.z, order: u.tacticalOrder || null }; })()`, h.ctx));
  assert.ok(Math.hypot(endMixed.x - 6, endMixed.z - 4) < 0.15, 'mixed sequence finishes at final Move tile');
  assert.equal(endMixed.order, null, 'final ordinary Move clears prior finished attackMove tacticalOrder');

  // 4) Standard non-Shift replacement clears existing queue & replaces order
  h.keydown('z', { code: 'KeyZ' });
  h.pointer('pointerdown', { pointerId: 45, button: 0, buttons: 1, shiftKey: true, clientX: wpA.x, clientY: wpA.y });
  h.pointer('pointerup', { pointerId: 45, button: 0, buttons: 0, shiftKey: true, clientX: wpA.x, clientY: wpA.y });
  h.pointer('pointerdown', { pointerId: 46, button: 0, buttons: 1, shiftKey: true, clientX: wpB.x, clientY: wpB.y });
  h.pointer('pointerup', { pointerId: 46, button: 0, buttons: 0, shiftKey: true, clientX: wpB.x, clientY: wpB.y });
  assert.equal(runInContext(`squadById(${s0}).orderQueue.length`, h.ctx), 1);
  // Non-shift LMB replaces immediately and disarms
  h.pointer('pointerdown', { pointerId: 47, button: 0, buttons: 1, shiftKey: false, clientX: wpC.x, clientY: wpC.y });
  h.pointer('pointerup', { pointerId: 47, button: 0, buttons: 0, shiftKey: false, clientX: wpC.x, clientY: wpC.y });
  assert.equal(runInContext('armedTacticalMode', h.ctx), 'neutral', 'non-Shift click disarms tactical mode');
  assert.equal(runInContext(`squadById(${s0}).orderQueue`, h.ctx), undefined, 'non-Shift click clears queued orders');
  assert.deepEqual(plain(runInContext(`squadById(${s0}).tacticalOrder?.destination`, h.ctx)), { x: 11, z: 3 }, 'non-Shift click replaces destination');

  // 5) Multi-army Shift Attack Move destination spacing
  runInContext(`replaceViewerSelection([${s0}, ${s1}], ${s0});`, h.ctx);
  h.keydown('z', { code: 'KeyZ' });
  const multiA = h.project(12, 0, 8), multiB = h.project(15, 0, 8);
  h.pointer('pointerdown', { pointerId: 48, button: 0, buttons: 1, shiftKey: true, clientX: multiA.x, clientY: multiA.y });
  h.pointer('pointerup', { pointerId: 48, button: 0, buttons: 0, shiftKey: true, clientX: multiA.x, clientY: multiA.y });
  h.pointer('pointerdown', { pointerId: 49, button: 0, buttons: 1, shiftKey: true, clientX: multiB.x, clientY: multiB.y });
  h.pointer('pointerup', { pointerId: 49, button: 0, buttons: 0, shiftKey: true, clientX: multiB.x, clientY: multiB.y });
  h.keyup('Shift');
  const d0 = plain(runInContext(`squadById(${s0}).orderQueue?.[0]`, h.ctx));
  const d1 = plain(runInContext(`squadById(${s1}).orderQueue?.[0]`, h.ctx));
  assert.equal(d0.type, 'tactical'); assert.equal(d0.mode, 'attackMove');
  assert.equal(d1.type, 'tactical'); assert.equal(d1.mode, 'attackMove');
  assert.ok(Math.hypot(d0.x - d1.x, d0.z - d1.z) >= 1.0, 'multi-army queued attackMove assigns distinct spaced tiles');

  // 6) Host/Guest Wire v10 validation of queued attackMove orders
  const sGuest = h.addSquad(1, 3, 11);
  runInContext(`net.mode = 'host'; net.slot = 0; net.peers.set('peer-g', 1);`, h.ctx);
  h.sent.length = 0;
  runInContext(`acts.cmd.onMessage({ squadId: ${sGuest}, seq: 1, action: { type: 'tactical', mode: 'attackMove', x: 7, z: 11 } }, { peerId: 'peer-g' });`, h.ctx);
  assert.equal(h.sent.at(-1).payload.accepted, true, 'Host accepts guest initial attackMove');
  runInContext(`acts.cmd.onMessage({ squadId: ${sGuest}, seq: 2, action: { type: 'tactical', mode: 'attackMove', x: 11, z: 11, queue: true } }, { peerId: 'peer-g' });`, h.ctx);
  assert.equal(h.sent.at(-1).payload.accepted, true, 'Host accepts guest queued attackMove');
  const pkt = plain(runInContext('packState()', h.ctx));
  assert.deepEqual(pkt.orderQueuesById[sGuest], [{ type: 'tactical', mode: 'attackMove', x: 11, z: 11 }], 'Wire v10 snapshot carries queued attackMove');
});

test('RTS-CTRL-01-C01-A: RMB enemy group targeting survives lostpointercapture, HUD-edge release, upper-body box drags, and fractional DPI rect', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 3, 7, { type: 'archer', range: 4.5, damage: 30 });
  const s1 = h.addSquad(0, 3, 9, { type: 'vanguard', range: 1.2, damage: 30 });
  const e1 = h.addEnemy(801, 9, 6, 80, { damage: 0 });
  const e2 = h.addEnemy(802, 11, 6, 80, { damage: 0 });
  runInContext(`replaceViewerSelection([${s0}, ${s1}], ${s0});`, h.ctx);

  // 1) lostpointercapture mid-drag + release over HUD (window pointerup) must STILL mark and attack enclosed enemies
  const e1P = h.project(9, 0.52, 6), e2P = h.project(11, 0.52, 6);
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 60, button: 2, buttons: 2, clientX: e1P.x - 30, clientY: e1P.y - 30 });
  h.pointer('pointermove', { pointerId: 60, button: 2, buttons: 2, clientX: e1P.x + 10, clientY: e1P.y + 10 });
  // Simulate capture drop (even with buttons: 0 as some browsers emit on lostpointercapture)
  h.pointer('lostpointercapture', { pointerId: 60, button: 2, buttons: 0 });
  assert.ok(runInContext('cameraGesture?.groupTarget', h.ctx), 'lostpointercapture does NOT cancel active mouse RMB drag');
  // Continue drag & release over HUD via window capture listeners
  h.windowEvent('pointermove', { pointerId: 60, button: 2, buttons: 2, clientX: e2P.x + 30, clientY: e2P.y + 30 });
  h.windowEvent('pointerup', { pointerId: 60, button: 2, buttons: 0, clientX: e2P.x + 30, clientY: e2P.y + 30 });

  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.kind`, h.ctx), 'attackGroup', 'HUD-released RMB drag issues attackGroup to squad 0');
  assert.equal(runInContext(`squadById(${s1}).tacticalOrder?.kind`, h.ctx), 'attackGroup', 'HUD-released RMB drag issues attackGroup to squad 1');
  assert.deepEqual(plain(runInContext(`squadById(${s0}).tacticalOrder?.targetIds`, h.ctx)), [e1, e2]);

  // 2) Tight drag touching only an enemy's upper bodyPickEllipse still captures that enemy
  runInContext(`clearTacticalOrder(squadById(${s0})); clearTacticalOrder(squadById(${s1}));`, h.ctx);
  const area = plain(runInContext(`bodyPickEllipse(9, 0, 6, 1, false, false)`, h.ctx));
  // Place box strictly above e1's center/base points but intersecting the top edge of its body ellipse
  const tightHits = plain(runInContext(`liveEnemiesInRect({x:${area.center.x - 6},y:${area.center.y - area.ry - 4}},{x:${area.center.x + 6},y:${area.center.y - area.ry + 3}}).map(e=>e.id)`, h.ctx));
  assert.deepEqual(tightHits, [e1], 'body-ellipse intersection matches tight upper-silhouette drags');

  // 3) Fractional rect.left / rect.top (e.g., Windows 125% DPI) never cancels active drag via canvasPos
  let resizeCalls = 0;
  h.ctx.resize = () => { resizeCalls++; runInContext('cancelViewportGestures()', h.ctx); };
  h.ctx.canvas.getBoundingClientRect = () => ({ left: 0.4, top: 0.4, width: 960.2, height: 540.2, right: 960.6, bottom: 540.6 });
  h.ctx.playableView = { left: 0, top: 0, w: 960, h: 540 };
  h.ctx.viewportNeedsMeasure = false;
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 61, button: 2, buttons: 2, clientX: e1P.x - 25, clientY: e1P.y - 25 });
  h.pointer('pointermove', { pointerId: 61, button: 2, buttons: 2, clientX: e2P.x + 25, clientY: e2P.y + 25 });
  h.pointer('pointerup', { pointerId: 61, button: 2, buttons: 0, clientX: e2P.x + 25, clientY: e2P.y + 25 });
  assert.equal(resizeCalls, 0, 'fractional DPI rect.left/top does not trigger spurious resize/cancelViewportGestures');
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.kind`, h.ctx), 'attackGroup', 'RMB drag completes cleanly under fractional DPI rect');
});

test('RTS-CTRL-01-C02-A: Dormant encounter enemy targeting (all Act I optional camps, no premature activation, archer/melee approach, mixed active+dormant, Shift queue, unreachable safety, and Wire v10 Guest snapshot)', () => {
  const h = createRtsHarness();
  runInContext(`startAct1Campaign([0]);`, h.ctx);

  // Verify all 4 Act I optional dormant sites + 3 active mandatory objectives exist and start with expected dormancy
  const checkNodeSites = (nodeId, expectedDormantSiteIds, expectedActiveObjIds) => {
    const info = plain(runInContext(`withCampaignNodeContext(${JSON.stringify(nodeId)}, () => ({
      dormantSites: (state.pointControl?.sites || []).filter(s => s.status === 'dormant' && !s.cleared).map(s => ({ id: s.id, count: s.dormantEnemies.length, ids: s.dormantEnemies.map(d => d.id) })),
      activeObjs: (state.pointControl?.objectives || []).filter(o => o.role === 'mandatory').map(o => o.id),
      activeEnemiesCount: state.enemies.filter(e => e.hp > 0).length,
      targetableCount: allTargetableEnemies().length,
    }))`, h.ctx));
    for (const sid of expectedDormantSiteIds) {
      const site = info.dormantSites.find(s => s.id === sid);
      assert.ok(site && site.count > 0, `${nodeId}:${sid} starts dormant with visible defenders`);
    }
    for (const oid of expectedActiveObjIds) {
      assert.ok(info.activeObjs.includes(oid), `${nodeId}:${oid} mandatory objective present`);
    }
    assert.ok(info.targetableCount > info.activeEnemiesCount, `${nodeId}: allTargetableEnemies includes dormant defenders without mutating state.enemies`);
    return info;
  };
  // Ensure all 4 Act I nodes are instantiated and inspected
  runInContext(`ensureCampaignNodeContext('wilderness_a'); ensureCampaignNodeContext('wilderness_b'); ensureCampaignNodeContext('eastern_front');`, h.ctx);
  checkNodeSites('beachhead', ['bh-cache'], ['bh-ridge']);
  checkNodeSites('wilderness_a', ['wla-raider-camp', 'wla-hollow-stash'], ['wla-crossing']);
  checkNodeSites('wilderness_b', ['wlb-raider-camp', 'wlb-hollow-stash'], ['wlb-crossing']);
  checkNodeSites('eastern_front', ['fo-armory'], ['fo-gate', 'fo-citadel']);

  // 1) Beachhead Sunken Cache (bh-cache): RMB drag from outside activation radius using RANGED Archer + Melee Warband
  const bhSetup = plain(runInContext(`(() => {
    const site = state.pointControl.sites.find(s => s.id === 'bh-cache');
    const defs = site.dormantEnemies.map(d => ({ id: d.id, x: d.x, z: d.z }));
    const squads = state.squads.filter(s => s.owner === 0 && s.alive);
    for (const s of squads) { s.damage = 45; s.hp = 400; s.maxHp = 400; }
    // Ensure all squads start well outside bh-cache activation radius (6 tiles)
    const farDist = Math.min(...squads.map(s => Math.hypot(s.x - site.x, s.z - site.z)));
    replaceViewerSelection(squads.map(s => s.id), squads[0].id);
    return { site: { id: site.id, x: site.x, z: site.z, r: site.activationRadius }, defs, squadIds: squads.map(s => s.id), farDist, activeBefore: state.enemies.length };
  })()`, h.ctx));
  assert.ok(bhSetup.farDist > bhSetup.site.r + 1, 'starting armies begin outside bh-cache activation radius');

  // Drag RMB around all bh-cache dormant defenders
  const pts = bhSetup.defs.map(d => h.project(d.x, 0.52, d.z));
  const minX = Math.min(...pts.map(p => p.x)) - 25, maxX = Math.max(...pts.map(p => p.x)) + 25;
  const minY = Math.min(...pts.map(p => p.y)) - 25, maxY = Math.max(...pts.map(p => p.y)) + 25;
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 70, button: 2, buttons: 2, clientX: minX, clientY: minY });
  h.pointer('pointermove', { pointerId: 70, button: 2, buttons: 2, clientX: maxX, clientY: maxY });
  h.pointer('pointerup', { pointerId: 70, button: 2, buttons: 0, clientX: maxX, clientY: maxY });

  const afterMark = plain(runInContext(`(() => {
    const site = state.pointControl.sites.find(s => s.id === 'bh-cache');
    return {
      siteStatus: site.status,
      dormantLen: site.dormantEnemies.length,
      activeEnemiesLen: state.enemies.length,
      orders: state.squads.map(s => ({ id: s.id, kind: s.tacticalOrder?.kind, targetId: s.tacticalOrder?.targetId, targetIds: s.tacticalOrder?.targetIds, routeLen: s.route.length })),
    };
  })()`, h.ctx));
  assert.equal(afterMark.siteStatus, 'dormant', 'marking dormant defenders MUST NOT prematurely activate the encounter');
  assert.equal(afterMark.dormantLen, bhSetup.defs.length, 'dormant defenders stay archived in site.dormantEnemies');
  assert.equal(afterMark.activeEnemiesLen, bhSetup.activeBefore, 'dormant defenders are NOT added to state.enemies upon marking');
  const expectedIds = bhSetup.defs.map(d => d.id).sort((a, b) => a - b);
  for (const o of afterMark.orders) {
    assert.equal(o.kind, 'attackGroup', `army ${o.id} accepted attackGroup on dormant defenders`);
    assert.deepEqual([...o.targetIds].sort((a, b) => a - b), expectedIds, `army ${o.id} marked all dormant defenders`);
    assert.ok(o.routeLen > 0, `army ${o.id} began marching toward marked dormant defenders`);
  }

  // Verify drawManualTargetOrder renders target rings immediately while site is STILL dormant
  h.fxOps.length = 0;
  runInContext('drawManualTargetOrder();', h.ctx);
  assert.ok(h.fxOps.some(op => op[0] === 'stroke'), 'target rings render immediately on marked dormant defenders');

  // Step combat: armies approach, naturally trigger proximity activation, retain IDs seamlessly, and defeat all 3 defenders!
  let activatedNaturally = false, retainedAcrossActivation = false, clearedDefenders = false;
  for (let i = 0; i < 900; i++) {
    h.step(1, 0.05);
    const snap = plain(runInContext(`(() => {
      const site = state.pointControl.sites.find(s => s.id === 'bh-cache');
      const liveMarked = state.enemies.filter(e => ${JSON.stringify(expectedIds)}.includes(e.id) && e.hp > 0);
      const anyLocked = state.squads.some(s => s.tacticalOrder?.kind === 'attackGroup' && ${JSON.stringify(expectedIds)}.includes(s.tacticalOrder.targetId));
      return { status: site.status, liveCount: liveMarked.length, dormantCount: site.dormantEnemies.length, anyLocked };
    })()`, h.ctx));
    if (!activatedNaturally && snap.status === 'active') {
      activatedNaturally = true;
      retainedAcrossActivation = snap.anyLocked && snap.liveCount > 0;
    }
    if (activatedNaturally && snap.liveCount === 0 && snap.dormantCount === 0) {
      clearedDefenders = true;
      break;
    }
  }
  assert.equal(activatedNaturally, true, 'bh-cache activated naturally upon army arrival inside activation radius');
  assert.equal(retainedAcrossActivation, true, 'armies retained continuous target identity across dormant -> active transition');
  assert.equal(clearedDefenders, true, 'armies progressed through and defeated all marked dormant defenders');

  // 2) Wilderness A: mixed active (wla-crossing) + dormant (wla-raider-camp) attackGroup + Shift-queued dormant attack (wla-hollow-stash) + Host/Guest Wire v10 snapshot
  const h2 = createRtsHarness();
  runInContext(`startAct1Campaign([0, 1]); ensureCampaignNodeContext('wilderness_a');`, h2.ctx);
  const wlCheck = plain(runInContext(`withCampaignNodeContext('wilderness_a', () => {
    const camp = state.pointControl.sites.find(s => s.id === 'wla-raider-camp');
    const stash = state.pointControl.sites.find(s => s.id === 'wla-hollow-stash');
    const activeE = state.enemies.find(e => e.hp > 0);
    const campDef = camp.dormantEnemies[0];
    const stashDef = stash.dormantEnemies[0];
    recruit(0, 'hero', 'archer', { position: { x: 7, z: 12 }, ignoreCap: true });
    const s0 = state.squads[state.squads.length - 1];
    s0.range = 4.5; s0.damage = 40;
    replaceViewerSelection([s0.id], s0.id);

    // Mixed active + dormant attackGroup
    const mixedOk = applyAction(s0.id, { type: 'attackGroup', targetIds: [activeE.id, campDef.id] }, 0);
    const mixedOrder = JSON.parse(JSON.stringify(s0.tacticalOrder));
    const campStatusAfterMix = camp.status;

    // Shift-queued explicit RMB attack against dormant wla-hollow-stash defender
    const qOk = applyAction(s0.id, { type: 'attack', targetId: stashDef.id, x: Math.round(stashDef.x), z: Math.round(stashDef.z), queue: true }, 0);
    const stashStatusAfterQueue = stash.status;
    const queuedEntry = JSON.parse(JSON.stringify(s0.orderQueue));

    // Unreachable dormant defender: wall off entire stash activation perimeter so even ranged archers cannot reach inside
    const cx = Math.round(stash.x), cz = Math.round(stash.z);
    for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) {
      if (Math.abs(dx) === 7 || Math.abs(dz) === 7) {
        const ox = cx + dx, oz = cz + dz;
        if (ox >= 0 && ox < W && oz >= 0 && oz < H) obstacles.add(ox + ',' + oz);
      }
    }
    invalidateNavigationCache();
    applyAction(s0.id, { type: 'attackGroup', targetIds: [stashDef.id, activeE.id] }, 0);
    const fallbackTarget = s0.tacticalOrder?.targetId;

    // Host/Guest Wire v10 additive pointControl snapshot includes dormantEnemies cleanly
    const pkt = packState();
    const snapCamp = pkt.pointControl.sites.find(s => s.id === 'wla-raider-camp');

    // Host validates Campaign node isolation: stale-node Guest command tagged 'beachhead' cannot target 'wilderness_a' dormant defender
    net.mode = 'host'; net.slot = 0; net.peers.set('peer-g', 1);
    act1Campaign.activeNodeId = 'wilderness_a';
    act1Campaign.ownerNode[1] = 'wilderness_a';
    recruit(1, 'hero', 'vanguard', { position: { x: 8, z: 12 }, ignoreCap: true });
    const sGuest = state.squads[state.squads.length - 1];
    acts.cmd.onMessage({ squadId: sGuest.id, seq: 1, nodeId: 'beachhead', action: { type: 'attackGroup', targetIds: [campDef.id] } }, { peerId: 'peer-g' });
    const crossNodeOrder = JSON.parse(JSON.stringify(sGuest.tacticalOrder || null));

    // Valid same-node Guest command on active 'wilderness_a' -> Host accepts Guest attackGroup targeting dormant camp defender!
    acts.cmd.onMessage({ squadId: sGuest.id, seq: 2, nodeId: 'wilderness_a', action: { type: 'attackGroup', targetIds: [campDef.id] } }, { peerId: 'peer-g' });
    const guestOrder = JSON.parse(JSON.stringify(sGuest.tacticalOrder || null));

    return {
      mixedOk, mixedOrder, campStatusAfterMix,
      qOk, stashStatusAfterQueue, queuedEntry,
      fallbackTarget, activeId: activeE.id, campDefId: campDef.id, stashDefId: stashDef.id,
      snapDormantIds: (snapCamp?.dormantTargets || []).map(d => d.id),
      snapLeaksArchive: Object.hasOwn(snapCamp || {}, 'dormantEnemies'),
      crossNodeOrder,
      guestOrder,
    };
  })`, h2.ctx));

  assert.equal(wlCheck.mixedOk, true, 'mixed active + dormant attackGroup accepted');
  assert.deepEqual(wlCheck.mixedOrder.targetIds, [wlCheck.activeId, wlCheck.campDefId], 'mixed attackGroup preserves both active and dormant IDs');
  assert.equal(wlCheck.campStatusAfterMix, 'dormant', 'mixed marking does not prematurely activate dormant site');
  assert.equal(wlCheck.qOk, true, 'Shift-queued attack on dormant defender accepted');
  assert.equal(wlCheck.stashStatusAfterQueue, 'dormant', 'queuing dormant attack does not prematurely activate site');
  assert.equal(wlCheck.queuedEntry[0].targetId, wlCheck.stashDefId);
  assert.equal(wlCheck.snapLeaksArchive, false, 'host-only dormantEnemies archive is NOT leaked on wire (OBJ-01C AC-06)');
  assert.ok(wlCheck.snapDormantIds.includes(wlCheck.campDefId), 'Wire v10 pointControl snapshot provides read-only dormantTargets for Guest rendering & targeting');
  assert.equal(wlCheck.crossNodeOrder, null, 'Host enforces Campaign node isolation for Guest targeting dormant defenders');
  assert.equal(wlCheck.guestOrder?.kind, 'attackGroup', 'Host accepts valid same-node Guest attackGroup targeting dormant site defender');
  assert.deepEqual(wlCheck.guestOrder?.targetIds, [wlCheck.campDefId]);
  assert.equal(wlCheck.fallbackTarget, wlCheck.activeId, 'unreachable dormant target safely skips to reachable marked target');
});

test('RTS-CTRL-01-C02-B: Desktop LMB is selection-only in neutral mode while RMB, Shift+RMB, armed Z/X LMB, rescue clicks, Training placement, and mobile touch stay intact', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 3, 7, { type: 'vanguard' });
  const s1 = h.addSquad(0, 5, 7, { type: 'archer', range: 4 });
  const e1 = h.addEnemy(901, 10, 7, 100, { damage: 0 });
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);

  // 1) Neutral desktop LMB click on empty ground -> NO movement, clears selection (C03-A)
  const groundP = h.project(7, 0, 9);
  h.pointer('pointerdown', { pointerId: 80, pointerType: 'mouse', button: 0, buttons: 1, clientX: groundP.x, clientY: groundP.y });
  h.pointer('pointerup', { pointerId: 80, pointerType: 'mouse', button: 0, buttons: 0, clientX: groundP.x, clientY: groundP.y });
  assert.equal(runInContext(`squadById(${s0}).route.length`, h.ctx), 0, 'neutral desktop LMB on ground issues NO move');
  assert.deepEqual(plain(runInContext('[...selectedSquadIds]', h.ctx)), [], 'neutral desktop LMB on empty ground clears selection under C03-A');

  // 2) Neutral desktop LMB click on enemy -> NO attack, NO movement (preserves selection)
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);
  const enemyP = h.project(10, 0.52, 7);
  h.pointer('pointerdown', { pointerId: 81, pointerType: 'mouse', button: 0, buttons: 1, clientX: enemyP.x, clientY: enemyP.y });
  h.pointer('pointerup', { pointerId: 81, pointerType: 'mouse', button: 0, buttons: 0, clientX: enemyP.x, clientY: enemyP.y });
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder`, h.ctx), undefined, 'neutral desktop LMB on enemy issues NO attack');
  assert.equal(runInContext(`squadById(${s0}).route.length`, h.ctx), 0, 'neutral desktop LMB on enemy issues NO move');
  assert.deepEqual(plain(runInContext('[...selectedSquadIds]', h.ctx)), [s0], 'neutral desktop LMB on enemy preserves selection');

  // 3) Desktop LMB click & Shift+LMB click on friendly army -> select & additive toggle
  const s1P = h.project(5, 0.55, 7);
  h.pointer('pointerdown', { pointerId: 82, pointerType: 'mouse', button: 0, buttons: 1, shiftKey: true, clientX: s1P.x, clientY: s1P.y });
  h.pointer('pointerup', { pointerId: 82, pointerType: 'mouse', button: 0, buttons: 0, shiftKey: true, clientX: s1P.x, clientY: s1P.y });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [s0, s1], 'Shift+LMB adds friendly army');

  // 4) Explicitly armed Z + LMB & Z + Shift + LMB remain functional through desktop LMB
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);
  h.keydown('z', { code: 'KeyZ' });
  const wp1 = h.project(6, 0, 9), wp2 = h.project(9, 0, 9);
  h.pointer('pointerdown', { pointerId: 83, pointerType: 'mouse', button: 0, buttons: 1, shiftKey: true, clientX: wp1.x, clientY: wp1.y });
  h.pointer('pointerup', { pointerId: 83, pointerType: 'mouse', button: 0, buttons: 0, shiftKey: true, clientX: wp1.x, clientY: wp1.y });
  h.pointer('pointerdown', { pointerId: 84, pointerType: 'mouse', button: 0, buttons: 1, shiftKey: true, clientX: wp2.x, clientY: wp2.y });
  h.pointer('pointerup', { pointerId: 84, pointerType: 'mouse', button: 0, buttons: 0, shiftKey: true, clientX: wp2.x, clientY: wp2.y });
  h.keyup('Shift');
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.kind`, h.ctx), 'attackMove', 'armed Z + LMB still executes Attack Move');
  assert.deepEqual(plain(runInContext(`squadById(${s0}).orderQueue`, h.ctx)), [{ type: 'tactical', mode: 'attackMove', x: 9, z: 9 }], 'Z + Shift + LMB still queues Attack Move');

  // Armed X + LMB defensive placement still works
  h.keydown('x', { code: 'KeyX' });
  h.pointer('pointerdown', { pointerId: 85, pointerType: 'mouse', button: 0, buttons: 1, clientX: wp1.x, clientY: wp1.y });
  h.pointer('pointerup', { pointerId: 85, pointerType: 'mouse', button: 0, buttons: 0, clientX: wp1.x, clientY: wp1.y });
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.kind`, h.ctx), 'defend', 'armed X + LMB still places Defend order');

  // 5) Desktop RMB click on ground -> move; RMB click on enemy -> explicit attack
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 86, pointerType: 'mouse', button: 2, buttons: 2, clientX: groundP.x, clientY: groundP.y });
  h.pointer('pointerup', { pointerId: 86, pointerType: 'mouse', button: 2, buttons: 0, clientX: groundP.x, clientY: groundP.y });
  assert.ok(runInContext(`squadById(${s0}).route.length`, h.ctx) > 0, 'desktop RMB click on ground issues move');
  h.advanceNow(150);
  h.pointer('pointerdown', { pointerId: 87, pointerType: 'mouse', button: 2, buttons: 2, clientX: enemyP.x, clientY: enemyP.y });
  h.pointer('pointerup', { pointerId: 87, pointerType: 'mouse', button: 2, buttons: 0, clientX: enemyP.x, clientY: enemyP.y });
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.kind`, h.ctx), 'manualAttack', 'desktop RMB click on enemy issues explicit attack');
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.targetId`, h.ctx), e1);

  // 6) Mobile touch tap on ground & enemy remains completely unchanged!
  runInContext(`action(${s0}, {type:'hold'});`, h.ctx);
  h.pointer('pointerdown', { pointerId: 88, pointerType: 'touch', button: 0, buttons: 1, clientX: groundP.x, clientY: groundP.y });
  h.pointer('pointerup', { pointerId: 88, pointerType: 'touch', button: 0, buttons: 0, clientX: groundP.x, clientY: groundP.y });
  assert.ok(runInContext(`squadById(${s0}).route.length`, h.ctx) > 0, 'mobile touch tap on ground still orders movement');
  h.pointer('pointerdown', { pointerId: 89, pointerType: 'touch', button: 0, buttons: 1, clientX: enemyP.x, clientY: enemyP.y });
  h.pointer('pointerup', { pointerId: 89, pointerType: 'touch', button: 0, buttons: 0, clientX: enemyP.x, clientY: enemyP.y });
  assert.equal(runInContext(`squadById(${s0}).tacticalOrder?.kind`, h.ctx), 'manualAttack', 'mobile touch tap on enemy still orders attack');

  // 7) Training Ground placement tool still works via desktop LMB
  let spawnedAt = null;
  h.ctx.trainingSpawnAt = (x, z) => { spawnedAt = { x, z }; };
  runInContext(`state.training = true; trainingPlacementArmed = true;`, h.ctx);
  h.pointer('pointerdown', { pointerId: 90, pointerType: 'mouse', button: 0, buttons: 1, clientX: groundP.x, clientY: groundP.y });
  h.pointer('pointerup', { pointerId: 90, pointerType: 'mouse', button: 0, buttons: 0, clientX: groundP.x, clientY: groundP.y });
  assert.deepEqual(spawnedAt, { x: 7, z: 9 }, 'Training Ground placement tool remains functional via desktop LMB');
});

test('RTS-CTRL-01-C02-C: Same-Regiment Q/E field labels only pair detachments of the same originating Regiment sharing a numbered group', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  h.ctx.isTrainingGround = () => true;
  // Recruit two IDENTICAL Archer Regiments + a Warband + a Lone Hero + an enemy-owned Regiment
  const regA_alpha = h.addSquad(0, 2, 7, { archetype: 'regiment', type: 'archer' });
  const regA_bravo = regA_alpha + 1;
  const regB_alpha = h.addSquad(0, 4, 7, { archetype: 'regiment', type: 'archer' });
  const regB_bravo = regB_alpha + 1;
  const warband = h.addSquad(0, 6, 7, { archetype: 'hero', type: 'vanguard' });
  const lone = h.addSquad(0, 8, 7, { archetype: 'lone', type: 'vanguard' });
  const allyReg = h.addSquad(1, 10, 7, { archetype: 'regiment', type: 'archer' });
  runInContext('reconcileViewerControls();', h.ctx);

  const labelOf = id => runInContext(`fieldSlotLabel(squadById(${id}))`, h.ctx);
  const usedBefore = runInContext('usedSlots(0)', h.ctx);

  // Separate groups (initial): plain numbers (no Q/E suffix)
  assert.equal(labelOf(regA_alpha), '1');
  assert.equal(labelOf(regA_bravo), '2');
  assert.equal(labelOf(regB_alpha), '3');
  assert.equal(labelOf(regB_bravo), '4');
  assert.equal(labelOf(warband), '5');

  // Same Regiment A (Alpha + Bravo) assigned together to Group 3 -> '3Q' and '3E'
  runInContext(`replaceViewerSelection([${regA_alpha}, ${regA_bravo}], ${regA_alpha}); assignControlGroup(3, false);`, h.ctx);
  assert.equal(labelOf(regA_alpha), '3Q', 'Group 3 Alpha of same Regiment shows 3Q');
  assert.equal(labelOf(regA_bravo), '3E', 'Group 3 Bravo of same Regiment shows 3E');

  // Unrelated Regiment B Alpha added to Group 3 (while Regiment B Bravo stays in Group 4) -> plain '3' (NOT paired!)
  runInContext(`replaceViewerSelection([${regB_alpha}], ${regB_alpha}); assignControlGroup(3, true);`, h.ctx);
  assert.equal(labelOf(regA_alpha), '3Q', 'Regiment A Alpha remains 3Q');
  assert.equal(labelOf(regA_bravo), '3E', 'Regiment A Bravo remains 3E');
  assert.equal(labelOf(regB_alpha), '3', 'unrelated Regiment B Alpha in Group 3 must NOT get Q/E suffix');
  assert.equal(labelOf(regB_bravo), '4', 'Regiment B Bravo in Group 4 remains plain 4');

  // Unrelated Regiments with opposite halves in the same group (RegA Alpha + RegB Bravo in Group 2) -> NEITHER gets Q/E!
  runInContext(`replaceViewerSelection([${regA_alpha}, ${regB_bravo}], ${regA_alpha}); assignControlGroup(2, false);`, h.ctx);
  assert.equal(labelOf(regA_alpha), '2', 'RegA Alpha paired with unrelated RegB Bravo must show plain 2');
  assert.equal(labelOf(regB_bravo), '2', 'RegB Bravo paired with unrelated RegA Alpha must show plain 2');
  assert.equal(labelOf(regA_bravo), '3', 'separated RegA Bravo reverts to plain 3');

  // Equivalent labels across another group (Group 1) + Warband & Lone Hero unchanged
  runInContext(`replaceViewerSelection([${regB_alpha}, ${regB_bravo}, ${warband}, ${lone}], ${regB_alpha}); assignControlGroup(1, false);`, h.ctx);
  assert.equal(labelOf(regB_alpha), '1Q', 'Group 1 same-Regiment Alpha shows 1Q');
  assert.equal(labelOf(regB_bravo), '1E', 'Group 1 same-Regiment Bravo shows 1E');
  assert.equal(labelOf(warband), '1', 'Warband in Group 1 remains plain 1');
  assert.equal(labelOf(lone), '1', 'Lone Hero in Group 1 remains plain 1');

  // Other-player indicator stays unchanged (P2 label / dot indicator)
  assert.equal(labelOf(allyReg), 'P2');
  assert.equal(labelOf(allyReg + 1), 'P2');
  assert.equal(runInContext(`usedSlots(0)`, h.ctx), usedBefore, 'presentation-only label change preserves slot accounting');

  // Retiring partner reverts surviving half to plain number
  runInContext(`squadById(${regB_bravo}).retired = true;`, h.ctx);
  assert.equal(labelOf(regB_alpha), '1', 'surviving half reverts to plain group number once partner is retired');
});

test('RTS-CTRL-01-C03-A: Empty-ground and empty-box deselection preserves active orders/queues/groups, Shift preserves selection, RMB no-ops with empty selection, and reconciliation never auto-reselects', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  const s0 = h.addSquad(0, 3, 7, { type: 'vanguard' });
  const s1 = h.addSquad(0, 5, 7, { type: 'archer', range: 4 });
  runInContext(`
    obstacles.add('12,9');
    reconcileViewerControls();
    replaceViewerSelection([${s0}, ${s1}], ${s0});
    assignControlGroup(2, false);
    action(${s0}, { type: 'move', x: 8, z: 7 });
    action(${s0}, { type: 'move', x: 10, z: 7, queue: true });
  `, h.ctx);
  const routeBefore = runInContext(`squadById(${s0}).route.length`, h.ctx);
  assert.ok(routeBefore > 0, 's0 has active movement route before deselection');

  // 1) Shift+LMB on empty walkable terrain preserves selection
  const walkP = h.project(7, 0, 10);
  h.pointer('pointerdown', { pointerId: 201, pointerType: 'mouse', button: 0, buttons: 1, shiftKey: true, clientX: walkP.x, clientY: walkP.y });
  h.pointer('pointerup', { pointerId: 201, pointerType: 'mouse', button: 0, buttons: 0, shiftKey: true, clientX: walkP.x, clientY: walkP.y });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [s0, s1], 'Shift+LMB on empty terrain preserves selection');

  // 2) Empty additive LMB box preserves selection
  const boxA = h.project(14, 0, 11), boxB = h.project(16, 0, 12);
  h.pointer('pointerdown', { pointerId: 202, pointerType: 'mouse', button: 0, buttons: 1, shiftKey: true, clientX: boxA.x, clientY: boxA.y });
  h.pointer('pointermove', { pointerId: 202, pointerType: 'mouse', button: 0, buttons: 1, shiftKey: true, clientX: boxB.x, clientY: boxB.y });
  h.pointer('pointerup', { pointerId: 202, pointerType: 'mouse', button: 0, buttons: 0, shiftKey: true, clientX: boxB.x, clientY: boxB.y });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [s0, s1], 'empty additive LMB box preserves selection');

  // 3) Neutral LMB click on empty walkable terrain clears selection without cancelling routes, queues, or control groups
  h.pointer('pointerdown', { pointerId: 203, pointerType: 'mouse', button: 0, buttons: 1, clientX: walkP.x, clientY: walkP.y });
  h.pointer('pointerup', { pointerId: 203, pointerType: 'mouse', button: 0, buttons: 0, clientX: walkP.x, clientY: walkP.y });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds]', h.ctx)), [], 'neutral LMB on empty walkable ground clears selection');
  assert.equal(runInContext('selected', h.ctx), -1, 'focused squad cleared to -1');
  assert.equal(runInContext(`squadById(${s0}).route.length`, h.ctx), routeBefore, 'deselection preserves active route');
  assert.deepEqual(plain(runInContext(`squadById(${s0}).orderQueue`, h.ctx)), [{ type: 'move', x: 10, z: 7 }], 'deselection preserves command queue');
  assert.deepEqual(plain(runInContext('controlGroupMembers(2)', h.ctx)), [s0, s1], 'deselection preserves control group membership');

  // 4) reconcileViewerControls() MUST NOT auto-reselect after intentional deselection
  runInContext('reconcileViewerControls();', h.ctx);
  assert.deepEqual(plain(runInContext('[...selectedSquadIds]', h.ctx)), [], 'reconcileViewerControls does not auto-reselect after deselection');
  assert.equal(runInContext('selected', h.ctx), -1);

  // 5) RMB click with no selected armies issues NO orders
  h.advanceNow(150);
  const s1RouteBefore = runInContext(`squadById(${s1}).route.length`, h.ctx);
  h.pointer('pointerdown', { pointerId: 204, pointerType: 'mouse', button: 2, buttons: 2, clientX: walkP.x, clientY: walkP.y });
  h.pointer('pointerup', { pointerId: 204, pointerType: 'mouse', button: 2, buttons: 0, clientX: walkP.x, clientY: walkP.y });
  assert.equal(runInContext(`squadById(${s1}).route.length`, h.ctx), s1RouteBefore, 'RMB with empty selection issues zero orders');

  // 6) Neutral LMB click on empty blocked terrain clears selection
  runInContext(`replaceViewerSelection([${s0}], ${s0});`, h.ctx);
  const blockedP = h.project(12, 0, 9);
  h.pointer('pointerdown', { pointerId: 205, pointerType: 'mouse', button: 0, buttons: 1, clientX: blockedP.x, clientY: blockedP.y });
  h.pointer('pointerup', { pointerId: 205, pointerType: 'mouse', button: 0, buttons: 0, clientX: blockedP.x, clientY: blockedP.y });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds]', h.ctx)), [], 'neutral LMB on empty blocked terrain clears selection');

  // 7) Non-additive empty LMB box selection clears selection
  runInContext(`replaceViewerSelection([${s0}, ${s1}], ${s1});`, h.ctx);
  h.pointer('pointerdown', { pointerId: 206, pointerType: 'mouse', button: 0, buttons: 1, clientX: boxA.x, clientY: boxA.y });
  h.pointer('pointermove', { pointerId: 206, pointerType: 'mouse', button: 0, buttons: 1, clientX: boxB.x, clientY: boxB.y });
  h.pointer('pointerup', { pointerId: 206, pointerType: 'mouse', button: 0, buttons: 0, clientX: boxB.x, clientY: boxB.y });
  assert.deepEqual(plain(runInContext('[...selectedSquadIds]', h.ctx)), [], 'empty non-additive LMB box clears selection');
  assert.equal(runInContext('selected', h.ctx), -1);
});

test('RTS-CTRL-01-C03-B: Tab / Shift+Tab cycles focused army in visible roster order (Q before E, wrapping both ways) without mutating selection/camera/orders and preserves UI accessibility', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  h.ctx.isTrainingGround = () => true;
  const warband = h.addSquad(0, 3, 7, { archetype: 'hero', type: 'vanguard' });
  const regAlpha = h.addSquad(0, 5, 7, { archetype: 'regiment', type: 'archer' });
  const regBravo = regAlpha + 1;
  const lone = h.addSquad(0, 7, 7, { archetype: 'lone', type: 'vanguard' });
  runInContext(`
    reconcileViewerControls();
    action(${warband}, { type: 'move', x: 9, z: 7 });
    replaceViewerSelection([${warband}, ${regAlpha}, ${regBravo}, ${lone}], ${warband});
  `, h.ctx);
  const camBefore = plain(runInContext('({ x: cameraRig.x, z: cameraRig.z, dist: cameraRig.dist })', h.ctx));
  const groupsBefore = plain(runInContext('controlGroups.map(g => [...g])', h.ctx));
  const routeBefore = runInContext(`squadById(${warband}).route.length`, h.ctx);

  // Forward cycle: warband -> regAlpha (Q) -> regBravo (E) -> lone -> wraps to warband
  const visitedFwd = [];
  for (let i = 0; i < 4; i++) {
    h.keydown('Tab', { code: 'Tab' });
    visitedFwd.push(runInContext('selected', h.ctx));
  }
  assert.deepEqual(visitedFwd, [regAlpha, regBravo, lone, warband], 'Tab cycles in roster order with Regiment Q before E and wraps');

  // Reverse cycle: Shift+Tab wraps back: warband -> lone -> regBravo (E) -> regAlpha (Q) -> warband
  const visitedRev = [];
  for (let i = 0; i < 4; i++) {
    h.keydown('Tab', { code: 'Tab', shiftKey: true });
    visitedRev.push(runInContext('selected', h.ctx));
  }
  assert.deepEqual(visitedRev, [lone, regBravo, regAlpha, warband], 'Shift+Tab cycles in reverse roster order and wraps');

  // Selection set, control groups, camera, and active orders remain untouched
  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [warband, regAlpha, regBravo, lone]);
  assert.deepEqual(plain(runInContext('({ x: cameraRig.x, z: cameraRig.z, dist: cameraRig.dist })', h.ctx)), camBefore);
  assert.deepEqual(plain(runInContext('controlGroups.map(g => [...g])', h.ctx)), groupsBefore);
  assert.equal(runInContext(`squadById(${warband}).route.length`, h.ctx), routeBefore);

  // Manual card reorder changes visible roster order -> Tab follows NEW visible roster order!
  runInContext(`moveRosterCards([${lone}], 0);`, h.ctx); // [lone, warband, regAlpha/regBravo]
  runInContext(`selected = ${lone};`, h.ctx);
  h.keydown('Tab', { code: 'Tab' });
  assert.equal(runInContext('selected', h.ctx), warband, 'Tab follows updated manual rosterOrder');
  // Formation & skill commands operate on the newly focused Warband
  h.keydown('z', { code: 'KeyZ', shiftKey: true });
  assert.equal(runInContext(`squadById(${warband}).formation`, h.ctx), 'shield', 'formation command targets newly focused squad');

  // No-op when fewer than two commandable armies are selected
  runInContext(`replaceViewerSelection([${warband}], ${warband});`, h.ctx);
  h.keydown('Tab', { code: 'Tab' });
  assert.equal(runInContext('selected', h.ctx), warband, 'Tab is a no-op with single selection');
  runInContext(`replaceViewerSelection([], -1);`, h.ctx);
  h.keydown('Tab', { code: 'Tab' });
  assert.equal(runInContext('selected', h.ctx), -1, 'Tab is a no-op with empty selection');

  // Accessibility: Tab does NOT hijack focus when active element is a text input or inside an open dialog/panel
  runInContext(`replaceViewerSelection([${warband}, ${lone}], ${warband});`, h.ctx);
  h.ctx.document.activeElement = { tagName: 'INPUT', type: 'text', closest: () => null };
  h.keydown('Tab', { code: 'Tab' });
  assert.equal(runInContext('selected', h.ctx), warband, 'Tab preserved inside text input');
  h.ctx.document.activeElement = { tagName: 'BUTTON', closest: sel => sel.includes('dialog') ? {} : null };
  h.keydown('Tab', { code: 'Tab' });
  assert.equal(runInContext('selected', h.ctx), warband, 'Tab preserved inside dialog');
  h.ctx.document.activeElement = h.ctx.canvas;
});

test('RTS-CTRL-01-C03-C & C03-E: Dynamic roster arrangement passes all 4 owner examples, higher groups 5/8, Regiment min-ref & indirect eviction, lock/unlock, mobile coarse disable, and Wire v10 isolation', () => {
  const freshFour = () => {
    const h = createRtsHarness();
    h.startFlatCombat();
    h.ctx.isTrainingGround = () => true;
    const A = h.addSquad(0, 2, 7, { archetype: 'hero', type: 'vanguard', name: 'A' });
    const B = h.addSquad(0, 4, 7, { archetype: 'hero', type: 'lancer', name: 'B' });
    const C = h.addSquad(0, 6, 7, { archetype: 'hero', type: 'archer', name: 'C' });
    const D = h.addSquad(0, 8, 7, { archetype: 'hero', type: 'healer', name: 'D' });
    runInContext('reconcileViewerControls();', h.ctx);
    return { h, A, B, C, D, order: () => plain(runInContext('rosterOrder', h.ctx)) };
  };

  // Owner Example 1: [A(1), B(2), C(3), D(4)] -> assign A, D to group 1 -> [A, D, B, C]
  {
    const { h, A, B, C, D, order } = freshFour();
    assert.deepEqual(order(), [A, B, C, D]);
    runInContext(`replaceViewerSelection([${A}, ${D}], ${A}); assignControlGroup(1, false);`, h.ctx);
    assert.deepEqual(order(), [A, D, B, C], 'Owner Example 1: assign A, D to group 1 -> [A, D, B, C]');
  }

  // Owner Example 2: [A(1), B(2), C(3), D(4)] -> assign A, D to group 4 -> [B, C, A, D]
  {
    const { h, A, B, C, D, order } = freshFour();
    runInContext(`replaceViewerSelection([${A}, ${D}], ${A}); assignControlGroup(4, false);`, h.ctx);
    assert.deepEqual(order(), [B, C, A, D], 'Owner Example 2: assign A, D to group 4 -> [B, C, A, D]');
  }

  // Owner Example 3: [A(1), B(2), C(3), D(4)] -> assign A, D to group 3 -> [B, C, A, D]
  {
    const { h, A, B, C, D, order } = freshFour();
    runInContext(`replaceViewerSelection([${A}, ${D}], ${A}); assignControlGroup(3, false);`, h.ctx);
    assert.deepEqual(order(), [B, C, A, D], 'Owner Example 3: assign A, D to group 3 -> [B, C, A, D]');
  }

  // Owner Example 4: [A(1), B(2), C(3), D(4)] -> assign A, C to group 3 -> [B, D, A, C]
  {
    const { h, A, B, C, D, order } = freshFour();
    runInContext(`replaceViewerSelection([${A}, ${C}], ${A}); assignControlGroup(3, false);`, h.ctx);
    assert.deepEqual(order(), [B, D, A, C], 'Owner Example 4: assign A, C to group 3 -> [B, D, A, C]');
  }

  // Multiple higher-numbered blocks (5 and 8): lower higher-numbered block precedes higher (5 before 8)
  {
    const { h, A, B, C, D, order } = freshFour();
    runInContext(`replaceViewerSelection([${A}], ${A}); assignControlGroup(8, false);`, h.ctx);
    assert.deepEqual(order(), [B, C, D, A], 'assign A to group 8 -> [B, C, D, A]');
    runInContext(`replaceViewerSelection([${B}], ${B}); assignControlGroup(5, false);`, h.ctx);
    assert.deepEqual(order(), [C, D, B, A], 'assign B to group 5 -> group 5 precedes group 8: [C, D, B, A]');
  }

  // Regiment min-number reference & indirect recalculation when lowest membership is evicted
  {
    const h = createRtsHarness();
    h.startFlatCombat();
    h.ctx.isTrainingGround = () => true;
    const regQ = h.addSquad(0, 2, 7, { archetype: 'regiment', type: 'vanguard' });
    const regE = regQ + 1;
    const w1 = h.addSquad(0, 4, 7, { archetype: 'hero', type: 'lancer' });
    const w2 = h.addSquad(0, 6, 7, { archetype: 'hero', type: 'archer' });
    runInContext('reconcileViewerControls();', h.ctx);
    // Initial: reg(1/2), w1(3), w2(4) -> [regQ, w1, w2]
    assert.deepEqual(plain(runInContext('rosterOrder', h.ctx)), [regQ, w1, w2]);
    // Assign regE to group 4 -> regQ still in group 1 so effective ref stays 1 (left!)
    runInContext(`replaceViewerSelection([${regE}], ${regE}); assignControlGroup(4, false);`, h.ctx);
    assert.equal(runInContext(`rosterGroupReference(squadById(${regQ}))`, h.ctx), 1);
    assert.deepEqual(plain(runInContext('rosterOrder', h.ctx)), [regQ, w1, w2]);
    // Now overwrite group 1 with w2 ONLY -> regQ is indirectly evicted from group 1, leaving regE in group 4!
    // Effective ref of Regiment shifts from 1 -> 4, so w2 moves left (group 1) and Regiment moves right (group 4)!
    runInContext(`replaceViewerSelection([${w2}], ${w2}); assignControlGroup(1, false);`, h.ctx);
    assert.equal(runInContext(`rosterGroupReference(squadById(${regQ}))`, h.ctx), 4, 'Regiment effective ref updates to 4 after Q eviction');
    assert.deepEqual(plain(runInContext('rosterOrder', h.ctx)), [w2, w1, regQ], 'Regiment indirectly shifts right to group 4 while w2 moves left to group 1');
  }

  // C03-E Lock & Unlock + Mobile coarse pointer disable + Wire v10 / Protocol 438 isolation
  {
    const { h, A, B, C, D, order } = freshFour();
    assert.equal(runInContext('isRosterAutoArrangeLocked()', h.ctx), false, 'auto-arrange starts unlocked');
    runInContext('setRosterAutoArrangeLocked(true);', h.ctx);
    assert.equal(runInContext('isRosterAutoArrangeLocked()', h.ctx), true);
    // While locked, control group assignment still updates membership but NEVER rearranges cards
    runInContext(`replaceViewerSelection([${A}, ${D}], ${A}); assignControlGroup(3, false);`, h.ctx);
    assert.deepEqual(plain(runInContext('controlGroupMembers(3)', h.ctx)), [A, D], 'group assignment works while locked');
    assert.deepEqual(order(), [A, B, C, D], 'locked mode suppresses automatic rearrangement');
    // Manual drag still works while locked
    assert.equal(runInContext(`moveRosterCards([${D}], 0)`, h.ctx), true, 'manual rearrangement works while locked');
    assert.deepEqual(order(), [D, A, B, C]);
    // Unlocking does NOT immediately overwrite the manual order
    runInContext('setRosterAutoArrangeLocked(false);', h.ctx);
    assert.deepEqual(order(), [D, A, B, C], 'unlocking preserves current manual order immediately');
    // Next relevant group assignment resumes automatic rearrangement cleanly
    runInContext(`replaceViewerSelection([${C}], ${C}); assignControlGroup(1, false);`, h.ctx);
    assert.deepEqual(order(), [C, D, A, B], 'next group assignment resumes automatic rearrangement');

    // Mobile coarse pointer disables automatic arrangement while preserving manual rearrangement
    const origMM = h.ctx.window.matchMedia;
    h.ctx.window.matchMedia = q => ({ matches: q === '(pointer:coarse)' });
    runInContext(`replaceViewerSelection([${C}], ${C}); assignControlGroup(8, false);`, h.ctx);
    assert.deepEqual(order(), [C, D, A, B], 'mobile coarse pointer disables automatic rearrangement');
    assert.equal(runInContext(`moveRosterCards([${C}], 4)`, h.ctx), true, 'mobile coarse pointer still allows manual rearrangement (Amendment 01)');
    assert.deepEqual(order(), [D, A, B, C]);
    h.ctx.window.matchMedia = origMM;

    // Viewer-local only: packState() wire protocol untouched (Wire v10 / Protocol 438)
    const packet = plain(runInContext('packState()', h.ctx));
    assert.equal(packet.wireVersion, 10);
    assert.equal('rosterOrder' in packet, false);
    assert.equal('rosterAutoArrangeLocked' in packet, false);
  }
});

test('RTS-CTRL-01-C03-D + Owner Amendment 01: Single-card and multi-card manual rearrangement preserves relative order, Regiment single-card dedup, Lone Hero 2-slot width, empty slots, and selection/focus', () => {
  const h = createRtsHarness();
  h.startFlatCombat();
  h.ctx.isTrainingGround = () => true;
  const A = h.addSquad(0, 2, 7, { archetype: 'hero', type: 'vanguard' });
  const regQ = h.addSquad(0, 4, 7, { archetype: 'regiment', type: 'archer' });
  const regE = regQ + 1;
  const lone = h.addSquad(0, 6, 7, { archetype: 'lone', type: 'vanguard' });
  const D = h.addSquad(0, 8, 7, { archetype: 'hero', type: 'healer' });
  runInContext('reconcileViewerControls();', h.ctx);
  const order = () => plain(runInContext('rosterOrder', h.ctx));
  assert.deepEqual(order(), [A, regQ, lone, D]);

  // 1) Multi-card rule: select non-contiguous A and regE (only Bravo half of Regiment) + D
  runInContext(`replaceViewerSelection([${A}, ${regE}, ${D}], ${regE});`, h.ctx);
  // Dragging any selected card resolves movingIds = [A, regQ, D] (Regiment card included ONCE, in existing relative order)
  const moving = plain(runInContext(`rosterOrder.filter(id => isDeploymentCardSelected(id))`, h.ctx));
  assert.deepEqual(moving, [A, regQ, D], 'Regiment included once when only Bravo detachment is selected');
  // Move block to the right of lone (insertSlot = 3 -> after index 2 lone)
  assert.equal(runInContext(`moveRosterCards([${A}, ${regQ}, ${D}], 3)`, h.ctx), true);
  assert.deepEqual(order(), [lone, A, regQ, D], 'multi-card drag places selected cards as contiguous block preserving relative order');
  // Selection and focus remain completely unaltered!
  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [A, regE, D], 'manual multi-card drag preserves selection');
  assert.equal(runInContext('selected', h.ctx), regE, 'manual multi-card drag preserves focus');

  // 2) Single unselected card drag: dragging unselected lone moves ONLY lone without changing selection or focus
  assert.equal(runInContext(`isDeploymentCardSelected(${lone})`, h.ctx), false);
  assert.equal(runInContext(`moveRosterCards([${lone}], 4)`, h.ctx), true);
  assert.deepEqual(order(), [A, regQ, D, lone], 'unselected single-card drag moves only that card');
  assert.deepEqual(plain(runInContext('[...selectedSquadIds].sort((a,b)=>a-b)', h.ctx)), [A, regE, D], 'unselected card drag preserves existing selection');
  assert.equal(runInContext('selected', h.ctx), regE, 'unselected card drag preserves focus');

  // 3) Lone Hero 2-slot cost and empty slot placement after filled cards preserved
  h.ctx.isTrainingGround = () => false;
  assert.equal(runInContext(`squadById(${lone}).cost`, h.ctx), 2, 'Lone Hero retains 2-slot cost');
  const slots = plain(runInContext('slotAssignments().map(s => s ? s.id : null)', h.ctx));
  assert.deepEqual(slots, [A, regQ, D, lone], 'slotAssignments matches exact manual order');
});



