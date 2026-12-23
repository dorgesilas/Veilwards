import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createPropHarness({ renderResolution = 'auto', withThreeStub = false } = {}) {
 const noop = () => {};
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
 let currentRes = renderResolution;
 let fakeNow = 1000;
 const camDir = { x: -0.6, y: -0.5, z: -0.6 };

 let THREE = undefined;
 let scene = undefined;
 if (withThreeStub) {
  class Vector3 {
   constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
   set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
   setScalar(s) { this.x = s; this.y = s; this.z = s; return this; }
   negate() { this.x = -this.x; this.y = -this.y; this.z = -this.z; return this; }
   normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
  }
  class Quaternion {
   constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
   setFromAxisAngle(axis, angle) {
    const half = angle / 2, s = Math.sin(half);
    this.x = axis.x * s; this.y = axis.y * s; this.z = axis.z * s; this.w = Math.cos(half);
    return this;
   }
  }
  class Matrix4 {
   constructor() { this.elements = new Float32Array(16); this.elements[0] = this.elements[5] = this.elements[10] = this.elements[15] = 1; }
   makeScale(x, y, z) { this.elements.fill(0); this.elements[0] = x; this.elements[5] = y; this.elements[10] = z; this.elements[15] = 1; return this; }
   makeTranslation(x, y, z) { this.makeScale(1, 1, 1); this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
   makeRotationY(theta) {
    this.makeScale(1, 1, 1);
    const c = Math.cos(theta), s = Math.sin(theta);
    this.elements[0] = c; this.elements[8] = s; this.elements[2] = -s; this.elements[10] = c;
    return this;
   }
   scale(v) {
    const e = this.elements;
    e[0] *= v.x; e[1] *= v.x; e[2] *= v.x;
    e[4] *= v.y; e[5] *= v.y; e[6] *= v.y;
    e[8] *= v.z; e[9] *= v.z; e[10] *= v.z;
    return this;
   }
   setPosition(x, y, z) { this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
   compose(p, q, s) { this.makeScale(s.x, s.y, s.z); this.setPosition(p.x, p.y, p.z); return this; }
  }
  class Color {
   constructor(hex = '#ffffff') { this.r = 1; this.g = 1; this.b = 1; this.set(hex); }
   set(hex) {
    const h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 6) {
     this.r = parseInt(h.slice(0, 2), 16) / 255;
     this.g = parseInt(h.slice(2, 4), 16) / 255;
     this.b = parseInt(h.slice(4, 6), 16) / 255;
    }
    return this;
   }
   setScalar(s) { this.r = s; this.g = s; this.b = s; return this; }
   fromArray(a) { this.r = a[0]; this.g = a[1]; this.b = a[2]; return this; }
   multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
   toArray() { return [this.r, this.g, this.b]; }
  }
  class BufferAttribute {
   constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.count = array.length / itemSize; this.needsUpdate = false; }
   setUsage() { return this; }
   setXYZ(i, x, y, z) { this.array[i * 3] = x; this.array[i * 3 + 1] = y; this.array[i * 3 + 2] = z; }
  }
  class Float32BufferAttribute extends BufferAttribute {
   constructor(arr, itemSize) { super(arr instanceof Float32Array ? arr : new Float32Array(arr), itemSize); }
  }
  class InstancedBufferAttribute extends BufferAttribute {}
  class BufferGeometry {
   constructor() { this.attributes = {}; this.index = null; this.disposed = false; }
   setAttribute(k, v) { this.attributes[k] = v; }
   getAttribute(k) { return this.attributes[k]; }
   setIndex(idx) { this.index = idx; }
   computeVertexNormals() {
    const p = this.attributes.position;
    if (p) this.attributes.normal = new Float32BufferAttribute(new Float32Array(p.array.length), 3);
   }
   computeBoundingSphere() {}
   dispose() { this.disposed = true; }
  }
  class IcosahedronGeometry extends BufferGeometry {
   constructor() {
    super();
    this.setAttribute('position', new Float32BufferAttribute(new Float32Array(60 * 3), 3));
    this.computeVertexNormals();
   }
  }
  class MeshBasicMaterial { constructor(o = {}) { Object.assign(this, o); this.disposed = false; } dispose() { this.disposed = true; } }
  class MeshLambertMaterial { constructor(o = {}) { Object.assign(this, o); this.disposed = false; } dispose() { this.disposed = true; } }
  class InstancedMesh {
   constructor(geometry, material, capacity) {
    this.geometry = geometry; this.material = material; this.isInstancedMesh = true;
    this.instanceMatrix = new BufferAttribute(new Float32Array(capacity * 16), 16);
    this.instanceColor = null; this.count = 0; this.visible = true; this.disposed = false;
   }
   setMatrixAt(i, m) { this.instanceMatrix.array.set(m.elements, i * 16); }
   setColorAt(i, c) {
    if (!this.instanceColor) this.instanceColor = new InstancedBufferAttribute(new Float32Array((this.instanceMatrix.count) * 3), 3);
    this.instanceColor.setXYZ(i, c.r, c.g, c.b);
   }
   dispose() { this.disposed = true; }
  }
  class Group {
   constructor() { this.children = []; this.visible = true; }
   add(...xs) { this.children.push(...xs); }
   remove(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); }
   traverse(fn) { fn(this); for (const c of this.children) if (c.traverse) c.traverse(fn); else fn(c); }
  }
  THREE = {
   Vector3, Quaternion, Matrix4, Color, BufferAttribute, Float32BufferAttribute, InstancedBufferAttribute,
   BufferGeometry, IcosahedronGeometry, MeshBasicMaterial, MeshLambertMaterial, InstancedMesh, Group,
   DoubleSide: 2, DynamicDrawUsage: 35048
  };
  scene = { children: [], add(...xs) { this.children.push(...xs); }, remove(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); } };
 }

 const ctx = vm.createContext({
  console, Math, Object, Array, Set, Map, Uint8Array, Uint16Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, RegExp, URL, URLSearchParams,
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  performance: { now: () => fakeNow },
  THREE, scene,
  camera: { top: 5.8, bottom: -5.8, zoom: 1, getWorldDirection(v) { v.set(camDir.x, camDir.y, camDir.z); return v; } },
  cameraRig: { x: 0, z: 0, yaw: Math.atan2(16, 20), span: 16.6 },
  cameraFollow: { active: false },
  playableView: { left: 0, top: 0, w: 1280, h: 720 },
  window: { VEILWARDS_BUILD_MODE: 'solo', localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop },
  document: { hidden: false, getElementById: $, createElement: () => makeEl('anon'), querySelectorAll: () => [], querySelector: () => null, addEventListener: noop },
  location: { href: 'http://localhost/', search: '' },
  $, BUILD_MODE: 'solo', toastEl: makeEl('toast'),
  selectedSquadIds: new Set(), heroFocusSessions: new Map(), individualVisuals: new Map(),
  usesOccupationAnimation: () => false, individualSoldierPose: () => null,
  formationLayout: () => ({ soldiers: [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]], hero: [0, 0] }),
  formationMemberOffset: (_s, off) => ({ x: off[0], z: off[1] }),
  turnHopHeight: () => 0, tileCompressionAt: () => 0,
  clearViewerControls: noop, reconcileViewerControls: noop, clearWalkingVisuals: noop,
  resetArmyStatusBookkeeping: noop, resetBackgroundPerformanceStats: noop, resetCameraView: noop,
  makeCards: noop, syncHUD: noop, syncHUDDialog: noop, renderFlow: noop, stopViewerFocus: noop,
  syncBackgroundSimulationScheduler: noop, updateCameraPose: noop, centerCameraOnTile: noop,
  cancelCameraCenter: noop, stopCameraFollow: noop, replaceViewerSelection: noop, setSelected: noop,
  cancelSessionInput: noop, disarmTacticalCommand: noop, clearAlliedPathPreviews: noop,
  focusBattlefieldCanvas: noop, lobbyButtons: noop, netLabel: noop, presentGuestAuthority: noop, notify: noop,
  applyStageMap: (mapId) => ctx.campaignApplyHeadlessMap(mapId),
  restoreDefaultStageMap: () => {
   vm.runInContext(`
    activeMapId = 'outpost-07'; W = 24; H = 20;
    MAP_CENTER = { x: 11.5, z: 9.5 }; CRYSTAL_TILE = { x: 1, z: 9 };
    obstacles = OUTPOST_07_OBSTACLES; heights = OUTPOST_07_HEIGHTS;
    activeEnvFootprints = null; activeEnvData = null; activeWaterCells = null; envFootprintVersion = 0;
   `, ctx);
  },
  p2pSend: noop, sendSnapshot: noop, cancelSnapshotTransfers: noop, publishSnapshot: noop,
  localMutationHandler: (_id, fn) => fn,
  shadowInk: {}, shadowsEnabled: true,
  activeRenderResolution: () => currentRes
 });

 const builtJs = readFileSync(join(ROOT, 'dist', 'game3d.mjs'), 'utf8');
 const start = builtJs.indexOf('const ENV_PROP_ASSETS=');
 const end = builtJs.indexOf(';\n', start);
 assert.ok(start > 0 && end > start, 'Expected packed ENV_PROP_ASSETS in dist/game3d.mjs');
 vm.runInContext(builtJs.slice(start, end + 2), ctx, { filename: 'ENV_PROP_ASSETS.js' });

 for (const p of [
  '02_terrain_state_draft_and_shop.part',
  '03_pathfinding_ai_and_combat.part',
  '03a_combat_effects_and_upgrade_registry.part',
  '03b_hero_focus.part',
  '04d_prop_landmarks.part',
  '07_run_controller_and_encounters.part',
  '07a_point_control_objectives.part',
  '07g_act1_campaign.part'
 ]) {
  vm.runInContext(readPart(p), ctx, { filename: p });
 }
 vm.runInContext(`
  function world(x, y, z) { return [x - MAP_CENTER.x, y, z - (H - 1) / 2]; }
  function project(x, y, z) { return { x: 640 + (x - MAP_CENTER.x) * 20, y: 360 + (z - (H - 1) / 2) * 20 - y * 10 }; }
 `, ctx);

 if (withThreeStub) {
  const part04 = readPart('04_world_camera_and_rendering.part');
  const ocStart = part04.indexOf('const OCCLUSION_ALPHA=');
  const ocEnd = part04.indexOf('// All object outlines and cast/received shadows now belong to Three.js.', ocStart);
  vm.runInContext(part04.slice(ocStart, ocEnd), ctx, { filename: '04_occlusion_env_slice.part' });
 }

 vm.runInContext('state = makeState();', ctx);
 return {
  ctx,
  setRes: (r) => { currentRes = r; },
  advanceNow: (ms) => { fakeNow += ms; },
  setCamDir: (x, y, z) => { camDir.x = x; camDir.y = y; camDir.z = z; },
  run: (code) => vm.runInContext(code, ctx),
  plain: (v) => JSON.parse(JSON.stringify(v))
 };
}

test('PROP-01-P02: donor asset integrity, veilwards.prop/1 schema, 49 SHA-256 GLBs, and no accidental lab merge', () => {
 assert.equal(existsSync(join(ROOT, 'src', 'experiments', 'props')), false, 'P01 experimental lab directory must NOT be merged');
 const manifestPath = join(ROOT, 'src', 'assets', 'props', 'manifest.json');
 const pigmentsPath = join(ROOT, 'src', 'assets', 'props', 'pigments.json');
 const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
 const pigments = JSON.parse(readFileSync(pigmentsPath, 'utf8'));

 assert.equal(manifest.schema, 'veilwards.prop/1');
 assert.equal(manifest.revision, 'PROP-01-P01-C01');
 assert.equal(manifest.donorCommit, 'b60927a819bae62305ddf08300c6322aa19845b5');
 assert.equal(manifest.units, 'tiles');
 assert.equal(manifest.ground, 'local minimum Y=0');
 assert.deepEqual(Object.keys(manifest.palettes), ['vale', 'slate', 'heath']);
 assert.equal(Object.keys(manifest.assets).length, 17);

 let glbCount = 0;
 for (const [id, asset] of Object.entries(manifest.assets)) {
  assert.equal(asset.id, id);
  for (const tier of ['low', 'medium', 'high']) {
   const gkey = asset.tiers[tier];
   assert.ok(gkey && asset.geometry[gkey], `Missing tier ${tier} for ${id}`);
  }
  for (const [gkey, gmeta] of Object.entries(asset.geometry)) {
   const raw = readFileSync(join(ROOT, 'src', 'assets', 'props', gmeta.file));
   const sha = crypto.createHash('sha256').update(raw).digest('hex');
   assert.equal(sha, gmeta.sha256, `SHA-256 mismatch for ${gmeta.file}`);
   assert.equal(raw.length, gmeta.bytes, `Byte size mismatch for ${gmeta.file}`);
   assert.ok(Math.abs(gmeta.bounds[0][1]) < 1e-5, `Expected ground seating minY=0 for ${gkey}`);
   assert.equal(pigments[gkey].ink.length, gmeta.triangles, `Pigment sidecar count mismatch for ${gkey}`);
   glbCount++;
  }
 }
 assert.equal(glbCount, 49);
});

test('PROP-01-P02: authored placement determinism, 4-node validator PASS, 5 approved compositions, and capture-flag exclusivity', () => {
 const host = createPropHarness({ renderResolution: 'high' });
 const guest = createPropHarness({ renderResolution: 'performance' });

 const hostVal = host.plain(host.run('validateAllAuthoredBattlefieldLayouts()'));
 const guestVal = guest.plain(guest.run('validateAllAuthoredBattlefieldLayouts()'));
 assert.equal(hostVal.ok, true, `Host validator failed: ${JSON.stringify(hostVal.blocking)}`);
 assert.equal(guestVal.ok, true, `Guest validator failed: ${JSON.stringify(guestVal.blocking)}`);
 assert.equal(hostVal.nodeCount, 4);

 const seenCompositions = new Set();
 const seenPropIds = new Set();

 for (const nodeId of ['beachhead', 'wilderness_a', 'wilderness_b', 'eastern_front']) {
  const hostData = host.plain(host.run(`(() => {
   const b = getBuiltAuthoredEnv('${nodeId}');
   return {
    props: b.envData.propPlacements,
    solidBoxes: b.envFootprints.props,
    nodes: [...b.envFootprints.nodes].sort(),
    edges: Array.from(b.envFootprints.edges),
    pockets: b.envFootprints.pockets
   };
  })()`));
  const guestData = guest.plain(guest.run(`(() => {
   const b = getBuiltAuthoredEnv('${nodeId}');
   return {
    props: b.envData.propPlacements,
    solidBoxes: b.envFootprints.props,
    nodes: [...b.envFootprints.nodes].sort(),
    edges: Array.from(b.envFootprints.edges),
    pockets: b.envFootprints.pockets
   };
  })()`));

  // Quality-independent collision & deterministic Host/Guest placement parity
  assert.deepEqual(hostData, guestData, `Host (high) vs Guest (performance) mismatch on ${nodeId}`);
  // PROP-01-P02-C01 trimmed purely decorative passable clutter (31-37 -> 21-24 per node) while keeping all 11 solid props identical.
  assert.ok(hostData.props.length >= 20 && hostData.props.length <= 45, `Expected restrained sparse count on ${nodeId}, got ${hostData.props.length}`);
  assert.ok(hostData.solidBoxes.length >= 2 && hostData.solidBoxes.length <= 4, `Expected 2-4 solid props on ${nodeId}, got ${hostData.solidBoxes.length}`);

  for (const p of hostData.props) {
   assert.equal(seenPropIds.has(p.id), false, `Duplicate prop ID ${p.id}`);
   seenPropIds.add(p.id);
   seenCompositions.add(p.composition);

   // Capture flag identity reserved strictly for capture-point landmarks
   if (p.assetId === 'capture-standard') {
    assert.equal(p.composition, 'capture-point', `Non-capture landmark ${p.landmarkId} must not use capture-standard`);
   }
   // Must-show invariant: all solid and functional landmarks always shown at low/performance tier
   if (p.passability === 'solid' || p.functional) {
    assert.equal(p.mustShow, true, `${p.id} must have mustShow=true`);
    assert.equal(p.minTier, 'low', `${p.id} must remain visible at low tier`);
   }
  }
 }

 for (const requiredComp of ['military-camp', 'medical-camp', 'capture-point', 'extraction-point', 'observation-post']) {
  assert.ok(seenCompositions.has(requiredComp), `Missing approved composition ${requiredComp}`);
 }
});

test('PROP-01-P02: quality-tier decorative thinning preserves mustShow landmarks, and friendly-only prop occlusion excludes enemy-only presence', () => {
 const h = createPropHarness({ renderResolution: 'high', withThreeStub: true });
 h.run(`
  startAct1Campaign({ players: [0], startingGold: 50 });
  state.phase = 'combat';
 `);
 const tierCheck = h.plain(h.run(`(() => {
  const b = getBuiltAuthoredEnv('beachhead');
  const spec = ENV_PRESENTATION_SPECS[b.envData.id];
  const root = new THREE.Group();
  const occluders = [];
  const p = envBuildPropPresentation(b.envData, spec, root, occluders, {
   lod: 'high', shadows: true,
   hiddenMatrix: new THREE.Matrix4().makeScale(0, 0, 0),
   transformBox: (mn, mx, m) => ({
    min: [mn[0] + m.elements[12], mn[1] + m.elements[13], mn[2] + m.elements[14]],
    max: [mx[0] + m.elements[12], mx[1] + m.elements[13], mx[2] + m.elements[14]]
   })
  });
  const highStats = p.stats();
  p.update('medium', true);
  const medStats = p.stats();
  p.update('low', true);
  const lowStats = p.stats();
  // Verify every mustShow prop is NOT hidden on low tier
  let mustShowHiddenOnLow = 0;
  for (const recs of p.propRecords.values()) {
   for (const rec of recs) {
    if (rec.placement.mustShow && rec.hiddenByTier) mustShowHiddenOnLow++;
   }
  }
  // Test friendly-only occlusion on prop occluders: place friendly squad directly behind Beachhead Military Camp tent (6.2, 12.2)
  const tentOcc = occluders.find(o => o.kind === 'prop' && o.asset === 'tent-large');
  const dir = [-0.6, -0.5, -0.6];
  // Friendly sample right at tent center - dir*1.5 -> ray toward camera passes through tent box
  const [tx, ty, tz] = [
   (tentOcc.min[0] + tentOcc.max[0]) / 2,
   (tentOcc.min[1] + tentOcc.max[1]) / 2,
   (tentOcc.min[2] + tentOcc.max[2]) / 2
  ];
  const friendlyHits = envPropOcclusionTargetsFor([[tx + 0.6, 0.4, tz + 0.6]], [-0.6, 0.5, -0.6], occluders, 12);
  // Enemy-only: remove all friendly squads, keep living enemies -> occlusionSamples MUST be empty
  for (const s of state.squads) s.alive = false;
  spawn({ kind: 'brute', side: 0, position: { x: 6, z: 12 } });
  const enemyOnlySamples = occlusionSamples();
  const enemyOnlyHits = envPropOcclusionTargetsFor(enemyOnlySamples, [-0.6, 0.5, -0.6], occluders, 12);
  p.dispose();
  return {
   highVisible: highStats.propVisible,
   medVisible: medStats.propVisible,
   lowVisible: lowStats.propVisible,
   highTris: highStats.propTris,
   lowTris: lowStats.propTris,
   mustShowHiddenOnLow,
   propOccluders: occluders.filter(o => o.kind === 'prop').length,
   friendlyHitTent: friendlyHits.has(tentOcc.id),
   enemyOnlySampleCount: enemyOnlySamples.length,
   enemyOnlyHitCount: enemyOnlyHits.size
  };
 })()`));

 assert.equal(tierCheck.mustShowHiddenOnLow, 0, 'No mustShow landmark may hide on low quality');
 assert.ok(tierCheck.lowVisible < tierCheck.highVisible, `Expected decorative thinning on low (${tierCheck.lowVisible} < ${tierCheck.highVisible})`);
 assert.ok(tierCheck.lowTris < tierCheck.highTris, `Expected triangle reduction on low (${tierCheck.lowTris} < ${tierCheck.highTris})`);
 assert.ok(tierCheck.propOccluders >= 6, 'Expected tall landmarks registered as friendly-only occluders');
 assert.equal(tierCheck.friendlyHitTent, true, 'Friendly figure behind command tent must trigger localized tent fade');
 assert.equal(tierCheck.enemyOnlySampleCount, 0, 'Enemy-only presence must produce 0 occlusion samples');
 assert.equal(tierCheck.enemyOnlyHitCount, 0, 'Enemy-only presence must never fade props');
});

test('PROP-01-P02: preserves official v4.49, protocol 438, wire 10, Campaign prog 4 / route 1, and active experimental build ID', () => {
 const buildPy = readFileSync(join(ROOT, 'build.py'), 'utf8');
 assert.match(buildPy, /BUILD_ID\s*=\s*"v4\.49"/);
 assert.match(buildPy, /EXPERIMENTAL_BUILD_ID\s*=\s*"PROP-01-P02-C02"/);
 const mp = readPart('06_multiplayer_transport_and_sync.part');
 assert.match(mp, /const PROTOCOL=438;/);
 assert.match(mp, /wireVersion:10|const WIRE_VERSION=10|v:10/);
 const camp = readPart('07g_act1_campaign.part');
 assert.match(camp, /const CAMPAIGN_PROG_VERSION=4;/);
 assert.match(camp, /const CAMPAIGN_ROUTE_VERSION=1;/);
});
