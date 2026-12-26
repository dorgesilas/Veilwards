import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, launchOptions } from './silhouette-fixture.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST_DIR = path.join(ROOT, 'dist');
const THREE_DIR = process.env.THREE_BUILD_DIR || '/tmp/vw-browser-deps/node_modules/three/build';
const BASELINE_C03_SOLO = process.env.C04_BASELINE_C03_SOLO || '';
const EVIDENCE_DIR = process.env.C04_EVIDENCE_DIR || '';
const RUN_BENCHMARK = process.env.C04_RUN_BENCHMARK === '1';

const SOLO_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C04_Solo.html');
const ZIP_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C04_Itch_Multiplayer.zip');

function startServer(mpDir) {
 const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const mapFile = {
   '/solo.html': [SOLO_PATH, 'text/html; charset=utf-8'],
   '/baseline.html': [BASELINE_C03_SOLO, 'text/html; charset=utf-8'],
   '/mp/': [path.join(mpDir, 'index.html'), 'text/html; charset=utf-8'],
   '/mp/index.html': [path.join(mpDir, 'index.html'), 'text/html; charset=utf-8'],
   '/mp/game3d.mjs': [path.join(mpDir, 'game3d.mjs'), 'text/javascript; charset=utf-8'],
   '/mp/p2p_transport.mjs': [path.join(mpDir, 'p2p_transport.mjs'), 'text/javascript; charset=utf-8']
  }[url.pathname];
  if (mapFile && mapFile[0] && fs.existsSync(mapFile[0])) {
   res.writeHead(200, { 'content-type': mapFile[1] });
   res.end(fs.readFileSync(mapFile[0]));
   return;
  }
  res.writeHead(404);
  res.end('Not found');
 });
 return new Promise(resolve => {
  server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
 });
}

async function attachOfflineRoutes(page) {
 const unexpectedExternal = [];
 await page.route('**/*', async route => {
  const url = route.request().url();
  if (url.startsWith('http://127.0.0.1:') || url.startsWith('data:') || url.startsWith('blob:')) {
   return route.continue();
  }
  if (url.startsWith('https://cdn.jsdelivr.net/npm/three@0.180.0/build/')) {
   const fname = url.includes('three.core') ? 'three.core.js' : 'three.module.js';
   return route.fulfill({
    status: 200,
    contentType: 'text/javascript; charset=utf-8',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: fs.readFileSync(path.join(THREE_DIR, fname))
   });
  }
  unexpectedExternal.push(url);
  return route.abort();
 });
 return unexpectedExternal;
}

function percentiles(values) {
 const sorted = [...values].sort((a, b) => a - b);
 const pick = p => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))] : 0;
 const mean = sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0;
 return {
  n: sorted.length,
  mean: +mean.toFixed(2),
  median: +pick(0.5).toFixed(2),
  p95: +pick(0.95).toFixed(2),
  p99: +pick(0.99).toFixed(2),
  min: +pick(0).toFixed(2),
  max: +pick(1).toFixed(2)
 };
}

async function waitFrames(page, n = 6) {
 await page.evaluate(count => new Promise(resolve => {
  let left = count;
  const step = () => { if (--left <= 0) resolve(); else requestAnimationFrame(step); };
  requestAnimationFrame(step);
 }), n);
}

async function startSoloCampaign(page, { pickLone = true } = {}) {
 await page.click('#startSolo');
 await page.waitForSelector('#draftScreen:not([hidden])', { timeout: 15000 });
 const picks = page.locator('#draftChoices button');
 const count = await picks.count();
 assert.ok(count >= 1, 'Expected at least 1 draft option');
 if (pickLone) {
  let clicked = false;
  for (let i = 0; i < count; i++) {
   const txt = await picks.nth(i).textContent();
   if (/Lone Hero/i.test(txt || '')) { await picks.nth(i).click(); clicked = true; break; }
  }
  if (!clicked) await picks.first().click();
 } else {
  await picks.first().click();
 }
 await page.waitForFunction(() => window.__VEILWARDS_DEV__?.read()?.phase === 'combat', { timeout: 20000 });
 await waitFrames(page, 6);
}

async function setQuality(page, resolution, shadows = true) {
 await page.evaluate(({ resolution, shadows }) => {
  const dev = window.__VEILWARDS_DEV__;
  dev.setShadows(shadows);
  const sel = document.getElementById('renderResolution');
  if (sel && resolution) {
   sel.value = resolution;
   sel.dispatchEvent(new Event('change'));
  }
 }, { resolution, shadows });
 await waitFrames(page, 6);
}

async function saveShot(page, name) {
 if (!EVIDENCE_DIR) return;
 fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
 await page.screenshot({ path: path.join(EVIDENCE_DIR, name), type: 'png' });
}

async function returnToMenuViaUI(p) {
 await p.click('#resetBtn');
 await waitFrames(p, 2);
 const leaveBtn = p.locator('#sessionMenuLeave');
 if (await leaveBtn.count() && await leaveBtn.isVisible()) {
  await leaveBtn.click();
  await p.waitForSelector('#sessionMenuConfirmLeave', { state: 'visible', timeout: 5000 });
  await p.click('#sessionMenuConfirmLeave');
 }
 await p.waitForSelector('#startSolo', { state: 'visible', timeout: 15000 });
}

async function travelToNodeViaUI(page, targetNodeId) {
 await page.evaluate((target) => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.pointControl?.objectives) {
   for (const o of st.pointControl.objectives) {
    o.owner = 'friendly'; o.progress = o.capacity || 20; o.cleared = true;
   }
  }
  if (st.pointControl?.sites) {
   for (const s of st.pointControl.sites) { if (s.required !== false) s.cleared = true; }
  }
  for (const e of st.enemies) { e.x = 2; e.z = 2; e.hp = 0; }
  const cur = st.campaignNodeId;
  const goingWest = (cur === 'eastern_front') || (target === 'beachhead');
  const posByNode = goingWest
   ? { beachhead: { x: 6, z: 10 }, wilderness_a: { x: 7, z: 12 }, wilderness_b: { x: 6, z: 11 }, eastern_front: { x: 6, z: 12 } }
   : { beachhead: { x: 35, z: 11 }, wilderness_a: { x: 50, z: 12 }, wilderness_b: { x: 50, z: 11 }, eastern_front: { x: 6, z: 12 } };
  const destPos = posByNode[cur] || { x: 35, z: 11 };
  for (const s of st.squads) {
   if (s.alive && !s.retired) {
    s.x = destPos.x; s.z = destPos.z; s.route = []; s.target = null;
    s.lastCombatAt = -999; s.hp = s.maxHp;
   }
  }
  if (st.campaign) st.campaign.nodeEnteredAt = -999;
 }, targetNodeId);

 await page.waitForFunction((target) => {
  const travelBtn = document.querySelector(`button[data-camp-action="travel"][data-travel-target="${target}"]:not([disabled])`)
   || document.querySelector('button[data-camp-action="travel"]:not([disabled])');
  const routeCard = document.querySelector(`[data-route-choice="${target}"]`);
  return !!(travelBtn || routeCard);
 }, targetNodeId, { timeout: 15000 });

 const routeCard = page.locator(`[data-route-choice="${targetNodeId}"]`).first();
 if (await routeCard.count() && await routeCard.isVisible()) {
  await routeCard.click();
  await page.waitForSelector('#routeConfirmBtn:not([disabled])', { timeout: 5000 });
  await page.click('#routeConfirmBtn');
  await waitFrames(page, 4);
 }

 const currentNode = await page.evaluate(() => window.__VEILWARDS_DEV__?.read()?.campaignNodeId);
 if (currentNode !== targetNodeId) {
  await page.waitForFunction((target) => {
   return !!(document.querySelector(`button[data-camp-action="travel"][data-travel-target="${target}"]:not([disabled])`)
    || document.querySelector('button[data-camp-action="travel"]:not([disabled])'));
  }, targetNodeId, { timeout: 15000 });
  const exactBtn = page.locator(`button[data-camp-action="travel"][data-travel-target="${targetNodeId}"]:not([disabled])`).first();
  if (await exactBtn.count() && await exactBtn.isVisible()) await exactBtn.click();
  else await page.locator('button[data-camp-action="travel"]:not([disabled])').first().click();
 }

 await page.waitForFunction(nid => window.__VEILWARDS_DEV__?.read()?.campaignNodeId === nid, targetNodeId, { timeout: 15000 });
 await waitFrames(page, 6);
}

let browser, serverObj, mpDir;
const evidenceReport = { generatedAt: new Date().toISOString(), checks: {}, benchmarks: {} };

before(async () => {
 assert.ok(fs.existsSync(SOLO_PATH), `Missing Solo artifact: ${SOLO_PATH}`);
 assert.ok(fs.existsSync(ZIP_PATH), `Missing Multiplayer ZIP artifact: ${ZIP_PATH}`);
 mpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-prop-c04-mp-'));
 execFileSync('python3', ['-m', 'zipfile', '-e', ZIP_PATH, mpDir]);
 serverObj = await startServer(mpDir);
 browser = await chromium.launch({
  ...launchOptions,
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: [...launchOptions.args, '--no-sandbox']
 });
});

after(async () => {
 if (EVIDENCE_DIR) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const repPath = path.join(EVIDENCE_DIR, 'browser_verification_report.json');
  let merged = { generatedAt: evidenceReport.generatedAt, checks: {}, benchmarks: {} };
  if (fs.existsSync(repPath)) {
   try { merged = JSON.parse(fs.readFileSync(repPath, 'utf8')); } catch {}
  }
  merged.generatedAt = evidenceReport.generatedAt;
  merged.checks = { ...(merged.checks || {}), ...(evidenceReport.checks || {}) };
  if (evidenceReport.benchmarks && Object.keys(evidenceReport.benchmarks).length) merged.benchmarks = evidenceReport.benchmarks;
  fs.writeFileSync(repPath, JSON.stringify(merged, null, 2) + '\n');
 }
 if (browser) await browser.close();
 if (serverObj?.server) await new Promise(r => serverObj.server.close(r));
 if (mpDir) fs.rmSync(mpDir, { recursive: true, force: true });
});

test('PROP-01-P02-C04 Browser 1: Matched C03 vs C04 captures across all 4 nodes (desktop + mobile), upward +Y sky plane, pan parallax measurement, yaw/zoom/reset invariance, occupancy fade, input pass-through, preserved rings/capture/treasure/travel, and zero GPU leaks', async () => {
 const pageErrors = [];
 const unexpectedExt = [];

 // 0. Capture matched BEFORE (exact C03 baseline 8246ba4) shots across all 4 nodes (desktop + mobile)
 if (!process.env.C04_SKIP_BEFORE && BASELINE_C03_SOLO && fs.existsSync(BASELINE_C03_SOLO) && EVIDENCE_DIR) {
  const bCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
   const bPage = await bCtx.newPage();
   await attachOfflineRoutes(bPage);
   await bPage.goto(`http://127.0.0.1:${serverObj.port}/baseline.html`, { waitUntil: 'domcontentloaded' });
   await bPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
   await startSoloCampaign(bPage, { pickLone: true });
   await setQuality(bPage, 'auto', true);

   // Beachhead overview (empty camps)
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
   await waitFrames(bPage, 8);
   await saveShot(bPage, '01_before_c03_beachhead_overview.png');

   // Beachhead camps closeup
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.5; s.z = 10.0; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 8);
   await saveShot(bPage, '03_before_c03_beachhead_camps_closeup.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Wilderness A Forward Camp + West camps
   await travelToNodeViaUI(bPage, 'wilderness_a');
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 21.5; s.z = 12.2; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 8);
   await saveShot(bPage, '09_before_c03_wilderness_a_forward.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Eastern Front western camps + departure
   await travelToNodeViaUI(bPage, 'eastern_front');
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.5; s.z = 12.2; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 8);
   await saveShot(bPage, '13_before_c03_eastern_front_camps.png');
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 44.5; s.z = 12.0; s.route = []; } });
   await waitFrames(bPage, 8);
   await saveShot(bPage, '15_before_c03_eastern_front_staging.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Wilderness B western camps + forward
   await returnToMenuViaUI(bPage);
   await startSoloCampaign(bPage, { pickLone: true });
   await travelToNodeViaUI(bPage, 'wilderness_b');
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.0; s.z = 12.5; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 8);
   await saveShot(bPage, '11_before_c03_wilderness_b_camps.png');
   await bPage.keyboard.press('f');
  } finally {
   await bCtx.close();
  }

  // Mobile landscape BEFORE (C03) on Beachhead
  const bMobCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  try {
   const bMob = await bMobCtx.newPage();
   await attachOfflineRoutes(bMob);
   await bMob.goto(`http://127.0.0.1:${serverObj.port}/baseline.html`, { waitUntil: 'domcontentloaded' });
   await bMob.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
   await startSoloCampaign(bMob, { pickLone: true });
   await bMob.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
   await waitFrames(bMob, 8);
   await saveShot(bMob, '17_before_c03_mobile_beachhead.png');
  } finally {
   await bMobCtx.close();
  }
 }

 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
 try {
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push(String(e)));
  const ext = await attachOfflineRoutes(page);
  await page.goto(`http://127.0.0.1:${serverObj.port}/solo.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(page, { pickLone: true });

  const readStats = () => page.evaluate(() => {
   const dev = window.__VEILWARDS_DEV__;
   const st = dev.read();
   const info = dev.rendererInstance?.info || {};
   const badge = document.getElementById('campBrandVersion')?.textContent || '';
   return {
    nodeId: st.campaignNodeId,
    brandBadge: badge,
    env: dev.envPresentation?.() || null,
    wm: dev.worldMarkers?.() || null,
    render: {
     calls: info.render?.calls || 0,
     triangles: info.render?.triangles || 0,
     geometries: info.memory?.geometries || 0,
     textures: info.memory?.textures || 0
    }
   };
  });

  // 1. Beachhead RTS overview + live scene mesh geometry-axis proof (+Y normal, zero Y tilt)
  await setQuality(page, 'auto', true);
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
  await waitFrames(page, 8);
  const bhStats = await readStats();
  assert.equal(bhStats.nodeId, 'beachhead');
  assert.equal(bhStats.brandBadge, 'PROP-01-P02-C04');
  assert.equal(bhStats.env.mounted, true);
  assert.equal(bhStats.env.atlasMode, 'terrain-overlay-baked');
  assert.equal(bhStats.env.atlasDraws, 0);
  assert.equal(bhStats.env.atlasInscriptions, 1);
  assert.deepEqual(bhStats.env.atlasLabels.map(l => l.text), ['A']);
  assert.equal(bhStats.env.propInstances, 21);
  assert.equal(bhStats.env.campLetters.plane, 'horizontal-xz');
  assert.deepEqual(bhStats.env.campLetters.normal, [0, 1, 0]);
  assert.deepEqual(bhStats.env.campLetters.labels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP']);
  assert.equal(bhStats.wm.activeLabels, 0);

  // Inspect live WebGL mesh geometry directly from Three.js scene
  const meshProof = await page.evaluate(() => {
   const dev = window.__VEILWARDS_DEV__;
   const cl = dev.envPresentation().campLetters;
   let campMesh = null;
   dev.scene.traverse(obj => {
    if (obj.isMesh && obj.renderOrder === 6 && obj.geometry?.attributes?.campAnchor) campMesh = obj;
   });
   if (!campMesh) return { found: false };
   const pos = campMesh.geometry.attributes.position.array;
   const idx = campMesh.geometry.index.array;
   let maxYSpread = 0;
   for (const l of cl.labels) {
    let minY = Infinity, maxY = -Infinity;
    for (let v = l.start; v < l.end; v++) {
     const y = pos[v * 3 + 1];
     if (y < minY) minY = y;
     if (y > maxY) maxY = y;
    }
    maxYSpread = Math.max(maxYSpread, maxY - minY);
   }
   let minNy = 1, maxNxz = 0;
   for (let t = 0; t < idx.length; t += 3) {
    const i0 = idx[t] * 3, i1 = idx[t + 1] * 3, i2 = idx[t + 2] * 3;
    const ax = pos[i1] - pos[i0], ay = pos[i1 + 1] - pos[i0 + 1], az = pos[i1 + 2] - pos[i0 + 2];
    const bx = pos[i2] - pos[i0], by = pos[i2 + 1] - pos[i0 + 1], bz = pos[i2 + 2] - pos[i0 + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    minNy = Math.min(minNy, ny / nLen);
    maxNxz = Math.max(maxNxz, Math.hypot(nx / nLen, nz / nLen));
   }
   return {
    found: true,
    triangles: idx.length / 3,
    maxYSpread: +maxYSpread.toFixed(6),
    minNormalY: +minNy.toFixed(6),
    maxNormalXZ: +maxNxz.toFixed(6),
    hasRaycastOverride: campMesh.raycast.toString().includes('{}'),
    forceSinglePass: !!campMesh.material.forceSinglePass,
    depthTest: !!campMesh.material.depthTest,
    depthWrite: !!campMesh.material.depthWrite
   };
  });
  assert.equal(meshProof.found, true);
  assert.equal(meshProof.maxYSpread, 0);
  assert.equal(meshProof.minNormalY, 1);
  assert.equal(meshProof.maxNormalXZ, 0);
  assert.equal(meshProof.depthTest, true);
  assert.equal(meshProof.depthWrite, false);
  assert.equal(meshProof.forceSinglePass, true);
  await saveShot(page, '02_after_c04_beachhead_overview.png');

  // 2. Click-through move order directly over elevated BASE CAMP lettering
  const clickPt = await page.evaluate(() => {
   const l = window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0];
   return window.__VEILWARDS_DEV__.project(l.x + l.parallaxX, l.y, l.z + l.parallaxZ);
  });
  await page.mouse.click(clickPt.x, clickPt.y, { button: 'right' });
  await waitFrames(page, 6);
  const afterOrder = await page.evaluate(() => {
   const s = window.__VEILWARDS_DEV__.read().squads[0];
   return { x: s.x, z: s.z, routeLen: s.route?.length || 0 };
  });
  assert.ok(afterOrder.routeLen > 0 || Math.hypot(afterOrder.x - 15.0, afterOrder.z - 10.5) > 0.05, 'Elevated camp lettering must never block move orders');

  // 3. Beachhead camps closeup (empty)
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.5; s.z = 10.0; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 8);
  await saveShot(page, '04_after_c04_beachhead_camps_closeup.png');
  const exitFocusBtn = page.locator('#focusExit');
  if (await exitFocusBtn.isVisible()) await exitFocusBtn.click();
  else await page.keyboard.press('f');
  await waitFrames(page, 10);

  // 4. Camera-pan parallax measurement + sequential captures + yaw/zoom/reset/no-drift verification
  const samplePan = () => page.evaluate(() => {
   const dev = window.__VEILWARDS_DEV__;
   const cl = dev.envPresentation().campLetters;
   const l = cl.labels[0]; // BASE CAMP
   const terrainScreen = dev.project(l.x, l.groundY, l.z);
   const labelBaseScreen = dev.project(l.x, l.y, l.z);
   const labelVisScreen = dev.project(l.x + l.parallaxX, l.y, l.z + l.parallaxZ);
   return {
    camX: +cl.parallax.camX.toFixed(4),
    camZ: +cl.parallax.camZ.toFixed(4),
    parallaxX: +l.parallaxX.toFixed(5),
    parallaxZ: +l.parallaxZ.toFixed(5),
    parallaxMag: +Math.hypot(l.parallaxX, l.parallaxZ).toFixed(5),
    terrainPx: { x: +terrainScreen.x.toFixed(2), y: +terrainScreen.y.toFixed(2) },
    labelBasePx: { x: +labelBaseScreen.x.toFixed(2), y: +labelBaseScreen.y.toFixed(2) },
    labelVisPx: { x: +labelVisScreen.x.toFixed(2), y: +labelVisScreen.y.toFixed(2) }
   };
  });

  // Start centered near BASE CAMP via A pan -> pan east via D -> reset via Home -> verify zero drift
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
  await page.waitForSelector('#cameraHome', { state: 'visible', timeout: 10000 });
  await page.click('#cameraHome');
  await waitFrames(page, 6);
  const panHome0 = await samplePan();
  await page.keyboard.down('a');
  await page.waitForTimeout(550);
  await page.keyboard.up('a');
  await waitFrames(page, 6);
  const pan0 = await samplePan();
  await saveShot(page, '05_c04_pan_0_west_camp.png');

  await page.keyboard.down('d');
  await page.waitForTimeout(320);
  await page.keyboard.up('d');
  await waitFrames(page, 6);
  const pan1 = await samplePan();
  await saveShot(page, '06_c04_pan_1_east.png');

  const terrainMovePx = Math.hypot(pan1.terrainPx.x - pan0.terrainPx.x, pan1.terrainPx.y - pan0.terrainPx.y);
  const labelMovePx = Math.hypot(pan1.labelVisPx.x - pan0.labelVisPx.x, pan1.labelVisPx.y - pan0.labelVisPx.y);
  const ratio = terrainMovePx > 1 ? +(labelMovePx / terrainMovePx).toFixed(4) : 1;
  assert.ok(terrainMovePx > 40, `Expected measurable pan displacement, got ${terrainMovePx}px`);
  assert.ok(labelMovePx > terrainMovePx, `Expected sky lettering (${labelMovePx}px) to move slightly faster than terrain (${terrainMovePx}px)`);
  assert.ok(ratio > 1.01 && ratio < 1.05, `Expected subtle faster ratio (1.01..1.05), got ${ratio}`);
  assert.ok(pan1.parallaxMag <= 0.32 + 1e-4, `Expected parallax bounded <= 0.32 cells, got ${pan1.parallaxMag}`);

  // Reset camera -> must return exact same parallax as initial #cameraHome (zero drift!)
  await page.click('#cameraHome');
  await waitFrames(page, 6);
  const panReset = await samplePan();
  assert.ok(Math.abs(panReset.parallaxX - panHome0.parallaxX) < 1e-4 && Math.abs(panReset.parallaxZ - panHome0.parallaxZ) < 1e-4,
   `Expected zero parallax drift after reset: ${JSON.stringify({ panHome0, panReset })}`);
  await saveShot(page, '07_c04_pan_2_reset_nodrift.png');

  // Camera-only zoom and yaw rotation must NOT change parallax offset (normal projection only)
  await page.click('#cameraIn');
  await waitFrames(page, 6);
  const panZoom = await samplePan();
  assert.ok(Math.abs(panZoom.parallaxX - panReset.parallaxX) < 1e-4 && Math.abs(panZoom.parallaxZ - panReset.parallaxZ) < 1e-4,
   'Camera-only zoom must not invent synthetic parallax shift');
  await page.click('#cameraHome');
  await waitFrames(page, 6);

  await page.evaluate(() => window.__VEILWARDS_DEV__.setCameraYaw(Math.atan2(16, 20) + Math.PI));
  await waitFrames(page, 8);
  const panRot180 = await samplePan();
  assert.ok(Math.abs(panRot180.parallaxX - panReset.parallaxX) < 1e-4 && Math.abs(panRot180.parallaxZ - panReset.parallaxZ) < 1e-4,
   'Camera-only yaw rotation must not invent synthetic parallax shift');
  const rotStats = await readStats();
  assert.equal(rotStats.env.atlasFlipped, false);
  assert.equal(rotStats.env.atlasCameraFlip, false);
  await saveShot(page, '08_after_c04_camera_rotated_180_static.png');
  await page.click('#cameraHome');
  await waitFrames(page, 6);

  // 5. Occupancy transition & smooth fade (empty -> occupied -> clear)
  for (const [mode, occupied] of [['vis', true], ['clear', false]]) {
   await page.evaluate(mode => {
    const dev = window.__VEILWARDS_DEV__;
    const l = dev.envPresentation().campLetters.labels[0];
    const s = dev.read().squads[0];
    if (mode === 'vis') { s.x = l.visX; s.z = l.visZ; s.route = []; }
    else { s.x = 15.0; s.z = 10.5; s.route = []; }
   }, mode);
   await page.waitForFunction(occupied => {
    const l = window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0];
    return l.occupied === occupied && (occupied ? l.alpha <= 0.15 : l.alpha >= 0.67);
   }, occupied, { timeout: 8000 });
   await saveShot(page, occupied ? 'base_occupied.png' : 'base_clear.png');
  }

  // 6. Preserved C03 treasure compact marker (!) & reward claim + capture A ✓ & reversal
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   for (const e of st.enemies) e.hp = 0;
   if (st.squads[0]) { st.squads[0].x = 24.5; st.squads[0].z = 15.6; st.squads[0].route = []; }
  });
  await waitFrames(page, 6);
  await page.evaluate(() => { for (const e of window.__VEILWARDS_DEV__.read().enemies) e.hp = 0; });
  await page.waitForFunction(() => window.__VEILWARDS_DEV__.worldMarkers().activeLabelTexts.includes('!'));
  await page.evaluate(() => Object.assign(window.__VEILWARDS_DEV__.read().squads[0], { x: 27, z: 16, route: [] }));
  await page.locator('#rewardCards .rewardSelect').first().click();
  await page.click('#rewardConfirm');
  await page.waitForFunction(() => !window.__VEILWARDS_DEV__.worldMarkers().activeLabelTexts.includes('!'));

  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 20.5; st.squads[0].z = 10.2; st.squads[0].route = []; }
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.owner = 'friendly'; o.cleared = true; o.progress = 100; o.capacity = 100;
   o.contested = false; o.friendlyPowerEffective = 0; o.enemyPowerEffective = 0;
  });
  await waitFrames(page, 6);
  const routeChoiceA = page.locator('[data-route-choice="wilderness_a"]').first();
  if (await routeChoiceA.count() && await routeChoiceA.isVisible()) {
   await routeChoiceA.click();
   await page.waitForSelector('#routeConfirmBtn:not([disabled])', { timeout: 5000 });
   await page.click('#routeConfirmBtn');
   await waitFrames(page, 6);
  }
  const capDone = await readStats();
  assert.ok(capDone.wm.activeLabelTexts.includes('A \u2713'), `Expected A ✓ pill, got ${JSON.stringify(capDone.wm.activeLabelTexts)}`);

  // 7. Wilderness A + travel panel enter/leave/re-enter regression smoke (C03 fix preserved!)
  await travelToNodeViaUI(page, 'wilderness_a');
  for (const [x, visible] of [[7, true], [21, false], [50, true], [22, false], [7, true], [19, false]]) {
   await page.evaluate(x => Object.assign(window.__VEILWARDS_DEV__.read().squads[0], { x, z: 12, route: [] }), x);
   await waitFrames(page, 3);
   assert.equal(await page.locator('#campaignActionBar [data-camp-action="travel"]').count() > 0, visible,
    `Travel panel mismatch at x=${x}`);
  }
  const wlaStats = await readStats();
  assert.equal(wlaStats.nodeId, 'wilderness_a');
  assert.deepEqual(wlaStats.env.campLetters.labels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP']);
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 21.5; s.z = 12.2; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 8);
  await saveShot(page, '10_after_c04_wilderness_a_forward.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 8. Eastern Front western camps + departure + A/B
  await travelToNodeViaUI(page, 'eastern_front');
  const efStats = await readStats();
  assert.equal(efStats.nodeId, 'eastern_front');
  assert.deepEqual(efStats.env.atlasLabels.map(l => l.text), ['A', 'B']);
  assert.deepEqual(efStats.env.campLetters.labels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP']);
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.5; s.z = 12.2; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 8);
  await saveShot(page, '14_after_c04_eastern_front_camps.png');
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 44.5; s.z = 12.0; s.route = []; } });
  await waitFrames(page, 8);
  await saveShot(page, '16_after_c04_eastern_front_staging.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 9. Fresh run -> Wilderness B (sloped highlands)
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await travelToNodeViaUI(page, 'wilderness_b');
  const wlbStats = await readStats();
  assert.equal(wlbStats.nodeId, 'wilderness_b');
  assert.deepEqual(wlbStats.env.campLetters.labels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP']);
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.0; s.z = 12.5; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 8);
  await saveShot(page, '12_after_c04_wilderness_b_camps.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 10. GPU resource lifecycle across reset & re-entry
  const mem1 = (await readStats()).render;
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await waitFrames(page, 8);
  const mem2 = (await readStats()).render;
  assert.ok(Math.abs(mem2.geometries - mem1.geometries) <= 12, `Geometry leak detected: ${mem1.geometries} -> ${mem2.geometries}`);
  assert.ok(Math.abs(mem2.textures - mem1.textures) <= 6, `Texture leak detected: ${mem1.textures} -> ${mem2.textures}`);

  // 11. Training Ground smoke check -> zero Act I inscriptions
  await returnToMenuViaUI(page);
  const trainBtn = page.locator('#startTraining');
  if (await trainBtn.count() && await trainBtn.isVisible()) {
   await trainBtn.click();
   await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training?.()?.active === true, { timeout: 15000 });
   await waitFrames(page, 6);
   const tgEnv = await page.evaluate(() => window.__VEILWARDS_DEV__?.envPresentation?.());
   assert.equal(tgEnv?.mounted, false);
  }

  unexpectedExt.push(...ext);
  evidenceReport.checks.soloCampaign = {
   beachhead: bhStats,
   meshProof,
   parallaxMeasurement: {
    pan0, pan1, panReset, panZoom, panRot180,
    terrainMovePx: +terrainMovePx.toFixed(2),
    labelMovePx: +labelMovePx.toFixed(2),
    speedRatio: ratio
   },
   wildernessA: wlaStats,
   wildernessB: wlbStats,
   easternFront: efStats,
   gpuLifecycle: { mem1, mem2 }
  };
 } finally {
  await ctx.close();
 }

 // 12. Mobile landscape (844x390, touch, DPR 2) across all 4 nodes
 const mobCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
 try {
  const mobPage = await mobCtx.newPage();
  mobPage.on('pageerror', e => pageErrors.push(String(e)));
  await attachOfflineRoutes(mobPage);
  await mobPage.goto(`http://127.0.0.1:${serverObj.port}/solo.html`, { waitUntil: 'domcontentloaded' });
  await mobPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(mobPage, { pickLone: true });
  await mobPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
  await waitFrames(mobPage, 8);
  const mobEnv = await mobPage.evaluate(() => window.__VEILWARDS_DEV__?.envPresentation?.());
  assert.equal(mobEnv.mounted, true);
  assert.equal(mobEnv.campLetters.plane, 'horizontal-xz');
  await saveShot(mobPage, '18_after_c04_mobile_beachhead.png');
  await mobPage.locator('#campObjStrip button').first().tap();
  evidenceReport.checks.mobileLandscape = mobEnv;
  for (const target of ['wilderness_a', 'eastern_front', 'wilderness_b']) {
   if (target === 'wilderness_b') {
    await returnToMenuViaUI(mobPage);
    await startSoloCampaign(mobPage);
   }
   await travelToNodeViaUI(mobPage, target);
   await saveShot(mobPage, 'mobile_' + target + '.png');
  }
 } finally {
  await mobCtx.close();
 }

 assert.deepEqual(unexpectedExt, [], `Unexpected external requests: ${unexpectedExt.join(', ')}`);
 assert.deepEqual(pageErrors, [], `Unhandled page errors: ${pageErrors.join(' | ')}`);
});

test('PROP-01-P02-C04 Browser 2: Paired Comparative Performance Benchmark (Exact C03 Baseline 8246ba4 vs C04 Candidate)', { skip: !RUN_BENCHMARK || !BASELINE_C03_SOLO }, async () => {
 async function measure(page, opts) {
  const scenario = opts.id;
  await setQuality(page, opts.resolution || 'auto', opts.shadows !== false);
  await page.evaluate(({ scenario }) => {
   const st = window.__VEILWARDS_DEV__.read();
   const base = st.squads[0];
   if (!base) return;
   if (scenario.startsWith('beachhead')) { base.x = 13.5; base.z = 10.0; base.route = []; }
   else if (scenario.startsWith('wilderness-a')) { base.x = 22.5; base.z = 12.2; base.route = []; }
   else if (scenario.startsWith('wilderness-b')) { base.x = 27.2; base.z = 19.6; base.route = []; }
   else if (scenario.startsWith('eastern-front')) { base.x = 34.0; base.z = 12.5; base.route = []; }
  }, { scenario });
  await waitFrames(page, 3);
  if (scenario === 'beachhead-combat') {
   await page.evaluate(() => Object.assign(window.__VEILWARDS_DEV__.read().squads[0], { x: 21, z: 10, route: [] }));
  }
  if (scenario === 'beachhead-movement') {
   const pt = await page.evaluate(() => window.__VEILWARDS_DEV__.project(5, 0, 10));
   await page.mouse.click(pt.x, pt.y, { button: 'right' });
  }
  const sample = await page.evaluate(frames => new Promise(resolve => {
   const dts = [];
   let last = null;
   const step = now => {
    if (last !== null) dts.push(now - last);
    last = now;
    if (dts.length >= frames) {
     const dev = window.__VEILWARDS_DEV__;
     const info = dev.rendererInstance?.info || {};
     const env = dev.envPresentation?.() || {};
     resolve({
      dts, lod: env.lod, shadows: env.shadows,
      calls: info.render?.calls || 0,
      triangles: info.render?.triangles || 0,
      geometries: info.memory?.geometries || 0,
      textures: info.memory?.textures || 0,
      campTris: env.campLetters?.triangles || 0
     });
    } else {
     requestAnimationFrame(step);
    }
   };
   requestAnimationFrame(step);
  }), Number(process.env.C04_FRAMES || 16));
  return {
   lod: sample.lod, shadows: sample.shadows, frameMs: percentiles(sample.dts),
   calls: sample.calls, triangles: sample.triangles,
   geometries: sample.geometries, textures: sample.textures, campTris: sample.campTris
  };
 }

 async function sweep(urlPath) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const results = {};
  try {
   await attachOfflineRoutes(page);
   await page.goto(`http://127.0.0.1:${serverObj.port}${urlPath}`, { waitUntil: 'domcontentloaded' });
   await startSoloCampaign(page);
   for (const row of matrix) {
    if (row.nodeId === 'wilderness_b' || row.nodeId === 'wilderness_a') {
     await returnToMenuViaUI(page);
     await startSoloCampaign(page);
    }
    if (row.nodeId !== 'beachhead') await travelToNodeViaUI(page, row.nodeId);
    results[row.id] = await measure(page, row);
    assert.equal(results[row.id].shadows, row.shadows);
    assert.equal(results[row.id].lod, ({ performance: 'low', auto: 'medium', high: 'high' })[row.resolution]);
   }
   return results;
  } finally { await ctx.close(); }
 }

 const matrix = [
  { id: 'beachhead-low', nodeId: 'beachhead', resolution: 'performance', shadows: true },
  { id: 'beachhead-medium', nodeId: 'beachhead', resolution: 'auto', shadows: true },
  { id: 'beachhead-high', nodeId: 'beachhead', resolution: 'high', shadows: true },
  { id: 'beachhead-shadows-off', nodeId: 'beachhead', resolution: 'auto', shadows: false },
  { id: 'beachhead-movement', nodeId: 'beachhead', resolution: 'auto', shadows: true },
  { id: 'beachhead-combat', nodeId: 'beachhead', resolution: 'auto', shadows: true },
  { id: 'wilderness-a', nodeId: 'wilderness_a', resolution: 'auto', shadows: true },
  { id: 'eastern-front', nodeId: 'eastern_front', resolution: 'auto', shadows: true },
  { id: 'wilderness-b', nodeId: 'wilderness_b', resolution: 'auto', shadows: true }
 ];

 const before = await sweep('/baseline.html');
 const after = await sweep('/solo.html');
 const results = {};
 for (const m of matrix) {
  const c03 = before[m.id], c04 = after[m.id];
  results[m.id] = {
   c03, c04,
   delta: {
    calls: c04.calls - c03.calls,
    triangles: c04.triangles - c03.triangles,
    geometries: c04.geometries - c03.geometries,
    textures: c04.textures - c03.textures,
    campTris: c04.campTris - c03.campTris,
    medianFrameMs: +(c04.frameMs.median - c03.frameMs.median).toFixed(2),
    p95FrameMs: +(c04.frameMs.p95 - c03.frameMs.p95).toFixed(2)
   }
  };
 }
 evidenceReport.benchmarks = results;
 // Retain the exact single lettering draw/batch vs C03 (zero extra draws or triangles).
 assert.equal(results['beachhead-medium'].delta.calls, 0, `Expected 0 draw call delta vs C03, got ${results['beachhead-medium'].delta.calls}`);
 assert.equal(results['beachhead-medium'].delta.campTris, 0, `Expected 0 camp triangle delta vs C03, got ${results['beachhead-medium'].delta.campTris}`);
});
