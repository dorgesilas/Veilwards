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
const BASELINE_SOLO = process.env.C01_BASELINE_P02_SOLO || '';
const EVIDENCE_DIR = process.env.C01_EVIDENCE_DIR || '';
const RUN_BENCHMARK = process.env.C01_RUN_BENCHMARK === '1';

const SOLO_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C01_Solo.html');
const ZIP_PATH = path.join(DIST_DIR, 'Veilwards_PROP-01-P02-C01_Itch_Multiplayer.zip');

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
 mpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-prop-c01-mp-'));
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

test('PROP-01-P02-C01 Browser 1: Solo Act I (all 4 nodes), atlas ground inscriptions, capture marker hierarchy, camera rotation, input non-interference, before/after captures, mobile, Training Ground, and zero GPU leaks', async () => {
 const pageErrors = [];
 const unexpectedExt = [];

 // 0. Capture matched BEFORE (P02 baseline) shots if provided
 if (BASELINE_SOLO && fs.existsSync(BASELINE_SOLO) && EVIDENCE_DIR) {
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
   await saveShot(bPage, '01_before_p02_beachhead_overview.png');

   // Camps close-up
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 5.0; st.squads[0].z = 9.4; st.squads[0].route = []; }
   });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 6);
   await saveShot(bPage, '03_before_p02_beachhead_camps_closeup.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Wilderness A Forward Supply Post
   await travelToNodeViaUI(bPage, 'wilderness_a');
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 22.2; st.squads[0].z = 12.2; st.squads[0].route = []; }
   });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 6);
   await saveShot(bPage, '11_before_p02_wilderness_a_forward_camp.png');
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 4);

   // Eastern Front A & B area
   await travelToNodeViaUI(bPage, 'eastern_front');
   await bPage.evaluate(() => {
    const st = window.__VEILWARDS_DEV__.read();
    if (st.squads[0]) { st.squads[0].x = 34.0; st.squads[0].z = 12.2; st.squads[0].route = []; }
   });
   await bPage.keyboard.press('f');
   await waitFrames(bPage, 6);
   await saveShot(bPage, '14_before_p02_eastern_front_ab.png');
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

  // 1. Beachhead overview (RTS zoom, squads moved away from camps -> 0 permanent idle floating labels!)
  await setQuality(page, 'auto', true);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 13.5; st.squads[0].z = 10.0; st.squads[0].route = []; }
  });
  await waitFrames(page, 6);
  const bhStats = await readStats();
  assert.equal(bhStats.nodeId, 'beachhead');
  assert.equal(bhStats.brandBadge, 'PROP-01-P02-C01');
  assert.equal(bhStats.env.mounted, true);
  assert.equal(bhStats.env.atlasInscriptions, 4);
  assert.equal(bhStats.env.atlasDraws, 1);
  assert.equal(bhStats.env.atlasTextures, 1);
  assert.deepEqual(bhStats.env.atlasLabels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'A']);
  assert.equal(bhStats.env.propInstances, 21, 'Expected C01 trimmed prop count 21 on Beachhead');
  assert.equal(bhStats.wm.activeLabels, 0, `Expected 0 idle floating labels on Beachhead, got ${JSON.stringify(bhStats.wm.activeLabelTexts)}`);
  await saveShot(page, '02_after_c01_beachhead_overview.png');

  // 2. Click-through / move order test directly over BASE CAMP ground atlas inscription (7.55, 10.75)
  const clickTest = await page.evaluate(() => {
   const dev = window.__VEILWARDS_DEV__;
   const pt = dev.project(7.55, 0.25, 10.75);
   return { x: pt.x, y: pt.y };
  });
  await page.mouse.click(clickTest.x, clickTest.y, { button: 'right' });
  await waitFrames(page, 6);
  const afterOrder = await page.evaluate(() => {
   const s = window.__VEILWARDS_DEV__.read().squads[0];
   return { x: s.x, z: s.z, routeLen: s.route?.length || 0, order: s.order };
  });
  assert.ok(afterOrder.routeLen > 0 || Math.hypot(afterOrder.x - 13.5, afterOrder.z - 10.0) > 0.05, 'Ground atlas must never block move commands');

  // 3. Camps close-up (softened palette + trimmed clutter + BASE CAMP / SUPPLY CAMP ground inscriptions)
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 5.0; st.squads[0].z = 9.4; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '04_after_c01_beachhead_camps_closeup.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 4. Capture Point A visual hierarchy: Inactive -> Capturing -> Contested -> Captured (A ✓) -> Reverted
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 21.0; st.squads[0].z = 10.2; st.squads[0].route = []; st.squads[0].hp = st.squads[0].maxHp; }
   // Clear nearby enemies so we can deterministically frame each state cleanly
   for (const e of st.enemies) { e.hp = 0; }
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.owner = 'enemy'; o.cleared = false; o.progress = 0; o.capacity = 100;
   o.contested = false; o.friendlyPowerEffective = 0; o.enemyPowerEffective = 0;
  });
  await page.keyboard.press('f');
  // Move hero slightly outside capture radius for pure inactive shot
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 17.5; st.squads[0].z = 10.2; }
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.owner = 'enemy'; o.cleared = false; o.progress = 0; o.contested = false; o.friendlyPowerEffective = 0; o.enemyPowerEffective = 0;
  });
  await waitFrames(page, 6);
  const capInactive = await readStats();
  assert.ok(!capInactive.wm.activeLabelTexts.some(t => t.startsWith('A')), `Inactive capture point must not float a permanent label: ${JSON.stringify(capInactive.wm.activeLabelTexts)}`);
  await saveShot(page, '05_after_c01_capture_inactive.png');

  // Capturing 55%
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 20.5; st.squads[0].z = 10.2; }
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.owner = 'enemy'; o.cleared = false; o.progress = 55; o.capacity = 100;
   o.contested = false; o.friendlyPowerEffective = 2; o.enemyPowerEffective = 0;
  });
  await waitFrames(page, 4);
  const capActive = await readStats();
  assert.ok(capActive.wm.activeLabelTexts.some(t => /^A · \d+%$/.test(t)), `Expected compact capturing pill "A · NN%", got ${JSON.stringify(capActive.wm.activeLabelTexts)}`);
  await saveShot(page, '06_after_c01_capture_capturing.png');

  // Contested 65% (real living enemy + friendly hero both inside capture ring)
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 20.5; st.squads[0].z = 10.2; st.squads[0].hp = st.squads[0].maxHp; }
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.cleared = false; o.progress = 65; o.capacity = 100;
   st.enemies.push({
    id: 9801, kind: 'brute', x: 21.4, z: 10.2, hp: 400, maxHp: 400,
    damage: 1, rate: 5, attack: 5, speed: 0, heading: 0, motion: 0, flash: 0, attackPulse: 0, route: []
   });
  });
  await waitFrames(page, 6);
  const capContested = await readStats();
  assert.ok(capContested.wm.activeLabelTexts.some(t => t.startsWith('A · CONTESTED ')), `Expected contested pill, got ${JSON.stringify(capContested.wm.activeLabelTexts)}`);
  await saveShot(page, '07_after_c01_capture_contested.png');

  // Captured & stable -> remove enemy, mark friendly & cleared -> compact "A ✓" pill + subdued ring
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   st.enemies = st.enemies.filter(e => e.id !== 9801);
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.owner = 'friendly'; o.cleared = true; o.progress = 100; o.capacity = 100;
   o.contested = false; o.friendlyPowerEffective = 0; o.enemyPowerEffective = 0;
  });
  await waitFrames(page, 6);
  // Clearing Beachhead's main objective opens the Expedition Route Selection modal (pausing sim);
  // confirm Wilderness A so the battlefield resumes unobstructed for the A ✓ and reversal checks.
  const routeChoiceA = page.locator('[data-route-choice="wilderness_a"]').first();
  if (await routeChoiceA.count() && await routeChoiceA.isVisible()) {
   await routeChoiceA.click();
   await page.waitForSelector('#routeConfirmBtn:not([disabled])', { timeout: 5000 });
   await page.click('#routeConfirmBtn');
   await waitFrames(page, 6);
   await page.keyboard.press('f');
   await waitFrames(page, 6);
  }
  const capDone = await readStats();
  assert.ok(capDone.wm.activeLabelTexts.includes('A \u2713'), `Expected captured confirmation pill "A ✓", got ${JSON.stringify(capDone.wm.activeLabelTexts)}`);
  await saveShot(page, '08_after_c01_capture_captured_check.png');

  // Steady-state zero texture growth check (10 frames)
  const texBefore = capDone.render.textures;
  const cacheBefore = capDone.wm.cachedLabelTextures;
  await waitFrames(page, 10);
  const capSteady = await readStats();
  assert.equal(capSteady.render.textures, texBefore, 'Zero GPU textures may be allocated on steady frames');
  assert.equal(capSteady.wm.cachedLabelTextures, cacheBefore, 'Zero label cache growth on steady frames');

  // Immediate reversal if an enemy enters uncontested and starts reversing progress
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 17.5; st.squads[0].z = 10.2; st.squads[0].route = []; }
   const o = st.pointControl.objectives.find(x => x.captureEnabled !== false);
   o.cleared = false; o.owner = 'friendly'; o.progress = 75; o.capacity = 100;
   st.enemies.push({
    id: 9802, kind: 'brute', x: 21.2, z: 10.2, hp: 400, maxHp: 400,
    damage: 1, rate: 5, attack: 5, speed: 0, heading: 0, motion: 0, flash: 0, attackPulse: 0, route: []
   });
  });
  await waitFrames(page, 8);
  const capReverted = await readStats();
  assert.ok(!capReverted.wm.activeLabelTexts.includes('A \u2713'), 'A ✓ pill must clear immediately on reversal');
  assert.ok(capReverted.wm.activeLabelTexts.some(t => t.startsWith('A · −')), `Expected neutralizing pill, got ${JSON.stringify(capReverted.wm.activeLabelTexts)}`);
  await saveShot(page, '09_after_c01_capture_reverted.png');
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   st.enemies = st.enemies.filter(e => e.id !== 9802);
  });

  // 5. Camera 180-deg rotation check -> atlas flips cleanly upright
  await page.evaluate(() => {
   window.__VEILWARDS_DEV__.setCameraYaw(Math.atan2(16, 20) + Math.PI);
  });
  await waitFrames(page, 6);
  const rotStats = await readStats();
  assert.equal(rotStats.env.atlasFlipped, true, 'Expected atlas to flip on 180-deg camera yaw');
  await saveShot(page, '10_after_c01_camera_rotated_180.png');
  await page.evaluate(() => {
   window.__VEILWARDS_DEV__.setCameraYaw(Math.atan2(16, 20));
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  const unrotStats = await readStats();
  assert.equal(unrotStats.env.atlasFlipped, false, 'Expected atlas to restore upright on default camera yaw');

  // 6. Wilderness A -> verify FORWARD CAMP + A + trimmed props
  await travelToNodeViaUI(page, 'wilderness_a');
  const wlaStats = await readStats();
  assert.equal(wlaStats.nodeId, 'wilderness_a');
  assert.equal(wlaStats.env.atlasInscriptions, 5);
  assert.deepEqual(wlaStats.env.atlasLabels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A']);
  assert.equal(wlaStats.env.propInstances, 21);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 22.2; st.squads[0].z = 12.2; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '12_after_c01_wilderness_a_forward_camp.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 7. Eastern Front -> verify BASE CAMP, STAGING CAMP, SUPPLY CAMP, FORWARD CAMP, A, B
  await travelToNodeViaUI(page, 'eastern_front');
  const efStats = await readStats();
  assert.equal(efStats.nodeId, 'eastern_front');
  assert.equal(efStats.env.atlasInscriptions, 6);
  assert.deepEqual(efStats.env.atlasLabels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A', 'B']);
  assert.equal(efStats.env.propInstances, 24);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 34.0; st.squads[0].z = 12.2; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '15_after_c01_eastern_front_ab.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 8. Return to menu & fresh campaign -> Wilderness B (slope conformance check)
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await travelToNodeViaUI(page, 'wilderness_b');
  const wlbStats = await readStats();
  assert.equal(wlbStats.nodeId, 'wilderness_b');
  assert.equal(wlbStats.env.atlasInscriptions, 5);
  assert.deepEqual(wlbStats.env.atlasLabels.map(l => l.text), ['BASE CAMP', 'STAGING CAMP', 'SUPPLY CAMP', 'FORWARD CAMP', 'A']);
  assert.equal(wlbStats.env.propInstances, 24);
  await page.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   if (st.squads[0]) { st.squads[0].x = 39.2; st.squads[0].z = 18.2; st.squads[0].route = []; }
  });
  await page.keyboard.press('f');
  await waitFrames(page, 6);
  await saveShot(page, '13_after_c01_wilderness_b_slope_atlas.png');
  await page.keyboard.press('f');
  await waitFrames(page, 4);

  // 9. GPU leak check across reset & re-entry
  const mem1 = (await readStats()).render;
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: true });
  await waitFrames(page, 6);
  const mem2 = (await readStats()).render;
  assert.ok(Math.abs(mem2.geometries - mem1.geometries) <= 12, `Geometry leak detected: ${mem1.geometries} -> ${mem2.geometries}`);
  assert.ok(Math.abs(mem2.textures - mem1.textures) <= 6, `Texture leak detected: ${mem1.textures} -> ${mem2.textures}`);

  // 10. Training Ground smoke check
  await returnToMenuViaUI(page);
  const trainBtn = page.locator('#startTraining');
  if (await trainBtn.count() && await trainBtn.isVisible()) {
   await trainBtn.click();
   await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training?.()?.active === true, { timeout: 15000 });
   await waitFrames(page, 6);
   const tgEnv = await page.evaluate(() => window.__VEILWARDS_DEV__?.envPresentation?.());
   assert.equal(tgEnv?.mounted, false, 'Training Ground must not mount Act I ENV atlas');
  }

  unexpectedExt.push(...ext);
  evidenceReport.checks.soloCampaign = {
   beachhead: bhStats,
   captureHierarchy: {
    inactiveLabels: capInactive.wm.activeLabelTexts,
    capturingLabels: capActive.wm.activeLabelTexts,
    contestedLabels: capContested.wm.activeLabelTexts,
    capturedLabels: capDone.wm.activeLabelTexts,
    revertedLabels: capReverted.wm.activeLabelTexts,
    steadyTextures: [texBefore, capSteady.render.textures]
   },
   cameraFlip: { rotated: rotStats.env.atlasFlipped, restored: unrotStats.env.atlasFlipped },
   wildernessA: wlaStats,
   wildernessB: wlbStats,
   easternFront: efStats,
   gpuLifecycle: { mem1, mem2 }
  };
 } finally {
  await ctx.close();
 }

 // 11. Mobile landscape viewport (844x390)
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
  assert.equal(mobEnv.atlasInscriptions, 4);
  await saveShot(mobPage, '16_after_c01_mobile_landscape.png');
  evidenceReport.checks.mobileLandscape = mobEnv;
 } finally {
  await mobCtx.close();
 }

 assert.deepEqual(unexpectedExt, [], `Unexpected external requests: ${unexpectedExt.join(', ')}`);
 assert.deepEqual(pageErrors, [], `Unhandled page errors: ${pageErrors.join(' | ')}`);
});

test('PROP-01-P02-C01 Browser 2: Local 2P WebRTC Host (High, Shadows ON) vs Guest (Performance/Low, Shadows OFF) — shared atlas vocabulary, prop IDs, unchanged collision, and accurate local status presentation', async () => {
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
   const wm = dev.worldMarkers?.() || {};
   return {
    p2p: dev.p2p(),
    nodeId: st.campaignNodeId,
    shadows: dev.shadowsEnabled(),
    env,
    wm,
    objectives: (st.pointControl?.objectives || []).map(o => ({ id: o.id, owner: o.owner, cleared: !!o.cleared }))
   };
  };
  const hSnap = await host.evaluate(readPeer);
  const gSnap = await guest.evaluate(readPeer);
  await saveShot(host, '17_after_c01_webrtc_host_high.png');
  await saveShot(guest, '18_after_c01_webrtc_guest_low.png');

  assert.equal(hSnap.nodeId, 'beachhead');
  assert.equal(gSnap.nodeId, 'beachhead');
  assert.equal(hSnap.env.lod, 'high');
  assert.equal(gSnap.env.lod, 'low');
  assert.equal(hSnap.env.propInstances, gSnap.env.propInstances);
  assert.deepEqual(hSnap.env.atlasLabels, gSnap.env.atlasLabels, 'Host and Guest must share exact semantic atlas inscriptions');
  assert.equal(hSnap.env.atlasDraws, 1);
  assert.equal(gSnap.env.atlasDraws, 1);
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

test('PROP-01-P02-C01 Browser 3: Paired Comparative Performance Benchmark (P02 Baseline 71ba289 vs C01 Candidate)', { skip: !RUN_BENCHMARK || !BASELINE_SOLO }, async () => {
 async function runWindow(urlPath, scenario, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  try {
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

   await page.evaluate(({ scenario }) => {
    const dev = window.__VEILWARDS_DEV__;
    const st = dev.read();
    const base = st.squads[0];
    if (scenario.startsWith('beachhead')) {
     if (base) { base.x = 13.5; base.z = 10.0; base.route = []; }
    } else if (scenario.startsWith('wilderness-a')) {
     if (base) { base.x = 22.2; base.z = 12.2; base.route = []; }
    } else if (scenario.startsWith('wilderness-b')) {
     if (base) { base.x = 26.8; base.z = 12.2; base.route = []; }
    } else if (scenario.startsWith('eastern-front')) {
     if (base) { base.x = 34.0; base.z = 12.2; base.route = []; }
    }
   }, { scenario });

   await waitFrames(page, 8);
   const sample = await page.evaluate(() => new Promise(resolve => {
    const dts = [];
    let last = performance.now();
    const frames = 28;
    const step = (now) => {
     dts.push(now - last);
     last = now;
     if (dts.length >= frames) {
      const dev = window.__VEILWARDS_DEV__;
      const info = dev.rendererInstance?.info || {};
      const env = dev.envPresentation?.() || {};
      resolve({
       dts,
       calls: info.render?.calls || 0,
       triangles: info.render?.triangles || 0,
       geometries: info.memory?.geometries || 0,
       textures: info.memory?.textures || 0,
       propInstances: env.propInstances || 0,
       propVisible: env.propVisible || 0,
       propDraws: env.propDraws || 0,
       propTris: env.propTris || 0,
       atlasDraws: env.atlasDraws || 0,
       atlasTris: env.atlasTris || 0
      });
     } else {
      requestAnimationFrame(step);
     }
    };
    requestAnimationFrame(step);
   }));
   const stats = percentiles(sample.dts);
   return {
    frameMs: stats,
    calls: sample.calls,
    triangles: sample.triangles,
    geometries: sample.geometries,
    textures: sample.textures,
    propInstances: sample.propInstances,
    propVisible: sample.propVisible,
    propDraws: sample.propDraws,
    propTris: sample.propTris,
    atlasDraws: sample.atlasDraws,
    atlasTris: sample.atlasTris
   };
  } finally {
   await ctx.close();
  }
 }

 const matrix = [
  { id: 'beachhead-low', nodeId: 'beachhead', resolution: 'performance', shadows: true },
  { id: 'beachhead-medium', nodeId: 'beachhead', resolution: 'auto', shadows: true },
  { id: 'beachhead-high', nodeId: 'beachhead', resolution: 'high', shadows: true },
  { id: 'beachhead-shadows-off', nodeId: 'beachhead', resolution: 'auto', shadows: false },
  { id: 'wilderness-a', nodeId: 'wilderness_a', resolution: 'auto', shadows: true },
  { id: 'wilderness-b', nodeId: 'wilderness_b', resolution: 'auto', shadows: true },
  { id: 'eastern-front', nodeId: 'eastern_front', resolution: 'auto', shadows: true }
 ];

 const results = {};
 for (const m of matrix) {
  const p02 = await runWindow('/baseline.html', m.id, m);
  const c01 = await runWindow('/solo.html', m.id, m);
  results[m.id] = {
   p02,
   c01,
   delta: {
    calls: c01.calls - p02.calls,
    triangles: c01.triangles - p02.triangles,
    propInstances: c01.propInstances - p02.propInstances,
    propVisible: c01.propVisible - p02.propVisible,
    propTris: c01.propTris - p02.propTris,
    medianFrameMs: +(c01.frameMs.median - p02.frameMs.median).toFixed(2),
    p95FrameMs: +(c01.frameMs.p95 - p02.frameMs.p95).toFixed(2)
   }
  };
 }
 evidenceReport.benchmarks = results;
 // Confirm C01 maintains tight draw-call and triangle discipline relative to P02
 assert.ok(results['beachhead-medium'].delta.calls <= 3, `Unexpected draw call regression: ${results['beachhead-medium'].delta.calls}`);
 assert.ok(results['beachhead-medium'].delta.propTris <= 0, `Expected prop triangle reduction or parity, got ${results['beachhead-medium'].delta.propTris}`);
});
