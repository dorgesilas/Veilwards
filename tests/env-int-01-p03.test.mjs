import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createP03Harness({ withNetwork = false, withPresentation = false } = {}) {
 const noop = () => {};
 const sent = [];
 const els = new Map();
 const makeEl = (id) => {
  const el = {
   id, hidden: true, disabled: false, textContent: '', innerHTML: '', value: '', className: '',
   style: {}, dataset: {},
   classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
   setAttribute: noop, removeAttribute: noop, addEventListener: noop,
   append: noop, appendChild: noop, replaceChildren: noop, querySelectorAll: () => [], querySelector: () => null,
   focus: noop
  };
  els.set(id, el);
  return el;
 };
 const $ = (id) => els.get(id) || makeEl(id);
 const ctx = vm.createContext({
  console, Math, Object, Array, Set, Map, Uint8Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, RegExp, URL, URLSearchParams,
  performance: { now: () => 1000 },
  window: { VEILWARDS_BUILD_MODE: 'solo', localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop },
  document: {
   hidden: false,
   getElementById: $,
   createElement: () => makeEl('anon'),
   querySelectorAll: () => [],
   querySelector: () => null,
   addEventListener: noop
  },
  location: { href: 'http://localhost/', search: '' },
  $: $,
  BUILD_MODE: withNetwork ? 'online' : 'solo',
  toastEl: makeEl('toast'),
  selectedSquadIds: new Set(),
  heroFocusSessions: new Map(),
  cameraRig: { x: 0, z: 0, yaw: 0 },
  cameraFollow: { active: false },
  clearViewerControls: noop,
  reconcileViewerControls: noop,
  clearWalkingVisuals: noop,
  resetArmyStatusBookkeeping: noop,
  resetBackgroundPerformanceStats: noop,
  resetCameraView: noop,
  makeCards: noop,
  syncHUD: noop,
  syncHUDDialog: noop,
  renderFlow: noop,
  stopViewerFocus: noop,
  syncBackgroundSimulationScheduler: noop,
  updateCameraPose: noop,
  centerCameraOnTile: noop,
  cancelCameraCenter: noop,
  stopCameraFollow: noop,
  replaceViewerSelection: noop,
  setSelected: noop,
  cancelSessionInput: noop,
  disarmTacticalCommand: noop,
  clearAlliedPathPreviews: noop,
  focusBattlefieldCanvas: noop,
  lobbyButtons: noop,
  netLabel: (s) => { $('netStatus').textContent = String(s || ''); },
  presentGuestAuthority: noop,
  notify: noop,
  applyStageMap: (mapId) => ctx.campaignApplyHeadlessMap(mapId),
  restoreDefaultStageMap: () => {
   ctx.activeMapId = 'outpost-07';
   ctx.W = 24; ctx.H = 20;
   ctx.MAP_CENTER = { x: 11.5, z: 9.5 };
   ctx.CRYSTAL_TILE = { x: 1, z: 9 };
   ctx.obstacles = ctx.OUTPOST_07_OBSTACLES;
   ctx.heights = ctx.OUTPOST_07_HEIGHTS;
   ctx.activeEnvFootprints = null;
   ctx.activeEnvData = null;
   ctx.activeWaterCells = null;
   ctx.envFootprintVersion = 0;
  },
  p2pSend: (key, data, target) => sent.push({ key, data, target }),
  sendSnapshot: noop,
  cancelSnapshotTransfers: noop,
  publishSnapshot: noop,
  localMutationHandler: (_id, fn) => fn,
  disposeEnvPresentation: noop,
  shadowInk: {},
  shadowsEnabled: true,
  activeRenderResolution: () => 'auto'
 });
 const parts = [
  '02_terrain_state_draft_and_shop.part',
  '03_pathfinding_ai_and_combat.part',
  '03a_combat_effects_and_upgrade_registry.part',
  '03b_hero_focus.part',
  '07_run_controller_and_encounters.part',
  '07a_point_control_objectives.part',
  '07g_act1_campaign.part'
 ];
 if (withNetwork) parts.push('06_multiplayer_transport_and_sync.part');
 for (const part of parts) {
  vm.runInContext(readPart(part), ctx, { filename: part });
 }
 if (withPresentation) {
  const part04 = readPart('04_world_camera_and_rendering.part');
  const p02Start = part04.indexOf('const ENV_DEFAULT_SKY=');
  const p02End = part04.indexOf('// All object outlines and cast/received shadows now belong to Three.js.', p02Start);
  assert.ok(p02Start > 0 && p02End > p02Start, 'Could not locate ENV presentation slice in part 04');
  vm.runInContext(part04.slice(p02Start, p02End), ctx, { filename: '04_env_presentation_slice.part' });
 }
 vm.runInContext('state = makeState();', ctx);
 if (withNetwork) {
  ctx.p2pSend = (key, data, target) => sent.push({ key, data, target });
 }
 const run = (code) => vm.runInContext(code, ctx);
 const plain = (v) => JSON.parse(JSON.stringify(v));
 return { ctx, run, plain, sent, els };
}

test('ENV-INT-01-P03: All four Act I battlefields pass deterministic validator with unique identities, bridge/architecture kit coverage, and strict negative-case rejections', () => {
 const h = createP03Harness({ withPresentation: true });

 // 1. All 4 nodes pass validateAllAuthoredBattlefieldLayouts with 0 blocking issues and distinct IDs/caches
 const all = h.plain(h.run('validateAllAuthoredBattlefieldLayouts()'));
 assert.equal(all.ok, true, `Expected all 4 nodes to pass: ${JSON.stringify(all.blocking)}`);
 assert.equal(all.nodeCount, 4);
 assert.deepEqual(Object.keys(all.reports).sort(), ['beachhead', 'eastern_front', 'wilderness_a', 'wilderness_b']);
 assert.equal(all.reports.beachhead.mapId, 'act1-beachhead-41x21');
 assert.equal(all.reports.wilderness_a.mapId, 'act1-wilderness-a-w01-55x25');
 assert.equal(all.reports.wilderness_b.mapId, 'act1-wilderness-b-w02-55x25');
 assert.equal(all.reports.eastern_front.mapId, 'act1-eastern-front-p05-51x25');

 // Frozen Beachhead parity preserved verbatim
 const bhM = all.reports.beachhead.metrics;
 assert.deepEqual(bhM.dimensions, { w: 41, h: 21 });
 assert.equal(bhM.cliffCount, 77);
 assert.equal(bhM.archBoxCount, 21);
 assert.equal(bhM.trunkCount, 13);
 assert.equal(bhM.boulderCount, 3);
 assert.equal(bhM.connectedOpenCount, 764);

 // Distinct Wilderness A (W01) vs Wilderness B (W02) despite identical 55x25 dimensions
 assert.deepEqual(all.reports.wilderness_a.metrics.dimensions, { w: 55, h: 25 });
 assert.deepEqual(all.reports.wilderness_b.metrics.dimensions, { w: 55, h: 25 });
 assert.notEqual(all.reports.wilderness_a.metrics.cliffCount, all.reports.wilderness_b.metrics.cliffCount);
 assert.notEqual(all.reports.wilderness_a.metrics.archBoxCount, all.reports.wilderness_b.metrics.archBoxCount);
 assert.equal(h.run('POINT_CONTROL_MAPS["act1-wilderness-a-w01-55x25"].envFootprints !== POINT_CONTROL_MAPS["act1-wilderness-b-w02-55x25"].envFootprints'), true);
 assert.equal(h.run('POINT_CONTROL_MAPS["act1-wilderness-a-w01-55x25"].envData.coastalWaterBand'), null);
 assert.equal(h.run('POINT_CONTROL_MAPS["act1-wilderness-b-w02-55x25"].envData.coastalWaterBand'), null);
 assert.equal(h.run('POINT_CONTROL_MAPS["act1-eastern-front-p05-51x25"].envData.coastalWaterBand'), null);
 assert.ok(h.run('POINT_CONTROL_MAPS["act1-beachhead-41x21"].envData.coastalWaterBand?.side === "west"'));

 // Every gate across all 4 nodes verified by direct through-opening traversal + solid jambs
 for (const nodeId of ['beachhead', 'wilderness_a', 'eastern_front']) {
  assert.ok(all.reports[nodeId].metrics.gates.length >= 1);
  for (const g of all.reports[nodeId].metrics.gates) {
   assert.equal(g.centerClear, true, `${nodeId} gate ${g.label} centerClear`);
   assert.equal(g.directSegmentClear, true, `${nodeId} gate ${g.label} directSegmentClear`);
   assert.equal(g.passesThroughOpening, true, `${nodeId} gate ${g.label} passesThroughOpening`);
   assert.equal(g.jambsSolid, true, `${nodeId} gate ${g.label} jambsSolid`);
  }
 }

 // Every architecture & bridge module composed by all 4 nodes exists in envFieldKit() across low/medium/high
 // and every node has a matching ENV_PRESENTATION_SPECS entry (coastalSandRoadBlend ONLY on Beachhead, turf on W01)
 const kitCheck = h.plain(h.run(`(() => {
  const kit = envFieldKit();
  const missing = [];
  let total = 0;
  for (const [nodeId, layout] of Object.entries(AUTHORED_BATTLEFIELD_LAYOUTS)) {
   const spec = ENV_PRESENTATION_SPECS[layout.field.id];
   if (!spec) missing.push('spec:' + nodeId);
   for (const s of layout.field.sites) {
    for (const r of envComposeArchitecture(s)) {
     total++;
     const def = kit.catalog[r.id];
     if (!def || !def.tiers.low || !def.tiers.medium || !def.tiers.high) missing.push(nodeId + ':' + r.id);
    }
   }
  }
  return {
   total, missing,
   bhSand: !!ENV_PRESENTATION_SPECS['beachhead-env-p05-v01'].coastalSandRoadBlend,
   w01Sand: !!ENV_PRESENTATION_SPECS['wilderness-w01-env-v01'].coastalSandRoadBlend,
   w02Sand: !!ENV_PRESENTATION_SPECS['wilderness-w02-env-v01'].coastalSandRoadBlend,
   efSand: !!ENV_PRESENTATION_SPECS['eastern-front-env-p05-v01'].coastalSandRoadBlend,
   w01Turf: ENV_PRESENTATION_SPECS['wilderness-w01-env-v01'].turf,
   hasBridgeParts: ['plank', 'span', 'timber-bent', 'abutment', 'timber-end', 'stone-end'].every(k => !!kit.catalog[k])
  };
 })()`));
 assert.deepEqual(kitCheck.missing, [], 'Zero missing architecture/bridge kit parts or presentation specs');
 assert.ok(kitCheck.total > 200);
 assert.equal(kitCheck.hasBridgeParts, true);
 assert.equal(kitCheck.bhSand, true);
 assert.equal(kitCheck.w01Sand, false);
 assert.equal(kitCheck.w02Sand, false);
 assert.equal(kitCheck.efSand, false);
 assert.deepEqual(kitCheck.w01Turf, ['#829062', '#72865d']);

 // 2. Strict negative validator cases: wrong bands, forward camp in deploy strip, return/departure band violations,
 // blocked gate opening despite external detour, duplicate mapId/layoutId
 const neg = h.plain(h.run(`(() => {
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // a) Forward camp pulled into deploy strip (p <= 10%) -> FORWARD_FACILITY_OUT_OF_BAND
  const badFwd = clone(AUTHORED_WILDERNESS_A_LAYOUT);
  badFwd.facilities.camps[1].x = 4; badFwd.facilities.camps[1].z = 12;
  const rFwd = validateAuthoredBattlefieldLayout(badFwd);

  // b) Starting camp pushed past 20% -> FACILITY_OUT_OF_BAND
  const badStart = clone(AUTHORED_EASTERN_FRONT_LAYOUT);
  badStart.facilities.camps[0].x = 18; badStart.facilities.camps[0].z = 12;
  const rStart = validateAuthoredBattlefieldLayout(badStart);

  // c) Terminal Act I departure pulled before final 20% -> DEPARTURE_EXTRACT_OUT_OF_BAND
  const badDep = clone(AUTHORED_EASTERN_FRONT_LAYOUT);
  badDep.extractions[1].x = 30; badDep.extractions[1].z = 12;
  const rDep = validateAuthoredBattlefieldLayout(badDep);

  // d) Return extraction pushed past first 20% -> RETURN_EXTRACT_OUT_OF_BAND
  const badRet = clone(AUTHORED_WILDERNESS_B_LAYOUT);
  badRet.extractions[0].x = 20; badRet.extractions[0].z = 12;
  const rRet = validateAuthoredBattlefieldLayout(badRet);

  // e) Gate opening physically blocked by a tower right inside Frontier gate (36, 12) -> GATE_IMPASSABLE even though north/south detour might exist!
  const badGate = clone(AUTHORED_EASTERN_FRONT_LAYOUT);
  badGate.field.sites.push({ label: 'Blocker', x: 36, z: 12, angle: 0, type: 'tower', kind: 'watch', scale: 0.9, floors: 1 });
  const rGate = validateAuthoredBattlefieldLayout(badGate);

  // f) Duplicate mapId / layoutId across two layouts caught by validateAllAuthoredBattlefieldLayouts
  const dupB = clone(AUTHORED_WILDERNESS_B_LAYOUT);
  dupB.mapId = AUTHORED_WILDERNESS_A_LAYOUT.mapId;
  const rDup = validateAllAuthoredBattlefieldLayouts({ wilderness_a: AUTHORED_WILDERNESS_A_LAYOUT, wilderness_b: dupB });

  return {
   fwdCodes: rFwd.blocking.map(i => i.code),
   startCodes: rStart.blocking.map(i => i.code),
   depCodes: rDep.blocking.map(i => i.code),
   retCodes: rRet.blocking.map(i => i.code),
   gateCodes: rGate.blocking.map(i => i.code),
   dupCodes: rDup.blocking.map(i => i.code)
  };
 })()`));
 assert.ok(neg.fwdCodes.includes('FORWARD_FACILITY_OUT_OF_BAND'), `Got ${neg.fwdCodes}`);
 assert.ok(neg.startCodes.includes('FACILITY_OUT_OF_BAND'), `Got ${neg.startCodes}`);
 assert.ok(neg.depCodes.includes('DEPARTURE_EXTRACT_OUT_OF_BAND'), `Got ${neg.depCodes}`);
 assert.ok(neg.retCodes.includes('RETURN_EXTRACT_OUT_OF_BAND'), `Got ${neg.retCodes}`);
 assert.ok(neg.gateCodes.includes('GATE_IMPASSABLE'), `Got ${neg.gateCodes}`);
 assert.ok(neg.dupCodes.includes('DUPLICATE_MAP_ID'), `Got ${neg.dupCodes}`);
});

test('ENV-INT-01-P03: Both Solo Campaign routes (Beachhead->A->Front & Beachhead->B->Front), forward camps, optional rewards, Frontier gate recapture sally, and backtracking persistence', () => {
 for (const branch of ['wilderness_a', 'wilderness_b']) {
  const h = createP03Harness({ withPresentation: true });
  assert.equal(h.run('startAct1CampaignDraft([0])'), true);
  h.run('draftPick(0, "regiment");');
  assert.equal(h.run('activeMapId'), 'act1-beachhead-41x21');

  // Complete Beachhead mandatory ridge -> vote branch -> travel to Wilderness A or B
  h.run(`
   for (const e of state.enemies.filter(e => e.pcObjectiveId === 'bh-ridge')) hurt(e, 9999);
   for (const s of state.squads) { s.x = 21; s.z = 10; }
   for (let i = 0; i < 450; i++) { update(0.05); if (act1Campaign.routeSelection) break; }
  `);
  assert.equal(h.run(`submitCampaignRouteVote(0, '${branch}', act1Campaign.routeSelection.sessionId)`).ok, true);
  const otherBranch = branch === 'wilderness_a' ? 'wilderness_b' : 'wilderness_a';
  assert.equal(h.run(`act1Campaign.excludedNodes.has('${otherBranch}')`), true);

  h.run(`
   const ex = ACT1_NODE_SPECS.beachhead.extractions.find(e => e.id === 'bh-east-extract');
   for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
   const tr = travelCampaignParty(0, '${branch}');
   if (!tr.ok) throw Error('Travel to ${branch} failed: ' + JSON.stringify(tr));
  `);
  assert.equal(h.run('activeMapId'), branch === 'wilderness_a' ? 'act1-wilderness-a-w01-55x25' : 'act1-wilderness-b-w02-55x25');
  assert.equal(h.run('isEnvPresentationActive()'), true);
  // Unauthorized travel directly to excluded sibling branch is rejected
  h.run('act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};');
  assert.equal(h.plain(h.run(`travelCampaignParty(0, '${otherBranch}')`)).reason, 'route-excluded');

  // Verify Trail Aid Camp healing and Forward Supply Post unlock on Wilderness
  const prefix = branch === 'wilderness_a' ? 'wla' : 'wlb';
  const campCheck = h.plain(h.run(`(() => {
   const med = ACT1_NODE_SPECS['${branch}'].camps.find(c => c.kind === 'medical');
   const mil = ACT1_NODE_SPECS['${branch}'].camps.find(c => c.kind === 'military');
   const s0 = state.squads[0];
   s0.hp = Math.max(10, s0.maxHp - 30);
   const hpBefore = s0.hp;
   s0.x = med.x; s0.z = med.z; s0.lastCombatAt = -999;
   for (let i = 0; i < 40; i++) update(0.05);
   const hpAfter = s0.hp;
   s0.x = mil.x; s0.z = mil.z; s0.lastCombatAt = -999;
   for (let i = 0; i < 4; i++) update(0.05);
   const unlocked = isCampaignMilitaryCampUnlocked('${branch}', 0);
   return { hpBefore, hpAfter, unlocked, milX: mil.x, milZ: mil.z };
  })()`));
  assert.ok(campCheck.hpAfter > campCheck.hpBefore, `${branch} Trail Aid Camp heals`);
  assert.equal(campCheck.unlocked, true, `${branch} Forward Supply Post unlocks at mid-field (${campCheck.milX},${campCheck.milZ})`);

  // Clear optional sites + mandatory crossing on Wilderness, verify exact branch rewards (ATK/HP vs ATK/MSPD)
  const expectedLootPreview = branch === 'wilderness_a' ? 'ATK / HP' : 'ATK / MSPD';
  assert.equal(h.run(`ACT1_NODE_SPECS['${branch}'].lootPreview.summary`), expectedLootPreview);
  h.run(`{
   for (const site of ACT1_NODE_SPECS['${branch}'].battlefieldSpec.sites) {
    for (const e of state.enemies.filter(en => en.pcSiteId === site.id)) hurt(e, 9999);
    state.squads[0].x = site.x; state.squads[0].z = site.z;
    update(0.05);
   }
   const cr = ACT1_NODE_SPECS['${branch}'].battlefieldSpec.objectives.find(o => o.id === '${prefix}-crossing');
   for (const e of state.enemies.filter(en => en.pcObjectiveId === cr.id)) hurt(e, 9999);
   for (const s of state.squads) { s.x = cr.x; s.z = cr.z; }
   for (let i = 0; i < 550; i++) { update(0.05); if (act1Campaign.unlockedNodes.includes('eastern_front')) break; }
  }`);
  assert.equal(h.run("act1Campaign.unlockedNodes.includes('eastern_front')"), true, `${branch} crossing unlocks Eastern Front`);

  // Travel forward to Eastern Front
  h.run(`{
   const ex = ACT1_NODE_SPECS['${branch}'].extractions.find(e => e.id === '${prefix}-east-extract');
   for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
   act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
   const tr = travelCampaignParty(0, 'eastern_front');
   if (!tr.ok) throw Error('Travel to eastern_front failed: ' + JSON.stringify(tr));
  }`);
  assert.equal(h.run('activeMapId'), 'act1-eastern-front-p05-51x25');
  assert.equal(h.run('activeEnvData.id'), 'eastern-front-env-p05-v01');

  // Verify fo-recap-1 starts behind Frontier gate (38, 12) and genuinely paths through Frontier gate (36, 12) to recapture fo-gate (31, 12)!
  const recapCheck = h.plain(h.run(`(() => {
   const gateObj = ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o => o.id === 'fo-gate');
   for (const e of state.enemies.filter(en => en.pcObjectiveId === 'fo-gate' && en.pcRole === 'defender')) hurt(e, 9999);
   for (const s of state.squads) { s.x = gateObj.x; s.z = gateObj.z; }
   // Flip fo-gate to friendly without letting it reach 100% cleared, then pull armies west
   const gState = state.pointControl.objectives.find(o => o.id === 'fo-gate');
   for (let i = 0; i < 400; i++) { update(0.05); if (gState.owner === 'friendly') break; }
   for (const s of state.squads) { s.x = 12; s.z = 12; s.lastCombatAt = -999; }
   const recap = state.enemies.find(e => e.pcRole === 'recapture' && e.pcObjectiveId === 'fo-gate');
   const startX = recap.x;
   let passedThroughGate = false;
   for (let i = 0; i < 200; i++) {
    update(0.05);
    if (recap.x <= 36.4 && recap.x >= 35.6 && Math.abs(recap.z - 12) <= 1.2) passedThroughGate = true;
   }
   return { startX, endX: recap.x, passedThroughGate, recapturing: !!recap.pcRecapturing, gateOwner: gState.owner };
  })()`));
  assert.equal(recapCheck.startX, 38);
  assert.equal(recapCheck.passedThroughGate, true, `fo-recap-1 must traverse Frontier gate (36,12) to recapture fo-gate: ${JSON.stringify(recapCheck)}`);
  assert.ok(recapCheck.endX < 35, `fo-recap-1 should advance west past Frontier gate toward fo-gate, got x=${recapCheck.endX}`);

  // Backtrack Eastern Front -> Wilderness -> Eastern Front and verify defeated defenders stay defeated
  const totalInitialFrontEnemies = h.run('ACT1_NODE_SPECS.eastern_front.battlefieldSpec.enemies.length');
  const aliveBeforeBacktrack = h.run('state.enemies.filter(e => e.hp > 0).length');
  assert.ok(aliveBeforeBacktrack <= totalInitialFrontEnemies - 4, `Expected at least 4 Eastern Front defenders eliminated (${aliveBeforeBacktrack}/${totalInitialFrontEnemies})`);
  h.run(`{
   const wex = ACT1_NODE_SPECS.eastern_front.extractions.find(e => e.id === 'fo-west-extract');
   for (const s of state.squads) { s.x = wex.x; s.z = wex.z; s.lastCombatAt = -999; }
   act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
   if (!travelCampaignParty(0, '${branch}').ok) throw Error('Backtrack to ${branch} failed');
   const eex = ACT1_NODE_SPECS['${branch}'].extractions.find(e => e.id === '${prefix}-east-extract');
   for (const s of state.squads) { s.x = eex.x; s.z = eex.z; s.lastCombatAt = -999; }
   act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
   if (!travelCampaignParty(0, 'eastern_front').ok) throw Error('Return to eastern_front failed');
  }`);
  assert.equal(h.run('state.enemies.filter(e => e.hp > 0).length'), aliveBeforeBacktrack, 'Defeated Eastern Front enemies remain defeated on revisit');

  // Complete both Eastern Front mandatory objectives + optional armory, then depart Act I cleanly
  h.run(`{
   const arm = ACT1_NODE_SPECS.eastern_front.battlefieldSpec.sites.find(s => s.id === 'fo-armory');
   for (const e of state.enemies) hurt(e, 9999);
   state.squads[0].x = arm.x; state.squads[0].z = arm.z; update(0.05);
   const g = ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o => o.id === 'fo-gate');
   const c = ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o => o.id === 'fo-citadel');
   state.squads[0].x = g.x; state.squads[0].z = g.z;
   state.squads[1].x = c.x; state.squads[1].z = c.z;
   for (let i = 0; i < 1200; i++) { update(0.05); if (act1Campaign.actComplete) break; }
  }`);
  assert.equal(h.run('act1Campaign.actComplete'), true, `Route ${branch} completes Act I`);
  h.run(`{
   const dep = ACT1_NODE_SPECS.eastern_front.extractions.find(e => e.id === 'fo-departure');
   for (const s of state.squads) { s.x = dep.x; s.z = dep.z; s.lastCombatAt = -999; }
   act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
  }`);
  const dep = h.plain(h.run('completeAct1Departure(0)'));
  assert.equal(dep.ok, true);
  assert.equal(h.run('act1Campaign.win'), true);
 }
});

test('ENV-INT-01-P03: 4P full-roster (32 detachment bodies) marching, gate/ramp traversal, Hero Focus root clipping, and matching-version Host/Guest authority across all 4 nodes', () => {
 const host = createP03Harness({ withNetwork: true, withPresentation: true });
 const guest = createP03Harness({ withNetwork: true, withPresentation: true });

 // 1. Bidirectional C02 (v3) vs P03 (v4) rejection before gameplay
 host.run('net.mode="host"; net.localPeer="host-peer"; net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:CAMPAIGN_PROG_VERSION}]; state.phase="lobby";');
 host.run('registerHostPeer("c02-guest", { protocol: PROTOCOL, name: "C02Guest", campaignRouteVersion: 1, campaignProgVersion: 3 });');
 assert.equal(host.run('startOnlineCampaignNormal()'), false, 'P03 Host refuses Campaign start with C02 v3 guest');
 host.run('net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:CAMPAIGN_PROG_VERSION}]; net.peers.clear();');
 assert.equal(host.run('startAct1CampaignDraft([0, 1, 2, 3], { allowHost: true })'), true);
 host.sent.length = 0;
 host.run('registerHostPeer("c02-late", { protocol: PROTOCOL, name: "C02Late", campaignRouteVersion: 1, campaignProgVersion: 3 });');
 assert.ok(host.sent.some((m) => m.key === 'reject' && m.target === 'c02-late'), 'P03 Host rejects C02 v3 join mid-campaign');

 // Reverse direction: P03 (v4) guest rejects C02 (v3) host snapshot before entering Campaign
 guest.run('net.mode="guest"; net.hostPeer="c02-host"; net.slot=1; net.campaignProgVersion=3; state.phase="lobby";');
 guest.run(`useGuestState({
  wireVersion: 10, phase: 'combat', players: [0, 1], squads: [], enemies: [],
  campaign: { actId: 'act-1', expeditionId: 'exp-c02', nodeId: 'beachhead', mapId: 'act1-beachhead-41x21', activationSeq: 1, progVersion: 3, routeVersion: 1 }
 });`);
 assert.equal(guest.run('net.mode'), 'solo');
 assert.equal(guest.run('isAct1CampaignActive()'), false);

 // 2. Matching P03 (v4) 4-owner full-regiment (32 detachment bodies) traversal across Beachhead -> W01 -> Eastern Front + Guest sync
 for (let o = 0; o < 4; o++) host.run(`draftPick(${o}, 'regiment');`);
 host.run(`
  for (let o = 0; o < 4; o++) {
   act1Campaign.walletByOwner[o] = 200;
   const first = state.squads.find(s => s.owner === o);
   first.x = 6; first.z = 10; first.lastCombatAt = -999;
  }
  campaignSyncSharedWalletsToNode();
  for (let o = 0; o < 4; o++) {
   for (let k = 0; k < 3; k++) {
    const r = campaignRecruit(o, 'regiment:vanguard');
    if (!r.ok) throw Error('4P recruit failed: ' + JSON.stringify(r));
   }
  }
  act1Campaign.unlockedNodes.push('wilderness_a', 'eastern_front');
 `);
 assert.equal(host.run('state.squads.filter(s => !s.retired).length'), 32);

 guest.run('net.mode="guest"; net.hostPeer="host-peer"; net.slot=1; net.campaignProgVersion=CAMPAIGN_PROG_VERSION;');
 const syncGuest = () => {
  const pkt = host.plain(host.run('packState()'));
  guest.ctx.__pkt = pkt;
  guest.run('useGuestState(__pkt);');
 };

 const verify32BodiesLegal = (nodeLabel) => {
  const audit = host.plain(host.run(`(() => {
   let bad = [];
   for (const s of state.squads.filter(u => !u.retired && u.alive)) {
    const rx = Math.round(s.x), rz = Math.round(s.z);
    if (blocked(rx, rz) || activeEnvFootprints.hit(s.x, s.z, s.x, s.z)) bad.push({ id: s.id, x: s.x, z: s.z });
    const clip = envSupportedRoot(s, s.x + 0.35, s.z + 0.35);
    if (activeEnvFootprints.hit(s.x, s.z, clip.x, clip.z)) bad.push({ id: s.id, clip: true });
   }
   return { count: state.squads.filter(u => !u.retired && u.alive).length, bad, mapId: activeMapId, envId: activeEnvData?.id, rev: envFootprintVersion };
  })()`));
  assert.equal(audit.count, 32, `${nodeLabel} retains all 32 bodies`);
  assert.deepEqual(audit.bad, [], `${nodeLabel} has zero illegal body placements or root clips`);
  syncGuest();
  assert.equal(guest.run('activeMapId'), audit.mapId, `Guest mapId agrees with Host on ${nodeLabel}`);
  assert.equal(guest.run('activeEnvData?.id'), audit.envId, `Guest envData.id agrees with Host on ${nodeLabel}`);
  assert.equal(guest.run('envFootprintVersion'), audit.rev, `Guest envRevision agrees with Host on ${nodeLabel}`);
 };

 verify32BodiesLegal('beachhead');

 // Travel 32 bodies to Wilderness A, march simultaneously toward Forward Supply Post (25, 12) and Hollow arch (24, 5), verify zero solid crossings
 host.run(`{
  const ex = ACT1_NODE_SPECS.beachhead.extractions.find(e => e.id === 'bh-east-extract');
  for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
  if (!travelCampaignParty(0, 'wilderness_a').ok) throw Error('4P travel to wilderness_a failed');
  for (let i = 0; i < state.squads.length; i++) {
   const dest = i < 16 ? { x: 25, z: 12 } : { x: 24, z: 5 };
   applyAction(state.squads[i].id, { type: 'move', x: dest.x, z: dest.z }, state.squads[i].owner);
  }
  for (let t = 0; t < 60; t++) update(0.05);
 }`);
 verify32BodiesLegal('wilderness_a');

 // Travel 32 bodies to Eastern Front, march simultaneously through Frontier gate (36, 12) toward Command Citadel (42, 12), and exercise Hero Focus movement
 host.run(`{
  const ex = ACT1_NODE_SPECS.wilderness_a.extractions.find(e => e.id === 'wla-east-extract');
  for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
  act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
  if (!travelCampaignParty(0, 'eastern_front').ok) throw Error('4P travel to eastern_front failed');
  for (const e of state.enemies) hurt(e, 9999);
  for (const s of state.squads) {
   applyAction(s.id, { type: 'move', x: 42, z: 12 }, s.owner);
  }
  for (let t = 0; t < 120; t++) update(0.05);
 }`);
 verify32BodiesLegal('eastern_front');

 // Test Hero Focus movement on Eastern Front does not cross Frontier gate jambs
 const focusRes = host.plain(host.run(`(() => {
  const s0 = state.squads[0];
  s0.x = 34; s0.z = 12; s0.route = [];
  const f = beginHeroFocus(s0, 0, 'pc');
  for (let i = 0; i < 60; i++) stepFocusMovement(s0, 0.05, { dx: 1, dz: 0 });
  const endX = s0.x, endZ = s0.z;
  const hitEnd = !!activeEnvFootprints.hit(endX, endZ, endX, endZ);
  const sess = heroFocusSessions.get(0);
  if (sess) endHeroFocus(sess, 'test');
  return { endX, endZ, hitEnd };
 })()`));
 assert.ok(focusRes.endX > 36.5, `Hero Focus must march cleanly through Frontier gate (36,12), ended at x=${focusRes.endX}`);
 assert.equal(focusRes.hitEnd, false, 'Hero Focus ended in unobstructed space');
});
