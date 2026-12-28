import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, launchOptions } from './silhouette-fixture.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST_DIR = path.join(ROOT, 'dist');
const THREE_DIR = process.env.THREE_BUILD_DIR || '/tmp/vw-browser-deps/node_modules/three/build';
const STUDIO_SOLO_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C06_Landmark_Label_Studio_Solo.html');
const STANDARD_SOLO_PATH = path.join(DIST_DIR, 'Veilwards_v4.49_Solo.html');
const REF_C05A_PATH = process.env.C06_REF_C05A_SOLO || '';
const REF_C05B_PATH = process.env.C06_REF_C05B_SOLO || '';
const EVIDENCE_DIR = process.env.C06_EVIDENCE_DIR || '';

function startServer() {
 const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const mapFile = {
   '/studio.html': [STUDIO_SOLO_PATH, 'text/html; charset=utf-8'],
   '/standard.html': [STANDARD_SOLO_PATH, 'text/html; charset=utf-8'],
   '/ref-c05a.html': [REF_C05A_PATH, 'text/html; charset=utf-8'],
   '/ref-c05b.html': [REF_C05B_PATH, 'text/html; charset=utf-8']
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

async function waitFrames(page, n = 5) {
 await page.evaluate(count => new Promise(resolve => {
  let left = count;
  const step = () => { if (--left <= 0) resolve(); else requestAnimationFrame(step); };
  requestAnimationFrame(step);
 }), n);
}

async function saveShot(page, name) {
 if (!EVIDENCE_DIR) return null;
 const dir = path.join(EVIDENCE_DIR, 'screenshots');
 fs.mkdirSync(dir, { recursive: true });
 const out = path.join(dir, name);
 await page.screenshot({ path: out });
 return out;
}

async function startSoloCampaign(page) {
 await page.click('#startSolo');
 await page.waitForSelector('#draftScreen:not([hidden])', { timeout: 15000 });
 const picks = page.locator('#draftChoices button');
 const count = await picks.count();
 let clicked = false;
 for (let i = 0; i < count; i++) {
  const txt = await picks.nth(i).textContent();
  if (/Lone Hero/i.test(txt || '')) { await picks.nth(i).click(); clicked = true; break; }
 }
 if (!clicked) await picks.first().click();
 await page.waitForFunction(() => window.__VEILWARDS_DEV__?.read()?.phase === 'combat', { timeout: 20000 });
 await waitFrames(page, 6);
}

async function positionClearOfBaseCamp(page) {
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  for (const s of st.squads) {
   if (s.alive && !s.retired) { s.x = 13.0; s.z = 10.2; s.route = []; s.target = null; s.hp = s.maxHp; }
  }
  for (const e of st.enemies) { e.hp = 0; }
 });
 await page.click('#cameraHome');
 await waitFrames(page, 8);
}

async function captureRegionPng(page, clip) {
 return await page.screenshot({ clip });
}

function bufDiffBytes(a, b) {
 if (!a || !b) return 0;
 const len = Math.min(a.length, b.length);
 let diff = Math.abs(a.length - b.length);
 for (let i = 0; i < len; i++) {
  if (a[i] !== b[i]) diff++;
 }
 return diff;
}

async function setRangeValue(page, selector, val) {
 await page.locator(selector).evaluate((el, v) => {
  const details = el.closest('details');
  if (details) details.open = true;
  el.value = String(v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
 }, val);
 await waitFrames(page, 4);
}

async function setHexValue(page, selector, hex) {
 await page.locator(selector).evaluate((el, v) => {
  const details = el.closest('details');
  if (details) details.open = true;
  el.value = String(v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
 }, hex);
 await waitFrames(page, 4);
}

async function setSelectValue(page, selector, val) {
 await page.locator(selector).evaluate((el, v) => {
  const details = el.closest('details');
  if (details) details.open = true;
  el.value = String(v);
  el.dispatchEvent(new Event('change', { bubbles: true }));
 }, val);
 await waitFrames(page, 4);
}

async function measureBidirectionalPan(page) {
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

 await page.click('#cameraHome');
 await page.evaluate(() => { document.activeElement?.blur?.(); document.getElementById('scene')?.focus?.(); });
 await waitFrames(page, 6);
 const home0 = await sample();

 await page.keyboard.down('a');
 await waitFrames(page, 6);
 await page.keyboard.up('a');
 await waitFrames(page, 3);
 const west1 = await sample();

 await page.keyboard.down('d');
 await waitFrames(page, 6);
 await page.keyboard.up('d');
 await waitFrames(page, 3);
 const east2 = await sample();

 await page.keyboard.down('a');
 await waitFrames(page, 6);
 await page.keyboard.up('a');
 await waitFrames(page, 3);
 const west3 = await sample();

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
  eastLeg: { terrainPx: +legEastTerrain.toFixed(2), labelPx: +legEastLabel.toFixed(2), speedRatio: legEastTerrain > 1 ? +(legEastLabel / legEastTerrain).toFixed(4) : 1 },
  westLeg: { terrainPx: +legWestTerrain.toFixed(2), labelPx: +legWestLabel.toFixed(2), speedRatio: legWestTerrain > 1 ? +(legWestLabel / legWestTerrain).toFixed(4) : 1 }
 };
}

async function travelToNode(page, targetNodeId) {
 await page.evaluate(target => {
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
  const goWest = (cur === 'eastern_front') || (target === 'beachhead');
  const posByNode = goWest
   ? { beachhead: { x: 6, z: 10 }, wilderness_a: { x: 7, z: 12 }, wilderness_b: { x: 6, z: 11 }, eastern_front: { x: 6, z: 12 } }
   : { beachhead: { x: 35, z: 11 }, wilderness_a: { x: 50, z: 12 }, wilderness_b: { x: 50, z: 11 }, eastern_front: { x: 6, z: 12 } };
  const destPos = posByNode[cur] || { x: 35, z: 11 };
  for (const s of st.squads) {
   if (s.alive && !s.retired) { s.x = destPos.x; s.z = destPos.z; s.route = []; s.target = null; s.lastCombatAt = -999; s.hp = s.maxHp; }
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

let browser, serverObj;
const report = { generatedAt: new Date().toISOString(), checks: {} };

before(async () => {
 assert.ok(fs.existsSync(STUDIO_SOLO_PATH), `Missing Studio Solo artifact: ${STUDIO_SOLO_PATH}`);
 assert.ok(fs.existsSync(STANDARD_SOLO_PATH), `Missing Standard Solo artifact: ${STANDARD_SOLO_PATH}`);
 serverObj = await startServer();
 browser = await chromium.launch({
  ...launchOptions,
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: [...launchOptions.args, '--no-sandbox']
 });
});

after(async () => {
 if (EVIDENCE_DIR) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'c06_browser_report.json'), JSON.stringify(report, null, 2) + '\n');
 }
 if (browser) await browser.close();
 if (serverObj?.server) await new Promise(r => serverObj.server.close(r));
});

test('PROP-01-P02-C06 Browser Suite: Non-studio exclusion, C05-A/B reference resets, every control pixel verification, Arc/S/Wave curves, softness, parallax 0/100/200%, live combat/input isolation, 4-node persistence, mobile touch, reload/corrupt storage & GPU stability', async () => {
 const baseUrl = `http://127.0.0.1:${serverObj.port}`;
 const pageErrors = [];

 // 1. Non-studio build must NOT expose Landmark Label Studio UI
 {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push(`std: ${e.message}`));
  const ext = await attachOfflineRoutes(page);
  await page.goto(`${baseUrl}/standard.html`, { waitUntil: 'domcontentloaded' });
  await startSoloCampaign(page);
  const stdCheck = await page.evaluate(() => ({
   studioEnabled: window.__VEILWARDS_DEV__.landmarkStudioEnabled(),
   variant: window.__VEILWARDS_DEV__.campLetterVariant(),
   toggleHidden: document.getElementById('landmarkStudioToggle')?.hidden === true,
   panelHidden: document.getElementById('landmarkStudioPanel')?.hidden === true
  }));
  assert.equal(stdCheck.studioEnabled, false);
  assert.equal(stdCheck.variant, 'A');
  assert.equal(stdCheck.toggleHidden, true);
  assert.equal(stdCheck.panelHidden, true);
  assert.equal(ext.length, 0);
  report.checks.nonStudioExclusion = stdCheck;
  await ctx.close();
 }

 // 2. Clean C05-A and C05-B reference captures (matched camera) if provided
 const refClip = { x: 60, y: 40, width: 420, height: 260 };
 if (REF_C05A_PATH && fs.existsSync(REF_C05A_PATH)) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await attachOfflineRoutes(page);
  await page.goto(`${baseUrl}/ref-c05a.html`, { waitUntil: 'domcontentloaded' });
  await startSoloCampaign(page);
  await positionClearOfBaseCamp(page);
  await saveShot(page, '01_ref_c05a_beachhead.png');
  report.checks.refC05A = await page.evaluate(() => {
   const cl = window.__VEILWARDS_DEV__.envPresentation().campLetters;
   const info = window.__VEILWARDS_DEV__.rendererInstance.info;
   return { variant: cl.variant, colorHex: cl.colorHex, idleAlpha: cl.idleAlpha, worldScale: cl.worldScale, draws: info.render.calls, tris: info.render.triangles, textures: info.memory.textures };
  });
  await ctx.close();
 }
 if (REF_C05B_PATH && fs.existsSync(REF_C05B_PATH)) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await attachOfflineRoutes(page);
  await page.goto(`${baseUrl}/ref-c05b.html`, { waitUntil: 'domcontentloaded' });
  await startSoloCampaign(page);
  await positionClearOfBaseCamp(page);
  await saveShot(page, '02_ref_c05b_beachhead.png');
  report.checks.refC05B = await page.evaluate(() => {
   const cl = window.__VEILWARDS_DEV__.envPresentation().campLetters;
   const info = window.__VEILWARDS_DEV__.rendererInstance.info;
   return { variant: cl.variant, colorHex: cl.colorHex, idleAlpha: cl.idleAlpha, worldScale: cl.worldScale, shadow: cl.shadow, draws: info.render.calls, tris: info.render.triangles, textures: info.memory.textures };
  });
  await ctx.close();
 }

 // 3. Main Studio Solo desktop verification
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 const page = await ctx.newPage();
 page.on('pageerror', e => pageErrors.push(`studio: ${e.message}`));
 const ext = await attachOfflineRoutes(page);
 await page.goto(`${baseUrl}/studio.html`, { waitUntil: 'domcontentloaded' });
 await startSoloCampaign(page);
 await positionClearOfBaseCamp(page);

 // Studio starts in B appearance, toggle visible, panel collapsed (clean viewport)
 const bootState = await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  let skyPosY = 0, skyAlpha = 0, shAlpha = 0, shPosNonZero = false;
  dev.scene.traverse(o => {
   if (o.isMesh && o.geometry?.attributes?.campAnchor) {
    skyPosY = o.geometry.attributes.position.array[1];
    skyAlpha = o.geometry.attributes.color.array[3];
   }
   if (o.isMesh && o.geometry?.attributes?.shadowCellUv) {
    shPosNonZero = Math.abs(o.geometry.attributes.position.array[0]) > 0.1 || Math.abs(o.geometry.attributes.position.array[2]) > 0.1;
    shAlpha = o.geometry.attributes.color.array[3];
   }
  });
  return {
   studioEnabled: dev.landmarkStudioEnabled(),
   badge: document.getElementById('campBrandVersion')?.textContent?.trim(),
   variant: dev.campLetterVariant(),
   toggleHidden: document.getElementById('landmarkStudioToggle')?.hidden === true,
   panelHidden: document.getElementById('landmarkStudioPanel')?.hidden === true,
   skyPosY, skyAlpha, shAlpha, shPosNonZero,
   cl: dev.envPresentation().campLetters,
   mem: dev.rendererInstance.info.memory,
   render: dev.rendererInstance.info.render
  };
 });
 assert.equal(bootState.studioEnabled, true);
 assert.equal(bootState.badge, 'PROP-01-P02-C06-STUDIO');
 assert.equal(bootState.variant, 'B');
 assert.equal(bootState.toggleHidden, false);
 assert.equal(bootState.panelHidden, true);
 assert.ok(bootState.skyPosY > 3.5, `Expected live elevated sky vertex Y > 3.5, got ${bootState.skyPosY}`);
 assert.ok(bootState.skyAlpha > 0.55, `Expected live sky vertex alpha > 0.55, got ${bootState.skyAlpha}`);
 assert.equal(bootState.shPosNonZero, true, 'Expected live shadow vertices populated');
 assert.ok(bootState.shAlpha >= 0.08, `Expected live shadow vertex alpha >= 0.08, got ${bootState.shAlpha}`);
 assert.equal(bootState.cl.shadow.visible, true);
 assert.equal(bootState.cl.shadow.draws, 1);
 assert.equal(bootState.cl.atlasBuilds, 1);
 await saveShot(page, '03_c06_studio_b_reset_collapsed.png');

 // Verify 0 geometry rebuilds across 12 idle frames at rest
 const geomBeforeRest = bootState.cl.geomUpdates;
 await waitFrames(page, 12);
 const restCheck = await page.evaluate(() => {
  const cl = window.__VEILWARDS_DEV__.envPresentation().campLetters;
  const info = window.__VEILWARDS_DEV__.rendererInstance.info;
  return { geomUpdates: cl.geomUpdates, atlasBuilds: cl.atlasBuilds, calls: info.render.calls, triangles: info.render.triangles, textures: info.memory.textures };
 });
 assert.equal(restCheck.geomUpdates, geomBeforeRest, 'Must not rebuild geometry at rest');
 assert.equal(restCheck.atlasBuilds, 1);

 // Open Studio panel, verify open screenshot, then test Reset C05-A vs Reset C05-B
 await page.click('#landmarkStudioToggle');
 await page.waitForSelector('#landmarkStudioPanel:not([hidden])');
 await waitFrames(page, 4);
 await saveShot(page, '04_c06_studio_open_desktop.png');

 // Reset C05-A (collapsing panel for clean matched screenshot)
 await page.click('#lsResetA');
 await waitFrames(page, 4);
 const restA = await page.evaluate(() => {
  const cl = window.__VEILWARDS_DEV__.envPresentation().campLetters;
  const info = window.__VEILWARDS_DEV__.rendererInstance.info;
  return { variant: cl.variant, colorHex: cl.colorHex, idleAlpha: cl.idleAlpha, worldScale: cl.worldScale, shadow: cl.shadow, calls: info.render.calls, triangles: info.render.triangles, textures: info.memory.textures };
 });
 assert.equal(restA.variant, 'A');
 assert.equal(restA.shadow.visible, false);
 assert.equal(restA.shadow.draws, 0);
 assert.equal(restA.calls, restCheck.calls - 1, 'C05-A must drop exactly 1 draw call vs C05-B');
 assert.equal(restA.textures, restCheck.textures, 'C05-A and C05-B must share exact same texture count');
 await page.click('#lsCloseBtn');
 await waitFrames(page, 3);
 await saveShot(page, '05_c06_reset_c05a_matched.png');

 // Re-open and Reset C05-B
 await page.click('#landmarkStudioToggle');
 await page.click('#lsResetB');
 await waitFrames(page, 4);
 const baseBShot = await captureRegionPng(page, refClip);

 // 4. Prove EVERY control changes actual rendered canvas pixels
 const pixelDiffs = {};

 // Shadow toggle OFF vs ON
 await page.click('#lsShadowToggle');
 await waitFrames(page, 3);
 const noShadowShot = await captureRegionPng(page, refClip);
 pixelDiffs.shadowToggle = bufDiffBytes(baseBShot, noShadowShot);
 assert.ok(pixelDiffs.shadowToggle > 100, 'Shadow toggle must visibly change rendered canvas');
 await page.click('#lsShadowToggle');
 await waitFrames(page, 3);

 // Writing opacity = 0% (Shadow-only test! Shadow raised to 55% so unmistakably visible)
 await setRangeValue(page, '#ls_shadowOpacity', 55);
 const highShadowShot = await captureRegionPng(page, refClip);
 pixelDiffs.shadowOpacity = bufDiffBytes(baseBShot, highShadowShot);
 assert.ok(pixelDiffs.shadowOpacity > 200, 'Shadow opacity must visibly change canvas');

 await setRangeValue(page, '#ls_writingOpacity', 0);
 const shadowOnlyShot = await captureRegionPng(page, refClip);
 pixelDiffs.writingOpacityZero = bufDiffBytes(highShadowShot, shadowOnlyShot);
 assert.ok(pixelDiffs.writingOpacityZero > 200, 'Writing opacity 0% must hide sky writing while keeping shadow');
 await saveShot(page, '06_c06_shadow_only_writing_zero.png');
 const shadowOnlyStats = await page.evaluate(() => window.__VEILWARDS_DEV__.envPresentation().campLetters);
 assert.equal(shadowOnlyStats.idleAlpha, 0);
 assert.equal(shadowOnlyStats.shadow.visible, true);
 assert.ok(shadowOnlyStats.shadow.opacity >= 0.54);

 // Shadow softness: 0% razor sharp vs 200% soft multi-tap blur (at 55% shadow opacity for clear inspection)
 await setRangeValue(page, '#ls_writingOpacity', 62);
 await setRangeValue(page, '#ls_shadowSoftnessPct', 0);
 const soft0Shot = await captureRegionPng(page, refClip);
 await saveShot(page, '07_c06_shadow_softness_0pct.png');
 await setRangeValue(page, '#ls_shadowSoftnessPct', 200);
 const soft200Shot = await captureRegionPng(page, refClip);
 await saveShot(page, '08_c06_shadow_softness_200pct.png');
 pixelDiffs.shadowSoftness = bufDiffBytes(soft0Shot, soft200Shot);
 assert.ok(pixelDiffs.shadowSoftness > 200, 'Shadow softness 0% vs 200% must visibly soften edges');

 // Text color & shadow color
 await setHexValue(page, '#ls_textColor', '#1a4f8b');
 const textColorShot = await captureRegionPng(page, refClip);
 pixelDiffs.textColor = bufDiffBytes(soft200Shot, textColorShot);
 assert.ok(pixelDiffs.textColor > 200, 'Text color must visibly change canvas');

 await setHexValue(page, '#ls_shadowColor', '#6e1919');
 const shadowColorShot = await captureRegionPng(page, refClip);
 pixelDiffs.shadowColor = bufDiffBytes(textColorShot, shadowColorShot);
 assert.ok(pixelDiffs.shadowColor > 150, 'Shadow color must visibly change canvas');

 // Reset to C05-B + 35% shadow opacity for crisp visual demos of geometry & curves
 await page.click('#lsResetB');
 await setRangeValue(page, '#ls_shadowOpacity', 35);
 await waitFrames(page, 4);
 const demoBaseShot = await captureRegionPng(page, refClip);

 // Font size 175%
 await setRangeValue(page, '#ls_fontSizePct', 175);
 const sizeShot = await captureRegionPng(page, refClip);
 pixelDiffs.fontSizePct = bufDiffBytes(demoBaseShot, sizeShot);
 assert.ok(pixelDiffs.fontSizePct > 300, 'Font size must visibly change canvas');

 // Floating height 0% vs 180%
 await setRangeValue(page, '#ls_fontSizePct', 100);
 await setRangeValue(page, '#ls_floatingHeightPct', 0);
 const height0Shot = await captureRegionPng(page, refClip);
 await saveShot(page, '09_c06_height_0pct_grounded.png');
 await setRangeValue(page, '#ls_floatingHeightPct', 180);
 const height180Shot = await captureRegionPng(page, refClip);
 pixelDiffs.floatingHeightPct = bufDiffBytes(height0Shot, height180Shot);
 assert.ok(pixelDiffs.floatingHeightPct > 300, 'Floating height must visibly change canvas');

 // Label horizontal & vertical local XZ offsets + text rotation
 await setRangeValue(page, '#ls_floatingHeightPct', 100);
 const beforeOffShot = await captureRegionPng(page, refClip);
 await setRangeValue(page, '#ls_offsetHorizontal', 2.4);
 const offHShot = await captureRegionPng(page, refClip);
 pixelDiffs.offsetHorizontal = bufDiffBytes(beforeOffShot, offHShot);
 assert.ok(pixelDiffs.offsetHorizontal > 300, 'Horizontal offset must visibly move label');

 await setRangeValue(page, '#ls_offsetVertical', 1.8);
 const offVShot = await captureRegionPng(page, refClip);
 pixelDiffs.offsetVertical = bufDiffBytes(offHShot, offVShot);
 assert.ok(pixelDiffs.offsetVertical > 300, 'Vertical XZ offset must visibly move label');

 await setRangeValue(page, '#ls_textRotationDeg', 35);
 const rotShot = await captureRegionPng(page, refClip);
 pixelDiffs.textRotationDeg = bufDiffBytes(offVShot, rotShot);
 assert.ok(pixelDiffs.textRotationDeg > 300, 'Text rotation must visibly rotate label & shadow');
 await saveShot(page, '10_c06_offset_and_rotation.png');

 // Shadow offset X & Z
 await page.click('#lsResetB');
 await setRangeValue(page, '#ls_shadowOpacity', 40);
 const beforeShOffShot = await captureRegionPng(page, refClip);
 await setRangeValue(page, '#ls_shadowOffsetX', 2.2);
 const shXShot = await captureRegionPng(page, refClip);
 pixelDiffs.shadowOffsetX = bufDiffBytes(beforeShOffShot, shXShot);
 assert.ok(pixelDiffs.shadowOffsetX > 200, 'Shadow offset X must visibly move shadow');
 await setRangeValue(page, '#ls_shadowOffsetZ', -1.8);
 const shZShot = await captureRegionPng(page, refClip);
 pixelDiffs.shadowOffsetZ = bufDiffBytes(shXShot, shZShot);
 assert.ok(pixelDiffs.shadowOffsetZ > 200, 'Shadow offset Z must visibly move shadow');

 // 5. Curvature demos: Arc 0% (flat), Arc -100% (inverted), S-curve +100% (2 bends), Wave +100% (3 bends)
 await page.click('#lsResetB');
 await setRangeValue(page, '#ls_shadowOpacity', 32);
 await setSelectValue(page, '#ls_curvePattern', 'arc');
 await setRangeValue(page, '#ls_curveStrengthPct', 0);
 const curveFlatShot = await captureRegionPng(page, refClip);
 await saveShot(page, '11_c06_curve_arc_0pct_flat.png');

 await setRangeValue(page, '#ls_curveStrengthPct', -100);
 const curveNegShot = await captureRegionPng(page, refClip);
 pixelDiffs.curveArcInverted = bufDiffBytes(curveFlatShot, curveNegShot);
 assert.ok(pixelDiffs.curveArcInverted > 200, 'Inverted Arc -100% must visibly differ from flat 0%');
 await saveShot(page, '12_c06_curve_arc_neg100_inverted.png');

 await setSelectValue(page, '#ls_curvePattern', 's-curve');
 await setRangeValue(page, '#ls_curveStrengthPct', 100);
 const curveSShot = await captureRegionPng(page, refClip);
 pixelDiffs.curveSCurve = bufDiffBytes(curveFlatShot, curveSShot);
 assert.ok(pixelDiffs.curveSCurve > 300, '2-bend S-curve must visibly differ from flat');
 await saveShot(page, '13_c06_curve_s_2bends.png');

 await setSelectValue(page, '#ls_curvePattern', 'wave');
 await setRangeValue(page, '#ls_curveStrengthPct', 100);
 const curveWaveShot = await captureRegionPng(page, refClip);
 pixelDiffs.curveWave = bufDiffBytes(curveSShot, curveWaveShot);
 assert.ok(pixelDiffs.curveWave > 300, '3-bend Wave must visibly differ from S-curve');
 await saveShot(page, '14_c06_curve_wave_3bends.png');

 // 6. Occupied fade + independent occupiedOpacity slider + shadow-only occupied fade
 await page.click('#lsResetB');
 await setRangeValue(page, '#ls_shadowOpacity', 35);
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  const base = window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0];
  const hero = st.squads.find(s => s.alive && !s.retired);
  if (hero) { hero.x = base.campX; hero.z = base.campZ; hero.route = []; }
 });
 await waitFrames(page, 18);
 const occ10 = await page.evaluate(() => window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0]);
 assert.equal(occ10.occupied, true, 'Hero over BASE CAMP must trigger occupied fade');
 assert.ok(occ10.alpha <= 0.14, `Expected occupied alpha ~0.10, got ${occ10.alpha}`);
 const occ10Shot = await captureRegionPng(page, refClip);
 await saveShot(page, '15_c06_occupied_fade_10pct.png');
 await setRangeValue(page, '#ls_occupiedOpacity', 50);
 await waitFrames(page, 10);
 const occ50 = await page.evaluate(() => window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0]);
 assert.ok(occ50.alpha >= 0.45 && occ50.alpha <= 0.55, `Expected occupied alpha ~0.50, got ${occ50.alpha}`);
 const occ50Shot = await captureRegionPng(page, refClip);
 pixelDiffs.occupiedOpacity = bufDiffBytes(occ10Shot, occ50Shot);
 assert.ok(pixelDiffs.occupiedOpacity > 200, 'Occupied opacity slider must visibly change occupied text');

 // 7. Parallax 0% / 100% / 200% bidirectional pan + synchronized occupancy
 await positionClearOfBaseCamp(page);
 await page.click('#lsResetB');
 await page.click('#lsCloseBtn'); // collapse panel during pan measurement
 await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterSettings({ parallaxPct: 0 }, { immediate: true }));
 await waitFrames(page, 4);
 const pan0 = await measureBidirectionalPan(page);
 assert.equal(pan0.home0.parallaxMag, 0, 'Parallax 0% must produce strictly zero offset');
 assert.equal(pan0.west1.parallaxMag, 0, 'Parallax 0% must remain strictly zero during west pan');
 assert.equal(pan0.eastLeg.speedRatio, 1, 'Parallax 0% must match terrain pan speed 1.000x');

 await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterSettings({ parallaxPct: 100 }, { immediate: true }));
 await waitFrames(page, 4);
 const pan100 = await measureBidirectionalPan(page);
 assert.ok(pan100.eastLeg.speedRatio > 1.03 && pan100.eastLeg.speedRatio < 1.06, `Expected 100% pan ratio ~1.045, got ${pan100.eastLeg.speedRatio}`);
 assert.equal(pan100.reset4.parallaxX, pan100.home0.parallaxX);

 await page.evaluate(() => window.__VEILWARDS_DEV__.setCampLetterSettings({ parallaxPct: 200 }, { immediate: true }));
 await waitFrames(page, 4);
 const pan200 = await measureBidirectionalPan(page);
 assert.ok(pan200.eastLeg.speedRatio > pan100.eastLeg.speedRatio + 0.025, `Expected 200% pan ratio > 100%, got ${pan200.eastLeg.speedRatio} vs ${pan100.eastLeg.speedRatio}`);
 assert.equal(pan200.reset4.parallaxX, pan200.home0.parallaxX);
 report.checks.parallax = { pan0, pan100, pan200 };

 // 8. Live edits during active marching & combat + strict input isolation (zero orders/camera movement from panel)
 await page.click('#landmarkStudioToggle');
 const beforePanelInteract = await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  const hero = st.squads.find(s => s.alive && !s.retired);
  const cl = window.__VEILWARDS_DEV__.envPresentation().campLetters;
  if (hero) { hero.route = [{ x: 18, z: 10 }]; }
  return { routeLen: hero?.route?.length || 0, paused: !!st.paused, camX: cl.parallax.camX, camZ: cl.parallax.camZ, t0: st.time };
 });
 // Click, drag slider, and wheel inside Studio panel
 const box = await page.locator('#landmarkStudioPanel').boundingBox();
 await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
 await page.mouse.wheel(0, 120);
 await setRangeValue(page, '#ls_writingOpacity', 48);
 await setSelectValue(page, '#ls_curvePattern', 's-curve');
 await setRangeValue(page, '#ls_curveStrengthPct', -75);
 await waitFrames(page, 8);
 const afterPanelInteract = await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  const cl = window.__VEILWARDS_DEV__.envPresentation().campLetters;
  return { paused: !!st.paused, camX: cl.parallax.camX, camZ: cl.parallax.camZ, t1: st.time, phase: st.phase };
 });
 assert.equal(afterPanelInteract.paused, false, 'Studio interaction must not pause gameplay');
 assert.equal(afterPanelInteract.phase, 'combat', 'Studio interaction must not reset map');
 assert.ok(afterPanelInteract.t1 > beforePanelInteract.t0, 'Simulation must keep advancing live during studio edits');
 assert.equal(afterPanelInteract.camX, beforePanelInteract.camX, 'Studio wheel/click must not pan camera');
 assert.equal(afterPanelInteract.camZ, beforePanelInteract.camZ, 'Studio wheel/click must not pan camera');

 // 9. Export JSON completeness + retention across all 4 Act I nodes & battlefield reset
 const customSettings = {
  shadowEnabled: true,
  writingOpacity: 44,
  occupiedOpacity: 14,
  shadowOpacity: 24,
  textColor: '#543822',
  shadowColor: '#1f2a2d',
  fontSizePct: 115,
  floatingHeightPct: 125,
  offsetHorizontal: 0.45,
  offsetVertical: -0.35,
  textRotationDeg: -12,
  parallaxPct: 130,
  shadowOffsetX: 0.3,
  shadowOffsetZ: -0.25,
  shadowSoftnessPct: 140,
  curveStrengthPct: -80,
  curvePattern: 's-curve'
 };
 await page.evaluate(s => window.__VEILWARDS_DEV__.setCampLetterSettings(s, { immediate: true }), customSettings);
 await waitFrames(page, 4);
 const exported = await page.evaluate(() => window.__VEILWARDS_DEV__.exportCampLetterStudioJson());
 assert.equal(exported.schema, 'veilwards-landmark-label-studio/v1');
 assert.deepEqual(exported.settings, customSettings);
 report.checks.sampleExportJson = exported;

 // Travel Beachhead -> Wilderness A -> Eastern Front, then reset to Beachhead -> Wilderness B (all 4 Act I nodes + reset)
 const nodeSettingsCheck = {};
 await page.click('#lsCloseBtn');
 const inspectNode = async (expectedNode, shotName = '') => {
  const st = await page.evaluate(() => {
   const cl = window.__VEILWARDS_DEV__.envPresentation().campLetters;
   const info = window.__VEILWARDS_DEV__.rendererInstance.info;
   return { nodeId: window.__VEILWARDS_DEV__.read().campaignNodeId, settings: cl.settings, labelCount: cl.labels.length, draws: info.render.calls, geometries: info.memory.geometries, textures: info.memory.textures };
  });
  assert.equal(st.nodeId, expectedNode);
  assert.deepEqual(st.settings, customSettings, `Settings must persist on ${expectedNode}`);
  assert.ok(st.labelCount >= 3);
  nodeSettingsCheck[expectedNode] = st;
  if (shotName) await saveShot(page, shotName);
 };
 await travelToNode(page, 'wilderness_a');
 await inspectNode('wilderness_a', '16_c06_wilderness_a_custom_retained.png');
 await travelToNode(page, 'eastern_front');
 await inspectNode('eastern_front', '17_c06_eastern_front_custom_retained.png');

 // Return to menu / reset battlefield and start a fresh Beachhead run -> settings must remain intact
 await page.click('#resetBtn');
 await page.waitForSelector('#sessionMenu:not([hidden])', { timeout: 10000 });
 await page.click('#sessionMenuLeave');
 await page.waitForSelector('#sessionMenuConfirmLeave', { state: 'visible', timeout: 5000 });
 await page.click('#sessionMenuConfirmLeave');
 await page.waitForSelector('#startSolo', { state: 'visible', timeout: 15000 });
 await startSoloCampaign(page);
 await inspectNode('beachhead');
 await travelToNode(page, 'wilderness_b');
 await inspectNode('wilderness_b', '17b_c06_wilderness_b_custom_retained.png');
 report.checks.allNodesRetained = nodeSettingsCheck;

 // Repeated slider edits GPU stability check (geometries and textures must stay flat)
 const gpuBefore = await page.evaluate(() => ({
  mem: { ...window.__VEILWARDS_DEV__.rendererInstance.info.memory },
  cl: window.__VEILWARDS_DEV__.envPresentation().campLetters
 }));
 for (let i = 0; i < 12; i++) {
  await page.evaluate(step => {
   window.__VEILWARDS_DEV__.setCampLetterSettings({
    fontSizePct: 80 + (step % 5) * 20,
    curvePattern: ['arc', 's-curve', 'wave'][step % 3],
    curveStrengthPct: -100 + step * 18,
    floatingHeightPct: 50 + (step % 4) * 40,
    shadowSoftnessPct: (step % 3) * 100
   });
  }, i);
  await waitFrames(page, 2);
 }
 const gpuAfter = await page.evaluate(() => ({
  mem: { ...window.__VEILWARDS_DEV__.rendererInstance.info.memory },
  cl: window.__VEILWARDS_DEV__.envPresentation().campLetters
 }));
 assert.equal(gpuAfter.mem.geometries, gpuBefore.mem.geometries, 'In-place studio updates must not allocate/leak geometries');
 assert.equal(gpuAfter.mem.textures, gpuBefore.mem.textures, 'Studio updates must not allocate/leak textures');
 assert.equal(gpuAfter.cl.atlasBuilds, 1, 'Atlas must never rebuild during slider drags');
 report.checks.gpuStability = { before: gpuBefore.mem, after: gpuAfter.mem, atlasBuilds: gpuAfter.cl.atlasBuilds, geomUpdates: gpuAfter.cl.geomUpdates };

 // 10. Reload persistence + corrupt storage recovery
 await page.evaluate(s => window.__VEILWARDS_DEV__.setCampLetterSettings(s, { immediate: true }), customSettings);
 await waitFrames(page, 3);
 await page.reload({ waitUntil: 'domcontentloaded' });
 await startSoloCampaign(page);
 const afterReload = await page.evaluate(() => window.__VEILWARDS_DEV__.campLetterSettings());
 assert.deepEqual(afterReload, customSettings, 'Reload must restore persisted localStorage settings');

 // Corrupt localStorage must recover cleanly to B default without page errors
 await page.evaluate(() => localStorage.setItem('veilwards.landmarkLabelStudio.v1', '{not valid json!!!'));
 await page.reload({ waitUntil: 'domcontentloaded' });
 await startSoloCampaign(page);
 const afterCorrupt = await page.evaluate(() => window.__VEILWARDS_DEV__.campLetterSettings());
 assert.equal(afterCorrupt.shadowEnabled, true);
 assert.equal(afterCorrupt.writingOpacity, 62);
 assert.equal(afterCorrupt.curvePattern, 'arc');
 report.checks.persistence = { restoredAfterReload: true, recoveredFromCorruptStorage: true };
 report.checks.pixelDiffs = pixelDiffs;
 report.checks.restCounts = { restB: restCheck, restA };
 await ctx.close();

 // 11. Mobile landscape touch interaction & clean collapse
 {
  const mCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const mPage = await mCtx.newPage();
  mPage.on('pageerror', e => pageErrors.push(`mobile: ${e.message}`));
  const mExt = await attachOfflineRoutes(mPage);
  await mPage.goto(`${baseUrl}/studio.html`, { waitUntil: 'domcontentloaded' });
  await startSoloCampaign(mPage);
  await positionClearOfBaseCamp(mPage);
  await mPage.tap('#landmarkStudioToggle');
  await mPage.waitForSelector('#landmarkStudioPanel:not([hidden])');
  await setSelectValue(mPage, '#ls_curvePattern', 'wave');
  await setRangeValue(mPage, '#ls_shadowOpacity', 30);
  await waitFrames(mPage, 4);
  await saveShot(mPage, '18_c06_mobile_studio_open.png');
  await mPage.tap('#lsCloseBtn');
  await mPage.waitForSelector('#landmarkStudioPanel', { state: 'hidden', timeout: 5000 });
  await waitFrames(mPage, 4);
  await saveShot(mPage, '19_c06_mobile_studio_collapsed.png');
  assert.equal(mExt.length, 0);
  report.checks.mobileTouch = { openedViaTap: true, editedLive: true, collapsedCleanly: true };
  await mCtx.close();
 }

 assert.equal(ext.length, 0, `Unexpected external requests: ${ext.join(', ')}`);
 assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);
});
