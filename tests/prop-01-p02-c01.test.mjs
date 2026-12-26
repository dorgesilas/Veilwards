import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createC01Harness({ renderResolution = 'high' } = {}) {
 const noop = () => {};
 const els = new Map();
 const canvasOps = [];
 let canvasCreations = 0;

 const make2dCtx = () => ({
  font: '',
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 1,
  lineCap: 'butt',
  lineJoin: 'miter',
  textAlign: 'left',
  textBaseline: 'alphabetic',
  globalAlpha: 1,
  save: noop,
  restore: noop,
  scale: noop,
  clearRect: noop,
  fillRect: noop,
  strokeRect: noop,
  setLineDash: noop,
  beginPath() { canvasOps.push({ op: 'beginPath' }); },
  moveTo(x, y) { canvasOps.push({ op: 'moveTo', x, y }); },
  lineTo(x, y) { canvasOps.push({ op: 'lineTo', x, y }); },
  roundRect(x, y, w, h, r) { canvasOps.push({ op: 'roundRect', x, y, w, h, r }); },
  fill() { canvasOps.push({ op: 'fill' }); },
  stroke() { canvasOps.push({ op: 'stroke' }); },
  measureText(txt) { return { width: String(txt).length * 7 }; },
  fillText(txt, x, y) { canvasOps.push({ op: 'fillText', txt: String(txt), x, y }); },
  strokeText(txt, x, y) { canvasOps.push({ op: 'strokeText', txt: String(txt), x, y }); }
 });

 const makeEl = (id) => {
  const el = {
   id, hidden: true, disabled: false, textContent: '', innerHTML: '', value: '', className: '',
   width: 0, height: 0,
   style: {}, dataset: {},
   classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
   setAttribute: noop, removeAttribute: noop, addEventListener: noop,
   append: noop, appendChild: noop, replaceChildren: noop, querySelectorAll: () => [], querySelector: () => null,
   focus: noop,
   getContext(kind) { return kind === '2d' ? make2dCtx() : null; }
  };
  if (id) els.set(id, el);
  return el;
 };
 const $ = (id) => els.get(id) || makeEl(id);
 let currentRes = renderResolution;
 let fakeNow = 1000;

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
  constructor() { this.attributes = {}; this.index = null; this.drawRange = { start: 0, count: 0 }; this.disposed = false; }
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k]; }
  setIndex(idx) { this.index = Array.isArray(idx) ? { count: idx.length, array: idx } : idx; }
  setDrawRange(s, c) { this.drawRange = { start: s, count: c }; }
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
 class CanvasTexture {
  constructor(canvas) { this.image = canvas; this.disposed = false; this.needsUpdate = false; }
  dispose() { this.disposed = true; }
 }
 class MeshBasicMaterial { constructor(o = {}) { Object.assign(this, o); this.disposed = false; } dispose() { this.disposed = true; } }
 class MeshLambertMaterial { constructor(o = {}) { Object.assign(this, o); this.disposed = false; } dispose() { this.disposed = true; } }
 class SpriteMaterial { constructor(o = {}) { Object.assign(this, o); this.disposed = false; } dispose() { this.disposed = true; } }
 class Mesh {
  constructor(geometry, material) {
   this.geometry = geometry; this.material = material; this.visible = true;
   this.position = new Vector3(); this.scale = new Vector3(1, 1, 1);
  }
  raycast() {}
 }
 class Sprite {
  constructor(material) {
   this.material = material; this.visible = true;
   this.position = new Vector3(); this.scale = new Vector3(1, 1, 1);
  }
 }
 class InstancedMesh {
  constructor(geometry, material, capacity) {
   this.geometry = geometry; this.material = material; this.isInstancedMesh = true;
   this.instanceMatrix = new BufferAttribute(new Float32Array(capacity * 16), 16);
   this.instanceColor = null; this.count = 0; this.visible = true; this.disposed = false;
  }
  setMatrixAt(i, m) { this.instanceMatrix.array.set(m.elements, i * 16); }
  setColorAt(i, c) {
   if (!this.instanceColor) this.instanceColor = new InstancedBufferAttribute(new Float32Array(this.instanceMatrix.count * 3), 3);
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

 const THREE = {
  Vector3, Quaternion, Matrix4, Color, BufferAttribute, Float32BufferAttribute, InstancedBufferAttribute,
  BufferGeometry, IcosahedronGeometry, CanvasTexture, MeshBasicMaterial, MeshLambertMaterial, SpriteMaterial,
  Mesh, Sprite, InstancedMesh, Group,
  DoubleSide: 2, DynamicDrawUsage: 35048, SRGBColorSpace: 'srgb', LinearFilter: 1006
 };
 const scene = { children: [], add(...xs) { this.children.push(...xs); }, remove(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); } };

 const ctx = vm.createContext({
  console, Math, Object, Array, Set, Map, Uint8Array, Uint16Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, RegExp, URL, URLSearchParams,
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  performance: { now: () => fakeNow },
  THREE, scene,
  renderer: { capabilities: { getMaxAnisotropy: () => 4 } },
  camera: { top: 5.8, bottom: -5.8, zoom: 1, getWorldDirection(v) { v.set(-0.6, -0.5, -0.6); return v; } },
  cameraRig: { x: 0, z: 0, yaw: Math.atan2(16, 20), span: 16.6 },
  cameraFollow: { active: false },
  playableView: { left: 0, top: 0, w: 1280, h: 720 },
  hover: null,
  window: { VEILWARDS_BUILD_MODE: 'solo', localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop },
  document: {
   hidden: false,
   getElementById: $,
   createElement: (tag) => { if (tag === 'canvas') canvasCreations++; return makeEl(''); },
   querySelectorAll: () => [],
   querySelector: () => null,
   addEventListener: noop
  },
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

 // Load ENV presentation + groundRingRenderer + worldMarkerRenderer slices from 04_world_camera_and_rendering.part
 const part04 = readPart('04_world_camera_and_rendering.part');
 const ocStart = part04.indexOf('const OCCLUSION_ALPHA=');
 const ocEnd = part04.indexOf('// All object outlines and cast/received shadows now belong to Three.js.', ocStart);
 vm.runInContext(part04.slice(ocStart, ocEnd), ctx, { filename: '04_env_slice.part' });

 const grStart = part04.indexOf('const GROUND_RING_BASE_Y=');
 const grEnd = part04.indexOf('function drawSelectedUnitCircle()', grStart);
 assert.ok(grStart > 0 && grEnd > grStart, 'Expected worldMarkerRenderer slice in 04_world_camera_and_rendering.part');
 vm.runInContext(part04.slice(grStart, grEnd), ctx, { filename: '04_world_markers_slice.part' });

 vm.runInContext('state = makeState();', ctx);
 return {
  ctx,
  canvasOps,
  getCanvasCreations: () => canvasCreations,
  resetCanvasCounters: () => { canvasCreations = 0; canvasOps.length = 0; },
  run: (code) => vm.runInContext(code, ctx),
  plain: (v) => JSON.parse(JSON.stringify(v))
 };
}

test('PROP-01-P02-C01: exact 11/11 solid prop footprint parity against P02 (71ba289) while trimming decorative passable clutter', () => {
 const src07g = readPart('07g_act1_campaign.part');
 const mStart = src07g.indexOf('const AUTHORED_LAYOUT_SCHEMA_VERSION');
 const mEnd = src07g.indexOf('});', src07g.indexOf('const AUTHORED_BATTLEFIELD_LAYOUTS')) + 3;
 const layoutsSnippet = src07g.slice(mStart, mEnd);

 const loadPlacements = (src04d) => {
  const c = vm.createContext({
   Math, Number, Object, Array, Set, Map, JSON, String, Boolean, Error,
   clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
   ACT1_CAMPAIGN_CONFIG: { medicalHealRadius: 2.5, campInteractRadius: 2.8, physicalInteractRadius: 2.4, innerExtractionRadius: 2.6, rallyExtractionRadius: 4.8 }
  });
  vm.runInContext(layoutsSnippet + '\nthis.AUTHORED_BATTLEFIELD_LAYOUTS = AUTHORED_BATTLEFIELD_LAYOUTS;', c);
  vm.runInContext(src04d, c);
  const envIds = Object.values(c.AUTHORED_BATTLEFIELD_LAYOUTS).map(l => l.field.id);
  const res = {};
  for (const id of envIds) {
   const all = JSON.parse(JSON.stringify(c.resolveAuthoredEnvPropPlacements(id)));
   res[id] = {
    total: all.length,
    solids: all.filter(p => p.passability === 'solid'),
    passables: all.filter(p => p.passability !== 'solid')
   };
  }
  return res;
 };

 const p02Src = execSync('git show 71ba289fa44cf386d5c264045620fc6dd44c1d89:src/engine/04d_prop_landmarks.part', { cwd: ROOT, encoding: 'utf8' });
 const c01Src = readPart('04d_prop_landmarks.part');
 const p02 = loadPlacements(p02Src);
 const c01 = loadPlacements(c01Src);

 let totalP02Solids = 0, totalC01Solids = 0;
 let totalP02Props = 0, totalC01Props = 0;
 for (const id of Object.keys(c01)) {
  assert.deepEqual(c01[id].solids, p02[id].solids, `Solid prop footprints changed on ${id}`);
  assert.ok(c01[id].total < p02[id].total, `Expected decorative clutter reduction on ${id}: ${p02[id].total} -> ${c01[id].total}`);
  totalP02Solids += p02[id].solids.length;
  totalC01Solids += c01[id].solids.length;
  totalP02Props += p02[id].total;
  totalC01Props += c01[id].total;
 }
 assert.equal(totalP02Solids, 11);
 assert.equal(totalC01Solids, 11);
 assert.equal(totalP02Props, 137);
 assert.equal(totalC01Props, 90);
});

// PROP-01-P02-C02 intentionally supersedes C01's flat-mesh 180-deg yaw flip:
// inscriptions now bake directly into the terrain texture via Photoshop Overlay with
// fixed world-space orientation, curved geographical baselines, and the TREASURE role.
test('PROP-01-P02-C01 (superseded by C02): semantic atlas vocabulary (with TREASURE), terrain-baked zero extra draw calls, and fixed world-space orientation (no yaw flip)', () => {
 const h = createC01Harness();
 const expected = {
  beachhead: ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'A', 'TREASURE'],
  wilderness_a: ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A', 'TREASURE'],
  wilderness_b: ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A', 'TREASURE'],
  eastern_front: ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A', 'B', 'TREASURE']
 };

 for (const [nodeId, wantedTexts] of Object.entries(expected)) {
  const res = h.plain(h.run(`(() => {
   const b = getBuiltAuthoredEnv('${nodeId}');
   const spec = ENV_PRESENTATION_SPECS[b.envData.id];
   const records = resolveAct1AtlasInscriptions(b.envData.id);
   const fakeCanvas = document.createElement('canvas');
   fakeCanvas.width = b.envData.w * 40;
   fakeCanvas.height = b.envData.h * 40;
   const g = fakeCanvas.getContext('2d');
   g.canvas = fakeCanvas;
   const atlas = envBakeTerrainAtlasInscriptions(g, b.envData, spec, 40);
   const initialStats = atlas.stats();
   // Rotate camera 180 deg -> fixed world-space terrain ink MUST NOT flip.
   cameraRig.yaw = Math.atan2(16, 20) + Math.PI;
   atlas.update();
   const after180Stats = atlas.stats();
   cameraRig.yaw = Math.atan2(16, 20);
   atlas.update();
   return {
    texts: records.map(r => r.text),
    roles: records.map(r => r.semanticRole),
    initialStats,
    after180Stats
   };
  })()`));

  assert.deepEqual(res.texts, wantedTexts, `Unexpected atlas vocabulary on ${nodeId}`);
  assert.equal(res.initialStats.atlasMode, 'terrain-overlay-baked');
  assert.equal(res.initialStats.atlasBlendMode, 'overlay');
  assert.equal(res.initialStats.atlasDraws, 0, `C02 terrain-baked atlas adds 0 extra draw calls on ${nodeId}`);
  assert.equal(res.initialStats.atlasTextures, 0, `C02 terrain-baked atlas adds 0 extra GPU textures on ${nodeId}`);
  assert.equal(res.initialStats.atlasTris, 0, `C02 terrain-baked atlas adds 0 extra triangles on ${nodeId}`);
  assert.equal(res.initialStats.atlasCameraFlip, false);
  assert.equal(res.after180Stats.atlasFlipped, false, `Terrain-baked atlas must stay fixed in world space at 180-deg yaw on ${nodeId}`);
 }
});

test('PROP-01-P02-C01: capture marker hierarchy transitions (inactive -> capturing -> contested -> neutralizing -> captured A ✓ -> recapture reversal), vector checkmark, and zero per-frame texture churn', () => {
 const h = createC01Harness();
 h.run(`
  startAct1Campaign({ players: [0], startingGold: 50 });
  state.phase = 'combat';
  // Move player squads away from all camps/extractions so idle suppression is clean
  for (const s of state.squads) { s.x = 14; s.z = 10; }
 `);

 const transitionCheck = h.plain(h.run(`(() => {
  const pc = state.pointControl;
  const obj = pc.objectives.find(o => o.captureEnabled !== false);
  const opt = pc.objectives.find(o => o.captureEnabled === false);
  const letter = campaignCaptureLetterForObjective(obj, pc);
  const optLetter = opt ? campaignCaptureLetterForObjective(opt, pc) : null;

  // 1. Inactive / uncaptured
  obj.cleared = false; obj.owner = 'enemy'; obj.progress = 0; obj.capacity = 100;
  obj.contested = false; obj.friendlyPowerEffective = 0; obj.enemyPowerEffective = 0;
  syncBattlefieldWorldMarkers();
  const sInactive = worldMarkerRendererStats();
  const visInactive = pointControlCaptureVisualState(obj, pointControlSiteForPoint(pc, obj), 0, letter, false);

  // 2. Capturing (45%)
  obj.progress = 45; obj.friendlyPowerEffective = 2;
  syncBattlefieldWorldMarkers();
  const sCapturing = worldMarkerRendererStats();
  const visCapturing = pointControlCaptureVisualState(obj, pointControlSiteForPoint(pc, obj), 0.45, letter, false);

  // 3. Contested (60%)
  obj.progress = 60; obj.contested = true; obj.enemyPowerEffective = 1;
  syncBattlefieldWorldMarkers();
  const sContested = worldMarkerRendererStats();
  const visContested = pointControlCaptureVisualState(obj, pointControlSiteForPoint(pc, obj), 0.60, letter, false);

  // 4. Neutralizing / enemy reversal (55%)
  obj.progress = 55; obj.contested = false; obj.friendlyPowerEffective = 0; obj.enemyPowerEffective = 1;
  syncBattlefieldWorldMarkers();
  const sNeutralizing = worldMarkerRendererStats();
  const visNeutralizing = pointControlCaptureVisualState(obj, pointControlSiteForPoint(pc, obj), 0.55, letter, false);

  // 5. Captured & stable -> compact "A ✓" pill + subdued ring
  obj.progress = 100; obj.owner = 'friendly'; obj.cleared = true; obj.contested = false; obj.enemyPowerEffective = 0;
  syncBattlefieldWorldMarkers();
  const sCaptured = worldMarkerRendererStats();
  const visCaptured = pointControlCaptureVisualState(obj, pointControlSiteForPoint(pc, obj), 1, letter, false);

  // 6. Recapture reversal: if contested again, A ✓ clears immediately
  obj.contested = true; obj.enemyPowerEffective = 1;
  syncBattlefieldWorldMarkers();
  const sReverted = worldMarkerRendererStats();
  const visReverted = pointControlCaptureVisualState(obj, pointControlSiteForPoint(pc, obj), 1, letter, false);

  // Restore stable captured to test zero per-frame cache growth
  obj.contested = false; obj.enemyPowerEffective = 0;
  syncBattlefieldWorldMarkers();
  const cacheBefore = worldMarkerRendererStats().cachedLabelTextures;
  for (let i = 0; i < 30; i++) syncBattlefieldWorldMarkers();
  const cacheAfter = worldMarkerRendererStats().cachedLabelTextures;

  return {
   letter, optLetter,
   visInactive, sInactive,
   visCapturing, sCapturing,
   visContested, sContested,
   visNeutralizing, sNeutralizing,
   visCaptured, sCaptured,
   visReverted, sReverted,
   cacheBefore, cacheAfter
  };
 })()`));

 assert.equal(transitionCheck.letter, 'A');
 assert.equal(transitionCheck.optLetter, null, 'Optional eliminate-only site must never receive a capture letter');

 // Idle state: muted ring, no floating pills at all on Beachhead when squads are away from camps/extractions
 assert.equal(transitionCheck.visInactive.mode, 'inactive');
 assert.equal(transitionCheck.visInactive.pillText, null);
 assert.equal(transitionCheck.visInactive.ringAlpha, .66); // C03 strengthens idle visibility.
 assert.equal(transitionCheck.sInactive.activeLabels, 0, `Expected 0 permanent floating labels while idle, got ${JSON.stringify(transitionCheck.sInactive.activeLabelTexts)}`);

 // Capturing state
 assert.equal(transitionCheck.visCapturing.mode, 'capturing');
 assert.equal(transitionCheck.visCapturing.pillText, 'A · 45%');
 assert.equal(transitionCheck.visCapturing.showProgress, true);
 assert.ok(transitionCheck.visCapturing.ringAlpha >= 0.85);
 assert.ok(transitionCheck.sCapturing.activeLabelTexts.includes('A · 45%'));

 // Contested state
 assert.equal(transitionCheck.visContested.mode, 'contested');
 assert.equal(transitionCheck.visContested.dashed, true);
 assert.equal(transitionCheck.visContested.pillText, 'A · CONTESTED 60%');
 assert.ok(transitionCheck.sContested.activeLabelTexts.includes('A · CONTESTED 60%'));

 // Neutralizing state
 assert.equal(transitionCheck.visNeutralizing.mode, 'neutralizing');
 assert.equal(transitionCheck.visNeutralizing.pillText, 'A · −55%');
 assert.ok(transitionCheck.sNeutralizing.activeLabelTexts.includes('A · −55%'));

 // Captured & stable state: subdued ring + compact "A ✓"
 assert.equal(transitionCheck.visCaptured.mode, 'captured');
 assert.equal(transitionCheck.visCaptured.pillText, 'A \u2713');
 assert.ok(transitionCheck.visCaptured.ringAlpha <= 0.40);
 assert.equal(transitionCheck.visCaptured.showProgress, false);
 assert.ok(transitionCheck.sCaptured.activeLabelTexts.includes('A \u2713'));

 // Immediate reversal when contested again
 assert.equal(transitionCheck.visReverted.mode, 'contested');
 assert.ok(!transitionCheck.sReverted.activeLabelTexts.includes('A \u2713'), 'Captured confirmation pill must clear immediately on contest/recapture');

 // Zero per-frame texture creation on steady state
 assert.equal(transitionCheck.cacheAfter, transitionCheck.cacheBefore, 'Repeated sync frames must reuse cached label textures');

 // Verify vector-drawn checkmark (never fillText('\u2713'))
 h.resetCanvasCounters();
 const vecEntry = h.plain(h.run(`(() => {
  const e = getWorldMarkerLabelTexture('B \u2713', '#78cfa9', '#c8f5e4', 'rgba(15, 32, 42, 0.88)', 11, true);
  return { vectorCheck: e.vectorCheck, cssW: e.cssW, cssH: e.cssH };
 })()`));
 assert.equal(vecEntry.vectorCheck, true);
 assert.ok(!h.canvasOps.some(op => op.op === 'fillText' && op.txt.includes('\u2713')), 'Checkmark must be vector-stroked, not drawn as a font glyph');
 assert.ok(h.canvasOps.some(op => op.op === 'moveTo') && h.canvasOps.some(op => op.op === 'lineTo'), 'Expected vector path strokes for checkmark');
});

test('PROP-01-P02-C01: C03 retains healing and recovery without readiness duplicates, and compatibility versions remain untouched', () => {
 const h = createC01Harness();
 h.run(`
  startAct1Campaign({ players: [0], startingGold: 50 });
  state.phase = 'combat';
  for (const s of state.squads) { s.x = 15; s.z = 10; }
 `);

 const campCheck = h.plain(h.run(`(() => {
  const ctx = act1Campaign.nodeContexts.get(state.campaignNodeId);
  const med = ctx.camps.find(c => c.kind === 'medical');
  const mil = ctx.camps.find(c => c.kind === 'military');
  const sq = state.squads.find(s => s.alive && owns(s.id));

  // Idle away from camps
  syncBattlefieldWorldMarkers();
  const idleLabels = worldMarkerRendererStats().activeLabelTexts;

  // Move injured squad into Medical camp -> contextual "✚ Healing" pill
  sq.x = med.x; sq.z = med.z; sq.hp = Math.max(1, sq.maxHp - 10);
  syncBattlefieldWorldMarkers();
  const medLabels = worldMarkerRendererStats().activeLabelTexts;

  // Move squad into Military camp -> no duplicate readiness pill
  sq.x = mil.x; sq.z = mil.z; sq.hp = sq.maxHp;
  syncBattlefieldWorldMarkers();
  const milLabels = worldMarkerRendererStats().activeLabelTexts;

  // Add active timed recovery -> always visible countdown pill
  ctx.timedRecoveries.set('test-rec', { campId: mil.id, targetOwner: 0, duration: 20, elapsed: 5 });
  syncBattlefieldWorldMarkers();
  const recLabels = worldMarkerRendererStats().activeLabelTexts;
  ctx.timedRecoveries.clear();

  return { idleLabels, medLabels, milLabels, recLabels };
 })()`));

 assert.equal(campCheck.idleLabels.length, 0, 'Idle camps & extractions must not emit floating labels');
 assert.ok(campCheck.medLabels.some(t => t.includes('Healing')), `Expected medical contextual pill, got ${JSON.stringify(campCheck.medLabels)}`);
 assert.ok(!campCheck.milLabels.some(t => /Ready|Shop|Recruit/.test(t)), `Unexpected duplicate readiness, got ${JSON.stringify(campCheck.milLabels)}`);
 assert.ok(campCheck.recLabels.some(t => t.includes('RECOVERING P1')), `Expected timed recovery pill, got ${JSON.stringify(campCheck.recLabels)}`);

 // Compatibility guard
 const buildPy = readFileSync(join(ROOT, 'build.py'), 'utf8');
 assert.match(buildPy, /BUILD_ID\s*=\s*"v4\.49"/);
 assert.match(buildPy, /EXPERIMENTAL_BUILD_ID\s*=\s*"PROP-01-P02-C04"/);
 assert.match(readPart('06_multiplayer_transport_and_sync.part'), /const PROTOCOL=438;/);
 assert.match(readPart('06_multiplayer_transport_and_sync.part'), /wireVersion:10|const WIRE_VERSION=10|v:10/);
 assert.match(readPart('07g_act1_campaign.part'), /const CAMPAIGN_PROG_VERSION=4;/);
 assert.match(readPart('07g_act1_campaign.part'), /const CAMPAIGN_ROUTE_VERSION=1;/);
});

test('C03 discovered treasure is compact and disappears independently per claimant', () => {
 const h=createC01Harness();
 h.run(`
  startAct1Campaign({players:[0,1],startingGold:50});
  act1Campaign.sessionMode='normal';
  state.phase='combat';
  const markerTexts=()=>{syncBattlefieldWorldMarkers();return worldMarkerRendererStats().activeLabelTexts};
 `);
 assert.equal(h.run("markerTexts().includes('!')"),false);
 h.run(`
  const cache = state.pointControl.sites.find(s=>s.kind==='treasure');
  const drop = spawnCampaignTreasurePickup(act1Campaign.nodeContexts.get(state.campaignNodeId),cache);
 `);
 assert.ok(h.run("markerTexts().includes('!')"));
 assert.ok(h.run("claimCampaignEntitlement(0,drop.rewardId,'physical').claimed"));
 assert.equal(h.run("markerTexts().includes('!')"),false);
 assert.ok(h.run("net.slot=1; markerTexts().includes('!')"));
});
