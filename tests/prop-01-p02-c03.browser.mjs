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
const BASELINE_C02_SOLO = process.env.C03_BASELINE_C02_SOLO || '';
const EVIDENCE_DIR = process.env.C03_EVIDENCE_DIR || '';
const RUN_BENCHMARK = process.env.C03_RUN_BENCHMARK === '1';

const SOLO_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C03_Solo.html');
const ZIP_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C03_Itch_Multiplayer.zip');

// Loopback WebRTC DataChannel transport matching p2p_transport.mjs contract.
const localWebRtcTransportJs = `
const selfId = 'peer-' + Math.random().toString(16).slice(2, 10);
export { selfId };
export function joinRoom(_config, roomCode) {
 const peers = new Map();
 const actions = new Map();
 const peerJoinCbs = [], peerLeaveCbs = [];
 let closed = false, pollTimer = null;
 async function sig(body) {
  if (closed) return null;
  const res = await fetch('/signal', {
   method: 'POST', headers: { 'content-type': 'application/json' },
   body: JSON.stringify({ room: roomCode, from: selfId, ...body })
  });
  return res.ok ? res.json() : null;
 }
 function ensurePeer(remoteId, initiator) {
  if (peers.has(remoteId)) return peers.get(remoteId);
  const pc = new RTCPeerConnection({ iceServers: [] });
  const entry = { pc, dc: null, ready: false, queue: [], notifiedJoin: false };
  peers.set(remoteId, entry);
  const attachDc = (dc) => {
   entry.dc = dc;
   dc.onopen = () => {
    entry.ready = true;
    for (const raw of entry.queue) dc.send(raw);
    entry.queue.length = 0;
    if (!entry.notifiedJoin) {
     entry.notifiedJoin = true;
     for (const cb of peerJoinCbs) cb(remoteId);
    }
   };
   dc.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    const act = actions.get(msg.a);
    if (act && typeof act.onMessage === 'function') act.onMessage(msg.d, { peerId: remoteId });
   };
   dc.onclose = () => {
    if (entry.notifiedJoin) {
     entry.notifiedJoin = false;
     for (const cb of peerLeaveCbs) cb(remoteId);
    }
   };
  };
  pc.onicecandidate = (ev) => {
   if (ev.candidate) sig({ op: 'relay', to: remoteId, kind: 'ice', payload: ev.candidate.toJSON() });
  };
  pc.ondatachannel = (ev) => attachDc(ev.channel);
  if (initiator) {
   attachDc(pc.createDataChannel('veilwards-p2p', { ordered: true }));
   pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => {
    sig({ op: 'relay', to: remoteId, kind: 'offer', payload: pc.localDescription.toJSON() });
   });
  }
  return entry;
 }
 async function handleSignal(m) {
  if (m.kind === 'offer') {
   const entry = ensurePeer(m.from, false);
   await entry.pc.setRemoteDescription(m.payload);
   const ans = await entry.pc.createAnswer();
   await entry.pc.setLocalDescription(ans);
   await sig({ op: 'relay', to: m.from, kind: 'answer', payload: entry.pc.localDescription.toJSON() });
  } else if (m.kind === 'answer') {
   const entry = peers.get(m.from);
   if (entry && entry.pc.signalingState === 'have-local-offer') await entry.pc.setRemoteDescription(m.payload);
  } else if (m.kind === 'ice') {
   const entry = ensurePeer(m.from, false);
   try { await entry.pc.addIceCandidate(m.payload); } catch {}
  }
 }
 async function poll() {
  if (closed) return;
  try {
   const r = await sig({ op: 'poll' });
   if (r) {
    for (const pid of r.peers || []) {
     if (pid !== selfId && selfId < pid && !peers.has(pid)) ensurePeer(pid, true);
    }
    for (const m of r.messages || []) await handleSignal(m);
   }
  } catch {}
  if (!closed) pollTimer = setTimeout(poll, 25);
 }
 sig({ op: 'join' }).then(res => {
  if (res?.peers) for (const pid of res.peers) if (pid !== selfId && selfId < pid && !peers.has(pid)) ensurePeer(pid, true);
  poll();
 });
 return {
  makeAction(name) {
   const act = {
    onMessage: null,
    send(data, opts) {
     const raw = JSON.stringify({ a: name, d: data });
     const target = typeof opts === 'string' ? opts : opts?.target;
     const targets = target ? [target] : [...peers.keys()];
     for (const pid of targets) {
      const e = peers.get(pid);
      if (!e) continue;
      if (e.ready && e.dc?.readyState === 'open') e.dc.send(raw);
      else e.queue.push(raw);
     }
     return Promise.resolve();
    }
   };
   actions.set(name, act);
   return act;
  },
  set onPeerJoin(cb) { if (typeof cb === 'function') peerJoinCbs.push(cb); },
  set onPeerLeave(cb) { if (typeof cb === 'function') peerLeaveCbs.push(cb); },
  leave() {
   closed = true;
   if (pollTimer) clearTimeout(pollTimer);
   for (const e of peers.values()) { try { e.dc?.close(); e.pc?.close(); } catch {} }
   peers.clear();
   sig({ op: 'leave' }).catch(() => {});
  }
 };
}
`;

function startServer(mpDir) {
 const rooms = new Map();
 const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'POST' && url.pathname === '/signal') {
   let raw = '';
   req.on('data', c => { raw += c; });
   req.on('end', () => {
    const body = JSON.parse(raw || '{}');
    const code = String(body.room || 'default');
    if (!rooms.has(code)) rooms.set(code, { peers: new Set(), boxes: new Map() });
    const room = rooms.get(code);
    if (body.op === 'join') {
     room.peers.add(body.from);
     if (!room.boxes.has(body.from)) room.boxes.set(body.from, []);
     res.writeHead(200, { 'content-type': 'application/json' });
     res.end(JSON.stringify({ peers: [...room.peers] }));
     return;
    }
    if (body.op === 'leave') {
     room.peers.delete(body.from);
     room.boxes.delete(body.from);
     res.writeHead(200, { 'content-type': 'application/json' });
     res.end('{}');
     return;
    }
    if (body.op === 'relay') {
     const box = room.boxes.get(body.to);
     if (box) box.push({ from: body.from, kind: body.kind, payload: body.payload });
     res.writeHead(200, { 'content-type': 'application/json' });
     res.end('{}');
     return;
    }
    if (body.op === 'poll') {
     const box = room.boxes.get(body.from) || [];
     const msgs = box.splice(0, box.length);
     res.writeHead(200, { 'content-type': 'application/json' });
     res.end(JSON.stringify({ peers: [...room.peers], messages: msgs }));
     return;
    }
    res.writeHead(400); res.end();
   });
   return;
  }
  if (url.pathname === '/mp/p2p_transport.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(localWebRtcTransportJs);
   return;
  }
  const mapFile = {
   '/solo.html': [SOLO_PATH, 'text/html; charset=utf-8'],
   '/baseline.html': [BASELINE_C02_SOLO, 'text/html; charset=utf-8'],
   '/mp/': [path.join(mpDir, 'index.html'), 'text/html; charset=utf-8'],
   '/mp/index.html': [path.join(mpDir, 'index.html'), 'text/html; charset=utf-8'],
   '/mp/game3d.mjs': [path.join(mpDir, 'game3d.mjs'), 'text/javascript; charset=utf-8']
  }[url.pathname];
  if (mapFile && mapFile[0] && fs.existsSync(mapFile[0])) {
   res.writeHead(200, { 'content-type': mapFile[1] });
   res.end(fs.readFileSync(mapFile[0]));
   return;
  }
  res.writeHead(404); res.end('Not found');
 });
 return new Promise(resolve => {
  server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
 });
}

async function attachOfflineRoutes(page, { allowLoopbackRtc = false } = {}) {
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
  if (allowLoopbackRtc && url.includes('trystero')) {
   return route.fulfill({
    status: 200,
    contentType: 'text/javascript; charset=utf-8',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: localWebRtcTransportJs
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

async function waitFrames(page, n = 4) {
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
 mpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-prop-c03-mp-'));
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

test('PROP-01-P02-C03 Browser 1: Matched C02 vs C03 captures across all 4 nodes, curved Overlay substrate proof, TREASURE collection, static 180-deg yaw, capture states, input pass-through, mobile, Training Ground, and zero GPU leaks', async () => {
 const pageErrors = [];
 const unexpectedExt = [];

 // 0. Capture matched BEFORE (C02 baseline) shots across all 4 nodes if provided
 if (!process.env.C03_SKIP_BEFORE && BASELINE_C02_SOLO && fs.existsSync(BASELINE_C02_SOLO) && EVIDENCE_DIR) {
  const bCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
   const bPage = await bCtx.newPage();
   await attachOfflineRoutes(bPage);
   await bPage.goto(`http://127.0.0.1:${serverObj.port}/baseline.html`, { waitUntil: 'domcontentloaded' });
   await bPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
   await startSoloCampaign(bPage, { pickLone: true });
   await setQuality(bPage, 'auto', true);
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 13.5; st.squads[0].z = 10.0; st.squads[0].route = []; }
   });
   await waitFrames(bPage, 6);
   await saveShot(bPage, '01_before_c02_beachhead_overview.png');

   // Beachhead camps close-up
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 7.8; st.squads[0].z = 9.0; st.squads[0].route = []; }
   });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 6);
   await saveShot(bPage, '03_before_c02_beachhead_camps_closeup.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Wilderness A Forward Camp
   await travelToNodeViaUI(bPage, 'wilderness_a');
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 22.5; st.squads[0].z = 12.2; st.squads[0].route = []; }
   });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 6);
   await saveShot(bPage, '09_before_c02_wilderness_a_forward_camp.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Eastern Front A/B stone highway
   await travelToNodeViaUI(bPage, 'eastern_front');
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 34.0; st.squads[0].z = 12.5; st.squads[0].route = []; }
   });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 6);
   await saveShot(bPage, '14_before_c02_eastern_front_ab.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Fresh run -> Wilderness B slope
   await returnToMenuViaUI(bPage);
   await startSoloCampaign(bPage, { pickLone: true });
   await travelToNodeViaUI(bPage, 'wilderness_b');
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 26.2; st.squads[0].z = 17.5; st.squads[0].route = []; }
   });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 6);
   await saveShot(bPage, '12_before_c02_wilderness_b_slope.png');
   await bPage.keyboard.press('f');
  } finally {
   await bCtx.close();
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

  // 1. Beachhead RTS overview
  await setQuality(page, 'auto', true);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 13.5; st.squads[0].z = 10.0; st.squads[0].route = []; }
  });
  await waitFrames(page, 6);
  const bhStats = await readStats();
  assert.equal(bhStats.nodeId, 'beachhead');
  assert.equal(bhStats.brandBadge, 'PROP-01-P02-C03');
  assert.equal(bhStats.env.mounted, true);
  assert.equal(bhStats.env.atlasMode, 'terrain-overlay-baked');
  assert.equal(bhStats.env.atlasBlendMode, 'overlay');
  assert.equal(bhStats.env.atlasCameraFlip, false);
  assert.equal(bhStats.env.atlasDraws, 0);
  assert.equal(bhStats.env.atlasTextures, 0);
  assert.equal(bhStats.env.atlasTris, 0);
  assert.equal(bhStats.env.atlasInscriptions, 1);
  assert.deepEqual(bhStats.env.atlasLabels.map(l => l.text), ['A']);
  assert.equal(bhStats.env.propInstances, 21);
  assert.equal(bhStats.wm.activeLabels, 0, `Expected 0 idle floating labels, got ${JSON.stringify(bhStats.wm.activeLabelTexts)}`);
  assert.deepEqual(bhStats.env.campLetters.labels.map(l=>l.text),['BASE CAMP','STAGING CAMP','SUPPLY CAMP']);
  assert.ok(bhStats.env.atlasLabels[0].substrateProof.inkedPixels>0);
  await saveShot(page, '02_after_c03_beachhead_overview.png');

  // 2. Click-through move order directly over elevated BASE CAMP inscription
  const clickPt = await page.evaluate(() => window.__VEILWARDS_DEV__.project(10.25, 1.48, 12.8));
  await page.mouse.click(clickPt.x, clickPt.y, { button: 'right' });
  await waitFrames(page, 6);
  const afterOrder = await page.evaluate(() => {
   const s = window.__VEILWARDS_DEV__.read().squads[0];
   return { x: s.x, z: s.z, routeLen: s.route?.length || 0 };
  });
  assert.ok(afterOrder.routeLen > 0 || Math.hypot(afterOrder.x - 13.5, afterOrder.z - 10.0) > 0.05, 'Camp inscription must never interfere with move orders');

  // 3. Beachhead camps close-up (curved BASE CAMP + SUPPLY CAMP across sand & dirt road + real cast shadows!)
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 7.8; st.squads[0].z = 9.0; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '04_after_c03_beachhead_camps_closeup.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  for (const [x,z,occupied] of [[10.25,12.8,true],[14,10,false]]) {
   await page.evaluate(({x,z})=>Object.assign(window.__VEILWARDS_DEV__.read().squads[0],{x,z,route:[]}),{x,z});
   await page.waitForFunction(occupied=>{
    const l=window.__VEILWARDS_DEV__.envPresentation().campLetters.labels[0];
    return l.occupied===occupied && (occupied?l.alpha<=.15:l.alpha>=.60);
   },occupied,{timeout:8000});
   await saveShot(page,occupied?'base_occupied.png':'base_clear.png');
  }
  // 4. Beachhead TREASURE (Sunken Cache) — before & after collection!
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   for (const e of st.enemies) { e.hp = 0; }
   if (st.squads[0]) { st.squads[0].x = 24.5; st.squads[0].z = 15.6; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '05_after_c03_beachhead_treasure_sloped.png');

  // Defenders spawn on approach. Resolve the fight, then claim via the real choice UI.
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   for (const e of st.enemies) e.hp = 0;
  });
  await page.waitForFunction(()=>window.__VEILWARDS_DEV__.worldMarkers().activeLabelTexts.includes('!'));
  await saveShot(page,'treasure_available.png');
  await page.evaluate(()=>Object.assign(window.__VEILWARDS_DEV__.read().squads[0],{x:27,z:16,route:[]}));
  await page.locator('#rewardCards .rewardSelect').first().click();
  await page.click('#rewardConfirm');
  await page.waitForFunction(()=>!window.__VEILWARDS_DEV__.worldMarkers().activeLabelTexts.includes('!'));
  const afterCollect = await readStats();
  assert.ok(!afterCollect.wm.activeLabelTexts.some(t => /TREASURE|Sunken/i.test(t)), 'Collected treasure must not show active floating reward indicator');
  await saveShot(page, '06_after_c03_beachhead_treasure_collected.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 5. Preserved C02 capture states: captured A ✓ + immediate reversal + zero steady-state texture churn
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
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  const capDone = await readStats();
  assert.ok(capDone.wm.activeLabelTexts.includes('A \u2713'), `Expected preserved A ✓ pill, got ${JSON.stringify(capDone.wm.activeLabelTexts)}`);
  await saveShot(page, '07_after_c03_capture_a_check.png');

  // Reversal check (enemy enters -> A ✓ clears immediately)
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 17.5; st.squads[0].z = 10.2; st.squads[0].route = []; }
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.cleared = false; o.owner = 'friendly'; o.progress = 75; o.capacity = 100;
   st.enemies.push({
    id: 9811, kind: 'brute', x: 21.2, z: 10.2, hp: 400, maxHp: 400,
    damage: 1, rate: 5, attack: 5, speed: 0, heading: 0, motion: 0, flash: 0, attackPulse: 0, route: []
   });
  });
  await waitFrames(page, 8);
  const capReverted = await readStats();
  assert.ok(!capReverted.wm.activeLabelTexts.includes('A \u2713'), 'A ✓ must clear immediately on enemy reversal');
  assert.ok(capReverted.wm.activeLabelTexts.some(t => t.startsWith('A · −')), `Expected neutralizing pill, got ${JSON.stringify(capReverted.wm.activeLabelTexts)}`);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   st.enemies = st.enemies.filter(e => e.id !== 9811);
  });
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 6. Camera 180-deg rotation check -> FIXED world-space terrain ink MUST NOT flip!
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 8.0; st.squads[0].z = 9.8; st.squads[0].route = []; }
   window.__VEILWARDS_DEV__.setCameraYaw(Math.atan2(16, 20) + Math.PI);
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  const rotStats = await readStats();
  assert.equal(rotStats.env.atlasFlipped, false, 'C03 terrain-baked inscriptions must NEVER flip on 180-deg camera rotation');
  assert.equal(rotStats.env.atlasCameraFlip, false);
  await saveShot(page, '08_after_c03_camera_rotated_180_static.png');
  await page.evaluate(() => {
   window.__VEILWARDS_DEV__.setCameraYaw(Math.atan2(16, 20));
  });
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 7. Wilderness A -> curved FORWARD CAMP across dirt/grass transition + TREASURE (Hollow Stash), excluding Raider Camp!
  await travelToNodeViaUI(page, 'wilderness_a');
  for(const [x,visible] of [[7,true],[21,false],[50,true],[22,false],[7,true],[19,false]]){
   await page.evaluate(x=>Object.assign(window.__VEILWARDS_DEV__.read().squads[0],{x,z:12,route:[]}),x);
   await waitFrames(page,3);
   assert.equal(await page.locator('#campaignActionBar [data-camp-action="travel"]').count()>0,visible);
  }
  const wlaStats = await readStats();
  assert.equal(wlaStats.nodeId, 'wilderness_a');
  assert.equal(wlaStats.env.atlasInscriptions, 1);
  assert.deepEqual(wlaStats.env.atlasLabels.map(l => l.text), ['A']);
  assert.equal(wlaStats.env.propInstances, 21);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 22.5; st.squads[0].z = 12.2; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '10_after_c03_wilderness_a_forward_camp.png');

  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 28.5; st.squads[0].z = 20.5; st.squads[0].route = []; }
  });
  await waitFrames(page, 6);
  await saveShot(page, '11_after_c03_wilderness_a_treasure.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 8. Eastern Front -> cobblestone A, B, BASE CAMP, TREASURE (Outpost Armory)
  await travelToNodeViaUI(page, 'eastern_front');
  const efStats = await readStats();
  assert.equal(efStats.nodeId, 'eastern_front');
  assert.equal(efStats.env.atlasInscriptions, 2);
  assert.deepEqual(efStats.env.atlasLabels.map(l => l.text), ['A','B']);
  assert.equal(efStats.env.propInstances, 24);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 34.0; st.squads[0].z = 12.5; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '15_after_c03_eastern_front_ab.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 9. Fresh run -> Wilderness B (steep slope conformance + TREASURE)
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await travelToNodeViaUI(page, 'wilderness_b');
  const wlbStats = await readStats();
  assert.equal(wlbStats.nodeId, 'wilderness_b');
  assert.equal(wlbStats.env.atlasInscriptions, 1);
  assert.deepEqual(wlbStats.env.atlasLabels.map(l => l.text), ['A']);
  assert.equal(wlbStats.env.propInstances, 24);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 26.2; st.squads[0].z = 17.5; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '13_after_c03_wilderness_b_slope.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 10. GPU leak check across reset & re-entry
  const mem1 = (await readStats()).render;
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await waitFrames(page, 6);
  const mem2 = (await readStats()).render;
  assert.ok(Math.abs(mem2.geometries - mem1.geometries) <= 12, `Geometry leak detected: ${mem1.geometries} -> ${mem2.geometries}`);
  assert.ok(Math.abs(mem2.textures - mem1.textures) <= 6, `Texture leak detected: ${mem1.textures} -> ${mem2.textures}`);

  // 11. Training Ground smoke check -> zero stray inscriptions
  await returnToMenuViaUI(page);
  const trainBtn = page.locator('#startTraining');
  if (await trainBtn.count() && await trainBtn.isVisible()) {
   await trainBtn.click();
   await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training?.()?.active === true, { timeout: 15000 });
   await waitFrames(page, 6);
   const tgEnv = await page.evaluate(() => window.__VEILWARDS_DEV__?.envPresentation?.());
   assert.equal(tgEnv?.mounted, false, 'Training Ground must not mount Act I terrain inscriptions');
  }

  unexpectedExt.push(...ext);
  evidenceReport.checks.soloCampaign = {
   beachhead: bhStats,
   captureCheck: { capturedLabels: capDone.wm.activeLabelTexts, revertedLabels: capReverted.wm.activeLabelTexts },
   cameraStatic180: { atlasFlipped: rotStats.env.atlasFlipped, atlasCameraFlip: rotStats.env.atlasCameraFlip },
   wildernessA: wlaStats,
   wildernessB: wlbStats,
   easternFront: efStats,
   gpuLifecycle: { mem1, mem2 }
  };
 } finally {
  await ctx.close();
 }

 // 12. Mobile landscape viewport (844x390)
 const mobCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
 try {
  const mobPage = await mobCtx.newPage();
  mobPage.on('pageerror', e => pageErrors.push(String(e)));
  await attachOfflineRoutes(mobPage);
  await mobPage.goto(`http://127.0.0.1:${serverObj.port}/solo.html`, { waitUntil: 'domcontentloaded' });
  await mobPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(mobPage, { pickLone: true });
  await mobPage.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 13.5; st.squads[0].z = 10.0; st.squads[0].route = []; }
  });
  await waitFrames(mobPage, 6);
  const mobEnv = await mobPage.evaluate(() => window.__VEILWARDS_DEV__?.envPresentation?.());
  assert.equal(mobEnv.mounted, true);
  assert.equal(mobEnv.atlasMode, 'terrain-overlay-baked');
  assert.equal(mobEnv.atlasInscriptions, 1);
  await saveShot(mobPage, '16_after_c03_mobile_landscape.png');
  await mobPage.locator('#campObjStrip button').first().tap();
  evidenceReport.checks.mobileLandscape = mobEnv;
  for(const target of ['wilderness_a','eastern_front','wilderness_a','beachhead','wilderness_b']){
   if(target==='wilderness_b'){
    await returnToMenuViaUI(mobPage);
    await startSoloCampaign(mobPage);
   }
   await travelToNodeViaUI(mobPage,target);
   await saveShot(mobPage,'mobile_'+target+'.png');
  }
 } finally {
  await mobCtx.close();
 }

 assert.deepEqual(unexpectedExt, [], `Unexpected external requests: ${unexpectedExt.join(', ')}`);
 assert.deepEqual(pageErrors, [], `Unhandled page errors: ${pageErrors.join(' | ')}`);
});

test('PROP-01-P02-C03 Browser 2: Local 2P WebRTC Host (High, Shadows ON) vs Guest (Performance/Low, Shadows OFF) — identical terrain-baked inscriptions, zero networking changes, and unchanged authority', async () => {
 const hostCtx = await browser.newContext({ viewport: { width: 1024, height: 640 } });
 const guestCtx = await browser.newContext({ viewport: { width: 1024, height: 640 } });
 try {
  const host = await hostCtx.newPage();
  const guest = await guestCtx.newPage();
  const hostErrors = [], guestErrors = [];
  host.on('pageerror', e => hostErrors.push(String(e)));
  guest.on('pageerror', e => guestErrors.push(String(e)));
  await attachOfflineRoutes(host, { allowLoopbackRtc: true });
  await attachOfflineRoutes(guest, { allowLoopbackRtc: true });

  await host.goto(`http://127.0.0.1:${serverObj.port}/mp/index.html`, { waitUntil: 'domcontentloaded' });
  await guest.goto(`http://127.0.0.1:${serverObj.port}/mp/index.html`, { waitUntil: 'domcontentloaded' });
  await host.waitForSelector('#startMultiplayer', { state: 'visible', timeout: 20000 });
  await guest.waitForSelector('#startMultiplayer', { state: 'visible', timeout: 20000 });

  await host.click('#startMultiplayer');
  await host.fill('#playerName', 'HostCmdr');
  await host.click('#hostRoom');
  await host.waitForFunction(() => /^[A-Z0-9]{6}$/i.test(window.__VEILWARDS_DEV__?.p2p()?.room || ''), { timeout: 15000 });
  const roomCode = await host.evaluate(() => window.__VEILWARDS_DEV__.p2p().room);

  await guest.click('#startMultiplayer');
  await guest.fill('#playerName', 'GuestCmdr');
  await guest.fill('#roomCode', roomCode);
  await guest.click('#joinRoom');

  await host.waitForFunction(() => (window.__VEILWARDS_DEV__?.p2p()?.members?.length || 0) >= 2, { timeout: 20000 });
  await guest.waitForFunction(() => window.__VEILWARDS_DEV__?.p2p()?.mode === 'guest' && window.__VEILWARDS_DEV__?.p2p()?.slot === 1, { timeout: 20000 });

  await host.click('#beginOnline');
  await host.waitForSelector('#draftScreen:not([hidden])', { timeout: 15000 });
  await guest.waitForSelector('#draftScreen:not([hidden])', { timeout: 15000 });
  await host.locator('#draftChoices button').first().click();
  await guest.locator('#draftChoices button').first().click();

  await host.waitForFunction(() => window.__VEILWARDS_DEV__?.read()?.phase === 'combat', { timeout: 20000 });
  await guest.waitForFunction(() => window.__VEILWARDS_DEV__?.read()?.phase === 'combat' && (window.__VEILWARDS_DEV__?.read()?.enemies?.length || 0) > 0, { timeout: 20000 });

  await setQuality(host, 'high', true);
  await setQuality(guest, 'performance', false);
  await waitFrames(host, 6);
  await waitFrames(guest, 6);

  const readPeer = () => {
   const dev = window.__VEILWARDS_DEV__;
   const st = dev.read();
   const env = dev.envPresentation?.() || {};
   return {
    p2p: dev.p2p(),
    nodeId: st.campaignNodeId,
    shadows: dev.shadowsEnabled(),
    env,
    objectives: (st.pointControl?.objectives || []).map(o => ({ id: o.id, owner: o.owner, cleared: !!o.cleared }))
   };
  };
  const hSnap = await host.evaluate(readPeer);
  const gSnap = await guest.evaluate(readPeer);
  await saveShot(host, '17_after_c03_webrtc_host_high.png');
  await saveShot(guest, '18_after_c03_webrtc_guest_low.png');

  assert.equal(hSnap.nodeId, 'beachhead');
  assert.equal(gSnap.nodeId, 'beachhead');
  assert.equal(hSnap.env.lod, 'high');
  assert.equal(gSnap.env.lod, 'low');
  assert.equal(hSnap.env.atlasMode, 'terrain-overlay-baked');
  assert.equal(gSnap.env.atlasMode, 'terrain-overlay-baked');
  assert.equal(hSnap.env.atlasDraws, 0);
  assert.equal(gSnap.env.atlasDraws, 0);
  assert.deepEqual(hSnap.env.atlasLabels.map(l => [l.id, l.text, l.curve]), gSnap.env.atlasLabels.map(l => [l.id, l.text, l.curve]));
  assert.deepEqual(hSnap.env.campLetters.labels.map(l=>l.text),gSnap.env.campLetters.labels.map(l=>l.text));
  assert.deepEqual(hSnap.objectives, gSnap.objectives);
  assert.ok(gSnap.p2p.recvCount >= 4);
  assert.deepEqual(hostErrors, []);
  assert.deepEqual(guestErrors, []);

  evidenceReport.checks.webrtcMultiplayer = { roomCode, host: hSnap, guest: gSnap };
 } finally {
  await hostCtx.close();
  await guestCtx.close();
 }
});

test('PROP-01-P02-C03 Browser 3: Paired Comparative Performance Benchmark (C02 Baseline 41737d0 vs C03 Candidate)', { skip: !RUN_BENCHMARK || !BASELINE_C02_SOLO }, async () => {
 async function measure(page, opts) {
   const scenario = opts.id;
   await setQuality(page, opts.resolution || 'auto', opts.shadows !== false);

   await page.evaluate(({ scenario }) => {
    const dev = window.__VEILWARDS_DEV__;
    const st = dev.read();
    const base = st.squads[0];
    if (scenario.startsWith('beachhead')) {
     if (base) { base.x = 13.5; base.z = 10.0; base.route = []; }
    } else if (scenario.startsWith('wilderness-a')) {
     if (base) { base.x = 22.5; base.z = 12.2; base.route = []; }
    } else if (scenario.startsWith('wilderness-b')) {
     if (base) { base.x = 27.2; base.z = 19.6; base.route = []; }
    } else if (scenario.startsWith('eastern-front')) {
     if (base) { base.x = 34.0; base.z = 12.5; base.route = []; }
    }
   }, { scenario });

   await waitFrames(page, 3);
   if (scenario==='beachhead-combat') {
    await page.evaluate(()=>Object.assign(window.__VEILWARDS_DEV__.read().squads[0],{x:21,z:10,route:[]}));
   }
   if (scenario==='beachhead-movement') {
    const pt=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(5,0,10));
    await page.mouse.click(pt.x,pt.y,{button:'right'});
   }
   const sample = await page.evaluate(frames => new Promise(resolve => {
    const dts = [];
    let last = null;
    const positions=[];
    const step = (now) => {
     if(last!==null)dts.push(now - last);
     last = now;
     const sq=window.__VEILWARDS_DEV__.read().squads[0];
     positions.push([sq.x,sq.z,sq.hp,sq.lastCombatAt]);
     if (dts.length >= frames) {
      const dev = window.__VEILWARDS_DEV__;
      const info = dev.rendererInstance?.info || {};
      const env = dev.envPresentation?.() || {};
      resolve({
       dts,positions,lod:env.lod,shadows:env.shadows,
       calls: info.render?.calls || 0,
       triangles: info.render?.triangles || 0,
       geometries: info.memory?.geometries || 0,
       textures: info.memory?.textures || 0,
       atlasDraws: env.atlasDraws || 0,
       atlasTextures: env.atlasTextures || 0,
       atlasTris: env.atlasTris || 0,
       atlasBakeMs: env.atlasBakeMs || 0,
       bakeMs: env.bakeMs || 0
      });
     } else {
      requestAnimationFrame(step);
     }
    };
    requestAnimationFrame(step);
   }), Number(process.env.C03_FRAMES || 28));
   return {
    lod:sample.lod,shadows:sample.shadows,positions:sample.positions,frameMs: percentiles(sample.dts),
    calls: sample.calls,
    triangles: sample.triangles,
    geometries: sample.geometries,
    textures: sample.textures,
    atlasDraws: sample.atlasDraws,
    atlasTextures: sample.atlasTextures,
    atlasTris: sample.atlasTris,
    atlasBakeMs: sample.atlasBakeMs,
    bakeMs: sample.bakeMs
   };
 }

 // Run each build in isolation so the second tab cannot consume GPU time.
 async function sweep(urlPath) {
  const ctx=await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:1});
  const page=await ctx.newPage();
  const results={};
  try {
   await attachOfflineRoutes(page);
   await page.goto(`http://127.0.0.1:${serverObj.port}${urlPath}`,{waitUntil:'domcontentloaded'});
   await startSoloCampaign(page);
   for(const row of matrix) {
    console.log(urlPath,row.id);
    if(row.nodeId==='wilderness_b' || row.nodeId==='wilderness_a') {
     await returnToMenuViaUI(page);
     await startSoloCampaign(page);
    }
    if(row.nodeId!=='beachhead')await travelToNodeViaUI(page,row.nodeId);
    results[row.id]=await measure(page,row);
    assert.equal(results[row.id].shadows,row.shadows);
    assert.equal(results[row.id].lod,({performance:'low',auto:'medium',high:'high'})[row.resolution]);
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

 const results = {};
 const before=await sweep('/baseline.html');
 const after=await sweep('/solo.html');
 for(const m of matrix){
  const c02=before[m.id],c03=after[m.id];
  results[m.id] = {
   c02,
   c03,
   delta: {
    calls: c03.calls - c02.calls,
    triangles: c03.triangles - c02.triangles,
    geometries: c03.geometries - c02.geometries,
    textures: c03.textures - c02.textures,
    atlasDraws: c03.atlasDraws - c02.atlasDraws,
    atlasTris: c03.atlasTris - c02.atlasTris,
    medianFrameMs: +(c03.frameMs.median - c02.frameMs.median).toFixed(2),
    p95FrameMs: +(c03.frameMs.p95 - c02.frameMs.p95).toFixed(2)
   }
  };
 }
 evidenceReport.benchmarks = results;
 // The new single batch is separate from baked objective telemetry.
 assert.ok(results['beachhead-medium'].delta.calls <= 1, `Expected <=1 draw call delta vs C02, got ${results['beachhead-medium'].delta.calls}`);
 assert.equal(results['beachhead-medium'].c03.atlasDraws, 0);
 assert.equal(results['beachhead-medium'].c03.atlasTris, 0);
});
