import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, fixtureBoot, launchOptions } from './silhouette-fixture.mjs';

const three = process.env.THREE_BUILD_DIR || dirname(createRequire(import.meta.url).resolve('three'));
const dist = new URL('../dist/', import.meta.url).pathname;
const screenshotDir = process.env.CAM_ROUTE_SCREENSHOT_DIR || '';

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
   sig({ op: 'leave' });
   for (const [, entry] of peers) { try { entry.pc.close(); } catch {} }
   peers.clear();
  }
 };
}
`;

const routeProbeJs = `
 window.__routeProbe = {
  getState: () => ({
   time: state.time,
   paused: state.paused,
   ended: state.ended,
   phase: state.phase,
   campaignNodeId: state.campaignNodeId
  }),
  getNet: () => ({ mode: net.mode, slot: net.slot, room: net.room, members: net.members.length }),
  getCampaign: () => act1Campaign ? {
   active: act1Campaign.active,
   activeNodeId: act1Campaign.activeNodeId,
   unlockedNodes: [...act1Campaign.unlockedNodes],
   visitedNodes: [...(act1Campaign.visitedNodes || [])],
   completedNodes: [...act1Campaign.completedNodes],
   excludedNodes: [...(act1Campaign.excludedNodes || [])],
   committedRoutes: act1Campaign.committedRoutes,
   routeSelection: act1Campaign.routeSelection ? JSON.parse(JSON.stringify(act1Campaign.routeSelection)) : null,
   progression0: campaignProgressionFor(0),
   nodeContextCount: act1Campaign.nodeContexts.size,
   routePaused: isCampaignRouteSelectionPaused()
  } : null,
  completeBeachheadRidge: () => {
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
   syncHUD(); render();
   if (net.mode === 'host') sendSnapshot();
  },
  openThreeChoicePreview: () => {
   const baseBh = JSON.parse(JSON.stringify(ACT1_NODE_SPECS.beachhead));
   const baseWla = JSON.parse(JSON.stringify(ACT1_NODE_SPECS.wilderness_a));
   const g = {
    order: ['beachhead', 'wilderness_a', 'wilderness_c', 'wilderness_b', 'eastern_front'],
    nodes: {
     beachhead: {
      ...baseBh,
      outgoingRoutes: [
       { nodeId: 'wilderness_a', slot: 'left', directionLabel: 'LEFT' },
       { nodeId: 'wilderness_c', slot: 'center', directionLabel: 'CENTER' },
       { nodeId: 'wilderness_b', slot: 'right', directionLabel: 'RIGHT' },
      ]
     },
     wilderness_c: {
      ...baseWla,
      nodeId: 'wilderness_c',
      name: 'Wilderness C',
      subtitle: 'Central Pass · HP / MSPD',
      graphPos: { col: 1, row: 1 },
      lootPreview: {
       summary: 'HP / MSPD',
       categories: ['Defensive', 'Mobility'],
       items: [{ label: '+1 HP', stat: 'hp', delta: 1 }, { label: '+0.1 MSPD', stat: 'speed', delta: 0.1 }]
      }
     }
    }
   };
   startAct1Campaign({ players: [0, 1], graphOverride: g });
   openCampaignRouteSelection('beachhead', campaignNodeSpec('beachhead').outgoingRoutes);
   renderCampaignRouteSelection();
  },
  openTwoPlayerMobileVoteDemo: () => {
   startAct1Campaign({ players: [0, 1] });
   openCampaignRouteSelection('beachhead', ACT1_NODE_SPECS.beachhead.outgoingRoutes);
   submitCampaignRouteVote(1, 'wilderness_b', act1Campaign.routeSelection.sessionId);
   renderCampaignRouteSelection();
  },
  setDeterministicTieRng: (revealSec = null) => {
   if (act1Campaign) act1Campaign.routeRng = () => 0.72;
   if (revealSec && act1Campaign?.routeSelection) act1Campaign.routeSelection.tieRevealDurationSec = revealSec;
  }
 };
`;

let server, baseUrl, hostBrowser, guestBrowser;
const signalRooms = new Map();

function readBody(req) {
 return new Promise((resolve) => {
  let raw = '';
  req.on('data', chunk => { raw += chunk; });
  req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); } });
 });
}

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
  .replace(endFooter, `${routeProbeJs}\n${boot}\n})();`);
 const patchedIndex = indexHtml
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/three.module.js');

 server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname;
  if (path === '/signal' && req.method === 'POST') {
   const msg = await readBody(req);
   if (!signalRooms.has(msg.room)) signalRooms.set(msg.room, new Map());
   const rm = signalRooms.get(msg.room);
   if (msg.op === 'join') {
    const peers = [...rm.keys()].filter(id => id !== msg.from);
    if (!rm.has(msg.from)) rm.set(msg.from, []);
    for (const pid of peers) rm.get(pid).push({ from: msg.from, kind: 'peer-present' });
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, peers }));
   }
   if (msg.op === 'relay') {
    const q = rm.get(msg.to);
    if (q) q.push({ from: msg.from, kind: msg.kind, payload: msg.payload });
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
   }
   if (msg.op === 'poll') {
    const q = rm.get(msg.from) || [];
    const events = q.splice(0, q.length);
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ events }));
   }
   if (msg.op === 'leave') {
    rm.delete(msg.from);
    for (const [, q] of rm) q.push({ from: msg.from, kind: 'peer-left' });
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
   }
  }
  if (path === '/' || path === '/index.html' || path === '/solo' || path === '/mp') {
   res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
   return res.end(patchedIndex);
  }
  if (path === '/game3d.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
   return res.end(patchedEngine);
  }
  if (path === '/p2p_transport.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
   return res.end(localWebRtcTransportJs);
  }
  if (path === '/three/three.module.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   return res.end(threeJs);
  }
  if (path === '/three/three.core.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   return res.end(threeCoreJs);
  }
  if (path === '/favicon.ico') { res.writeHead(204); return res.end(); }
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

test('CAM-ROUTE-01 browser (Desktop Solo): normal menu launch, non-pausing map & Escape, 2-choice & 3-choice card layout, commit/exclude visualization, zero console errors', async () => {
 const page = await hostBrowser.newPage({ viewport: { width: 1280, height: 720 } });
 const errors = [];
 page.on('pageerror', e => errors.push(String(e)));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

 try {
  await page.goto(`${baseUrl}/solo`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startAct1Campaign', { state: 'visible' });
  await page.click('#startAct1Campaign');
  await page.waitForSelector('#campaignPanel', { state: 'visible' });
  await page.waitForSelector('#campMapBtn', { state: 'visible' });

  // 1) Voluntary expedition map does NOT pause simulation & closes cleanly with Escape (repeated toggle leak check)
  const tBeforeMap = await page.evaluate(() => window.__routeProbe.getState().time);
  await page.click('#campMapBtn');
  await page.waitForSelector('#expeditionMapOverlay:not([hidden])', { state: 'visible' });
  await page.waitForTimeout(350);
  const mapState = await page.evaluate(() => ({
   time: window.__routeProbe.getState().time,
   paused: window.__routeProbe.getState().paused,
   svgCount: document.querySelectorAll('#expeditionMapOverlay svg.expeditionMapSvg').length,
   nodeLabels: [...document.querySelectorAll('#expeditionMapOverlay svg text')].map(el => el.textContent)
  }));
  assert.ok(mapState.time > tBeforeMap + 0.1, 'voluntary expedition map never pauses battlefield simulation');
  assert.equal(mapState.paused, false);
  assert.equal(mapState.svgCount, 1);
  assert.ok(mapState.nodeLabels.some(t => t.includes('Wilderness A')));
  assert.ok(mapState.nodeLabels.some(t => t.includes('Wilderness B')));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('expeditionMapOverlay')?.hidden === true, null, { timeout: 5000 });
  for (let i = 0; i < 6; i++) {
   await page.click('#campMapBtn');
   await page.keyboard.press('Escape');
  }
  assert.equal(await page.evaluate(() => document.getElementById('expeditionMapOverlay').hidden), true);

  // 2) Complete Beachhead -> Route Selection modal opens automatically with 2 cards + miniature SVG map
  await page.evaluate(() => window.__routeProbe.completeBeachheadRidge());
  await page.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible' });
  const layout2 = await page.evaluate(() => {
   const modal = document.querySelector('#routeSelectionOverlay .routeModal').getBoundingClientRect();
   const cards = [...document.querySelectorAll('#routeSelectionOverlay .routeCard')].map(el => ({
    id: el.dataset.routeChoice,
    text: el.textContent.trim(),
    rect: el.getBoundingClientRect()
   }));
   const mapRect = document.querySelector('#routeSelectionOverlay .routeMapSection').getBoundingClientRect();
   return {
    vw: window.innerWidth, vh: window.innerHeight,
    modal: { top: modal.top, bottom: modal.bottom, left: modal.left, right: modal.right },
    cards: cards.map(c => ({ id: c.id, text: c.text, left: c.rect.left, right: c.rect.right, top: c.rect.top, bottom: c.rect.bottom })),
    mapRect: { top: mapRect.top, bottom: mapRect.bottom },
    routePaused: window.__routeProbe.getCampaign().routePaused
   };
  });
  assert.equal(layout2.routePaused, true, 'route-selection pause active');
  assert.equal(layout2.cards.length, 2);
  assert.equal(layout2.cards[0].id, 'wilderness_a');
  assert.equal(layout2.cards[1].id, 'wilderness_b');
  assert.match(layout2.cards[0].text, /LEFT/);
  assert.match(layout2.cards[0].text, /\+1 ATK/);
  assert.match(layout2.cards[0].text, /\+1 HP/);
  assert.match(layout2.cards[1].text, /RIGHT/);
  assert.match(layout2.cards[1].text, /\+1 ATK/);
  assert.match(layout2.cards[1].text, /\+0\.1 MSPD/);
  assert.ok(layout2.cards[0].right <= layout2.cards[1].left + 2, '2 cards sit side-by-side without overlap');
  assert.ok(layout2.cards[0].bottom <= layout2.mapRect.top + 2, 'miniature map sits cleanly below cards');
  assert.ok(layout2.modal.top >= 0 && layout2.modal.bottom <= layout2.vh + 2, 'route modal fits cleanly inside 1280x720 desktop viewport');

  // 3) C02-05: Click LEFT — Wilderness A selects viewer-local draft ONLY (no commit yet); Confirm commits immediately!
  assert.equal(await page.isDisabled('#routeConfirmBtn'), true, 'C02-05: Confirm disabled before draft selection');
  await page.click('[data-route-choice="wilderness_a"]');
  assert.equal(await page.isVisible('#routeSelectionOverlay'), true, 'C02-05: Solo card click selects draft without committing');
  assert.equal(await page.isDisabled('#routeConfirmBtn'), false, 'C02-05: Confirm enabled once draft is selected');
  await page.click('#routeConfirmBtn');
  await page.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true, null, { timeout: 5000 });
  const afterSoloCommit = await page.evaluate(() => window.__routeProbe.getCampaign());
  assert.equal(afterSoloCommit.activeNodeId, 'beachhead', 'still on Beachhead after commit');
  assert.deepEqual(afterSoloCommit.progression0, { atk: 0, hp: 0, speed: 0 }, 'zero free stats granted on route commit');
  assert.ok(afterSoloCommit.unlockedNodes.includes('wilderness_a'));
  assert.ok(afterSoloCommit.excludedNodes.includes('wilderness_b'));

  // Open voluntary map to verify committed Wilderness A and permanently excluded Wilderness B
  await page.click('#campMapBtn');
  await page.waitForSelector('#expeditionMapOverlay:not([hidden])', { state: 'visible' });
  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'cam_route_desktop_map_committed.png') });
  }
  const mapTextAfter = await page.evaluate(() => document.getElementById('expeditionMapOverlay').textContent);
  assert.match(mapTextAfter, /Excluded/i);
  await page.keyboard.press('Escape');

  // 4) Verify 3-choice layout (LEFT / CENTER / RIGHT) fits cleanly on Desktop without overflow or overlap
  await page.evaluate(() => window.__routeProbe.openThreeChoicePreview());
  await page.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible' });
  const layout3 = await page.evaluate(() => {
   const cards = [...document.querySelectorAll('#routeSelectionOverlay .routeCard')].map(el => ({
    id: el.dataset.routeChoice,
    text: el.textContent.trim(),
    rect: el.getBoundingClientRect()
   }));
   return {
    hasCols3: document.querySelector('#routeSelectionOverlay .routeCardsGrid')?.classList.contains('cols-3'),
    cards: cards.map(c => ({ id: c.id, text: c.text, left: c.rect.left, right: c.rect.right })),
    vw: window.innerWidth
   };
  });
  assert.equal(layout3.hasCols3, true);
  assert.equal(layout3.cards.length, 3);
  assert.match(layout3.cards[1].text, /CENTER/);
  assert.ok(layout3.cards[0].right <= layout3.cards[1].left + 2 && layout3.cards[1].right <= layout3.cards[2].left + 2, '3 route cards render cleanly side-by-side');
  assert.ok(layout3.cards[2].right <= layout3.vw, '3 cards fit inside desktop viewport');

  assert.deepEqual(errors, [], 'zero console/page errors during Desktop Solo route selection');
 } finally {
  await page.close();
 }
});

test('CAM-ROUTE-01 browser (Real WebRTC Co-op): live Host+Guest route voting, active countdown, tie-reveal banner, identical committed outcome & screenshots', async () => {
 const hostPage = await hostBrowser.newPage({ viewport: { width: 1280, height: 720 } });
 const guestPage = await guestBrowser.newPage({ viewport: { width: 800, height: 450 } });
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
   hostPage.waitForFunction(() => !!window.__routeProbe, null, { timeout: 30000 }),
   guestPage.waitForFunction(() => !!window.__routeProbe, null, { timeout: 30000 })
  ]);
  await hostPage.click('#startMultiplayer');
  await hostPage.fill('#playerName', 'HostCmdr');
  await hostPage.click('#hostRoom');
  await hostPage.waitForFunction(() => window.__routeProbe.getNet().mode === 'host', null, { timeout: 10000 });
  const roomCode = await hostPage.evaluate(() => window.__routeProbe.getNet().room);

  await guestPage.click('#startMultiplayer');
  await guestPage.fill('#playerName', 'GuestCmdr');
  await guestPage.fill('#roomCode', roomCode);
  await guestPage.click('#joinRoom');
  await guestPage.waitForFunction(() => window.__routeProbe.getNet().mode === 'guest', null, { timeout: 15000 });
  await hostPage.waitForFunction(() => window.__routeProbe.getNet().members === 2, null, { timeout: 15000 });

  await hostPage.click('#beginOnlineCampaign');
  await Promise.all([
   hostPage.waitForSelector('#campaignPanel', { state: 'visible', timeout: 15000 }),
   guestPage.waitForSelector('#campaignPanel', { state: 'visible', timeout: 15000 })
  ]);

  // Complete Beachhead ridge & set deterministic tie RNG (0.72 -> wilderness_b)
  await hostPage.evaluate((revSec) => {
   window.__routeProbe.completeBeachheadRidge();
   window.__routeProbe.setDeterministicTieRng(revSec);
  }, screenshotDir ? 8.0 : 4.5);
  await Promise.all([
   hostPage.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 10000 }),
   guestPage.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 10000 })
  ]);

  // Verify NO countdown has started before first confirmed vote!
  const preVoteCountdown = await hostPage.textContent('#routeCountdownPill');
  assert.match(preVoteCountdown, /Awaiting first/i);

  // C02-05: Host selects draft ONLY -> countdown MUST NOT start yet!
  await hostPage.click('[data-route-choice="wilderness_a"]');
  assert.match(await hostPage.textContent('#routeCountdownPill'), /Awaiting first/i, 'C02-05: unconfirmed draft must not start countdown');
  // Host clicks Confirm -> starts 30s countdown and syncs voter indicator to Guest!
  await hostPage.click('#routeConfirmBtn');
  await Promise.all([
   hostPage.waitForFunction(() => /remaining/i.test(document.getElementById('routeCountdownPill')?.textContent || ''), null, { timeout: 10000 }),
   guestPage.waitForFunction(() => /remaining/i.test(document.getElementById('routeCountdownPill')?.textContent || ''), null, { timeout: 10000 })
  ]);
  if (screenshotDir) {
   await hostPage.screenshot({ path: join(screenshotDir, 'cam_route_desktop_voting.png') });
  }

  // Guest clicks RIGHT — Wilderness B (draft), then Confirm -> 1-1 tie -> authoritative tie-reveal on BOTH!
  const waitTieBoth = Promise.all([
   hostPage.waitForFunction(() => /The party is divided/i.test(document.getElementById('routeSelectionOverlay')?.textContent || ''), null, { timeout: 10000 }),
   guestPage.waitForFunction(() => /The party is divided/i.test(document.getElementById('routeSelectionOverlay')?.textContent || ''), null, { timeout: 10000 })
  ]);
  await guestPage.click('[data-route-choice="wilderness_b"]');
  await guestPage.click('#routeConfirmBtn');
  await waitTieBoth;
  const [hostTie, guestTie] = await Promise.all([
   hostPage.evaluate(() => window.__routeProbe.getCampaign().routeSelection),
   guestPage.evaluate(() => window.__routeProbe.getCampaign().routeSelection)
  ]);
  assert.equal(hostTie.phase, 'tie-reveal');
  assert.equal(hostTie.winningNodeId, 'wilderness_b');
  assert.equal(guestTie.winningNodeId, 'wilderness_b', 'Guest sees identical authoritative tie winner');
  if (screenshotDir) {
   await hostPage.screenshot({ path: join(screenshotDir, 'cam_route_desktop_tie.png') });
  }

  // Wait for tie-reveal to conclude and resume gameplay identically on BOTH!
  await Promise.all([
   hostPage.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true && window.__routeProbe.getCampaign()?.unlockedNodes.includes('wilderness_b'), null, { timeout: 18000 }),
   guestPage.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true && window.__routeProbe.getCampaign()?.unlockedNodes.includes('wilderness_b'), null, { timeout: 18000 })
  ]);
  const [hostFinal, guestFinal] = await Promise.all([
   hostPage.evaluate(() => window.__routeProbe.getCampaign()),
   guestPage.evaluate(() => window.__routeProbe.getCampaign())
  ]);
  assert.equal(hostFinal.committedRoutes.beachhead.chosenNodeId, 'wilderness_b');
  assert.equal(guestFinal.committedRoutes.beachhead.chosenNodeId, 'wilderness_b');
  assert.ok(hostFinal.excludedNodes.includes('wilderness_a'));
  assert.ok(guestFinal.excludedNodes.includes('wilderness_a'));
  assert.equal(hostFinal.routePaused, false);
  assert.equal(guestFinal.routePaused, false);

  assert.deepEqual(hostErrors, [], 'zero Host errors during WebRTC co-op voting');
  assert.deepEqual(guestErrors, [], 'zero Guest errors during WebRTC co-op voting');
 } finally {
  await hostPage.close();
  await guestPage.close();
 }
});

test('CAM-ROUTE-01 browser (Mobile Touch Landscape 844x390): responsive cards, active countdown, miniature map, touch tap & screenshot', async () => {
 const ctx = await hostBrowser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
 const page = await ctx.newPage();
 const errors = [];
 page.on('pageerror', e => errors.push(String(e)));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

 try {
  await page.goto(`${baseUrl}/solo`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#startAct1Campaign', { state: 'visible' });
  await page.tap('#startAct1Campaign');
  await page.waitForSelector('#campaignPanel', { state: 'visible' });

  // Open 2-player mobile route selection demo (active countdown + voter chip + 2 cards + miniature map)
  await page.evaluate(() => window.__routeProbe.openTwoPlayerMobileVoteDemo());
  await page.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible' });
  const mobLayout = await page.evaluate(() => {
   const modal = document.querySelector('#routeSelectionOverlay .routeModal');
   const cards = [...document.querySelectorAll('#routeSelectionOverlay .routeCard')].map(el => el.getBoundingClientRect());
   const svg = document.querySelector('#routeSelectionOverlay svg.expeditionMapSvg')?.getBoundingClientRect();
   return {
    vw: window.innerWidth,
    vh: window.innerHeight,
    scrollW: document.documentElement.scrollWidth,
    modalScrollW: modal.scrollWidth,
    modalClientW: modal.clientWidth,
    cards: cards.map(r => ({ left: r.left, right: r.right, width: r.width, height: r.height })),
    svgOk: !!svg && svg.width > 200 && svg.height > 70
   };
  });
  assert.ok(mobLayout.scrollW <= mobLayout.vw + 2, `mobile viewport has zero horizontal overflow (${mobLayout.scrollW} <= ${mobLayout.vw})`);
  assert.equal(mobLayout.cards.length, 2);
  assert.ok(mobLayout.cards.every(c => c.height >= 44 && c.right <= mobLayout.vw + 2), 'mobile route cards have readable touch targets inside viewport');
  assert.equal(mobLayout.svgOk, true, 'mobile miniature map renders visibly');

  if (screenshotDir) {
   await page.screenshot({ path: join(screenshotDir, 'cam_route_mobile_voting.png') });
  }

  // Tap Wilderness B (draft), then tap Confirm (agreeing with P2 -> immediate commit!)
  await page.tap('[data-route-choice="wilderness_b"]');
  assert.equal(await page.isVisible('#routeSelectionOverlay'), true, 'C02-05: mobile tap selects draft without committing');
  await page.tap('#routeConfirmBtn');
  await page.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true, null, { timeout: 5000 });
  const mobDone = await page.evaluate(() => window.__routeProbe.getCampaign());
  assert.equal(mobDone.committedRoutes.beachhead.chosenNodeId, 'wilderness_b');
  assert.equal(mobDone.routePaused, false);

  // Open voluntary map via touch tap & close via button
  await page.tap('#campMapBtn');
  await page.waitForSelector('#expeditionMapOverlay:not([hidden])', { state: 'visible' });
  await page.tap('#expeditionMapCloseBtn');
  await page.waitForFunction(() => document.getElementById('expeditionMapOverlay')?.hidden === true, null, { timeout: 5000 });

  assert.deepEqual(errors, [], 'zero errors on Mobile touch layout');
 } finally {
  await ctx.close();
 }
});
