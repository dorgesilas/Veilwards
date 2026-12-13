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

function createHarness({ withNetwork = false } = {}) {
 const elements = new Map();
 const storage = new Map();
 const sent = [];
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
 const localStorage = {
  getItem: k => storage.has(k) ? storage.get(k) : null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: k => storage.delete(k),
 };
 const window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  location: { search: '', hash: '', href: 'http://localhost/' },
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
  BUILD_MODE: 'online', BENCHMARK_BUILD: { commit: 'cam-prog-test', dirty: false, buildId: 'CAM-PROG-01-C01' },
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
  updateCameraPose: noop, resetCameraView: noop, centerCameraOnTile: noop, cancelCameraCenter: noop, stopCameraFollow: noop,
  clearWalkingVisuals: noop, clearIndividualVisuals: noop, focusBattlefieldCanvas: noop,
  render: noop, notify: noop, playSound: noop, lobbyButtons: noop,
  p2pSend: (key, data, target) => { sent.push({ key, data, target }); return true; },
  sendSnapshot: noop, publishSnapshot: () => true,
  cancelSnapshotTransfers: noop, cancelSnapshotTransfer: noop,
  updateRosterAfterDeparture: noop, presentGuestAuthority: noop,
  netLabel: noop, leaveGuestRoom: noop, leaveLocal: noop,
  stopFailedFrame(c, a, e) { throw e || new Error(c); },
 });
 runInContext('var globalThis=this;let individualAnimationMode="warband-anchoring";let individualVisuals=new Map(),occupationAttacks=new Map(),occupationGuestStrikes=new WeakSet(),occupationGuestBattle=null;let individualVisualTime=null,individualVisualPhase=null,individualVisualBattle=null;', ctx);
 for (const part of ENGINE_PARTS) runInContext(readEngine(part), ctx);
 if (withNetwork) {
  runInContext(NETWORK_CODE.slice(0, NETWORK_CODE.indexOf('async function room(')), ctx);
  runInContext(NETWORK_CODE.slice(NETWORK_CODE.indexOf('const startOnlineDraft=')), ctx);
  runInContext(`p2pSend = (key, data, target) => { __sent.push({ key, data, target }); return true; };`, Object.assign(ctx, { __sent: sent }));
 }
 runInContext('reset();syncDeveloperModeUI();', ctx);
 const plain = v => JSON.parse(JSON.stringify(v));
 const step = (sec, dt = 0.05) => {
  const n = Math.max(1, Math.round(sec / dt));
  for (let i = 0; i < n; i++) runInContext(`update(${dt});`, ctx);
 };
 return { ctx, $, storage, sent, plain, step, run: code => runInContext(code, ctx) };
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

test('CAM-PROG-01 Physical 2s Channeling: non-pausing, no multi-army speedup, combat-tolerant, dismiss/reopen, leave reset', () => {
 const h = createHarness();
 h.run('startAct1CampaignDraft([0]); draftPick(0, "hero");');
 // Add a second army to verify multiple armies do NOT accelerate channeling
 h.run('act1Campaign.walletByOwner[0] = 30; recruit(0, "hero", "vanguard", { position: { x: 4, z: 10 } });');
 // Place both armies onto Beachhead Landing Camp (4, 10) while actively taking damage / in combat
 h.run('for (const s of state.squads) { s.x = 4; s.z = 10; s.lastCombatAt = state.time; s.hp = Math.max(1, s.hp - 10); }');

 h.step(1.0);
 const mid = h.plain(h.run('act1Campaign.channelsByOwner[0]'));
 assert.equal(mid.zoneId, 'bh-mil');
 assert.ok(mid.elapsed >= 0.9 && mid.elapsed < 1.3, `2 armies must not accelerate channel (elapsed=${mid.elapsed})`);
 assert.equal(mid.completed, false);
 assert.equal(h.run('campaignLocalOverlay.openKind'), null);
 assert.equal(h.run('state.paused'), false, 'Channeling must never pause');

 // Keep simulating combat damage while finishing the 2.0s channel
 h.run('for (const s of state.squads) { s.lastCombatAt = state.time; s.hp = Math.max(1, s.hp - 5); }');
 h.step(1.1);
 const done = h.plain(h.run('act1Campaign.channelsByOwner[0]'));
 assert.equal(done.completed, true, '2.0s channel must complete despite combat & damage');
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'shop', 'Military Camp channel auto-opens recruitment once');
 assert.equal(h.run('state.paused'), false, 'Opening local shop overlay must NEVER pause gameplay');
 assert.equal(h.$('shopScreen').hidden, false);

 // Manual dismissal closes overlay and exposes contextual reopen without re-channeling
 h.run('dismissCampaignLocalOverlay();');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null);
 assert.equal(h.$('shopScreen').hidden, true);
 assert.equal(h.$('campaignInteractDock').hidden, false, 'Reopen dock must be visible while still in zone');
 // Stepping further must NOT involuntarily reopen after manual dismissal
 h.step(1.5);
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Dismissed overlay must not involuntarily re-pop during same visit');
 // Reopen immediately without re-channeling
 assert.equal(h.run('openCampaignLocalOverlay("shop")'), true);
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'shop');

 // Leaving zone resets channel, closes overlay, and hides reopen button
 h.run('for (const s of state.squads) { s.x = 9; s.z = 10; }');
 h.step(0.1);
 assert.equal(h.run('act1Campaign.channelsByOwner[0] || null'), null, 'Leaving zone must reset channel');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Leaving zone must close open overlay');
 assert.equal(h.$('campaignInteractDock').hidden, true, 'Leaving zone must hide reopen dock');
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

 // Move P0 onto Beachhead Landing Camp/Extraction (4, 10) for 2s -> opens paginated reward overlay FIRST (2 unclaimed pages)
 h.run('for (const s of state.squads.filter(u=>u.owner===0)) { s.x = 4; s.z = 10; }');
 h.step(2.1);
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'reward', 'Pending rewards take priority over shop at extraction');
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
 // Move P1 into extraction zone, channel 2s, claim Exceptional -> clamped cleanly at cap 10
 h.run('for (const s of state.squads.filter(u=>u.owner===1)) { s.x = 4; s.z = 10; }');
 h.step(2.1);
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
 h.step(2.2);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("wilderness_a", 0)'), false, 'Medical camp must never unlock shop');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null, 'Medical camp must never open recruitment overlay');

 // 2) Extraction Point BEFORE visiting Military Camp does NOT allow recruitment
 const extPt = h.plain(h.run('act1Campaign.nodeContexts.get("wilderness_a").spec.extractions[0]'));
 h.run(`for (const s of state.squads) { s.x = ${extPt.x}; s.z = ${extPt.z}; }`);
 h.step(2.2);
 assert.equal(h.run('canOpenCampaignShopAtCurrentChannel(0)'), false, 'Extraction must NOT allow recruitment before Military Camp unlock');
 assert.equal(h.run('campaignLocalOverlay.openKind'), null);

 // 3) Visit Wilderness Military Camp -> 2s channel unlocks recruitment for Wilderness A and opens 3-offer shop
 const milCamp = h.plain(h.run('act1Campaign.nodeContexts.get("wilderness_a").spec.camps.find(c=>c.kind==="military")'));
 h.run(`for (const s of state.squads) { s.x = ${milCamp.x}; s.z = ${milCamp.z}; }`);
 h.step(2.2);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("wilderness_a", 0)'), true, 'Military Camp channel unlocks battlefield shop');
 assert.equal(h.run('campaignLocalOverlay.openKind'), 'shop');
 const wildShop = h.plain(h.run('ensureCampaignShopForOwner("wilderness_a", 0)'));
 assert.equal(wildShop.offers.length, 3);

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
 h.step(2.2);
 assert.equal(h.run('canOpenCampaignShopAtCurrentChannel(0)'), true, 'After Military Camp unlock, Extraction opens shared battlefield shop');
 assert.deepEqual(h.plain(h.run('ensureCampaignShopForOwner("wilderness_a", 0).offers')), snapOffers);

 // 10) Backtrack to Beachhead -> distinct inventory, and returning to Wilderness A restores exact Wilderness A shop!
 h.run('for (const s of state.squads) { s.lastCombatAt = -99; }');
 assert.equal(h.plain(h.run('travelCampaignParty(0, "beachhead")')).ok, true);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("beachhead", 0)'), false, 'Beachhead shop unlock state is independent of Wilderness A');
 h.step(1.6);
 h.run('for (const s of state.squads) { s.x = 37; s.z = 10; s.lastCombatAt = -99; }');
 const trBack = h.plain(h.run('travelCampaignParty(0, "wilderness_a")'));
 assert.equal(trBack.ok, true, `Backtrack return to wilderness_a failed: ${JSON.stringify(trBack)}`);
 assert.equal(h.run('isCampaignMilitaryCampUnlocked("wilderness_a", 0)'), true, 'Backtracking preserves Wilderness A unlock');
 assert.deepEqual(h.plain(h.run('ensureCampaignShopForOwner("wilderness_a", 0).offers')), snapOffers, 'Backtracking preserves exact Wilderness A offers');

 // 11) Out-of-zone shop action rejected; sandbox-only actions rejected in normal mode even when Dev Mode is ON
 h.run('setDeveloperModeEnabled(true);');
 h.run('for (const s of state.squads) { s.x = 12; s.z = 12; }');
 h.step(0.1);
 assert.equal(h.plain(h.run('processCampaignShopAction(0, { kind: "reroll", roll: ensureCampaignShopForOwner("wilderness_a", 0).rolls })')).ok, false, 'Out-of-zone shop action must be rejected');
 const wBeforeSandboxAttempt = h.run('act1Campaign.walletByOwner[0]');
 h.run('handleCampaignPlayerAction(0, { type: "campaign", op: "upgrade", stat: "atk" });');
 h.run('handleCampaignPlayerAction(0, { type: "campaign", op: "recruit", key: "hero:vanguard" });');
 assert.equal(h.run('act1Campaign.walletByOwner[0]'), wBeforeSandboxAttempt, 'Normal Campaign must reject sandbox upgrade/recruit even if local Dev Mode is ON');
 assert.equal(h.run('campaignProgressionFor(0).atk'), 0);
});

test('CAM-PROG-01 Multiplayer Compatibility: CAMPAIGN_PROG_VERSION enforced in normal Campaign, Legacy Outpost 07 preserved', () => {
 const h = createHarness({ withNetwork: true });
 h.run('net.mode="host"; net.localPeer="host-peer"; net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:1}]; state.phase="lobby";');

 // Legacy client (no campaignProgVersion) CAN join lobby (for Legacy Outpost 07)
 h.run('registerHostPeer("legacy-peer", { protocol: PROTOCOL, name: "LegacyGuest", campaignRouteVersion: 1 });');
 assert.ok(h.sent.some(m => m.key === 'welcome' && m.target === 'legacy-peer'), 'Legacy client admitted to lobby for Outpost 07');
 // Host launching normal Act I Campaign with an incompatible lobby guest is blocked cleanly
 assert.equal(h.run('startOnlineCampaignNormal()'), false, 'Normal Campaign must refuse start if a lobby guest lacks CAMPAIGN_PROG_VERSION');

 // Start solo/compatible normal Campaign -> incompatible mid-session join/reconnect is explicitly rejected
 h.sent.length = 0;
 h.run('net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:1}]; net.peers.clear();');
 assert.equal(h.run('startAct1CampaignDraft([0], { allowHost: true })'), true);
 h.run('registerHostPeer("old-peer", { protocol: PROTOCOL, name: "OldClient", campaignRouteVersion: 1 });');
 const rej = h.sent.find(m => m.key === 'reject' && m.target === 'old-peer');
 assert.ok(rej && rej.data.reason.includes('CAM-PROG-01-C01'), 'Host in normal Campaign must reject incompatible peer with clear message');
});
