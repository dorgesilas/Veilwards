import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function loadC02Context() {
 const src07g = readPart('07g_act1_campaign.part');
 const mStart = src07g.indexOf('const AUTHORED_LAYOUT_SCHEMA_VERSION');
 const mEnd = src07g.indexOf('});', src07g.indexOf('const AUTHORED_BATTLEFIELD_LAYOUTS')) + 3;
 const layoutsSnippet = src07g.slice(mStart, mEnd);

 const part04 = readPart('04_world_camera_and_rendering.part');
 const spStart = part04.indexOf('const ENV_PRESENTATION_SPECS=');
 const spEnd = part04.indexOf('const ENV_NATURE_SEASON_TINTS=', spStart);
 const specsSnippet = part04.slice(spStart, spEnd);

 const ctx = vm.createContext({
  Math, Number, Object, Array, Set, Map, Uint8ClampedArray, Uint8Array, Float32Array, JSON, String, Boolean, Error,
  performance: { now: () => 0 },
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  ACT1_CAMPAIGN_CONFIG: { medicalHealRadius: 2.5, campInteractRadius: 2.8, physicalInteractRadius: 2.4, innerExtractionRadius: 2.6, rallyExtractionRadius: 4.8 },
  console
 });
 vm.runInContext(layoutsSnippet + '\nthis.AUTHORED_BATTLEFIELD_LAYOUTS = AUTHORED_BATTLEFIELD_LAYOUTS;', ctx);
 vm.runInContext(specsSnippet + '\nthis.ENV_PRESENTATION_SPECS = ENV_PRESENTATION_SPECS;', ctx);
 vm.runInContext(readPart('04d_prop_landmarks.part'), ctx);
 return ctx;
}

test('PROP-01-P02-C02: preserves exact C01 prop placements (90 total: 21/21/24/24), 11/11 solid footprints, and C01 camp palette softening', () => {
 const src07g = readPart('07g_act1_campaign.part');
 const mStart = src07g.indexOf('const AUTHORED_LAYOUT_SCHEMA_VERSION');
 const mEnd = src07g.indexOf('});', src07g.indexOf('const AUTHORED_BATTLEFIELD_LAYOUTS')) + 3;
 const layoutsSnippet = src07g.slice(mStart, mEnd);

 const loadProps = (src04d) => {
  const c = vm.createContext({
   Math, Number, Object, Array, Set, Map, JSON, String, Boolean, Error,
   clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
   ACT1_CAMPAIGN_CONFIG: { medicalHealRadius: 2.5, campInteractRadius: 2.8, physicalInteractRadius: 2.4, innerExtractionRadius: 2.6, rallyExtractionRadius: 4.8 }
  });
  vm.runInContext(layoutsSnippet + '\nthis.AUTHORED_BATTLEFIELD_LAYOUTS = AUTHORED_BATTLEFIELD_LAYOUTS;', c);
  vm.runInContext(src04d, c);
  const out = {};
  for (const l of Object.values(c.AUTHORED_BATTLEFIELD_LAYOUTS)) {
   out[l.field.id] = JSON.parse(JSON.stringify(c.resolveAuthoredEnvPropPlacements(l.field.id)));
  }
  return out;
 };

 const c01Src = execSync('git show 1b647ba29bae12d11d274373c98ca78d3288352d:src/engine/04d_prop_landmarks.part', { cwd: ROOT, encoding: 'utf8' });
 const c02Src = readPart('04d_prop_landmarks.part');
 const pC01 = loadProps(c01Src);
 const pC02 = loadProps(c02Src);

 assert.deepEqual(pC02, pC01, 'C02 must keep all 90 C01 prop placements and 11 solid footprints byte-for-byte unchanged');
 const counts = Object.values(pC02).map(arr => arr.length);
 assert.deepEqual(counts, [21, 21, 24, 24]);
 assert.equal(counts.reduce((a, b) => a + b, 0), 90);
 const solids = Object.values(pC02).flat().filter(p => p.passability === 'solid');
 assert.equal(solids.length, 11);
});

test('PROP-01-P02-C02: genuine local curved baselines, varied orientations, clear terrain placement, and TREASURE semantic mapping (excluding Raider Camps)', () => {
 const ctx = loadC02Context();
 const expectedByNode = {
  'beachhead-env-p05-v01': ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'A', 'TREASURE'],
  'wilderness-w01-env-v01': ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A', 'TREASURE'],
  'wilderness-w02-env-v01': ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A', 'TREASURE'],
  'eastern-front-env-p05-v01': ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A', 'B', 'TREASURE']
 };

 for (const layout of Object.values(ctx.AUTHORED_BATTLEFIELD_LAYOUTS)) {
  const envId = layout.field.id;
  const spec = ctx.ENV_PRESENTATION_SPECS[envId];
  const recs = JSON.parse(JSON.stringify(ctx.resolveAct1AtlasInscriptions(envId)));
  assert.deepEqual(recs.map(r => r.text), expectedByNode[envId], `Unexpected C02 inscription list on ${envId}`);

  // Excluded non-treasure optional clearance sites must never be stamped
  const targetIds = new Set(recs.map(r => r.targetId));
  for (const s of layout.sites || []) {
   if (s.kind === 'treasure') assert.ok(targetIds.has(s.id), `Missing TREASURE inscription for ${s.id}`);
   else assert.ok(!targetIds.has(s.id), `Non-treasure optional site ${s.id} (${s.kind}) must not receive an inscription`);
  }

  // Multi-character labels must genuinely curve along local paths with modest bends (not one uniform angle)
  const curvedRecs = recs.filter(r => r.text.length > 1);
  const singleRecs = recs.filter(r => r.text.length === 1);
  const uniqueAngles = new Set();
  for (const r of curvedRecs) {
   assert.equal(r.curved, true, `${r.id} (${r.text}) must have genuine curved baseline`);
   assert.ok(r.sagitta >= 0.04 && r.sagitta <= 0.75, `${r.id} sagitta out of natural cartographic bounds: ${r.sagitta}`);
   assert.ok(r.bendDeg >= 4 && r.bendDeg <= 48, `${r.id} bendDeg out of readable range: ${r.bendDeg}`);
   assert.ok(r.arcLength >= 2.8 && r.arcLength <= 4.6, `${r.id} arcLength out of compact range: ${r.arcLength}`);
   uniqueAngles.add(Math.round(r.angleDeg / 4));
  }
  assert.ok(uniqueAngles.size >= 3, `Expected varied local orientations on ${envId}, got angles: ${curvedRecs.map(r => r.angleDeg).join(', ')}`);

  // Single capture letters use local road/terrain tangent with no artificial curvature
  for (const r of singleRecs) {
   assert.equal(r.curved, false, `Single capture letter ${r.id} must not be artificially curved`);
   assert.equal(r.curve, null);
  }

  // Verify no curve sample point lands on a cliff cell or out of bounds
  const cliffCells = new Set();
  for (const [row, _top, ...spans] of spec.cliffs || []) {
   for (let j = 0; j < spans.length; j++) {
    for (let x = spans[j][0]; x <= spans[j][1]; x++) cliffCells.add(`${x},${row + j}`);
   }
  }
  for (const r of recs) {
   const pts = r.curve ? ctx.envAtlasBezierTable(r.curve, 16).pts : [{ x: r.x, z: r.z }];
   for (const pt of pts) {
    assert.ok(pt.x >= 2 && pt.x <= layout.field.w - 1.5, `${r.id} x out of clear terrain bounds: ${pt.x}`);
    assert.ok(pt.z >= 1 && pt.z <= layout.field.h - 1.2, `${r.id} z out of clear terrain bounds: ${pt.z}`);
    const cellKey = `${Math.round(pt.x)},${Math.round(pt.z)}`;
    assert.equal(cliffCells.has(cellKey), false, `${r.id} overlaps cliff cell ${cellKey}`);
   }
  }
 }
});

test('PROP-01-P02-C02: true Photoshop Overlay pixel blending preserves substrate hue & tonal variation across sand/grass/stone transitions', () => {
 const ctx = loadC02Context();

 // 1. Verify exact Photoshop Overlay channel equation
 assert.ok(Math.abs(ctx.envOverlayBlendChannel(0.25, 0.0) - 0.0) < 1e-6);
 assert.ok(Math.abs(ctx.envOverlayBlendChannel(0.75, 0.0) - 0.5) < 1e-6);
 assert.ok(Math.abs(ctx.envOverlayBlendChannel(0.75, 1.0) - 1.0) < 1e-6);
 assert.ok(Math.abs(ctx.envOverlayBlendChannel(0.25, 1.0) - 0.5) < 1e-6);
 assert.ok(Math.abs(ctx.envOverlayBlendChannel(0.60, 0.5) - 0.60) < 1e-6);

 // 2. Run envBakeTerrainAtlasInscriptions on a real RGBA pixel buffer spanning sand (left) and grass (right)
 const w = 41, h = 21, texels = 20;
 const cw = w * texels, ch = h * texels;
 const terrainBuf = new Uint8ClampedArray(cw * ch * 4);
 // Left half x < 8*texels: warm Beachhead sand (#ddc69c = 221,198,156); right half: Vale grass (#849469 = 132,148,105)
 for (let y = 0; y < ch; y++) {
  for (let x = 0; x < cw; x++) {
   const i = (y * cw + x) * 4;
   const isSand = x < Math.round(8.8 * texels);
   terrainBuf[i]     = isSand ? 221 : 132;
   terrainBuf[i + 1] = isSand ? 198 : 148;
   terrainBuf[i + 2] = isSand ? 156 : 105;
   terrainBuf[i + 3] = 255;
  }
 }

 // Provide a real pixel-backed mask canvas stub so every glyph draws a solid 10x10 alpha stamp along its curve
 ctx.document = {
  createElement() {
   const c = { width: 0, height: 0 };
   let buf = null;
   c.getContext = () => ({
    font: '', fillStyle: '', textAlign: 'center', textBaseline: 'middle',
    _tx: 0, _ty: 0, _stack: [],
    clearRect() { buf = new Uint8ClampedArray(c.width * c.height * 4); },
    measureText(s) { return { width: String(s).length * 14 }; },
    save() { this._stack.push([this._tx, this._ty]); },
    restore() { const p = this._stack.pop() || [0, 0]; this._tx = p[0]; this._ty = p[1]; },
    translate(x, y) { this._tx += x; this._ty += y; },
    rotate() {},
    fillText() {
     if (!buf) buf = new Uint8ClampedArray(c.width * c.height * 4);
     const cx = Math.round(this._tx), cy = Math.round(this._ty);
     for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
       const px = cx + dx, py = cy + dy;
       if (px >= 0 && px < c.width && py >= 0 && py < c.height) {
        const idx = (py * c.width + px) * 4;
        buf[idx] = 255; buf[idx + 1] = 255; buf[idx + 2] = 255; buf[idx + 3] = 255;
       }
      }
     }
    },
    getImageData(x0, y0, sw, sh) {
     return { data: buf || new Uint8ClampedArray(sw * sh * 4), width: sw, height: sh };
    }
   });
   return c;
  }
 };

 const g = {
  canvas: { width: cw, height: ch },
  getImageData(x0, y0, sw, sh) {
   const out = new Uint8ClampedArray(sw * sh * 4);
   for (let y = 0; y < sh; y++) {
    const srcOff = ((y0 + y) * cw + x0) * 4;
    out.set(terrainBuf.subarray(srcOff, srcOff + sw * 4), y * sw * 4);
   }
   return { data: out, width: sw, height: sh };
  },
  putImageData(img, x0, y0) {
   for (let y = 0; y < img.height; y++) {
    const dstOff = ((y0 + y) * cw + x0) * 4;
    terrainBuf.set(img.data.subarray(y * img.width * 4, (y + 1) * img.width * 4), dstOff);
   }
  }
 };

 const envData = ctx.AUTHORED_BATTLEFIELD_LAYOUTS.beachhead.field;
 const spec = ctx.ENV_PRESENTATION_SPECS[envData.id];
 // C03 keeps C02's full bake recoverable, but ships only the objective layer.
 const current = ctx.envBakeTerrainAtlasInscriptions(g, envData, spec, texels).stats();
 assert.deepEqual(Array.from(current.atlasLabels,l=>l.text),['A']);
 assert.ok(current.atlasInkedPixels > 0);
 const baked = ctx.envBakeTerrainAtlasInscriptions(g, envData, spec, texels, ctx.resolveAct1AtlasInscriptions(envData.id));
 const stats = baked.stats();

 assert.equal(stats.atlasMode, 'terrain-overlay-baked');
 assert.equal(stats.atlasBlendMode, 'overlay');
 assert.equal(stats.atlasDraws, 0);
 assert.equal(stats.atlasTextures, 0);
 assert.equal(stats.atlasTris, 0);
 assert.equal(stats.atlasCameraFlip, false);
 assert.equal(stats.atlasInscriptions, 5);
 assert.ok(stats.atlasInkedPixels > 200, `Expected real inked pixels, got ${stats.atlasInkedPixels}`);

 // BASE CAMP curve spans x=6.25..9.55 -> crosses the x=8.2 sand/grass boundary!
 const baseCamp = stats.atlasLabels.find(l => l.targetId === 'bh-west-extract');
 assert.ok(baseCamp.substrateProof, 'Expected substrate proof for BASE CAMP');
 assert.ok(baseCamp.substrateProof.deltaLuma > 0.06 && baseCamp.substrateProof.deltaLuma < 0.30, `Expected restrained darkening, got dL=${baseCamp.substrateProof.deltaLuma}`);
 assert.ok(baseCamp.substrateProof.beforeLumaSpan > 0.15, `Expected sand/grass contrast underneath BASE CAMP, got ${baseCamp.substrateProof.beforeLumaSpan}`);
 assert.ok(baseCamp.substrateProof.afterLumaSpan > 0.12, `Expected substrate contrast preserved through Overlay ink, got ${baseCamp.substrateProof.afterLumaSpan}`);

 // Verify compatibility & build ID
 const buildPy = readFileSync(join(ROOT, 'build.py'), 'utf8');
 assert.match(buildPy, /BUILD_ID\s*=\s*"v4\.49"/);
 assert.match(buildPy, /EXPERIMENTAL_BUILD_ID\s*=\s*"PROP-01-P02-C06"/);
 assert.match(readPart('06_multiplayer_transport_and_sync.part'), /const PROTOCOL=438;/);
 assert.match(readPart('06_multiplayer_transport_and_sync.part'), /wireVersion:10|const WIRE_VERSION=10|v:10/);
 assert.match(readPart('07g_act1_campaign.part'), /const CAMPAIGN_PROG_VERSION=4;/);
 assert.match(readPart('07g_act1_campaign.part'), /const CAMPAIGN_ROUTE_VERSION=1;/);
});

test('C03 camp fade footprint rotates with the baseline and retains a boundary margin',()=>{
 const ctx=loadC02Context();
 const label={x:10,z:5,tx:0,tz:1,halfLength:2,occupied:false};
 const squad={alive:true,x:10,z:7};
 assert.ok(ctx.campLetterOccupied(label,[squad],[]));
 squad.x=10.75;
 assert.equal(ctx.campLetterOccupied(label,[squad],[]),false);
 label.occupied=true;
 assert.ok(ctx.campLetterOccupied(label,[squad],[]));
 squad.retired=true;
 assert.equal(ctx.campLetterOccupied(label,[squad],[{x:10,z:5,hp:0}]),false);
 assert.ok(ctx.campLetterOccupied(label,[],[{x:10,z:5,hp:2}]));
});

test('C03 all camp glyphs fit their shared texture, including R, W and D on four-camp maps',()=>{
 const ctx=loadC02Context();
 const ink=new Set();
 let mesh;
 ctx.document={createElement:()=>({getContext:()=>({
  measureText:t=>({width:t.length*60}),
  fillText(ch,x,y){ink.add(ch);assert.ok(x>0&&x<640&&y>0&&y<512);}
 })})};
 ctx.world=(...p)=>p;
 ctx.envSurfaceHeight=()=>0;
 ctx.THREE={
  BufferGeometry:class{setAttribute(key,value){this[key]=value;}setIndex(i){this.index=i;}},
  Float32BufferAttribute:class{constructor(values){this.array=values;}setUsage(){return this;}},
  CanvasTexture:class{},MeshBasicMaterial:class{},
  Mesh:class{constructor(geometry){this.geometry=geometry;}}
 };
 for(const layout of Object.values(ctx.AUTHORED_BATTLEFIELD_LAYOUTS)){
  ink.clear();
  const batch=ctx.envBuildCampLetters(layout.field,{add:m=>{mesh=m;}});
  const letters=batch.stats().labels.map(l=>l.text).join('').replaceAll(' ','');
  assert.deepEqual(ink,new Set(letters));
  assert.equal(mesh.geometry.index.length,letters.length*6);
  assert.ok(mesh.geometry.uv.array.every(value=>value>0&&value<1));
  if(layout.field.id!=='beachhead-env-p05-v01')assert.ok(letters.includes('FORWARD'));
 }
});

test('PROP-01-P02-C05: solid walnut cartographic sky ink (~150% scale & elevation, zero outline, +Y normal), stronger bounded parallax, and A/B terrain shadow batch', () => {
 const ctx = loadC02Context();
 const addedMeshes = [];
 let strokeCalls = 0;
 ctx.document = { createElement: () => ({ getContext: () => ({
  measureText: t => ({ width: t.length * 60 }),
  strokeText() { strokeCalls++; },
  fillText() {}
 }) }) };
 ctx.world = (x, y, z) => [x - 20, y, z - 10];
 ctx.envSurfaceHeight = (x, z) => 0.1 + 0.01 * x;
 ctx.THREE = {
  BufferGeometry: class { setAttribute(k, v) { this[k] = v; } setIndex(i) { this.index = i; } },
  Float32BufferAttribute: class { constructor(v) { this.array = v; } setUsage() { return this; } },
  CanvasTexture: class { dispose() {} },
  MeshBasicMaterial: class { constructor(opts) { Object.assign(this, opts); } },
  Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; this.visible = true; } }
 };
 const seenElevations = new Set();
 for (const layout of Object.values(ctx.AUTHORED_BATTLEFIELD_LAYOUTS)) {
  addedMeshes.length = 0;
  const batch = ctx.envBuildCampLetters(layout.field, { add: m => { addedMeshes.push(m); } });
  assert.equal(addedMeshes.length, 2, 'Expected shared shadow mesh + shared sky lettering mesh');
  const [shadowMesh, mesh] = addedMeshes;
  const statsA = batch.stats();
  assert.equal(statsA.variant, 'A');
  assert.equal(statsA.plane, 'horizontal-xz');
  assert.deepEqual([...statsA.normal], [0, 1, 0]);
  assert.equal(statsA.colorHex, '#62452e');
  assert.equal(statsA.outlined, false);
  assert.ok(statsA.worldScale >= 1.45 && statsA.worldScale <= 1.65);
  assert.ok(statsA.idleAlpha >= 0.55 && statsA.idleAlpha <= 0.65);
  assert.ok(statsA.occupiedAlpha >= 0.08 && statsA.occupiedAlpha <= 0.12);
  assert.equal(statsA.shadow.enabled, false);
  assert.equal(statsA.shadow.draws, 0);
  assert.equal(shadowMesh.visible, false);
  assert.equal(shadowMesh.material.map, mesh.material.map, 'Shadow batch must reuse the exact same glyph atlas texture');
  assert.ok(statsA.parallax.gain >= 0.06 && statsA.parallax.gain <= 0.08);
  assert.ok(statsA.parallax.cap >= 0.60 && statsA.parallax.cap <= 0.75);

  // Switch to Variant B: enables shared shadow batch (1 draw, 8-12% opacity) without extra textures
  batch.setVariant('B');
  const statsB = batch.stats();
  assert.equal(statsB.variant, 'B');
  assert.equal(statsB.shadow.enabled, true);
  assert.equal(statsB.shadow.draws, 1);
  assert.ok(statsB.shadow.opacity >= 0.08 && statsB.shadow.opacity <= 0.12);
  assert.equal(shadowMesh.visible, true);
  batch.setVariant('A');

  const pos = mesh.geometry.position.array;
  const idx = mesh.geometry.index;
  for (const label of statsA.labels) {
   assert.ok(label.elevation >= 3.6 && label.elevation <= 4.6, `${label.targetId} elevation ${label.elevation}`);
   assert.ok(label.glyphWorldSize >= 0.85, `${label.targetId} world glyph size ${label.glyphWorldSize} must be ~150% of C04`);
   assert.ok(label.halfHeight > 0.62, `${label.targetId} occupancy halfHeight must scale for larger glyphs`);
   seenElevations.add(label.elevation);
   // Every vertex of a label must sit on the exact same horizontal plane y = label.y (zero tilt)
   for (let v = label.start; v < label.end; v++) {
    assert.ok(Math.abs(pos[v * 3 + 1] - label.y) < 1e-6, `Vertex ${v} tilted out of horizontal XZ plane`);
   }
  }
  // Every sky triangle's geometric cross-product normal must point strictly +Y (0, +1, 0)
  for (let t = 0; t < idx.length; t += 3) {
   const i0 = idx[t] * 3, i1 = idx[t + 1] * 3, i2 = idx[t + 2] * 3;
   const ax = pos[i1] - pos[i0], ay = pos[i1 + 1] - pos[i0 + 1], az = pos[i1 + 2] - pos[i0 + 2];
   const bx = pos[i2] - pos[i0], by = pos[i2 + 1] - pos[i0 + 1], bz = pos[i2 + 2] - pos[i0 + 2];
   const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
   const nLen = Math.hypot(nx, ny, nz);
   assert.ok(nLen > 1e-6, 'Degenerate glyph triangle');
   assert.ok(Math.abs(nx / nLen) < 1e-6 && Math.abs(nz / nLen) < 1e-6 && (ny / nLen) > 0.999999,
    `Expected +Y normal, got (${nx/nLen}, ${ny/nLen}, ${nz/nLen})`);
  }
 }
 assert.equal(strokeCalls, 0, 'C05 must completely remove strokeText / outline drawing');
 assert.ok(seenElevations.size >= 5, 'Elevations must be tuned per location rather than one global height');

 // Verify stronger bounded parallax (~2x C04): zero at anchor, faster-than-ground direction, capped <= 0.68, zero drift
 assert.deepEqual([...ctx.campLetterParallaxOffset(5, 3, 5, 3)], [0, 0]);
 const [pxSmall, pzSmall] = ctx.campLetterParallaxOffset(0, 0, 2, 0);
 assert.ok(pxSmall < 0 && Math.abs(pzSmall) < 1e-9, 'Pan +X must shift sky label -X (faster than ground)');
 assert.ok(Math.abs(pxSmall / -2 - 0.066) < 0.004, `Expected ~6.6% gain near anchor, got ${-pxSmall / 2}`);
 const [pxFar, pzFar] = ctx.campLetterParallaxOffset(0, 0, 100, 100);
 assert.ok(Math.hypot(pxFar, pzFar) <= 0.68 + 1e-6 && Math.hypot(pxFar, pzFar) > 0.66, 'Far pan must smoothly saturate at cap');
 assert.deepEqual([...ctx.campLetterParallaxOffset(5, 3, 5, 3)], [0, 0], 'Returning to anchor must have zero drift');

 // Verify occupancy reconciliation covers logical camp anchor, visible projected footprint, enemies, and scaled halfHeight
 const recLabel = { x: 12, z: 14, campX: 6.5, campZ: 7.5, tx: 1, tz: 0, halfLength: 2.5, halfHeight: 0.85, hysteresis: 0.28, parallaxX: -0.45, parallaxZ: 0, visX: 6.2, visZ: 7.2, occupied: false };
 assert.equal(ctx.campLetterOccupied(recLabel, [{ alive: true, x: 6.2, z: 7.95 }], []), true);
 assert.equal(ctx.campLetterOccupied(recLabel, [{ alive: true, x: 6.5, z: 7.5 }], []), true);
 assert.equal(ctx.campLetterOccupied(recLabel, [], [{ hp: 10, x: 6.2, z: 7.2 }]), true);
 assert.equal(ctx.campLetterOccupied(recLabel, [{ alive: true, x: 12, z: 14 }], []), false, 'Offset 3D sky plane coordinate far from camp must not cause false fade');
 assert.equal(ctx.campLetterOccupied(recLabel, [{ alive: true, x: 20, z: 20 }], []), false);
});

test('PROP-01-P02-C06: Landmark Label Studio presets, Arc/S/Wave curves, safe shadow fade, shader blur softness, parallax 0/100/200%, in-place geometry updates, sanitization & JSON export', () => {
 const ctx = loadC02Context();
 // Non-studio default context must report studio disabled
 assert.equal(ctx.isLandmarkLabelStudioEnabled(), false);

 const presets = ctx.exportCampLetterStudioJson().presets;
 const presetA = presets['C05-A'];
 const presetB = presets['C05-B'];

 // Sanitization guards NaN, out-of-range, invalid hex, and invalid curve patterns
 const sanitized = ctx.sanitizeCampLetterSettings({
  writingOpacity: 999,
  occupiedOpacity: -50,
  shadowOpacity: Number.NaN,
  textColor: 'not-a-hex',
  shadowColor: 'ABCDEF',
  fontSizePct: 12,
  floatingHeightPct: 500,
  offsetHorizontal: -9,
  offsetVertical: 8,
  textRotationDeg: 120,
  parallaxPct: -10,
  shadowOffsetX: 99,
  shadowOffsetZ: -99,
  shadowSoftnessPct: 300,
  curveStrengthPct: -250,
  curvePattern: 'spiral',
  shadowEnabled: true
 }, presetB);
 assert.equal(sanitized.writingOpacity, 100);
 assert.equal(sanitized.occupiedOpacity, 0);
 assert.equal(sanitized.shadowOpacity, 10);
 assert.equal(sanitized.textColor, '#62452e');
 assert.equal(sanitized.shadowColor, '#abcdef');
 assert.equal(sanitized.fontSizePct, 50);
 assert.equal(sanitized.floatingHeightPct, 200);
 assert.equal(sanitized.offsetHorizontal, -3);
 assert.equal(sanitized.offsetVertical, 3);
 assert.equal(sanitized.textRotationDeg, 45);
 assert.equal(sanitized.parallaxPct, 0);
 assert.equal(sanitized.shadowOffsetX, 3);
 assert.equal(sanitized.shadowOffsetZ, -3);
 assert.equal(sanitized.shadowSoftnessPct, 200);
 assert.equal(sanitized.curveStrengthPct, -100);
 assert.equal(sanitized.curvePattern, 'arc');

 // Curves: Arc/+100% matches Bezier, 0% is perfectly straight, -100% mirrors, S-curve has 2 alternating lobes, Wave has 3
 const nearStraight = [[0, 0], [2.0, -0.02], [4.0, 0]]; // mirrors fo-west-extract near-straight path
 const curved = [[0, 0], [2.0, 0.50], [4.0, 0]];
 const arcPos = ctx.campLetterBuildCurveTable(curved, 'arc', 100, 72);
 const arcZero = ctx.campLetterBuildCurveTable(curved, 'arc', 0, 72);
 const arcNeg = ctx.campLetterBuildCurveTable(curved, 'arc', -100, 72);
 const arcMidPos = ctx.envAtlasSampleTable(arcPos, arcPos.length / 2);
 const arcMidZero = ctx.envAtlasSampleTable(arcZero, arcZero.length / 2);
 const arcMidNeg = ctx.envAtlasSampleTable(arcNeg, arcNeg.length / 2);
 assert.ok(arcMidPos.z > 0.24 && arcMidPos.z < 0.26, `Arc +100% midpoint z=${arcMidPos.z}`);
 assert.ok(Math.abs(arcMidZero.z) < 1e-6, `Arc 0% must be perfectly flat, got z=${arcMidZero.z}`);
 assert.ok(Math.abs(arcMidNeg.z + arcMidPos.z) < 1e-6, 'Arc -100% must mirror Arc +100%');

 const sCurve = ctx.campLetterBuildCurveTable(nearStraight, 's-curve', 100, 72);
 const sQ1 = sCurve.pts[Math.round(72 * 0.25)];
 const sQ3 = sCurve.pts[Math.round(72 * 0.75)];
 assert.ok(Math.abs(sQ1.z) > 0.25 && Math.abs(sQ3.z) > 0.25, 'S-curve must visibly bend even on near-straight path');
 assert.ok(sQ1.z * sQ3.z < 0, 'S-curve must have alternating opposite lobes');
 assert.ok(sCurve.pts.every(p => p.tx > 0.5), 'S-curve tangents must never invert/flip text');

 const wave = ctx.campLetterBuildCurveTable(nearStraight, 'wave', 100, 72);
 const w1 = wave.pts[Math.round(72 / 6)];
 const w2 = wave.pts[Math.round(72 / 2)];
 const w3 = wave.pts[Math.round((72 * 5) / 6)];
 assert.ok(Math.abs(w1.z) > 0.20 && Math.abs(w2.z) > 0.20 && Math.abs(w3.z) > 0.20, 'Wave must visibly bend with 3 lobes');
 assert.ok(w1.z * w2.z < 0 && w2.z * w3.z < 0 && w1.z * w3.z > 0, 'Wave must alternate + / - / +');
 assert.ok(wave.pts.every(p => p.tx > 0.5), 'Wave tangents must never invert/flip text');

 // Safe shadow fade factor: exact C05 at reset, and preserves shadow visibility when writingOpacity=0%
 assert.ok(Math.abs(ctx.campLetterShadowAlphaForOcc(0, presetB) - 0.10) < 1e-6);
 assert.ok(Math.abs(ctx.campLetterShadowAlphaForOcc(1, presetB) - (0.10 / 0.62) * 0.10) < 1e-6);
 const shadowOnly = { ...presetB, writingOpacity: 0, occupiedOpacity: 0, shadowOpacity: 35 };
 assert.ok(Math.abs(ctx.campLetterShadowAlphaForOcc(0, shadowOnly) - 0.35) < 1e-6, 'Shadow-only test must keep full idle shadow alpha when writingOpacity=0');
 assert.ok(ctx.campLetterShadowAlphaForOcc(1, shadowOnly) > 0.04 && ctx.campLetterShadowAlphaForOcc(1, shadowOnly) < 0.08, 'Shadow-only test must still smoothly dim when occupied');

 // Real shadow softness blur texel curve
 assert.equal(ctx.campLetterShadowBlurTexels(0), 0);
 assert.ok(ctx.campLetterShadowBlurTexels(100) >= 1.4 && ctx.campLetterShadowBlurTexels(100) <= 2.0);
 assert.ok(ctx.campLetterShadowBlurTexels(200) >= 5.5 && ctx.campLetterShadowBlurTexels(200) <= 7.5);

 // Parallax 0% truly disables offset; 200% doubles C05 gain & cap
 assert.deepEqual([...ctx.campLetterParallaxOffset(0, 0, 5, 5, { parallaxPct: 0 })], [0, 0]);
 const [p100] = ctx.campLetterParallaxOffset(0, 0, 2, 0, { parallaxPct: 100 });
 const [p200] = ctx.campLetterParallaxOffset(0, 0, 2, 0, { parallaxPct: 200 });
 assert.ok(Math.abs(p200 / p100 - 2) < 0.05, `Expected ~2x parallax at 200%, got ratio ${p200 / p100}`);

 // Live batch in-place updates, zero rebuild on uniform-only edits, constant glyph scale across curve patterns
 const addedMeshes = [];
 ctx.document = { createElement: () => ({ getContext: () => ({
  measureText: t => ({ width: t.length * 60 }),
  strokeText() {},
  fillText() {}
 }) }) };
 ctx.world = (x, y, z) => [x - 20, y, z - 10];
 ctx.envSurfaceHeight = (x, z) => 0.1 + 0.01 * x;
 ctx.THREE = {
  BufferGeometry: class { setAttribute(k, v) { this[k] = v; } setIndex(i) { this.index = i; } computeBoundingSphere() {} },
  Float32BufferAttribute: class { constructor(v) { this.array = v; } setUsage() { return this; } setW(i, w) { this.array[i * 4 + 3] = w; } },
  CanvasTexture: class { dispose() {} },
  MeshBasicMaterial: class { constructor(opts) { Object.assign(this, opts); } },
  Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; this.visible = true; } }
 };
 const beachhead = ctx.AUTHORED_BATTLEFIELD_LAYOUTS.beachhead.field;
 const batch = ctx.envBuildCampLetters(beachhead, { add: m => { addedMeshes.push(m); } });
 const [shadowMesh, skyMesh] = addedMeshes;
 assert.ok(shadowMesh.geometry.shadowCellUv, 'Shadow batch must carry per-glyph atlas cell bounds for safe shader blur');
 const baseStats = batch.stats();
 assert.equal(baseStats.atlasBuilds, 1);
 assert.equal(baseStats.geomUpdates, 1);
 const baseGlyphSize = baseStats.labels[0].glyphWorldSize;

 // Uniform-only updates (color, opacity, parallax, shadow softness, shadow toggle) must NOT rebuild geometry
 batch.applySettings({ textColor: '#123456', shadowColor: '#654321', writingOpacity: 40, shadowOpacity: 30, parallaxPct: 180, shadowSoftnessPct: 200, shadowEnabled: true }, true);
 const afterUniform = batch.stats();
 assert.equal(afterUniform.geomUpdates, 1, 'Uniform/material updates must not rebuild geometry');
 assert.equal(afterUniform.colorHex, '#123456');
 assert.equal(afterUniform.shadow.colorHex, '#654321');
 assert.equal(afterUniform.shadow.visible, true);
 assert.ok(afterUniform.shadow.blurTexels >= 5.5);

 // Curve pattern/strength changes rebuild geometry in-place without distorting glyph size
 batch.applySettings({ curvePattern: 'wave', curveStrengthPct: -100 }, true);
 const afterWave = batch.stats();
 assert.equal(afterWave.geomUpdates, 2);
 assert.equal(afterWave.atlasBuilds, 1);
 assert.equal(afterWave.labels[0].glyphWorldSize, baseGlyphSize, 'Curvature must not alter world glyph scale');

 // Font size 200% doubles glyphWorldSize; floatingHeight 0% drops cleanly above terrain
 batch.applySettings({ fontSizePct: 200, floatingHeightPct: 0, offsetHorizontal: 2, offsetVertical: -1.5, textRotationDeg: 30 }, true);
 const afterPos = batch.stats();
 assert.ok(Math.abs(afterPos.labels[0].glyphWorldSize - baseGlyphSize * 2) < 0.01);
 assert.ok(afterPos.labels[0].elevation >= 0.05 && afterPos.labels[0].elevation <= 0.08);
 assert.ok(skyMesh.geometry.position.array.every(Number.isFinite));
 assert.ok(shadowMesh.geometry.position.array.every(Number.isFinite));

 // Reset presets & complete JSON export
 ctx.resetCampLetterPreset('C05-A');
 assert.deepEqual({ ...ctx.getCampLetterSettings() }, { ...presetA });
 ctx.resetCampLetterPreset('C05-B');
 assert.deepEqual({ ...ctx.getCampLetterSettings() }, { ...presetB });
 const exported = ctx.exportCampLetterStudioJson();
 assert.equal(exported.schema, 'veilwards-landmark-label-studio/v1');
 assert.equal(exported.version, 1);
 for (const k of Object.keys(presetB)) {
  assert.ok(Object.prototype.hasOwnProperty.call(exported.settings, k), `Export missing setting ${k}`);
  assert.ok(Object.prototype.hasOwnProperty.call(exported.units, k), `Export missing unit ${k}`);
 }
});

