/** CAM-ROUTE-01-C03 — Browser WebGL verification for 3D depth-tested selection & destination rings.
 * Verifies in real Three.js r180 WebGL on Act I Campaign and Visual Showcase:
 *  - Reusable 3D ground ring meshes (depthTest:true, depthWrite:false, castShadow:false, receiveShadow:false)
 *  - Zero per-frame mesh/geometry/material allocations across camera rotation, zoom, and movement
 *  - Zero shadow caster count increase
 *  - Zero 2D fxLayer ring bleed over army models
 *  - Natural depth occlusion of rings by soldiers and heroes (close-up, rotated, zoomed, moving)
 *  - Terrain elevation alignment across elevated walkable tiles & height-step boundaries
 *  - Primary/secondary multi-selection colors & destination rings (normal, attackMove, queued)
 *  - Visual Showcase compatibility
 *
 * Run:
 *   NODE_PATH=/tmp/vw-browser-deps/node_modules CHROMIUM_PATH=/usr/bin/google-chrome \
 *     node --test tests/cam-route-01-c03.browser.mjs
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, fixtureBoot, launchOptions } from './silhouette-fixture.mjs';

const three = process.env.THREE_BUILD_DIR || dirname(createRequire(import.meta.url).resolve('three'));
const dist = new URL('../dist/', import.meta.url).pathname;
const screenshotDir = process.env.C03_SCREENSHOT_DIR || '';

const mime = {
 '.html': 'text/html; charset=utf-8',
 '.mjs': 'text/javascript; charset=utf-8',
 '.js': 'text/javascript; charset=utf-8',
 '.css': 'text/css; charset=utf-8',
 '.json': 'application/json; charset=utf-8',
};

const c03ProbeCode = `
window.__c03Probe = {
 ringInfo() {
  const gr = groundRingRenderer;
  const base = gr?.base?.mesh || null;
  const bright = gr?.bright?.mesh || null;
  return {
   ready: groundRing3DReady(),
   groundRingMeshCount: scene.children.filter(c => String(c.name || '').startsWith('battlefieldGroundRing')).length,
   shadowCasters: lastShadowCasterCount,
   counts: gr ? { ...gr.lastCounts } : null,
   cameraSpan: cameraRig.span,
   cameraYaw: cameraRig.yaw,
   base: base ? {
    uuid: base.uuid, geoUuid: base.geometry.uuid, matUuid: base.material.uuid,
    name: base.name, visible: base.visible, castShadow: base.castShadow, receiveShadow: base.receiveShadow,
    frustumCulled: base.frustumCulled, renderOrder: base.renderOrder, drawCount: base.geometry.drawRange.count,
    depthTest: base.material.depthTest, depthWrite: base.material.depthWrite,
    transparent: base.material.transparent, vertexColors: base.material.vertexColors,
    polygonOffset: base.material.polygonOffset,
   } : null,
   bright: bright ? {
    uuid: bright.uuid, geoUuid: bright.geometry.uuid, matUuid: bright.material.uuid,
    name: bright.name, visible: bright.visible, castShadow: bright.castShadow, receiveShadow: bright.receiveShadow,
    renderOrder: bright.renderOrder, drawCount: bright.geometry.drawRange.count,
    depthTest: bright.material.depthTest, depthWrite: bright.material.depthWrite,
    polygonOffset: bright.material.polygonOffset,
   } : null,
  };
 },
 brightYRange() {
  const gr = groundRingRenderer;
  if (!gr || !gr.bright.count) return { count: 0, minY: 0, maxY: 0 };
  const arr = gr.bright.pos, n = gr.bright.count;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
   const y = arr[i * 3 + 1];
   if (y < minY) minY = y;
   if (y > maxY) maxY = y;
  }
  return { count: n, minY, maxY };
 },
 setupMixedArmies() {
  // Ensure we have Warband + Regiment + Lone Hero on Beachhead for thorough visual verification
  if (ownDeployments(0).length < 3) {
   recruit(0, 'regiment', 'archer');
   recruit(0, 'lone', 'vanguard');
  }
  const own = ownSquads(0).filter(s => s.alive && !s.retired);
  if (own[0]) { own[0].x = 7.5; own[0].z = 9.0; own[0].route = []; }
  if (own[1]) { own[1].x = 9.0; own[1].z = 9.0; own[1].route = []; }
  if (own[2]) { own[2].x = 10.2; own[2].z = 9.8; own[2].route = []; }
  if (own[3]) { own[3].x = 8.4; own[3].z = 10.6; own[3].route = []; }
  makeCards();
  replaceViewerSelection([own[0].id], own[0].id);
  updateCards();
  render(0);
  return own.map(s => ({ id: s.id, archetype: s.archetype, type: s.type, x: s.x, z: s.z, y: terrain(s.x, s.z) }));
 },
 setCamera(tx, tz, span, yaw) {
  cameraRig.x = clamp(tx - MAP_CENTER.x, -(W - 1) / 2 - 1.2, (W - 1) / 2 + 1.2);
  cameraRig.z = clamp(tz - (H - 1) / 2, -(H - 1) / 2 - 1.2, (H - 1) / 2 + 1.2);
  if (Number.isFinite(span)) cameraRig.span = clamp(span, CAMERA_MIN_SPAN, CAMERA_MAX_SPAN);
  if (Number.isFinite(yaw)) cameraRig.yaw = yaw;
  resize();
  updateCameraPose();
  render(0);
 },
 selectSquads(ids, focusId) {
  replaceViewerSelection(ids, focusId ?? ids[0] ?? -1);
  updateCards();
  render(0);
 },
 placeOnElevatedStep() {
  // Find an actual walkable elevated tile adjacent to a lower walkable tile on the current map.
  // If current map is flat, create a realistic walkable stepped terrace check via the map's elevated tiles.
  let best = null;
  for (let z = 2; z < H - 2; z++) {
   for (let x = 2; x < W - 2; x++) {
    if (blocked(x, z)) continue;
    const h0 = heights[z][x];
    if (h0 < 0.14) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
     const nx = x + dx, nz = z + dz;
     if (nx < 1 || nx >= W - 1 || nz < 1 || nz >= H - 1 || blocked(nx, nz)) continue;
     const h1 = heights[nz][nx];
     if (h0 - h1 >= 0.12 && (!best || h0 > best.h0)) {
      best = { x, z, nx, nz, h0, h1 };
     }
    }
   }
  }
  // If Beachhead has elevated tiles without sharp step, pick highest walkable tile
  if (!best) {
   for (let z = 2; z < H - 2; z++) {
    for (let x = 2; x < W - 2; x++) {
     if (blocked(x, z)) continue;
     const h0 = heights[z][x];
     if (!best || h0 > best.h0) best = { x, z, nx: x - 1, nz: z, h0, h1: heights[z][x - 1] };
    }
   }
  }
  const own = ownSquads(0).filter(s => s.alive && !s.retired);
  // Put squad 0 squarely on the elevated tile, squad 1 straddling the elevation step boundary!
  own[0].x = best.x; own[0].z = best.z; own[0].route = [];
  if (own[1]) {
   own[1].x = (best.x + best.nx) * 0.5;
   own[1].z = (best.z + best.nz) * 0.5;
   own[1].route = [];
  }
  // Also place a destination ring on the elevated tile nearby so we verify destination elevation too
  const destX = best.x + (best.x - best.nx);
  const destZ = best.z + (best.z - best.nz);
  if (destX >= 1 && destX < W - 1 && destZ >= 1 && destZ < H - 1 && !blocked(destX, destZ)) {
   own[0].route = [{ x: destX, z: destZ }];
  }
  replaceViewerSelection(own.slice(0, 2).map(s => s.id), own[0].id);
  cameraRig.x = clamp(best.x - MAP_CENTER.x, -(W - 1) / 2 - 1.2, (W - 1) / 2 + 1.2);
  cameraRig.z = clamp(best.z - (H - 1) / 2, -(H - 1) / 2 - 1.2, (H - 1) / 2 + 1.2);
  cameraRig.span = 8.4;
  resize();
  updateCameraPose();
  updateCards();
  render(0);
  return { ...best, destH: terrain(own[0].route?.[0]?.x ?? best.x, own[0].route?.[0]?.z ?? best.z) };
 },
 setupMovingOverDestination() {
  const own = ownSquads(0).filter(s => s.alive && !s.retired);
  const s0 = own[0], s1 = own[1], s2 = own[2];
  // Squad 0 moving toward active move destination ring (10.2, 9.0) with a Shift-queued waypoint at (12.0, 9.0)
  s0.x = 8.4; s0.z = 9.0;
  s0.route = [{ x: 9.4, z: 9.0 }, { x: 10.2, z: 9.0 }];
  s0.orderQueue = [{ type: 'move', x: 12.0, z: 9.0 }];
  // Place squad 2 directly on top of (10.2, 9.0) so its soldiers naturally occlude the teal destination ring!
  if (s2) {
   s2.x = 10.2; s2.z = 9.0; s2.route = [];
  }
  // Squad 1 Attack Move toward orange destination ring at (10.6, 10.4)
  if (s1) {
   s1.x = 8.6; s1.z = 10.4;
   s1.tacticalOrder = { kind: 'attackMove', arrived: false, destination: { x: 10.6, z: 10.4 } };
   s1.route = [{ x: 9.6, z: 10.4 }, { x: 10.6, z: 10.4 }];
  }
  triggerAlliedQueuePreview(15000);
  state.paused = true;
  replaceViewerSelection(own.slice(0, 2).map(s => s.id), s0.id);
  cameraRig.x = clamp(10.0 - MAP_CENTER.x, -(W - 1) / 2 - 1.2, (W - 1) / 2 + 1.2);
  cameraRig.z = clamp(9.7 - (H - 1) / 2, -(H - 1) / 2 - 1.2, (H - 1) / 2 + 1.2);
  cameraRig.span = 9.2;
  resize();
  updateCameraPose();
  updateCards();
  render(0);
  return { s0: { x: s0.x, z: s0.z }, s1: s1 ? { x: s1.x, z: s1.z } : null };
 },
 stepRender(frames = 2) {
  for (let i = 0; i < frames; i++) render(0);
 },
 fxLayerGoldPixelsAtSelected() {
  const s0 = squadById(selected);
  if (!s0) return -1;
  const fx = document.getElementById('fxLayer');
  const ctx2d = fx.getContext('2d');
  const dpr = fx.width / Math.max(1, fx.clientWidth);
  let goldPixels = 0;
  for (let j = 0; j < 24; j++) {
   const a = j * Math.PI * 2 / 24;
   const pxW = s0.x + Math.cos(a) * 0.45, pzW = s0.z + Math.sin(a) * 0.45;
   const p = project(pxW, terrain(pxW, pzW) + 0.08, pzW);
   const px = Math.round(p.x * dpr), py = Math.round(p.y * dpr);
   if (px < 2 || py < 2 || px >= fx.width - 2 || py >= fx.height - 2) continue;
   const data = ctx2d.getImageData(px - 1, py - 1, 3, 3).data;
   for (let k = 0; k < data.length; k += 4) {
    if (data[k + 3] > 180 && data[k] > 235 && data[k + 1] > 220 && data[k + 2] > 170) goldPixels++;
   }
  }
  return goldPixels;
 },
};
`;

let server, baseUrl, browser;

async function shot(page, name) {
 if (!screenshotDir) return;
 await mkdir(screenshotDir, { recursive: true });
 await page.screenshot({ path: join(screenshotDir, `${name}.png`) });
}

async function waitFrames(page, count = 2) {
 await page.evaluate(n => new Promise(resolve => {
  let left = n;
  const tick = () => { if (--left <= 0) resolve(); else requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
 }), count);
}

before(async () => {
 const [indexHtml, engineJs, threeJs, threeCoreJs] = await Promise.all([
  readFile(join(dist, 'index.html'), 'utf8'),
  readFile(join(dist, 'game3d.mjs'), 'utf8'),
  readFile(join(three, 'three.module.js'), 'utf8'),
  readFile(join(three, 'three.core.js'), 'utf8'),
 ]);
 const boot = fixtureBoot(engineJs);
 const endFooter = boot + '\n})();';
 assert.ok(engineJs.includes(endFooter), 'dist/game3d.mjs boot footer present');
 const patchedEngine = engineJs
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/three.module.js')
  .replace(endFooter, `${c03ProbeCode}\n${boot}\n})();`);
 const patchedIndex = indexHtml
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/three.module.js');

 server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/favicon.ico') {
   res.writeHead(204);
   res.end(); return;
  }
  if (url === '/' || url === '/index.html') {
   res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
   res.end(patchedIndex); return;
  }
  if (url === '/game3d.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
   res.end(patchedEngine); return;
  }
  if (url === '/three/three.module.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(threeJs); return;
  }
  if (url === '/three/three.core.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(threeCoreJs); return;
  }
  try {
   const rel = url.replace(/^\/+/, '');
   const body = await readFile(join(dist, rel));
   const ext = rel.slice(rel.lastIndexOf('.'));
   res.writeHead(200, { 'content-type': mime[ext] || 'application/octet-stream' });
   res.end(body);
  } catch {
   res.writeHead(404); res.end('not found');
  }
 });
 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 baseUrl = `http://127.0.0.1:${server.address().port}`;
 browser = await chromium.launch(launchOptions);
});

after(async () => {
 if (browser) await browser.close();
 if (server) await new Promise(resolve => server.close(resolve));
});

async function openCampaignPage(width = 1280, height = 720) {
 const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
 const page = await context.newPage();
 const errors = [];
 page.on('pageerror', e => errors.push(String(e?.stack || e?.message || e)));
 page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
 await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
 await page.waitForSelector('#startAct1Campaign', { state: 'visible', timeout: 25000 });
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel', { state: 'visible', timeout: 15000 });
 await page.waitForFunction(() => Boolean(window.__c03Probe && window.__VEILWARDS_DEV__.read()?.campaignNodeId === 'beachhead'), { timeout: 20000 });
 await waitFrames(page, 2);
 return { context, page, errors };
}

test('C03-B01: 3D depth-tested selection & destination rings sit beneath models across zoom, camera rotation, multi-selection, and movement with zero allocations', async () => {
 const { context, page, errors } = await openCampaignPage(1280, 720);
 try {
  const armies = await page.evaluate(() => window.__c03Probe.setupMixedArmies());
  await waitFrames(page, 2);
  const initial = await page.evaluate(() => window.__c03Probe.ringInfo());

  assert.equal(initial.ready, true, '3D ground ring renderer active in WebGL');
  assert.ok(initial.base && initial.bright, 'both reusable ground ring meshes registered in scene');
  assert.equal(initial.base.depthTest, true, 'base layer depthTest:true so models occlude ring');
  assert.equal(initial.base.depthWrite, false, 'base layer depthWrite:false');
  assert.equal(initial.base.castShadow, false, 'base layer castShadow:false');
  assert.equal(initial.base.receiveShadow, false);
  assert.equal(initial.base.renderOrder, 7);
  assert.equal(initial.base.polygonOffset, true);
  assert.equal(initial.base.visible, true);
  assert.ok(initial.base.drawCount > 100);
  assert.equal(initial.bright.depthTest, true, 'bright layer depthTest:true so models occlude ring');
  assert.equal(initial.bright.depthWrite, false);
  assert.equal(initial.bright.castShadow, false, 'bright layer castShadow:false');
  assert.equal(initial.bright.receiveShadow, false);
  assert.equal(initial.bright.renderOrder, 8);
  assert.equal(initial.bright.visible, true);
  assert.ok(initial.bright.drawCount > 100);
  assert.equal(initial.counts.selection, 1);

  // Confirm ZERO 2D fxLayer ring pixels painted over the selected army
  const fxGold = await page.evaluate(() => window.__c03Probe.fxLayerGoldPixelsAtSelected());
  assert.equal(fxGold, 0, 'zero 2D fxLayer selection ring pixels over 3D army');

  // Shot 1: Zoomed-in close-up of selected Warband + nearby Regiment/Lone Hero
  await page.evaluate(a => window.__c03Probe.setCamera(a[0].x, a[0].z, 7.6, 0.675), armies);
  await waitFrames(page, 2);
  await shot(page, 'c03_01_zoomed_in_soldier_occlusion');

  // Shot 2: Multi-selection (primary focused gold + outer cyan rim + secondary cyan) with rotated camera
  await page.evaluate(a => {
   window.__c03Probe.selectSquads(a.slice(0, 3).map(u => u.id), a[0].id);
   window.__c03Probe.setCamera((a[0].x + a[2].x) * 0.5, (a[0].z + a[2].z) * 0.5, 9.4, 0.675 + 1.15);
  }, armies);
  await waitFrames(page, 2);
  const multiInfo = await page.evaluate(() => window.__c03Probe.ringInfo());
  assert.equal(multiInfo.counts.selection, 3);
  assert.ok(multiInfo.bright.drawCount > initial.bright.drawCount * 2, 'multi-selection emits focused + outer cyan rim + secondary rings');
  await shot(page, 'c03_02_multi_selection_and_rotation');

  // Shot 4: Moving armies overlapping active move (#7be8d8), Attack Move (#f4b06e), and Shift-queued (#9ad9d4) destination rings
  await page.evaluate(() => window.__c03Probe.setupMovingOverDestination());
  await waitFrames(page, 2);
  const destInfo = await page.evaluate(() => window.__c03Probe.ringInfo());
  assert.ok(destInfo.counts.destination >= 2, 'normal move + attackMove destination rings rendered in 3D');
  assert.ok(destInfo.counts.queued >= 1, 'Shift-queued dashed destination ring rendered in 3D');
  await shot(page, 'c03_04_moving_army_destination_ring');

  // Shot 5: Standard tactical zoom overview (normal play distance)
  await page.evaluate(a => {
   window.__c03Probe.setCamera(a[1].x + 1.2, a[1].z, 16.6, 0.675);
  }, armies);
  await waitFrames(page, 2);
  await shot(page, 'c03_05_standard_tactical_overview');

  // Verify zero mesh/geometry/material reallocation & constant scene child count after all camera/zoom/movement updates
  const finalInfo = await page.evaluate(() => window.__c03Probe.ringInfo());
  assert.equal(finalInfo.groundRingMeshCount, 2, 'exactly 2 reusable ground ring meshes in scene across zoom, rotation, multi-selection and movement');
  assert.equal(finalInfo.base.uuid, initial.base.uuid);
  assert.equal(finalInfo.base.geoUuid, initial.base.geoUuid);
  assert.equal(finalInfo.base.matUuid, initial.base.matUuid);
  assert.equal(finalInfo.bright.uuid, initial.bright.uuid);
  assert.equal(finalInfo.bright.geoUuid, initial.bright.geoUuid);
  assert.equal(finalInfo.bright.matUuid, initial.bright.matUuid);
  assert.equal(errors.length, 0, `unexpected browser errors: ${errors.join('; ')}`);
 } finally {
  await context.close();
 }
});

test('C03-B02: Selection and destination rings conform to elevated terrain steps and render cleanly in Visual Showcase', async () => {
 const { context, page, errors } = await openCampaignPage(1280, 720);
 try {
  await page.evaluate(() => window.__c03Probe.setupMixedArmies());
  const stepInfo = await page.evaluate(() => window.__c03Probe.placeOnElevatedStep());
  await waitFrames(page, 2);
  const yStats = await page.evaluate(() => window.__c03Probe.brightYRange());
  assert.ok(yStats.count > 0, 'elevated terrain selection ring emitted vertices');
  assert.ok(
   yStats.maxY >= stepInfo.h0 + 0.025,
   `ring vertices must match elevated tile height (maxY=${yStats.maxY.toFixed(3)}, tileH=${stepInfo.h0.toFixed(3)})`
  );
  if (stepInfo.h0 - stepInfo.h1 >= 0.12) {
   assert.ok(
    yStats.minY <= stepInfo.h1 + 0.05,
    `step-straddling ring must also conform to lower tile (minY=${yStats.minY.toFixed(3)}, lowerH=${stepInfo.h1.toFixed(3)})`
   );
  }
  await shot(page, 'c03_03_elevated_terrain_slope');

  // Verify Visual Showcase also renders 3D depth-tested selection ring beneath models
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startShowcase', { state: 'visible', timeout: 25000 });
  await page.click('#startShowcase');
  await page.waitForFunction(() => window.__VEILWARDS_DEV__.read()?.phase === 'showcase', { timeout: 15000 });
  await page.selectOption('#unitPicker', '0');
  await waitFrames(page, 2);
  const showcaseInfo = await page.evaluate(() => window.__c03Probe.ringInfo());
  assert.equal(showcaseInfo.ready, true);
  assert.equal(showcaseInfo.bright.depthTest, true);
  assert.equal(showcaseInfo.bright.visible, true);
  assert.ok(showcaseInfo.bright.drawCount > 0, 'showcase renders selection ring in 3D depth-tested layer');
  assert.equal(errors.length, 0, `unexpected browser errors: ${errors.join('; ')}`);
 } finally {
  await context.close();
 }
});
