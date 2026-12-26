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
const BASELINE_C04_SOLO = process.env.C05_BASELINE_C04_SOLO || '';
const EVIDENCE_DIR = process.env.C05_EVIDENCE_DIR || '';
const RUN_BENCHMARK = process.env.C05_RUN_BENCHMARK === '1';

const SOLO_A_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C05-A_Solo.html');
const SOLO_B_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C05-B_Solo.html');
const ZIP_A_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C05-A_Itch_Multiplayer.zip');
const ZIP_B_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C05-B_Itch_Multiplayer.zip');

function startServer(mpDirA, mpDirB) {
 const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const mapFile = {
   '/c04.html': [BASELINE_C04_SOLO, 'text/html; charset=utf-8'],
   '/solo-a.html': [SOLO_A_PATH, 'text/html; charset=utf-8'],
   '/solo-b.html': [SOLO_B_PATH, 'text/html; charset=utf-8'],
   '/mp-a/index.html': [path.join(mpDirA, 'index.html'), 'text/html; charset=utf-8'],
   '/mp-a/game3d.mjs': [path.join(mpDirA, 'game3d.mjs'), 'text/javascript; charset=utf-8'],
   '/mp-a/p2p_transport.mjs': [path.join(mpDirA, 'p2p_transport.mjs'), 'text/javascript; charset=utf-8'],
   '/mp-b/index.html': [path.join(mpDirB, 'index.html'), 'text/html; charset=utf-8'],
   '/mp-b/game3d.mjs': [path.join(mpDirB, 'game3d.mjs'), 'text/javascript; charset=utf-8'],
   '/mp-b/p2p_transport.mjs': [path.join(mpDirB, 'p2p_transport.mjs'), 'text/javascript; charset=utf-8']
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

async function exitFocusIfOpen(page) {
 const btn = page.locator('#focusExit');
 if (await btn.count() && await btn.isVisible()) {
  await btn.click();
  await waitFrames(page, 8);
 }
}

async function returnToMenuViaUI(p) {
 await exitFocusIfOpen(p);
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
 await exitFocusIfOpen(page);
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

async function measureBidirectionalPan(page, shotPrefix = '') {
 const sample = () => page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const cl = dev.envPresentation().campLetters;
  const l = cl.labels[0]; // BASE CAMP
  const terrainScreen = dev.project(l.x, l.groundY, l.z);
  const labelVisScreen = dev.project(l.x + l.parallaxX, l.y, l.z + l.parallaxZ);
  return {
   camX: +cl.parallax.camX.toFixed(4),
   camZ: +cl.parallax.camZ.toFixed(4),
   parallaxX: +l.parallaxX.toFixed(5),
   parallaxZ: +l.parallaxZ.toFixed(5),
   parallaxMag: +Math.hypot(l.parallaxX, l.parallaxZ).toFixed(5),
   terrainPx: { x: +terrainScreen.x.toFixed(2), y: +terrainScreen.y.toFixed(2) },
   labelVisPx: { x: +labelVisScreen.x.toFixed(2), y: +labelVisScreen.y.toFixed(2) }
  };
 });

 await page.waitForSelector('#cameraHome', { state: 'visible', timeout: 10000 });
 await page.click('#cameraHome');
 // Blur button and focus canvas so WASD pans cleanly in both directions.
 await page.evaluate(() => { document.activeElement?.blur?.(); document.getElementById('scene')?.focus?.(); });
 await waitFrames(page, 6);
 const home0 = await sample();

 // Pan WEST toward BASE CAMP (a key, 6 rendered frames)
 await page.keyboard.down('a');
 await waitFrames(page, 6);
 await page.keyboard.up('a');
 await waitFrames(page, 3);
 const west1 = await sample();
 if (shotPrefix) await saveShot(page, `${shotPrefix}_pan_0_west.png`);

 // Pan EAST away from BASE CAMP (d key, 6 rendered frames)
 await page.keyboard.down('d');
 await waitFrames(page, 6);
 await page.keyboard.up('d');
 await waitFrames(page, 3);
 const east2 = await sample();
 if (shotPrefix) await saveShot(page, `${shotPrefix}_pan_1_east.png`);

 // Pan WEST back toward BASE CAMP (a key, 6 rendered frames)
 await page.keyboard.down('a');
 await waitFrames(page, 6);
 await page.keyboard.up('a');
 await waitFrames(page, 3);
 const west3 = await sample();
 if (shotPrefix) await saveShot(page, `${shotPrefix}_pan_2_west_return.png`);

 // Reset via #cameraHome -> exact zero drift vs home0
 await page.click('#cameraHome');
 await waitFrames(page, 6);
 const reset4 = await sample();

 const dist2 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
 const legEastTerrain = dist2(west1.terrainPx, east2.terrainPx);
 const legEastLabel = dist2(west1.labelVisPx, east2.labelVisPx);
 const legWestTerrain = dist2(east2.terrainPx, west3.terrainPx);
 const legWestLabel = dist2(east2.labelVisPx, west3.labelVisPx);
 return {
  home0, west1, east2, west3, reset4,
  eastLeg: {
   terrainPx: +legEastTerrain.toFixed(2),
   labelPx: +legEastLabel.toFixed(2),
   speedRatio: legEastTerrain > 1 ? +(legEastLabel / legEastTerrain).toFixed(4) : 1
  },
  westLeg: {
   terrainPx: +legWestTerrain.toFixed(2),
   labelPx: +legWestLabel.toFixed(2),
   speedRatio: legWestTerrain > 1 ? +(legWestLabel / legWestTerrain).toFixed(4) : 1
  }
 };
}

let browser, serverObj, mpDirA, mpDirB;
const evidenceReport = { generatedAt: new Date().toISOString(), checks: {}, benchmarks: {} };

before(async () => {
 for (const f of [SOLO_A_PATH, SOLO_B_PATH, ZIP_A_PATH, ZIP_B_PATH]) {
  assert.ok(fs.existsSync(f), `Missing C05 artifact: ${f}`);
 }
 mpDirA = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-prop-c05-mpa-'));
 mpDirB = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-prop-c05-mpb-'));
 execFileSync('python3', ['-m', 'zipfile', '-e', ZIP_A_PATH, mpDirA]);
 execFileSync('python3', ['-m', 'zipfile', '-e', ZIP_B_PATH, mpDirB]);
 serverObj = await startServer(mpDirA, mpDirB);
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
 if (mpDirA) fs.rmSync(mpDirA, { recursive: true, force: true });
 if (mpDirB) fs.rmSync(mpDirB, { recursive: true, force: true });
});

test('PROP-01-P02-C05 Browser 1: Matched C04 vs C05-A vs C05-B across all 4 nodes (desktop + mobile), solid walnut serif +Y mesh, Variant B shadow checks, bidirectional pan parallax vs C04, yaw/zoom/reset invariance, occupied & combat fades, click-through, travel panel, and GPU lifecycle', async () => {
 const pageErrors = [];
 const unexpectedExt = [];

 // 0. Capture matched C04 baseline screenshots + identical bidirectional pan measurement on C04
 if (!process.env.C05_SKIP_BEFORE && BASELINE_C04_SOLO && fs.existsSync(BASELINE_C04_SOLO) && EVIDENCE_DIR) {
  const bCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
   const bPage = await bCtx.newPage();
   await attachOfflineRoutes(bPage);
   await bPage.goto(`http://127.0.0.1:${serverObj.port}/c04.html`, { waitUntil: 'domcontentloaded' });
   await bPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
   await startSoloCampaign(bPage, { pickLone: true });
   await setQuality(bPage, 'auto', true);

   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
   await waitFrames(bPage, 8);
   await saveShot(bPage, '01_c04_beachhead_overview.png');

   // Measure identical bidirectional pan on exact C04 for direct C04 vs C05 parallax comparison
   const c04Pan = await measureBidirectionalPan(bPage);
   evidenceReport.checks.c04BaselinePan = c04Pan;

   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 13.0; s.z = 10.2; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 10);
   await saveShot(bPage, '04_c04_beachhead_closeup.png');
   await exitFocusIfOpen(bPage);

   await travelToNodeViaUI(bPage, 'wilderness_a');
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 21.5; s.z = 12.2; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 8);
   await saveShot(bPage, '10_c04_wilderness_a_forward.png');
   await exitFocusIfOpen(bPage);

   await travelToNodeViaUI(bPage, 'eastern_front');
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.5; s.z = 12.2; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 8);
   await saveShot(bPage, '16_c04_eastern_front_camps.png');
   await exitFocusIfOpen(bPage);

   await returnToMenuViaUI(bPage);
   await startSoloCampaign(bPage, { pickLone: true });
   await travelToNodeViaUI(bPage, 'wilderness_b');
   await bPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.0; s.z = 12.5; s.route = []; } });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 8);
   await saveShot(bPage, '13_c04_wilderness_b_camps.png');
   await exitFocusIfOpen(bPage);
  } finally {
   await bCtx.close();
  }

  const bMobCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  try {
   const bMob = await bMobCtx.newPage();
   await attachOfflineRoutes(bMob);
   await bMob.goto(`http://127.0.0.1:${serverObj.port}/c04.html`, { waitUntil: 'domcontentloaded' });
   await bMob.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
   await startSoloCampaign(bMob, { pickLone: true });
   await bMob.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
   await waitFrames(bMob, 8);
   await saveShot(bMob, '22_c04_mobile_beachhead.png');
  } finally {
   await bMobCtx.close();
  }
 }

 // 1. Verify standalone C05-B Solo build boots cleanly with Variant B default & badge PROP-01-P02-C05-B
 {
  const bSoloCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
   const bPage = await bSoloCtx.newPage();
   bPage.on('pageerror', e => pageErrors.push(String(e)));
   await attachOfflineRoutes(bPage);
   await bPage.goto(`http://127.0.0.1:${serverObj.port}/solo-b.html`, { waitUntil: 'domcontentloaded' });
   await bPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
   await startSoloCampaign(bPage, { pickLone: true });
   const bBoot = await bPage.evaluate(() => ({
    badge: document.getElementById('campBrandVersion')?.textContent || '',
    variant: window.__VEILWARDS_DEV__.campLetterVariant(),
    campLetters: window.__VEILWARDS_DEV__.envPresentation()?.campLetters
   }));
   assert.equal(bBoot.badge, 'PROP-01-P02-C05-B');
   assert.equal(bBoot.variant, 'B');
   assert.equal(bBoot.campLetters.variant, 'B');
   assert.equal(bBoot.campLetters.shadow.visible, true);
   assert.equal(bBoot.campLetters.shadow.draws, 1);
   evidenceReport.checks.standaloneB = { badge: bBoot.badge, variant: bBoot.variant, shadow: bBoot.campLetters.shadow };
  } finally {
   await bSoloCtx.close();
  }
 }

 // 2. Main C05 A/B matched inspection, mesh proofs, bidirectional parallax, combat/occupied fades, all 4 nodes
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
 try {
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push(String(e)));
  const ext = await attachOfflineRoutes(page);
  await page.goto(`http://127.0.0.1:${serverObj.port}/solo-a.html`, { waitUntil: 'domcontentloaded' });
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
    variant: dev.campLetterVariant(),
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

  const snapAB = async (nameA, nameB) => {
   await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('A'));
   await waitFrames(page, 4);
   await saveShot(page, nameA);
   await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('B'));
   await waitFrames(page, 4);
   await saveShot(page, nameB);
   await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('A'));
   await waitFrames(page, 2);
  };

  await setQuality(page, 'auto', true);
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
  await waitFrames(page, 8);

  const bhStatsA = await readStats();
  assert.equal(bhStatsA.nodeId, 'beachhead');
  assert.equal(bhStatsA.brandBadge, 'PROP-01-P02-C05-A');
  assert.equal(bhStatsA.variant, 'A');
  assert.equal(bhStatsA.env.campLetters.plane, 'horizontal-xz');
  assert.deepEqual(bhStatsA.env.campLetters.normal, [0, 1, 0]);
  assert.equal(bhStatsA.env.campLetters.colorHex, '#62452e');
  assert.equal(bhStatsA.env.campLetters.outlined, false);
  assert.equal(bhStatsA.env.campLetters.shadow.draws, 0);
  assert.equal(bhStatsA.env.atlasDraws, 0);
  assert.deepEqual(bhStatsA.env.atlasLabels.map(l => l.text), ['A']);
  assert.equal(bhStatsA.env.propInstances, 21);

  // Live Three.js scene mesh verification for BOTH sky mesh and Variant B terrain shadow mesh
  const meshProof = await page.evaluate(() => {
   const dev = window.__VEILWARDS_DEV__;
   const cl = dev.envPresentation().campLetters;
   let skyMesh = null, shMesh = null;
   dev.scene.traverse(obj => {
    if (obj.isMesh && obj.renderOrder === 6 && obj.geometry?.attributes?.campAnchor) skyMesh = obj;
    if (obj.isMesh && obj.renderOrder === 2 && obj.geometry?.attributes?.color && obj.material?.polygonOffset) shMesh = obj;
   });
   if (!skyMesh || !shMesh) return { found: false };
   const pos = skyMesh.geometry.attributes.position.array;
   const idx = skyMesh.geometry.index.array;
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
    skyTriangles: idx.length / 3,
    shadowTriangles: shMesh.geometry.index.array.length / 3,
    sharedAtlasTexture: skyMesh.material.map === shMesh.material.map,
    maxYSpread: +maxYSpread.toFixed(6),
    minNormalY: +minNy.toFixed(6),
    maxNormalXZ: +maxNxz.toFixed(6),
    skyDepthTest: !!skyMesh.material.depthTest,
    skyDepthWrite: !!skyMesh.material.depthWrite,
    skyForceSinglePass: !!skyMesh.material.forceSinglePass,
    shadowDepthTest: !!shMesh.material.depthTest,
    shadowDepthWrite: !!shMesh.material.depthWrite,
    shadowPolygonOffset: !!shMesh.material.polygonOffset,
    shadowVisibleInA: !!shMesh.visible
   };
  });
  assert.equal(meshProof.found, true);
  assert.equal(meshProof.sharedAtlasTexture, true);
  assert.equal(meshProof.maxYSpread, 0);
  assert.equal(meshProof.minNormalY, 1);
  assert.equal(meshProof.maxNormalXZ, 0);
  assert.equal(meshProof.shadowPolygonOffset, true);
  assert.equal(meshProof.shadowVisibleInA, false);

  // Verify A vs B draw count delta on identical frame (+1 draw call, 0 extra textures)
  await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('B'));
  await waitFrames(page, 4);
  const bhStatsB = await readStats();
  assert.equal(bhStatsB.env.campLetters.shadow.draws, 1);
  assert.equal(bhStatsB.render.calls - bhStatsA.render.calls, 1, 'Variant B must add exactly 1 shared shadow draw call');
  assert.equal(bhStatsB.render.textures - bhStatsA.render.textures, 0, 'Variant B must add 0 extra GPU textures');
  await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('A'));

  await snapAB('02_c05a_beachhead_overview.png', '03_c05b_beachhead_overview.png');

  // Click-through move order directly over elevated BASE CAMP lettering (in Variant B too)
  await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('B'));
  await waitFrames(page, 3);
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
  assert.ok(afterOrder.routeLen > 0 || Math.hypot(afterOrder.x - 15.0, afterOrder.z - 10.5) > 0.05, 'C05 lettering and shadow must never block move orders');
  await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('A'));

  // Beachhead closeup A/B (both BASE CAMP and SUPPLY CAMP clearly legible and non-faded!)
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 13.0; s.z = 10.2; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 10);
  const bhCloseLabels = await page.evaluate(() => window.__VEILWARDS_DEV__.envPresentation().campLetters.labels.map(l => ({ text: l.text, occupied: l.occupied, alpha: +l.alpha.toFixed(3) })));
  assert.equal(bhCloseLabels.every(l => !l.occupied), true, `Expected no false occupancy fade at (13.0, 10.2): ${JSON.stringify(bhCloseLabels)}`);
  await snapAB('05_c05a_beachhead_closeup.png', '06_c05b_beachhead_closeup.png');
  await exitFocusIfOpen(page);

  // Bidirectional camera pan measurement (Variant B active so pan shots also show sky gliding over fixed shadow!)
  await page.evaluate(() => {
   const s = window.__VEILWARDS_DEV__.read().squads[0];
   if (s) { s.x = 15.0; s.z = 10.5; s.route = []; }
   window.__VEILWARDS_DEV__.setCampLetterVariant('B');
  });
  await waitFrames(page, 4);
  const c05Pan = await measureBidirectionalPan(page, '07_c05b');
  assert.ok(c05Pan.eastLeg.terrainPx > 40 && c05Pan.westLeg.terrainPx > 40, `Expected measurable bidirectional pans: ${JSON.stringify(c05Pan)}`);
  assert.ok(c05Pan.eastLeg.speedRatio > 1.03 && c05Pan.eastLeg.speedRatio < 1.12, `Expected stronger restrained east pan ratio, got ${c05Pan.eastLeg.speedRatio}`);
  assert.ok(c05Pan.westLeg.speedRatio > 1.03 && c05Pan.westLeg.speedRatio < 1.12, `Expected stronger restrained west pan ratio, got ${c05Pan.westLeg.speedRatio}`);
  assert.ok(Math.abs(c05Pan.reset4.parallaxX - c05Pan.home0.parallaxX) < 1e-4 && Math.abs(c05Pan.reset4.parallaxZ - c05Pan.home0.parallaxZ) < 1e-4, 'Expected zero drift after #cameraHome reset');
  assert.ok(c05Pan.west1.parallaxMag <= 0.68 + 1e-4 && c05Pan.east2.parallaxMag <= 0.68 + 1e-4, 'Parallax must stay within 0.68 cell cap');

  // Zoom and 180-deg yaw invariance (normal projection only, zero synthetic shift)
  await page.click('#cameraIn');
  await waitFrames(page, 6);
  const panZoom = await page.evaluate(() => {
   const l = window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0];
   return { px: +l.parallaxX.toFixed(5), pz: +l.parallaxZ.toFixed(5) };
  });
  assert.ok(Math.abs(panZoom.px - c05Pan.reset4.parallaxX) < 1e-4 && Math.abs(panZoom.pz - c05Pan.reset4.parallaxZ) < 1e-4, 'Zoom must not alter parallax offset');
  await page.click('#cameraHome');
  await waitFrames(page, 6);
  await page.evaluate(() => window.__VEILWARDS_DEV__.setCameraYaw(Math.atan2(16, 20) + Math.PI));
  await waitFrames(page, 8);
  const panRot180 = await page.evaluate(() => {
   const env = window.__VEILWARDS_DEV__.envPresentation();
   const l = env.campLetters.labels[0];
   return { px: +l.parallaxX.toFixed(5), pz: +l.parallaxZ.toFixed(5), flipped: env.atlasFlipped };
  });
  assert.ok(Math.abs(panRot180.px - c05Pan.reset4.parallaxX) < 1e-4 && Math.abs(panRot180.pz - c05Pan.reset4.parallaxZ) < 1e-4, 'Yaw rotation must not alter parallax offset');
  assert.equal(panRot180.flipped, false);
  await saveShot(page, '08_c05b_camera_rotated_180.png');
  await page.click('#cameraHome');
  await waitFrames(page, 6);

  // Occupied fade + restoration (verify both A and B fade cleanly when army stands beneath text)
  await page.evaluate(() => {
   const dev = window.__VEILWARDS_DEV__;
   const l = dev.envPresentation().campLetters.labels[0];
   const s = dev.read().squads[0];
   s.x = l.visX; s.z = l.visZ; s.route = [];
  });
  await page.waitForFunction(() => {
   const l = window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0];
   return l.occupied && l.alpha <= 0.13;
  }, { timeout: 8000 });
  await snapAB('09a_c05a_base_occupied.png', '09b_c05b_base_occupied.png');

  // Actual combat right beneath BASE CAMP -> enemies + hero fighting while text & shadow stay faded and unobtrusive
  await page.evaluate(() => {
   const dev = window.__VEILWARDS_DEV__;
   const st = dev.read();
   const l = dev.envPresentation().campLetters.labels[0];
   st.squads[0].x = l.visX - 0.3; st.squads[0].z = l.visZ; st.squads[0].route = [];
   st.enemies.push(
    { id: 9901, kind: 'grunt', x: l.visX + 0.5, z: l.visZ, hp: 180, maxHp: 180, damage: 1, rate: 1.5, attack: 1.5, speed: 0.4, heading: 0, motion: 1, flash: 0.2, attackPulse: 0.2, route: [] },
    { id: 9902, kind: 'swift', x: l.visX + 0.2, z: l.visZ + 0.5, hp: 140, maxHp: 140, damage: 1, rate: 1.5, attack: 1.5, speed: 0.5, heading: 0, motion: 1, flash: 0, attackPulse: 0.15, route: [] }
   );
  });
  await waitFrames(page, 10);
  await snapAB('09c_c05a_beachhead_combat.png', '09d_c05b_beachhead_combat.png');
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   st.enemies = st.enemies.filter(e => e.id !== 9901 && e.id !== 9902);
   st.squads[0].x = 15.0; st.squads[0].z = 10.5; st.squads[0].route = [];
  });
  await page.waitForFunction(() => {
   const l = window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0];
   return !l.occupied && l.alpha >= 0.59;
  }, { timeout: 8000 });

  // Preserved treasure (!) & capture A ✓ smoke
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

  // Wilderness A + C03 travel panel dismissal regression smoke + matched A/B captures
  await travelToNodeViaUI(page, 'wilderness_a');
  for (const [x, visible] of [[7, true], [21, false], [50, true], [22, false], [7, true], [19, false]]) {
   await page.evaluate(x => Object.assign(window.__VEILWARDS_DEV__.read().squads[0], { x, z: 12, route: [] }), x);
   await waitFrames(page, 3);
   assert.equal(await page.locator('#campaignActionBar [data-camp-action="travel"]').count() > 0, visible);
  }
  const wlaStats = await readStats();
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 21.5; s.z = 12.2; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 8);
  await snapAB('11_c05a_wilderness_a_forward.png', '12_c05b_wilderness_a_forward.png');
  await exitFocusIfOpen(page);

  // Eastern Front western camps + staging A/B
  await travelToNodeViaUI(page, 'eastern_front');
  const efStats = await readStats();
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.5; s.z = 12.2; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 8);
  await snapAB('17_c05a_eastern_front_camps.png', '18_c05b_eastern_front_camps.png');
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 44.5; s.z = 12.0; s.route = []; } });
  await waitFrames(page, 8);
  await snapAB('19_c05a_eastern_front_staging.png', '20_c05b_eastern_front_staging.png');
  await exitFocusIfOpen(page);

  // Wilderness B (sloped highlands) A/B
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await travelToNodeViaUI(page, 'wilderness_b');
  const wlbStats = await readStats();
  await page.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 11.0; s.z = 12.5; s.route = []; } });
  await page.keyboard.press('f');
  await waitFrames(page, 8);
  await snapAB('14_c05a_wilderness_b_camps.png', '15_c05b_wilderness_b_camps.png');
  await exitFocusIfOpen(page);

  // GPU resource lifecycle across reset & re-entry
  const mem1 = (await readStats()).render;
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await waitFrames(page, 8);
  const mem2 = (await readStats()).render;
  assert.ok(Math.abs(mem2.geometries - mem1.geometries) <= 12, `Geometry leak detected: ${mem1.geometries} -> ${mem2.geometries}`);
  assert.ok(Math.abs(mem2.textures - mem1.textures) <= 6, `Texture leak detected: ${mem1.textures} -> ${mem2.textures}`);

  // Training Ground smoke check -> zero Act I inscriptions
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
   beachheadA: bhStatsA,
   beachheadB: bhStatsB,
   meshProof,
   c05Pan,
   panZoom,
   panRot180,
   wildernessA: wlaStats,
   wildernessB: wlbStats,
   easternFront: efStats,
   gpuLifecycle: { mem1, mem2 }
  };
 } finally {
  await ctx.close();
 }

 // 3. Mobile landscape (844x390, touch, DPR 2) matched A & B across all 4 nodes
 const mobCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
 try {
  const mobPage = await mobCtx.newPage();
  mobPage.on('pageerror', e => pageErrors.push(String(e)));
  await attachOfflineRoutes(mobPage);
  await mobPage.goto(`http://127.0.0.1:${serverObj.port}/solo-a.html`, { waitUntil: 'domcontentloaded' });
  await mobPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(mobPage, { pickLone: true });
  await mobPage.evaluate(() => { const s = window.__VEILWARDS_DEV__.read().squads[0]; if (s) { s.x = 15.0; s.z = 10.5; s.route = []; } });
  await waitFrames(mobPage, 8);
  await saveShot(mobPage, '23_c05a_mobile_beachhead.png');
  await mobPage.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('B'));
  await waitFrames(mobPage, 4);
  await saveShot(mobPage, '24_c05b_mobile_beachhead.png');
  await mobPage.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('A'));
  await mobPage.locator('#campObjStrip button').first().tap();
  for (const target of ['wilderness_a', 'eastern_front', 'wilderness_b']) {
   if (target === 'wilderness_b') {
    await returnToMenuViaUI(mobPage);
    await startSoloCampaign(mobPage);
   }
   await travelToNodeViaUI(mobPage, target);
   await mobPage.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('A'));
   await waitFrames(mobPage, 4);
   await saveShot(mobPage, `mobile_${target}_A.png`);
   await mobPage.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterVariant('B'));
   await waitFrames(mobPage, 4);
   await saveShot(mobPage, `mobile_${target}_B.png`);
  }
 } finally {
  await mobCtx.close();
 }

 assert.deepEqual(unexpectedExt, [], `Unexpected external requests: ${unexpectedExt.join(', ')}`);
 assert.deepEqual(pageErrors, [], `Unhandled page errors: ${pageErrors.join(' | ')}`);
});

test('PROP-01-P02-C05 Browser 2: Three-Way Matched Comparative Benchmark (C04 9ec0012 vs C05-A vs C05-B)', { skip: !RUN_BENCHMARK || !BASELINE_C04_SOLO }, async () => {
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
      campTris: env.campLetters?.triangles || 0,
      shadowDraws: env.campLetters?.shadow?.draws || 0
     });
    } else {
     requestAnimationFrame(step);
    }
   };
   requestAnimationFrame(step);
  }), Number(process.env.C05_FRAMES || 16));
  return {
   lod: sample.lod, shadows: sample.shadows, frameMs: percentiles(sample.dts),
   calls: sample.calls, triangles: sample.triangles,
   geometries: sample.geometries, textures: sample.textures,
   campTris: sample.campTris, shadowDraws: sample.shadowDraws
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

 const c04 = await sweep('/c04.html');
 const c05A = await sweep('/solo-a.html');
 const c05B = await sweep('/solo-b.html');
 const results = {};
 for (const m of matrix) {
  results[m.id] = {
   c04: c04[m.id],
   c05A: c05A[m.id],
   c05B: c05B[m.id],
   deltaAvsC04: {
    calls: c05A[m.id].calls - c04[m.id].calls,
    triangles: c05A[m.id].triangles - c04[m.id].triangles,
    geometries: c05A[m.id].geometries - c04[m.id].geometries,
    textures: c05A[m.id].textures - c04[m.id].textures,
    medianFrameMs: +(c05A[m.id].frameMs.median - c04[m.id].frameMs.median).toFixed(2),
    p95FrameMs: +(c05A[m.id].frameMs.p95 - c04[m.id].frameMs.p95).toFixed(2)
   },
   deltaBvsA: {
    calls: c05B[m.id].calls - c05A[m.id].calls,
    triangles: c05B[m.id].triangles - c05A[m.id].triangles,
    geometries: c05B[m.id].geometries - c05A[m.id].geometries,
    textures: c05B[m.id].textures - c05A[m.id].textures,
    medianFrameMs: +(c05B[m.id].frameMs.median - c05A[m.id].frameMs.median).toFixed(2),
    p95FrameMs: +(c05B[m.id].frameMs.p95 - c05A[m.id].frameMs.p95).toFixed(2)
   }
  };
 }
 evidenceReport.benchmarks = results;
 // Variant A keeps exact 0 draw-call delta vs C04; Variant B adds at most 1 shared shadow draw call and 0 textures.
 for (const m of matrix) {
  assert.equal(results[m.id].deltaAvsC04.calls, 0, `${m.id}: C05-A must add 0 draw calls vs C04`);
  assert.equal(results[m.id].deltaAvsC04.textures, 0, `${m.id}: C05-A must add 0 textures vs C04`);
  assert.equal(results[m.id].deltaBvsA.calls, 1, `${m.id}: C05-B must add exactly 1 shared shadow draw vs C05-A`);
  assert.equal(results[m.id].deltaBvsA.textures, 0, `${m.id}: C05-B must add 0 extra textures vs C05-A`);
 }
});
