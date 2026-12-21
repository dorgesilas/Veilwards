import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createC02Harness({ withThreeStub = false } = {}) {
 const noop = () => {};
 const fxDraws = [];
 const fxCtx = {
  save: noop, restore: noop, beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop,
  setLineDash: noop, roundRect: noop,
  fill: () => fxDraws.push('fill'),
  stroke: () => fxDraws.push('stroke'),
  fillRect: () => fxDraws.push('fillRect'),
  strokeRect: () => fxDraws.push('strokeRect'),
  measureText: (t) => ({ width: String(t || '').length * 6.5 }),
  fillText: (t) => fxDraws.push(`text:${t}`)
 };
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

 let fakeNow = 1000;
 const disposedTextures = [];
 let THREE = undefined;
 let scene = undefined;
 if (withThreeStub) {
  class Vec3 {
   constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
   set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
   negate() { this.x = -this.x; this.y = -this.y; this.z = -this.z; return this; }
   normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
  }
  class Col {
   constructor() { this.r = 1; this.g = 1; this.b = 1; }
   set(hex) {
    const h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 6) {
     this.r = parseInt(h.slice(0, 2), 16) / 255;
     this.g = parseInt(h.slice(2, 4), 16) / 255;
     this.b = parseInt(h.slice(4, 6), 16) / 255;
    }
    return this;
   }
  }
  class BufferAttribute {
   constructor(arr, itemSize) { this.array = arr; this.itemSize = itemSize; this.count = arr.length / itemSize; this.needsUpdate = false; }
   setUsage() {}
   clearUpdateRanges() {}
   addUpdateRange() {}
  }
  class BufferGeometry {
   constructor() { this.attributes = {}; this.drawRange = { start: 0, count: 0 }; }
   setAttribute(k, v) { this.attributes[k] = v; }
   getAttribute(k) { return this.attributes[k]; }
   setDrawRange(s, c) { this.drawRange = { start: s, count: c }; }
   dispose() {}
  }
  class MeshBasicMaterial {
   constructor(opts = {}) { Object.assign(this, opts); }
   dispose() {}
  }
  class SpriteMaterial {
   constructor(opts = {}) { Object.assign(this, opts); }
   dispose() {}
  }
  class Mesh {
   constructor(g, m) { this.geometry = g; this.material = m; this.visible = true; this.renderOrder = 0; }
  }
  class Sprite {
   constructor(m) {
    this.material = m; this.visible = true; this.renderOrder = 0;
    this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
    this.scale = { x: 1, y: 1, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
   }
  }
  class Group {
   constructor() { this.children = []; this.visible = true; }
   add(...xs) { this.children.push(...xs); }
  }
  class CanvasTexture {
   constructor(canvas) { this.image = canvas; this.disposed = false; }
   dispose() { this.disposed = true; disposedTextures.push(this); }
  }
  THREE = {
   Vector3: Vec3, Color: Col, BufferAttribute, BufferGeometry, MeshBasicMaterial, SpriteMaterial,
   Mesh, Sprite, Group, CanvasTexture, DoubleSide: 2, DynamicDrawUsage: 35048, SRGBColorSpace: 'srgb',
   LinearFilter: 1006
  };
  scene = {
   children: [],
   add(...xs) { this.children.push(...xs); },
   remove(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); }
  };
 }

 const camDir = { x: -0.6, y: -0.5, z: -0.6 };
 const ctx = vm.createContext({
  console, Math, Object, Array, Set, Map, Uint8Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, RegExp, URL, URLSearchParams,
  performance: { now: () => fakeNow },
  THREE, scene,
  camera: {
   top: 5.8, bottom: -5.8, zoom: 1,
   getWorldDirection(v) { v.set(camDir.x, camDir.y, camDir.z); return v; }
  },
  cameraRig: { x: 0, z: 0, yaw: Math.atan2(16, 20), span: 16.6 },
  cameraFollow: { active: false },
  playableView: { left: 0, top: 0, w: 1280, h: 720 },
  fxCtx,
  window: { VEILWARDS_BUILD_MODE: 'solo', localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop },
  document: {
   hidden: false,
   getElementById: $,
   createElement: (tag) => {
    if (tag === 'canvas') {
     return {
      width: 0, height: 0,
      getContext: () => ({
       scale: noop, beginPath: noop, roundRect: noop, fill: noop, stroke: noop,
       fillRect: noop, strokeRect: noop, fillText: noop,
       measureText: (t) => ({ width: String(t || '').length * 6.5 })
      })
     };
    }
    return makeEl('anon');
   },
   querySelectorAll: () => [],
   querySelector: () => null,
   addEventListener: noop
  },
  location: { href: 'http://localhost/', search: '' },
  $, BUILD_MODE: 'solo', toastEl: makeEl('toast'),
  selectedSquadIds: new Set(), heroFocusSessions: new Map(),
  individualVisuals: new Map(),
  usesOccupationAnimation: () => false,
  individualSoldierPose: () => null,
  formationLayout: (s) => ({
   soldiers: [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]],
   hero: [0, 0]
  }),
  formationMemberOffset: (_s, off) => ({ x: off[0], z: off[1] }),
  turnHopHeight: () => 0,
  tileCompressionAt: () => 0,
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
  shadowInk: {}, shadowsEnabled: true, activeRenderResolution: () => 'auto'
 });

 for (const p of [
  '02_terrain_state_draft_and_shop.part',
  '03_pathfinding_ai_and_combat.part',
  '03a_combat_effects_and_upgrade_registry.part',
  '03b_hero_focus.part',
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
 const part04 = readPart('04_world_camera_and_rendering.part');
 const ocStart = part04.indexOf('const OCCLUSION_ALPHA=');
 const ocEnd = part04.indexOf('// All object outlines and cast/received shadows now belong to Three.js.', ocStart);
 assert.ok(ocStart > 0 && ocEnd > ocStart, 'Could not locate occlusion + ENV slice in part 04');
 vm.runInContext(part04.slice(ocStart, ocEnd), ctx, { filename: '04_occlusion_env_slice.part' });

 const ringStart = part04.indexOf('const UNIT_RING_32_COS=');
 const ringEnd = part04.indexOf('function drawSelectedUnitCircle(){', ringStart);
 assert.ok(ringStart > 0 && ringEnd > ringStart, 'Could not locate ground ring + world marker slice in part 04');
 vm.runInContext(part04.slice(ringStart, ringEnd), ctx, { filename: '04_world_markers_slice.part' });

 vm.runInContext('state = makeState();', ctx);
 return {
  ctx, fxDraws, disposedTextures,
  setNow: (ms) => { fakeNow = ms; },
  advanceNow: (ms) => { fakeNow += ms; },
  setCamDir: (x, y, z) => { camDir.x = x; camDir.y = y; camDir.z = z; },
  run: (code) => vm.runInContext(code, ctx),
  plain: (v) => JSON.parse(JSON.stringify(v))
 };
}

test('ENV-INT-01-P03-C02: occlusionSamples strictly includes all living non-retired friendly units across all owners (selected/unselected) and excludes enemies, dead, retired, and markers', () => {
 const h = createC02Harness();
 h.run(`
  startAct1Campaign({ players: [0, 1, 2, 3], startingGold: 50 });
  state.phase = 'combat';
  // Add living enemies (active + dormant exist on Beachhead)
  spawn({ kind: 'brute', side: 0, position: { x: 18, z: 10 } });
  // Ensure 4 owners each have squads, and mark one owner-1 squad dead and one owner-2 squad retired
  const sOwner1 = state.squads.find(s => s.owner === 1);
  const sOwner2 = state.squads.find(s => s.owner === 2);
  sOwner1.alive = false; sOwner1.hp = 0;
  sOwner2.retired = true;
  // Clear selection completely (unselected friendly units MUST still trigger!)
  selectedSquadIds.clear();
 `);

 const info = h.plain(h.run(`(() => {
  const livingActiveFriendly = state.squads.filter(s => s.alive && !s.retired);
  const expectedCount = livingActiveFriendly.reduce((acc, s) => acc + s.soldiers + (s.archetype !== 'regiment' ? 1 : 0), 0);
  const samples = occlusionSamples();
  // Verify NO sample is near the spawned enemy at (18, 10)
  const enemyX = 18 - MAP_CENTER.x, enemyZ = 10 - (H - 1) / 2;
  const nearEnemy = samples.some(([x, _y, z]) => Math.hypot(x - enemyX, z - enemyZ) < 1.2);
  // Now kill/retire ALL friendly squads and leave living enemies + objectives/camps -> MUST produce 0 samples
  for (const s of state.squads) { s.alive = false; }
  const enemyOnlySamples = occlusionSamples();
  return { expectedCount, sampleCount: samples.length, nearEnemy, enemyOnlyCount: enemyOnlySamples.length, enemiesAlive: state.enemies.filter(e => e.hp > 0).length };
 })()`));

 assert.ok(info.expectedCount > 0, 'Expected living friendly samples across unselected multi-owner squads');
 assert.equal(info.sampleCount, info.expectedCount, 'occlusionSamples must match exact living non-retired friendly figure count');
 assert.equal(info.nearEnemy, false, 'Enemy figure must NOT appear in occlusionSamples');
 assert.ok(info.enemiesAlive > 0, 'Battlefield still has living enemies and world objectives');
 assert.equal(info.enemyOnlyCount, 0, 'Enemies and objective markers alone must produce 0 occlusion samples');
});

test('ENV-INT-01-P03-C02: per-instance tree & per-site architecture occlusion isolation, smooth fade/restore, camera-movement rescan, and map-switch clearing', () => {
 const h = createC02Harness({ withThreeStub: true });
 h.run(`
  startAct1Campaign({ players: [0], startingGold: 30 });
  state.phase = 'combat';
  // Place single friendly squad at tile (10, 10) -> world (-10, y, 0) on 41x21 Beachhead
  state.squads = [state.squads[0]];
  state.squads[0].x = 10; state.squads[0].z = 10;
  // Camera looks from (+x, +y, +z) toward (-x, -y, -z), so ray from unit to camera goes along (+0.6, +0.5, +0.6)
  const wx = 10 - MAP_CENTER.x, wz = 10 - (H - 1) / 2;
  envPresentation = {
   key: 'test',
   occluders: [
    // Tree A: directly in front of unit along ray (+0.6, +0.5, +0.6)
    { id: 'nat:grove:0', kind: 'nature', min: [wx + 0.4, 0, wz + 0.4], max: [wx + 2.0, 2.7, wz + 2.0], boxes: [{ min: [wx + 0.5, 0, wz + 0.5], max: [wx + 1.9, 2.7, wz + 1.9] }] },
    // Tree B: nearby neighbor NOT obstructing ray
    { id: 'nat:grove:1', kind: 'nature', min: [wx + 3.5, 0, wz - 3.5], max: [wx + 5.0, 2.7, wz - 2.0], boxes: null },
    // Tree C: directly BEHIND unit (opposite of camera ray) -> must stay opaque!
    { id: 'nat:grove:2', kind: 'nature', min: [wx - 2.2, 0, wz - 2.2], max: [wx - 0.6, 2.7, wz - 0.6], boxes: null },
    // Architecture gate with solid jambs but open center along ray -> ray hits open center, misses jamb boxes -> MUST NOT fade!
    { id: 'arch:site:open-gate', kind: 'arch', min: [wx + 0.4, 0, wz + 0.4], max: [wx + 2.4, 2.4, wz + 2.4], boxes: [
     { min: [wx + 2.1, 0, wz + 0.4], max: [wx + 2.4, 2.4, wz + 0.7] },
     { min: [wx + 0.4, 0, wz + 2.1], max: [wx + 0.7, 2.4, wz + 2.4] }
    ] }
   ]
  };
 `);

 // Step occlusion updates -> ONLY Tree A fades toward OCCLUSION_ALPHA (0.33)
 for (let i = 0; i < 15; i++) {
  h.advanceNow(50);
  h.run('updateTerrainOcclusion();');
 }
 const mid = h.plain(h.run(`({
  a: envPropViewOpacity('nat:grove:0'),
  b: envPropViewOpacity('nat:grove:1'),
  c: envPropViewOpacity('nat:grove:2'),
  gate: envPropViewOpacity('arch:site:open-gate')
 })`));
 assert.ok(mid.a <= 0.36, `Obstructing Tree A must fade near 0.33, got ${mid.a}`);
 assert.equal(mid.b, 1, 'Non-obstructing neighbor Tree B must remain opaque');
 assert.equal(mid.c, 1, 'Tree C behind the unit must remain opaque');
 assert.equal(mid.gate, 1, 'Open gate whose solid jamb sub-boxes miss the ray must NOT false-fade');

 // Move camera yaw so ray points opposite direction -> Tree A restores cleanly to 1.0 and Tree C fades!
 h.setCamDir(0.6, -0.5, 0.6); // camera looks +x,+z -> ray to camera is (-0.6,+0.5,-0.6) hitting Tree C!
 h.run('cameraRig.yaw += 3.14159;');
 for (let i = 0; i < 20; i++) {
  h.advanceNow(50);
  h.run('updateTerrainOcclusion();');
 }
 const rotated = h.plain(h.run(`({
  a: envPropViewOpacity('nat:grove:0'),
  c: envPropViewOpacity('nat:grove:2'),
  hasA: envPropOpacity.has('nat:grove:0')
 })`));
 assert.equal(rotated.a, 1, 'Tree A must restore fully to 1.0 after camera rotation clears obstruction');
 assert.equal(rotated.hasA, false, 'Restored Tree A must be pruned from envPropOpacity map');
 assert.ok(rotated.c <= 0.36, `Tree C now in front of camera must fade near 0.33, got ${rotated.c}`);

 // Map switch MUST immediately clear all occlusion state with zero inherited fade
 h.run(`
  envPresentation = { key: 'wilderness-a', occluders: [] };
  activeMapId = 'act1-wilderness-a-w01-55x25';
  updateTerrainOcclusion();
 `);
 const afterSwitch = h.plain(h.run(`({
  propMapSize: envPropOpacity.size,
  cliffMapSize: occluderOpacity.size,
  c: envPropViewOpacity('nat:grove:2')
 })`));
 assert.equal(afterSwitch.propMapSize, 0, 'Map switch must clear envPropOpacity');
 assert.equal(afterSwitch.cliffMapSize, 0, 'Map switch must clear occluderOpacity');
 assert.equal(afterSwitch.c, 1, 'No inherited opacity from previous battlefield');
});

test('ENV-INT-01-P03-C02: 3D depth-tested worldMarkerRenderer owns objective/site/camp/extraction rings & billboards, skips 2D world overlays while preserving off-screen HUD & context-loss cleanup', () => {
 const h = createC02Harness({ withThreeStub: true });
 h.run(`
  startAct1Campaign({ players: [0], startingGold: 20 });
  state.phase = 'combat';
  // Put one objective partially captured so progress arc is active too!
  const obj = state.pointControl.objectives[0];
  obj.progress = obj.capacity * 0.5;
  obj.friendlyPowerEffective = 1;
  syncBattlefieldWorldMarkers();
 `);
 const st = h.plain(h.run('worldMarkerRendererStats()'));
 assert.equal(st.ready, true);
 assert.equal(st.mounted, true);
 assert.equal(st.baseDepthTest, true, 'Marker base rings must be depth-tested');
 assert.equal(st.baseDepthWrite, false, 'Marker base rings must not write depth');
 assert.equal(st.brightDepthTest, true, 'Marker bright rings/arcs must be depth-tested');
 assert.equal(st.brightDepthWrite, false);
 assert.ok(st.baseRenderOrder < 7 && st.brightRenderOrder < 7, 'Objective ground rings must sort beneath selection rings (7/8)');
 assert.equal(st.labelDepthTest, true, 'World marker labels must be depth-tested');
 assert.equal(st.labelDepthWrite, false);
 assert.equal(st.labelRenderOrder, 9, 'World marker labels (9) must sort before faded occluders (10)');
 assert.ok(st.counts.rings >= 5, `Expected objective + camp + extraction rings, got ${st.counts.rings}`);
 assert.equal(st.counts.arcs, 1, 'Expected 1 active progress arc');
 assert.ok(st.counts.labels >= 5, `Expected objective + camp + extraction 3D billboards, got ${st.counts.labels}`);

 // Second sync with unchanged labels must reuse cached textures (0 new texture allocations)
 const cacheCount1 = st.cachedLabelTextures;
 h.run('syncBattlefieldWorldMarkers();');
 const cacheCount2 = h.run('worldMarkerRendererStats().cachedLabelTextures');
 assert.equal(cacheCount2, cacheCount1, 'Label texture cache must be reused across frames without per-frame allocation');

 // 2D overlays must NOT paint world-anchored objective/camp rings or labels when 3D markers are active,
 // while still emitting off-screen viewport edge indicators if an objective/enemy is off-screen!
 h.fxDraws.length = 0;
 h.run(`
  // Move camera far west so eastern objectives project off-screen for Step 4 edge indicator check
  playableView.w = 400; playableView.h = 300;
  drawPointControlOverlay(1);
  drawAct1CampaignOverlay(1);
 `);
 const worldLabelDrawnIn2D = h.fxDraws.some(d => d.includes('MAIN') || d.includes('Trail Aid') || d.includes('Landing'));
 assert.equal(worldLabelDrawnIn2D, false, '2D fxCtx must NOT draw world-anchored objective/camp labels when 3D markers are active');
 const offscreenEdgeDrawn = h.fxDraws.some(d => d.startsWith('text:R★') || d.startsWith('text:T'));
 assert.equal(offscreenEdgeDrawn, true, 'Legitimate off-screen HUD viewport edge indicators must remain active on 2D fxCtx');

 // Context loss cleanup disposes cached textures and nulls renderer cleanly
 h.run('releaseWorldMarkerResources();');
 assert.equal(h.run('worldMarkerRenderer'), null);
 assert.equal(h.run('worldMarkerLabelCache.size'), 0);
 assert.ok(h.disposedTextures.length >= cacheCount1, 'All cached label CanvasTextures must be disposed on context loss');
});

test('ENV-INT-01-P03-C02: preserves compatibility guard (v4 / proto 438), buildId ENV-INT-01-P03-C02, and 4-node authored validator PASS', () => {
 const buildPy = readFileSync(join(ROOT, 'build.py'), 'utf8');
 assert.match(buildPy, /EXPERIMENTAL_BUILD_ID\s*=\s*"ENV-INT-01-P03-C02"/);
 const h = createC02Harness();
 assert.equal(h.run('CAMPAIGN_PROG_VERSION'), 4);
 const all = h.plain(h.run('validateAllAuthoredBattlefieldLayouts()'));
 assert.equal(all.ok, true);
 assert.equal(all.nodeCount, 4);
 for (const r of Object.values(all.reports)) {
  assert.equal(r.blocking.length, 0);
 }
});
