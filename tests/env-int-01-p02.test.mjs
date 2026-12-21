import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createP02Harness() {
 const noop = () => {};
 const makeEl = () => ({
  hidden: true, disabled: false, textContent: '', innerHTML: '', value: '', dataset: {},
  style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  replaceChildren: noop, appendChild: noop, append: noop, setAttribute: noop, removeAttribute: noop,
  querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, removeEventListener: noop
 });
 const els = new Map();
 const $ = (id) => { if (!els.has(id)) els.set(id, makeEl()); return els.get(id); };

 // Minimal Three.js stub for pure-Node inspection of Part 04 presentation helpers (no WebGL required)
 class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vec3(this.x, this.y, this.z); }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
  project() { return this; }
 }
 class Col {
  constructor() { this.r = 1; this.g = 1; this.b = 1; }
  set() { return this; }
  toArray() { return [this.r, this.g, this.b]; }
 }
 const THREE = {
  Vector3: Vec3,
  Color: Col,
  Matrix4: class { makeScale() { return this; } setPosition() { return this; } },
  Quaternion: class { setFromAxisAngle() { return this; } },
  Raycaster: class { setFromCamera() {} intersectObject() { return []; } },
  BufferGeometry: class {
   constructor() { this.attributes = {}; }
   setAttribute(k, v) { this.attributes[k] = v; }
   setIndex() {}
   computeVertexNormals() {}
   computeBoundingSphere() {}
   dispose() {}
  },
  BufferAttribute: class { constructor(a) { this.array = a; this.count = a.length / 3; } },
  Float32BufferAttribute: class { constructor(a) { this.array = a; this.count = a.length / 3; } },
  DoubleSide: 2, DynamicDrawUsage: 35048, SRGBColorSpace: 'srgb'
 };

 const ctx = vm.createContext({
  console, Math, Object, Array, Set, Map, WeakMap, WeakSet,
  Uint8Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, structuredClone,
  performance: { now: () => Date.now() },
  THREE,
  window: { VEILWARDS_BUILD_MODE: 'solo', devicePixelRatio: 1 },
  document: {
   hidden: false,
   getElementById: $,
   createElement: () => makeEl(),
   querySelectorAll: () => [],
   addEventListener: noop
  },
  $,
  BUILD_MODE: 'solo',
  BENCHMARK_BUILD: { commit: 'p02-test', dirty: false, buildId: 'ENV-INT-01-P02-C01' },
  toastEl: makeEl(),
  fxCtx: null,
  playableView: { left: 0, top: 0, w: 1280, h: 720 },
  scene: { background: { _hex: '#273847', set(v) { this._hex = v; } }, add: noop, remove: noop, children: [] },
  sun: { position: { x: 9, y: 15, z: -10, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, shadow: { camera: { left: -17.5, right: 17.5, top: 17.5, bottom: -17.5, far: 65, updateProjectionMatrix: noop } } },
  camera: { position: new Vec3(0, 12, 12), getWorldDirection: (v) => v.set(0, -0.7, -0.7), lookAt: noop, updateProjectionMatrix: noop, updateMatrixWorld: noop },
  shadowsEnabled: true,
  renderResolutionPreference: 'auto',
  activeRenderResolution: () => ctx.renderResolutionPreference,
  benchmarkRun: null,
  heroFocusSessions: new Map(),
  selectedSquadIds: new Set(),
  cameraRig: { x: 0, z: 0, yaw: 0, pitch: 0.78, span: 18 },
  cameraFollow: { active: false },
  cameraCenter: { target: null },
  colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
  ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
  clearViewerControls: noop, reconcileViewerControls: noop, clearWalkingVisuals: noop,
  resetArmyStatusBookkeeping: noop, resetBackgroundPerformanceStats: noop, resetCameraView: noop,
  makeCards: noop, syncHUD: noop, renderFlow: noop, stopViewerFocus: noop,
  syncBackgroundSimulationScheduler: noop, updateCameraPose: noop, centerCameraOnTile: noop,
  cancelCameraCenter: noop, stopCameraFollow: noop, replaceViewerSelection: noop, setSelected: noop,
  lobbyButtons: noop, netLabel: noop, presentGuestAuthority: noop, clearDesktopCameraKeys: noop,
  cancelSessionInput: noop, closeVisualShowcase: noop, stopCombatRecording: noop, cleanupMovementLab: noop,
  createRun: (owners) => ({ id: 1, owners: [...owners], encounterIndex: 0 }),
  currentEncounter: () => ({ threat: 1 }),
  p2pSend: () => true, leaveLocal: noop,
  stopFailedFrame: (_c, _a, e) => { throw e; },
  cube: { geometry: {} }, ball: {}, cone: {}, plumbob: {}, shadowDisk: {}, shadowStrip: {}, slashArc: {},
  shadowInk: {}, crystalGlow: null, draw: noop, paintedBlockMaterial: () => ({}), mesh: () => ({}),
  TERRAIN_SHADOW_CASTER_HEIGHT: 3, GROUND_TILE_COLORS: ['#93a476', '#8b9d6e'],
  activeTerrainMode: () => 'batched',
  formationLayout: () => ({ soldiers: [[0, 0]], hero: [0, 0] }),
  formationMemberOffset: () => ({ x: 0, z: 0 }),
  stanceLocalOffset: () => [0, 0], turnHopHeight: () => 0,
  usesOccupationAnimation: () => false, usesContinuousAnimation: () => false,
  usesMovementContinuityAnimation: () => false, usesUnifiedFormationAnimation: () => false,
  usesBattlefieldReadabilityAnimation: () => false,
  individualVisuals: new Map(), individualSoldierPose: () => null, individualSlots: () => [0],
  phase2RegimentHasBackup: () => false, otherAllyColor: () => null, owns: () => true,
  isSquadSelected: () => false, walkingVisual: () => ({ moving: false, phase: 0 }),
  lungeWave: () => 0, localOff: () => ({ x: 0, z: 0 }), soldier: noop, drawIndependentBanner: noop,
  finishBannerFrame: noop, finishDraw: () => 0, syncBattlefieldGroundRings: noop,
  GROUND_RING_BASE_Y: 0.04, groundRingRenderer: null,
  UNIT_RING_32_COS: [], UNIT_RING_32_SIN: [], DEST_RING_28_COS: [], DEST_RING_28_SIN: [],
  DEFENSIVE_CIRCLE_SAMPLES: [], WALK_VISUAL_CACHES: [], walkVisualFrame: 0,
  bannerUploads: 0, bannerCpuMs: 0, SKILL_RIPPLE_START: 0.2, SKILL_FLASH_DURATION: 0.1
 });

 // Load core + rendering adapter + Campaign parts
 for (const part of [
  '02_terrain_state_draft_and_shop.part',
  '03_pathfinding_ai_and_combat.part',
  '03a_combat_effects_and_upgrade_registry.part',
  '03b_hero_focus.part',
  '04_world_camera_and_rendering.part',
  '07a_point_control_objectives.part',
  '07g_act1_campaign.part'
 ]) {
  vm.runInContext(readPart(part), ctx, { filename: part });
 }
 vm.runInContext('state = makeState();', ctx);
 return {
  ctx,
  run: (code) => vm.runInContext(code, ctx),
  plain: (v) => JSON.parse(JSON.stringify(v))
 };
}

test('ENV-INT-01-P02: Frozen P01 authority & compatibility contract preserved bit-for-bit, and packed nature manifest verified', () => {
 // 1. Verify all 15 Beachhead production nature GLBs match manifest SHA-256 and exclude non-production lab tiers
 const natDir = join(ROOT, 'src', 'env', 'beachhead', 'nature');
 const manifest = JSON.parse(readFileSync(join(natDir, 'manifest.json'), 'utf8'));
 assert.deepEqual(Object.keys(manifest.variants).sort(), ['bush', 'grove', 'rock0', 'rock1', 'rock2']);
 for (const [name, tiers] of Object.entries(manifest.variants)) {
  assert.deepEqual(Object.keys(tiers).sort(), ['high', 'low', 'medium'], `${name} must ship production tiers only (no reference)`);
  for (const [tier, meta] of Object.entries(tiers)) {
   const raw = readFileSync(join(natDir, meta.file));
   const sha = crypto.createHash('sha256').update(raw).digest('hex');
   assert.equal(sha, meta.sha256, `SHA-256 mismatch for ${meta.file}`);
   assert.ok(meta.triangles > 0 && meta.triangles <= 1300, `Unexpected triangle count for ${name}/${tier}: ${meta.triangles}`);
  }
 }

 // 2. Authoritative Beachhead layout, validator metrics, and P03 compatibility constants
 const h = createP02Harness();
 assert.equal(h.run('CAMPAIGN_PROG_VERSION'), 4, 'P03 bumps CAMPAIGN_PROG_VERSION to 4 for remaining Act I maps');
 assert.equal(h.run('CAMPAIGN_ROUTE_VERSION'), 1);
 const report = h.plain(h.run('validateAuthoredBattlefieldLayout(AUTHORED_BEACHHEAD_LAYOUT, { builtEnv: BUILT_BEACHHEAD_ENV })'));
 assert.equal(report.ok, true);
 assert.equal(report.blocking.length, 0);
 assert.deepEqual(report.metrics.dimensions, { w: 41, h: 21 });
 assert.equal(report.metrics.cliffCount, 77);
 assert.equal(report.metrics.waterCount, 0);
 assert.equal(report.metrics.archBoxCount, 21);
 assert.equal(report.metrics.trunkCount, 13);
 assert.equal(report.metrics.boulderCount, 3);
 assert.equal(report.metrics.pocketCount, 1);
 assert.equal(report.metrics.connectedOpenCount, 764);
});

test('ENV-INT-01-P02: Continuous viewer-local visibleHeight matches P05 slopes on Beachhead while keeping authoritative terrain() and legacy Outpost 07 untouched', () => {
 const h = createP02Harness();
 // Outpost 07 (default): presentation inactive, visibleHeight === terrain
 assert.equal(h.run('isEnvPresentationActive()'), false);
 for (const [x, z] of [[2, 5], [9.4, 6.2], [15, 10]]) {
  assert.equal(h.run(`visibleHeight(${x}, ${z})`), h.run(`terrain(${x}, ${z})`));
 }

 // Enter Beachhead
 assert.equal(h.run('startAct1CampaignDraft([0])'), true);
 h.run('draftPick(0, "regiment");');
 assert.equal(h.run('activeMapId'), 'act1-beachhead-41x21');
 assert.equal(h.run('isEnvPresentationActive()'), true);

 // On flat foreshore (x <= 5) and inland plateau (x >= 30), visibleHeight matches authoritative bench height
 assert.ok(Math.abs(h.run('visibleHeight(2, 10)') - 0) < 1e-6);
 assert.ok(Math.abs(h.run('visibleHeight(35, 11)') - 0.9) < 1e-6);
 // On continuous west & east slopes (x = 7.5 and x = 26.5), visibleHeight smoothly interpolates between integer tiles
 // while authoritative terrain() still uses discrete tile heights!
 const midSlopeVis = h.run('visibleHeight(26.5, 10)');
 const h26 = h.run('envBenchHeight(activeEnvData.rises, 26, 10)');
 const h27 = h.run('envBenchHeight(activeEnvData.rises, 27, 10)');
 assert.ok(Math.abs(midSlopeVis - (h26 + h27) / 2) < 1e-6, `Expected smooth midpoint ${(h26 + h27) / 2}, got ${midSlopeVis}`);
 // Authoritative terrain() at integer tile centers remains unchanged
 assert.ok(Math.abs(h.run('terrain(26, 10)') - h26) < 1e-6);
 assert.ok(Math.abs(h.run('terrain(27, 10)') - h27) < 1e-6);

 // Travel to Wilderness A -> switches cleanly to Wilderness A W01 presentation (distinct envData, no coastal surf)
 h.run(`
  act1Campaign.unlockedNodes.push('wilderness_a');
  for (const s of state.squads) { s.x = 35; s.z = 11; s.lastCombatAt = -999; }
  const r = travelCampaignParty(0, 'wilderness_a');
  if (!r.ok) throw Error('Travel failed: ' + JSON.stringify(r));
 `);
 assert.equal(h.run('activeMapId'), 'act1-wilderness-a-w01-55x25');
 assert.equal(h.run('isEnvPresentationActive()'), true);
 assert.equal(h.run('activeEnvData.id'), 'wilderness-w01-env-v01');
 assert.equal(h.run('activeEnvData.coastalWaterBand'), null);
 // Leaving Campaign back to Outpost 07 disables ENV presentation cleanly
 h.run('cleanupAct1Campaign();');
 assert.equal(h.run('activeMapId'), 'outpost-07');
 assert.equal(h.run('isEnvPresentationActive()'), false);
 assert.equal(h.run('visibleHeight(9.4, 6.2)'), h.run('terrain(9.4, 6.2)'));
});

test('ENV-INT-01-P02: 1:1 visual-to-authoritative alignment for architecture kit parts, solid trunks/boulders, envSupportedRoot clipping, LOD tiers, and opt-in debug overlay', () => {
 const h = createP02Harness();
 assert.equal(h.run('startAct1CampaignDraft([0])'), true);
 h.run('draftPick(0, "regiment");');

 // 1. Every composed part across all 8 Beachhead sites exists in envFieldKit().catalog across low/medium/high
 const archCheck = h.plain(h.run(`(() => {
  const kit = envFieldKit();
  let totalParts = 0;
  const missing = [];
  for (const s of activeEnvData.sites) {
   const parts = envComposeArchitecture(s);
   for (const r of parts) {
    totalParts++;
    const def = kit.catalog[r.id];
    if (!def || !def.tiers.low || !def.tiers.medium || !def.tiers.high) missing.push(r.id);
   }
  }
  return { siteCount: activeEnvData.sites.length, totalParts, missing };
 })()`));
 assert.equal(archCheck.siteCount, 8);
 assert.equal(archCheck.totalParts, 77, 'Beachhead architecture must compose exact 77 modular parts');
 assert.deepEqual(archCheck.missing, []);

 // 2. Every solid tree trunk (13) and solid boulder (3) in P01 activeEnvFootprints.plants maps 1:1 to rendered nature survey
 const natAlign = h.plain(h.run(`(() => {
  const res = envArchReservations(activeEnvData.sites, { x: MAP_CENTER.x, z: (H - 1) / 2 });
  const overlaps = (px, pz, p) => {
   const radius = p.s * (p.key === 'tree' ? .49 : p.key === 'bush' ? .22 : .36);
   const X = px - MAP_CENTER.x, Z = pz - (H - 1) / 2;
   return res.some(b => X >= b.minX - radius && X <= b.maxX + radius && Z >= b.minZ - radius && Z <= b.maxZ + radius);
  };
  const rendered = activeEnvData.surveyedPlants.filter(p => !overlaps(p.wx, p.wz, p));
  const byId = new Map(rendered.map(p => [p.propId, p]));
  let maxDelta = 0, missing = 0;
  for (const solid of activeEnvFootprints.plants) {
   const vis = byId.get(solid.propId);
   if (!vis) { missing++; continue; }
   maxDelta = Math.max(maxDelta, Math.hypot(vis.wx - solid.x, vis.wz - solid.z), Math.abs(vis.s - solid.s));
  }
  return { totalRendered: rendered.length, solidCount: activeEnvFootprints.plants.length, missing, maxDelta };
 })()`));
 assert.equal(natAlign.solidCount, 16);
 assert.equal(natAlign.missing, 0, 'Every P01 solid trunk & boulder must have a visible matching nature instance');
 assert.ok(natAlign.maxDelta < 1e-9, `Solid vs visual prop drift detected: ${natAlign.maxDelta}`);
 assert.equal(natAlign.totalRendered, 148, 'Total P05 Beachhead nature instances must match exact 148');

 // 3. envSupportedRoot clips visual soldier roots against gate jamb without mutating authoritative unit coords
 const clipCheck = h.plain(h.run(`(() => {
  const u = { x: 36, z: 10 };
  const clipped = envSupportedRoot(u, 37, 10);
  return { uAfter: { x: u.x, z: u.z }, clipped, hits: !!activeEnvFootprints.hit(u.x, u.z, clipped.x, clipped.z) };
 })()`));
 assert.deepEqual(clipCheck.uAfter, { x: 36, z: 10 }, 'envSupportedRoot must never mutate authoritative position');
 assert.equal(clipCheck.hits, false, 'Clipped visual root must stay clear of solid architectural wall');
 assert.ok(clipCheck.clipped.x < 37, 'Visual root extending into solid north gate jamb must be pulled back');

 // 4. LOD mapping covers low/medium/high without hiding solid obstacles, and envDebugOverlay is OFF by default
 assert.equal(h.run('envDebugOverlay'), false, 'P02 debug overlay must be OFF by default');
 h.run('setEnvDebugOverlay(true);');
 assert.equal(h.run('envDebugOverlay'), true);
 h.run('setEnvDebugOverlay(false);');
 h.ctx.renderResolutionPreference = 'performance';
 assert.equal(h.run('envPresentationLodTier()'), 'low');
 h.ctx.renderResolutionPreference = 'auto';
 assert.equal(h.run('envPresentationLodTier()'), 'medium');
 h.ctx.renderResolutionPreference = 'high';
 assert.equal(h.run('envPresentationLodTier()'), 'high');
});
