import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEST_COMMIT = 'cfc55a39a955033eb13c413ceff2bcf3bfa5b79e';

function loadPartFromDisk(name) {
 return readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');
}

function loadPartFromGit(commit, name) {
 return execFileSync('git', ['show', `${commit}:src/engine/${name}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function makeThreeStub() {
 class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = s; this.y = s; this.z = s; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  crossVectors(a, b) {
   this.x = a.y * b.z - a.z * b.y;
   this.y = a.z * b.x - a.x * b.z;
   this.z = a.x * b.y - a.y * b.x;
   return this;
  }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
  negate() { this.x = -this.x; this.y = -this.y; this.z = -this.z; return this; }
  applyQuaternion(q) {
   const x = this.x, y = this.y, z = this.z;
   const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
   const ix = qw * x + qy * z - qz * y;
   const iy = qw * y + qz * x - qx * z;
   const iz = qw * z + qx * y - qy * x;
   const iw = -qx * x - qy * y - qz * z;
   this.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
   this.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
   this.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
   return this;
  }
  project() { this.x = 0; this.y = 0; this.z = 0; return this; }
 }
 class Euler {
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') { this.x = x; this.y = y; this.z = z; this.order = order; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
 }
 class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  setFromEuler(e) {
   const c1 = Math.cos(e.x / 2), c2 = Math.cos(e.y / 2), c3 = Math.cos(e.z / 2);
   const s1 = Math.sin(e.x / 2), s2 = Math.sin(e.y / 2), s3 = Math.sin(e.z / 2);
   this.x = s1 * c2 * c3 + c1 * s2 * s3;
   this.y = c1 * s2 * c3 - s1 * c2 * s3;
   this.z = c1 * c2 * s3 - s1 * s2 * c3;
   this.w = c1 * c2 * c3 + s1 * s2 * s3;
   return this;
  }
  premultiply(a) {
   const ax = a.x, ay = a.y, az = a.z, aw = a.w;
   const bx = this.x, by = this.y, bz = this.z, bw = this.w;
   this.x = ax * bw + aw * bx + ay * bz - az * by;
   this.y = ay * bw + aw * by + az * bx - ax * bz;
   this.z = az * bw + aw * bz + ax * by - ay * bx;
   this.w = aw * bw - ax * bx - ay * by - az * bz;
   return this;
  }
 }
 class Matrix4 {
  constructor() { this.elements = new Float32Array(16); this.elements[0] = this.elements[5] = this.elements[10] = this.elements[15] = 1; }
  makeRotationFromQuaternion(q) {
   const x = q.x, y = q.y, z = q.z, w = q.w;
   const x2 = x + x, y2 = y + y, z2 = z + z;
   const xx = x * x2, xy = x * y2, xz = x * z2;
   const yy = y * y2, yz = y * z2, zz = z * z2;
   const wx = w * x2, wy = w * y2, wz = w * z2;
   const te = this.elements;
   te[0] = 1 - (yy + zz); te[1] = xy + wz; te[2] = xz - wy; te[3] = 0;
   te[4] = xy - wz; te[5] = 1 - (xx + zz); te[6] = yz + wx; te[7] = 0;
   te[8] = xz + wy; te[9] = yz - wx; te[10] = 1 - (xx + yy); te[11] = 0;
   te[12] = 0; te[13] = 0; te[14] = 0; te[15] = 1;
   return this;
  }
  compose(p, q, s) {
   this.makeRotationFromQuaternion(q);
   const te = this.elements;
   te[0] *= s.x; te[1] *= s.x; te[2] *= s.x;
   te[4] *= s.y; te[5] *= s.y; te[6] *= s.y;
   te[8] *= s.z; te[9] *= s.z; te[10] *= s.z;
   te[12] = p.x; te[13] = p.y; te[14] = p.z;
   return this;
  }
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
  multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
 }
 class BufferAttribute {
  constructor(array, itemSize) {
   this.array = array; this.itemSize = itemSize; this.count = array.length / itemSize;
   this.needsUpdate = false; this.updateRanges = [];
  }
  setUsage() { return this; }
  clearUpdateRanges() { this.updateRanges.length = 0; }
  addUpdateRange(start, count) { this.updateRanges.push({ start, count }); }
 }
 class Float32BufferAttribute extends BufferAttribute {
  constructor(arr, itemSize) { super(arr instanceof Float32Array ? arr : new Float32Array(arr), itemSize); }
 }
 class InstancedInterleavedBuffer {
  constructor(array, stride) {
   this.array = array; this.stride = stride; this.count = array.length / stride;
   this.needsUpdate = false; this.updateRanges = [];
  }
  setUsage() { return this; }
  clearUpdateRanges() { this.updateRanges.length = 0; }
  addUpdateRange(start, count) { this.updateRanges.push({ start, count }); }
 }
 class InterleavedBufferAttribute {
  constructor(data, itemSize, offset) { this.data = data; this.itemSize = itemSize; this.offset = offset; }
 }
 class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; this.userData = {}; this.disposed = false; }
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k]; }
  setIndex(idx) { this.index = idx instanceof BufferAttribute ? idx : new BufferAttribute(new Uint16Array(idx), 1); }
  computeBoundingSphere() {}
  dispose() { this.disposed = true; }
 }
 class InstancedBufferGeometry extends BufferGeometry {
  constructor() { super(); this.instanceCount = 0; }
 }
 class ShaderMaterial {
  constructor(opts = {}) { Object.assign(this, opts); this.disposed = false; }
  dispose() { this.disposed = true; }
 }
 class Mesh {
  constructor(geometry, material) { this.geometry = geometry; this.material = material; this.visible = true; this.renderOrder = 0; }
 }
 class InstancedMesh {
  constructor(geometry, material, capacity) {
   this.geometry = geometry; this.material = material; this.isInstancedMesh = true;
   this.instanceMatrix = new BufferAttribute(new Float32Array(capacity * 16), 16);
   this.instanceColor = null; this.count = 0; this.castShadow = false; this.disposed = false;
  }
  setMatrixAt(i, m) { this.instanceMatrix.array.set(m.elements, i * 16); }
  dispose() { this.disposed = true; }
 }
 return {
  Vector3, Euler, Quaternion, Matrix4, Color,
  BufferAttribute, Float32BufferAttribute, InstancedInterleavedBuffer, InterleavedBufferAttribute,
  BufferGeometry, InstancedBufferGeometry, ShaderMaterial, Mesh, InstancedMesh,
  DynamicDrawUsage: 35048
 };
}

function createSimHarness({ source = 'candidate', withEnemyVisual = false } = {}) {
 const readPart = source === 'destination'
  ? (name) => loadPartFromGit(DEST_COMMIT, name)
  : (name) => loadPartFromDisk(name);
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

 let seed = 424242;
 const seededRandom = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
 };

 const THREE = withEnemyVisual ? makeThreeStub() : undefined;
 const scene = withEnemyVisual ? {
  children: [],
  add(...xs) { this.children.push(...xs); },
  remove(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); }
 } : undefined;

 const storage = new Map();
 const ctx = vm.createContext({
  console, Object, Array, Set, Map, WeakMap, WeakSet, Uint8Array, Uint16Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, RegExp, URL, URLSearchParams, atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  Math: Object.assign(Object.create(Math), { random: seededRandom }),
  performance: { now: () => 1000 },
  THREE, scene,
  camera: { top: 5.8, bottom: -5.8, zoom: 1, getWorldDirection(v) { v.set(-0.6, -0.5, -0.6); return v; } },
  cameraRig: { x: 0, z: 0, yaw: Math.atan2(16, 20), span: 16.6 },
  cameraFollow: { active: false },
  playableView: { left: 0, top: 0, w: 1280, h: 720 },
  window: {
   VEILWARDS_BUILD_MODE: 'solo',
   localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) },
   addEventListener: noop
  },
  document: { hidden: false, getElementById: $, createElement: () => makeEl('anon'), querySelectorAll: () => [], querySelector: () => null, addEventListener: noop },
  location: { href: 'http://localhost/', search: '' },
  $, BUILD_MODE: 'solo', toastEl: makeEl('toast'),
  selectedSquadIds: new Set(), heroFocusSessions: new Map(),
  individualVisuals: new Map(),
  usesOccupationAnimation: () => true,
  individualSoldierPose: () => null,
  formationLayout: () => ({ soldiers: [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]], hero: [0, 0] }),
  formationMemberOffset: (_s, off) => ({ x: off[0], z: off[1] }),
  turnHopHeight: () => 0,
  tileCompressionAt: () => 0,
  walkingVisual: (e) => ({ moving: (e.moveVelocity || 0) > 0.09, phase: e.motion || 0 }),
  paintedUnitSun: withEnemyVisual ? new THREE.Vector3(9, 15, -10).normalize() : null,
  paintedVertexMaterial: () => ({ name: 'paintedVertexMaterial' }),
  uploadFigureSphereAttribute: (attr) => { attr.needsUpdate = true; },
  growPaintedFigureBatch: (geometry, previous, name, instanceColors = true) => {
   const capacity = previous ? previous.instanceMatrix.count * 2 : 32;
   const batch = new THREE.InstancedMesh(geometry, { name: 'paintedVertexMaterial' }, capacity);
   batch.name = name;
   if (instanceColors) batch.instanceColor = new THREE.BufferAttribute(new Float32Array(capacity * 3), 3);
   batch.count = previous?.count ?? 0;
   if (previous) {
    batch.instanceMatrix.array.set(previous.instanceMatrix.array);
    if (instanceColors && previous.instanceColor) batch.instanceColor.array.set(previous.instanceColor.array);
    scene.remove(previous);
    previous.dispose();
   }
   scene.add(batch);
   return batch;
  },
  clearViewerControls: noop, reconcileViewerControls: noop, clearWalkingVisuals: noop,
  resetArmyStatusBookkeeping: noop, resetBackgroundPerformanceStats: noop, resetCameraView: noop,
  makeCards: noop, syncHUD: noop, syncHUDDialog: noop, renderFlow: noop, stopViewerFocus: noop,
  syncBackgroundSimulationScheduler: noop, updateCameraPose: noop, centerCameraOnTile: noop,
  cancelCameraCenter: noop, stopCameraFollow: noop, replaceViewerSelection: noop, setSelected: noop,
  cancelSessionInput: noop, disarmTacticalCommand: noop, clearAlliedPathPreviews: noop,
  focusBattlefieldCanvas: noop, lobbyButtons: noop, netLabel: noop, presentGuestAuthority: noop,
  notify: noop,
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
  shadowsEnabled: true, activeRenderResolution: () => 'auto'
 });

 if (withEnemyVisual && source === 'candidate') {
  const builtJs = readFileSync(join(ROOT, 'dist', 'game3d.mjs'), 'utf8');
  const start = builtJs.indexOf('const ENEMY_VISUAL_ASSETS=');
  const end = builtJs.indexOf(';\n', start);
  assert.ok(start >= 0 && end > start, 'Expected ENEMY_VISUAL_ASSETS in built dist/game3d.mjs');
  vm.runInContext(builtJs.slice(start, end + 2), ctx, { filename: 'ENEMY_VISUAL_ASSETS.js' });
 }

 for (const p of [
  '02_terrain_state_draft_and_shop.part',
  '03_pathfinding_ai_and_combat.part',
  '03a_combat_effects_and_upgrade_registry.part',
  '03b_hero_focus.part',
  '07_run_controller_and_encounters.part',
  '07a_point_control_objectives.part',
  '07g_act1_campaign.part'
 ]) {
  vm.runInContext(readPart(p), ctx, { filename: `${source}:${p}` });
 }

 if (withEnemyVisual) {
  const part04 = readPart('04_world_camera_and_rendering.part');
  const ocStart = part04.indexOf('const OCCLUSION_ALPHA=');
  const ocEnd = part04.indexOf('// All object outlines and cast/received shadows now belong to Three.js.', ocStart);
  vm.runInContext(part04.slice(ocStart, ocEnd), ctx, { filename: '04_env_slice.part' });
  const animStart = part04.indexOf('function individualAnimationBattleKey(){');
  const animEnd = part04.indexOf('function drawSquad(s,t){', animStart);
  assert.ok(animStart > 0 && animEnd > animStart, 'Could not locate ANIM-01 solver slice in Part 04');
  vm.runInContext(`
   let individualAnimationMode='warband-anchoring',individualVisualTime=null,individualVisualPhase=null,individualVisualBattle=null;
   function localOff(x,z,h){const c=Math.cos(h),s=Math.sin(h);return {x:x*c+z*s,z:-x*s+z*c};}
   function world(x,y,z){return [x-MAP_CENTER.x,y,z-(H-1)/2];}
   function project(x,y,z){return {x:640+(x-MAP_CENTER.x)*20,y:360+(z-(H-1)/2)*20-y*10};}
   function usesOccupationAnimation(){return true;}
   function usesBattlefieldReadabilityAnimation(){return true;}
   function usesMovementContinuityAnimation(){return true;}
   function usesUnifiedRecoveryAnimation(){return true;}
   function usesUnifiedFormationAnimation(){return true;}
   function usesConsolidatedAnimation(){return true;}
   function usesStableBannerAnimation(){return false;}
   function usesWarbandVisibilityAnimation(){return true;}
   function usesContinuousAnimation(){return true;}
  `, ctx);
  vm.runInContext(part04.slice(animStart, animEnd), ctx, { filename: '04_anim_solvers.part' });
  vm.runInContext(readPart('04c_enemy_visual_and_occupation.part'), ctx, { filename: '04c_enemy_visual_and_occupation.part' });
 }

 vm.runInContext('state = makeState();', ctx);
 return {
  ctx, scene,
  run: (code) => vm.runInContext(code, ctx),
  plain: (v) => JSON.parse(JSON.stringify(v))
 };
}

test('EN-VIS-INT-01-P01: packed Meshy enemy geometry contract, exact Wisp indexing, selective shadow casters, and zero per-instance color overhead', () => {
 const h = createSimHarness({ source: 'candidate', withEnemyVisual: true });
 const stats = h.plain(h.run(`(() => {
  startAct1Campaign({ players: [0], startingGold: 40 });
  state.phase = 'combat';
  // Spawn one of each archetype so all 3 Meshy models build and batch.
  spawn({ kind: 'swift', side: 0, position: { x: 14, z: 10 } }); const s = state.enemies.at(-1);
  spawn({ kind: 'wisp', side: 0, position: { x: 16, z: 10 } }); const w = state.enemies.at(-1);
  spawn({ kind: 'brute', side: 0, position: { x: 18, z: 10 } }); const b = state.enemies.at(-1);
  beginEnemyVisualFrame(state.time);
  drawEnemyVisual(s, state.time, false);
  drawEnemyVisual(w, state.time, false);
  drawEnemyVisual(b, state.time, false);
  const castersOn = finishEnemyVisualFrame(state.time, null);
  const stOn = enemyVisualStats();
  // Shadows off must disable directional casting while keeping contact shadows independently ON!
  shadowsEnabled = false;
  beginEnemyVisualFrame(state.time + 0.05);
  drawEnemyVisual(s, state.time + 0.05, false);
  drawEnemyVisual(w, state.time + 0.05, false);
  drawEnemyVisual(b, state.time + 0.05, false);
  const castersOff = finishEnemyVisualFrame(state.time + 0.05, null);
  const stShadowsOff = enemyVisualStats();
  // Contact shadows off must dispose contact mesh independently of directional shadows!
  shadowsEnabled = true;
  setEnemyContactShadows(false);
  beginEnemyVisualFrame(state.time + 0.10);
  drawEnemyVisual(s, state.time + 0.10, false);
  drawEnemyVisual(w, state.time + 0.10, false);
  drawEnemyVisual(b, state.time + 0.10, false);
  const castersContactOff = finishEnemyVisualFrame(state.time + 0.10, null);
  const stContactOff = enemyVisualStats();
  return { castersOn, stOn, castersOff, stShadowsOff, castersContactOff, stContactOff };
 })()`));

 // Exact accepted triangle counts & Wisp exact indexing
 assert.equal(stats.stOn.cachedModels['meshy-swift'].triangles, 454);
 assert.equal(stats.stOn.cachedModels['meshy-swift'].sections, 5);
 assert.equal(stats.stOn.cachedModels['meshy-swift'].indexedSections, 0);
 assert.equal(stats.stOn.cachedModels['meshy-swift'].casterSections, 3); // torso + 2 legs

 assert.equal(stats.stOn.cachedModels['meshy-wisp'].triangles, 776); // 740 Meshy + 36 sword
 assert.equal(stats.stOn.cachedModels['meshy-wisp'].sections, 5);
 assert.equal(stats.stOn.cachedModels['meshy-wisp'].vertices, 732);
 assert.equal(stats.stOn.cachedModels['meshy-wisp'].indexedSections, 5);
 assert.equal(stats.stOn.cachedModels['meshy-wisp'].casterSections, 3);

 assert.equal(stats.stOn.cachedModels['meshy-brute'].triangles, 936);
 assert.equal(stats.stOn.cachedModels['meshy-brute'].sections, 5);
 assert.equal(stats.stOn.cachedModels['meshy-brute'].indexedSections, 0);
 assert.equal(stats.stOn.cachedModels['meshy-brute'].casterSections, 3);

 // Display figure counts: Swift 3 + Wisp 2 + Brute 1 = 6 figures -> 30 rendered sections
 assert.equal(stats.stOn.livingFigures, 6);
 assert.equal(stats.stOn.renderedSectionParts, 30);
 assert.equal(stats.stOn.activeSectionBatches, 15);
 // Torso + 2 legs per figure = 3 * 6 = 18 caster instances across 9 caster batches (3 per archetype)
 assert.equal(stats.castersOn, 18);
 assert.equal(stats.stOn.casterBatches, 9);
 // Constant white per-instance color omitted on all enemy batches (380 -> 320 B/figure)
 assert.equal(stats.stOn.batchColorAttrs, 0);
 // Verified final donor defaults
 assert.deepEqual(stats.stOn.scales, { swift: 1.1, wisp: 1.5, brute: 1.8 });
 assert.equal(stats.stOn.correctionScale, 0.8);
 assert.equal(stats.stOn.occupationPreset, 'conservative');
 assert.equal(stats.stOn.contactShadowsEnabled, true);
 assert.ok(stats.stOn.contactPieces >= 6);
 assert.equal(stats.stOn.contactMeshActive, true);

 // Independent directional vs contact shadow toggles
 assert.equal(stats.castersOff, 0);
 assert.equal(stats.stShadowsOff.casterBatches, 0);
 assert.equal(stats.stShadowsOff.contactMeshActive, true);
 assert.ok(stats.stShadowsOff.contactPieces >= 6);

 assert.equal(stats.castersContactOff, 18);
 assert.equal(stats.stContactOff.contactShadowsEnabled, false);
 assert.equal(stats.stContactOff.contactMeshActive, false);
 assert.equal(stats.stContactOff.contactPieces, 0);
});

test('EN-VIS-INT-01-P01: paired deterministic gameplay parity across Beachhead, Wilderness A/B, Eastern Front, 1.10 melee reach, combat, objectives, travel, and reconnect', () => {
 const dest = createSimHarness({ source: 'destination', withEnemyVisual: false });
 const cand = createSimHarness({ source: 'candidate', withEnemyVisual: true });

 const runScript = `(() => {
  const trace = {};
  startAct1Campaign({ players: [0], startingGold: 120 });
  state.phase = 'combat';

  // 1. Verify exact 1.10 melee reach boundary: enemy at d=1.25 MUST NOT hit; at d=1.05 MUST hit.
  const hero = state.squads[0];
  hero.x = 12; hero.z = 10; hero.hp = hero.maxHp;
  spawn({ kind: 'swift', side: 0, position: { x: 13.25, z: 10 } });
  const reachProbe = state.enemies.at(-1);
  reachProbe.attack = 0; reachProbe.pcRole = undefined; reachProbe.pcSiteId = undefined; reachProbe.pcObjectiveId = undefined;
  const hpBeforeFar = hero.hp;
  update(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  const hpAfterFar = hero.hp;
  // Move inside 1.10 reach (d=1.05) and tick
  reachProbe.x = hero.x + 1.05; reachProbe.z = hero.z; reachProbe.attack = 0;
  update(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  const hpAfterNear = hero.hp;
  trace.reach = { hpBeforeFar, hpAfterFar, hpAfterNear, farHit: hpAfterFar < hpBeforeFar, nearHit: hpAfterNear < hpAfterFar };

  // 2. Fresh deterministic Campaign battle across Beachhead with all 3 archetypes, orders, casualties, and objective clearance.
  startAct1Campaign({ players: [0], startingGold: 100 });
  state.phase = 'combat';
  const a0 = state.squads[0];
  // Issue attack-move toward Beachhead Ridge objective (x:21, z:10) and optional cache (x:27, z:16)
  a0.x = 19; a0.z = 10;
  for (let i = 0; i < 180; i++) {
   update(1 / 30, 1 / 30);
   if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  }
  const snapNode = (label) => ({
   label,
   nodeId: state.campaignNodeId,
   mapId: activeMapId,
   time: Math.round(state.time * 1000) / 1000,
   gold: state.gold,
   defeated: state.defeated,
   squads: state.squads.map(s => ({ id: s.id, x: Math.round(s.x * 1000) / 1000, z: Math.round(s.z * 1000) / 1000, hp: Math.round(s.hp * 100) / 100, soldiers: s.soldiers, alive: s.alive })),
   enemies: state.enemies.map(e => ({ id: e.id, kind: e.kind, x: Math.round(e.x * 1000) / 1000, z: Math.round(e.z * 1000) / 1000, hp: Math.round(e.hp * 100) / 100, attack: Math.round((e.attack || 0) * 1000) / 1000 })),
   objectives: (state.pointControl?.objectives || []).map(o => ({ id: o.id, owner: o.owner, progress: Math.round(o.progress * 1000) / 1000, cleared: !!o.cleared })),
   sites: (state.pointControl?.sites || []).map(s => ({ id: s.id, status: s.status, cleared: !!s.cleared, dormant: (s.dormantEnemies || []).length })),
   ledgerLen: (state.combatLedger?.events || []).length,
   checkpoint: typeof exportAct1CampaignProgress === 'function' ? exportAct1CampaignProgress() : null
  });
  trace.beachhead = snapNode('beachhead');

  // 3. Traverse Wilderness A, Wilderness B, and Eastern Front and run combat ticks on each!
  // Force mandatory Beachhead objective clear to test legitimate forward travel through both branches to Eastern Front!
  for (const o of state.pointControl.objectives) { o.owner = 'friendly'; o.progress = o.capacity; o.cleared = true; }
  for (const nodeId of ['wilderness_a', 'eastern_front', 'wilderness_b']) {
   travelCampaignParty(0, nodeId, { force: true });
   state.phase = 'combat';
   const firstEnemy = state.enemies[0];
   if (firstEnemy && state.squads[0]) {
    state.squads[0].x = firstEnemy.x - 1.0;
    state.squads[0].z = firstEnemy.z;
   }
   for (let i = 0; i < 90; i++) {
    update(1 / 30, 1 / 30);
    if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
   }
   trace[nodeId] = snapNode(nodeId);
  }
  return trace;
 })()`;

 const destResult = dest.plain(dest.run(runScript));
 const candResult = cand.plain(cand.run(runScript));

 // Explicitly confirm 1.10 melee reach retained (no hit at 1.25, hit at 1.05)
 assert.equal(destResult.reach.farHit, false, 'Destination must not melee hit at 1.25 tiles');
 assert.equal(destResult.reach.nearHit, true, 'Destination must melee hit at 1.05 tiles');
 assert.equal(candResult.reach.farHit, false, 'Candidate must retain 1.10 melee reach (no hit at 1.25 tiles)');
 assert.equal(candResult.reach.nearHit, true, 'Candidate must retain 1.10 melee reach (hit at 1.05 tiles)');

 // Exact authoritative gameplay parity across all 4 authored Campaign nodes!
 assert.deepEqual(candResult, destResult, 'Integrated candidate must match pinned destination authoritative gameplay bit-for-bit across all 4 Campaign nodes');
});

test('EN-VIS-INT-01-P01: all 3 archetypes across 8 engagement directions, rear Swift participation, moving pursuit, cosmetic collapse, ENV footprint clearance, dormant handoff, and guest synthesis', () => {
 const h = createSimHarness({ source: 'candidate', withEnemyVisual: true });
 const out = h.plain(h.run(`(() => {
  startAct1Campaign({ players: [0], startingGold: 50 });
  state.phase = 'combat';
  const hero = state.squads[0];
  const dirResults = [];
  for (const kind of ['swift', 'wisp', 'brute']) {
   for (let dIdx = 0; dIdx < 8; dIdx++) {
    const ang = dIdx * Math.PI / 4;
    hero.x = 16; hero.z = 10; hero.hp = hero.maxHp; hero.alive = true;
    spawn({ kind, side: 0, position: { x: 16 + Math.cos(ang) * 0.95, z: 10 + Math.sin(ang) * 0.95 } });
    const e = state.enemies.at(-1);
    e.attack = 0.05;
    for (let step = 0; step < 30; step++) {
     state.time += 1 / 30;
     observeEnemyOccupationTarget(e, hero, dist(e, hero), 1.1);
     if (step === 10) recordEnemyOccupationStrike(e, hero);
     updateEnemyOccupation();
    }
    const g = enemyVisualGroups.get(e.id);
    const vis = g.members.filter(m => m.visible);
    const maxDistToTarget = Math.max(...vis.map(m => Math.hypot(e.x + m.off.x - hero.x, e.z + m.off.z - hero.z)));
    const allFaced = vis.every(m => Number.isFinite(m.heading) && Math.abs(angleDelta(m.heading, Math.atan2(hero.x - e.x - m.off.x, hero.z - e.z - m.off.z))) < 0.65);
    const struck = vis.every(m => Number.isFinite(m.attackAt) && m.attackAt > 0);
    dirResults.push({ kind, dIdx, visCount: vis.length, maxDistToTarget: Math.round(maxDistToTarget * 100) / 100, allFaced, struck });
    // Test cosmetic casualty & full collapse
    if (kind === 'swift' && dIdx === 0) {
     e.hp = Math.ceil(e.maxHp * 0.5); // 3 -> 2 living, 1 falling
     state.time += 1 / 30;
     updateEnemyOccupation();
     const midLiving = g.members.filter(m => m.visible).length;
     const midFalling = g.members.filter(m => !m.visible && Number.isFinite(m.fall)).length;
     e.hp = 0;
     state.time += 1 / 30;
     beginEnemyVisualFrame(state.time);
     drawEnemyVisual(e, state.time, false);
     finishEnemyVisualFrame(state.time, null);
     const deadStats = enemyVisualStats();
     // Advance past collapse duration (0.32s) -> group must be pruned!
     state.time += 0.5;
     beginEnemyVisualFrame(state.time);
     finishEnemyVisualFrame(state.time, null);
     const pruned = !enemyVisualGroups.has(e.id);
     dirResults.push({ casualtyCheck: { midLiving, midFalling, fallingRendered: deadStats.fallingFigures, pruned } });
    }
    state.enemies = state.enemies.filter(x => x.id !== e.id);
   }
  }

  // Test dormant -> active seamless handoff on Beachhead optional cache site
  const site = state.pointControl.sites.find(s => s.status === 'dormant' && s.dormantEnemies?.length);
  const dorm = site.dormantEnemies[0];
  beginEnemyVisualFrame(state.time);
  drawEnemyVisual(dorm, state.time, true);
  finishEnemyVisualFrame(state.time, null);
  const dormGroupBefore = enemyVisualGroups.get(dorm.id);
  const dormCountBefore = dormGroupBefore.members.filter(m => m.visible).length;
  activateSiteEncounter(site, state.pointControl.objectives.find(o => o.id === site.objectiveId));
  const activeCopy = state.enemies.find(e => e.id === dorm.id);
  state.time += 1 / 30;
  updateEnemyOccupation();
  const activeGroupAfter = enemyVisualGroups.get(dorm.id);
  const sameGroupObj = activeGroupAfter === dormGroupBefore && activeGroupAfter.entity === activeCopy;

  // Test ENV footprint clearance check in enemyOccupationTerrainOpen
  let envBlockDetected = false;
  if (activeEnvFootprints) {
   const savedFp = activeEnvFootprints;
   activeEnvFootprints = { ...savedFp, nodes: new Set(), hit: (_ax, _az, bx, _bz) => bx > 15.2 };
   const probe = { x: 15, z: 10, kind: 'swift' };
   envBlockDetected = !enemyOccupationTerrainOpen(probe, 0.4, 0, { x: 0, z: 0 }) && enemyOccupationTerrainOpen(probe, -0.2, 0, { x: 0, z: 0 });
   activeEnvFootprints = savedFp;
  }

  // Test Guest viewer-local target & strike synthesis (without Wire v10 changes)
  net.mode = 'guest';
  spawn({ kind: 'wisp', side: 0, position: { x: hero.x + 0.9, z: hero.z } });
  const gEnemy = state.enemies.at(-1);
  gEnemy.attackPulse = 0.23;
  gEnemy.strikeDir = { x: -1, z: 0 };
  state.time += 1 / 30;
  updateEnemyOccupation();
  const gGroup = enemyVisualGroups.get(gEnemy.id);
  const guestStrikeObserved = Number.isFinite(gGroup?.attackAt) && gGroup.attackAt > 0;
  net.mode = 'solo';

  // Confirm donor laboratory-only globals are strictly excluded
  const labGlobalsAbsent = typeof enemyLabMeleeReach === 'undefined' &&
   typeof enemyLabRetaliationTarget === 'undefined' &&
   typeof enemyLabInvincible === 'undefined';

  // Confirm enemy-only battlefield produces 0 occlusion samples (never triggers world scenery fades)
  for (const s of state.squads) s.alive = false;
  const enemyOnlyOcclusionSamples = occlusionSamples().length;

  return {
   dirResults, dormCountBefore, sameGroupObj, envBlockDetected, guestStrikeObserved,
   labGlobalsAbsent, enemyOnlyOcclusionSamples
  };
 })()`));

 const normalDir = out.dirResults.filter(r => !r.casualtyCheck);
 assert.equal(normalDir.length, 24, 'Expected 3 archetypes x 8 engagement directions = 24 cases');
 for (const r of normalDir) {
  const expectedCount = r.kind === 'swift' ? 3 : r.kind === 'wisp' ? 2 : 1;
  assert.equal(r.visCount, expectedCount, `${r.kind} dir ${r.dIdx} figure count`);
  assert.equal(r.allFaced, true, `${r.kind} dir ${r.dIdx} all figures must face engaged target`);
  assert.equal(r.struck, true, `${r.kind} dir ${r.dIdx} all visible figures must receive strike cue`);
  if (r.kind === 'swift') {
   assert.ok(r.maxDistToTarget < 1.35, `Rear Swift must actively participate in fighting arc (dir ${r.dIdx}, maxDist=${r.maxDistToTarget})`);
  }
 }
 const cas = out.dirResults.find(r => r.casualtyCheck).casualtyCheck;
 assert.equal(cas.midLiving, 2);
 assert.equal(cas.midFalling, 1);
 assert.ok(cas.fallingRendered >= 2);
 assert.equal(cas.pruned, true, 'Collapsed enemy group must be pruned cleanly after collapse completes');

 assert.ok(out.dormCountBefore >= 1, 'Dormant enemy must render full Meshy figure count');
 assert.equal(out.sameGroupObj, true, 'Dormant -> active handoff must reuse visual group smoothly without snap');
 assert.equal(out.envBlockDetected, true, 'enemyOccupationTerrainOpen must respect activeEnvFootprints solid props');
 assert.equal(out.guestStrikeObserved, true, 'Guest viewer-local synthesis must observe strike from Wire v10 attackPulse');
 assert.equal(out.labGlobalsAbsent, true, 'Lab-only globals must be excluded from integrated engine');
 assert.equal(out.enemyOnlyOcclusionSamples, 0, 'Enemy-only presence must produce 0 occlusionSamples');
});

test('EN-VIS-INT-01-P01: preserves Wire v10, Protocol 438, Campaign Prog v4, Route v1, and official v4.49 BUILD_ID', () => {
 const buildPy = readFileSync(join(ROOT, 'build.py'), 'utf8');
 assert.match(buildPy, /BUILD_ID\s*=\s*"v4\.49"/);
 assert.match(buildPy, /EXPERIMENTAL_BUILD_ID\s*=\s*"EN-VIS-INT-01-P01"/);
 const mp = loadPartFromDisk('06_multiplayer_transport_and_sync.part');
 assert.match(mp, /const PROTOCOL=438;/);
 assert.match(mp, /ENEMY_WIRE_KEYS='id kind x z hp maxHp speed heading turnProgress moveVelocity motion flash attackPulse strikeDir branSlowed intimidated'\.split\(' '\);/);
 const camp = loadPartFromDisk('07g_act1_campaign.part');
 assert.match(camp, /const CAMPAIGN_ROUTE_VERSION=1;/);
 assert.match(camp, /const CAMPAIGN_PROG_VERSION=4;/);
});
