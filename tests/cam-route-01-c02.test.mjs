import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readEngine = name => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

const ENGINE_PARTS = [
 '02_terrain_state_draft_and_shop.part',
 '03a_combat_effects_and_upgrade_registry.part',
 '03b_hero_focus.part',
 '03_pathfinding_ai_and_combat.part',
 '07_run_controller_and_encounters.part',
 '07a_point_control_objectives.part',
 '07g_act1_campaign.part',
 '05_ui_input_and_screen_flow.part',
];
const NETWORK_CODE = readEngine('06_multiplayer_transport_and_sync.part');
const RENDER_CODE = readEngine('04_world_camera_and_rendering.part');

function extractFn(src, name) {
 const start = src.indexOf(`function ${name}(`);
 if (start < 0) throw new Error(`missing function ${name}`);
 let depth = 0, i = src.indexOf('{', start);
 for (; i < src.length; i++) {
  if (src[i] === '{') depth++;
  else if (src[i] === '}') {
   depth--;
   if (depth === 0) return src.slice(start, i + 1);
  }
 }
 throw new Error(`unclosed function ${name}`);
}

function makeNode(id = '', tag = 'DIV') {
 const listeners = new Map();
 const htmlStubs = new Map();
 const node = {
  id, tagName: tag.toUpperCase(), hidden: false, disabled: false, open: false, inert: false,
  value: '', checked: false, textContent: '', innerHTML: '', title: '', className: '',
  dataset: {}, style: { _props: {}, setProperty(k, v) { this._props[k] = v; }, removeProperty(k) { delete this._props[k]; } },
  clientWidth: 960, clientHeight: 540, tabIndex: 0,
  children: [], attrs: {},
  classList: {
   _s: new Set(),
   add(...xs) { for (const x of xs) this._s.add(x); },
   remove(...xs) { for (const x of xs) this._s.delete(x); },
   toggle(x, f) { const on = f === undefined ? !this._s.has(x) : !!f; if (on) this._s.add(x); else this._s.delete(x); return on; },
   contains(x) { return this._s.has(x); },
  },
  append(...xs) { for (const x of xs) if (x != null) this.children.push(x); },
  appendChild(x) { if (x != null) this.children.push(x); return x; },
  replaceChildren(...xs) { this.children = xs.filter(x => x != null); },
  get childElementCount() { return this.children.length; },
  addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); },
  removeEventListener() {},
  setAttribute(k, v) { this.attrs[k] = String(v); },
  getAttribute(k) { return this.attrs[k] ?? null; },
  removeAttribute(k) { delete this.attrs[k]; },
  setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false,
  click() { if (typeof this.onclick === 'function') this.onclick({ stopPropagation() {}, preventDefault() {} }); },
  focus() {}, blur() {}, closest() { return null; }, matches() { return false; },
  querySelector(sel) {
   const found = findInTree(this, sel)[0];
   if (found) return found;
   if (!htmlStubs.has(sel)) htmlStubs.set(sel, makeNode('', 'SPAN'));
   return htmlStubs.get(sel);
  },
  querySelectorAll(sel) { return findInTree(this, sel); },
  getClientRects() { return []; },
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }; },
 };
 return node;
}

function matchesSimple(el, sel) {
 if (!el || typeof el !== 'object') return false;
 if (sel.startsWith('#')) return el.id === sel.slice(1);
 if (sel.startsWith('.')) return el.classList?.contains(sel.slice(1)) || (el.className || '').split(/\s+/).includes(sel.slice(1));
 const attrM = sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
 if (attrM) {
  const [, k, v] = attrM;
  if (k.startsWith('data-')) {
   const dk = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
   const actual = el.dataset?.[dk] ?? el.attrs?.[k];
   return v === undefined ? actual !== undefined : String(actual) === v;
  }
  return v === undefined ? el.attrs?.[k] !== undefined : el.attrs?.[k] === v;
 }
 return false;
}

function findInTree(root, sel, out = []) {
 if (!root || !Array.isArray(root.children)) return out;
 for (const ch of root.children) {
  if (matchesSimple(ch, sel)) out.push(ch);
  findInTree(ch, sel, out);
 }
 return out;
}

function createHarness({ withNetwork = false } = {}) {
 let mockNow = 10000;
 const elements = new Map();
 const draws = [];
 const noop = () => {};
 const $ = id => {
  if (!elements.has(id)) elements.set(id, makeNode(id));
  return elements.get(id);
 };
 const fxState = { globalAlpha: 1, strokeStyle: '#fff', fillStyle: '#fff', lineWidth: 1, dash: [], stack: [], points: 0, arcs: 0 };
 const fxCtx = {
  get globalAlpha() { return fxState.globalAlpha; }, set globalAlpha(v) { fxState.globalAlpha = v; },
  get strokeStyle() { return fxState.strokeStyle; }, set strokeStyle(v) { fxState.strokeStyle = v; },
  get fillStyle() { return fxState.fillStyle; }, set fillStyle(v) { fxState.fillStyle = v; },
  get lineWidth() { return fxState.lineWidth; }, set lineWidth(v) { fxState.lineWidth = v; },
  lineCap: 'butt', lineJoin: 'miter', lineDashOffset: 0,
  save() { fxState.stack.push({ ...fxState, dash: [...fxState.dash] }); },
  restore() { const s = fxState.stack.pop(); if (s) Object.assign(fxState, s); },
  setLineDash(d) { fxState.dash = [...(d || [])]; },
  beginPath() { fxState.points = 0; fxState.arcs = 0; fxState.first = null; fxState.last = null; },
  moveTo(x, y) { fxState.points++; if (!fxState.first) fxState.first = { x, y }; fxState.last = { x, y }; },
  lineTo(x, y) { fxState.points++; fxState.last = { x, y }; },
  arc(x, y, r) { fxState.arcs++; fxState.last = { x, y, r }; },
  closePath() {},
  stroke() {
   draws.push({
    kind: fxState.dash.length ? 'dashed-stroke' : 'stroke',
    color: fxState.strokeStyle,
    alpha: fxState.globalAlpha,
    lineWidth: fxState.lineWidth,
    points: fxState.points,
    first: fxState.first,
    last: fxState.last,
   });
  },
  fill() {
   draws.push({
    kind: fxState.arcs ? 'arc-fill' : 'fill',
    color: fxState.fillStyle,
    alpha: fxState.globalAlpha,
    points: fxState.points,
    arcs: fxState.arcs,
    last: fxState.last,
   });
  },
 };

 const document = {
  hidden: false, activeElement: null, pointerLockElement: null, fullscreenElement: null,
  body: makeNode('body', 'BODY'), documentElement: makeNode('html', 'HTML'),
  getElementById: $, elementFromPoint: () => $('canvas'),
  createElement: tag => makeNode('', tag || 'DIV'),
  createElementNS: (_ns, tag) => makeNode('', tag || 'SVG'),
  querySelector: sel => {
   for (const el of elements.values()) {
    if (matchesSimple(el, sel)) return el;
    const found = findInTree(el, sel);
    if (found.length) return found[0];
   }
   return null;
  },
  querySelectorAll: sel => {
   const out = [];
   for (const el of elements.values()) {
    if (matchesSimple(el, sel)) out.push(el);
    findInTree(el, sel, out);
   }
   return out;
  },
  addEventListener: noop, removeEventListener: noop,
  exitPointerLock: noop, exitFullscreen: noop,
 };
 const localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
 const window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, location: { search: '', hash: '', href: 'http://localhost/' },
  addEventListener: noop, removeEventListener: noop,
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  requestAnimationFrame: () => 1, cancelAnimationFrame: noop, localStorage,
 };
 const ctx = createContext({
  console, Math, Date, JSON, Object, Array, Map, Set, WeakMap, WeakSet, Number, String, Boolean, RegExp, Error, Promise,
  AbortController, Float32Array, Int32Array, Uint8Array, Uint16Array, Uint32Array,
  setTimeout, clearTimeout,
  performance: { now: () => mockNow },
  window, document, localStorage, screen: { orientation: { type: 'landscape-primary', addEventListener: noop } },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  BUILD_MODE: 'online', BENCHMARK_BUILD: { commit: 'c02-test', dirty: false, buildId: 'CAM-ROUTE-01-C02' },
  $, canvas: $('canvas'), stage: $('stage'), gameRoot: $('gameRoot'), fxCtx,
  playableView: { left: 0, top: 0, w: 1280, h: 720 }, viewportNeedsMeasure: false,
  toastEl: $('toast'), toastTimeout: 0,
  cameraRig: { x: 0, z: 0, yaw: .35, pitch: .78, span: 18 },
  cameraFollow: { active: false }, cameraCenter: { target: null },
  colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc', knight: '#91b9b3' },
  ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
  renderResolutionPreference: 'auto', benchmarkRun: null,
  renderer: { info: { render: { calls: 0 } }, shadowMap: { enabled: true, needsUpdate: false }, setRenderTarget: noop, getRenderTarget: () => null },
  sun: { castShadow: true }, shadowReceivers: [], shadowsEnabled: true, selectiveShadowReceiversEnabled: true,
  instancedSilhouettesEnabled: true, scene: { add: noop, remove: noop },
  THREE: { Vector3: class { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } } },
  project: (x, y, z) => ({ x: x * 20, y: z * 20 - y * 4 }),
  terrain: () => 0,
  tileCompressionAt: () => 0,
  world: (x, y, z) => [x, y, z],
  pickTile: () => ({ x: 10, z: 10 }),
  canvasPos: () => ({ x: 0, y: 0 }), draw: noop, cube: {},
  panCameraPixels: noop, zoomCameraAt: noop, turnCamera: noop, moveCameraKeys: noop, toggleCameraFollow: noop,
  centerCameraOnSquad: () => true, measurePlayableView: noop,
  applySilhouetteRenderingMode: noop, applyRenderResolution: noop, setShadowsEnabled: noop,
  ceramicPortrait: () => '', blendHex: c => c, addRenderResolutionOptions: noop,
  shouldDrawOwnedPath: s => !!s?.alive && !s.retired && s.owner === runInContext('net.slot', ctx),
  showcaseCommandAt: noop, showcaseHome: noop, showcaseKeyCommand: noop, closeVisualShowcase: noop,
  renderTrainingEventLog: noop, trainingSpawnAt: noop, isTrainingGround: () => false,
  syncPerformanceLabAccess: noop, clearDesktopCameraKeys: noop, cancelDesktopEdgePan: noop, updateDesktopEdgePointer: noop,
  syncVirtualCursorElement: noop, cameraDiagLog: noop, setDesktopCameraConfig: noop, getDesktopCameraDiagnostics: () => ({}),
  desktopCameraNav: { edgePanEnabled: true, edgePanSpeed: 13.5, wasdPanEnabled: true, wasdPanSpeed: 13.5, middleDragEnabled: true, dragSensitivity: 1.0, fullscreenConfineEnabled: true },
  virtualCursor: { active: false, x: 480, y: 270, overHud: false, hoverEl: null, userDismissed: false, lockDenied: false, consecutiveTransientFailures: 0, programmaticRelease: false, programmaticReleaseUntil: 0, lastReleaseAt: 0, lastUnlockAt: 0, lastEscapeAt: 0, lastFailureAt: 0, lastHandledReqId: null, lastHandledReqAt: 0, pendingLockRequest: null, pendingSeed: null },
  formationLayout: () => ({ soldiers: [[0, 0], [0, 0], [0, 0], [0, 0]], hero: [0, 0] }),
  formationMemberOffset: () => ({ x: 0, z: 0 }), stanceLocalOffset: () => [0, 0], turnHopHeight: () => 0,
  applyStageMap(mapId) {
   runInContext(`(() => { const m = POINT_CONTROL_MAPS[${JSON.stringify(mapId)}]; if (!m) return; activeMapId = m.id; W = m.width; H = m.height; MAP_CENTER = m.center; CRYSTAL_TILE = m.crystalTile; obstacles = m.obstacles; heights = m.heights; })()`, ctx);
  },
  updateCameraPose: noop, resetCameraView: noop, centerCameraOnTile: noop, cancelCameraCenter: noop, stopCameraFollow: noop,
  resize: noop, buildTerrain: noop, syncSceneObjects: noop,
  clearWalkingVisuals: noop, clearIndividualVisuals: noop, resetUnitAnimationState: noop, focusBattlefieldCanvas: noop,
  createUnitMesh: noop, disposeUnitMesh: noop, render: noop, playSound: noop, lobbyButtons: noop,
  p2pSend: () => true, sendSnapshot: noop, publishSnapshot: () => true,
  cancelSnapshotTransfers: noop, cancelSnapshotTransfer: noop,
  updateRosterAfterDeparture: noop, presentGuestAuthority: noop,
  netLabel: noop, leaveGuestRoom: noop, leaveLocal: noop,
  recordDiagnostic: noop, stopFailedFrame: (c, a, e) => { throw e || new Error(c); },
  applyGraphicsQuality: noop, refreshBenchmarkUI: noop,
 });
 runInContext(`
  var globalThis=this;
  let individualAnimationMode='warband-anchoring';
  let individualVisuals=new Map(),occupationAttacks=new Map(),occupationGuestStrikes=new WeakSet(),occupationGuestBattle=null;
  let individualVisualTime=null,individualVisualPhase=null,individualVisualBattle=null;
  function notify(msg){globalThis.toastMessage=String(msg||'');}
 `, ctx);

 for (const part of ENGINE_PARTS) {
  runInContext(readEngine(part), ctx, { filename: part });
 }

 // Load the relevant rendering helpers from part 04
 runInContext(`
  const UNIT_RING_32_COS=Float32Array.from({length:33},(_,i)=>Math.cos(i*Math.PI*2/32));
  const UNIT_RING_32_SIN=Float32Array.from({length:33},(_,i)=>Math.sin(i*Math.PI*2/32));
  const DEST_RING_28_COS=Float32Array.from({length:29},(_,i)=>Math.cos(i*Math.PI*2/28));
  const DEST_RING_28_SIN=Float32Array.from({length:29},(_,i)=>Math.sin(i*Math.PI*2/28));
 `, ctx);
 for (const fn of ['tintGroundTile', 'drawTargetRingAt', 'drawManualTargetOrder', 'drawSelectedUnitCircle', 'drawDestinationRingAt', 'enemyPreviewRoute', 'drawEnemyPaths', 'drawOwnedPaths']) {
  runInContext(extractFn(RENDER_CODE, fn), ctx, { filename: `04:${fn}` });
 }
 const animKeyMatch = RENDER_CODE.match(/function individualAnimationBattleKey\(\)\{[\s\S]*?\}/);
 if (animKeyMatch) runInContext(animKeyMatch[0], ctx);

 if (withNetwork) {
  runInContext(NETWORK_CODE.slice(0, NETWORK_CODE.indexOf('async function room(')), ctx, { filename: '06_sync_a' });
  runInContext(NETWORK_CODE.slice(NETWORK_CODE.indexOf('function sendSnapshot(')), ctx, { filename: '06_sync_b' });
 }
 runInContext('reset();', ctx);

 return {
  ctx, $, draws,
  getNow: () => mockNow,
  advanceNow: ms => { mockNow += ms; },
  setNow: ms => { mockNow = ms; },
  run: code => runInContext(code, ctx),
 };
}

test('C02-01: Zero enemy path spoilers and zero preview pf() for dormant or stationary Campaign/Point Control defenders; active pursuit truthful and returning visually subdued; Outpost 07 preserved', () => {
 const h = createHarness();
 h.run(`
  startAct1Campaign([0]);
  window.__pfPreviewCalls = 0;
  const origPf = pf;
  pf = function(...args) {
   if (args[4] === 'enemyPreview') window.__pfPreviewCalls++;
   return origPf.apply(this, args);
  };
 `);
 // 1) At Beachhead start: mandatory defenders are stationary, optional site defenders are dormant.
 // Zero enemy paths drawn, zero preview pf() calls!
 h.draws.length = 0;
 h.run('drawEnemyPaths(1);');
 assert.equal(h.draws.length, 0, 'stationary Beachhead defenders emit zero path spoilers');
 assert.equal(h.run('window.__pfPreviewCalls'), 0, 'zero enemyPreview pf() calls in Campaign');

 // 2) Verify dormant optional camp enemies (Sunken Cache) also never produce previews
 const dormantRes = h.run(`(() => {
  const site = state.pointControl.sites.find(s => s.status === 'dormant');
  const d = site.dormantEnemies[0];
  return { siteId: site.id, previewLen: enemyPreviewRoute(d).length };
 })()`);
 assert.equal(dormantRes.previewLen, 0, 'dormant site defender returns empty preview route');

 // 3) Once an enemy has an authoritative movement route (active pursuit), truthful route is drawn with threat color (#f0a69f)
 h.draws.length = 0;
 h.run(`
  const e = state.enemies[0];
  e.route = [{ x: Math.round(e.x) - 1, z: Math.round(e.z) }, { x: Math.round(e.x) - 2, z: Math.round(e.z) }];
  e.pcReturning = false;
  drawEnemyPaths(1);
 `);
 assert.equal(h.draws.length, 1, 'active moving defender shows truthful route preview');
 assert.equal(h.draws[0].color, '#f0a69f', 'pursuing defender uses threat tint');
 assert.equal(h.run('window.__pfPreviewCalls'), 0, 'Campaign active defender preview uses authoritative route with zero pf()');

 // 4) Returning defender is visually subdued (#8fb2c4, lower alpha) so return-to-post does not look like an attack
 h.draws.length = 0;
 h.run(`
  state.enemies[0].pcReturning = true;
  drawEnemyPaths(1);
 `);
 assert.equal(h.draws.length, 1, 'returning defender draws subdued route');
 assert.equal(h.draws[0].color, '#8fb2c4', 'returning defender uses subdued neutral color');
 assert.ok(h.draws[0].alpha < 0.2, 'returning defender alpha is lower than attack threat alpha');

 // 5) Outpost 07 (non-Campaign, non-Point-Control crystal defense) preserves crystal-approach preview!
 const outpostPreview = h.run(`(() => {
  cleanupAct1Campaign();
  activeMapId = 'outpost_07';
  W = 24; H = 18; MAP_CENTER = { x: 12, z: 9 }; CRYSTAL_TILE = { x: 12, z: 9 };
  obstacles = new Set(); heights = Array.from({ length: H }, () => Array(W).fill(0));
  state = makeState([0]);
  state.phase = 'combat';
  state.squads = [];
  state.enemies = [{ id: 501, kind: 'wisp', x: 3, z: 9, hp: 50, maxHp: 50, route: [] }];
  return enemyPreviewRoute(state.enemies[0]).length;
 })()`);
 assert.ok(outpostPreview > 0, 'Outpost 07 crystal-defense enemy path preview remains intact');
});

test('C02-02: RMB-drag attackGroup and single attack use coordinated marching (slowest-army cap + shared right-of-way), suspend in combat, release diverging targets, and fix inline detours + Shift-queue leg handoff', () => {
 const h = createHarness();
 h.run(`
  activeMapId = 'training_ground';
  W = 24; H = 16; MAP_CENTER = { x: 12, z: 8 }; CRYSTAL_TILE = { x: 12, z: 13 };
  obstacles = new Set(); heights = Array.from({ length: H }, () => Array(W).fill(0));
  navOccupancyEnabled = true;
  state = makeState([0]);
  state.phase = 'combat'; state.wave = 1; state.queue = [{ at: 99999, kind: 'wisp', side: 0 }];
 `);

 // 1) Mixed-speed 3-army RMB-drag attackGroup approaches together at slowest speed cap
 const grp = h.run(`(() => {
  state.squads = [
   { id: 1, owner: 0, archetype: 'hero', type: 'vanguard', x: 3, z: 7, hp: 100, maxHp: 100, damage: 12, rate: 1, range: 1.4, speed: 1.9, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
   { id: 2, owner: 0, archetype: 'hero', type: 'archer', x: 3, z: 8, hp: 100, maxHp: 100, damage: 10, rate: 1, range: 4.5, speed: 1.5, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
   { id: 3, owner: 0, archetype: 'hero', type: 'lancer', x: 3, z: 9, hp: 100, maxHp: 100, damage: 11, rate: 1, range: 1.6, speed: 1.1, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
  ];
  state.enemies = [
   { id: 101, kind: 'wisp', x: 18, z: 8, hp: 80, maxHp: 80, damage: 5, rate: 1, speed: 1, route: [] },
   { id: 102, kind: 'wisp', x: 19, z: 8, hp: 80, maxHp: 80, damage: 5, rate: 1, speed: 1, route: [] },
  ];
  replaceViewerSelection([1, 2, 3], 1);
  applyArmedBattlefieldOrder({ type: 'attackGroup', targetIds: [101, 102] });
  update(0.05);
  const s = state.squads;
  const speeds = s.map(u => Number(effectiveMarchMaxSpeed(u).toFixed(4)));
  const mgIds = s.map(u => u.marchGroup?.id || null);
  return { speeds, mgIds };
 })()`);
 assert.ok(grp.mgIds[0] && grp.mgIds[0] === grp.mgIds[1] && grp.mgIds[1] === grp.mgIds[2], 'all 3 attackGroup armies share one marchGroup.id');
 assert.equal(grp.speeds[0], grp.speeds[2], 'fast vanguard capped to slowest lancer speed during attackGroup march');
 assert.equal(grp.speeds[1], grp.speeds[2], 'archer capped to slowest lancer speed during attackGroup march');

 // 2) Once one army enters combat range (inAttackPosition), its marching cap suspends cleanly
 const combatSuspend = h.run(`(() => {
  state.squads[0].x = 17.2; state.squads[0].z = 8;
  update(0.1);
  return {
   s0ActiveInMarch: navMarchGroupActiveParticipant(state.squads[0]),
   s1Speed: Number(effectiveMarchMaxSpeed(state.squads[1]).toFixed(4)),
   s2Speed: Number(effectiveMarchMaxSpeed(state.squads[2]).toFixed(4)),
  };
 })()`);
 assert.equal(combatSuspend.s0ActiveInMarch, false, 'engaging army suspends march group cap while in combat');
 assert.equal(combatSuspend.s1Speed, combatSuspend.s2Speed, 'remaining approaching armies stay speed-matched');

 // 3) Diverging targets release: if two squads in an attackGroup chase targets in opposite directions, they do not pin each other's speed
 const diverge = h.run(`(() => {
  state.squads = [
   { id: 10, owner: 0, archetype: 'hero', type: 'vanguard', x: 10, z: 8, hp: 100, maxHp: 100, damage: 12, rate: 1, range: 1.4, speed: 1.9, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
   { id: 11, owner: 0, archetype: 'hero', type: 'lancer', x: 12, z: 8, hp: 100, maxHp: 100, damage: 12, rate: 1, range: 1.6, speed: 1.1, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
  ];
  state.enemies = [
   { id: 201, kind: 'wisp', x: 2, z: 8, hp: 80, maxHp: 80, damage: 5, rate: 1, speed: 1, route: [] },
   { id: 202, kind: 'wisp', x: 20, z: 8, hp: 80, maxHp: 80, damage: 5, rate: 1, speed: 1, route: [] },
  ];
  replaceViewerSelection([10, 11], 10);
  applyArmedBattlefieldOrder({ type: 'attackGroup', targetIds: [201, 202] });
  update(0.1);
  return {
   fastSpeed: Number(effectiveMarchMaxSpeed(state.squads[0]).toFixed(4)),
   slowSpeed: Number(effectiveMarchMaxSpeed(state.squads[1]).toFixed(4)),
  };
 })()`);
 assert.ok(diverge.fastSpeed > diverge.slowSpeed + 0.3, 'armies pursuing diverging targets release shared speed cap');

 // 4) Inline ordinary group move: rear squad does NOT detour around vacating front teammate's starting tile
 const inline = h.run(`(() => {
  state.enemies = [];
  state.squads = [
   { id: 20, owner: 0, archetype: 'hero', type: 'vanguard', x: 4, z: 8, hp: 100, maxHp: 100, damage: 12, rate: 1, range: 1.4, speed: 1.8, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
   { id: 21, owner: 0, archetype: 'hero', type: 'lancer', x: 5, z: 8, hp: 100, maxHp: 100, damage: 12, rate: 1, range: 1.6, speed: 1.1, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
  ];
  replaceViewerSelection([20, 21], 20);
  applyArmedBattlefieldOrder({ type: 'move', x: 18, z: 8 });
  const r0 = state.squads[0].route;
  const end0 = r0[r0.length - 1];
  const minZ = Math.min(8, end0.z), maxZ = Math.max(8, end0.z);
  const cheb = Math.max(Math.abs(end0.x - 4), Math.abs(end0.z - 8));
  return {
   routeLen: r0.length,
   cheb,
   outsideBand: r0.some(p => p.z < minZ - 1e-6 || p.z > maxZ + 1e-6),
   firstSteps: r0.slice(0, 4).map(p => ({ x: p.x, z: p.z })),
   end0: { x: end0.x, z: end0.z },
  };
 })()`);
 assert.equal(inline.outsideBand, false, `rear squad in inline coordinated move stays inside [start,end] band (${JSON.stringify(inline)})`);
 assert.equal(inline.routeLen, inline.cheb, `rear squad takes optimal straight path with zero detour (${JSON.stringify(inline)})`);

 // 5) Shift-queued group move leg-1 -> leg-2 handoff: first squad to advance to leg 2 retains slowest-peer speed cap!
 const shiftQ = h.run(`(() => {
  state.squads = [
   { id: 30, owner: 0, archetype: 'hero', type: 'vanguard', x: 4, z: 7, hp: 100, maxHp: 100, damage: 12, rate: 1, range: 1.4, speed: 1.9, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
   { id: 31, owner: 0, archetype: 'hero', type: 'lancer', x: 3.4, z: 9, hp: 100, maxHp: 100, damage: 12, rate: 1, range: 1.6, speed: 1.1, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
  ];
  replaceViewerSelection([30, 31], 30);
  applyArmedBattlefieldOrder({ type: 'move', x: 8, z: 8 });
  applyArmedBattlefieldOrder({ type: 'move', x: 19, z: 8, queue: true });
  let maxLeg2Diff = 0;
  for (let i = 0; i < 180; i++) {
   update(0.05);
   const a = state.squads[0], b = state.squads[1];
   if (!a.orderQueue?.length && a.route?.length && (b.orderQueue?.length || b.route?.length)) {
    maxLeg2Diff = Math.max(maxLeg2Diff, Math.abs(effectiveMarchMaxSpeed(a) - effectiveMarchMaxSpeed(b)));
   }
  }
  return { maxLeg2Diff: Number(maxLeg2Diff.toFixed(4)) };
 })()`);
 assert.ok(shiftQ.maxLeg2Diff < 0.01, `Shift-queue leg-2 handoff preserves slowest-peer speed cap (diff=${shiftQ.maxLeg2Diff})`);
});

test('C02-03 & C02-04: Selected army card outer ring/badge stays distinct from inner status cues, and armed Z/X/C next-order state is distinct from assigned counts', () => {
 const h = createHarness();
 // Setup tactical dock DOM elements
 h.run(`
  const dock = $('tacticalDock');
  const nextLbl = $('tacticalNextLabel');
  for (const m of TACTICAL_MODES) {
   $('tactical-' + m);
   $('tactical-count-' + m);
  }
  startAct1Campaign({ players: [0] });
 `);

 // C02-04: Arm Attack Move (Z) while selected squads are assigned neutral (C)
 const dockState = h.run(`(() => {
  armTacticalMode('attackMove');
  const dock = $('tacticalDock');
  const zBtn = $('tactical-attackMove');
  const cBtn = $('tactical-neutral');
  const nextLbl = $('tacticalNextLabel');
  return {
   armedMode: dock.dataset.armedMode,
   label: nextLbl.textContent,
   zArmed: zBtn.classList.contains('armed'),
   zAssigned: zBtn.classList.contains('assigned'),
   cArmed: cBtn.classList.contains('armed'),
   cAssigned: cBtn.classList.contains('assigned'),
  };
 })()`);
 assert.equal(dockState.armedMode, 'attackMove');
 assert.equal(dockState.label, 'NEXT: Z · ATK');
 assert.equal(dockState.zArmed, true);
 assert.equal(dockState.zAssigned, false, 'Z armed is visually independent of Z assigned');
 assert.equal(dockState.cArmed, false);
 assert.equal(dockState.cAssigned, true, 'C assigned stays indicated separately from Z armed');

 // C02-03: Card selection badge + classes stay independent from low-HP / wounded / DBNO status classes
 const cardState = h.run(`(() => {
  const s0 = state.squads[0], s1 = state.squads[1];
  s0.hp = Math.round(s0.maxHp * 0.2); // low HP (red inner status)
  s1.hp = Math.round(s1.maxHp * 0.55); // wounded (amber inner status)
  // Populate bar cards registered by id so $('card-'+id) hits the live card
  for (const s of [s0, s1]) {
   const c = $('card-' + s.id);
   c.dataset.archetype = s.archetype;
   c.innerHTML = '<span>card</span>';
  }
  replaceViewerSelection([s0.id], s0.id);
  updateCards();
  const c0 = $('card-' + s0.id), c1 = $('card-' + s1.id);
  const b0 = c0.querySelector('.cardSelectedBadge'), b1 = c1.querySelector('.cardSelectedBadge');
  return {
   c0Selected: c0.classList.contains('active'),
   c0Focused: c0.classList.contains('focused'),
   c0LowHp: c0.classList.contains('status-lowhp'),
   c0BadgeHidden: b0.hidden,
   c0BadgeText: b0.textContent,
   c1Selected: c1.classList.contains('active'),
   c1Wounded: c1.classList.contains('status-wounded'),
   c1BadgeHidden: b1.hidden,
   c0Accent: c0.style._props['--card-accent'],
  };
 })()`);
 assert.equal(cardState.c0Selected, true);
 assert.equal(cardState.c0Focused, true);
 assert.equal(cardState.c0LowHp, true, 'selected low-HP card keeps independent status-lowhp class');
 assert.equal(cardState.c0BadgeHidden, false, 'selected card shows non-color corner badge');
 assert.equal(cardState.c0BadgeText, '★ ✓', 'focused selected card displays ★ ✓ badge');
 assert.equal(cardState.c1Selected, false, 'unselected wounded card is never marked active');
 assert.equal(cardState.c1Wounded, true, 'unselected wounded card carries status-wounded only');
 assert.equal(cardState.c1BadgeHidden, true, 'unselected card hides selection badge');
 assert.ok(cardState.c0Accent, 'archetype accent stored on independent --card-accent variable');
});

test('C02-05: Route selection requires explicit Confirm in Solo and Co-op; card clicks only update viewer-local draft and unconfirmed drafts never count on timeout', () => {
 // 1) Solo: clicking a card does NOT commit; Confirm commits immediately!
 const solo = createHarness();
 const soloRes = solo.run(`(() => {
  startAct1Campaign({ players: [0] });
  openCampaignRouteSelection('beachhead', campaignNodeSpec('beachhead').outgoingRoutes);
  renderCampaignRouteSelection();
  const ov = $('routeSelectionOverlay');
  const btn0 = ov.querySelector('#routeConfirmBtn');
  const disabledBefore = btn0.disabled;
  const cardA = ov.querySelector('[data-route-choice="wilderness_a"]');
  cardA.click();
  const openAfterCardClick = !ov.hidden;
  const pausedAfterCardClick = isCampaignRouteSelectionPaused();
  const draftAfterClick = act1RouteDraftNodeId;
  const btnAfterClick = ov.querySelector('#routeConfirmBtn');
  const enabledAfterCardClick = !btnAfterClick.disabled;
  // Switch draft to Wilderness B without committing
  ov.querySelector('[data-route-choice="wilderness_b"]').click();
  const stillPausedAfterSwitch = isCampaignRouteSelectionPaused();
  const draftAfterSwitch = act1RouteDraftNodeId;
  // Now click Confirm -> commits Wilderness B immediately!
  ov.querySelector('#routeConfirmBtn').click();
  return {
   disabledBefore, openAfterCardClick, pausedAfterCardClick, draftAfterClick,
   enabledAfterCardClick, stillPausedAfterSwitch, draftAfterSwitch,
   committed: act1Campaign.committedRoutes.beachhead?.chosenNodeId || null,
   pausedAfterConfirm: isCampaignRouteSelectionPaused(),
   overlayHiddenAfterConfirm: ov.hidden,
  };
 })()`);
 assert.equal(soloRes.disabledBefore, true, 'Solo Confirm starts disabled with no draft');
 assert.equal(soloRes.openAfterCardClick, true, 'Solo card click keeps route modal open');
 assert.equal(soloRes.pausedAfterCardClick, true, 'Solo card click keeps game paused');
 assert.equal(soloRes.draftAfterClick, 'wilderness_a');
 assert.equal(soloRes.enabledAfterCardClick, true, 'Solo Confirm enables after draft selection');
 assert.equal(soloRes.stillPausedAfterSwitch, true, 'switching draft keeps game paused');
 assert.equal(soloRes.draftAfterSwitch, 'wilderness_b');
 assert.equal(soloRes.committed, 'wilderness_b', 'Confirm commits the drafted route immediately in Solo');
 assert.equal(soloRes.pausedAfterConfirm, false, 'Solo resumes immediately on Confirm');
 assert.equal(soloRes.overlayHiddenAfterConfirm, true);

 // 2) Co-op: card click never starts 30s countdown; confirming casts vote & starts countdown;
 //    unconfirmed draft change keeps prior confirmed vote; unconfirmed non-voter abstains on timeout!
 const coop = createHarness();
 const coopRes = JSON.parse(coop.run(`JSON.stringify((() => {
  net.mode = 'host';
  net.members = [{ slot: 0, name: 'Host' }, { slot: 1, name: 'Guest' }];
  startAct1Campaign({ allowHost: true, players: [0, 1] });
  openCampaignRouteSelection('beachhead', campaignNodeSpec('beachhead').outgoingRoutes);
  renderCampaignRouteSelection();
  const ov = $('routeSelectionOverlay');
  // P1 clicks Wilderness A (draft only) -> countdown must NOT start, vote must NOT be cast!
  ov.querySelector('[data-route-choice="wilderness_a"]').click();
  const countdownAfterDraft = act1Campaign.routeSelection.countdownStarted;
  const votesAfterDraft = { ...act1Campaign.routeSelection.votes };
  // P1 clicks Confirm -> vote recorded, countdown starts!
  ov.querySelector('#routeConfirmBtn').click();
  const countdownAfterConfirm = act1Campaign.routeSelection.countdownStarted;
  const votesAfterConfirm = { ...act1Campaign.routeSelection.votes };
  // P1 clicks Wilderness B as an UNCONFIRMED draft revision -> P1's confirmed vote stays Wilderness A!
  ov.querySelector('[data-route-choice="wilderness_b"]').click();
  const votesDuringDraftRevision = { ...act1Campaign.routeSelection.votes };
  // Timer expires while P1's revision is unconfirmed and P2 never confirmed -> P1's confirmed Wilderness A wins!
  tickCampaignRouteSelection(31);
  return {
   countdownAfterDraft,
   votesAfterDraft,
   countdownAfterConfirm,
   votesAfterConfirm,
   votesDuringDraftRevision,
   winner: act1Campaign.committedRoutes.beachhead?.chosenNodeId || null,
   excluded: [...act1Campaign.excludedNodes],
  };
 })())`));
 assert.equal(coopRes.countdownAfterDraft, false, 'Co-op draft click does NOT start 30s countdown');
 assert.deepEqual(coopRes.votesAfterDraft, {}, 'Co-op draft click does NOT cast vote');
 assert.equal(coopRes.countdownAfterConfirm, true, 'Confirming first vote starts 30s countdown');
 assert.deepEqual(coopRes.votesAfterConfirm, { '0': 'wilderness_a' });
 assert.deepEqual(coopRes.votesDuringDraftRevision, { '0': 'wilderness_a' }, 'unconfirmed draft revision preserves prior confirmed vote');
 assert.equal(coopRes.winner, 'wilderness_a', 'timeout resolves using confirmed votes only (ignores unconfirmed drafts)');
 assert.ok(coopRes.excluded.includes('wilderness_b'));
});

test('C02-06 & C02-07: Clear terrain-aligned selection & destination rings, brief 1.0s+0.4s allied path fade, zero per-frame pf(), and Guest additive Wire v10 moveGoalsById accuracy', () => {
 const host = createHarness({ withNetwork: true });
 const guest = createHarness({ withNetwork: true });

 // Setup identical flat battlefield on Host & Guest
 for (const h of [host, guest]) {
  h.run(`
   activeMapId = 'training_ground';
   W = 24; H = 16; MAP_CENTER = { x: 12, z: 8 }; CRYSTAL_TILE = { x: 12, z: 13 };
   obstacles = new Set(); heights = Array.from({ length: H }, () => Array(W).fill(0));
   navOccupancyEnabled = true;
   state = makeState([0, 1]);
   state.phase = 'combat'; state.wave = 1; state.queue = []; state.enemies = [];
  `);
 }
 guest.run(`net.mode = 'guest'; net.slot = 1;`);

 // 1) Host selection circle draws contrast backing + bright ring for each selected squad
 host.run(`
  state.squads = [
   { id: 1, owner: 0, archetype: 'hero', type: 'vanguard', x: 5, z: 7, hp: 100, maxHp: 100, damage: 12, rate: 1, speed: 1.5, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
   { id: 2, owner: 1, archetype: 'hero', type: 'archer', x: 5, z: 9, hp: 100, maxHp: 100, damage: 10, rate: 1, speed: 1.5, alive: true, retired: false, route: [], soldiers: 6, soldiersMax: 6, formation: 'line', heading: 0, bodyHeading: 0, turnProgress: 1 },
  ];
  replaceViewerSelection([1], 1);
 `);
 host.draws.length = 0;
 host.run('drawSelectedUnitCircle();');
 assert.ok(host.draws.some(d => d.kind === 'stroke' && d.color === '#07141f' && d.lineWidth >= 3.5), 'selection circle draws dark contrast backing');
 assert.ok(host.draws.some(d => d.kind === 'stroke' && d.color === '#fff3c4' && d.alpha >= 0.9), 'focused selection circle draws high-contrast bright ring');

 // 2) Host move command triggers brief path preview (~1.0s hold + 0.4s fade) + circular destination ring, ZERO pf() inside drawOwnedPaths!
 host.run(`
  window.__drawPfCalls = 0;
  const origPf = pf;
  pf = function(...args) { window.__drawPfCalls++; return origPf.apply(this, args); };
  applyLocalSquadAction(1, { type: 'move', x: 18, z: 7 });
  window.__drawPfCalls = 0;
 `);
 // t = +200ms (inside hold window): BOTH path line AND destination ring visible
 host.advanceNow(200);
 host.draws.length = 0;
 host.run('drawOwnedPaths(1);');
 const at200Dashed = host.draws.filter(d => d.kind === 'dashed-stroke');
 const at200Ring = host.draws.filter(d => d.kind === 'stroke' && d.color === '#7be8d8');
 assert.equal(at200Dashed.length, 1, 'allied path preview visible during 1.0s hold window');
 assert.ok(at200Ring.length >= 1, 'circular destination ring visible while selected and moving');
 assert.equal(host.run('window.__drawPfCalls'), 0, 'drawOwnedPaths makes zero pf() calls');

 // t = +1200ms (mid-fade): path line opacity reduced
 host.advanceNow(1000);
 host.draws.length = 0;
 host.run('drawOwnedPaths(1);');
 const at1200Dashed = host.draws.filter(d => d.kind === 'dashed-stroke');
 assert.equal(at1200Dashed.length, 1, 'path still fading at 1.2s');
 assert.ok(at1200Dashed[0].alpha < at200Dashed[0].alpha, 'path alpha decays smoothly during fade window');

 // t = +1600ms (past 1.4s): path line completely GONE, circular destination ring REMAINS!
 host.advanceNow(400);
 host.draws.length = 0;
 host.run('drawOwnedPaths(1);');
 assert.equal(host.draws.filter(d => d.kind === 'dashed-stroke').length, 0, 'allied path preview disappears cleanly after 1.4s');
 assert.ok(host.draws.some(d => d.kind === 'stroke' && d.color === '#7be8d8'), 'destination ring remains visible after path preview fades');

 // Steady-state subsequent frames never retrigger expired path preview
 host.advanceNow(500);
 host.draws.length = 0;
 host.run('drawOwnedPaths(1);');
 assert.equal(host.draws.filter(d => d.kind === 'dashed-stroke').length, 0, 'frames never retrigger faded path preview');

 // Deselect + reselect moving army triggers a fresh brief path preview!
 host.run('replaceViewerSelection([]); replaceViewerSelection([1], 1);');
 host.draws.length = 0;
 host.run('drawOwnedPaths(1);');
 assert.equal(host.draws.filter(d => d.kind === 'dashed-stroke').length, 1, 'newly selecting a moving army briefly previews its route');

 // 3) Guest Wire v10 moveGoalsById: Host gives Guest's squad #2 a long move to (20, 9);
 //    Guest snapshot has truncated 2-node route BUT receives true accepted endpoint (20, 9) in moveGoalsById with ZERO guest pf()!
 host.run(`applyAction(2, { type: 'move', x: 20, z: 9 }, 1);`);
 const packetJson = host.run('JSON.stringify(packState())');
 const pkt = JSON.parse(packetJson);
 assert.equal(pkt.wireVersion, 10, 'Wire v10 preserved');
 assert.deepEqual(pkt.moveGoalsById['2'], [20, 9], 'Host packs exact accepted endpoint in additive moveGoalsById');

 guest.run(`
  window.__guestDrawPfCalls = 0;
  const origPf = pf;
  pf = function(...args) { window.__guestDrawPfCalls++; return origPf.apply(this, args); };
  useGuestState(${packetJson});
  replaceViewerSelection([2], 2);
  window.__guestDrawPfCalls = 0;
 `);
 const guestEnd = guest.run('squadDestinationEndpoint(squadById(2))');
 assert.equal(guestEnd.x, 20, 'Guest destination ring uses true accepted endpoint X (not truncated 2nd waypoint)');
 assert.equal(guestEnd.z, 9, 'Guest destination ring uses true accepted endpoint Z');
 guest.draws.length = 0;
 guest.run('drawOwnedPaths(1);');
 assert.equal(guest.run('window.__guestDrawPfCalls'), 0, 'Guest drawOwnedPaths executes zero pf() calls');
 assert.ok(guest.draws.some(d => d.kind === 'stroke' && d.color === '#7be8d8'), 'Guest renders destination ring at true endpoint');

 // Repeated Host snapshots MUST NOT retrigger faded Guest path preview!
 guest.advanceNow(1600);
 guest.draws.length = 0;
 guest.run(`useGuestState(${packetJson}); drawOwnedPaths(1);`);
 assert.equal(guest.draws.filter(d => d.kind === 'dashed-stroke').length, 0, 'Guest snapshots do not retrigger faded allied path preview');
});
