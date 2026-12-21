import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createCampaignHarness({ withNetwork = false } = {}) {
 const sent = [];
 const noop = () => {};
 const makeEl = () => ({
  hidden: true, disabled: false, textContent: '', innerHTML: '', value: '', dataset: {},
  style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  replaceChildren: noop, appendChild: noop, append: noop, setAttribute: noop, removeAttribute: noop, querySelector: () => null, querySelectorAll: () => [],
  addEventListener: noop, removeEventListener: noop
 });
 const els = new Map();
 const $ = (id) => { if (!els.has(id)) els.set(id, makeEl()); return els.get(id); };

 const ctx = vm.createContext({
  console, Math, Object, Array, Set, Map, Uint8Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, structuredClone,
  performance: { now: () => Date.now() },
  window: { VEILWARDS_BUILD_MODE: 'solo' },
  document: {
   hidden: false,
   getElementById: $,
   createElement: () => makeEl(),
   querySelectorAll: () => [],
   addEventListener: noop
  },
  $,
  BUILD_MODE: 'solo',
  toastEl: makeEl(),
  heroFocusSessions: new Map(),
  selectedSquadIds: new Set(),
  cameraRig: { x: 0, z: 0, yaw: 0 },
  cameraFollow: { active: false },
  occluderOpacity: new Map(),
  occluderTargets: new Set(),
  clearViewerControls: noop,
  reconcileViewerControls: noop,
  clearWalkingVisuals: noop,
  resetArmyStatusBookkeeping: noop,
  resetBackgroundPerformanceStats: noop,
  resetCameraView: noop,
  makeCards: noop,
  syncHUD: noop,
  renderFlow: noop,
  stopViewerFocus: noop,
  syncBackgroundSimulationScheduler: noop,
  updateCameraPose: noop,
  centerCameraOnTile: noop,
  cancelCameraCenter: noop,
  stopCameraFollow: noop,
  replaceViewerSelection: noop,
  setSelected: noop,
  lobbyButtons: noop,
  netLabel: (msg) => { ctx.__lastNetLabel = msg; },
  presentGuestAuthority: noop,
  clearDesktopCameraKeys: noop,
  cancelSessionInput: noop,
  closeVisualShowcase: noop,
  stopCombatRecording: noop,
  cleanupMovementLab: noop,
  createRun: (owners) => ({ id: 1, owners: [...owners], encounterIndex: 0 }),
  currentEncounter: () => ({ threat: 1 }),
  p2pSend: (key, data, target = null) => { sent.push({ key, data, target }); return true; },
  leaveLocal: () => {
   ctx.__leaveLocalCount = (ctx.__leaveLocalCount || 0) + 1;
   vm.runInContext("net.mode='solo'; net.hostPeer=null; net.peers.clear(); net.members=[];", ctx);
  },
  stopFailedFrame: (cls, code, err, phase) => { throw err || new Error(`${cls}:${phase}`); }
 });

 const parts = [
  '02_terrain_state_draft_and_shop.part',
  '03_pathfinding_ai_and_combat.part',
  '03a_combat_effects_and_upgrade_registry.part',
  '03b_hero_focus.part',
  '07a_point_control_objectives.part',
  '07g_act1_campaign.part'
 ];
 if (withNetwork) parts.splice(4, 0, '06_multiplayer_transport_and_sync.part');
 for (const part of parts) {
  vm.runInContext(readPart(part), ctx, { filename: part });
 }
 if (withNetwork) {
  ctx.__sent = sent;
  vm.runInContext(`
   p2pSend = (key, data, target = null) => { __sent.push({ key, data, target }); return true; };
   net.channel = { leave() {}, close() {} };
  `, ctx);
 }
 vm.runInContext('state = makeState();', ctx);

 const run = (code) => vm.runInContext(code, ctx);
 const plain = (v) => JSON.parse(JSON.stringify(v));
 return { ctx, run, plain, sent, els };
}

test('ENV-INT-01-P01: Positive Beachhead geometry correspondence (P05/V01) and validator pass', () => {
 const h = createCampaignHarness();
 const report = h.plain(h.run('validateAuthoredBattlefieldLayout(AUTHORED_BEACHHEAD_LAYOUT, { builtEnv: BUILT_BEACHHEAD_ENV })'));
 assert.equal(report.ok, true, `Blocking failures: ${JSON.stringify(report.blocking)}`);
 assert.equal(report.blocking.length, 0);
 assert.equal(report.layoutId, 'beachhead-env-p05-v01');
 assert.equal(report.mapId, 'act1-beachhead-41x21');
 assert.deepEqual(report.metrics.dimensions, { w: 41, h: 21 });
 // Exact correspondence with pinned P05/V01 Beachhead survey
 assert.equal(report.metrics.cliffCount, 77);
 assert.equal(report.metrics.waterCount, 0);
 assert.equal(report.metrics.archBoxCount, 21);
 assert.equal(report.metrics.trunkCount, 13);
 assert.equal(report.metrics.boulderCount, 3);
 assert.equal(report.metrics.pocketCount, 1);
 assert.equal(report.metrics.connectedOpenCount, 764);
 assert.equal(report.metrics.deploymentSlots, 16);
 assert.ok(report.metrics.extractions['bh-east-extract'].innerClear >= 12);
 assert.ok(report.metrics.extractions['bh-east-extract'].rallyClear >= 70);
 assert.ok(report.metrics.extractions['bh-east-extract'].returnStagingClear >= 32);
 assert.ok(report.metrics.reconnectClear >= 32);
 assert.equal(report.metrics.gates[0].centerClear, true);
 // Informational single-lane gate choke warning is preserved without failing validation
 assert.ok(report.warnings.some((w) => w.code === 'NARROW_GATE_CHOKE'));
});

test('ENV-INT-01-P01: Negative validator cases catch water, out-of-band full footprint, blocked/isolated anchors, insufficient capacity, edge crossing, invalid defenders, and prop overrides', () => {
 const h = createCampaignHarness();

 // 1. Deployment slot on water
 const waterFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.field = structuredClone(AUTHORED_BEACHHEAD_LAYOUT.field);
  L.field.waterCells = ['2,10'];
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(waterFail.ok, false);
 assert.ok(waterFail.blocking.some((b) => b.code === 'DEPLOY_ON_WATER'));

 // 2. Out-of-band full formation footprint: x=3.2 has center inside 3.6, but 3.2 + 0.533 = 3.733 > 3.6!
 const bandFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.deployment.slots[0].x = 3.2;
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(bandFail.ok, false);
 assert.ok(bandFail.blocking.some((b) => b.code === 'DEPLOY_OUT_OF_BAND' && b.elementId === 'bh-deploy-p1-a'));

 // 3. Blocked/isolated anchor (old east extraction (37, 10) inside north gate jamb!)
 const jambFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.extractions[1].x = 37; L.extractions[1].z = 10;
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(jambFail.ok, false);
 assert.ok(jambFail.blocking.some((b) => b.code === 'EXTRACT_BLOCKED' && b.elementId === 'bh-east-extract'));

 // 4. Insufficient 4P deployment slots (< 8)
 const capFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.deployment.slots = L.deployment.slots.slice(0, 4);
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(capFail.ok, false);
 assert.ok(capFail.blocking.some((b) => b.code === 'DEPLOY_INSUFFICIENT_SLOTS'));

 // 5. Deployment triggers unintended t=0 popup (Military camp placed at (4, 10) within 2.4 of (2, 10))
 const popupFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.facilities.camps[1].x = 4; L.facilities.camps[1].z = 10;
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(popupFail.ok, false);
 assert.ok(popupFail.blocking.some((b) => b.code === 'DEPLOY_TRIGGERS_POPUP'));

 // 6. Unreachable objective walled off by an isolated pocket (13, 17)
 const isolatedFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.objectives[0].x = 13; L.objectives[0].z = 17;
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(isolatedFail.ok, false);
 assert.ok(isolatedFail.blocking.some((b) => b.code === 'OBJECTIVE_BLOCKED' || b.code === 'OBJECTIVE_UNREACHABLE'));

 // 7. Invalid defender on cliff cell (7, 2)
 const defFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.objectives[0].defenders[0].x = 7; L.objectives[0].defenders[0].z = 2;
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(defFail.ok, false);
 assert.ok(defFail.blocking.some((b) => b.code === 'DEFENDER_BLOCKED' && b.elementId === 'bh-ridge-1'));

 // 8. Return staging too close to forward extraction
 const stagingFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.extractions[1].stagingPos = { x: 35, z: 11 };
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(stagingFail.ok, false);
 assert.ok(stagingFail.blocking.some((b) => b.code === 'RETURN_STAGING_TOO_CLOSE'));

 // 9. Invalid natural prop overrides (unknown ID, type change) vs valid minor override
 const propFail = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.naturalPropOverrides = [
   { propId: 'nonexistent-tree-99', x: 10, z: 10 },
   { propId: 'tree-1-0', key: 'rock0', x: 15.2, z: 1.5 }
  ];
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(propFail.ok, false);
 assert.ok(propFail.blocking.some((b) => b.code === 'PROP_OVERRIDE_UNKNOWN_ID'));
 assert.ok(propFail.blocking.some((b) => b.code === 'PROP_OVERRIDE_TYPE_CHANGED'));

 const propOk = h.plain(h.run(`(() => {
  const L = structuredClone(AUTHORED_BEACHHEAD_LAYOUT);
  L.naturalPropOverrides = [{ propId: 'stone-22-0', x: 28.6, z: 17.4, reason: 'minor test shift' }];
  return validateAuthoredBattlefieldLayout(L);
 })()`));
 assert.equal(propOk.ok, true);
});

test('ENV-INT-01-P01: 4P full-regiment (8 detachment bodies) and direct-mode initial deployment stay strictly in first 10% strip with zero t=0 popups or aggro', () => {
 const h = createCampaignHarness();
 assert.equal(h.run('startAct1CampaignDraft([0, 1, 2, 3])'), true);
 // All 4 owners pick Regiment -> maximum opening physical footprint (8 bodies, r=0.44, formation corner 0.533)
 for (let owner = 0; owner < 4; owner++) {
  h.run(`draftPick(${owner}, 'regiment');`);
 }
 assert.equal(h.run('act1Campaign.draftPending'), false);
 const squads = h.plain(h.run('state.squads.map(s => ({ id: s.id, owner: s.owner, archetype: s.archetype, half: s.regimentHalf, x: s.x, z: s.z }))'));
 assert.equal(squads.length, 8, '4P full-regiment opening must deploy 8 independent detachment bodies');
 const cornerR = Math.hypot(0.41, 0.34);
 for (const s of squads) {
  assert.ok(s.x - cornerR >= -0.5, `Squad ${s.id} protrudes west into surf (${s.x})`);
  assert.ok(s.x + cornerR <= 3.6, `Squad ${s.id} protrudes past 10% strip x=3.6 (${s.x})`);
  assert.equal(h.run(`blocked(${Math.round(s.x)}, ${Math.round(s.z)})`), false);
  assert.equal(h.run(`activeEnvFootprints.hit(${s.x}, ${s.z}, ${s.x}, ${s.z}, 0.44)`), null);
 }
 for (let i = 0; i < squads.length; i++) {
  for (let j = i + 1; j < squads.length; j++) {
   const d = Math.hypot(squads[i].x - squads[j].x, squads[i].z - squads[j].z);
   assert.ok(d >= 0.99, `Deployment bodies ${i} and ${j} too close: ${d}`);
  }
 }
 // Advance 0.5s: zero unintended camp popup, zero combat, zero objective progress!
 h.run('for (let i = 0; i < 10; i++) { updatePointControl(0.05); updateAct1Campaign(0.05); }');
 assert.deepEqual(h.plain(h.run('Object.keys(act1Campaign.channelsByOwner || {})')), [], 'No t=0 camp/extraction popup at initial deployment');
 assert.equal(h.run('state.pointControl.objectives[0].progress'), 0, 'No immediate objective capture at t=0');
 assert.equal(h.run('state.pointControl.sites.every(s => s.status === "dormant" || !s.activatedAt)'), true, 'No immediate enemy site activation at t=0');
 assert.equal(h.run('state.squads.some(s => s.hp < s.maxHp || s.lastCombatAt >= 0)'), false, 'No immediate combat or damage at t=0');
});

test('ENV-INT-01-P01: Continuous static collision across A* optimized/legacy, occupancy-on/off march, Hero Focus slides, and multi-army gate traversal', () => {
 const h = createCampaignHarness();
 h.run('startAct1Campaign({ players: [0, 1] });');
 assert.equal(h.run('activeMapId'), 'act1-beachhead-41x21');
 assert.ok(h.run('!!activeEnvFootprints && activeEnvFootprints.shapes.length === 37'));

 // 1. Gate jambs at (37, 10) and (37, 12) are blocked, while gate opening (37, 11) is passable
 assert.equal(h.run('blocked(37, 10)'), true, 'North gate jamb must be blocked');
 assert.equal(h.run('blocked(37, 12)'), true, 'South gate jamb must be blocked');
 assert.equal(h.run('blocked(37, 11)'), false, 'Gate opening center (37, 11) must be passable');
 assert.equal(h.run('navTerrainStepValid(35, 11, 37, 11)'), true, 'Continuous step through gate opening must be valid');
 assert.equal(h.run('navTerrainStepValid(36, 10, 37, 10)'), false, 'Continuous step into north gate jamb must be rejected');

 // 2. Optimized vs Legacy A* parity across architectural & natural obstacles
 const optRoute = h.plain(h.run('navOptimizationEnabled = true; pf({ x: 2, z: 10 }, { x: 39, z: 11 })'));
 const legRoute = h.plain(h.run('navOptimizationEnabled = false; pf({ x: 2, z: 10 }, { x: 39, z: 11 })'));
 h.run('navOptimizationEnabled = true;');
 assert.ok(optRoute.length > 0 && legRoute.length > 0, 'Both A* modes must find valid route through Beachhead gate');
 assert.equal(optRoute.length, legRoute.length, 'Optimized and Legacy A* route length must match');
 for (let i = 1; i < optRoute.length; i++) {
  assert.equal(h.run(`navTerrainStepValid(${optRoute[i - 1].x}, ${optRoute[i - 1].z}, ${optRoute[i].x}, ${optRoute[i].z})`), true);
 }

 // 3. Thin obstacle between open tiles & Hero Focus direct + slide (both occupancy ON and OFF)
 // Test pushing straight north from (36.8, 11.0) into north gate jamb around (36.8, 10.2)
 for (const occ of [true, false]) {
  h.run(`navOccupancyEnabled = ${occ};`);
  const sRes = h.plain(h.run(`(() => {
   const s = state.squads[0];
   s.x = 36.8; s.z = 11.0; s.moveVelocity = 2.0; s.route = [];
   for (let i = 0; i < 40; i++) stepFocusMovement(s, 0.05, { dx: 0, dz: -1 });
   const hitWall = activeEnvFootprints.hit(s.x, s.z, s.x, s.z);
   return { x: s.x, z: s.z, hitWall: !!hitWall };
  })()`));
  assert.equal(sRes.hitWall, false, `Hero Focus (occ=${occ}) must never enter north gate jamb`);
  assert.ok(sRes.z > 10.4, `Hero Focus (occ=${occ}) must stop before crossing gate jamb (z=${sRes.z})`);

  // Diagonal slide into north gate jamb should slide east/west without penetrating jamb
  const slideRes = h.plain(h.run(`(() => {
   const s = state.squads[0];
   s.x = 36.4; s.z = 10.8; s.moveVelocity = 2.0;
   for (let i = 0; i < 30; i++) stepFocusMovement(s, 0.05, { dx: 0.7, dz: -0.7 });
   return { x: s.x, z: s.z, hitWall: !!activeEnvFootprints.hit(s.x, s.z, s.x, s.z) };
  })()`));
  assert.equal(slideRes.hitWall, false, `Hero Focus diagonal slide (occ=${occ}) must stay outside solid wall`);
 }
 h.run('navOccupancyEnabled = true;');

 // 4. Multi-army simultaneous traversal through Inland marker gate (4 squads marching concurrently)
 const gateRes = h.plain(h.run(`(() => {
  const starts = [{ x: 33, z: 10 }, { x: 33, z: 11 }, { x: 33, z: 12 }, { x: 34, z: 11 }];
  const goals  = [{ x: 39, z: 11 }, { x: 39, z: 12 }, { x: 38, z: 11 }, { x: 38, z: 12 }];
  for (let i = 0; i < 4; i++) {
   const s = state.squads[i];
   s.x = starts[i].x; s.z = starts[i].z; s.route = []; s.moveVelocity = 0;
   move(s, goals[i].x, goals[i].z);
  }
  let penetrated = false;
  for (let step = 0; step < 320; step++) {
   beginNavSpatialTick();
   for (let i = 0; i < 4; i++) {
    const s = state.squads[i], px = s.x, pz = s.z;
    stepSquadMovement(s, 0.05);
    if (activeEnvFootprints.hit(px, pz, s.x, s.z)) penetrated = true;
   }
   endNavSpatialTick();
  }
  return { penetrated, final: state.squads.slice(0, 4).map((s, i) => ({ d: Math.hypot(s.x - goals[i].x, s.z - goals[i].z), x: s.x, z: s.z })) };
 })()`));
 assert.equal(gateRes.penetrated, false, 'Multi-army gate traversal must never penetrate solid gate jambs');
 for (const f of gateRes.final) {
  assert.ok(f.d < 0.35, `Squad failed to clear gate corridor without deadlock (dist=${f.d.toFixed(2)} at ${f.x.toFixed(2)},${f.z.toFixed(2)})`);
 }
});

test('ENV-INT-01-P01: Solo Act I round-trip (Beachhead -> Wilderness A/B -> Beachhead) verifies persistence, return staging, and zero map-cache leakage', () => {
 for (const branch of ['wilderness_a', 'wilderness_b']) {
  const h = createCampaignHarness();
  assert.equal(h.run('startAct1CampaignDraft([0])'), true);
  h.run('draftPick(0, "hero");');

  // Move to Landing Camp (6, 10) -> unlock shop & recruit a Regiment (verifying Alpha & Bravo clear dry land!)
  h.run('act1Campaign.walletByOwner[0] = 50; campaignSyncSharedWalletsToNode(); state.squads[0].x = 6; state.squads[0].z = 10; updateAct1Campaign(0.1);');
  const rec = h.plain(h.run('campaignRecruit(0, "regiment:vanguard")'));
  assert.equal(rec.ok, true);
  assert.equal(rec.squadIds.length, 2, 'Regiment recruitment spawns Alpha + Bravo');
  for (const sid of rec.squadIds) {
   assert.equal(h.run(`(() => { const u = squadById(${sid}); return !blocked(Math.round(u.x), Math.round(u.z)) && !activeEnvFootprints.hit(u.x, u.z, u.x, u.z, 0.44); })()`), true);
  }

  // Clear & capture bh-ridge (21, 10) + wound optional bh-cache defender
  h.run(`
   for (const e of state.enemies.filter(e => e.pcObjectiveId === 'bh-ridge')) hurt(e, 9999);
   state.squads[0].x = 21; state.squads[0].z = 10; state.squads[0].lastCombatAt = -999;
   for (let i = 0; i < 400; i++) {
    updatePointControl(0.05);
    updateAct1Campaign(0.05);
    if (act1Campaign.routeSelection) break;
   }
  `);
  assert.ok(h.run('!!act1Campaign.routeSelection'), 'Securing bh-ridge opens route selection');
  assert.equal(h.run(`submitCampaignRouteVote(0, '${branch}')`).ok, true);
  assert.equal(h.run(`act1Campaign.unlockedNodes.includes('${branch}')`), true);

  // Travel from Beachhead east extraction (35, 11) to chosen Wilderness branch
  h.run(`
   const ex = ACT1_NODE_SPECS.beachhead.extractions.find(e => e.id === 'bh-east-extract');
   for (const s of state.squads) { s.x = ex.x; s.z = ex.z; s.lastCombatAt = -999; }
   const tr = travelCampaignParty(0, '${branch}');
   if (!tr.ok) throw Error('Forward travel failed: ' + JSON.stringify(tr));
  `);
  assert.equal(h.run('act1Campaign.activeNodeId'), branch);
  assert.equal(h.run('activeMapId'), branch === 'wilderness_a' ? 'act1-wilderness-a-w01-55x25' : 'act1-wilderness-b-w02-55x25');
  assert.equal(h.run('activeEnvFootprints !== BUILT_BEACHHEAD_ENV.envFootprints'), true, 'Beachhead static footprints MUST NOT leak into Wilderness');
  assert.equal(h.run('activeEnvData.id'), branch === 'wilderness_a' ? 'wilderness-w01-env-v01' : 'wilderness-w02-env-v01');

  // Backtrack from Wilderness west extraction to Beachhead
  h.run(`
   const wex = ACT1_NODE_SPECS['${branch}'].extractions.find(e => e.kind === 'return');
   for (const s of state.squads) { s.x = wex.x; s.z = wex.z; s.lastCombatAt = -999; }
   act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
   const back = travelCampaignParty(0, 'beachhead');
   if (!back.ok) throw Error('Return travel failed: ' + JSON.stringify(back));
  `);
  assert.equal(h.run('act1Campaign.activeNodeId'), 'beachhead');
  assert.equal(h.run('activeMapId'), 'act1-beachhead-41x21');
  assert.ok(h.run('!!activeEnvFootprints'), 'Beachhead static footprints must reinstall on return');
  assert.equal(h.run('state.pointControl.objectives.find(o => o.id === "bh-ridge").completed'), true, 'Completed mandatory objective must persist');
  // Return arrivals must stage around (32, 11), NOT inside the first 10% strip and NOT inside inner extraction ring!
  const returned = h.plain(h.run('state.squads.map(s => ({ x: s.x, z: s.z }))'));
  for (const p of returned) {
   assert.ok(p.x > 25, `Return arrival should be at forward staging (~32,11), got (${p.x},${p.z})`);
   assert.ok(Math.hypot(p.x - 35, p.z - 11) > 2.2, 'Return arrival must stay outside inner extraction radius');
  }

  // Cleanup restores Outpost 07 cleanly with zero stale Beachhead collision
  h.run('reset();');
  assert.equal(h.run('activeMapId'), 'outpost-07');
  assert.equal(h.run('activeEnvFootprints'), null);
  assert.equal(h.run('activeEnvData'), null);
  assert.equal(h.run('obstacles === OUTPOST_07_OBSTACLES'), true);
 }
});

test('ENV-INT-01-P01: Bidirectional CAMPAIGN_PROG_VERSION = 4 compatibility guard & 4P max-capacity (32 detachments) rally/return/reconnect', () => {
 // 1. Host v4 rejects old v3/v2/v1/legacy guests AND mismatched v5 guests
 const host = createCampaignHarness({ withNetwork: true });
 assert.equal(host.run('PROTOCOL'), 438);
 assert.equal(host.run('CAMPAIGN_ROUTE_VERSION'), 1);
 assert.equal(host.run('CAMPAIGN_PROG_VERSION'), 4);
 host.run('net.mode="host"; net.localPeer="host-peer"; net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:CAMPAIGN_PROG_VERSION}]; state.phase="lobby";');

 // Legacy / v3 C02 guest CAN still join lobby for Legacy Outpost 07
 host.run('registerHostPeer("v3-peer", { protocol: PROTOCOL, name: "V3Guest", campaignRouteVersion: 1, campaignProgVersion: 3 });');
 assert.ok(host.sent.some((m) => m.key === 'welcome' && m.target === 'v3-peer'));
 // Host blocks starting BOTH normal and direct Act I Campaign while v3 guest is in lobby
 assert.equal(host.run('startOnlineCampaignNormal()'), false);
 assert.equal(host.run('startOnlineCampaign()'), false);

 // During active Campaign, Host immediately rejects v3 and v5 peers on hello before welcome
 host.sent.length = 0;
 host.run('net.members=[{slot:0,name:"Host",peerId:"host-peer",campaignProgVersion:CAMPAIGN_PROG_VERSION}]; net.peers.clear();');
 assert.equal(host.run('startAct1CampaignDraft([0], { allowHost: true })'), true);
 host.run('registerHostPeer("v3-mid", { protocol: PROTOCOL, name: "V3Mid", campaignRouteVersion: 1, campaignProgVersion: 3 });');
 host.run('registerHostPeer("v5-mid", { protocol: PROTOCOL, name: "V5Mid", campaignRouteVersion: 1, campaignProgVersion: 5 });');
 assert.ok(host.sent.some((m) => m.key === 'reject' && m.target === 'v3-mid' && m.data.reason.includes('ENV-INT-01-P03')));
 assert.ok(host.sent.some((m) => m.key === 'reject' && m.target === 'v5-mid' && m.data.reason.includes('ENV-INT-01-P03')));

 // 2. Guest v4 rejects v3 C02 Host Campaign snapshot BEFORE entering Campaign gameplay
 const guest = createCampaignHarness({ withNetwork: true });
 guest.run('net.mode="guest"; net.hostPeer="old-host"; net.slot=1; net.campaignProgVersion=3; state.phase="lobby";');
 guest.run(`useGuestState({
  wireVersion: 10, phase: 'combat', players: [0, 1], squads: [], enemies: [],
  campaign: { actId: 'act-1', expeditionId: 'exp-old', nodeId: 'beachhead', mapId: 'act1-beachhead-41x21', activationSeq: 1, progVersion: 3, routeVersion: 1 }
 });`);
 assert.equal(guest.run('net.mode'), 'solo', 'Guest v4 must disconnect cleanly on v3 Campaign snapshot');
 assert.equal(guest.run('isAct1CampaignActive()'), false, 'Guest v4 must never enter Campaign gameplay from v3 host');
 assert.ok(String(guest.els.get('netStatus')?.textContent || '').includes('ENV-INT-01-P03'));

 // 3. Same-version v3 4P max-capacity (4 owners * 4 Regiments = 32 detachment bodies!) extraction rally, return staging & reconnect
 const coop = createCampaignHarness();
 assert.equal(coop.run('startAct1CampaignDraft([0, 1, 2, 3])'), true);
 for (let o = 0; o < 4; o++) coop.run(`draftPick(${o}, 'regiment');`);
 coop.run(`
  for (let o = 0; o < 4; o++) {
   act1Campaign.walletByOwner[o] = 200;
   const first = state.squads.find(s => s.owner === o);
   first.x = 6; first.z = 10; first.lastCombatAt = -999;
  }
  campaignSyncSharedWalletsToNode();
  for (let o = 0; o < 4; o++) {
   for (let k = 0; k < 3; k++) {
    const r = campaignRecruit(o, 'regiment:vanguard');
    if (!r.ok) throw Error('Recruit failed for owner ' + o + ': ' + JSON.stringify(r));
   }
  }
 `);
 assert.equal(coop.run('state.squads.filter(s => !s.retired).length'), 32, '4P max capacity = 32 independent detachment bodies');

 // Capture ridge, unlock wilderness_a, rally all 32 bodies around east extraction (35, 11)
 coop.run(`
  for (const e of state.enemies.filter(e => e.pcObjectiveId === 'bh-ridge')) hurt(e, 9999);
  state.squads[0].x = 21; state.squads[0].z = 10;
  for (let i = 0; i < 400; i++) { updatePointControl(0.05); updateAct1Campaign(0.05); if (act1Campaign.routeSelection) break; }
  for (let o = 0; o < 4; o++) submitCampaignRouteVote(o, 'wilderness_a');
  const ex = ACT1_NODE_SPECS.beachhead.extractions.find(e => e.id === 'bh-east-extract');
  const occupied = [];
  for (const s of state.squads) {
   const pt = findCampaignArrivalSpot(ex, occupied.length, occupied);
   occupied.push(pt);
   s.x = pt.x; s.z = pt.z; s.lastCombatAt = -999;
  }
 `);
 const exStatus = coop.plain(coop.run('evaluateExtractionStatus(0)'));
 assert.equal(exStatus.ready, true, `4P 32-body rally at (35,11) must be ready: ${JSON.stringify(exStatus)}`);
 assert.equal(coop.run('travelCampaignParty(0, "wilderness_a").ok'), true);
 // Return all 32 bodies simultaneously to Beachhead return staging (32, 11)
 coop.run(`
  const wex = ACT1_NODE_SPECS.wilderness_a.extractions.find(e => e.kind === 'return');
  for (const s of state.squads) { s.x = wex.x; s.z = wex.z; s.lastCombatAt = -999; }
  act1Campaign.arrivalGuard = null; act1Campaign.arrivalGuardByOwner = {};
 `);
 assert.equal(coop.run('travelCampaignParty(0, "beachhead").ok'), true);
 const ret32 = coop.plain(coop.run('state.squads.map(s => ({ x: s.x, z: s.z }))'));
 assert.equal(ret32.length, 32);
 for (const p of ret32) {
  assert.equal(coop.run(`blocked(${Math.round(p.x)}, ${Math.round(p.z)})`), false);
  assert.equal(coop.run(`activeEnvFootprints.hit(${p.x}, ${p.z}, ${p.x}, ${p.z}, 0.44)`), null);
 }
 // Disconnect & reconnect owner 2 (8 bodies) -> redeploys safely at starting flag (6, 10)
 assert.equal(coop.run('onCampaignPeerDisconnected(2).ok'), true);
 const reconn = coop.plain(coop.run('onCampaignPeerReconnected(2)'));
 assert.equal(reconn.ok, true);
 assert.equal(reconn.squadIds.length, 8);
 for (const sid of reconn.squadIds) {
  const ok = coop.run(`(() => { const u = squadById(${sid}); return !blocked(Math.round(u.x), Math.round(u.z)) && !activeEnvFootprints.hit(u.x, u.z, u.x, u.z, 0.44) && Math.hypot(u.x - 6, u.z - 10) <= 5.5; })()`);
  assert.equal(ok, true, `Reconnected squad ${sid} must land on clear dry land near starting flag (6, 10)`);
 }
});
