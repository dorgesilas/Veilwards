/** UI-SESSION-01 + CAM-PROG-01-C01 — Player-Facing Campaign Milestone unit tests.
 * Verifies main menu & Developer Mode gating, local Session Menu, normal opening draft
 * (Solo & Co-op + departure), 2.0s physical channeling (non-pausing, combat-tolerant,
 * dismiss/reopen, leave reset), tiered non-gold rewards (caps, persistence, per-owner,
 * extraction pagination, route category previews), camp-first per-battlefield recruitment
 * shop (shared local vs distinct next-node inventory, reroll discount, Lone Hero promotion,
 * retirement, no free consolation gold), and multiplayer authority & version compatibility.
 * Run: node --test tests/cam-prog-01.test.mjs
 */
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
  dispatchEvent(ev) { for (const fn of listeners.get(ev.type) || []) fn(ev); },
  setAttribute(k, v) { this.attrs[k] = String(v); },
  getAttribute(k) { return this.attrs[k] ?? null; },
  removeAttribute(k) { delete this.attrs[k]; },
  setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false,
  click() { if (typeof this.onclick === 'function') this.onclick({ stopPropagation() {}, preventDefault() {} }); },
  showModal() { this.open = true; }, close() { this.open = false; },
  focus() {}, blur() {}, closest() { return null; }, matches() { return false; },
  querySelector() { return makeNode(); }, querySelectorAll() { return []; }, getClientRects() { return []; },
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }; },
 };
 return node;
}

function collectNodeText(node) {
 if (!node) return '';
 if (typeof node === 'string') return node;
 return [node.textContent || '', node.innerHTML || '', ...(node.children || []).map(collectNodeText)].join(' ');
}

function createHarness({ withNetwork = false, withLoop = false, failWorker = false } = {}) {
 const elements = new Map();
 const storage = new Map();
 const sent = [];
 const cameraFocusCalls = [];
 const docListeners = new Map();
 const winListeners = new Map();
 const noop = () => {};
 let nowMs = 1000;
 let nextTimerId = 1;
 const timers = new Map();
 const workers = [];
 const revokedUrls = [];
 let renderCalls = 0, cameraCalls = 0, snapshotCalls = 0, rafCalls = 0;
 const $ = id => { if (!elements.has(id)) elements.set(id, makeNode(id)); return elements.get(id); };
 const addL = (m, t, fn) => { if (!m.has(t)) m.set(t, []); m.get(t).push(fn); };
 const fireL = (m, ev) => { for (const fn of m.get(ev.type) || []) fn(ev); };
 const document = {
  hidden: false, visibilityState: 'visible', activeElement: null, pointerLockElement: null, fullscreenElement: null,
  body: makeNode('body', 'BODY'), documentElement: makeNode('html', 'HTML'),
  getElementById: $, elementFromPoint: () => $('canvas'),
  createElement: tag => makeNode('', tag || 'DIV'),
  createElementNS: (_ns, tag) => makeNode('', tag || 'SVG'),
  querySelector: () => makeNode(), querySelectorAll: () => [],
  addEventListener: (t, fn) => addL(docListeners, t, fn),
  removeEventListener: noop,
  dispatchEvent: ev => fireL(docListeners, ev),
  exitPointerLock: noop, exitFullscreen: noop,
 };
 const localStorage = {
  getItem: k => storage.has(k) ? storage.get(k) : null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: k => storage.delete(k),
 };
 const window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  location: { search: '', hash: '', href: 'http://localhost/' },
  addEventListener: (t, fn) => addL(winListeners, t, fn),
  removeEventListener: noop,
  dispatchEvent: ev => fireL(winListeners, ev),
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  requestAnimationFrame: () => { rafCalls++; return rafCalls; }, cancelAnimationFrame: noop, localStorage,
 };
 class MockWorker {
  constructor(url) {
   if (failWorker) throw new Error('CSP blocked blob worker');
   this.url = url;
   this.messages = [];
   this.terminated = false;
   this.onmessage = null;
   this.onerror = null;
   workers.push(this);
  }
  postMessage(msg) { this.messages.push(msg); }
  terminate() { this.terminated = true; }
  deliver(token) { if (!this.terminated && typeof this.onmessage === 'function') this.onmessage({ data: token }); }
  fail() { if (typeof this.onerror === 'function') this.onerror(new Error('worker-runtime-error')); }
 }
 const mockSetTimeout = (fn, ms) => { const id = nextTimerId++; timers.set(id, { fn, ms, at: nowMs + (ms || 0) }); return id; };
 const mockClearTimeout = id => { timers.delete(id); };
 const ctx = createContext({
  console, Math, Date, JSON, Object, Array, Map, Set, WeakMap, WeakSet, Number, String, Boolean, RegExp, Error, Promise,
  AbortController, Float32Array, Int32Array, Uint8Array, Uint16Array, Uint32Array,
  setTimeout: withLoop ? mockSetTimeout : setTimeout,
  clearTimeout: withLoop ? mockClearTimeout : clearTimeout,
  requestAnimationFrame: () => { rafCalls++; return rafCalls; },
  performance: { now: () => withLoop ? nowMs : Date.now() },
  Blob: withLoop ? class MockBlob { constructor(parts, opts) { this.parts = parts; this.opts = opts; } } : Blob,
  URL: withLoop ? { createObjectURL: () => `blob:bg-${workers.length + 1}`, revokeObjectURL: u => revokedUrls.push(u) } : URL,
  Worker: withLoop ? MockWorker : undefined,
  window, document, localStorage, screen: { orientation: { type: 'landscape-primary', addEventListener: noop } },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  BUILD_MODE: 'online', BENCHMARK_BUILD: { commit: 'cam-prog-test', dirty: false, buildId: 'CAM-PROG-01-C03' },
  $, canvas: $('canvas'), stage: $('stage'), gameRoot: $('gameRoot'), fxCtx: null,
  playableView: { left: 0, top: 0, w: 1280, h: 720 }, viewportNeedsMeasure: false,
  toastEl: $('toast'), toastTimeout: 0,
  cameraRig: { x: 0, z: 0, yaw: .35, pitch: .78, span: 18 },
  cameraFollow: { active: false }, cameraCenter: { target: null },
  colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
  ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
  renderResolutionPreference: 'auto', benchmarkRun: null, developmentDiagnostics: false,
  renderer: { info: { render: { calls: 0 } }, shadowMap: { enabled: true, needsUpdate: false }, setRenderTarget: noop, getRenderTarget: () => null },
  sun: { castShadow: true }, shadowReceivers: [], shadowsEnabled: true, selectiveShadowReceiversEnabled: true,
  instancedSilhouettesEnabled: true, scene: { add: noop, remove: noop },
  world: (x, y, z) => [x, y, z], terrain: () => 0, project: () => ({ x: 0, y: 0 }), pickTile: () => null, canvasPos: () => ({ x: 0, y: 0 }), draw: noop, cube: {},
  panCameraPixels: noop, zoomCameraAt: noop, turnCamera: noop, moveCameraKeys: noop, toggleCameraFollow: noop,
  centerCameraOnSquad: () => true, resize: noop, measurePlayableView: noop,
  stepCameraFollow: () => { cameraCalls++; return true; },
  applySilhouetteRenderingMode: noop, applyRenderResolution: noop, setShadowsEnabled: noop,
  ceramicPortrait: () => '', blendHex: c => c, addRenderResolutionOptions: noop,
  tileCompressionAt: () => 0, tintGroundTile: noop, shouldDrawOwnedPath: () => true,
  showcaseCommandAt: noop, showcaseHome: noop, showcaseKeyCommand: noop, closeVisualShowcase: noop,
  renderTrainingEventLog: noop, trainingSpawnAt: noop, isTrainingGround: () => false,
  syncPerformanceLabAccess: noop, clearDesktopCameraKeys: noop, cancelDesktopEdgePan: noop, updateDesktopEdgePointer: noop,
  syncVirtualCursorElement: noop, cameraDiagLog: noop, setDesktopCameraConfig: noop, getDesktopCameraDiagnostics: () => ({}),
  desktopCameraNav: { edgePanEnabled: true, edgePanSpeed: 13.5, wasdPanEnabled: true, wasdPanSpeed: 13.5, middleDragEnabled: true, dragSensitivity: 1.0, fullscreenConfineEnabled: true },
  virtualCursor: { active: false, x: 640, y: 360, overHud: false, hoverEl: null, userDismissed: false, lockDenied: false, consecutiveTransientFailures: 0, programmaticRelease: false, programmaticReleaseUntil: 0, lastReleaseAt: 0, lastUnlockAt: 0, lastEscapeAt: 0, lastFailureAt: 0, lastHandledReqId: null, lastHandledReqAt: 0, pendingLockRequest: null, pendingSeed: null },
  formationLayout: () => ({ soldiers: [[0, 0], [0, 0], [0, 0], [0, 0]], hero: [0, 0] }),
  formationMemberOffset: () => ({ x: 0, z: 0 }), stanceLocalOffset: () => [0, 0], turnHopHeight: () => 0,
  applyStageMap(mapId) {
   const m = POINT_CONTROL_MAPS[mapId];
   if (!m) return;
   activeMapId = m.id; W = m.width; H = m.height; MAP_CENTER = m.center; CRYSTAL_TILE = m.crystalTile; obstacles = m.obstacles; heights = m.heights;
  },
  updateCameraPose: noop, resetCameraView: noop,
  centerCameraOnTile: (x, z) => { cameraFocusCalls.push({ x, z }); return true; },
  cancelCameraCenter: noop, stopCameraFollow: noop,
  clearWalkingVisuals: noop, clearIndividualVisuals: noop, focusBattlefieldCanvas: noop,
  render: () => { renderCalls++; }, notify: noop, playSound: noop, lobbyButtons: noop,
  p2pSend: (key, data, target) => { sent.push({ key, data, target }); return true; },
  sendSnapshot: () => { snapshotCalls++; }, publishSnapshot: () => true,
  cancelSnapshotTransfers: noop, cancelSnapshotTransfer: noop,
  updateRosterAfterDeparture: noop, presentGuestAuthority: noop,
  netLabel: noop, leaveGuestRoom: noop, leaveLocal: noop,
  rescueTrace: null, lastShadowCasterCount: 0,
  stopFailedFrame(c, a, e) { throw e || new Error(c); },
 });
 runInContext('var globalThis=this;let individualAnimationMode="warband-anchoring";let individualVisuals=new Map(),occupationAttacks=new Map(),occupationGuestStrikes=new WeakSet(),occupationGuestBattle=null;let individualVisualTime=null,individualVisualPhase=null,individualVisualBattle=null;', ctx);
 for (const part of ENGINE_PARTS) runInContext(readEngine(part), ctx);
 if (withNetwork) {
  runInContext(NETWORK_CODE.slice(0, NETWORK_CODE.indexOf('async function room(')), ctx);
  runInContext(NETWORK_CODE.slice(NETWORK_CODE.indexOf('const startOnlineDraft=')), ctx);
  runInContext(`p2pSend = (key, data, target) => { __sent.push({ key, data, target }); return true; };`, Object.assign(ctx, { __sent: sent }));
 }
 if (withLoop) {
  const bootSrc = readEngine('08_game_loop_and_boot.part');
  runInContext(bootSrc.slice(0, bootSrc.indexOf('window.__VEILWARDS_DEV__=')), ctx);
  document.addEventListener('visibilitychange', () => runInContext('syncBackgroundSimulationScheduler();', ctx));
 }
 runInContext('reset();syncDeveloperModeUI();', ctx);
 const plain = v => JSON.parse(JSON.stringify(v));
 const step = (sec, dt = 0.05) => {
  const n = Math.max(1, Math.round(sec / dt));
  for (let i = 0; i < n; i++) runInContext(`update(${dt});`, ctx);
 };
 return {
  ctx, $, storage, sent, cameraFocusCalls, window, document, plain, step,
  workers, timers, revokedUrls,
  counters: () => ({ renderCalls, cameraCalls, snapshotCalls, rafCalls }),
  advanceNow: ms => { nowMs += ms; return nowMs; },
  now: () => nowMs,
  runTimers: () => { for (const [id, t] of [...timers.entries()]) { if (t.at <= nowMs) { timers.delete(id); t.fn(); } } },
  run: code => runInContext(code, ctx),
 };
}

test('UI-SESSION-01: Developer Mode defaults OFF, hides dev/sandbox modes, persists in localStorage, and local Session Menu never pauses', () => {
 const h = createHarness({ withNetwork: true });
 assert.equal(h.run('isDeveloperModeEnabled()'), false, 'Developer Mode must default OFF');
 assert.equal(h.$('devModesSection').hidden, true, 'devModesSection must be hidden when Developer Mode is OFF');
 assert.equal(h.$('individualAnimationLab').hidden, true, 'individualAnimationLab must be hidden when Developer Mode is OFF');
 assert.equal(h.$('trainingMovementLab').hidden, true, 'trainingMovementLab must be hidden when Developer Mode is OFF');
 assert.equal(h.$('developerModeToggle').checked, false);

 // Toggle Developer Mode ON -> persists and reveals dev/sandbox controls
 h.run('setDeveloperModeEnabled(true);');
 assert.equal(h.run('isDeveloperModeEnabled()'), true);
 assert.equal(h.storage.get('veilwards.developerMode.v1'), '1');
 assert.equal(h.$('devModesSection').hidden, false);
 assert.equal(h.$('individualAnimationLab').hidden, false);
 assert.equal(h.$('trainingMovementLab').hidden, false);

 // Host lobby buttons respect Developer Mode
 h.run('net.mode="host"; net.members=[{slot:0,name:"Host"}]; state.phase="lobby"; lobbyButtons();');
 assert.equal(h.$('beginOnline').hidden, false);
 assert.equal(h.$('beginOnlineLegacy').hidden, false);
 assert.equal(h.$('beginOnlineCampaign').hidden, false);
 h.run('setDeveloperModeEnabled(false); lobbyButtons();');
 assert.equal(h.$('beginOnline').hidden, false);
 assert.equal(h.$('beginOnlineLegacy').hidden, true);
 assert.equal(h.$('beginOnlineCampaign').hidden, true);

 // Guest has Menu button enabled and opening Session Menu does NOT pause or expose Host Pause
 h.run('net.mode="guest"; net.slot=1; state.phase="combat"; state.paused=false; lobbyButtons();');
 assert.equal(h.$('resetBtn').disabled, false, 'Guest Menu button must remain enabled');
 h.run('openSessionMenu();');
 assert.equal(h.$('sessionMenu').hidden, false);
 assert.equal(h.run('state.paused'), false, 'Opening Session Menu must never implicitly pause');
 assert.equal(h.$('sessionMenuPause').hidden, true, 'Guest must not see Host Pause control');
 h.run('closeSessionMenu();');
 assert.equal(h.$('sessionMenu').hidden, true);
});

test('CAM-PROG-01 Opening Draft: Solo (all 3 archetypes), Beachhead staging spawn, 5g budget, Co-op synchronized deploy & peer departure', () => {
 for (const [choice, expectedSlots, expectedArch] of [['lone', 2, 'lone'], ['hero', 1, 'hero'], ['regiment', 1, 'regiment']]) {
  const h = createHarness();
  assert.equal(h.run('startAct1CampaignDraft([0])'), true);
  assert.equal(h.run('state.phase'), 'draft');
  assert.equal(h.run('act1Campaign.sessionMode'), 'normal');
  assert.equal(h.run('act1Campaign.draftPending'), true);
  const d0 = h.plain(h.run('state.drafts[0]'));
  assert.ok(d0 && d0.hero && d0.regiment, 'Opening draft must offer lone (Swordsman) plus randomized hero and regiment');

  h.run(`draftPick(0, ${JSON.stringify(choice)});`);
  assert.equal(h.run('state.phase'), 'combat');
  assert.equal(h.run('act1Campaign.draftPending'), false);
  assert.equal(h.run('act1Campaign.walletByOwner[0]'), 5, 'Provisional starting gold must be 5g');
  assert.equal(h.run('state.wallet[0]'), 5);

  const squads = h.plain(h.run('state.squads.filter(s=>s.owner===0&&!s.retired)'));
  const slotsUsed = h.run('usedSlots(0)');
  assert.equal(slotsUsed, expectedSlots, `${choice} must occupy ${expectedSlots} slot(s)`);
  assert.equal(squads[0].archetype, expectedArch);
  // Deployed at Beachhead staging area (7,10), outside Landing Camp (4,10) 2.4-tile radius
  assert.ok(Math.hypot(squads[0].x - 4, squads[0].z - 10) > 2.4, 'Opening spawn must not immediately trigger Landing Camp channel');
  h.step(3.0);
  assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'No accidental t=0 overlay popup at spawn');
 }

 // Co-op: deploys only after ALL participating players pick
 const coop = createHarness();
 coop.run('net.mode="host";');
 assert.equal(coop.run('startAct1CampaignDraft([0, 1], { allowHost: true })'), true);
 coop.run('draftPick(0, "lone");');
 assert.equal(coop.run('state.phase'), 'draft', 'Host pick alone must wait for P2');
 assert.equal(coop.run('act1Campaign.draftPending'), true);
 coop.run('draftPick(1, "regiment");');
 assert.equal(coop.run('state.phase'), 'combat', 'Both picks complete -> deploy simultaneously');
 assert.equal(coop.run('act1Campaign.draftPending'), false);
 assert.equal(coop.run('usedSlots(0)'), 2);
 assert.equal(coop.run('usedSlots(1)'), 1);
 assert.equal(coop.run('act1Campaign.walletByOwner[0]'), 5);
 assert.equal(coop.run('act1Campaign.walletByOwner[1]'), 5);

 // Co-op departure during draft: remaining player deploys cleanly instead of stalling
 const dep = createHarness();
 dep.run('net.mode="host";');
 dep.run('startAct1CampaignDraft([0, 1], { allowHost: true });');
 dep.run('draftPick(0, "hero");');
 assert.equal(dep.run('state.phase'), 'draft');
 dep.run('handleCampaignDraftDeparture(1);');
 assert.equal(dep.run('state.phase'), 'combat', 'Departure of unpicked peer must unblock draft completion');
 assert.equal(dep.run('act1Campaign.players.length'), 1);
 assert.equal(dep.run('usedSlots(0)'), 1);
});

test('CAM-PROG-01-C02 Immediate Physical Presence: zero 2s delay, co-located Beachhead extraction button-only, first-entry auto-open on standalone camp & reward, modal non-consumption, leave reset', () => {
 const h = createHarness();
 h.run('startAct1CampaignDraft([0]); draftPick(0, "hero");');
 // Add a second army on Beachhead co-located Landing Extraction / Landing Camp (4, 10) while taking combat damage
 h.run('act1Campaign.walletByOwner[0] = 30; recruit(0, "hero", "vanguard", { position: { x: 4, z: 10 } });');
 h.run('for (const s of state.squads) { s.x = 4; s.z = 10; s.lastCombatAt = state.time; s.hp = Math.max(1, s.hp - 10); }');

 // Single tiny tick (0.05s) — NO 2.0s channel!
 h.step(0.05);
 const extZone = h.plain(h.run('act1Campaign.channelsByOwner[0]'));
 assert.equal(extZone.kind, 'extraction', 'Co-located Beachhead (4, 10) uses extraction button-only precedence');
 assert.equal(extZone.zoneId, 'bh-west-extract');
 assert.equal(extZone.overlapsCamp, true);
 assert.equal(extZone.completed, true, 'Eligibility is immediate (no 2s delay)');
 assert.equal(extZone.duration, 0);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("beachhead", 0)'), true, 'Co-located Beachhead camp still unlocks immediately');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Extraction/co-located arrival must NEVER auto-open shop/reward overlay');
 assert.equal(h.run('hasCampaignIntroSeen(0, "camp", "beachhead")'), false, 'Co-located extraction must NOT consume first-entry camp auto-presentation');
 assert.equal(h.$('campaignActionBar').hidden, false, 'Contextual action bar exposes Recruit immediately');
 assert.ok(collectNodeText(h.$('campaignActionBar')).includes('Recruit'));
 assert.equal(h.run('state.paused'), false);

 // Explicit open via Recruit button works immediately, dismiss returns to button-only
 assert.equal(h.run('openCampaignLocalOverlay("shop")'), true);
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'shop');
 assert.equal(h.$('shopScreen').hidden, false);
 h.run('dismissCampaignLocalOverlay();');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null);
 assert.equal(h.$('shopScreen').hidden, true);
 assert.equal(h.$('campaignActionBar').hidden, false);

 // Leaving zone clears eligibility, closes overlay, and hides contextual bar
 h.run('for (const s of state.squads) { s.x = 12; s.z = 10; }');
 h.step(0.05);
 assert.equal(h.run('act1Campaign.channelsByOwner[0] || null'), null);
 assert.equal(h.$('campaignActionBar').hidden, true);

 // First-entry auto-open on physical reward pickup + modal non-consumption:
 h.run(`
  const ctx = act1Campaign.nodeContexts.get('beachhead');
  ensureCampaignEntitlement('act1:beachhead:cache');
  if (!ctx.pickups.some(p => p.rewardId === 'act1:beachhead:cache')) {
   ctx.pickups.push({ id: 'test-cache', rewardId: 'act1:beachhead:cache', title: 'Sunken Cache', x: 16, z: 10, collected: false });
  }
  const p = ctx.pickups.find(p => p.rewardId === 'act1:beachhead:cache');
  sessionMenuVisible = true;
  for (const s of state.squads) { s.x = p.x; s.z = p.z; }
 `);
 h.step(0.05);
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Unrelated modal (Session Menu) must block auto-open');
 assert.equal(h.run('hasCampaignIntroSeen(0, "reward", "act1:beachhead:cache")'), false, 'Blocked auto-open must NOT consume first-entry reward presentation');
 // Close unrelated modal while still standing on reward -> first-entry auto-open fires and consumes intro once
 h.run('sessionMenuVisible = false; syncCampaignLocalOverlays();');
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'reward', 'Closing unrelated modal triggers preserved first-entry reward auto-open');
 assert.equal(h.run('hasCampaignIntroSeen(0, "reward", "act1:beachhead:cache")'), true);
 // Close, leave, re-enter -> subsequent entry is button-only (NO auto-open!)
 h.run('dismissCampaignLocalOverlay(); for (const s of state.squads) { s.x = 12; s.z = 10; }');
 h.step(0.05);
 h.run(`{ const pk = act1Campaign.nodeContexts.get('beachhead').pickups.find(x => x.rewardId === 'act1:beachhead:cache'); for (const s of state.squads) { s.x = pk.x; s.z = pk.z; } }`);
 h.step(0.05);
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Subsequent reward entry must be button-only (no auto-open)');
 assert.equal(h.$('campaignActionBar').hidden, false);
 assert.ok(collectNodeText(h.$('campaignActionBar')).includes('Rewards'));
});

test('CAM-PROG-01 Tiered Non-Gold Rewards: categories, cap honesty, persisted offers, per-owner Co-op, extraction pagination & route previews', () => {
 const h = createHarness();
 h.run('net.mode="host"; startAct1CampaignDraft([0, 1], { allowHost: true }); draftPick(0, "hero"); draftPick(1, "regiment");');

 // Verify normal-mode route cards show broad categories (not raw numeric spoilers)
 h.run('openCampaignRouteSelection("beachhead", campaignNodeSpec("beachhead").outgoingRoutes); renderCampaignRouteSelection();');
 const cardText = collectNodeText(h.$('routeSelectionOverlay'));
 assert.ok(cardText.includes('Offensive') && cardText.includes('Defensive') && cardText.includes('Mobility'),
  `Normal mode route cards must preview broad categories, got: ${cardText}`);
 assert.ok(!cardText.includes('+0.1 MSPD'), 'Normal mode route cards must not spoil exact numeric stats');
 h.run('act1Campaign.routeSelection = null;');

 // Unlock two rewards: Beachhead Sunken Supply Cache (Offensive +10g) & Wilderness Hollow Stash (Defensive +10g)
 h.run(`
  ensureCampaignEntitlement('act1:beachhead:cache');
  ensureCampaignEntitlement('act1:wilderness_a:hollow-stash');
 `);
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), 5, 'Unlocking reward site must not auto-grant gold before player confirms');
 assert.equal(h.run('act1Campaign.walletByOwner[1]'), 5);

 // Move P0 onto Beachhead Landing Extraction (4, 10) -> immediately exposes Rewards (2) contextual button (NO auto-open!)
 h.run('for (const s of state.squads.filter(u=>u.owner===0)) { s.x = 4; s.z = 10; }');
 h.step(0.05);
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Extraction point must stay button-only even with pending rewards');
 assert.ok(collectNodeText(h.$('campaignActionBar')).includes('Rewards (2)'));
 // Clicking Rewards opens paginated reward overlay with 2 unclaimed pages
 assert.equal(h.run('openCampaignLocalOverlay("reward")'), true);
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'reward');
 assert.equal(h.run('accessibleCampaignRewardsForOwner(0).length'), 2);
 assert.equal(h.$('rewardPagination').hidden, false, 'Pagination bar visible for multiple unclaimed rewards');
 assert.equal(h.$('rewardPageLabel').textContent, 'PAGE 1 / 2');

 // Record rolled offers for reward 1, dismiss and reopen -> offers MUST NOT reroll
 const firstOffers = h.plain(h.run('ensureCampaignRewardOffersForOwner(0, "act1:beachhead:cache").choices'));
 assert.equal(firstOffers.length, 3);
 assert.deepEqual(firstOffers.map(c => c.tier), ['Weak', 'Strong', 'Exceptional']);
 assert.deepEqual(firstOffers.map(c => c.effects.atk), [1, 2, 3]);
 h.run('dismissCampaignLocalOverlay(); openCampaignLocalOverlay("reward");');
 const secondOffers = h.plain(h.run('ensureCampaignRewardOffersForOwner(0, "act1:beachhead:cache").choices'));
 assert.deepEqual(secondOffers, firstOffers, 'Closing and reopening must NOT reroll reward offers');

 // Confirm choice index 1 (Strong +2 ATK) -> applies +2 ATK once, +10 bonusGold once
 const claim1 = h.plain(h.run('claimCampaignRewardChoice(0, "act1:beachhead:cache", 1)'));
 assert.equal(claim1.ok, true);
 assert.equal(claim1.choice.bonusGold, 10);
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), 15, '5g + 10g bonusGold = 15g');
 assert.equal(h.run('campaignProgressionFor(0).atk'), 2);
 // Duplicate claim rejected, no double gold
 const dup = h.plain(h.run('claimCampaignRewardChoice(0, "act1:beachhead:cache", 2)'));
 assert.equal(dup.ok, false);
 assert.equal(dup.reason, 'already-claimed');
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), 15);

 // P1's independent reward is completely untouched by P0's claim
 assert.equal(h.run('ensureCampaignEntitlement("act1:beachhead:cache").claimedBy.has(1)'), false);
 assert.equal(h.run('campaignProgressionFor(1).atk'), 0);

 // Stat cap honesty: bring P1 ATK to 9 (cap is 10), inspect offers -> Exceptional (+3) shows actual attainable +1 ATK (cap 10/10)
 h.run('campaignProgressionFor(1).atk = 9;');
 const capInfo = h.plain(h.run('formatCampaignRewardEffectText(1, { atk: 3 })'));
 assert.ok(capInfo.text.includes('+1 ATK') && capInfo.text.includes('cap 10/10'), `Cap-honest display expected, got: ${JSON.stringify(capInfo)}`);
 // Move P1 into extraction zone (immediate eligibility!), claim Exceptional -> clamped cleanly at cap 10
 h.run('for (const s of state.squads.filter(u=>u.owner===1)) { s.x = 4; s.z = 10; }');
 h.step(0.05);
 const p1Claim = h.plain(h.run('claimCampaignRewardChoice(1, "act1:beachhead:cache", 2)'));
 assert.equal(p1Claim.ok, true);
 assert.equal(h.run('campaignProgressionFor(1).atk'), 10, 'Stat must clamp cleanly at cap 10');

 // Mixed reward (Eastern Front Armory: atk + hp) offers scaled +1/+2/+3 ATK & HP
 const mixedEntry = h.plain(h.run(`
  ensureCampaignEntitlement('act1:eastern_front:armory');
  ensureCampaignRewardOffersForOwner(0, 'act1:eastern_front:armory');
 `));
 assert.equal(mixedEntry.choices.length, 3);
 assert.deepEqual(mixedEntry.choices.map(c => c.effects.atk), [1, 2, 3]);
 assert.deepEqual(mixedEntry.choices.map(c => c.effects.hp), [1, 2, 3]);
});

test('CAM-PROG-01 Persistent Per-Battlefield Camp-First Shop: unlock rules, distinct node inventories, reroll discount, promotion, retirement & authority', () => {
 const h = createHarness({ withNetwork: true });
 h.run('net.mode="host"; startAct1CampaignDraft([0], { allowHost: true }); draftPick(0, "lone");');
 h.run('act1Campaign.walletByOwner[0] = 60; campaignSyncSharedWalletsToNode();');

 // Unlock Wilderness A via route vote and travel via East Trail extraction (37, 10)
 h.run(`
  openCampaignRouteSelection('beachhead', campaignNodeSpec('beachhead').outgoingRoutes);
  submitCampaignRouteVote(0, 'wilderness_a');
  act1Campaign.completedNodes.add('beachhead');
  for (const s of state.squads) { s.x = 37; s.z = 10; s.lastCombatAt = -99; }
 `);
 const tr = h.plain(h.run('travelCampaignParty(0, "wilderness_a")'));
 assert.equal(tr.ok, true, `Travel to wilderness_a failed: ${JSON.stringify(tr)}`);
 assert.equal(h.run('act1Campaign.activeNodeId'), 'wilderness_a');

 // 1) Medical Camp NEVER unlocks or opens recruitment
 const medCamp = h.plain(h.run('act1Campaign.nodeContexts.get("wilderness_a").spec.camps.find(c=>c.kind==="medical")'));
 h.run(`for (const s of state.squads) { s.x = ${medCamp.x}; s.z = ${medCamp.z}; }`);
 h.step(0.1);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("wilderness_a", 0)'), false, 'Medical camp must never unlock shop');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Medical camp must never open recruitment overlay');

 // 2) Extraction Point BEFORE visiting Military Camp does NOT allow recruitment
 const extPt = h.plain(h.run('act1Campaign.nodeContexts.get("wilderness_a").spec.extractions[0]'));
 h.run(`for (const s of state.squads) { s.x = ${extPt.x}; s.z = ${extPt.z}; }`);
 h.step(0.1);
 assert.equal(h.run('canOpenCampaignShopAtCurrentChannel(0)'), false, 'Extraction must NOT allow recruitment before Military Camp unlock');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null);

 // 3) Visit Wilderness Military Camp -> immediate first-entry unlock & auto-open (no 2s delay!)
 const milCamp = h.plain(h.run('act1Campaign.nodeContexts.get("wilderness_a").spec.camps.find(c=>c.kind==="military")'));
 h.run(`for (const s of state.squads) { s.x = ${milCamp.x}; s.z = ${milCamp.z}; }`);
 h.step(0.05);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("wilderness_a", 0)'), true, 'Military Camp entry immediately unlocks battlefield shop');
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'shop', 'First entry to non-overlapping Military Camp auto-opens recruitment');
 assert.equal(h.run('hasCampaignIntroSeen(0, "camp", "wilderness_a")'), true);
 const wildShop = h.plain(h.run('ensureCampaignShopForOwner("wilderness_a", 0)'));
 assert.equal(wildShop.offers.length, 3);

 // 3b) Leave and re-enter Wilderness Military Camp -> button-only (NO second auto-open!)
 h.run('dismissCampaignLocalOverlay(); for (const s of state.squads) { s.x = 12; s.z = 12; }');
 h.step(0.05);
 h.run(`for (const s of state.squads) { s.x = ${milCamp.x}; s.z = ${milCamp.z}; }`);
 h.step(0.05);
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Subsequent Military Camp entry must NOT auto-open');
 assert.equal(h.$('campaignActionBar').hidden, false);
 assert.ok(collectNodeText(h.$('campaignActionBar')).includes('Recruit'));
 h.run('openCampaignLocalOverlay("shop");');

 // 4) Buy a 1-slot unit -> spawns AT Military Camp coordinates, deducts gold
 const buyableIdx = wildShop.offers.findIndex((o, i) => o && !wildShop.used[i] && o.kind !== 'promote');
 assert.ok(buyableIdx >= 0, 'Should have at least one recruit offer with 2 free slots');
 const priceBefore = h.run(`campaignShopOfferPrice(ensureCampaignShopForOwner("wilderness_a", 0).offers[${buyableIdx}])`);
 const walletBefore = h.run('act1Campaign.walletByOwner[0]');
 const buyRes = h.plain(h.run(`processCampaignShopAction(0, { kind: 'buy', index: ${buyableIdx}, roll: ${wildShop.rolls} })`));
 assert.equal(buyRes.ok, true);
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), walletBefore - priceBefore);
 const spawned = h.plain(h.run(`squadById(${buyRes.squadIds[0]})`));
 assert.ok(Math.hypot(spawned.x - milCamp.x, spawned.z - milCamp.z) <= 3.0, 'Purchased army must spawn near actual Military Camp');

 // 5) Lone Hero promotion (2-slot -> 3-slot Champion): verify slots, HP x 1.2, DMG x 1.16
 const promoRes = h.plain(h.run(`
  const sh = ensureCampaignShopForOwner('wilderness_a', 0);
  const lone = state.squads.find(s => s.owner === 0 && s.archetype === 'lone' && !s.retired);
  const oldHp = lone.maxHp, oldDmg = lone.damage;
  sh.offers[2] = { kind: 'promote', unitId: lone.id };
  sh.used[2] = false;
  const r = processCampaignShopAction(0, { kind: 'buy', index: 2, roll: sh.rolls });
  ({ r, oldHp, oldDmg, newHp: lone.maxHp, newDmg: lone.damage, newCost: lone.cost, newName: lone.name });
 `));
 assert.equal(promoRes.r.ok, true);
 assert.equal(promoRes.newCost, 3, 'Lone Hero promoted from 2 to 3 slots');
 assert.equal(promoRes.newName, 'Champion Swordsman');
 assert.ok(promoRes.newHp > promoRes.oldHp && promoRes.newDmg > promoRes.oldDmg);

 // 6) Retirement costs 2g and frees slots
 const retireTargetId = buyRes.squadIds[0];
 const wPreRetire = h.run('act1Campaign.walletByOwner[0]');
 const retRes = h.plain(h.run(`processCampaignShopAction(0, { kind: 'retire', unitId: ${retireTargetId} })`));
 assert.equal(retRes.ok, true);
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), wPreRetire - 2);
 assert.equal(h.run('usedSlots(0)'), 3);

 // 7) Reroll with stale roll rejected; valid reroll charges 2g (or 1g with 50% discount) & increments rolls
 const curRoll = h.run('ensureCampaignShopForOwner("wilderness_a", 0).rolls');
 assert.equal(h.plain(h.run(`processCampaignShopAction(0, { kind: 'reroll', roll: ${curRoll - 1} })`)).ok, false, 'Stale roll must be rejected');
 const wPreReroll = h.run('act1Campaign.walletByOwner[0]');
 const rr = h.plain(h.run(`processCampaignShopAction(0, { kind: 'reroll', roll: ${curRoll} })`));
 assert.equal(rr.ok, true);
 assert.ok(rr.cost === 1 || rr.cost === 2);
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), wPreReroll - rr.cost);

 // 8) Legacy free +1 supply consolation fallback is NOT available
 assert.equal(h.plain(h.run(`processCampaignShopAction(0, { kind: 'consolation' })`)).ok, false);

 // 9) Extraction Point on Wilderness A now shares the EXACT SAME persistent inventory!
 const snapOffers = h.plain(h.run('ensureCampaignShopForOwner("wilderness_a", 0).offers'));
 h.run(`for (const s of state.squads) { s.x = ${extPt.x}; s.z = ${extPt.z}; }`);
 h.step(0.05);
 assert.equal(h.run('canOpenCampaignShopAtCurrentChannel(0)'), true, 'After Military Camp unlock, Extraction opens shared battlefield shop');
 assert.deepEqual(h.plain(h.run('ensureCampaignShopForOwner("wilderness_a", 0).offers')), snapOffers);

 // 10) Backtrack to Beachhead -> distinct inventory, and returning to Wilderness A restores exact Wilderness A shop & intro-seen persistence!
 h.step(1.6);
 h.run('for (const s of state.squads) { s.lastCombatAt = -99; }');
 assert.equal(h.plain(h.run('travelCampaignParty(0, "beachhead")')).ok, true);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("beachhead", 0)'), false, 'Beachhead shop unlock state is independent of Wilderness A');
 h.step(1.6);
 h.run('for (const s of state.squads) { s.x = 37; s.z = 10; s.lastCombatAt = -99; }');
 const trBack = h.plain(h.run('travelCampaignParty(0, "wilderness_a")'));
 assert.equal(trBack.ok, true, `Backtrack return to wilderness_a failed: ${JSON.stringify(trBack)}`);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("wilderness_a", 0)'), true, 'Backtracking preserves Wilderness A unlock');
 assert.equal(h.run('hasCampaignIntroSeen(0, "camp", "wilderness_a")'), true, 'Backtracking preserves first-entry intro-seen state');
 assert.deepEqual(h.plain(h.run('ensureCampaignShopForOwner("wilderness_a", 0).offers')), snapOffers, 'Backtracking preserves exact Wilderness A offers');

 // 11) Out-of-zone shop action rejected; sandbox-only actions rejected in normal mode even when Dev Mode is ON
 h.run('setDeveloperModeEnabled(true);');
 h.run('for (const s of state.squads) { s.x = 12; s.z = 12; }');
 h.step(0.05);
 assert.equal(h.plain(h.run('processCampaignShopAction(0, { kind: "reroll", roll: ensureCampaignShopForOwner("wilderness_a", 0).rolls })')).ok, false, 'Out-of-zone shop action must be rejected');
 const wBeforeSandboxAttempt = h.run('act1Campaign.walletByOwner[0]');
 h.run('handleCampaignPlayerAction(0, { type: "campaign", op: "upgrade", stat: "atk" });');
 h.run('handleCampaignPlayerAction(0, { type: "campaign", op: "recruit", key: "hero:vanguard" });');
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), wBeforeSandboxAttempt, 'Normal Campaign must reject sandbox upgrade/recruit even if local Dev Mode is ON');
 assert.equal(h.run('campaignProgressionFor(0).atk'), 0);
});

test('CAM-PROG-01-C02 Focus Loss Setting: default OFF, Solo ON pauses/resumes only focus-induced pause, never clears manual or route pause, MP never auto-pauses', () => {
 const h = createHarness();
 h.run('startAct1CampaignDraft([0]); draftPick(0, "hero");');
 assert.equal(h.run('pauseOnBlurEnabled'), false, 'Pause on focus loss must default OFF');
 assert.equal(h.$('pauseOnBlurToggle').checked, false);

 // Setting OFF: blur & hidden visibility do NOT pause Solo
 h.window.dispatchEvent({ type: 'blur' });
 assert.equal(h.run('state.paused'), false, 'OFF: window blur must not pause Solo');
 h.document.hidden = true; h.document.visibilityState = 'hidden';
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('state.paused'), false, 'OFF: visibility hidden must not pause Solo');
 h.document.hidden = false; h.document.visibilityState = 'visible';

 // Toggle ON & verify persistence
 h.run('setPauseOnBlurEnabled(true);');
 assert.equal(h.storage.get('veilwards.pauseOnBlur.v1'), '1');
 h.window.dispatchEvent({ type: 'blur' });
 assert.equal(h.run('state.paused'), true, 'ON: Solo blur must auto-pause');
 assert.equal(h.run('focusLossAutoPaused'), true);
 h.window.dispatchEvent({ type: 'focus' });
 assert.equal(h.run('state.paused'), false, 'ON: regaining focus must resume focus-induced pause');
 assert.equal(h.run('focusLossAutoPaused'), false);

 // Manual pause MUST NOT be cleared by focus regain!
 h.run('state.paused = true; focusLossAutoPaused = false;');
 h.window.dispatchEvent({ type: 'blur' });
 assert.equal(h.run('focusLossAutoPaused'), false, 'Already-paused Solo must not be marked focus-induced');
 h.window.dispatchEvent({ type: 'focus' });
 assert.equal(h.run('state.paused'), true, 'Regaining focus must NEVER clear an existing manual pause');

 // Route-selection collective pause MUST NOT be cleared by focus regain!
 h.run('state.paused = false; openCampaignRouteSelection("beachhead", campaignNodeSpec("beachhead").outgoingRoutes);');
 h.window.dispatchEvent({ type: 'blur' });
 h.window.dispatchEvent({ type: 'focus' });
 assert.equal(h.run('isCampaignRouteSelectionPaused()'), true, 'Collective route pause stays active across blur/focus');
 h.run('act1Campaign.routeSelection = null;');

 // Multiplayer (Host or Guest): NEVER auto-pauses even when setting is ON
 h.run('net.mode = "host"; state.paused = false; focusLossAutoPaused = false;');
 h.window.dispatchEvent({ type: 'blur' });
 assert.equal(h.run('state.paused'), false, 'Host multiplayer must NEVER auto-pause on focus loss');
 h.run('net.mode = "guest"; state.paused = false;');
 h.window.dispatchEvent({ type: 'blur' });
 assert.equal(h.run('state.paused'), false, 'Guest multiplayer must NEVER auto-pause on focus loss');
});

test('CAM-PROG-01-C02 Top-Left HUD & Contextual Action Bar: logo/version, circular SVG flags, crystal variant, exit camera-only shortcuts, no battlefield name, Host-only travel', () => {
 const h = createHarness();
 h.run('net.mode="host"; startAct1CampaignDraft([0, 1], { allowHost: true }); draftPick(0, "hero"); draftPick(1, "hero");');
 h.run('renderAct1CampaignFlow(); syncAct1CampaignHUD();');

 // Legacy top HUD, #objectiveTracker, and dev #campaignPanel are hidden in normal Campaign
 assert.equal(h.$('campaignTopHud').hidden, false);
 assert.equal(h.$('legacyTopHud').hidden, true);
 assert.equal(h.$('campaignPanel').hidden, true);
 assert.equal(h.$('campBrandVersion').textContent, 'CAM-PROG-01-C03');

 // Persistent battlefield name must NOT appear in normal top-left HUD
 const topHudText = collectNodeText(h.$('campaignTopHud'));
 assert.ok(!topHudText.toLowerCase().includes('beachhead'), `Top-left HUD must not show persistent battlefield name, got: ${topHudText}`);
 assert.ok(!topHudText.includes('v4.49'), 'Top-left HUD must not imply production v4.49');

 // Circular SVG flag state rendering: hostile (red), capturing (yellow + partial ring), secured (green + ✓), dependency-locked (silver + 🔒)
 h.run(`
  state.pointControl.objectives = [
   { id: 'test-hos', label: 'A', name: 'Landing Ridge', x: 14, z: 10, owner: 'enemy', progress: 0, capacity: 20, cleared: false, contested: false },
   { id: 'test-cap', label: 'B', name: 'Mid Ridge', x: 18, z: 10, owner: 'enemy', progress: 10, capacity: 20, cleared: false, contested: false },
   { id: 'test-sec', label: 'C', name: 'North Watch', x: 24, z: 10, owner: 'friendly', progress: 20, capacity: 20, cleared: true },
   { id: 'test-lock', label: 'D', name: 'Inner Keep', x: 30, z: 10, owner: 'enemy', progress: 0, capacity: 20, cleared: false, locked: true }
  ];
  campaignTopHudStamp = ''; renderCampaignTopHud();
 `);
 const flagBtns = h.$('campObjStrip').children;
 assert.equal(flagBtns.length, 4);
 assert.equal(flagBtns[0].dataset.campObjState, 'hostile');
 assert.equal(flagBtns[1].dataset.campObjState, 'capturing');
 assert.equal(flagBtns[1].dataset.campObjPct, '50');
 assert.equal(flagBtns[2].dataset.campObjState, 'secured');
 assert.equal(flagBtns[3].dataset.campObjState, 'locked');

 // Clicking a flag focuses camera ONLY (no army order, no selection change)
 const selBefore = h.plain(h.run('[...(state.selected||[])]'));
 const posBefore = h.plain(h.run('state.squads.map(s => [s.x, s.z, s.goal])'));
 flagBtns[1].click();
 assert.equal(h.cameraFocusCalls.length, 1);
 assert.deepEqual(h.cameraFocusCalls[0], { x: 18, z: 10 });
 assert.deepEqual(h.plain(h.run('[...(state.selected||[])]')), selBefore);
 assert.deepEqual(h.plain(h.run('state.squads.map(s => [s.x, s.z, s.goal])')), posBefore);

 // Data-driven Exit shortcuts (EXIT 1, EXIT 2): locked exit still focuses camera ONLY with zero travel/move side effects
 const exitBtns = h.$('campExitStrip').children;
 assert.equal(exitBtns.length, 2);
 assert.ok(exitBtns[0].textContent.startsWith('EXIT 1'));
 assert.ok(exitBtns[1].textContent.startsWith('EXIT 2'));
 assert.equal(exitBtns[1].dataset.campExitState, 'locked');
 exitBtns[1].click();
 assert.equal(h.cameraFocusCalls.length, 2);
 assert.deepEqual(h.cameraFocusCalls[1], { x: 37, z: 10 });
 assert.equal(h.run('act1Campaign.activeNodeId'), 'beachhead', 'Exit shortcut must NEVER trigger travel');

 // Crystal-objective alternative renders authoritative CRYSTAL bar
 h.run('state.pointControl.objectiveType = "crystal"; state.beacon = 42; state.maxBeacon = 100; campaignTopHudStamp = ""; renderCampaignTopHud();');
 const crystalText = collectNodeText(h.$('campObjStrip'));
 assert.ok(crystalText.includes('CRYSTAL') && crystalText.includes('42/100'), `Crystal HUD expected, got: ${crystalText}`);

 // Contextual Action Bar above roster: Host gets Travel button, Guest gets disabled readiness explanation (host-only travel)
 h.run(`
  state.pointControl.objectiveType = 'flags';
  act1Campaign.unlockedNodes.push('wilderness_a');
  for (const s of state.squads) { s.x = 37; s.z = 10; s.lastCombatAt = -99; }
 `);
 h.step(0.05);
 const hostBarText = collectNodeText(h.$('campaignActionBar'));
 assert.ok(hostBarText.includes('Travel') && hostBarText.includes('Wilderness A'), `Host action bar must expose Travel, got: ${hostBarText}`);
 h.run('net.slot = 1; campaignActionBarStamp = ""; renderCampaignActionBar();');
 const guestTravelBtn = h.$('campaignActionBar').children.find(b => b.dataset.travelTarget === 'wilderness_a');
 assert.ok(guestTravelBtn, 'Guest action bar must display Travel readiness button');
 assert.equal(guestTravelBtn.disabled, true, 'Guest Travel button must remain disabled (Host-only authority)');
 assert.ok(collectNodeText(h.$('campaignActionBar')).includes('Host'), `Guest action bar must explain host-only authority, got: ${collectNodeText(h.$('campaignActionBar'))}`);
});

test('CAM-PROG-01-C02 Guest Reward Pagination Reconciliation & Strict Host Request Identity Validation', () => {
 // 1) Guest reward pagination auto-advances ONLY when Host authoritative snapshot confirms claimedBy.has(1)
 const g = createHarness();
 g.run(`
  net.mode = 'host'; net.slot = 0;
  startAct1CampaignDraft([0, 1], { allowHost: true });
  draftPick(0, 'hero'); draftPick(1, 'hero');
  ensureCampaignEntitlement('act1:beachhead:cache');
  ensureCampaignEntitlement('act1:wilderness_a:hollow-stash');
  for (const s of state.squads.filter(u => u.owner === 1)) { s.x = 4; s.z = 10; }
 `);
 g.step(0.05);
 g.run('net.mode = "guest"; net.slot = 1;');
 assert.equal(g.run('openCampaignLocalOverlay("reward")'), true);
 assert.equal(g.$('rewardPageLabel').textContent, 'PAGE 1 / 2');
 // Guest selects choice 1 and clicks Confirm -> enters pendingRewardClaimId waiting state, does NOT optimistically advance
 g.run('campaignLocalOverlay.selectedChoiceIndex = 1; renderCampaignLocalOverlays();');
 g.$('rewardConfirm').click();
 assert.equal(g.run('campaignLocalOverlay.pendingRewardClaimId'), 'act1:beachhead:cache');
 assert.equal(g.$('rewardConfirm').disabled, true);
 assert.equal(g.$('rewardPageLabel').textContent, 'PAGE 1 / 2', 'Guest must wait for authoritative Host confirmation before advancing');
 // Authoritative snapshot confirms claim -> Guest automatically advances to PAGE 2 / 2!
 g.run(`
  const e = act1Campaign.entitlementLedger.get('act1:beachhead:cache');
  e.claimedBy.add(1);
  e.claimedChoices[1] = { tier: 'Strong', title: 'Battlefield Drill', bonusGold: 10 };
  syncCampaignLocalOverlays();
 `);
 assert.equal(g.run('campaignLocalOverlay.pendingRewardClaimId'), null);
 assert.equal(g.$('rewardPageLabel').textContent, 'PAGE 2 / 2', 'Guest must auto-advance to Page 2 upon authoritative Host confirmation');
 // Guest can navigate back to Page 1 to inspect Claimed status
 g.$('rewardPrevPage').click();
 assert.equal(g.$('rewardPageLabel').textContent, 'PAGE 1 / 2');
 assert.ok(collectNodeText(g.$('rewardPageStatus')).includes('Claimed'));

 // 2) Strict Host request identity validation for remote-peer normal-mode Campaign transactions
 const h = createHarness({ withNetwork: true });
 h.run(`
  net.mode = 'host'; net.slot = 0;
  startAct1CampaignDraft([0, 1], { allowHost: true });
  draftPick(0, 'hero'); draftPick(1, 'hero');
  ensureCampaignEntitlement('act1:beachhead:cache');
  act1Campaign.walletByOwner[1] = 30;
  for (const s of state.squads.filter(u => u.owner === 1)) { s.x = 4; s.z = 10; }
 `);
 h.step(0.05);
 const curZoneKey = h.run('act1Campaign.channelsByOwner[1].zoneKey');
 const curActSeq = h.run('act1Campaign.activationSeq');
 const curRoll = h.run('ensureCampaignShopForOwner("beachhead", 1).rolls');

 // Missing activationSeq / nodeId / zoneKey from remote peer (owner 1) MUST be rejected!
 assert.equal(h.plain(h.run('handleCampaignPlayerAction(1, { op: "claim-reward-choice", rewardId: "act1:beachhead:cache", choiceIndex: 0 }, { remotePeer: true })')).ok, false);
 assert.equal(h.run('act1Campaign.entitlementLedger.get("act1:beachhead:cache").claimedBy.has(1)'), false);
 // Stale activationSeq or wrong nodeId or wrong zoneKey MUST be rejected!
 assert.equal(h.plain(h.run(`handleCampaignPlayerAction(1, { op: "claim-reward-choice", rewardId: "act1:beachhead:cache", choiceIndex: 0, nodeId: "beachhead", activationSeq: ${curActSeq - 1}, zoneKey: ${JSON.stringify(curZoneKey)} }, { remotePeer: true })`)).ok, false);
 assert.equal(h.plain(h.run(`handleCampaignPlayerAction(1, { op: "claim-reward-choice", rewardId: "act1:beachhead:cache", choiceIndex: 0, nodeId: "wilderness_a", activationSeq: ${curActSeq}, zoneKey: ${JSON.stringify(curZoneKey)} }, { remotePeer: true })`)).ok, false);
 assert.equal(h.plain(h.run(`handleCampaignPlayerAction(1, { op: "claim-reward-choice", rewardId: "act1:beachhead:cache", choiceIndex: 0, nodeId: "beachhead", activationSeq: ${curActSeq}, zoneKey: "wrong:zone" }, { remotePeer: true })`)).ok, false);
 // Valid remote-peer reward claim with full matching identity SUCCEEDS!
 assert.equal(h.plain(h.run(`handleCampaignPlayerAction(1, { op: "claim-reward-choice", rewardId: "act1:beachhead:cache", choiceIndex: 0, nodeId: "beachhead", activationSeq: ${curActSeq}, zoneKey: ${JSON.stringify(curZoneKey)} }, { remotePeer: true })`)).ok, true);
 assert.equal(h.run('act1Campaign.entitlementLedger.get("act1:beachhead:cache").claimedBy.has(1)'), true);

 // Remote-peer shop buy/reroll without roll or with stale roll MUST be rejected!
 assert.equal(h.plain(h.run(`handleCampaignPlayerAction(1, { op: "shop-action", purchase: { kind: "reroll" }, nodeId: "beachhead", activationSeq: ${curActSeq}, zoneKey: ${JSON.stringify(curZoneKey)} }, { remotePeer: true })`)).ok, false);
 assert.equal(h.plain(h.run(`handleCampaignPlayerAction(1, { op: "shop-action", purchase: { kind: "reroll", roll: ${curRoll} }, nodeId: "beachhead", activationSeq: ${curActSeq}, zoneKey: ${JSON.stringify(curZoneKey)} }, { remotePeer: true })`)).ok, true);
});

test('CAM-PROG-01-C02 Multiplayer Compatibility: CAMPAIGN_PROG_VERSION = 2 enforced in normal Campaign (rejects legacy & C01 peers), Legacy Outpost 07 preserved', () => {
 const h = createHarness({ withNetwork: true });
 h.run('net.mode="host"; net.localPeer="host-peer"; net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:CAMPAIGN_PROG_VERSION}]; state.phase="lobby";');

 // Legacy client (no campaignProgVersion) and old C01 client (campaignProgVersion: 1) CAN join lobby (for Legacy Outpost 07)
 h.run('registerHostPeer("legacy-peer", { protocol: PROTOCOL, name: "LegacyGuest", campaignRouteVersion: 1 });');
 assert.ok(h.sent.some(m => m.key === 'welcome' && m.target === 'legacy-peer'), 'Legacy client admitted to lobby for Outpost 07');
 // Host launching normal Act I Campaign with an incompatible lobby guest is blocked cleanly
 assert.equal(h.run('startOnlineCampaignNormal()'), false, 'Normal Campaign must refuse start if a lobby guest lacks CAMPAIGN_PROG_VERSION = 2');

 // Start solo/compatible normal Campaign -> incompatible mid-session join/reconnect (both legacy and C01) is explicitly rejected
 h.sent.length = 0;
 h.run('net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:CAMPAIGN_PROG_VERSION}]; net.peers.clear();');
 assert.equal(h.run('startAct1CampaignDraft([0], { allowHost: true })'), true);
 h.run('registerHostPeer("c01-peer", { protocol: PROTOCOL, name: "C01Client", campaignRouteVersion: 1, campaignProgVersion: 1 });');
 const rej = h.sent.find(m => m.key === 'reject' && m.target === 'c01-peer');
 assert.ok(rej && rej.data.reason.includes('CAM-PROG-01-C02'), 'Host in normal Campaign must reject C01/legacy peer with clear CAM-PROG-01-C02 message');
});

test('CAM-PROG-01-C03 Hidden-Window Scheduler (Solo): lazy worker, zero hidden render, bounded catch-up, pause/menu/lab gating, stale tokens, teardown & CSP fallback', () => {
 const h = createHarness({ withLoop: true });
 // Menu phase when hidden -> NO worker created
 h.document.hidden = true;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('bgSim.active'), false, 'Menu must never start background worker');
 assert.equal(h.workers.length, 0);
 h.document.hidden = false;
 h.document.dispatchEvent({ type: 'visibilitychange' });

 // Start Solo Campaign combat and issue a real march order
 h.run('startAct1CampaignDraft([0]); draftPick(0, "hero");');
 assert.equal(h.run('action(state.squads[0].id, { type: "move", x: 14, z: 10 })'), true);
 const startX = h.run('state.squads[0].x');
 const startTime = h.run('state.time');
 assert.equal(h.run('bgSim.active'), false, 'Foreground must never activate background worker');
 assert.equal(h.workers.length, 0);

 // Hide tab (focus-loss pause OFF) -> lazy Blob Worker created & armed with single 50ms wake
 h.document.hidden = true;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('bgSim.active'), true);
 assert.equal(h.run('bgSim.mode'), 'worker');
 assert.equal(h.workers.length, 1);
 const w1 = h.workers[0];
 assert.equal(w1.messages.length, 1);
 assert.equal(w1.messages[0].op, 'arm');
 assert.equal(w1.messages[0].ms, 50);
 const tok1 = w1.messages[0].token;

 // Deliver 20 ticks of 50ms (1.0s) -> army advances, ZERO render/camera calls, mutual exclusion with rAF drawFrame!
 const cBefore = h.counters();
 for (let i = 0; i < 20; i++) {
  h.advanceNow(50);
  w1.deliver(tok1);
 }
 // Even if browser fires rAF while hidden & bgSim.active, drawFrame must NOT double-step or render
 h.run(`drawFrame(${h.now() + 50});`);
 const cAfter = h.counters();
 assert.equal(cAfter.renderCalls, cBefore.renderCalls, 'Zero hidden WebGL render() calls');
 assert.equal(cAfter.cameraCalls, cBefore.cameraCalls, 'Zero hidden camera updates');
 assert.ok(h.run('state.time') > startTime + 0.95, 'Hidden Solo simulation advances cleanly');
 assert.ok(h.run('state.squads[0].x') > startX + 0.5, 'Ordered army actually moves while hidden');

 // Long suspension (5.0s elapsed) -> strictly capped to 0.25s catch-up (5 substeps), excess dropped, no burst!
 const timePreSuspend = h.run('state.time');
 h.advanceNow(5000);
 w1.deliver(tok1);
 const simAdvanced = h.run('state.time') - timePreSuspend;
 assert.ok(simAdvanced <= 0.251 && simAdvanced >= 0.249, `Catch-up must cap at 0.25s, got ${simAdvanced}`);
 assert.ok(h.run('bgSim.stats.droppedSec') >= 4.7, 'Excess suspension time must be dropped, not queued');

 // Return to visible -> terminates worker, revokes Blob URL, ignores stale queued token, rebases lastTime cleanly!
 h.document.hidden = false;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('bgSim.active'), false);
 assert.equal(w1.terminated, true, 'Worker must be terminated on visible return');
 assert.equal(h.revokedUrls.length, 1, 'Blob URL must be revoked on teardown');
 const timeAtReturn = h.run('state.time');
 w1.deliver(tok1); // Stale message must be ignored
 assert.equal(h.run('state.time'), timeAtReturn);
 // First visible drawFrame after return must not produce a burst
 h.run(`drawFrame(${h.now()});`);
 assert.equal(h.run('state.time'), timeAtReturn, 'Rebased resume frame produces zero burst');

 // Solo focus-loss pause ON and manual pause -> NO unauthorized simulation while hidden!
 h.run('setPauseOnBlurEnabled(true);');
 h.document.hidden = true;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('state.paused'), true);
 assert.equal(h.run('bgSim.active'), false, 'Paused Solo must not run background ticker');
 h.document.hidden = false;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('state.paused'), false, 'Focus-loss ON resumes focus-induced pause');

 // Manual pause preserved across hide/show and never runs background ticker
 h.run('setPauseOnBlurEnabled(false); state.paused = true;');
 h.document.hidden = true;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('bgSim.active'), false, 'Manually paused Solo must not start background ticker');
 h.document.hidden = false;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('state.paused'), true, 'Manual pause preserved after hide/show');
 h.run('state.paused = false;');

 // Performance Lab (benchmarkRun) & reset() & fatal teardown prevent background worker leaks
 h.run('benchmarkRun = { active: true };');
 h.document.hidden = true;
 h.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(h.run('bgSim.active'), false, 'Performance Lab must never activate background scheduler');
 h.run('benchmarkRun = null; syncBackgroundSimulationScheduler();');
 assert.equal(h.run('bgSim.active'), true);
 const w2 = h.workers[h.workers.length - 1];
 h.run('reset();');
 assert.equal(h.run('bgSim.active'), false, 'reset() must tear down active background worker');
 assert.equal(w2.terminated, true);
 assert.equal(h.workers.every(w => w.terminated), true, 'Zero leaked workers after rapid cycles & reset');

 // Worker failure (CSP throw) -> bounded 100ms degraded fallback with zero retry storm
 const fb = createHarness({ withLoop: true, failWorker: true });
 fb.run('startAct1CampaignDraft([0]); draftPick(0, "hero");');
 fb.document.hidden = true;
 fb.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(fb.run('bgSim.active'), true);
 assert.equal(fb.run('bgSim.mode'), 'fallback');
 assert.equal(fb.run('bgSim.workerFailed'), true);
 assert.equal(fb.run('bgSim.stats.fallbackActivations'), 1);
 assert.equal(fb.timers.size, 1, 'At most one chained fallback timer scheduled');
 const t0 = fb.run('state.time');
 fb.advanceNow(100);
 fb.runTimers();
 assert.ok(fb.run('state.time') > t0 + 0.09, 'Fallback timer advances simulation cleanly');
 assert.equal(fb.timers.size, 1, 'Re-arms single fallback timer after tick');
 fb.document.hidden = false;
 fb.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(fb.run('bgSim.active'), false);
 assert.equal(fb.timers.size, 0, 'Fallback timer cleared cleanly on visible return');
});

test('CAM-PROG-01-C03 Hidden Multiplayer Continuity: Host snapshots + real-time 30s route countdown + paused Host keepalive + Guest non-authoritative maintenance', () => {
 // 1) Hidden Host advances authority, publishes ~260ms snapshots, and resolves real-time route countdown once
 const host = createHarness({ withLoop: true });
 host.run('net.mode="host"; net.lastSend=0; startAct1CampaignDraft([0, 1], { allowHost: true }); draftPick(0, "hero"); draftPick(1, "hero");');
 host.run('action(state.squads[0].id, { type: "move", x: 18, z: 10 });');
 host.document.hidden = true;
 host.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(host.run('bgSim.active'), true);
 const wHost = host.workers[0];
 const tok = wHost.messages[0].token;
 const snapBefore = host.counters().snapshotCalls;
 for (let i = 0; i < 12; i++) { // 600ms wall time -> >= 2 periodic snapshots at ~260ms cadence
  host.advanceNow(50);
  wHost.deliver(tok);
 }
 assert.ok(host.counters().snapshotCalls - snapBefore >= 2, `Hidden Host must maintain ~260ms snapshot cadence, got ${host.counters().snapshotCalls - snapBefore}`);

 // Hidden Host manually paused: NO combat time advance, STILL sends keepalive snapshots!
 host.run('state.paused = true; syncBackgroundSimulationScheduler();');
 assert.equal(host.run('bgSim.active'), true, 'Paused Host still keeps network maintenance active while hidden');
 const pausedTime = host.run('state.time');
 const snapPausedBefore = host.counters().snapshotCalls;
 for (let i = 0; i < 6; i++) { host.advanceNow(50); wHost.deliver(tok); }
 assert.equal(host.run('state.time'), pausedTime, 'Paused hidden Host must not advance combat time');
 assert.ok(host.counters().snapshotCalls > snapPausedBefore, 'Paused hidden Host continues snapshot keepalive');

 // Hidden Host during Route Selection collective pause: real-time 30s countdown resolves ONCE without stepping combat!
 host.run('state.paused = false; openCampaignRouteSelection("beachhead", campaignNodeSpec("beachhead").outgoingRoutes); submitCampaignRouteVote(0, "wilderness_a");');
 assert.equal(host.run('isCampaignRouteSelectionPaused()'), true);
 const timeAtVote = host.run('state.time');
 for (let i = 0; i < 31; i++) { // 31s wall time in 1s chunks -> resolves 30s route countdown cleanly!
  host.advanceNow(1000);
  wHost.deliver(tok);
 }
 assert.equal(host.run('isCampaignRouteSelectionPaused()'), false, 'Hidden Host must resolve 30s route countdown on real-time deadline');
 assert.equal(host.run('act1Campaign.committedRoutes.beachhead.chosenNodeId'), 'wilderness_a');
 assert.ok(host.run('state.time') <= timeAtVote + 0.3, 'Route vote resolution must not burst pre-resolution combat time');
 host.document.hidden = false;
 host.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(wHost.terminated, true);

 // 2) Hidden Guest: NEVER runs authoritative update(), only services ping / staleness maintenance
 const guest = createHarness({ withLoop: true });
 guest.run('net.mode="host"; startAct1CampaignDraft([0, 1], { allowHost: true }); draftPick(0, "hero"); draftPick(1, "hero");');
 guest.run('net.mode="guest"; net.slot=1; net.hostPeer="host-p"; net.lastPing=0; net.guestConnectedAt=0; net.lastReceive=performance.now();');
 const guestTimeBefore = guest.run('state.time');
 guest.sent.length = 0;
 guest.document.hidden = true;
 guest.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(guest.run('bgSim.active'), true);
 const wGuest = guest.workers[0];
 const gTok = wGuest.messages[0].token;
 guest.advanceNow(2200);
 wGuest.deliver(gTok);
 assert.equal(guest.run('state.time'), guestTimeBefore, 'Hidden Guest must NEVER advance authoritative simulation');
 assert.ok(guest.sent.some(m => m.key === 'ping' && m.target === 'host-p'), 'Hidden Guest services periodic ping maintenance');
 assert.equal(guest.counters().renderCalls, 0, 'Hidden Guest performs zero rendering');
 guest.document.hidden = false;
 guest.document.dispatchEvent({ type: 'visibilitychange' });
 assert.equal(wGuest.terminated, true);
});
