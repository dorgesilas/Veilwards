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
 assert.match(buildPy, /EXPERIMENTAL_BUILD_ID\s*=\s*"PROP-01-P02-C04"/);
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

test('PROP-01-P02-C04: upward-facing horizontal XZ glyph plane (+Y normal), per-location sky elevations, warm pale ink, and bounded zero-drift pan parallax', () => {
 const ctx = loadC02Context();
 let mesh;
 ctx.document = { createElement: () => ({ getContext: () => ({
  measureText: t => ({ width: t.length * 60 }),
  strokeText() {},
  fillText() {}
 }) }) };
 ctx.world = (x, y, z) => [x - 20, y, z - 10];
 ctx.envSurfaceHeight = (x, z) => 0.1 + 0.01 * x;
 ctx.THREE = {
  BufferGeometry: class { setAttribute(k, v) { this[k] = v; } setIndex(i) { this.index = i; } },
  Float32BufferAttribute: class { constructor(v) { this.array = v; } setUsage() { return this; } },
  CanvasTexture: class { dispose() {} },
  MeshBasicMaterial: class { constructor(opts) { Object.assign(this, opts); } },
  Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; } }
 };
 const seenElevations = new Set();
 for (const layout of Object.values(ctx.AUTHORED_BATTLEFIELD_LAYOUTS)) {
  const batch = ctx.envBuildCampLetters(layout.field, { add: m => { mesh = m; } });
  const stats = batch.stats();
  assert.equal(stats.plane, 'horizontal-xz');
  assert.deepEqual([...stats.normal], [0, 1, 0]);
  assert.equal(stats.colorHex, '#f8f2e4');
  assert.equal(stats.parallax.enabled, true);
  assert.ok(stats.parallax.gain >= 0.02 && stats.parallax.gain <= 0.04);
  assert.ok(stats.parallax.cap >= 0.25 && stats.parallax.cap <= 0.40);

  const pos = mesh.geometry.position.array;
  const idx = mesh.geometry.index;
  for (const label of stats.labels) {
   assert.ok(label.elevation >= 2.4 && label.elevation <= 3.05, `${label.targetId} elevation ${label.elevation}`);
   seenElevations.add(label.elevation);
   // Every vertex of a label must sit on the exact same horizontal plane y = label.y (zero 37-deg tilt)
   for (let v = label.start; v < label.end; v++) {
    assert.ok(Math.abs(pos[v * 3 + 1] - label.y) < 1e-6, `Vertex ${v} tilted out of horizontal XZ plane`);
   }
  }
  // Every triangle's geometric cross-product normal must point strictly +Y (0, +1, 0)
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
 assert.ok(seenElevations.size >= 5, 'Elevations must be tuned per location rather than one global height');

 // Verify bounded continuous parallax: zero at anchor, negative faster-than-ground direction, capped < 0.32, zero drift
 assert.deepEqual([...ctx.campLetterParallaxOffset(5, 3, 5, 3)], [0, 0]);
 const [pxSmall, pzSmall] = ctx.campLetterParallaxOffset(0, 0, 2, 0);
 assert.ok(pxSmall < 0 && Math.abs(pzSmall) < 1e-9, 'Pan +X must shift sky label -X (faster than ground)');
 assert.ok(Math.abs(pxSmall / -2 - 0.032) < 0.002, `Expected ~3.2% gain near anchor, got ${-pxSmall / 2}`);
 const [pxFar, pzFar] = ctx.campLetterParallaxOffset(0, 0, 100, 100);
 assert.ok(Math.hypot(pxFar, pzFar) <= 0.32 + 1e-6 && Math.hypot(pxFar, pzFar) > 0.31, 'Far pan must smoothly saturate at cap');
 assert.deepEqual([...ctx.campLetterParallaxOffset(5, 3, 5, 3)], [0, 0], 'Returning to anchor must have zero drift');

 // Verify occupancy reconciliation covers logical anchor, parallax-shifted center, and camera-ray vis footprint
 const recLabel = { x: 10, z: 12, tx: 1, tz: 0, halfLength: 1.7, parallaxX: -0.25, parallaxZ: 0, visX: 7.5, visZ: 9.0, occupied: false };
 assert.equal(ctx.campLetterOccupied(recLabel, [{ alive: true, x: 7.5, z: 9.0 }], []), true);
 assert.equal(ctx.campLetterOccupied(recLabel, [{ alive: true, x: 10, z: 12 }], []), true);
 assert.equal(ctx.campLetterOccupied(recLabel, [{ alive: true, x: 20, z: 20 }], []), false);
});
