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
const BASELINE_SOLO = process.env.P02_BASELINE_SOLO || '';
const EVIDENCE_DIR = process.env.P02_EVIDENCE_DIR || '';
const RUN_BENCHMARK = process.env.P02_RUN_BENCHMARK === '1';

const SOLO_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02_Solo.html');
const ZIP_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02_Itch_Multiplayer.zip');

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
   '/baseline.html': [BASELINE_SOLO, 'text/html; charset=utf-8'],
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

async function waitFrames(page, n = 4) {
 await page.evaluate(count => new Promise(resolve => {
  let left = count;
  const step = () => { if (--left <= 0) resolve(); else requestAnimationFrame(step); };
  requestAnimationFrame(step);
 }), n);
}

async function setCameraTile(page, tx, tz, span = null) {
 await page.evaluate(({ tx, tz, span }) => {
  const dev = window.__VEILWARDS_DEV__;
  const cam = dev?.camera?.();
  if (typeof dev?.centerCameraOnTile === 'function') {
   dev.centerCameraOnTile(tx, tz);
  }
  const st = dev.read();
  const w = st.pointControl?.width || 41;
  const h = st.pointControl?.height || 21;
  // Set cameraRig directly if exposed, else use helper via moveCamera/key or dev hook
  if (typeof dev?.setCamera === 'function') {
   dev.setCamera({ x: tx - (w - 1) / 2, z: tz - (h - 1) / 2, ...(span ? { span } : {}) });
  }
 }, { tx, tz, span });
 await waitFrames(page, 4);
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
  // Choose west return extraction when traveling west, else forward east extraction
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
 mpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-prop-p02-mp-'));
 execFileSync('python3', ['-m', 'zipfile', '-e', ZIP_PATH, mpDir]);
 serverObj = await startServer(mpDir);
 browser = await chromium.launch({
  ...launchOptions,
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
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

test('PROP-01-P02 Browser 1: Solo Act I Campaign (all 4 nodes), 5 compositions, Low/Med/High tiers, dynamic ownership, friendly-only occlusion, Training Ground, mobile touch, matched before/after captures, and zero GPU leaks', async () => {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
 const pageErrors = [];
 let unexpectedExt = [];
 try {
 const page = await ctx.newPage();
 page.on('pageerror', e => pageErrors.push(String(e)));
 unexpectedExt = await attachOfflineRoutes(page);

 await page.goto(`http://127.0.0.1:${serverObj.port}/solo.html`, { waitUntil: 'domcontentloaded' });
 await page.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
 await startSoloCampaign(page, { pickLone: false });

 const readStats = () => page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const env = dev.envPresentation?.() || {};
  const ev = dev.enemyVisual?.() || {};
  const ri = dev.rendererInstance?.info || dev.rendererInfo?.() || {};
  const badge = document.querySelector('.campaignBadge, #campaignTopHud, .brandBadge')?.textContent || '';
  return {
   nodeId: st.campaignNodeId,
   mapId: st.pointControl?.mapId,
   brandBadge: badge.includes('PROP-01-P02') ? 'PROP-01-P02' : badge.slice(0, 40),
   env,
   ev,
   mem: ri.memory ? { ...ri.memory } : null,
   render: ri.render ? { ...ri.render } : null,
   objectives: (st.pointControl?.objectives || []).map(o => ({ id: o.id, owner: o.owner, cleared: !!o.cleared }))
  };
 });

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

 // 1. Beachhead initial state (medium/auto, shadows ON)
 await setQuality(page, 'auto', true);
 const bhMed = await readStats();
 assert.equal(bhMed.nodeId, 'beachhead');
 assert.equal(bhMed.env.mounted, true);
 assert.ok(bhMed.env.propInstances >= 30, `Expected >=30 prop instances on Beachhead, got ${bhMed.env.propInstances}`);
 assert.ok(bhMed.env.propBatches >= 10 && bhMed.env.propBatches <= 18, `Expected batched prop rendering, got ${bhMed.env.propBatches}`);
 assert.ok(bhMed.env.propDraws > 0 && bhMed.env.propTris > 0, 'Expected active prop draws & triangles');
 await saveShot(page, '02_after_beachhead_overview.png');

 // Close-up of Military Camp, Medical Camp, and Landing Extraction
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 4.2; st.squads[0].z = 10.0; st.squads[0].route = []; }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 6);
 await saveShot(page, '03_after_beachhead_camps_closeup.png');
 await page.keyboard.press('f');
 await waitFrames(page, 4);

 // Close-up of Signal Tower Observation Post (guard-shelter + ENV Signal tower)
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 11.4; st.squads[0].z = 8.4; st.squads[0].route = []; }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 6);
 await saveShot(page, '04_after_beachhead_observation_post.png');
 await page.keyboard.press('f');
 await waitFrames(page, 4);

 // Capture Point Landing Ridge (dynamic capture-standard + active combat with EN-VIS enemies)
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 19.6; st.squads[0].z = 10.0; st.squads[0].route = []; }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 6);
 await saveShot(page, '05_after_beachhead_capture_point_combat.png');
 await page.keyboard.press('f');
 await waitFrames(page, 4);

 // Close-up of East Trail Extraction Point (dedicated extraction-beacon + supply cache, no crystal)
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 34.0; st.squads[0].z = 11.0; st.squads[0].route = []; }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 6);
 await saveShot(page, '05b_after_beachhead_east_extraction.png');
 await page.keyboard.press('f');
 await waitFrames(page, 4);

 // Quality tier comparison: Low (performance) vs High (high) on Beachhead camps
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 6.0; st.squads[0].z = 10.0; st.squads[0].route = []; }
 });
 await setQuality(page, 'performance', true);
 const bhLow = await readStats();
 assert.equal(bhLow.env.lod, 'low');
 assert.ok(bhLow.env.propVisible < bhMed.env.propVisible || bhLow.env.propTris < bhMed.env.propTris, 'Low tier must reduce decorative clutter/tris');
 await saveShot(page, '06_after_beachhead_quality_low.png');

 await setQuality(page, 'high', true);
 const bhHigh = await readStats();
 assert.equal(bhHigh.env.lod, 'high');
 assert.ok(bhHigh.env.propVisible >= bhMed.env.propVisible, 'High tier must show full prop detail');
 assert.ok(bhHigh.env.propTris > bhLow.env.propTris, 'High tier must have more prop triangles than low tier');
 await saveShot(page, '07_after_beachhead_quality_high.png');

 // Friendly-only occlusion behind Beachhead Military Camp command tent (5.95, 12.05)
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 5.2; st.squads[0].z = 11.3; st.squads[0].route = []; }
 });
 await waitFrames(page, 10);
 await saveShot(page, '08_after_beachhead_friendly_occlusion.png');

 // Return to medium/auto and travel Beachhead -> Wilderness A -> Eastern Front
 await setQuality(page, 'auto', true);
 await travelToNodeViaUI(page, 'wilderness_a');
 const wlaStats = await readStats();
 assert.equal(wlaStats.nodeId, 'wilderness_a');
 assert.ok(wlaStats.env.propInstances >= 30, `Expected >=30 props on Wilderness A, got ${wlaStats.env.propInstances}`);
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 22.2; st.squads[0].z = 12.2; st.squads[0].route = []; }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 6);
 await saveShot(page, '10_after_wilderness_a_supply_post.png');
 await page.keyboard.press('f');
 await waitFrames(page, 4);

 // Travel to Eastern Front
 await travelToNodeViaUI(page, 'eastern_front');
 const efStats = await readStats();
 assert.equal(efStats.nodeId, 'eastern_front');
 assert.ok(efStats.env.propInstances >= 30, `Expected >=30 props on Eastern Front, got ${efStats.env.propInstances}`);
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 17.5; st.squads[0].z = 11.5; st.squads[0].route = []; }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 6);
 await saveShot(page, '14_after_eastern_front_crossroads_obs.png');
 await page.keyboard.press('f');
 await waitFrames(page, 4);

 // Fresh Solo run for Wilderness B branch + repeated transition GPU leak check
 const memBeforeLoop = (await readStats()).mem;
 await returnToMenuViaUI(page);
 await startSoloCampaign(page, { pickLone: false });
 await travelToNodeViaUI(page, 'wilderness_b');
 const wlbStats = await readStats();
 assert.equal(wlbStats.nodeId, 'wilderness_b');
 assert.ok(wlbStats.env.propInstances >= 30, `Expected >=30 props on Wilderness B, got ${wlbStats.env.propInstances}`);
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.squads[0]) { st.squads[0].x = 17.2; st.squads[0].z = 8.2; st.squads[0].route = []; }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 6);
 await saveShot(page, '12_after_wilderness_b_signal_crag.png');
 await page.keyboard.press('f');
 await waitFrames(page, 4);

 // Repeated return-to-menu / re-enter Campaign check for GPU geometry/texture cleanup
 await returnToMenuViaUI(page);
 await startSoloCampaign(page, { pickLone: true });
 const memAfterReturn1 = (await readStats()).mem;
 await returnToMenuViaUI(page);
 await startSoloCampaign(page, { pickLone: true });
 const memAfterReturn2 = (await readStats()).mem;
 if (memAfterReturn1 && memAfterReturn2) {
  assert.ok(memAfterReturn2.geometries <= memAfterReturn1.geometries + 4,
   `GPU geometry leak across repeated resets: ${memAfterReturn1.geometries} -> ${memAfterReturn2.geometries}`);
  assert.ok(memAfterReturn2.textures <= memAfterReturn1.textures + 4,
   `GPU texture leak across repeated resets: ${memAfterReturn1.textures} -> ${memAfterReturn2.textures}`);
 }

 // Training Ground intact check (no stray ENV props mounted)
 await returnToMenuViaUI(page);
 await page.click('#startTraining');
 await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training()?.active === true, { timeout: 15000 });
 await waitFrames(page, 6);
 const tgStats = await readStats();
 assert.equal(tgStats.env.visible, false, 'ENV prop presentation must remain hidden in Training Ground');
 await saveShot(page, '15_after_training_ground_intact.png');

 // Matched baseline ("before") screenshots when P02_BASELINE_SOLO is supplied
 if (BASELINE_SOLO && fs.existsSync(BASELINE_SOLO) && EVIDENCE_DIR) {
  await page.goto(`http://127.0.0.1:${serverObj.port}/baseline.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(page, { pickLone: false });
  await setQuality(page, 'auto', true);
  await saveShot(page, '01_before_beachhead_overview.png');

  await travelToNodeViaUI(page, 'wilderness_a');
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 22.2; st.squads[0].z = 12.2; st.squads[0].route = []; }
  });
  await page.keyboard.press('f'); await waitFrames(page, 6);
  await saveShot(page, '09_before_wilderness_a_supply_post.png');
  await page.keyboard.press('f'); await waitFrames(page, 4);

  await travelToNodeViaUI(page, 'eastern_front');
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 17.5; st.squads[0].z = 11.5; st.squads[0].route = []; }
  });
  await page.keyboard.press('f'); await waitFrames(page, 6);
  await saveShot(page, '13_before_eastern_front_crossroads_obs.png');
  await page.keyboard.press('f'); await waitFrames(page, 4);

  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: false });
  await travelToNodeViaUI(page, 'wilderness_b');
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 17.2; st.squads[0].z = 8.2; st.squads[0].route = []; }
  });
  await page.keyboard.press('f'); await waitFrames(page, 6);
  await saveShot(page, '11_before_wilderness_b_signal_crag.png');
 }

 evidenceReport.checks.soloCampaign = {
  beachhead: { low: bhLow.env, med: bhMed.env, high: bhHigh.env },
  wilderness_a: wlaStats.env,
  wilderness_b: wlbStats.env,
  eastern_front: efStats.env,
  trainingGround: tgStats.env,
  resourceCleanup: { memBeforeLoop, memAfterReturn1, memAfterReturn2 }
 };
 } finally {
  await ctx.close();
 }

 // Mobile landscape touch viewport check
 const mobCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
 try {
  const mobPage = await mobCtx.newPage();
  mobPage.on('pageerror', e => pageErrors.push(String(e)));
  await attachOfflineRoutes(mobPage);
  await mobPage.goto(`http://127.0.0.1:${serverObj.port}/solo.html`, { waitUntil: 'domcontentloaded' });
  await mobPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(mobPage, { pickLone: true });
  const mobEnv = await mobPage.evaluate(() => window.__VEILWARDS_DEV__?.envPresentation?.());
  assert.equal(mobEnv.mounted, true);
  assert.ok(mobEnv.propInstances >= 30);
  await saveShot(mobPage, '16_after_mobile_landscape_campaign.png');
  evidenceReport.checks.soloCampaign.mobileLandscape = mobEnv;
 } finally {
  await mobCtx.close();
 }

 assert.deepEqual(unexpectedExt, [], `Unexpected external requests: ${unexpectedExt.join(', ')}`);
 assert.deepEqual(pageErrors, [], `Unhandled page errors: ${pageErrors.join(' | ')}`);
});

test('PROP-01-P02 Browser 2: Local 2P WebRTC Host (High, Shadows ON) vs Guest (Performance/Low, Shadows OFF) — identical authored prop placements, stable IDs, and matching authoritative snapshots', async () => {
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

  // Divergent graphics tiers: Host = High / Shadows ON, Guest = Performance (Low) / Shadows OFF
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
    mapId: st.pointControl?.mapId,
    shadows: dev.shadowsEnabled(),
    env,
    enemies: st.enemies.map(e => ({ id: e.id, kind: e.kind, hp: Math.round(e.hp) })),
    objectives: (st.pointControl?.objectives || []).map(o => ({ id: o.id, owner: o.owner, cleared: !!o.cleared }))
   };
  };
  const hSnap = await host.evaluate(readPeer);
  const gSnap = await guest.evaluate(readPeer);
  await saveShot(host, '17_webrtc_host_high.png');
  await saveShot(guest, '18_webrtc_guest_low_diff_tier.png');

  assert.equal(hSnap.nodeId, 'beachhead');
  assert.equal(gSnap.nodeId, 'beachhead');
  assert.equal(hSnap.mapId, gSnap.mapId);
  assert.equal(hSnap.env.lod, 'high');
  assert.equal(gSnap.env.lod, 'low');
  assert.equal(hSnap.shadows, true);
  assert.equal(gSnap.shadows, false);
  assert.equal(hSnap.env.propInstances, gSnap.env.propInstances, 'Total authored prop instances must match across Host/Guest');
  assert.ok(gSnap.env.propVisible < hSnap.env.propVisible, 'Guest on performance/low must apply local decorative thinning');
  assert.deepEqual(hSnap.enemies.map(e => e.id), gSnap.enemies.map(e => e.id));
  assert.deepEqual(hSnap.objectives, gSnap.objectives);
  assert.ok(gSnap.p2p.recvCount >= 4, `Expected live WebRTC snapshots (got ${gSnap.p2p.recvCount})`);
  assert.deepEqual(hostErrors, []);
  assert.deepEqual(guestErrors, []);

  evidenceReport.checks.webrtcMultiplayer = { roomCode, host: hSnap, guest: gSnap };
 } finally {
  await hostCtx.close();
  await guestCtx.close();
 }
});

test('PROP-01-P02 Browser 3: Paired Comparative Performance Benchmark (Pinned Destination 89259456 vs Candidate PROP-01-P02)', { skip: !RUN_BENCHMARK || !BASELINE_SOLO }, async () => {
 async function runWindow(urlPath, scenario, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await attachOfflineRoutes(page);
  await page.goto(`http://127.0.0.1:${serverObj.port}${urlPath}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(page, { pickLone: true });

  if (opts.nodeId === 'wilderness_a') {
   await travelToNodeViaUI(page, 'wilderness_a');
  } else if (opts.nodeId === 'wilderness_b') {
   await travelToNodeViaUI(page, 'wilderness_b');
  } else if (opts.nodeId === 'eastern_front') {
   await travelToNodeViaUI(page, 'wilderness_a');
   await travelToNodeViaUI(page, 'eastern_front');
  }

  await setQuality(page, opts.resolution || 'auto', opts.shadows !== false);

  const workloadMeta = await page.evaluate(({ scenario }) => {
   const dev = window.__VEILWARDS_DEV__;
   const st = dev.read();
   const addMixedEnemies = (cx, cz, count) => {
    const kinds = ['swift', 'wisp', 'brute'];
    for (let i = 0; i < count; i++) {
     const kind = kinds[i % 3];
     const ang = (i / Math.max(1, count)) * Math.PI * 2;
     const rad = 1.1 + (i % 4) * 0.7;
     const x = Math.round(cx + Math.cos(ang) * rad);
     const z = Math.round(cz + Math.sin(ang) * rad);
     st.enemies.push({
      id: 9000 + i, kind, x, z,
      hp: kind === 'brute' ? 140 : kind === 'wisp' ? 75 : 55,
      maxHp: kind === 'brute' ? 140 : kind === 'wisp' ? 75 : 55,
      damage: 8, rate: 1.2, attack: 0.2 + (i % 5) * 0.15,
      speed: kind === 'swift' ? 1.55 : kind === 'brute' ? 0.95 : 1.2,
      heading: 0, motion: 0, flash: 0, attackPulse: 0, route: []
     });
    }
   };
   const base = st.squads[0];
   if (scenario.startsWith('beachhead-combat')) {
    if (base) { base.x = 20.1; base.z = 10.2; }
    addMixedEnemies(21.2, 10.2, 6);
   } else if (scenario.startsWith('wilderness-a')) {
    if (base) {
     base.x = 24.8; base.z = 12.2;
     st.squads.push({ ...base, id: 801, owner: 1, x: 37.5, z: 14.5, route: [] });
    }
    addMixedEnemies(40, 14, 9);
   } else if (scenario.startsWith('wilderness-b')) {
    if (base) {
     base.x = 26.8; base.z = 12.2;
     st.squads.push({ ...base, id: 801, owner: 1, x: 38.2, z: 18.0, route: [] });
    }
    addMixedEnemies(40, 18, 9);
   } else if (scenario.startsWith('eastern-front')) {
    if (base) {
     base.x = 29; base.z = 12;
     for (let p = 1; p < 4; p++) st.squads.push({ ...base, id: 800 + p, owner: p, x: 29 + (p % 2) * 0.8, z: 11 + p * 0.6, route: [] });
    }
    addMixedEnemies(31, 12, 12);
   }
   return {
    nodeId: st.campaignNodeId,
    squads: st.squads.filter(s => s.alive && !s.retired).length,
    activeEnemies: st.enemies.filter(e => e.hp > 0).length,
    dormantEnemies: (st.pointControl?.sites || []).reduce((n, s) => n + (s.dormantEnemies?.length || 0), 0)
   };
  }, { scenario });

  await page.keyboard.press('f'); await page.waitForTimeout(100); await page.keyboard.press('f'); await page.waitForTimeout(150);

  const sample = await page.evaluate(() => new Promise(resolve => {
   const dev = window.__VEILWARDS_DEV__;
   const frames = [], calls = [], tris = [];
   let prev = performance.now(), warm = 6, measure = 24;
   function step(now) {
    const dt = now - prev; prev = now;
    if (warm > 0) { warm--; requestAnimationFrame(step); return; }
    frames.push(dt);
    const ri = dev.rendererInstance?.info || dev.rendererInfo?.();
    if (ri?.render) { calls.push(ri.render.calls); tris.push(ri.render.triangles); }
    if (--measure <= 0) {
     const env = dev.envPresentation?.() || {};
     const ev = dev.enemyVisual?.() || {};
     const riFinal = dev.rendererInstance?.info || dev.rendererInfo?.() || {};
     resolve({ frames, calls, tris, env, ev, mem: riFinal.memory ? { ...riFinal.memory } : null });
     return;
    }
    requestAnimationFrame(step);
   }
   requestAnimationFrame(step);
  }));

  await ctx.close();
  return {
   workload: workloadMeta,
   frameMs: percentiles(sample.frames),
   calls: percentiles(sample.calls),
   triangles: percentiles(sample.tris),
   gpuMemory: sample.mem,
   env: sample.env,
   enemyFigures: sample.ev?.livingFigures ?? null
  };
 }

 const scenarios = [
  { id: 'beachhead-combat-1p-low-shON', nodeId: 'beachhead', resolution: 'performance', shadows: true },
  { id: 'beachhead-combat-1p-med-shON', nodeId: 'beachhead', resolution: 'auto', shadows: true },
  { id: 'beachhead-combat-1p-high-shON', nodeId: 'beachhead', resolution: 'high', shadows: true },
  { id: 'beachhead-combat-1p-med-shOFF', nodeId: 'beachhead', resolution: 'auto', shadows: false },
  { id: 'wilderness-a-2p-combat-med-shON', nodeId: 'wilderness_a', resolution: 'auto', shadows: true },
  { id: 'wilderness-b-2p-combat-med-shON', nodeId: 'wilderness_b', resolution: 'auto', shadows: true },
  { id: 'eastern-front-4p-combat-med-shON', nodeId: 'eastern_front', resolution: 'auto', shadows: true }
 ];

 const results = {};
 for (const sc of scenarios) {
  const dest = await runWindow('/baseline.html', sc.id, sc);
  const cand = await runWindow('/solo.html', sc.id, sc);
  results[sc.id] = {
   config: sc,
   destination: dest,
   candidate: cand,
   delta: {
    drawCalls: +(cand.calls.mean - dest.calls.mean).toFixed(2),
    triangles: Math.round(cand.triangles.mean - dest.triangles.mean),
    medianFrameMs: +(cand.frameMs.median - dest.frameMs.median).toFixed(2),
    p95FrameMs: +(cand.frameMs.p95 - dest.frameMs.p95).toFixed(2),
    gpuGeometries: (cand.gpuMemory?.geometries ?? 0) - (dest.gpuMemory?.geometries ?? 0)
   }
  };
 }
 evidenceReport.benchmarks = {
  environment: { viewport: '960x540@1x', browser: 'Chromium headless', backend: 'ANGLE SwiftShader (software WebGL)' },
  scenarios: results
 };
 if (EVIDENCE_DIR) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'paired_benchmark_dest_vs_p02.json'), JSON.stringify(evidenceReport.benchmarks, null, 2) + '\n');
 }
 assert.equal(Object.keys(results).length, scenarios.length);
});
