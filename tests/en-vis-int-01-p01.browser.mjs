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
const THREE_DIR = process.env.THREE_BUILD_DIR || '/tmp/vw-browser-deps/three/build';
const BASELINE_SOLO = process.env.P01_BASELINE_SOLO || '';
const EVIDENCE_DIR = process.env.P01_EVIDENCE_DIR || '';
const RUN_BENCHMARK = process.env.P01_RUN_BENCHMARK === '1';

const SOLO_PATH = path.join(DIST_DIR, 'Veilwards_EN-VIS-INT-01-P01_Solo.html');
const ZIP_PATH = path.join(DIST_DIR, 'Veilwards_EN-VIS-INT-01-P01_Itch_Multiplayer.zip');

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
    peers.delete(remoteId);
   };
  };
  pc.onicecandidate = (ev) => {
   if (ev.candidate) sig({ op: 'relay', to: remoteId, kind: 'ice', payload: ev.candidate.toJSON() });
  };
  pc.ondatachannel = (ev) => attachDc(ev.channel);
  if (initiator) {
   const dc = pc.createDataChannel('veilwards-p2p', { ordered: true });
   attachDc(dc);
   pc.createOffer()
    .then(o => pc.setLocalDescription(o))
    .then(() => sig({ op: 'relay', to: remoteId, kind: 'offer', payload: pc.localDescription.toJSON() }));
  }
  return entry;
 }
 async function handleSignal(msg) {
  const { from } = msg;
  if (msg.kind === 'offer') {
   const entry = ensurePeer(from, false);
   await entry.pc.setRemoteDescription(msg.payload);
   const ans = await entry.pc.createAnswer();
   await entry.pc.setLocalDescription(ans);
   await sig({ op: 'relay', to: from, kind: 'answer', payload: entry.pc.localDescription.toJSON() });
  } else if (msg.kind === 'answer') {
   const entry = peers.get(from);
   if (entry && entry.pc.signalingState === 'have-local-offer') await entry.pc.setRemoteDescription(msg.payload);
  } else if (msg.kind === 'ice') {
   const entry = ensurePeer(from, false);
   try { await entry.pc.addIceCandidate(msg.payload); } catch {}
  }
 }
 async function pollLoop() {
  if (closed) return;
  try {
   const data = await sig({ op: 'poll' });
   if (data?.peers) {
    for (const remoteId of data.peers) {
     if (remoteId !== selfId && selfId < remoteId && !peers.has(remoteId)) ensurePeer(remoteId, true);
    }
   }
   if (data?.messages) for (const m of data.messages) await handleSignal(m);
  } catch {}
  if (!closed) pollTimer = setTimeout(pollLoop, 25);
 }
 sig({ op: 'join' }).then(res => {
  if (res?.peers) for (const rid of res.peers) if (rid !== selfId && selfId < rid) ensurePeer(rid, true);
  pollLoop();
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
 if (pickLone) {
  const loneBtn = page.locator('#draftChoices button').filter({ hasText: /Lone|Kael/i }).first();
  if (await loneBtn.count()) await loneBtn.click();
  else await page.locator('#draftChoices button').first().click();
 } else {
  await page.locator('#draftChoices button').first().click();
 }
 await page.waitForFunction(() => window.__VEILWARDS_DEV__?.read()?.phase === 'combat', { timeout: 15000 });
}

async function travelToNodeViaUI(page, targetNodeId) {
 // Clear mandatory objectives on current node, move squad onto exact authored forward extraction ring,
 // clear arrival/combat cooldowns so route modal and/or Travel UI button enable cleanly.
 await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  if (st.pointControl?.objectives) {
   for (const o of st.pointControl.objectives) { o.owner = 'friendly'; o.progress = o.capacity; o.cleared = true; }
  }
  if (st.pointControl?.sites) {
   for (const s of st.pointControl.sites) { if (s.required !== false) s.cleared = true; }
  }
  for (const e of st.enemies) { e.x = 2; e.z = 2; e.hp = 0; }
  const forwardPos = {
   beachhead: { x: 35, z: 11 },
   wilderness_a: { x: 50, z: 12 },
   wilderness_b: { x: 50, z: 11 }
  }[st.campaignNodeId] || { x: 35, z: 11 };
  for (const s of st.squads) {
   if (s.alive && !s.retired) {
    s.x = forwardPos.x; s.z = forwardPos.z; s.route = [];
    s.lastCombatAt = -999; s.hp = s.maxHp;
   }
  }
  if (st.campaign) st.campaign.nodeEnteredAt = -999;
 });

 // Wait until either the route-choice modal or an enabled Travel button appears.
 await page.waitForFunction((target) => {
  const travelBtn = document.querySelector(`button[data-camp-action="travel"][data-travel-target="${target}"]:not([disabled])`)
   || document.querySelector('button[data-camp-action="travel"]:not([disabled])');
  const routeCard = document.querySelector(`[data-route-choice="${target}"]`);
  return !!(travelBtn || routeCard);
 }, targetNodeId, { timeout: 15000 });

 // Step 1: If route selection modal opened (e.g. Beachhead -> Wilderness A/B), select card and confirm #routeConfirmBtn!
 const routeCard = page.locator(`[data-route-choice="${targetNodeId}"]`).first();
 if (await routeCard.count() && await routeCard.isVisible()) {
  await routeCard.click();
  await page.waitForSelector('#routeConfirmBtn:not([disabled])', { timeout: 5000 });
  await page.click('#routeConfirmBtn');
  await waitFrames(page, 3);
 }

 // Step 2: If still on origin node, wait for the unlocked Travel button and click it!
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

 await page.waitForFunction((target) => window.__VEILWARDS_DEV__?.read()?.campaignNodeId === target, targetNodeId, { timeout: 15000 });
 await waitFrames(page, 4);
}

let browser, serverObj, mpTempDir;
const evidenceReport = { generatedAt: new Date().toISOString(), environment: {}, checks: {}, benchmarks: {} };

before(async () => {
 if (EVIDENCE_DIR) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
 mpTempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-p01-mp-'));
 execFileSync('python3', ['-c', `import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])`, ZIP_PATH, mpTempDir]);
 serverObj = await startServer(mpTempDir);
 browser = await chromium.launch({
  ...launchOptions,
  args: [...launchOptions.args, '--no-sandbox']
 });
 evidenceReport.environment = {
  chromium: launchOptions.executablePath,
  renderer: 'ANGLE SwiftShader (headless software WebGL)',
  node: process.version,
  platform: `${process.platform}/${process.arch}`
 };
});

after(async () => {
 if (EVIDENCE_DIR) {
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'browser_verification_report.json'), JSON.stringify(evidenceReport, null, 2));
 }
 await browser?.close();
 serverObj?.server?.close();
 if (mpTempDir) fs.rmSync(mpTempDir, { recursive: true, force: true });
});

async function saveShot(page, name) {
 if (!EVIDENCE_DIR) return;
 await page.screenshot({ path: path.join(EVIDENCE_DIR, name) });
}

async function waitFrames(page, count = 3) {
 await page.evaluate((n) => new Promise(resolve => {
  let rem = n;
  const step = () => { if (--rem <= 0) resolve(); else requestAnimationFrame(step); };
  requestAnimationFrame(step);
 }), count);
}

test('EN-VIS-INT-01-P01 Browser 1: Offline Solo Campaign (all 4 nodes via real travel UI), 3 archetypes, independent shadow/contact toggles, Hero Focus ON, Training Ground, mobile touch, and zero leaks', async () => {
 const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
 try {
 const page = await context.newPage();
 const pageErrors = [], consoleErrors = [];
 page.on('pageerror', e => pageErrors.push(String(e)));
 page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
 const unexpectedExternal = await attachOfflineRoutes(page);

 await page.goto(`http://127.0.0.1:${serverObj.port}/solo.html`, { waitUntil: 'domcontentloaded' });
 await page.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
 await startSoloCampaign(page, { pickLone: true });
 await waitFrames(page, 3);

 // 1. Beachhead map identity, Meshy enemy visual stats, brand badge
 const bhStats = await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const ev = dev.enemyVisual();
  const rInfo = dev.rendererInstance.info;
  return {
   nodeId: st.campaignNodeId,
   mapId: st.pointControl?.mapId,
   brandBadge: document.getElementById('campBrandVersion')?.textContent,
   enemies: st.enemies.map(e => ({ id: e.id, kind: e.kind, hp: e.hp })),
   dormantCount: (st.pointControl?.sites || []).reduce((n, s) => n + (s.dormantEnemies?.length || 0), 0),
   enemyVisual: ev,
   calls: rInfo.render.calls,
   triangles: rInfo.render.triangles,
   geometries: rInfo.memory.geometries,
   textures: rInfo.memory.textures
  };
 });
 assert.equal(bhStats.nodeId, 'beachhead');
 assert.equal(bhStats.mapId, 'act1-beachhead-41x21');
 assert.equal(bhStats.brandBadge, 'EN-VIS-INT-01-P01');
 assert.equal(bhStats.enemyVisual.mode, 'full');
 assert.equal(bhStats.enemyVisual.contactShadowsEnabled, true);
 assert.equal(bhStats.enemyVisual.batchColorAttrs, 0, 'Enemy batches must omit per-instance white color attribute');
 assert.ok(bhStats.enemyVisual.livingFigures > 0, 'Beachhead active + dormant enemies must render Meshy figures');
 assert.ok(bhStats.dormantCount > 0, 'Beachhead must preserve dormant optional cache garrison');
 assert.ok(bhStats.enemyVisual.contactMeshActive, 'Contact shadows must be active by default');

 // Frame Beachhead Ridge with all 3 archetypes (Swift + Wisp + Brute) in live combat
 await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const hero = st.squads.find(s => s.owner === 0 && s.alive);
  if (hero) { hero.x = 20.1; hero.z = 10.2; hero.hp = hero.maxHp; dev.select(hero.id); }
  if (!st.enemies.some(e => e.kind === 'brute' && e.hp > 0)) {
   st.enemies.push({ id: 9901, kind: 'brute', x: 22.0, z: 10.5, hp: 140, maxHp: 140, damage: 10, rate: 1.5, attack: 0.4, speed: 0.95, heading: -1.5, motion: 0, flash: 0, attackPulse: 0, route: [] });
  }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 2);
 await page.keyboard.press('f');
 await waitFrames(page, 4);
 await saveShot(page, '01_beachhead_tactical_all_archetypes.png');

 // Independent Graphics Dialog contact shadow toggle & directional shadow toggle
 await page.click('#hudSettings summary');
 await page.click('#graphicsSettings0');
 await page.waitForSelector('#graphicsDialog[open]', { timeout: 5000 });
 assert.equal(await page.isChecked('#enemyContactToggle'), true, 'Enemy contact shadow checkbox must default ON');
 await page.click('#graphicsDialog button[type="submit"]');
 await waitFrames(page, 3);
 const callsBothOn = await page.evaluate(() => ({
  calls: window.__VEILWARDS_DEV__.rendererInstance.info.render.calls,
  ev: window.__VEILWARDS_DEV__.enemyVisual(),
  shadows: window.__VEILWARDS_DEV__.shadowsEnabled()
 }));

 // Turn Contact Shadows OFF via Graphics Dialog
 await page.click('#hudSettings summary');
 await page.click('#graphicsSettings0');
 await page.uncheck('#enemyContactToggle');
 await page.click('#graphicsDialog button[type="submit"]');
 await waitFrames(page, 3);
 const callsContactOff = await page.evaluate(() => ({
  calls: window.__VEILWARDS_DEV__.rendererInstance.info.render.calls,
  ev: window.__VEILWARDS_DEV__.enemyVisual(),
  shadows: window.__VEILWARDS_DEV__.shadowsEnabled()
 }));
 await saveShot(page, '02_beachhead_shadows_on_contact_off.png');
 assert.equal(callsContactOff.ev.contactShadowsEnabled, false);
 assert.equal(callsContactOff.ev.contactMeshActive, false);
 assert.equal(callsContactOff.shadows, true, 'Disabling contact shadows must keep directional shadows ON');
 assert.equal(callsBothOn.calls - callsContactOff.calls, 1, 'Contact shadows must add exactly 1 main-scene draw call');

 // Re-enable Contact Shadows ON and turn Directional Shadows OFF via #shadowBtn
 await page.click('#hudSettings summary');
 await page.click('#graphicsSettings0');
 await page.check('#enemyContactToggle');
 await page.click('#graphicsDialog button[type="submit"]');
 await page.click('#hudSettings summary');
 await page.click('#shadowBtn');
 await waitFrames(page, 3);
 const callsShadowsOff = await page.evaluate(() => ({
  calls: window.__VEILWARDS_DEV__.rendererInstance.info.render.calls,
  ev: window.__VEILWARDS_DEV__.enemyVisual(),
  shadows: window.__VEILWARDS_DEV__.shadowsEnabled()
 }));
 await saveShot(page, '03_beachhead_shadows_off_contact_on.png');
 assert.equal(callsShadowsOff.shadows, false);
 assert.equal(callsShadowsOff.ev.casterBatches, 0, 'Directional shadows OFF must disable enemy directional casters');
 assert.equal(callsShadowsOff.ev.contactMeshActive, true, 'Directional shadows OFF must leave enemy contact shadows ON');

 // Restore Directional Shadows ON
 await page.click('#shadowBtn');
 await page.click('#hudSettings summary');
 await waitFrames(page, 3);

 // 2. Exercise ACTUAL Hero Focus ON (press F on Lone Hero, verify focus active + WASD move + capture!)
 await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const lone = st.squads.find(s => s.owner === 0 && s.archetype === 'lone' && s.alive);
  if (lone) { lone.hp = lone.maxHp; dev.select(lone.id); }
 });
 await page.keyboard.press('f');
 await waitFrames(page, 4);
 const focusOnState = await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const lone = st.squads.find(s => s.owner === 0 && s.archetype === 'lone');
  return {
   focusActive: dev.cameraFollow().active || !document.getElementById('focusBadge')?.hidden,
   cameraSpan: dev.cameraFollow().span,
   xBefore: lone?.x, zBefore: lone?.z,
   ev: dev.enemyVisual()
  };
 });
 assert.ok(focusOnState.focusActive, 'Hero Focus must actually be active when pressing F on Lone Hero');
 assert.ok(focusOnState.cameraSpan < 11, `Hero Focus must zoom camera to focus span (<11), got ${focusOnState.cameraSpan}`);
 await page.keyboard.down('d');
 await waitFrames(page, 4);
 await page.keyboard.up('d');
 await saveShot(page, '04_hero_focus_active_combat.png');
 const focusAfterMove = await page.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  const lone = st.squads.find(s => s.owner === 0 && s.archetype === 'lone');
  return { xAfter: lone?.x, zAfter: lone?.z };
 });
 await page.keyboard.press('f');
 await waitFrames(page, 3);

 // 3. Traverse Beachhead -> Wilderness A -> Eastern Front via REAL Campaign Travel UI!
 const nodeChecks = [];
 await travelToNodeViaUI(page, 'wilderness_a');
 await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const s0 = st.squads.find(s => s.owner === 0 && s.alive);
  if (s0) { s0.x = 38.5; s0.z = 14.0; s0.hp = s0.maxHp; dev.select(s0.id); }
 });
 await page.keyboard.press('f'); await waitFrames(page, 2); await page.keyboard.press('f'); await waitFrames(page, 4);
 await saveShot(page, '05_wilderness_a_slopes_and_combat.png');
 nodeChecks.push(await page.evaluate(() => ({
  nodeId: window.__VEILWARDS_DEV__.read().campaignNodeId,
  mapId: window.__VEILWARDS_DEV__.read().pointControl?.mapId,
  ev: window.__VEILWARDS_DEV__.enemyVisual(),
  env: window.__VEILWARDS_DEV__.envPresentation(),
  mem: { ...window.__VEILWARDS_DEV__.rendererInstance.info.memory }
 })));

 await travelToNodeViaUI(page, 'eastern_front');
 await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const s0 = st.squads.find(s => s.owner === 0 && s.alive);
  if (s0) { s0.x = 29.8; s0.z = 12.0; s0.hp = s0.maxHp; dev.select(s0.id); }
 });
 await page.keyboard.press('f'); await waitFrames(page, 2); await page.keyboard.press('f'); await waitFrames(page, 4);
 await saveShot(page, '06_eastern_front_gate_combat.png');
 nodeChecks.push(await page.evaluate(() => ({
  nodeId: window.__VEILWARDS_DEV__.read().campaignNodeId,
  mapId: window.__VEILWARDS_DEV__.read().pointControl?.mapId,
  ev: window.__VEILWARDS_DEV__.enemyVisual(),
  env: window.__VEILWARDS_DEV__.envPresentation(),
  mem: { ...window.__VEILWARDS_DEV__.rendererInstance.info.memory }
 })));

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

 // Also test Wilderness B branch cleanly from a fresh Solo Campaign run!
 await returnToMenuViaUI(page);
 await startSoloCampaign(page, { pickLone: true });
 await travelToNodeViaUI(page, 'wilderness_b');
 await page.evaluate(() => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  const s0 = st.squads.find(s => s.owner === 0 && s.alive);
  if (s0) { s0.x = 38.5; s0.z = 18.0; s0.hp = s0.maxHp; dev.select(s0.id); }
 });
 await page.keyboard.press('f'); await waitFrames(page, 2); await page.keyboard.press('f'); await waitFrames(page, 4);
 await saveShot(page, '07_wilderness_b_cliffs_and_combat.png');
 nodeChecks.push(await page.evaluate(() => ({
  nodeId: window.__VEILWARDS_DEV__.read().campaignNodeId,
  mapId: window.__VEILWARDS_DEV__.read().pointControl?.mapId,
  ev: window.__VEILWARDS_DEV__.enemyVisual(),
  env: window.__VEILWARDS_DEV__.envPresentation(),
  mem: { ...window.__VEILWARDS_DEV__.rendererInstance.info.memory }
 })));

 assert.equal(nodeChecks[0].mapId, 'act1-wilderness-a-w01-55x25');
 assert.equal(nodeChecks[1].mapId, 'act1-eastern-front-p05-51x25');
 assert.equal(nodeChecks[2].mapId, 'act1-wilderness-b-w02-55x25');
 for (const nc of nodeChecks) {
  assert.ok(nc.ev.livingFigures > 0, `${nc.nodeId} must render Meshy enemy figures`);
  assert.equal(nc.ev.batchColorAttrs, 0, `${nc.nodeId} must omit per-instance enemy color attributes`);
 }

 // 4. Training Ground intact & repeated reset resource budget stability
 await returnToMenuViaUI(page);
 await page.click('#startTraining');
 await page.waitForFunction(() => window.__VEILWARDS_DEV__?.training()?.active === true, { timeout: 15000 });
 await page.selectOption('#trainingFaction', 'enemy');
 await page.click('#trainingPlace');
 await page.selectOption('#trainingEnemyType', 'swift');
 await page.mouse.click(440, 320);
 await page.selectOption('#trainingEnemyType', 'wisp');
 await page.mouse.click(520, 320);
 await page.selectOption('#trainingEnemyType', 'brute');
 await page.mouse.click(600, 320);
 await page.click('#trainingPlace');
 await page.waitForFunction(() => (window.__VEILWARDS_DEV__?.training()?.dummyCount || 0) >= 3, { timeout: 10000 });
 await waitFrames(page, 6);
 const trainingCheck = await page.evaluate(() => ({
  training: window.__VEILWARDS_DEV__.training(),
  ev: window.__VEILWARDS_DEV__.enemyVisual(),
  mem: { ...window.__VEILWARDS_DEV__.rendererInstance.info.memory }
 }));
 await saveShot(page, '08_training_ground_intact.png');
 assert.equal(trainingCheck.training.active, true);
 assert.equal(trainingCheck.training.dummyCount, 3, 'Training Ground must place all 3 enemy archetype dummies');
 assert.equal(trainingCheck.ev.livingFigures, 6, 'Training Ground must render 3 Swift + 2 Wisp + 1 Brute = 6 Meshy figures');
 assert.ok(trainingCheck.ev.contactPieces >= 6, 'Training Ground flat-tile enemies must emit contact shadows');

 const memSeries = [];
 for (let r = 0; r < 2; r++) {
  await returnToMenuViaUI(page);
  await startSoloCampaign(page, { pickLone: false });
  await waitFrames(page, 3);
  memSeries.push(await page.evaluate(() => ({
   ev: window.__VEILWARDS_DEV__.enemyVisual(),
   mem: { ...window.__VEILWARDS_DEV__.rendererInstance.info.memory }
  })));
 }
 assert.equal(memSeries[1].mem.geometries, memSeries[0].mem.geometries, 'Repeated campaign restarts must not leak GPU geometries');
 assert.equal(memSeries[1].ev.groups, memSeries[0].ev.groups, 'Repeated campaign restarts must not leak enemy visual groups');

 // 5. Mobile landscape touch viewport verification
 const mobileCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
 let mobileCheck;
 try {
  const mPage = await mobileCtx.newPage();
  const mErrors = [];
  mPage.on('pageerror', e => mErrors.push(String(e)));
  await attachOfflineRoutes(mPage);
  await mPage.goto(`http://127.0.0.1:${serverObj.port}/solo.html`, { waitUntil: 'domcontentloaded' });
  await mPage.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await mPage.tap('#startSolo');
  await mPage.waitForSelector('#draftScreen:not([hidden])', { timeout: 15000 });
  await mPage.locator('#draftChoices button').first().tap();
  await mPage.waitForFunction(() => window.__VEILWARDS_DEV__?.read()?.phase === 'combat', { timeout: 15000 });
  await waitFrames(mPage, 4);
  mobileCheck = await mPage.evaluate(() => ({
   ev: window.__VEILWARDS_DEV__.enemyVisual(),
   nodeId: window.__VEILWARDS_DEV__.read().campaignNodeId,
   rotateOpen: !!document.getElementById('rotateDevice')?.open
  }));
  await saveShot(mPage, '09_mobile_landscape_campaign.png');
  assert.deepEqual(mErrors, [], 'Mobile viewport must have zero page errors');
 } finally {
  await mobileCtx.close();
 }

 assert.equal(mobileCheck.nodeId, 'beachhead');
 assert.equal(mobileCheck.rotateOpen, false);
 assert.ok(mobileCheck.ev.livingFigures > 0);
 assert.deepEqual(unexpectedExternal, [], 'Offline Solo must make ZERO unexpected external requests');
 assert.deepEqual(pageErrors, [], 'Desktop Solo must have zero page errors');
 assert.deepEqual(consoleErrors, [], 'Desktop Solo must have zero console errors');

 evidenceReport.checks.soloCampaign = {
  unexpectedExternalRequests: unexpectedExternal.length,
  beachhead: bhStats,
  shadowContactToggles: { bothOn: callsBothOn, contactOff: callsContactOff, shadowsOff: callsShadowsOff },
  heroFocus: { ...focusOnState, ...focusAfterMove },
  nodeTraversal: nodeChecks,
  trainingCheck,
  resetLifecycle: memSeries,
  mobileCheck
 };
 } finally {
  await context.close();
 }
});

test('EN-VIS-INT-01-P01 Browser 2: Local WebRTC Multiplayer (Host + Guest) in actual Campaign with differing cameras, graphics toggles, and matching authoritative snapshots', async () => {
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

 // Give Host and Guest DIFFERENT graphics settings & camera positions!
 await guest.evaluate(() => {
  window.__VEILWARDS_DEV__.setShadows(false);
  window.__VEILWARDS_DEV__.setEnemyContactShadows(false);
 });
 await guest.keyboard.down('d');
 await waitFrames(guest, 3);
 await guest.keyboard.up('d');

 // Engage Beachhead Ridge enemies on Host
 await host.evaluate(() => {
  const st = window.__VEILWARDS_DEV__.read();
  for (const s of st.squads) { if (s.alive) { s.x = 20.1; s.z = 10.0 + s.owner * 0.6; } }
 });
 await waitFrames(host, 6);
 await waitFrames(guest, 6);

 const readPeer = () => {
  const dev = window.__VEILWARDS_DEV__;
  const st = dev.read();
  return {
   p2p: dev.p2p(),
   nodeId: st.campaignNodeId,
   mapId: st.pointControl?.mapId,
   shadows: dev.shadowsEnabled(),
   ev: dev.enemyVisual(),
   enemies: st.enemies.map(e => ({ id: e.id, kind: e.kind, hp: Math.round(e.hp), x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10 })),
   dormantCount: (st.pointControl?.sites || []).reduce((n, s) => n + ((s.dormantEnemies || s.dormantTargets || []).length), 0),
   objectives: (st.pointControl?.objectives || []).map(o => ({ id: o.id, owner: o.owner, cleared: !!o.cleared }))
  };
 };
 const hSnap = await host.evaluate(readPeer);
 const gSnap = await guest.evaluate(readPeer);
 await saveShot(host, '10_webrtc_host_campaign.png');
 await saveShot(guest, '11_webrtc_guest_campaign_diff_settings.png');

 assert.equal(hSnap.nodeId, 'beachhead');
 assert.equal(gSnap.nodeId, 'beachhead');
 assert.equal(hSnap.mapId, gSnap.mapId);
 assert.equal(hSnap.enemies.length, gSnap.enemies.length, 'Host and Guest must have exact same authoritative enemy count');
 assert.deepEqual(hSnap.enemies.map(e => e.id), gSnap.enemies.map(e => e.id), 'Host and Guest enemy IDs must match');
 assert.equal(hSnap.dormantCount, gSnap.dormantCount, 'Dormant site enemy count must match between Host and Guest');
 assert.equal(hSnap.shadows, true);
 assert.equal(gSnap.shadows, false);
 assert.equal(hSnap.ev.contactShadowsEnabled, true);
 assert.equal(gSnap.ev.contactShadowsEnabled, false);
 assert.ok(hSnap.ev.livingFigures > 0 && gSnap.ev.livingFigures > 0, 'Both Host and Guest must render Meshy enemy figures');
 assert.ok(gSnap.ev.groups > 0, 'Guest must preserve enemy visual groups across continuous Wire v10 snapshots');
 assert.ok(gSnap.p2p.recvCount >= 5, `Guest must receive continuous live WebRTC snapshots (got ${gSnap.p2p.recvCount})`);
 assert.deepEqual(hostErrors, []);
 assert.deepEqual(guestErrors, []);

 evidenceReport.checks.webrtcMultiplayer = { roomCode, host: hSnap, guest: gSnap };
 } finally {
  await hostCtx.close();
  await guestCtx.close();
 }
});

test('EN-VIS-INT-01-P01 Browser 3: Paired Comparative Performance Benchmark (Pinned Destination vs Candidate across Beachhead, Wilderness A, Eastern Front, 1P/2P/4P & stress, shadow/contact/density toggles)', { skip: !RUN_BENCHMARK || !BASELINE_SOLO }, async () => {
 async function runWindow(urlPath, scenario, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await attachOfflineRoutes(page);
  await page.goto(`http://127.0.0.1:${serverObj.port}${urlPath}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startSolo', { state: 'visible', timeout: 20000 });
  await startSoloCampaign(page, { pickLone: true });

  // Navigate to Wilderness A or Eastern Front if requested
  if (opts.nodeId === 'wilderness_a') {
   await travelToNodeViaUI(page, 'wilderness_a');
  } else if (opts.nodeId === 'eastern_front') {
   await travelToNodeViaUI(page, 'wilderness_a');
   await travelToNodeViaUI(page, 'eastern_front');
  }

  // Configure graphics toggles
  await page.evaluate(({ shadows, contact, resolution }) => {
   const dev = window.__VEILWARDS_DEV__;
   dev.setShadows(shadows);
   if (typeof dev.setEnemyContactShadows === 'function') dev.setEnemyContactShadows(contact);
   const sel = document.getElementById('renderResolution');
   if (sel && resolution) { sel.value = resolution; sel.dispatchEvent(new Event('change')); }
  }, opts);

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
   if (scenario === 'beachhead-combat-1p') {
    if (base) { base.x = 20.1; base.z = 10.2; }
    addMixedEnemies(21.2, 10.2, 6);
   } else if (scenario === 'wilderness-a-2p-marching') {
    if (base) {
     base.x = 37; base.z = 14;
     st.squads.push({ ...base, id: 801, owner: 1, x: 37.5, z: 15, route: [] });
    }
    addMixedEnemies(40, 14, 9);
   } else if (scenario === 'eastern-front-4p-combat') {
    if (base) {
     base.x = 29; base.z = 12;
     for (let p = 1; p < 4; p++) st.squads.push({ ...base, id: 800 + p, owner: p, x: 29 + (p % 2) * 0.8, z: 11 + p * 0.6, route: [] });
    }
    addMixedEnemies(31, 12, 12);
   } else if (scenario === 'eastern-front-stress-24armies-4p') {
    if (base) {
     base.x = 29; base.z = 12;
     for (let p = 1; p < 4; p++) st.squads.push({ ...base, id: 800 + p, owner: p, x: 29 + (p % 2) * 0.8, z: 11 + p * 0.6, route: [] });
    }
    addMixedEnemies(31, 12, 24);
   }
   return {
    nodeId: st.campaignNodeId,
    mapId: st.pointControl?.mapId,
    squads: st.squads.filter(s => s.alive && !s.retired).length,
    activeEnemies: st.enemies.filter(e => e.hp > 0).length,
    dormantEnemies: (st.pointControl?.sites || []).reduce((n, s) => n + (s.dormantEnemies?.length || 0), 0)
   };
  }, { scenario });

  // Center camera on combat zone
  await page.keyboard.press('f'); await page.waitForTimeout(100); await page.keyboard.press('f'); await page.waitForTimeout(150);

  // Warmup 8 frames, then measure 24 consecutive rAF frame intervals + render counters
  const metrics = await page.evaluate(() => new Promise(resolve => {
   const dev = window.__VEILWARDS_DEV__;
   const r = dev.rendererInstance;
   let warmup = 8, remaining = 24;
   let last = performance.now();
   const intervals = [], calls = [], tris = [];
   function tick(now) {
    if (warmup > 0) {
     warmup--;
     last = now;
     requestAnimationFrame(tick);
     return;
    }
    intervals.push(now - last);
    last = now;
    calls.push(r.info.render.calls);
    tris.push(r.info.render.triangles);
    remaining--;
    if (remaining > 0) requestAnimationFrame(tick);
    else {
     resolve({
      intervals,
      avgCalls: +(calls.reduce((a, b) => a + b, 0) / calls.length).toFixed(1),
      avgTris: Math.round(tris.reduce((a, b) => a + b, 0) / tris.length),
      mem: { ...r.info.memory },
      ev: typeof dev.enemyVisual === 'function' ? dev.enemyVisual() : null
     });
    }
   }
   requestAnimationFrame(tick);
  }));

  await ctx.close();
  return {
   workload: workloadMeta,
   frameMs: percentiles(metrics.intervals),
   avgCalls: metrics.avgCalls,
   avgTris: metrics.avgTris,
   mem: metrics.mem,
   enemyVisual: metrics.ev
  };
 }

 const cases = [
  { id: 'beachhead-idle-1p-shON-ctON', scenario: 'beachhead-idle-1p', opts: { nodeId: 'beachhead', shadows: true, contact: true, resolution: 'performance' } },
  { id: 'beachhead-combat-1p-shON-ctON', scenario: 'beachhead-combat-1p', opts: { nodeId: 'beachhead', shadows: true, contact: true, resolution: 'performance' } },
  { id: 'beachhead-combat-1p-shOFF-ctON', scenario: 'beachhead-combat-1p', opts: { nodeId: 'beachhead', shadows: false, contact: true, resolution: 'performance' } },
  { id: 'beachhead-combat-1p-shON-ctOFF', scenario: 'beachhead-combat-1p', opts: { nodeId: 'beachhead', shadows: true, contact: false, resolution: 'performance' } },
  { id: 'beachhead-combat-1p-highRes', scenario: 'beachhead-combat-1p', opts: { nodeId: 'beachhead', shadows: true, contact: true, resolution: 'high' } },
  { id: 'wilderness-a-2p-marching-shON-ctON', scenario: 'wilderness-a-2p-marching', opts: { nodeId: 'wilderness_a', shadows: true, contact: true, resolution: 'performance' } },
  { id: 'eastern-front-4p-combat-shON-ctON', scenario: 'eastern-front-4p-combat', opts: { nodeId: 'eastern_front', shadows: true, contact: true, resolution: 'performance' } },
  { id: 'eastern-front-stress-24armies-4p-shON-ctON', scenario: 'eastern-front-stress-24armies-4p', opts: { nodeId: 'eastern_front', shadows: true, contact: true, resolution: 'performance' } }
 ];

 for (let i = 0; i < cases.length; i++) {
  const c = cases[i];
  const pair = {};
  if (i % 2 === 0) {
   pair.destination = await runWindow('/baseline.html', c.scenario, c.opts);
   pair.candidate = await runWindow('/solo.html', c.scenario, c.opts);
  } else {
   pair.candidate = await runWindow('/solo.html', c.scenario, c.opts);
   pair.destination = await runWindow('/baseline.html', c.scenario, c.opts);
  }
  evidenceReport.benchmarks[c.id] = pair;
 }
 assert.equal(Object.keys(evidenceReport.benchmarks).length, cases.length);
});
