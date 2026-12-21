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
const ANIM_KEY_CODE = readEngine('04_world_camera_and_rendering.part');

function makeNode(id = '', tag = 'DIV') {
 const listeners = new Map();
 const node = {
  id, tagName: tag.toUpperCase(), hidden: false, disabled: false, open: false, inert: false,
  value: '', checked: false, textContent: '', innerHTML: '', title: '', className: '',
  dataset: {}, style: { setProperty() {}, removeProperty() {} },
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
  querySelector() { return makeNode(); }, querySelectorAll() { return []; }, getClientRects() { return []; },
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }; },
 };
 return node;
}

function createCampaignHarness({ withNetwork = false } = {}) {
 const elements = new Map();
 const noop = () => {};
 const $ = id => { if (!elements.has(id)) elements.set(id, makeNode(id)); return elements.get(id); };
 const document = {
  hidden: false, activeElement: null, pointerLockElement: null, fullscreenElement: null,
  body: makeNode('body', 'BODY'), documentElement: makeNode('html', 'HTML'),
  getElementById: $, elementFromPoint: () => $('canvas'),
  createElement: tag => makeNode('', tag || 'DIV'),
  createElementNS: (_ns, tag) => makeNode('', tag || 'SVG'),
  querySelector: () => makeNode(), querySelectorAll: () => [],
  addEventListener: noop, removeEventListener: noop,
  exitPointerLock: noop, exitFullscreen: noop,
 };
 const localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
 const window = {
  innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, location: { search: '', hash: '', href: 'http://localhost/' },
  addEventListener: noop, removeEventListener: noop,
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  requestAnimationFrame: () => 1, cancelAnimationFrame: noop, localStorage,
 };
 const ctx = createContext({
  console, Math, Date, JSON, Object, Array, Map, Set, WeakMap, WeakSet, Number, String, Boolean, RegExp, Error, Promise,
  AbortController, Float32Array, Int32Array, Uint8Array, Uint16Array, Uint32Array,
  setTimeout, clearTimeout, performance: { now: () => Date.now() },
  window, document, localStorage, screen: { orientation: { type: 'landscape-primary', addEventListener: noop } },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  BUILD_MODE: 'online', BENCHMARK_BUILD: { commit: 'cam-route-test', dirty: false, buildId: 'CAM-ROUTE-01-C01' },
  $, canvas: $('canvas'), stage: $('stage'), gameRoot: $('gameRoot'), fxCtx: null,
  playableView: { left: 0, top: 0, w: 960, h: 540 }, viewportNeedsMeasure: false,
  toastEl: $('toast'), toastTimeout: 0,
  cameraRig: { x: 0, z: 0, yaw: .35, pitch: .78, span: 18 },
  cameraFollow: { active: false }, cameraCenter: { target: null },
  colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
  ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
  renderResolutionPreference: 'auto', benchmarkRun: null,
  renderer: { info: { render: { calls: 0 } }, shadowMap: { enabled: true, needsUpdate: false }, setRenderTarget: noop, getRenderTarget: () => null },
  sun: { castShadow: true }, shadowReceivers: [], shadowsEnabled: true, selectiveShadowReceiversEnabled: true,
  instancedSilhouettesEnabled: true, scene: { add: noop, remove: noop },
  world: (x, y, z) => [x, y, z], terrain: () => 0, project: () => ({ x: 0, y: 0 }), pickTile: () => null, canvasPos: () => ({ x: 0, y: 0 }), draw: noop, cube: {},
  panCameraPixels: noop, zoomCameraAt: noop, turnCamera: noop, moveCameraKeys: noop, toggleCameraFollow: noop,
  centerCameraOnSquad: () => true, resize: noop, measurePlayableView: noop,
  applySilhouetteRenderingMode: noop, applyRenderResolution: noop, setShadowsEnabled: noop,
  ceramicPortrait: () => '', blendHex: c => c, addRenderResolutionOptions: noop,
  tileCompressionAt: () => 0, tintGroundTile: noop, shouldDrawOwnedPath: () => true,
  showcaseCommandAt: noop, showcaseHome: noop, showcaseKeyCommand: noop, closeVisualShowcase: noop,
  renderTrainingEventLog: noop, trainingSpawnAt: noop, isTrainingGround: () => false,
  syncPerformanceLabAccess: noop, clearDesktopCameraKeys: noop, cancelDesktopEdgePan: noop, updateDesktopEdgePointer: noop,
  syncVirtualCursorElement: noop, cameraDiagLog: noop, setDesktopCameraConfig: noop, getDesktopCameraDiagnostics: () => ({}),
  desktopCameraNav: { edgePanEnabled: true, edgePanSpeed: 13.5, wasdPanEnabled: true, wasdPanSpeed: 13.5, middleDragEnabled: true, dragSensitivity: 1.0, fullscreenConfineEnabled: true },
  virtualCursor: { active: false, x: 480, y: 270, overHud: false, hoverEl: null, userDismissed: false, lockDenied: false, consecutiveTransientFailures: 0, programmaticRelease: false, programmaticReleaseUntil: 0, lastReleaseAt: 0, lastUnlockAt: 0, lastEscapeAt: 0, lastFailureAt: 0, lastHandledReqId: null, lastHandledReqAt: 0, pendingLockRequest: null, pendingSeed: null },
  formationLayout: () => ({ soldiers: [[0, 0], [0, 0], [0, 0], [0, 0]], hero: [0, 0] }),
  formationMemberOffset: () => ({ x: 0, z: 0 }), stanceLocalOffset: () => [0, 0], turnHopHeight: () => 0,
  applyStageMap(mapId) {
   const m = POINT_CONTROL_MAPS[mapId];
   if (!m) return;
   activeMapId = m.id; W = m.width; H = m.height; MAP_CENTER = m.center; CRYSTAL_TILE = m.crystalTile; obstacles = m.obstacles; heights = m.heights;
  },
  updateCameraPose: noop, resetCameraView: noop, centerCameraOnTile: noop, cancelCameraCenter: noop, stopCameraFollow: noop,
  clearWalkingVisuals: noop, clearIndividualVisuals: noop, focusBattlefieldCanvas: noop,
  render: noop, notify: noop, playSound: noop, lobbyButtons: noop,
  p2pSend: () => true, sendSnapshot: noop, publishSnapshot: () => true,
  cancelSnapshotTransfers: noop, cancelSnapshotTransfer: noop,
  updateRosterAfterDeparture: noop, presentGuestAuthority: noop,
  netLabel: noop, leaveGuestRoom: noop, leaveLocal: noop,
  stopFailedFrame(c, a, e) { throw e || new Error(c); },
 });
 runInContext('var globalThis=this;let individualAnimationMode="warband-anchoring";let individualVisuals=new Map(),occupationAttacks=new Map(),occupationGuestStrikes=new WeakSet(),occupationGuestBattle=null;let individualVisualTime=null,individualVisualPhase=null,individualVisualBattle=null;', ctx);
 for (const part of ENGINE_PARTS) runInContext(readEngine(part), ctx);
 const animKeyMatch = ANIM_KEY_CODE.match(/function individualAnimationBattleKey\(\)\{[\s\S]*?\}/);
 assert.ok(animKeyMatch);
 runInContext(animKeyMatch[0], ctx);
 if (withNetwork) {
  runInContext(NETWORK_CODE.slice(0, NETWORK_CODE.indexOf('async function room(')), ctx);
  runInContext(NETWORK_CODE.slice(NETWORK_CODE.indexOf('function sendSnapshot(')), ctx);
 }
 runInContext('reset();', ctx);
 const plain = v => JSON.parse(JSON.stringify(v));
 const step = (sec, dt = 0.05) => {
  const n = Math.max(1, Math.round(sec / dt));
  for (let i = 0; i < n; i++) runInContext(`update(${dt}, ${dt})`, ctx);
 };
 return { ctx, getEl: $, plain, step };
}

function createHostGuestCluster(playerCount = 3) {
 const host = createCampaignHarness({ withNetwork: true });
 const guests = new Map();
 const sentByHost = [];
 const hostHandlers = {};
 const hostRoom = {
  makeAction(key) {
   return {
    send(payload, target) {
     const peerKey = typeof target === 'string' ? target : target?.target ?? null;
     sentByHost.push({ key, payload: host.plain(payload), target: peerKey });
     const targets = peerKey ? [peerKey] : [...guests.keys()];
     for (const pid of targets) {
      const g = guests.get(pid);
      if (g && !g.disconnected && g.handlers[key]) g.handlers[key](host.plain(payload), { peerId: 'host-peer' });
     }
    },
    set onMessage(fn) { hostHandlers[key] = fn; },
    get onMessage() { return hostHandlers[key]; },
   };
  },
  onPeerJoin() {}, onPeerLeave() {}, leave() {},
 };
 host.ctx.__room = hostRoom;
 host.ctx.__p2pSendHost = (key, payload, target) => {
  const peerKey = typeof target === 'string' ? target : target?.target ?? null;
  sentByHost.push({ key, payload: host.plain(payload), target: peerKey });
  const targets = peerKey ? [peerKey] : [...guests.keys()];
  for (const pid of targets) {
   const g = guests.get(pid);
   if (g && !g.disconnected && g.handlers[key]) g.handlers[key](host.plain(payload), { peerId: 'host-peer' });
  }
  return true;
 };
 runInContext(`
  state.phase='lobby';
  net.mode='host';net.slot=0;net.localPeer='host-peer';net.session=1;net.channel={};
  net.members=[{slot:0,name:'Host',peerId:'host-peer'}];
  net.peers.clear();net.disconnectedRunPeers.clear();
  p2pSend=__p2pSendHost;
  configureActions(__room);
 `, host.ctx);

 for (let slot = 1; slot < playerCount; slot++) {
  const peerId = `peer-${slot}`;
  const gh = createCampaignHarness({ withNetwork: true });
  const guestSent = [];
  const gHandlers = {};
  const gRoom = {
   makeAction(key) {
    return {
     send(payload) {
      guestSent.push({ key, payload: gh.plain(payload) });
      if (!entry.disconnected && hostHandlers[key]) hostHandlers[key](gh.plain(payload), { peerId });
     },
     set onMessage(fn) { gHandlers[key] = fn; },
     get onMessage() { return gHandlers[key]; },
    };
   },
   onPeerJoin() {}, onPeerLeave() {}, leave() {},
  };
  const entry = { slot, peerId, h: gh, sent: guestSent, handlers: gHandlers, disconnected: false };
  guests.set(peerId, entry);
  gh.ctx.__room = gRoom;
  gh.ctx.__p2pSendGuest = (key, payload) => {
   guestSent.push({ key, payload: gh.plain(payload) });
   if (!entry.disconnected && hostHandlers[key]) hostHandlers[key](gh.plain(payload), { peerId });
   return true;
  };
  runInContext(`
   net.mode='connecting';net.intent='guest';net.myName='Player ${slot + 1}';net.session=1;net.channel={};
   p2pSend=__p2pSendGuest;
   configureActions(__room);
   __room.onPeerJoin('host-peer');
  `, gh.ctx);
  const hello = guestSent.find(m => m.key === 'hello');
  assert.ok(hello, `Guest ${slot} sent hello`);
  assert.equal(hello.payload.campaignRouteVersion, 1, `Guest ${slot} advertises campaignRouteVersion: 1`);
  assert.equal(runInContext('net.mode', gh.ctx), 'guest', `Guest ${slot} admitted via welcome`);
  assert.equal(runInContext('net.campaignRouteVersion', gh.ctx), 1, `Guest ${slot} received campaignRouteVersion: 1`);
 }

 const syncAll = () => {
  runInContext(`net.snapshotTransfers.clear();publishSnapshot();`, host.ctx);
 };
 const disconnect = slot => {
  const peerId = `peer-${slot}`;
  const entry = guests.get(peerId);
  entry.disconnected = true;
  runInContext(`__room.onPeerLeave(${JSON.stringify(peerId)})`, host.ctx);
 };
 const reconnect = slot => {
  const peerId = `peer-${slot}`;
  const entry = guests.get(peerId);
  entry.disconnected = false;
  runInContext(`net.snapshotTransfers.clear();`, host.ctx);
  runInContext(`net.mode='connecting';net.intent='guest';__room.onPeerJoin('host-peer');`, entry.h.ctx);
 };
 return { host, guests, sentByHost, hostRoom, syncAll, disconnect, reconnect };
}

test('CAM-ROUTE-01 Section 3/4/5/11/12/16A: Solo branching expedition (Wilderness A & B), distinct node states, encounter loot without grant-on-select, Eastern Front convergence, backtracking & permanent exclusion', () => {
 // --- EXPEDITION 1: Beachhead -> Wilderness A (ATK / HP) -> Eastern Front -> Backtrack -> Act I Exit ---
 const h1 = createCampaignHarness();
 assert.equal(runInContext(`startAct1Campaign({players:[0], startingGold: 20})`, h1.ctx), true);

 // Verify 4-node graph & distinct multi-dimensional node states at launch
 assert.deepEqual(h1.plain(runInContext(`campaignNodeOrder()`, h1.ctx)), ['beachhead', 'wilderness_a', 'wilderness_b', 'eastern_front']);
 const stInit = h1.plain(runInContext(`Object.fromEntries(campaignNodeOrder().map(id => [id, campaignNodeState(id)]))`, h1.ctx));
 assert.equal(stInit.beachhead.occupied, true);
 assert.equal(stInit.beachhead.visited, true);
 assert.equal(stInit.beachhead.unlocked, true);
 assert.equal(stInit.beachhead.completed, false);
 assert.equal(stInit.wilderness_a.defined, true);
 assert.equal(stInit.wilderness_a.unlocked, false);
 assert.equal(stInit.wilderness_a.excluded, false);
 assert.equal(stInit.wilderness_b.defined, true);
 assert.equal(stInit.eastern_front.defined, true);

 // Capture Beachhead mandatory objective (bh-ridge) -> triggers route selection pause!
 runInContext(`
  for (const e of state.enemies.filter(e => e.pcObjectiveId === 'bh-ridge')) hurt(e, 9999);
  squadById(0).x = 21; squadById(0).z = 10;
  squadById(1).x = 20.5; squadById(1).z = 10;
 `, h1.ctx);
 h1.step(10);

 assert.equal(runInContext(`isCampaignRouteSelectionPaused()`, h1.ctx), true, 'completing Beachhead triggers route-selection pause');
 const rs1 = h1.plain(runInContext(`act1Campaign.routeSelection`, h1.ctx));
 assert.equal(rs1.fromNodeId, 'beachhead');
 assert.equal(rs1.candidates.length, 2);
 assert.deepEqual(rs1.candidates.map(c => [c.directionLabel, c.nodeId]), [['LEFT', 'wilderness_a'], ['RIGHT', 'wilderness_b']]);
 assert.deepEqual(rs1.candidates[0].lootPreview.items.map(i => i.label), ['+1 ATK', '+1 HP']);
 assert.deepEqual(rs1.candidates[1].lootPreview.items.map(i => i.label), ['+1 ATK', '+0.1 MSPD']);

 // Prog before choosing route
 const progBeforeVote = h1.plain(runInContext(`campaignProgressionFor(0)`, h1.ctx));
 assert.deepEqual(progBeforeVote, { atk: 0, hp: 0, speed: 0 });

 // Solo vote resolves immediately (no 30s wait)
 const voteA = h1.plain(runInContext(`submitCampaignRouteVote(0, 'wilderness_a', act1Campaign.routeSelection.sessionId)`, h1.ctx));
 assert.equal(voteA.ok, true);
 assert.equal(voteA.resolved, true, 'Solo vote commits immediately without 30s wait');
 assert.equal(voteA.resolution.winningNodeId, 'wilderness_a');
 assert.equal(runInContext(`isCampaignRouteSelectionPaused()`, h1.ctx), false, 'gameplay resumes after route commit');
 assert.equal(runInContext(`act1Campaign.activeNodeId`, h1.ctx), 'beachhead', 'unlocking destination does NOT auto-travel party');
 assert.deepEqual(h1.plain(runInContext(`campaignProgressionFor(0)`, h1.ctx)), { atk: 0, hp: 0, speed: 0 }, 'committing Wilderness A does NOT directly grant advertised ATK/HP');
 assert.equal(runInContext(`act1Campaign.excludedNodes.has('wilderness_b')`, h1.ctx), true, 'Wilderness B permanently excluded');
 assert.equal(runInContext(`act1Campaign.nodeContexts.has('wilderness_b')`, h1.ctx), false, 'excluded Wilderness B is never instantiated');
 assert.equal(runInContext(`ensureCampaignNodeContext('wilderness_b')`, h1.ctx), null, 'ensureCampaignNodeContext refuses excluded node');

 // Attempting to travel to excluded Wilderness B is rejected
 runInContext(`{
  const ex = ACT1_NODE_SPECS.beachhead.extractions.find(e => e.id === 'bh-east-extract');
  for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
 }`, h1.ctx);
 assert.equal(h1.plain(runInContext(`travelCampaignParty(0, 'wilderness_b')`, h1.ctx)).reason, 'route-excluded');

 // Physical extraction travels to Wilderness A; still no free loot on arrival
 const toA = h1.plain(runInContext(`travelCampaignParty(0, 'wilderness_a')`, h1.ctx));
 assert.equal(toA.ok, true);
 assert.equal(runInContext(`act1Campaign.activeNodeId`, h1.ctx), 'wilderness_a');
 assert.deepEqual(h1.plain(runInContext(`campaignProgressionFor(0)`, h1.ctx)), { atk: 0, hp: 0, speed: 0 }, 'arriving at Wilderness A grants zero free stats');

 // Clear both Wilderness A optional sites and collect pickups -> acquires advertised +1 ATK and +1 HP!
 runInContext(`{
  const s0 = squadById(0);
  s0.x = 20; s0.z = 5;
 }`, h1.ctx);
 h1.step(0.2);
 runInContext(`for (const e of state.enemies.filter(e => e.pcSiteId === 'wla-raider-camp')) hurt(e, 9999);`, h1.ctx);
 h1.step(0.2);
 runInContext(`squadById(0).x = 20; squadById(0).z = 4;`, h1.ctx);
 h1.step(0.2);
 assert.deepEqual(h1.plain(runInContext(`campaignProgressionFor(0)`, h1.ctx)), { atk: 1, hp: 0, speed: 0 }, 'Wilderness A Raider Camp yields +1 ATK');

 runInContext(`squadById(0).x = 29; squadById(0).z = 20;`, h1.ctx);
 h1.step(0.2);
 runInContext(`for (const e of state.enemies.filter(e => e.pcSiteId === 'wla-hollow-stash')) hurt(e, 9999);`, h1.ctx);
 h1.step(0.2);
 runInContext(`squadById(0).x = 29; squadById(0).z = 21;`, h1.ctx);
 h1.step(0.2);
 assert.deepEqual(h1.plain(runInContext(`campaignProgressionFor(0)`, h1.ctx)), { atk: 1, hp: 1, speed: 0 }, 'Wilderness A Hollow Stash yields +1 HP (exact match to +1 ATK / +1 HP preview)');

 // Complete Wilderness A mandatory objective (wla-crossing) -> single onward destination Eastern Front unlocks with NO route vote!
 runInContext(`
  for (const e of state.enemies.filter(e => e.pcObjectiveId === 'wla-crossing')) hurt(e, 9999);
  squadById(0).x = 40; squadById(0).z = 12;
  squadById(1).x = 40.5; squadById(1).z = 12;
 `, h1.ctx);
 h1.step(12);
 assert.equal(runInContext(`isCampaignRouteSelectionPaused()`, h1.ctx), false, 'single onward destination never opens a mandatory route vote');
 assert.equal(runInContext(`act1Campaign.unlockedNodes.includes('eastern_front')`, h1.ctx), true, 'Eastern Front unlocked');
 assert.equal(runInContext(`act1Campaign.activeNodeId`, h1.ctx), 'wilderness_a', 'does not auto-travel to Eastern Front');

 // Travel to Eastern Front -> backtrack to Beachhead -> confirm NO repeated route vote, NO duplicate rewards, Wilderness B still excluded!
 runInContext(`{
  const ex = ACT1_NODE_SPECS.wilderness_a.extractions.find(e => e.id === 'wla-east-extract');
  for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
  act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
 }`, h1.ctx);
 assert.equal(h1.plain(runInContext(`travelCampaignParty(0, 'eastern_front')`, h1.ctx)).ok, true);
 assert.equal(runInContext(`act1Campaign.activeNodeId`, h1.ctx), 'eastern_front');

 runInContext(`{
  const ex = ACT1_NODE_SPECS.eastern_front.extractions.find(e => e.id === 'fo-west-extract');
  for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
  act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
 }`, h1.ctx);
 assert.equal(h1.plain(runInContext(`travelCampaignParty(0, 'beachhead')`, h1.ctx)).ok, true);
 h1.step(1);
 assert.equal(runInContext(`isCampaignRouteSelectionPaused()`, h1.ctx), false, 'revisiting completed Beachhead never reopens resolved route vote');
 assert.equal(h1.plain(runInContext(`openCampaignRouteSelection('beachhead', ACT1_NODE_SPECS.beachhead.outgoingRoutes)`, h1.ctx)).reason, 'already-committed');
 assert.equal(h1.plain(runInContext(`claimCampaignEntitlement(0, 'act1:wilderness_a:raider-camp', 'extraction')`, h1.ctx)).claimed, false, 'no duplicate reward claim after backtracking');

 // Return to Eastern Front, complete both mandatory objectives, and exit Act I cleanly
 runInContext(`{
  const ex = ACT1_NODE_SPECS.beachhead.extractions.find(e => e.id === 'bh-east-extract');
  for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
  act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
 }`, h1.ctx);
 assert.equal(h1.plain(runInContext(`travelCampaignParty(0, 'eastern_front')`, h1.ctx)).ok, true);
 runInContext(`
  for (const e of state.enemies) hurt(e, 9999);
  const g = ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o => o.id === 'fo-gate');
  const c = ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o => o.id === 'fo-citadel');
  squadById(0).x = g.x; squadById(0).z = g.z;
  squadById(1).x = c.x; squadById(1).z = c.z;
 `, h1.ctx);
 h1.step(35);
 assert.equal(runInContext(`act1Campaign.actComplete`, h1.ctx), true, 'Eastern Front unlocks Act I Exit');
 runInContext(`{
  const dep = ACT1_NODE_SPECS.eastern_front.extractions.find(e => e.id === 'fo-departure');
  for (const s of state.squads) { s.x = dep.x; s.z = dep.z; s.lastCombatAt = -999; }
  act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
 }`, h1.ctx);
 assert.equal(h1.plain(runInContext(`completeAct1Departure(0)`, h1.ctx)).ok, true);
 assert.equal(runInContext(`act1Campaign.win`, h1.ctx), true);

 // --- EXPEDITION 2: Beachhead -> Wilderness B (ATK / MSPD) -> Eastern Front ---
 const h2 = createCampaignHarness();
 assert.equal(runInContext(`startAct1Campaign({players:[0], startingGold: 20})`, h2.ctx), true);
 runInContext(`
  for (const e of state.enemies.filter(e => e.pcObjectiveId === 'bh-ridge')) hurt(e, 9999);
  squadById(0).x = 21; squadById(0).z = 10;
  squadById(1).x = 20.5; squadById(1).z = 10;
 `, h2.ctx);
 h2.step(10);
 const voteB = h2.plain(runInContext(`submitCampaignRouteVote(0, 'wilderness_b', act1Campaign.routeSelection.sessionId)`, h2.ctx));
 assert.equal(voteB.ok, true);
 assert.equal(voteB.resolution.winningNodeId, 'wilderness_b');
 assert.equal(runInContext(`act1Campaign.excludedNodes.has('wilderness_a')`, h2.ctx), true, 'Wilderness A permanently excluded when B chosen');
 assert.equal(runInContext(`act1Campaign.nodeContexts.has('wilderness_a')`, h2.ctx), false);
 runInContext(`{
  const ex = ACT1_NODE_SPECS.beachhead.extractions.find(e => e.id === 'bh-east-extract');
  for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
 }`, h2.ctx);
 assert.equal(h2.plain(runInContext(`travelCampaignParty(0, 'wilderness_b')`, h2.ctx)).ok, true);

 // Acquire Wilderness B encounter loot (+0.1 MSPD from Raider Camp, +1 ATK from Hollow Stash)
 runInContext(`{const rc = ACT1_NODE_SPECS.wilderness_b.battlefieldSpec.sites.find(s => s.id === 'wlb-raider-camp'); squadById(0).x = rc.x; squadById(0).z = rc.z + 1;}`, h2.ctx);
 h2.step(0.2);
 runInContext(`for (const e of state.enemies.filter(e => e.pcSiteId === 'wlb-raider-camp')) hurt(e, 9999);`, h2.ctx);
 h2.step(0.2);
 runInContext(`{const rc = ACT1_NODE_SPECS.wilderness_b.battlefieldSpec.sites.find(s => s.id === 'wlb-raider-camp'); squadById(0).x = rc.x; squadById(0).z = rc.z;}`, h2.ctx);
 h2.step(0.2);
 runInContext(`{const hs = ACT1_NODE_SPECS.wilderness_b.battlefieldSpec.sites.find(s => s.id === 'wlb-hollow-stash'); squadById(0).x = hs.x; squadById(0).z = hs.z - 1;}`, h2.ctx);
 h2.step(0.2);
 runInContext(`for (const e of state.enemies.filter(e => e.pcSiteId === 'wlb-hollow-stash')) hurt(e, 9999);`, h2.ctx);
 h2.step(0.2);
 runInContext(`{const hs = ACT1_NODE_SPECS.wilderness_b.battlefieldSpec.sites.find(s => s.id === 'wlb-hollow-stash'); squadById(0).x = hs.x; squadById(0).z = hs.z;}`, h2.ctx);
 h2.step(0.2);
 assert.deepEqual(h2.plain(runInContext(`campaignProgressionFor(0)`, h2.ctx)), { atk: 1, hp: 0, speed: 1 }, 'Wilderness B yields +1 ATK and +0.1 MSPD (zero HP leakage from Wilderness A)');

 // Complete wlb-crossing -> Eastern Front unlocks cleanly
 runInContext(`{
  for (const e of state.enemies.filter(e => e.pcObjectiveId === 'wlb-crossing')) hurt(e, 9999);
  const cr = ACT1_NODE_SPECS.wilderness_b.battlefieldSpec.objectives.find(o => o.id === 'wlb-crossing');
  squadById(0).x = cr.x; squadById(0).z = cr.z;
  squadById(1).x = cr.x + 0.5; squadById(1).z = cr.z;
 }`, h2.ctx);
 h2.step(12);
 assert.equal(runInContext(`act1Campaign.unlockedNodes.includes('eastern_front')`, h2.ctx), true, 'Wilderness B converges into Eastern Front');
});

test('CAM-ROUTE-01 Section 8/9/10/14/16B: Multiplayer voting (2P/3P/4P), countdown start on first vote, revision, abstention, eligibility changes, wiped voter, 2-way & 3-way authoritative random ties, and zero-vote fallback', () => {
 // --- 1) 4-Player Majority, Countdown-on-First-Vote, Revision, Wiped Voter, Standby/Disconnect Eligibility ---
 const c4 = createHostGuestCluster(4);
 runInContext(`startAct1Campaign({allowHost: true, players: [0, 1, 2, 3], startingGold: 20})`, c4.host.ctx);
 // Wipe P1 (slot 1) completely while connected -> must STILL be eligible to vote (CA-07)!
 runInContext(`
  for (const s of state.squads.filter(u => u.owner === 1)) { s.hp = 0; s.alive = false; s.soldiers = 0; s.lifecycle = 'respawning'; s.respawnRemaining = 10; }
  refreshCampaignOwnerWipeStates();
 `, c4.host.ctx);
 assert.equal(runInContext(`act1Campaign.wipedOwners.has(1)`, c4.host.ctx), true);
 // Place P3 (slot 3) in standby -> excluded from voting!
 assert.equal(c4.host.plain(runInContext(`setCampaignOwnerStandby(0, 3, true)`, c4.host.ctx)).ok, true);

 // Open route selection
 assert.equal(c4.host.plain(runInContext(`openCampaignRouteSelection('beachhead', ACT1_NODE_SPECS.beachhead.outgoingRoutes)`, c4.host.ctx)).ok, true);
 c4.syncAll();

 // Verify countdown has NOT started even after 15 seconds of real-time waiting!
 runInContext(`update(0.05, 15.0)`, c4.host.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection.countdownStarted`, c4.host.ctx), false, 'no countdown before first vote');
 assert.equal(runInContext(`act1Campaign.routeSelection.countdownRemainingSec`, c4.host.ctx), 30);
 assert.deepEqual(c4.host.plain(runInContext(`act1Campaign.routeSelection.eligibleOwners`, c4.host.ctx)), [0, 1, 2], 'connected wiped P1 included; standby P3 excluded');

 // Reject standby voter, stale sessionId, and invalid candidate
 assert.equal(c4.host.plain(runInContext(`submitCampaignRouteVote(3, 'wilderness_b', act1Campaign.routeSelection.sessionId)`, c4.host.ctx)).reason, 'ineligible-voter');
 assert.equal(c4.host.plain(runInContext(`submitCampaignRouteVote(0, 'wilderness_a', 'wrong-session')`, c4.host.ctx)).reason, 'stale-session');
 assert.equal(c4.host.plain(runInContext(`submitCampaignRouteVote(0, 'eastern_front', act1Campaign.routeSelection.sessionId)`, c4.host.ctx)).reason, 'invalid-candidate');

 // First valid vote from wiped P1 starts 30s countdown!
 const sid4 = runInContext(`act1Campaign.routeSelection.sessionId`, c4.host.ctx);
 runInContext(`requestCampaignAction({op:'route-vote', targetNodeId:'wilderness_b', sessionId:${JSON.stringify(sid4)}})`, c4.guests.get('peer-1').h.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection.countdownStarted`, c4.host.ctx), true, 'first valid vote starts 30s countdown');
 assert.equal(runInContext(`act1Campaign.routeSelection.votes[1]`, c4.host.ctx), 'wilderness_b', 'wiped connected Guest vote accepted');

 // Duplicate vote from P1 does not double vote weight
 runInContext(`requestCampaignAction({op:'route-vote', targetNodeId:'wilderness_b', sessionId:${JSON.stringify(sid4)}})`, c4.guests.get('peer-1').h.ctx);
 // Advance 10s -> countdown ticks to 20s; vote revision by P1 does NOT restart countdown!
 runInContext(`update(0.05, 10.0)`, c4.host.ctx);
 assert.equal(Math.round(runInContext(`act1Campaign.routeSelection.countdownRemainingSec`, c4.host.ctx)), 20);
 runInContext(`requestCampaignAction({op:'route-vote', targetNodeId:'wilderness_a', sessionId:${JSON.stringify(sid4)}})`, c4.guests.get('peer-1').h.ctx);
 assert.equal(Math.round(runInContext(`act1Campaign.routeSelection.countdownRemainingSec`, c4.host.ctx)), 20, 'revising vote does NOT restart countdown');

 // P3 resumes during voting -> becomes eligible WITHOUT restarting countdown!
 runInContext(`requestCampaignAction({op:'resume-standby'})`, c4.guests.get('peer-3').h.ctx);
 assert.deepEqual(c4.host.plain(runInContext(`act1Campaign.routeSelection.eligibleOwners`, c4.host.ctx)), [0, 1, 2, 3]);
 assert.equal(Math.round(runInContext(`act1Campaign.routeSelection.countdownRemainingSec`, c4.host.ctx)), 20, 'resuming during vote does NOT restart countdown');

 // Host votes A, P2 votes B, P3 abstains -> expire remaining 20s -> majority (2 A vs 1 B, 1 abstention) commits A with NO coin toss!
 runInContext(`submitCampaignRouteVote(0, 'wilderness_a', ${JSON.stringify(sid4)})`, c4.host.ctx);
 runInContext(`requestCampaignAction({op:'route-vote', targetNodeId:'wilderness_b', sessionId:${JSON.stringify(sid4)}})`, c4.guests.get('peer-2').h.ctx);
 runInContext(`update(0.05, 20.5)`, c4.host.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection`, c4.host.ctx), null, 'majority commits immediately without tie reveal');
 assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.chosenNodeId`, c4.host.ctx), 'wilderness_a');
 assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.method`, c4.host.ctx), 'majority');
 // Late vote after resolution is rejected
 assert.equal(c4.host.plain(runInContext(`submitCampaignRouteVote(3, 'wilderness_b', ${JSON.stringify(sid4)})`, c4.host.ctx)).reason, 'no-route-selection');
 // Guest mirrors received identical committed result
 c4.syncAll();
 for (const [, g] of c4.guests) {
  assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.chosenNodeId`, g.h.ctx), 'wilderness_a');
  assert.equal(runInContext(`act1Campaign.excludedNodes.has('wilderness_b')`, g.h.ctx), true);
 }

 // --- 2) Two-Way Tie (2P) with Deterministic RNG, Tie-Reveal Lock, Reconnect Mid-Reveal & Identical Client Outcome ---
 const c2 = createHostGuestCluster(2);
 // Roll 0.75 on [wilderness_a, wilderness_b] => index 1 => wilderness_b
 runInContext(`startAct1Campaign({allowHost: true, players: [0, 1], startingGold: 20, routeRng: () => 0.75})`, c2.host.ctx);
 runInContext(`openCampaignRouteSelection('beachhead', ACT1_NODE_SPECS.beachhead.outgoingRoutes)`, c2.host.ctx);
 c2.syncAll();
 const sid2 = runInContext(`act1Campaign.routeSelection.sessionId`, c2.host.ctx);
 runInContext(`submitCampaignRouteVote(0, 'wilderness_a', ${JSON.stringify(sid2)})`, c2.host.ctx);
 runInContext(`requestCampaignAction({op:'route-vote', targetNodeId:'wilderness_b', sessionId:${JSON.stringify(sid2)}})`, c2.guests.get('peer-1').h.ctx);
 // Enters 2.0s tie-reveal with authoritative winner ALREADY fixed!
 assert.equal(runInContext(`act1Campaign.routeSelection.phase`, c2.host.ctx), 'tie-reveal');
 assert.equal(runInContext(`act1Campaign.routeSelection.winningNodeId`, c2.host.ctx), 'wilderness_b');
 assert.deepEqual(c2.host.plain(runInContext(`act1Campaign.routeSelection.tiedCandidates`, c2.host.ctx)), ['wilderness_a', 'wilderness_b']);
 // Attempt to reroll via late vote or reconnect during tie-reveal MUST NOT change winningNodeId!
 assert.equal(c2.host.plain(runInContext(`submitCampaignRouteVote(0, 'wilderness_a', ${JSON.stringify(sid2)})`, c2.host.ctx)).reason, 'already-resolved');
 c2.disconnect(1);
 c2.reconnect(1);
 assert.equal(runInContext(`act1Campaign.routeSelection.winningNodeId`, c2.host.ctx), 'wilderness_b', 'reconnect during tie-reveal never rerolls');
 assert.equal(runInContext(`act1Campaign.routeSelection.winningNodeId`, c2.guests.get('peer-1').h.ctx), 'wilderness_b', 'Guest sees identical authoritative tie winner');
 // Finish 2.0s tie-reveal
 runInContext(`update(0.05, 2.1)`, c2.host.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection`, c2.host.ctx), null);
 assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.chosenNodeId`, c2.host.ctx), 'wilderness_b');
 assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.method`, c2.host.ctx), 'tie-random');
 c2.syncAll();
 assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.chosenNodeId`, c2.guests.get('peer-1').h.ctx), 'wilderness_b');

 // --- 3) Three-Choice Test Graph: 3-Way Tie (1/3 each) AND 2-Way Leading Tie (0-vote 3rd option excluded from random draw!) ---
 const threeChoiceGraph = {
  order: ['beachhead', 'wilderness_a', 'wilderness_c', 'wilderness_b', 'eastern_front'],
  nodes: {
   beachhead: {
    ...JSON.parse(JSON.stringify(runInContext('ACT1_NODE_SPECS.beachhead', c2.host.ctx))),
    outgoingRoutes: [
     { nodeId: 'wilderness_a', slot: 'left', directionLabel: 'LEFT' },
     { nodeId: 'wilderness_c', slot: 'center', directionLabel: 'CENTER' },
     { nodeId: 'wilderness_b', slot: 'right', directionLabel: 'RIGHT' },
    ],
   },
   wilderness_c: {
    ...JSON.parse(JSON.stringify(runInContext('ACT1_NODE_SPECS.wilderness_a', c2.host.ctx))),
    nodeId: 'wilderness_c',
    name: 'Wilderness C',
    subtitle: 'Central Pass · HP / MSPD',
    graphPos: { col: 1, row: 1 },
    lootPreview: { summary: 'HP / MSPD', categories: ['Defensive', 'Mobility'], items: [{ label: '+1 HP', stat: 'hp', delta: 1 }, { label: '+0.1 MSPD', stat: 'speed', delta: 0.1 }] },
   },
  },
 };
 // 3-way tie (1-1-1) with roll 0.50 -> picks index 1 ('wilderness_c')
 const h3a = createCampaignHarness();
 h3a.ctx.__g = threeChoiceGraph;
 runInContext(`startAct1Campaign({players:[0, 1, 2], graphOverride: __g, routeRng: () => 0.50})`, h3a.ctx);
 runInContext(`openCampaignRouteSelection('beachhead', campaignNodeSpec('beachhead').outgoingRoutes)`, h3a.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection.candidates.length`, h3a.ctx), 3);
 runInContext(`submitCampaignRouteVote(0, 'wilderness_a'); submitCampaignRouteVote(1, 'wilderness_c'); submitCampaignRouteVote(2, 'wilderness_b');`, h3a.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection.phase`, h3a.ctx), 'tie-reveal');
 assert.deepEqual(h3a.plain(runInContext(`act1Campaign.routeSelection.tiedCandidates`, h3a.ctx)), ['wilderness_a', 'wilderness_c', 'wilderness_b']);
 assert.equal(runInContext(`act1Campaign.routeSelection.winningNodeId`, h3a.ctx), 'wilderness_c');
 runInContext(`update(0.05, 2.2)`, h3a.ctx);
 assert.equal(runInContext(`act1Campaign.excludedNodes.has('wilderness_a')`, h3a.ctx), true);
 assert.equal(runInContext(`act1Campaign.excludedNodes.has('wilderness_b')`, h3a.ctx), true);
 assert.equal(runInContext(`act1Campaign.unlockedNodes.includes('wilderness_c')`, h3a.ctx), true);

 // 2-way leading tie in 3-choice graph (A=1, B=1, C=0) with roll 0.99 -> MUST pick only from [A, B], NEVER C!
 const h3b = createCampaignHarness();
 h3b.ctx.__g = threeChoiceGraph;
 runInContext(`startAct1Campaign({players:[0, 1, 2], graphOverride: __g, routeRng: () => 0.99})`, h3b.ctx);
 runInContext(`openCampaignRouteSelection('beachhead', campaignNodeSpec('beachhead').outgoingRoutes)`, h3b.ctx);
 runInContext(`submitCampaignRouteVote(0, 'wilderness_a'); submitCampaignRouteVote(1, 'wilderness_b');`, h3b.ctx);
 runInContext(`update(0.05, 31.0)`, h3b.ctx);
 assert.deepEqual(h3b.plain(runInContext(`act1Campaign.routeSelection.tiedCandidates`, h3b.ctx)), ['wilderness_a', 'wilderness_b'], '0-vote 3rd candidate excluded from tie pool');
 assert.equal(runInContext(`act1Campaign.routeSelection.winningNodeId`, h3b.ctx), 'wilderness_b');

 // --- 4) Disconnect Removing Vote -> Immediate Resolution & Zero-Valid-Vote Fallback ---
 const cZero = createHostGuestCluster(2);
 runInContext(`startAct1Campaign({allowHost: true, players: [0, 1], startingGold: 20, routeRng: () => 0.2})`, cZero.host.ctx);
 runInContext(`openCampaignRouteSelection('beachhead', ACT1_NODE_SPECS.beachhead.outgoingRoutes)`, cZero.host.ctx);
 cZero.syncAll();
 // P1 votes first (starts 30s countdown), then P1 disconnects -> 0 valid votes remain, countdown continues -> expires -> zero-vote random fallback!
 runInContext(`requestCampaignAction({op:'route-vote', targetNodeId:'wilderness_b', sessionId:act1Campaign.routeSelection.sessionId})`, cZero.guests.get('peer-1').h.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection.countdownStarted`, cZero.host.ctx), true);
 cZero.disconnect(1);
 assert.deepEqual(cZero.host.plain(runInContext(`act1Campaign.routeSelection.votes`, cZero.host.ctx)), {}, 'disconnected voter vote removed');
 // Host (slot 0) abstains until countdown expires
 runInContext(`update(0.05, 30.5)`, cZero.host.ctx);
 assert.equal(runInContext(`act1Campaign.routeSelection.resolutionMethod`, cZero.host.ctx), 'zero-vote-random');
 assert.equal(runInContext(`act1Campaign.routeSelection.winningNodeId`, cZero.host.ctx), 'wilderness_a');
 runInContext(`update(0.05, 2.2)`, cZero.host.ctx);
 assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.chosenNodeId`, cZero.host.ctx), 'wilderness_a');
 // Reconnecting P1 after resolution syncs committed result without reopening vote!
 cZero.reconnect(1);
 assert.equal(runInContext(`act1Campaign.routeSelection`, cZero.host.ctx), null);
 assert.equal(runInContext(`act1Campaign.committedRoutes.beachhead.chosenNodeId`, cZero.guests.get('peer-1').h.ctx), 'wilderness_a');
});

test('CAM-ROUTE-01 Section 6/16C: Authoritative route-selection pause freezes all simulation/combat/timers while keeping countdown & comms active and preserving unrelated manual pause', () => {
 const c = createHostGuestCluster(2);
 runInContext(`startAct1Campaign({allowHost: true, players: [0, 1], startingGold: 30})`, c.host.ctx);
 // Issue movement orders, wound a squad near medical camp, and position an enemy nearby
 runInContext(`
  const s0 = squadById(0);
  s0.x = 6; s0.z = 7; s0.hp = Math.floor(s0.maxHp * 0.5); s0.lastCombatAt = -99;
  applyAction(s0.id, { type: 'move', x: 14, z: 10 }, 0);
  const e0 = state.enemies[0];
  e0.x = 18; e0.z = 10;
 `, c.host.ctx);
 c.host.step(0.2);
 // Set an unrelated manual pause BEFORE opening route selection to verify orthogonal preservation!
 runInContext(`state.paused = true; syncCampaignPauseAndSpeed();`, c.host.ctx);
 runInContext(`openCampaignRouteSelection('beachhead', ACT1_NODE_SPECS.beachhead.outgoingRoutes)`, c.host.ctx);
 c.syncAll();

 const before = c.host.plain(runInContext(`({
  t: state.time,
  s0: { x: squadById(0).x, z: squadById(0).z, hp: squadById(0).hp },
  e0: { x: state.enemies[0].x, z: state.enemies[0].z, hp: state.enemies[0].hp },
  objProg: state.pointControl.objectives[0].progress,
 })`, c.host.ctx));

 // Host and Guest combat/movement/upgrade/travel commands MUST be rejected during route-selection pause
 assert.equal(runInContext(`applyAction(0, { type: 'move', x: 10, z: 10 }, 0)`, c.host.ctx), undefined);
 assert.equal(c.host.plain(runInContext(`handleCampaignPlayerAction(0, { op: 'upgrade', effectKey: 'atk' })`, c.host.ctx)).reason, 'route-selection-paused');
 // Guest move command rejected cleanly via orderAck(accepted:false)
 runInContext(`p2pSend('cmd', { squadId: 2, seq: 1, action: { type: 'move', x: 10, z: 10 }, nodeId: act1Campaign.activeNodeId, activationSeq: act1Campaign.activationSeq }, net.hostPeer)`, c.guests.get('peer-1').h.ctx);
 const ack = c.sentByHost.findLast(m => m.key === 'orderAck');
 assert.equal(ack?.payload?.accepted, false, 'Guest combat/movement order rejected during route-selection pause');

 // Start countdown via P0 vote and advance 10s of real-time!
 runInContext(`submitCampaignRouteVote(0, 'wilderness_a', act1Campaign.routeSelection.sessionId)`, c.host.ctx);
 for (let i = 0; i < 200; i++) runInContext(`update(0.05, 0.05)`, c.host.ctx);

 const during = c.host.plain(runInContext(`({
  t: state.time,
  s0: { x: squadById(0).x, z: squadById(0).z, hp: squadById(0).hp },
  e0: { x: state.enemies[0].x, z: state.enemies[0].z, hp: state.enemies[0].hp },
  objProg: state.pointControl.objectives[0].progress,
  countdown: act1Campaign.routeSelection.countdownRemainingSec,
 })`, c.host.ctx));
 assert.equal(during.t, before.t, 'combat simulation clock frozen during route pause');
 assert.deepEqual(during.s0, before.s0, 'squad position and medical healing frozen during route pause');
 assert.deepEqual(during.e0, before.e0, 'enemy position and HP frozen during route pause');
 assert.equal(during.objProg, before.objProg, 'objective progress frozen during route pause');
 assert.ok(during.countdown < 21 && during.countdown > 19, `voting countdown ticked cleanly (${during.countdown}s) despite paused combat simulation`);

 // Resolve vote -> route pause clears, BUT unrelated manual pause (state.paused === true) MUST stay intact!
 runInContext(`requestCampaignAction({op:'route-vote', targetNodeId:'wilderness_a', sessionId:act1Campaign.routeSelection.sessionId})`, c.guests.get('peer-1').h.ctx);
 assert.equal(runInContext(`isCampaignRouteSelectionPaused()`, c.host.ctx), false);
 assert.equal(runInContext(`state.paused`, c.host.ctx), true, 'unrelated manual pause preserved after route resolution');

 // Clear manual pause -> simulation resumes cleanly!
 runInContext(`state.paused = false; syncCampaignPauseAndSpeed();`, c.host.ctx);
 c.host.step(0.5);
 assert.ok(runInContext(`state.time`, c.host.ctx) > before.t + 0.4, 'simulation resumes normally once manual pause cleared');
});

test('CAM-ROUTE-01 Section 13/16D (CA-11): Disconnected and standby players with living stored armies never delay Last Stand or expedition defeat, receive no free resurrection, and cannot reactivate ended expedition', () => {
 // --- Case A: Disconnected P1 holds living stored armies; active P0 wipes twice -> Last Stand then Defeat! ---
 const cDisc = createHostGuestCluster(2);
 runInContext(`startAct1Campaign({allowHost: true, players: [0, 1], startingGold: 20})`, cDisc.host.ctx);
 cDisc.disconnect(1);
 assert.equal(runInContext(`act1Campaign.suspendedSquadsByOwner.get(1).every(s => s.alive && s.hp > 0)`, cDisc.host.ctx), true, 'disconnected P1 has living stored armies');

 // Wipe active P0 armies (1st wipe -> triggers 5s grace -> 5s Last Stand!)
 runInContext(`
  for (const s of state.squads.filter(u => u.owner === 0)) { s.hp = 0; s.alive = false; s.soldiers = 0; s.lifecycle = 'respawning'; s.respawnRemaining = 60; }
 `, cDisc.host.ctx);
 cDisc.host.step(5.5);
 assert.equal(runInContext(`act1Campaign.expeditionRecovery.phase`, cDisc.host.ctx), 'last-stand', 'Last Stand triggers even while disconnected P1 has living stored armies');
 cDisc.host.step(5.5);
 assert.equal(runInContext(`act1Campaign.expeditionRecovery.phase`, cDisc.host.ctx), 'idle');
 assert.equal(runInContext(`state.squads.filter(u => u.owner === 0 && u.alive).length`, cDisc.host.ctx), 2, 'active P0 restored by Last Stand');
 assert.equal(runInContext(`act1Campaign.suspendedSquadsByOwner.get(1).length`, cDisc.host.ctx), 2, 'disconnected P1 stays stored');

 // Wipe active P0 armies a 2nd time (Last Stand spent -> expedition MUST fail!)
 runInContext(`
  for (const s of state.squads.filter(u => u.owner === 0)) { s.hp = 0; s.alive = false; s.soldiers = 0; s.lifecycle = 'respawning'; s.respawnRemaining = 60; }
 `, cDisc.host.ctx);
 cDisc.host.step(5.5);
 assert.equal(runInContext(`act1Campaign.ended`, cDisc.host.ctx), true, 'expedition ends in defeat despite disconnected P1 living stored armies');
 assert.equal(runInContext(`act1Campaign.win`, cDisc.host.ctx), false);
 assert.equal(runInContext(`act1Campaign.expeditionRecovery.failureReason`, cDisc.host.ctx), 'party-wipe');

 // Reconnecting P1 after expedition defeat MUST NOT redeploy armies or reactivate gameplay!
 cDisc.reconnect(1);
 assert.equal(runInContext(`act1Campaign.ended`, cDisc.host.ctx), true);
 assert.equal(runInContext(`state.squads.some(s => s.owner === 1)`, cDisc.host.ctx), false, 'reconnecting after defeat does NOT redeploy P1 armies');
 assert.equal(runInContext(`state.ended`, cDisc.guests.get('peer-1').h.ctx), true, 'reconnected Guest receives ended defeat state');

 // --- Case B: Standby P1 holds living stored armies; active P0 wipes twice -> Defeat + resume blocked! ---
 const cSb = createHostGuestCluster(2);
 runInContext(`startAct1Campaign({allowHost: true, players: [0, 1], startingGold: 20})`, cSb.host.ctx);
 // Also wound one stored P1 army to verify Last Stand does NOT grant free healing/resurrection to suspended player
 runInContext(`{ const p1s = state.squads.find(u => u.owner === 1); p1s.hp = 10; }`, cSb.host.ctx);
 assert.equal(cSb.host.plain(runInContext(`setCampaignOwnerStandby(0, 1, true)`, cSb.host.ctx)).ok, true);
 // Wipe active P0 -> Last Stand -> Wipe again -> Defeat!
 runInContext(`for (const s of state.squads.filter(u => u.owner === 0)) { s.hp = 0; s.alive = false; s.soldiers = 0; s.lifecycle = 'respawning'; s.respawnRemaining = 60; }`, cSb.host.ctx);
 cSb.host.step(11);
 assert.equal(runInContext(`act1Campaign.suspendedSquadsByOwner.get(1)[0].hp`, cSb.host.ctx), 10, 'Last Stand grants zero free healing to standby player');
 runInContext(`for (const s of state.squads.filter(u => u.owner === 0)) { s.hp = 0; s.alive = false; s.soldiers = 0; s.lifecycle = 'respawning'; s.respawnRemaining = 60; }`, cSb.host.ctx);
 cSb.host.step(5.5);
 assert.equal(runInContext(`act1Campaign.ended`, cSb.host.ctx), true, 'expedition ends in defeat despite standby P1 living stored armies');
 assert.equal(cSb.host.plain(runInContext(`resumeCampaignStandby(1)`, cSb.host.ctx)).reason, 'not-authority', 'resume blocked after expedition defeat');
 assert.equal(cSb.host.plain(runInContext(`handleCampaignPlayerAction(1, { op: 'resume-standby' })`, cSb.host.ctx)).reason, 'expedition-ended');
 assert.equal(runInContext(`state.squads.some(s => s.owner === 1)`, cSb.host.ctx), false);
});

test('CAM-ROUTE-01 Section 14: Protocol compatibility (438/v10 + campaignRouteVersion: 1), legacy rejection, and non-pausing expedition map toggle', () => {
 const c = createHostGuestCluster(2);
 runInContext(`startAct1Campaign({allowHost: true, players: [0, 1], startingGold: 20})`, c.host.ctx);
 const pkt = c.host.plain(runInContext(`packState()`, c.host.ctx));
 assert.equal(pkt.wireVersion, 10);
 assert.equal(runInContext(`PROTOCOL`, c.host.ctx), 438);
 assert.equal(pkt.campaign.routeVersion, 1);

 // Legacy client explicitly advertising campaignRouteVersion: 0 or omitting it is rejected cleanly
 runInContext(`registerHostPeer('legacy-peer', { protocol: PROTOCOL, name: 'OldClient', campaignRouteVersion: 0 })`, c.host.ctx);
 const rej = c.sentByHost.findLast(m => m.key === 'reject' && m.target === 'legacy-peer');
 assert.ok(rej, 'incompatible legacy Campaign client (v0) rejected');
 assert.match(rej.payload.reason, /Incompatible Campaign version/);
 runInContext(`registerHostPeer('legacy-undef', { protocol: PROTOCOL, name: 'OldArchClient' })`, c.host.ctx);
 const rejUndef = c.sentByHost.findLast(m => m.key === 'reject' && m.target === 'legacy-undef');
 assert.ok(rejUndef, 'incompatible legacy Campaign client (omitted routeVersion) rejected');
 assert.match(rejUndef.payload.reason, /Incompatible Campaign version/);

 // Voluntary non-pausing expedition map toggle does NOT pause simulation!
 const tBefore = runInContext(`state.time`, c.host.ctx);
 assert.equal(runInContext(`toggleExpeditionMapOverlay(true)`, c.host.ctx), true);
 assert.equal(runInContext(`isCampaignRouteSelectionPaused()`, c.host.ctx), false);
 assert.equal(runInContext(`state.paused`, c.host.ctx), false);
 c.host.step(0.5);
 assert.ok(runInContext(`state.time`, c.host.ctx) > tBefore + 0.4, 'inspecting voluntary expedition map never pauses gameplay');
 assert.equal(runInContext(`toggleExpeditionMapOverlay(false)`, c.host.ctx), false);
});
