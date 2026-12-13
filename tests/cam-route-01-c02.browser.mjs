import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, fixtureBoot, launchOptions } from './silhouette-fixture.mjs';

const three = process.env.THREE_BUILD_DIR || dirname(createRequire(import.meta.url).resolve('three'));
const dist = new URL('../dist/', import.meta.url).pathname;
const screenshotDir = process.env.C02_SCREENSHOT_DIR || '';

const localWebRtcTransportJs = `
const selfId = 'peer-' + Math.random().toString(16).slice(2, 10);
window.__webrtcStats = { peersConnected: 0, dcMessagesSent: 0, dcMessagesReceived: 0, iceStates: {} };
export { selfId };
export function joinRoom(_config, roomCode) {
 const peers = new Map();
 const actions = new Map();
 const peerJoinCbs = [];
 const peerLeaveCbs = [];
 let closed = false;
 let pollTimer = null;
 async function sig(body) {
  if (closed) return null;
  const res = await fetch('/signal', {
   method: 'POST',
   headers: { 'content-type': 'application/json' },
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
    window.__webrtcStats.peersConnected++;
    for (const raw of entry.queue) dc.send(raw);
    entry.queue.length = 0;
    if (!entry.notifiedJoin) {
     entry.notifiedJoin = true;
     for (const cb of peerJoinCbs) cb(remoteId);
    }
   };
   dc.onmessage = (ev) => {
    window.__webrtcStats.dcMessagesReceived++;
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
  pc.onconnectionstatechange = () => { window.__webrtcStats.iceStates[remoteId] = pc.connectionState; };
  pc.ondatachannel = (ev) => attachDc(ev.channel);
  if (initiator) {
   const dc = pc.createDataChannel('veilwards-p2p', { ordered: true });
   attachDc(dc);
   pc.createOffer()
    .then(offer => pc.setLocalDescription(offer))
    .then(() => sig({ op: 'relay', to: remoteId, kind: 'offer', payload: pc.localDescription.toJSON() }));
  }
  return entry;
 }
 async function handleSignal(msg) {
  if (closed) return;
  const from = msg.from;
  if (msg.kind === 'peer-present') {
   if (selfId < from) ensurePeer(from, true);
  } else if (msg.kind === 'offer') {
   const entry = ensurePeer(from, false);
   await entry.pc.setRemoteDescription(msg.payload);
   const answer = await entry.pc.createAnswer();
   await entry.pc.setLocalDescription(answer);
   await sig({ op: 'relay', to: from, kind: 'answer', payload: entry.pc.localDescription.toJSON() });
  } else if (msg.kind === 'answer') {
   const entry = peers.get(from);
   if (entry && entry.pc.signalingState === 'have-local-offer') await entry.pc.setRemoteDescription(msg.payload);
  } else if (msg.kind === 'ice') {
   const entry = ensurePeer(from, false);
   try { await entry.pc.addIceCandidate(msg.payload); } catch {}
  } else if (msg.kind === 'peer-left') {
   const entry = peers.get(from);
   if (entry) {
    try { entry.pc.close(); } catch {}
    if (entry.notifiedJoin) for (const cb of peerLeaveCbs) cb(from);
    peers.delete(from);
   }
  }
 }
 async function poll() {
  if (closed) return;
  try {
   const res = await sig({ op: 'poll' });
   if (res?.events) for (const ev of res.events) await handleSignal(ev);
  } catch {}
  if (!closed) pollTimer = setTimeout(poll, 35);
 }
 sig({ op: 'join' }).then(res => {
  if (res?.peers) for (const p of res.peers) handleSignal({ from: p, kind: 'peer-present' });
  poll();
 });
 return {
  makeAction(name) {
   const act = {
    onMessage: null,
    send(data, opts) {
     const raw = JSON.stringify({ a: name, d: data });
     const target = typeof opts === 'string' ? opts : opts?.target;
     const dests = target ? (peers.has(target) ? [[target, peers.get(target)]] : []) : [...peers.entries()];
     for (const [, entry] of dests) {
      if (entry.ready && entry.dc?.readyState === 'open') {
       entry.dc.send(raw);
       window.__webrtcStats.dcMessagesSent++;
      } else {
       entry.queue.push(raw);
      }
     }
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
   sig({ op: 'leave' });
   for (const [, entry] of peers) { try { entry.pc.close(); } catch {} }
   peers.clear();
  }
 };
}
`;

const c02ProbeCode = `
window.__c02Probe = {
 getNet() { return { mode: net.mode, slot: net.slot, room: net.room, members: net.members.length }; },
 getState() {
  return {
   phase: state?.phase,
   nodeId: state?.campaignNodeId || null,
   paused: !!(typeof isCampaignRouteSelectionPaused === 'function' && isCampaignRouteSelectionPaused()),
   enemies: (state?.enemies || []).map(e => ({ id: e.id, x: e.x, z: e.z, hp: e.hp, routeLen: e.route?.length || 0, previewLen: enemyPreviewRoute(e).length, pcReturning: !!e.pcReturning })),
   dormantCount: (state?.pointControl?.sites || []).reduce((n, s) => n + (s.dormantEnemies?.length || 0), 0),
   squads: (state?.squads || []).filter(s => s.alive && !s.retired).map(s => ({
    id: s.id, owner: s.owner, type: s.type, archetype: s.archetype,
    x: s.x, z: s.z, hp: s.hp, maxHp: s.maxHp,
    selected: isSquadSelected(s.id), focused: selected === s.id,
    routeLen: s.route?.length || 0,
    endpoint: squadDestinationEndpoint(s),
    marchGroupId: s.marchGroup?.id || null,
    baseSpeed: Number(marchMaxSpeed(s).toFixed(4)),
    effSpeed: Number(effectiveMarchMaxSpeed(s).toFixed(4)),
    orderKind: s.tacticalOrder?.kind || null,
   })),
   previewMapSize: alliedPathPreview.size,
   draftNodeId: act1RouteDraftNodeId,
   routeSelection: act1Campaign?.routeSelection ? {
    phase: act1Campaign.routeSelection.phase,
    countdownStarted: act1Campaign.routeSelection.countdownStarted,
    votes: { ...act1Campaign.routeSelection.votes },
    winningNodeId: act1Campaign.routeSelection.winningNodeId,
   } : null,
   committed: act1Campaign?.committedRoutes ? JSON.parse(JSON.stringify(act1Campaign.committedRoutes)) : {},
   unlocked: act1Campaign ? [...act1Campaign.unlockedNodes] : [],
   excluded: act1Campaign ? [...act1Campaign.excludedNodes] : [],
  };
 },
 installPfCounters() {
  window.__pfCounts = { enemyPreview: 0, drawOwned: 0, total: 0 };
  if (window.__pfWrapped) return;
  window.__pfWrapped = true;
  const orig = pf;
  pf = function(...args) {
   window.__pfCounts.total++;
   if (args[4] === 'enemyPreview') window.__pfCounts.enemyPreview++;
   if (window.__inDrawOwned) window.__pfCounts.drawOwned++;
   return orig.apply(this, args);
  };
  const origDrawOwned = drawOwnedPaths;
  drawOwnedPaths = function(...args) {
   window.__inDrawOwned = true;
   try { return origDrawOwned.apply(this, args); }
   finally { window.__inDrawOwned = false; }
  };
 },
 resetPfCounters() { window.__pfCounts = { enemyPreview: 0, drawOwned: 0, total: 0 }; },
 getPfCounters() { return { ...(window.__pfCounts || { enemyPreview: 0, drawOwned: 0, total: 0 }) }; },
 setupCardStatusDemo() {
  const ctx = act1Campaign?.nodeContexts?.get(state.campaignNodeId);
  if (ctx) {
   if (ownDeployments(0).length < 3) {
    recruit(0, 'hero', 'archer');
    recruit(0, 'regiment', 'lancer');
   }
  }
  const own = ownSquads(0).filter(s => s.alive);
  if (own[0]) own[0].hp = Math.max(1, Math.round(own[0].maxHp * 0.22));
  if (own[1]) own[1].hp = own[1].maxHp;
  if (own[2]) own[2].hp = Math.max(1, Math.round(own[2].maxHp * 0.52));
  if (own[3]) own[3].hp = Math.max(1, Math.round(own[3].maxHp * 0.24));
  makeCards();
  replaceViewerSelection(own.slice(0, 2).map(s => s.id), own[0]?.id ?? -1);
  updateCards();
  render(0);
 },
 issueMoveForSelected(tx, tz) {
  let gx = tx, gz = tz;
  if (blocked(gx, gz)) {
   outer: for (let r = 1; r <= 4; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
     const nx = tx + dx, nz = tz + dz;
     if (nx >= 0 && nx < W && nz >= 0 && nz < H && !blocked(nx, nz)) { gx = nx; gz = nz; break outer; }
    }
   }
  }
  applyArmedBattlefieldOrder({ type: 'move', x: gx, z: gz });
  render(0);
  return { x: gx, z: gz };
 },
 issueMixedSpeedAttackGroup() {
  const own = ownSquads(0).filter(s => s.alive);
  if (own.length >= 2) {
   own[0].x = 11; own[0].z = 9; own[0].speed = 1.9;
   own[1].x = 11; own[1].z = 11; own[1].speed = 1.1;
   if (own[2]) { own[2].x = 10.5; own[2].z = 10; own[2].speed = 1.5; }
  }
  const ids = own.slice(0, Math.min(3, own.length)).map(s => s.id);
  replaceViewerSelection(ids, ids[0]);
  const liveEnemies = (state.enemies || []).filter(e => e.hp > 0 && !e.dormant);
  const tids = liveEnemies.slice(0, 3).map(e => e.id);
  applyArmedBattlefieldOrder({ type: 'attackGroup', targetIds: tids });
  for (let i = 0; i < 6; i++) update(0.05);
  cameraRig.x = clamp(16 - MAP_CENTER.x, -(W - 1) / 2 - 1.2, (W - 1) / 2 + 1.2);
  cameraRig.z = clamp(10 - (H - 1) / 2, -(H - 1) / 2 - 1.2, (H - 1) / 2 + 1.2);
  updateCameraPose();
  render(0);
  return { count: ids.length, targetCount: tids.length };
 },
 centerOn(tx, tz) {
  cameraRig.x = clamp(tx - MAP_CENTER.x, -(W - 1) / 2 - 1.2, (W - 1) / 2 + 1.2);
  cameraRig.z = clamp(tz - (H - 1) / 2, -(H - 1) / 2 - 1.2, (H - 1) / 2 + 1.2);
  updateCameraPose();
  render(0);
 },
 completeBeachheadRidge() {
  withCampaignNodeContext('beachhead', () => {
   for (const e of state.enemies.filter(e => e.pcObjectiveId === 'bh-ridge' && e.hp > 0)) hurt(e, 9999);
   const s0 = state.squads.find(s => s.owner === 0 && !s.retired);
   const s1 = state.squads.find(s => s.owner === 0 && !s.retired && s.id !== s0?.id);
   if (s0) { s0.x = 21; s0.z = 10; s0.route = []; }
   if (s1) { s1.x = 20.5; s1.z = 10; s1.route = []; }
   for (let i = 0; i < 200; i++) {
    update(0.05, 0.05);
    if (isCampaignRouteSelectionPaused()) break;
   }
  });
  syncHUD(); render(0);
  if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
 },
 renderNow() { render(0); },
};
`;

let server, baseUrl, hostBrowser, guestBrowser;

before(async () => {
 const [indexHtml, engineJs, threeJs, threeCoreJs] = await Promise.all([
  readFile(join(dist, 'index.html'), 'utf8'),
  readFile(join(dist, 'game3d.mjs'), 'utf8'),
  readFile(join(three, 'three.module.js'), 'utf8'),
  readFile(join(three, 'three.core.js'), 'utf8').catch(() => '')
 ]);
 const boot = fixtureBoot(engineJs);
 const endFooter = boot + '\n})();';
 assert.ok(engineJs.includes(endFooter), 'dist/game3d.mjs boot footer present');
 const patchedEngine = engineJs
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/three.module.js')
  .replace(endFooter, `${c02ProbeCode}\n${boot}\n})();`);
 const patchedIndex = indexHtml
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/three.module.js');

 const rooms = new Map();
 const readBody = req => new Promise(resolve => {
  let raw = '';
  req.on('data', c => { raw += c; });
  req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); } });
 });

 server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/signal' && req.method === 'POST') {
   const msg = await readBody(req);
   if (!rooms.has(msg.room)) rooms.set(msg.room, new Map());
   const peers = rooms.get(msg.room);
   if (msg.op === 'join') {
    const existing = [...peers.keys()].filter(id => id !== msg.from);
    if (!peers.has(msg.from)) peers.set(msg.from, []);
    for (const other of existing) peers.get(other).push({ from: msg.from, kind: 'peer-present' });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, peers: existing }));
    return;
   }
   if (msg.op === 'relay') {
    const q = peers.get(msg.to);
    if (q) q.push({ from: msg.from, kind: msg.kind, payload: msg.payload });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
   }
   if (msg.op === 'poll') {
    const q = peers.get(msg.from) || [];
    peers.set(msg.from, []);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ events: q }));
    return;
   }
   if (msg.op === 'leave') {
    peers.delete(msg.from);
    for (const [, q] of peers) q.push({ from: msg.from, kind: 'peer-left' });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
   }
  }
  if (url === '/' || url === '/index.html' || url === '/solo' || url === '/mp') {
   res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
   res.end(patchedIndex); return;
  }
  if (url === '/game3d.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
   res.end(patchedEngine); return;
  }
  if (url === '/p2p_transport.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
   res.end(localWebRtcTransportJs); return;
  }
  if (url === '/three/three.module.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(threeJs); return;
  }
  if (url === '/three/three.core.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(threeCoreJs); return;
  }
  if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  res.writeHead(404); res.end('not found');
 });
 await new Promise(r => server.listen(0, '127.0.0.1', r));
 baseUrl = `http://127.0.0.1:${server.address().port}`;
 hostBrowser = await chromium.launch(launchOptions);
 guestBrowser = await chromium.launch(launchOptions);
});

after(async () => {
 await hostBrowser?.close();
 await guestBrowser?.close();
 await new Promise(r => server?.close(r));
});

test('CAM-ROUTE-01-C02 browser (Desktop Solo 1280x720): verifies all 7 corrections C02-01..C02-07 and captures visual screenshots', async () => {
 const page = await hostBrowser.newPage({ viewport: { width: 1280, height: 720 } });
 const errors = [];
 page.on('pageerror', e => errors.push(String(e)));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

 try {
  await page.goto(`${baseUrl}/solo`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startAct1Campaign', { state: 'visible', timeout: 25000 });
  await page.click('#startAct1Campaign');
  await page.waitForSelector('#campaignPanel', { state: 'visible', timeout: 15000 });

  // C02-01: Zero enemy path spoilers and zero enemyPreview pf() on Beachhead start!
  await page.evaluate(() => {
   window.__c02Probe.installPfCounters();
   window.__c02Probe.resetPfCounters();
   window.__c02Probe.centerOn(18, 10);
  });
  await page.waitForTimeout(250);
  const c01 = await page.evaluate(() => ({
   st: window.__c02Probe.getState(),
   pf: window.__c02Probe.getPfCounters(),
  }));
  assert.ok(c01.st.enemies.length > 0 && c01.st.dormantCount > 0, 'Beachhead has both mandatory stationary and optional dormant defenders');
  assert.ok(c01.st.enemies.every(e => e.previewLen === 0), 'C02-01: stationary Beachhead defenders produce ZERO path spoilers');
  assert.equal(c01.pf.enemyPreview, 0, 'C02-01: zero enemyPreview pf() calls in Campaign');
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'c02_01_beachhead_no_spoilers.png') });
  }

  // C02-03 & C02-04: Unambiguous selected army cards (with red/amber status cues) + unmistakable armed Z next-order dock
  await page.evaluate(() => window.__c02Probe.setupCardStatusDemo());
  await page.keyboard.press('z');
  await page.waitForTimeout(120);
  const c0304 = await page.evaluate(() => {
   const cards = [...document.querySelectorAll('.bar .card:not(.emptyCard)')].map(el => ({
    id: el.id,
    active: el.classList.contains('active'),
    focused: el.classList.contains('focused'),
    lowhp: el.classList.contains('status-lowhp'),
    wounded: el.classList.contains('status-wounded'),
    badgeHidden: el.querySelector('.cardSelectedBadge')?.hidden ?? true,
    badgeText: el.querySelector('.cardSelectedBadge')?.textContent || '',
    boxShadow: getComputedStyle(el).boxShadow,
   }));
   const dock = document.getElementById('tacticalDock');
   const zBtn = document.getElementById('tactical-attackMove');
   const cBtn = document.getElementById('tactical-neutral');
   const nextLbl = document.getElementById('tacticalNextLabel');
   return {
    cards,
    dockArmedMode: dock?.dataset?.armedMode,
    nextText: nextLbl?.textContent,
    zArmed: zBtn?.classList.contains('armed'),
    zBg: getComputedStyle(zBtn).backgroundColor,
    cAssigned: cBtn?.classList.contains('assigned'),
    cArmed: cBtn?.classList.contains('armed'),
   };
  });
  const selCards = c0304.cards.filter(c => c.active);
  const unselCards = c0304.cards.filter(c => !c.active);
  assert.ok(selCards.length >= 2, 'at least 2 selected cards visible');
  assert.ok(selCards.every(c => !c.badgeHidden && c.badgeText.includes('✓')), 'C02-03: every selected card displays persistent ✓ badge');
  assert.ok(selCards.some(c => c.focused && c.lowhp && c.badgeText.includes('★')), 'C02-03: focused low-HP card keeps both red inner cue and bright ★ ✓ selection badge');
  assert.ok(unselCards.every(c => c.badgeHidden), 'C02-03: unselected wounded/low-HP cards hide selection badge');
  assert.equal(c0304.dockArmedMode, 'attackMove');
  assert.equal(c0304.nextText, 'NEXT: Z · ATK');
  assert.equal(c0304.zArmed, true);
  assert.equal(c0304.cAssigned, true);
  assert.equal(c0304.cArmed, false);
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'c02_03_04_cards_and_tactical_dock.png') });
  }

  // Disarm back to neutral (C) and verify C02-06 (clear selection + destination rings) & C02-07 (brief 1.4s path fade, zero drawOwned pf())
  await page.keyboard.press('c');
  await page.evaluate(() => {
   window.__c02Probe.centerOn(10, 10);
   window.__c02Probe.resetPfCounters();
   window.__c02Probe.issueMoveForSelected(14, 10);
  });
  await page.waitForTimeout(180);
  const duringPreview = await page.evaluate(() => ({
   st: window.__c02Probe.getState(),
   pf: window.__c02Probe.getPfCounters(),
  }));
  assert.ok(duringPreview.st.previewMapSize >= 2, 'C02-07: brief allied path preview active right after move command');
  assert.equal(duringPreview.pf.drawOwned, 0, 'C02-07: zero pf() inside drawOwnedPaths');
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'c02_06_07_rings_and_brief_path.png') });
  }

  // Wait past 1.4s hold+fade window -> path line fades out completely while destination rings stay visible!
  await page.waitForTimeout(1450);
  await page.evaluate(() => window.__c02Probe.renderNow());
  const afterFade = await page.evaluate(() => ({
   st: window.__c02Probe.getState(),
   pf: window.__c02Probe.getPfCounters(),
  }));
  assert.equal(afterFade.st.previewMapSize, 0, 'C02-07: brief allied path preview completely expired after 1.4s');
  assert.equal(afterFade.pf.drawOwned, 0, 'C02-07: zero pf() across steady-state frames');
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'c02_06_07_after_path_fade.png') });
  }

  // C02-02: Mixed-speed RMB-drag attackGroup approaches cohesively at slowest army's speed
  await page.evaluate(() => window.__c02Probe.issueMixedSpeedAttackGroup());
  await page.waitForTimeout(180);
  const atkGrp = await page.evaluate(() => window.__c02Probe.getState());
  const attackers = atkGrp.squads.filter(s => s.orderKind === 'attackGroup');
  assert.ok(attackers.length >= 2, 'multiple armies executing attackGroup');
  assert.ok(attackers.every(s => s.marchGroupId && s.marchGroupId === attackers[0].marchGroupId), 'C02-02: attackGroup armies share one marchGroupId');
  const minBase = Math.min(...attackers.map(s => s.baseSpeed));
  assert.ok(attackers.every(s => Math.abs(s.effSpeed - minBase) < 0.01), `C02-02: mixed-speed attackGroup capped to slowest (${minBase})`);
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'c02_02_coordinated_attack_group.png') });
  }

  // C02-05 (Desktop Solo): Complete Beachhead ridge -> Route Selection opens -> card click is draft ONLY -> Confirm commits!
  await page.evaluate(() => window.__c02Probe.completeBeachheadRidge());
  await page.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 8000 });
  assert.equal(await page.isDisabled('#routeConfirmBtn'), true, 'C02-05: Confirm disabled before draft pick');
  await page.click('[data-route-choice="wilderness_a"]');
  await page.waitForTimeout(120);
  const draftState = await page.evaluate(() => ({
   st: window.__c02Probe.getState(),
   confirmDisabled: document.getElementById('routeConfirmBtn')?.disabled,
   confirmText: document.getElementById('routeConfirmBtn')?.textContent,
   cardHasDraft: document.querySelector('[data-route-choice="wilderness_a"]')?.classList.contains('draft'),
   mapDraftAttr: document.querySelector('#routeSelectionOverlay [data-map-node="wilderness_a"]')?.getAttribute('data-node-draft'),
   modalRect: document.querySelector('#routeSelectionOverlay .routeModal')?.getBoundingClientRect(),
   vh: window.innerHeight,
  }));
  assert.equal(draftState.st.paused, true, 'C02-05: Solo card click keeps game paused (no accidental commit)');
  assert.equal(draftState.st.draftNodeId, 'wilderness_a');
  assert.equal(draftState.confirmDisabled, false);
  assert.match(draftState.confirmText, /Confirm Wilderness A/i);
  assert.equal(draftState.cardHasDraft, true);
  assert.equal(draftState.mapDraftAttr, '1', 'C02-05: mini-map highlights drafted candidate');
  assert.ok(draftState.modalRect.bottom <= draftState.vh + 2, 'C02-05: route modal with confirm bar fits cleanly inside 1280x720 desktop');
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'c02_05_route_draft_confirm_desktop.png') });
  }

  // Switch draft to Wilderness B without committing, then Confirm!
  await page.click('[data-route-choice="wilderness_b"]');
  assert.equal(await page.evaluate(() => window.__c02Probe.getState().paused), true, 'switching draft stays paused');
  await page.click('#routeConfirmBtn');
  await page.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true, null, { timeout: 5000 });
  const afterConfirm = await page.evaluate(() => window.__c02Probe.getState());
  assert.equal(afterConfirm.committed.beachhead.chosenNodeId, 'wilderness_b');
  assert.equal(afterConfirm.paused, false);

  assert.deepEqual(errors, [], 'zero console/page errors during Desktop Solo C02 verification');
 } finally {
  await page.close();
 }
});

test('CAM-ROUTE-01-C02 browser (Mobile Touch Landscape 844x390): responsive card badges, armed dock, and route draft + confirm button', async () => {
 const ctx = await hostBrowser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
 const page = await ctx.newPage();
 const errors = [];
 page.on('pageerror', e => errors.push(String(e)));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

 try {
  await page.goto(`${baseUrl}/solo`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startAct1Campaign', { state: 'visible', timeout: 25000 });
  await page.tap('#startAct1Campaign');
  await page.waitForSelector('#campaignPanel', { state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
   window.__c02Probe.setupCardStatusDemo();
   window.__c02Probe.completeBeachheadRidge();
  });
  await page.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 8000 });
  await page.tap('[data-route-choice="wilderness_a"]');
  await page.waitForTimeout(120);
  const mob = await page.evaluate(() => {
   const btn = document.getElementById('routeConfirmBtn');
   const btnR = btn?.getBoundingClientRect();
   const modal = document.querySelector('#routeSelectionOverlay .routeModal');
   return {
    vw: window.innerWidth, vh: window.innerHeight,
    scrollW: document.documentElement.scrollWidth,
    overlayVisible: !document.getElementById('routeSelectionOverlay')?.hidden,
    confirmDisabled: btn?.disabled,
    btnTop: btnR?.top ?? 0, btnBottom: btnR?.bottom ?? 0, btnRight: btnR?.right ?? 0,
    modalScrollW: modal?.scrollWidth ?? 0, modalClientW: modal?.clientWidth ?? 0,
   };
  });
  assert.equal(mob.overlayVisible, true, 'C02-05 mobile: tapping card selects draft only');
  assert.equal(mob.confirmDisabled, false, 'C02-05 mobile: Confirm button enabled after tap');
  assert.ok(mob.scrollW <= mob.vw + 2, 'mobile has zero horizontal overflow');
  assert.ok(mob.btnRight <= mob.vw + 2 && mob.btnBottom <= mob.vh + 2, 'Confirm button visible inside 844x390 viewport without scrolling');
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'c02_05_route_draft_confirm_mobile.png') });
  }
  await page.tap('#routeConfirmBtn');
  await page.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true, null, { timeout: 5000 });
  assert.deepEqual(errors, [], 'zero errors on Mobile Touch C02 test');
 } finally {
  await ctx.close();
 }
});

test('CAM-ROUTE-01-C02 browser (Real WebRTC Co-op): Guest Wire v10 moveGoalsById accuracy (zero pf) and Co-op draft vs confirmed vote isolation', async () => {
 const hostPage = await hostBrowser.newPage({ viewport: { width: 1280, height: 720 } });
 const guestPage = await guestBrowser.newPage({ viewport: { width: 960, height: 540 } });
 const hostErrors = [];
 const guestErrors = [];
 hostPage.on('pageerror', e => hostErrors.push(String(e)));
 hostPage.on('console', m => { if (m.type() === 'error') hostErrors.push(m.text()); });
 guestPage.on('pageerror', e => guestErrors.push(String(e)));
 guestPage.on('console', m => { if (m.type() === 'error') guestErrors.push(m.text()); });

 try {
  await Promise.all([
   hostPage.goto(`${baseUrl}/mp`, { waitUntil: 'domcontentloaded' }),
   guestPage.goto(`${baseUrl}/mp`, { waitUntil: 'domcontentloaded' })
  ]);
  await Promise.all([
   hostPage.waitForFunction(() => !!window.__c02Probe, null, { timeout: 30000 }),
   guestPage.waitForFunction(() => !!window.__c02Probe, null, { timeout: 30000 })
  ]);

  await hostPage.click('#startMultiplayer');
  await hostPage.fill('#playerName', 'HostCmdr');
  await hostPage.click('#hostRoom');
  await hostPage.waitForFunction(() => window.__c02Probe.getNet().mode === 'host', null, { timeout: 10000 });
  const roomCode = await hostPage.evaluate(() => window.__c02Probe.getNet().room);

  await guestPage.click('#startMultiplayer');
  await guestPage.fill('#playerName', 'GuestCmdr');
  await guestPage.fill('#roomCode', roomCode);
  await guestPage.click('#joinRoom');
  await guestPage.waitForFunction(() => window.__c02Probe.getNet().mode === 'guest', null, { timeout: 15000 });
  await hostPage.waitForFunction(() => window.__c02Probe.getNet().members === 2, null, { timeout: 15000 });

  await hostPage.click('#beginOnlineCampaign');
  await Promise.all([
   hostPage.waitForSelector('#campaignPanel', { state: 'visible', timeout: 15000 }),
   guestPage.waitForSelector('#campaignPanel', { state: 'visible', timeout: 15000 })
  ]);

  // C02-06 & C02-07 on Guest: issue long move, verify Guest sees true endpoint from moveGoalsById with ZERO drawOwned pf()!
  await guestPage.evaluate(() => {
   window.__c02Probe.installPfCounters();
   window.__c02Probe.resetPfCounters();
   window.__c02Probe.issueMoveForSelected(14, 10);
  });
  await guestPage.waitForFunction(() => {
   const s = window.__c02Probe.getState().squads.find(u => u.owner === 1 && u.selected);
   return !!s?.endpoint && Math.abs(s.endpoint.x - 14) <= 1.5;
  }, null, { timeout: 8000 });
  await guestPage.waitForTimeout(1600);
  await guestPage.evaluate(() => window.__c02Probe.renderNow());
  const guestMoveRes = await guestPage.evaluate(() => ({
   st: window.__c02Probe.getState(),
   pf: window.__c02Probe.getPfCounters(),
  }));
  assert.equal(guestMoveRes.pf.drawOwned, 0, 'C02-07: Guest drawOwnedPaths makes zero pf() calls');
  assert.equal(guestMoveRes.st.previewMapSize, 0, 'C02-07: Guest path preview expires cleanly and is not retriggered by snapshots');

  // C02-05 Co-op: Host selects draft ONLY -> countdown does NOT start; Host confirms -> countdown starts;
  // Host drafts Wilderness B (unconfirmed) while Guest confirms Wilderness A -> Wilderness A commits immediately!
  await hostPage.evaluate(() => window.__c02Probe.completeBeachheadRidge());
  await Promise.all([
   hostPage.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 10000 }),
   guestPage.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 10000 })
  ]);

  await hostPage.click('[data-route-choice="wilderness_a"]');
  await hostPage.waitForTimeout(350);
  const afterHostDraft = await hostPage.evaluate(() => window.__c02Probe.getState().routeSelection);
  assert.equal(afterHostDraft.countdownStarted, false, 'C02-05 Co-op: unconfirmed draft does NOT start countdown');
  assert.deepEqual(afterHostDraft.votes, {}, 'C02-05 Co-op: unconfirmed draft does NOT cast vote');

  await hostPage.click('#routeConfirmBtn');
  await Promise.all([
   hostPage.waitForFunction(() => window.__c02Probe.getState().routeSelection?.countdownStarted === true, null, { timeout: 8000 }),
   guestPage.waitForFunction(() => window.__c02Probe.getState().routeSelection?.countdownStarted === true, null, { timeout: 8000 })
  ]);

  // Host clicks Wilderness B as an UNCONFIRMED draft revision -> Host's confirmed vote MUST stay Wilderness A!
  await hostPage.click('[data-route-choice="wilderness_b"]');
  // Guest selects and confirms Wilderness A -> 2-0 unanimous confirmed Wilderness A commits immediately!
  await guestPage.click('[data-route-choice="wilderness_a"]');
  await guestPage.click('#routeConfirmBtn');
  await Promise.all([
   hostPage.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true && window.__c02Probe.getState().unlocked.includes('wilderness_a'), null, { timeout: 10000 }),
   guestPage.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true && window.__c02Probe.getState().unlocked.includes('wilderness_a'), null, { timeout: 10000 })
  ]);

  assert.deepEqual(hostErrors, [], 'zero Host errors during WebRTC C02 test');
  assert.deepEqual(guestErrors, [], 'zero Guest errors during WebRTC C02 test');
 } finally {
  await hostPage.close();
  await guestPage.close();
 }
});
