/** CAM-ROUTE-01-C03 — Selection & Destination Ring Depth Correction unit tests.
 * Verifies reusable 3D depth-tested ground ring geometry, materials, elevation conformance,
 * wall occlusion protection, zoom-scaled thickness, destination rings, showcase support,
 * and 2D overlay suppression when WebGL ground rings are active.
 * Run: node --test tests/cam-route-01-c03.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import test from 'node:test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readEngine = name => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function makeThreeStub() {
 const added = [];
 let geoCreated = 0, matCreated = 0, meshCreated = 0;
 class Color {
  constructor(v) { this.r = 1; this.g = 1; this.b = 1; if (v !== undefined) this.set(v); }
  set(hex) {
   const s = String(hex || '#ffffff').replace('#', '');
   const n = parseInt(s, 16) || 0;
   this.r = ((n >> 16) & 255) / 255;
   this.g = ((n >> 8) & 255) / 255;
   this.b = (n & 255) / 255;
   return this;
  }
 }
 class BufferAttribute {
  constructor(array, itemSize) {
   this.array = array; this.itemSize = itemSize; this.needsUpdate = false;
   this.usage = null; this.updateRanges = [];
  }
  setUsage(u) { this.usage = u; return this; }
  clearUpdateRanges() { this.updateRanges.length = 0; }
  addUpdateRange(start, count) { this.updateRanges.push({ start, count }); }
 }
 class BufferGeometry {
  constructor() { geoCreated++; this.attributes = {}; this.drawRange = { start: 0, count: 0 }; }
  setAttribute(name, attr) { this.attributes[name] = attr; }
  setDrawRange(start, count) { this.drawRange = { start, count }; }
 }
 class MeshBasicMaterial {
  constructor(opts = {}) { matCreated++; Object.assign(this, opts); }
 }
 class Mesh {
  constructor(geometry, material) {
   meshCreated++;
   this.geometry = geometry; this.material = material;
   this.visible = true; this.castShadow = false; this.receiveShadow = false;
   this.frustumCulled = true; this.renderOrder = 0; this.name = '';
  }
 }
 class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } }
 return {
  THREE: { Color, BufferAttribute, BufferGeometry, MeshBasicMaterial, Mesh, Vector3, DynamicDrawUsage: 35048 },
  scene: { children: added, add(obj) { added.push(obj); } },
  stats: () => ({ geoCreated, matCreated, meshCreated, sceneCount: added.length }),
 };
}

function createRingHarness(with3D = true) {
 const draws = [];
 const fxCtx = {
  stack: [], dash: [], globalAlpha: 1, strokeStyle: '', fillStyle: '', lineWidth: 1, lineDashOffset: 0,
  save() { this.stack.push({ dash: [...this.dash], globalAlpha: this.globalAlpha, strokeStyle: this.strokeStyle, fillStyle: this.fillStyle, lineWidth: this.lineWidth }); },
  restore() { Object.assign(this, this.stack.pop() || {}); },
  beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {}, setLineDash(d) { this.dash = [...d]; },
  fill() { draws.push({ kind: 'fill', color: this.fillStyle, alpha: this.globalAlpha }); },
  stroke() { draws.push({ kind: this.dash.length ? 'dashed-stroke' : 'stroke', color: this.strokeStyle, alpha: this.globalAlpha, lineWidth: this.lineWidth }); },
 };
 const stub = with3D ? makeThreeStub() : null;
 let mockNow = 1000;
 const ctx = createContext({
  console, Math, Date, Map, Set, Float32Array, Int32Array, Uint8Array, Number, String, Boolean, Object, Array,
  performance: { now: () => mockNow },
  fxCtx,
  playableView: { left: 0, top: 0, w: 1280, h: 720 },
  cameraRig: { x: 0, z: 0, yaw: 0.675, span: 16.6 },
  colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc', knight: '#91b9b3' },
  ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
  project: (x, y, z) => ({ x: 100 + x * 30, y: 100 + z * 30 - y * 24 }),
  world: (x, y, z) => [x - 10, y, z - 8],
  cancelSessionInput: () => {}, updateCards: () => {}, syncHUD: () => {}, makeCards: () => {},
  ...(with3D ? { THREE: stub.THREE, scene: stub.scene } : {}),
 });

 const part02 = readEngine('02_terrain_state_draft_and_shop.part');
 const part03 = readEngine('03_pathfinding_ai_and_combat.part');
 const part03a = readEngine('03a_combat_effects_and_upgrade_registry.part');
 const part03b = readEngine('03b_hero_focus.part');
 const part04 = readEngine('04_world_camera_and_rendering.part');
 const part07 = readEngine('07_run_controller_and_encounters.part');
 runInContext(part02 + '\n' + part03 + '\n' + part03a + '\n' + part03b + '\n' + part07, ctx);
 const start = part04.indexOf('function tintGroundTile(x,z,color,fillAlpha,edgeAlpha){');
 const end = part04.indexOf('function renderVectorFX(){', start);
 assert.ok(start >= 0 && end > start, 'ground ring section found in part 04');
 runInContext(part04.slice(start, end), ctx);

 runInContext(`
  state = makeState([0]);
  state.phase = 'combat';
  net.mode = 'solo'; net.slot = 0;
  W = 20; H = 16; MAP_CENTER = { x: 10, z: 8 };
  obstacles = new Set();
  heights = Array.from({ length: H }, () => Array(W).fill(0));
  clearViewerControls();
 `, ctx);

 return {
  ctx, draws, stub,
  setNow(ms) { mockNow = ms; },
  run: code => runInContext(code, ctx),
 };
}

test('C03: 3D ground ring meshes use depthTest:true, depthWrite:false, castShadow:false, receiveShadow:false, and reuse geometry/materials across frames', () => {
 const h = createRingHarness(true);
 const res = h.run(`(() => {
  recruit(0, 'hero', 'vanguard');
  recruit(0, 'lone', 'archer');
  state.squads[0].x = 6; state.squads[0].z = 6;
  state.squads[1].x = 9; state.squads[1].z = 6;
  replaceViewerSelection([0, 1], 0);
  syncBattlefieldGroundRings();
  const baseMesh1 = groundRingRenderer.base.mesh;
  const brightMesh1 = groundRingRenderer.bright.mesh;
  const baseGeo1 = groundRingRenderer.base.geometry;
  const brightGeo1 = groundRingRenderer.bright.geometry;
  const baseMat1 = groundRingRenderer.base.material;
  const brightMat1 = groundRingRenderer.bright.material;
  const countFrame1 = { base: groundRingRenderer.base.count, bright: groundRingRenderer.bright.count };

  // Run 25 subsequent frames (moving squads + rotating camera) and confirm zero new meshes/geometries/materials.
  for (let i = 0; i < 25; i++) {
   state.squads[0].x += 0.05;
   cameraRig.yaw += 0.12;
   syncBattlefieldGroundRings();
  }
  return {
   ready: groundRing3DReady(),
   reused: groundRingRenderer.base.mesh === baseMesh1 &&
    groundRingRenderer.bright.mesh === brightMesh1 &&
    groundRingRenderer.base.geometry === baseGeo1 &&
    groundRingRenderer.bright.geometry === brightGeo1 &&
    groundRingRenderer.base.material === baseMat1 &&
    groundRingRenderer.bright.material === brightMat1,
   baseProps: {
    name: baseMesh1.name,
    renderOrder: baseMesh1.renderOrder,
    visible: baseMesh1.visible,
    castShadow: baseMesh1.castShadow,
    receiveShadow: baseMesh1.receiveShadow,
    frustumCulled: baseMesh1.frustumCulled,
    depthTest: baseMat1.depthTest,
    depthWrite: baseMat1.depthWrite,
    transparent: baseMat1.transparent,
    vertexColors: baseMat1.vertexColors,
    polygonOffset: baseMat1.polygonOffset,
    toneMapped: baseMat1.toneMapped,
   },
   brightProps: {
    name: brightMesh1.name,
    renderOrder: brightMesh1.renderOrder,
    visible: brightMesh1.visible,
    castShadow: brightMesh1.castShadow,
    receiveShadow: brightMesh1.receiveShadow,
    depthTest: brightMat1.depthTest,
    depthWrite: brightMat1.depthWrite,
    polygonOffset: brightMat1.polygonOffset,
   },
   countFrame1,
   lastCounts: { ...groundRingRenderer.lastCounts },
  };
 })()`);

 assert.equal(res.ready, true);
 assert.equal(res.reused, true, 'exact same mesh, geometry and material instances reused across frames');
 assert.deepEqual(h.stub.stats(), { geoCreated: 2, matCreated: 2, meshCreated: 2, sceneCount: 2 }, 'only 2 reusable meshes created in total');
 assert.equal(res.baseProps.depthTest, true, 'base layer depthTest enabled so soldiers occlude ring');
 assert.equal(res.baseProps.depthWrite, false, 'base layer does not pollute depth buffer');
 assert.equal(res.baseProps.castShadow, false, 'base layer casts zero shadows');
 assert.equal(res.baseProps.receiveShadow, false);
 assert.equal(res.baseProps.polygonOffset, true);
 assert.equal(res.baseProps.renderOrder, 7);
 assert.equal(res.brightProps.depthTest, true, 'bright layer depthTest enabled so soldiers occlude ring');
 assert.equal(res.brightProps.depthWrite, false);
 assert.equal(res.brightProps.castShadow, false, 'bright layer casts zero shadows');
 assert.equal(res.brightProps.renderOrder, 8);
 assert.equal(res.lastCounts.selection, 2);
 assert.ok(res.countFrame1.base > 0 && res.countFrame1.bright > 0);
});

test('C03: 2D fxCtx overlay skips selection and destination rings when 3D ground rings are active, preventing ring-over-soldier bleed', () => {
 const h = createRingHarness(true);
 h.run(`
  recruit(0, 'hero', 'vanguard');
  recruit(0, 'hero', 'archer');
  state.squads[0].x = 5; state.squads[0].z = 5;
  state.squads[0].route = [{ x: 8, z: 5 }];
  state.squads[1].x = 6; state.squads[1].z = 5;
  state.squads[1].tacticalOrder = { kind: 'manualAttack', targetId: 999, destination: { x: 9, z: 5 } };
  replaceViewerSelection([0, 1], 1);
  syncBattlefieldGroundRings();
 `);
 h.draws.length = 0;
 h.run(`
  drawSelectedUnitCircle();
  drawDestinationRingAt({ x: 8, z: 5 }, 'move', 0.92, 1);
  drawManualTargetOrder();
 `);
 assert.equal(h.draws.length, 0, 'zero 2D selection or destination rings painted on top of 3D scene when 3D ground rings are active');
 const counts = h.run('({ ...groundRingRenderer.lastCounts, baseVis: groundRingRenderer.base.mesh.visible, brightVis: groundRingRenderer.bright.mesh.visible })');
 assert.equal(counts.selection, 2);
 assert.equal(counts.destination, 2, 'move destination + fallback manual destination both rendered in 3D');
 assert.equal(counts.baseVis, true);
 assert.equal(counts.brightVis, true);
});

test('C03: selection and destination rings conform to elevated terrain, split cleanly across walkable height steps, and never climb tall blocked walls', () => {
 const h = createRingHarness(true);
 const res = h.run(`(() => {
  // Left half x<=5 is elevation 0.0; right half x>=6 is walkable elevated terrace 0.40; tile (6, 8) is tall blocked cliff 2.1.
  for (let z = 0; z < H; z++) {
   for (let x = 0; x < W; x++) {
    heights[z][x] = x >= 6 ? 0.40 : 0.0;
   }
  }
  heights[8][6] = 2.1;
  obstacles.add('6,8');

  recruit(0, 'hero', 'vanguard');
  // 1) Squad centered on elevated terrace (8, 5)
  state.squads[0].x = 8; state.squads[0].z = 5;
  replaceViewerSelection([0], 0);
  syncBattlefieldGroundRings();
  const brightPos1 = groundRingRenderer.bright.pos;
  const n1 = groundRingRenderer.bright.count;
  let minY1 = Infinity, maxY1 = -Infinity;
  for (let i = 0; i < n1; i++) {
   const y = brightPos1[i * 3 + 1];
   if (y < minY1) minY1 = y;
   if (y > maxY1) maxY1 = y;
  }

  // 2) Squad straddling walkable step boundary at x = 5.45 (between 0.0 and 0.40)
  state.squads[0].x = 5.45; state.squads[0].z = 5;
  syncBattlefieldGroundRings();
  const n2 = groundRingRenderer.bright.count;
  let minY2 = Infinity, maxY2 = -Infinity;
  for (let i = 0; i < n2; i++) {
   const y = groundRingRenderer.bright.pos[i * 3 + 1];
   if (y < minY2) minY2 = y;
   if (y > maxY2) maxY2 = y;
  }

  // 3) Squad adjacent to tall blocked cliff at (5.3, 8) — ring must NEVER jump up to cliff roof y=2.1!
  state.squads[0].x = 5.3; state.squads[0].z = 8;
  syncBattlefieldGroundRings();
  const n3 = groundRingRenderer.bright.count;
  let maxY3 = -Infinity;
  for (let i = 0; i < n3; i++) {
   const y = groundRingRenderer.bright.pos[i * 3 + 1];
   if (y > maxY3) maxY3 = y;
  }

  return { n1, minY1, maxY1, n2, minY2, maxY2, maxY3 };
 })()`);

 assert.ok(Math.abs(res.minY1 - (0.40 + 0.032)) < 0.002 && Math.abs(res.maxY1 - (0.40 + 0.032)) < 0.002, 'ring sits directly on elevated terrace surface');
 assert.ok(res.n2 > res.n1, 'straddling a height step inserts step-conforming riser quads');
 assert.ok(res.minY2 < 0.05 && res.maxY2 > 0.42, 'step-straddling ring hugs both lower (0.0) and upper (0.40) tiles');
 assert.ok(res.maxY3 < 0.50, `ring adjacent to tall cliff must not climb onto cliff top (got maxY=${res.maxY3})`);
});

test('C03: destination rings (active, attackMove, queued dashed), fading preview, showcase visibility, and zoom scaling', () => {
 const h = createRingHarness(true);
 const res = h.run(`(() => {
  recruit(0, 'hero', 'vanguard');
  recruit(0, 'lone', 'archer');
  state.squads[0].x = 4; state.squads[0].z = 4;
  state.squads[1].x = 7; state.squads[1].z = 4;
  // Active move + queued waypoint on squad 0
  state.squads[0].route = [{ x: 10, z: 4 }];
  state.squads[0].orderQueue = [{ type: 'move', x: 12, z: 6 }];
  // AttackMove on squad 1
  state.squads[1].tacticalOrder = { kind: 'attackMove', arrived: false, destination: { x: 11, z: 8 } };
  triggerAlliedQueuePreview(1500);
  replaceViewerSelection([0, 1], 0);

  cameraRig.span = 8;
  const pxZoomIn = groundRingPxToWorld();
  cameraRig.span = 24;
  const pxZoomOut = groundRingPxToWorld();
  cameraRig.span = 16.6;

  syncBattlefieldGroundRings();
  const activeCounts = { ...groundRingRenderer.lastCounts, baseVis: groundRingRenderer.base.mesh.visible, brightVis: groundRingRenderer.bright.mesh.visible };

  // Deselect all: rings hide cleanly (0 draw calls) when no active command preview fade
  alliedPathPreview.clear();
  replaceViewerSelection([], -1);
  syncBattlefieldGroundRings();
  const emptyCounts = {
   selection: groundRingRenderer.lastCounts.selection,
   destination: groundRingRenderer.lastCounts.destination,
   baseVis: groundRingRenderer.base.mesh.visible,
   brightVis: groundRingRenderer.bright.mesh.visible,
   baseDraw: groundRingRenderer.base.geometry.drawRange.count,
  };

  // Visual Showcase mode also renders selection ring in 3D
  state.phase = 'showcase';
  replaceViewerSelection([0], 0);
  syncBattlefieldGroundRings();
  const showcaseCounts = { selection: groundRingRenderer.lastCounts.selection, brightVis: groundRingRenderer.bright.mesh.visible };

  // Non-battlefield phase ('menu') hides both meshes cleanly
  state.phase = 'menu';
  syncBattlefieldGroundRings();
  const menuVis = groundRingRenderer.base.mesh.visible || groundRingRenderer.bright.mesh.visible;

  return { pxZoomIn, pxZoomOut, activeCounts, emptyCounts, showcaseCounts, menuVis };
 })()`);

 assert.ok(res.pxZoomOut > res.pxZoomIn * 1.8, 'ribbon width scales smoothly with camera zoom span');
 assert.equal(res.activeCounts.selection, 2);
 assert.equal(res.activeCounts.destination, 2, 'normal move + attackMove destinations rendered in 3D');
 assert.equal(res.activeCounts.queued, 1, 'queued waypoint destination ring rendered in 3D');
 assert.equal(res.emptyCounts.baseVis, false, 'zero draw calls when nothing selected or fading');
 assert.equal(res.emptyCounts.brightVis, false);
 assert.equal(res.emptyCounts.baseDraw, 0);
 assert.equal(res.showcaseCounts.selection, 1, 'showcase renders depth-tested selection ring');
 assert.equal(res.showcaseCounts.brightVis, true);
 assert.equal(res.menuVis, false, 'menu phase hides ground ring meshes');
});
