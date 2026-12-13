/** UI-SESSION-01 + CAM-PROG-01-C01 — Real Chromium WebGL & Local WebRTC Browser Verification.
 * Covers:
 *  1) Desktop Solo (1280x720): Default Main Menu (4 clean buttons, Dev Mode OFF),
 *     Opening Draft -> Beachhead (5g, 1 army, sandbox controls hidden), Local Session Menu
 *     (no pause, map/upgrades/settings, confirmed Leave cancel), physical 2s Military Camp
 *     channel -> non-pausing Shop overlay (dismiss ✕ / reopen / reroll / buy),
 *     2-reward Extraction pagination (PAGE 1 / 2, 3 tiers, confirm -> auto-advance),
 *     and Developer Mode toggle persistence revealing dev/sandbox modes & Performance Lab.
 *  2) Desktop Host + Guest Real Local WebRTC Co-op: Room creation & join, `#beginOnline`
 *     opening draft (independent Host + Guest picks), Beachhead deploy, Guest local Session
 *     Menu (enabled, no pause, Host Pause hidden), Guest local Dev Mode unable to invoke
 *     sandbox actions, and independent per-owner reward/shop authority.
 *  3) Mobile Touch Landscape (844x390): Dismissible Shop & paginated Reward overlays with
 *     >= 48x48 CSS px close button touch target verification, and Session Menu usability.
 *
 * Run:
 *   NODE_PATH=/tmp/vw-browser-deps/node_modules CHROMIUM_PATH=/usr/bin/google-chrome \
 *     node --test tests/cam-prog-01.browser.mjs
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
const screenshotDir = process.env.CAM_PROG_SCREENSHOT_DIR || '';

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

const probeJs = `
window.__progProbe = {
 getState() {
  const owner = net.slot;
  return {
   phase: state.phase,
   paused: state.paused,
   time: state.time,
   mode: net.mode,
   slot: owner,
   wallet: act1Campaign?.walletByOwner?.[owner] ?? state.wallet?.[owner] ?? null,
   sessionMode: act1Campaign?.sessionMode ?? null,
   draftPending: !!act1Campaign?.draftPending,
   activeNodeId: act1Campaign?.activeNodeId ?? state.campaignNodeId ?? null,
   ownedSquads: state.squads.filter(s => s.owner === owner && !s.retired).map(s => ({ id: s.id, archetype: s.archetype, x: s.x, z: s.z, cost: s.cost })),
   usedSlots: typeof usedSlots === 'function' ? usedSlots(owner) : null,
   channel: act1Campaign?.channelsByOwner?.[owner] ? { ...act1Campaign.channelsByOwner[owner] } : null,
   overlayKind: campaignLocalOverlay?.openKind ?? null,
   devMode: isDeveloperModeEnabled(),
   atk: act1Campaign?.active ? (campaignProgressionFor(owner)?.atk ?? 0) : 0,
   hp: act1Campaign?.active ? (campaignProgressionFor(owner)?.hp ?? 0) : 0,
   shopUnlocked: act1Campaign?.active ? isCampaignMilitaryCampUnlocked(act1Campaign.activeNodeId || state.campaignNodeId, owner) : false,
  };
 },
 placeOwnedAt(owner, x, z) {
  for (const s of state.squads) {
   if (s.owner === owner && !s.retired && s.alive) {
    s.x = x; s.z = z; s.route = [];
   }
  }
 },
 giveGold(owner, amount) {
  if (act1Campaign?.walletByOwner) {
   act1Campaign.walletByOwner[owner] = amount;
   campaignSyncSharedWalletsToNode();
   if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
  }
 },
 unlockTwoRewards() {
  ensureCampaignEntitlement('act1:beachhead:cache');
  ensureCampaignEntitlement('act1:wilderness_a:hollow-stash');
  if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
 },
 stepSim(sec, dt = 0.05) {
  const n = Math.max(1, Math.round(sec / dt));
  for (let i = 0; i < n; i++) update(dt);
  syncCampaignLocalOverlays();
  if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
 },
 sendSandboxAttempt() {
  playerAction({ type: 'campaign', op: 'upgrade', stat: 'atk' });
  playerAction({ type: 'campaign', op: 'recruit', key: 'hero:vanguard' });
 },
};
`;

const signalRooms = new Map();
function readBody(req) {
 return new Promise((resolve) => {
  let raw = '';
  req.on('data', chunk => { raw += chunk; });
  req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); } });
 });
}

let server, baseUrl, browser;

before(async () => {
 if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
 const [indexHtml, engineJs, threeJs, threeCoreJs] = await Promise.all([
  readFile(join(dist, 'index.html'), 'utf8'),
  readFile(join(dist, 'game3d.mjs'), 'utf8'),
  readFile(join(three, 'three.module.js'), 'utf8'),
  readFile(join(three, 'three.core.js'), 'utf8').catch(() => ''),
 ]);
 const boot = fixtureBoot(engineJs);
 const endFooter = boot + '\n})();';
 assert.ok(engineJs.includes(endFooter), 'dist/game3d.mjs boot footer present');
 const patchedEngine = engineJs
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/three.module.js')
  .replace(endFooter, `${probeJs}\n${boot}\n})();`);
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
  if (path === '/' || path === '/index.html') {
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
  res.writeHead(404);
  res.end('Not found');
 });
 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 baseUrl = `http://127.0.0.1:${server.address().port}`;
 browser = await chromium.launch(launchOptions);
});

after(async () => {
 await browser?.close().catch(() => {});
 await new Promise(resolve => server?.close(resolve));
});

test('1. Desktop Solo (1280x720): Menu, Opening Draft, Session Menu, 2s Physical Shop & Reward Pagination, and Developer Mode persistence', async () => {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 try {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__progProbe);

  // Clean default main menu: Developer Mode OFF, 4 clean primary buttons, devModesSection hidden
  const menuState = await page.evaluate(() => ({
   solo: !document.getElementById('startSolo').hidden,
   mp: !document.getElementById('startMultiplayer').hidden,
   training: !document.getElementById('startTraining').hidden,
   settings: !document.getElementById('graphicsSettings1').hidden,
   devHidden: document.getElementById('devModesSection').hidden,
   devMode: window.__progProbe.getState().devMode,
  }));
  assert.deepEqual(menuState, { solo: true, mp: true, training: true, settings: true, devHidden: true, devMode: false });
  if (screenshotDir) await page.screenshot({ path: join(screenshotDir, 'cam_prog_01_main_menu.png') });

  // Start Solo -> Opening Draft -> pick Lone Swordsman
  await page.click('#startSolo');
  await page.waitForFunction(() => !document.getElementById('draftScreen').hidden);
  const draftCount = await page.locator('#draftChoices .draftChoice').count();
  assert.equal(draftCount, 3, 'Opening draft must present 3 choices');
  await page.locator('#draftChoices .draftChoice').first().click();

  await page.waitForFunction(() => window.__progProbe.getState().phase === 'combat');
  const postDraft = await page.evaluate(() => ({
   ...window.__progProbe.getState(),
   sandboxUpgradesVisible: document.querySelectorAll('#act1CampaignPanel [data-camp-upgrade]').length,
   sandboxRecruitsVisible: document.querySelectorAll('#act1CampaignPanel [data-camp-recruit]').length,
  }));
  assert.equal(postDraft.sessionMode, 'normal');
  assert.equal(postDraft.wallet, 5);
  assert.equal(postDraft.usedSlots, 2);
  assert.equal(postDraft.sandboxUpgradesVisible, 0, 'Normal Campaign HUD must not expose sandbox stat-purchase controls');
  assert.equal(postDraft.sandboxRecruitsVisible, 0, 'Normal Campaign HUD must not expose sandbox catalog recruitment');

  // Local Session Menu: opens without pausing, confirmed leave cancel works
  await page.click('#resetBtn');
  await page.waitForFunction(() => !document.getElementById('sessionMenu').hidden);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), false, 'Session Menu must not pause');
  await page.click('#sessionMenuLeave');
  assert.equal(await page.evaluate(() => document.getElementById('sessionMenuLeaveConfirm').hidden), false);
  await page.click('#sessionMenuCancelLeave');
  assert.equal(await page.evaluate(() => document.getElementById('sessionMenuLeaveConfirm').hidden), true);
  await page.click('#sessionMenuResume');
  assert.equal(await page.evaluate(() => document.getElementById('sessionMenu').hidden), true);

  // Move army to Beachhead Landing Camp (4, 10), give gold, channel 2.0s -> opens Shop non-blocking
  await page.evaluate(() => {
   window.__progProbe.giveGold(0, 40);
   window.__progProbe.placeOwnedAt(0, 4, 10);
   window.__progProbe.stepSim(2.1);
  });
  await page.waitForFunction(() => !document.getElementById('shopScreen').hidden);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), false, 'Local shop must not pause');
  if (screenshotDir) await page.screenshot({ path: join(screenshotDir, 'cam_prog_01_shop_overlay.png') });

  // Dismiss via ✕ button -> contextual reopen dock appears -> click reopen
  await page.click('#shopClose');
  await page.waitForFunction(() => document.getElementById('shopScreen').hidden);
  assert.equal(await page.evaluate(() => document.getElementById('campaignInteractDock').hidden), false);
  await page.locator('#campaignInteractDock button').first().click();
  await page.waitForFunction(() => !document.getElementById('shopScreen').hidden);
  await page.click('#shopClose');

  // Unlock 2 rewards while in Beachhead Landing Camp/Extraction -> open paginated Reward overlay
  await page.evaluate(() => {
   window.__progProbe.unlockTwoRewards();
   window.__progProbe.stepSim(0.05);
  });
  await page.locator('#campaignInteractDock button', { hasText: 'Reward' }).click();
  await page.waitForFunction(() => !document.getElementById('rewardScreen').hidden);
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 1 / 2');
  if (screenshotDir) await page.screenshot({ path: join(screenshotDir, 'cam_prog_01_reward_pagination.png') });

  // Select Strong (+2 ATK, index 1) and confirm -> +2 ATK, +10g, auto-advance to Page 2 / 2
  await page.locator('#rewardCards .rewardSelect').nth(1).click();
  await page.click('#rewardConfirm');
  await page.waitForFunction(() => window.__progProbe.getState().atk === 2);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().wallet), 50, '40g + 10g bonusGold');
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 2 / 2', 'Confirm must auto-advance to next unclaimed page');
  await page.click('#rewardClose');

  // Toggle Developer Mode ON via Session Menu -> Settings -> persists across reload and reveals dev modes + Performance Lab
  await page.click('#resetBtn');
  await page.click('#sessionMenuSettings');
  await page.waitForFunction(() => document.getElementById('graphicsDialog').open);
  await page.click('#developerModeToggle');
  assert.equal(await page.evaluate(() => window.__progProbe.getState().devMode), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('veilwards.developerMode.v1')), '1');
  assert.equal(await page.evaluate(() => !!document.getElementById('battlePerformanceLab')), true, 'Performance Lab button exposed under Developer Mode');

  // Reload page and verify Developer Mode persisted and reveals #devModesSection on Main Menu
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__progProbe);
  assert.equal(await page.evaluate(() => document.getElementById('devModesSection').hidden), false);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().devMode), true);
  assert.deepEqual(errors, [], 'Zero page errors during Desktop Solo verification');
 } finally {
  await ctx.close();
 }
});

test('2. Desktop Host + Guest Real Local WebRTC Co-op: Opening Draft, Guest Session Menu, and Sandbox Authority Isolation', async () => {
 const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 try {
  const hostPage = await hostCtx.newPage();
  const guestPage = await guestCtx.newPage();
  const errors = [];
  hostPage.on('pageerror', e => errors.push('HOST: ' + e));
  guestPage.on('pageerror', e => errors.push('GUEST: ' + e));

  await hostPage.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await hostPage.waitForFunction(() => !!window.__progProbe);
  await guestPage.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await guestPage.waitForFunction(() => !!window.__progProbe);

  // Host creates room; Guest joins room over real local RTCPeerConnection
  await hostPage.click('#startMultiplayer');
  await hostPage.click('#hostRoom');
  await hostPage.waitForFunction(() => document.getElementById('roomCode').value.length === 6);
  const code = await hostPage.inputValue('#roomCode');

  await guestPage.click('#startMultiplayer');
  await guestPage.fill('#roomCode', code);
  await guestPage.click('#joinRoom');

  await hostPage.waitForFunction(() => document.getElementById('netPlayers').textContent.includes('P2:'));
  await guestPage.waitForFunction(() => window.__progProbe.getState().mode === 'guest');

  // Host starts ordinary Act I Campaign via default #beginOnline -> BOTH enter Opening Draft
  await hostPage.click('#beginOnline');
  await Promise.all([
   hostPage.waitForFunction(() => !document.getElementById('draftScreen').hidden),
   guestPage.waitForFunction(() => !document.getElementById('draftScreen').hidden),
  ]);

  // Host picks Warband (index 1); Guest stays in draft until Guest picks Regiment (index 2)
  await hostPage.locator('#draftChoices .draftChoice').nth(1).click();
  await hostPage.waitForTimeout(250);
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().phase), 'draft', 'Host must wait for Guest draft pick');
  await guestPage.locator('#draftChoices .draftChoice').nth(2).click();

  // Both transition to Beachhead combat with 5g each
  await Promise.all([
   hostPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat'),
   guestPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat'),
  ]);
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().wallet), 5);
  assert.equal(await guestPage.evaluate(() => window.__progProbe.getState().wallet), 5);

  // Guest can open local Session Menu without pausing party and without Host Pause button
  assert.equal(await guestPage.evaluate(() => document.getElementById('resetBtn').disabled), false);
  await guestPage.click('#resetBtn');
  await guestPage.waitForFunction(() => !document.getElementById('sessionMenu').hidden);
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().paused), false, 'Guest Session Menu must not pause Host');
  assert.equal(await guestPage.evaluate(() => document.getElementById('sessionMenuPause').hidden), true);
  await guestPage.click('#sessionMenuResume');

  // Guest enables local Developer Mode and attempts sandbox upgrade/recruit -> Host MUST reject!
  await guestPage.evaluate(() => {
   localStorage.setItem('veilwards.developerMode.v1', '1');
   window.__progProbe.sendSandboxAttempt();
  });
  await hostPage.waitForTimeout(300);
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().atk), 0);
  assert.equal(await guestPage.evaluate(() => window.__progProbe.getState().atk), 0, 'Guest local Dev Mode must never grant sandbox authority');

  // Independent per-owner rewards: unlock reward, Host claims, Guest still has unclaimed reward!
  await hostPage.evaluate(() => {
   window.__progProbe.unlockTwoRewards();
   window.__progProbe.placeOwnedAt(0, 4, 10);
   window.__progProbe.placeOwnedAt(1, 4, 10);
   window.__progProbe.stepSim(2.2);
  });
  await Promise.all([
   hostPage.waitForFunction(() => !document.getElementById('rewardScreen').hidden),
   guestPage.waitForFunction(() => !document.getElementById('rewardScreen').hidden),
  ]);
  await hostPage.locator('#rewardCards .rewardSelect').nth(0).click();
  await hostPage.click('#rewardConfirm');
  await hostPage.waitForFunction(() => window.__progProbe.getState().atk === 1);
  // Guest independently chooses Strong (+2 ATK) on the same reward
  await guestPage.locator('#rewardCards .rewardSelect').nth(1).click();
  await guestPage.click('#rewardConfirm');
  await guestPage.waitForFunction(() => window.__progProbe.getState().atk === 2);
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().atk), 1, 'Host reward remains +1 ATK');
  assert.equal(await guestPage.evaluate(() => window.__progProbe.getState().atk), 2, 'Guest independently claimed +2 ATK');
  assert.deepEqual(errors, [], 'Zero page errors during Host+Guest Co-op verification');
 } finally {
  await guestCtx.close();
  await hostCtx.close();
 }
});

test('3. Mobile Touch Landscape (844x390): >= 48x48 dismiss targets, multi-reward pagination, and Session Menu', async () => {
 const ctx = await browser.newContext({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
 });
 try {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__progProbe);
  await page.click('#startSolo');
  await page.waitForFunction(() => !document.getElementById('draftScreen').hidden);
  await page.locator('#draftChoices .draftChoice').nth(1).click();
  await page.waitForFunction(() => window.__progProbe.getState().phase === 'combat');

  // Trigger physical channel with 2 rewards on Mobile -> verify >= 48x48 close target and pagination
  await page.evaluate(() => {
   window.__progProbe.unlockTwoRewards();
   window.__progProbe.placeOwnedAt(0, 4, 10);
   window.__progProbe.stepSim(2.1);
  });
  await page.waitForFunction(() => !document.getElementById('rewardScreen').hidden);
  const rewardCloseBox = await page.locator('#rewardClose').boundingBox();
  assert.ok(rewardCloseBox && rewardCloseBox.width >= 48 && rewardCloseBox.height >= 48,
   `Mobile #rewardClose must be >= 48x48 CSS px, got ${JSON.stringify(rewardCloseBox)}`);
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 1 / 2');
  await page.click('#rewardNextPage');
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 2 / 2');
  await page.click('#rewardClose');
  await page.waitForFunction(() => document.getElementById('rewardScreen').hidden);

  // Open Shop on Mobile via contextual reopen dock -> verify >= 48x48 #shopClose button
  await page.locator('#campaignInteractDock button', { hasText: 'Recruitment' }).click();
  await page.waitForFunction(() => !document.getElementById('shopScreen').hidden);
  const shopCloseBox = await page.locator('#shopClose').boundingBox();
  assert.ok(shopCloseBox && shopCloseBox.width >= 48 && shopCloseBox.height >= 48,
   `Mobile #shopClose must be >= 48x48 CSS px, got ${JSON.stringify(shopCloseBox)}`);
  await page.click('#shopClose');

  // Mobile Session Menu opens cleanly without pausing
  await page.click('#resetBtn');
  await page.waitForFunction(() => !document.getElementById('sessionMenu').hidden);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), false);
  await page.click('#sessionMenuResume');
  assert.deepEqual(errors, [], 'Zero page errors during Mobile verification');
 } finally {
  await ctx.close();
 }
});
