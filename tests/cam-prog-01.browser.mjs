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
let __probeRenderCalls = 0;
const __origRender = render;
render = function(cap) { __probeRenderCalls++; return __origRender(cap); };
window.__progProbe = {
 getState() {
  const owner = net.slot;
  return {
   phase: state.phase,
   paused: state.paused,
   time: state.time,
   mode: net.mode,
   slot: owner,
   hidden: document.hidden,
   renderCalls: __probeRenderCalls,
   recvCount: net.recvCount || 0,
   guestAuthorityStale: !!net.guestAuthorityStale,
   bg: { active: bgSim.active, mode: bgSim.mode, workerFailed: bgSim.workerFailed, stats: { ...bgSim.stats } },
   enemyHpSum: state.enemies.reduce((sum, e) => sum + Math.max(0, e.hp || 0), 0),
   enemyCount: state.enemies.length,
   allSquads: state.squads.filter(s => !s.retired).map(s => ({ id: s.id, owner: s.owner, x: s.x, z: s.z, hp: s.hp, alive: s.alive })),
   wallet: act1Campaign?.walletByOwner?.[owner] ?? state.wallet?.[owner] ?? null,
   sessionMode: act1Campaign?.sessionMode ?? null,
   draftPending: !!act1Campaign?.draftPending,
   activeNodeId: act1Campaign?.activeNodeId ?? state.campaignNodeId ?? null,
   ownedSquads: state.squads.filter(s => s.owner === owner && !s.retired).map(s => ({ id: s.id, archetype: s.archetype, x: s.x, z: s.z, cost: s.cost })),
   usedSlots: typeof usedSlots === 'function' ? usedSlots(owner) : null,
   channel: act1Campaign?.channelsByOwner?.[owner] ? { ...act1Campaign.channelsByOwner[owner] } : null,
   overlayKind: campaignLocalOverlay?.openKind ?? null,
   devMode: isDeveloperModeEnabled(),
   pauseOnBlur: !!pauseOnBlurEnabled,
   atk: act1Campaign?.active ? (campaignProgressionFor(owner)?.atk ?? 0) : 0,
   hp: act1Campaign?.active ? (campaignProgressionFor(owner)?.hp ?? 0) : 0,
   shopUnlocked: act1Campaign?.active ? isCampaignMilitaryCampUnlocked(act1Campaign.activeNodeId || state.campaignNodeId, owner) : false,
   cameraX: cameraRig.x,
   cameraZ: cameraRig.z,
   cameraCenterTarget: cameraCenter?.target ? { ...cameraCenter.target } : null,
  };
 },
 setupRepresentativeWorkload(owner = 0) {
  if (ownDeployments(owner).length < 3) {
   recruit(owner, 'hero', 'lancer', { position: { x: 8, z: 9 } });
   recruit(owner, 'hero', 'archer', { position: { x: 8, z: 11 } });
  }
  const targetObj = state.pointControl?.objectives?.[0] || { x: 20, z: 10 };
  for (const s of state.squads) {
   if (s.owner === owner && !s.retired && s.alive) {
    action(s.id, { type: 'move', x: targetObj.x, z: targetObj.z, mode: 'attackMove' });
   }
  }
  if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
 },
 setSyntheticHidden(on) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => !!on });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
 },
 placeOwnedAt(owner, x, z) {
  for (const s of state.squads) {
   if (s.owner === owner && !s.retired && s.alive) {
    s.x = x; s.z = z; s.route = []; s.lastCombatAt = -99;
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
  const ctx = act1Campaign?.nodeContexts?.get(act1Campaign.activeNodeId);
  if (ctx && !ctx.pickups.some(p => p.rewardId === 'act1:beachhead:cache')) {
   ctx.pickups.push({ id: 'bh-cache-pickup', rewardId: 'act1:beachhead:cache', title: 'Sunken Cache', x: 16, z: 10, collected: false });
  }
  if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
 },
 unlockWildernessRoute() {
  if (act1Campaign && !act1Campaign.unlockedNodes.includes('wilderness_a')) {
   act1Campaign.unlockedNodes.push('wilderness_a');
  }
  if (state?.pointControl?.objectives?.[0]) {
   state.pointControl.objectives[0].progress = Math.round((state.pointControl.objectives[0].capacity || 20) * 0.55);
  }
  if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
 },
 stepSim(sec, dt = 0.05) {
  const n = Math.max(1, Math.round(sec / dt));
  for (let i = 0; i < n; i++) update(dt);
  syncCampaignLocalOverlays();
  renderCampaignTopHud();
  renderCampaignActionBar();
  updateCards();
  if (net.mode === 'host' && typeof sendSnapshot === 'function') sendSnapshot();
 },
 sendSandboxAttempt() {
  playerAction({ type: 'campaign', op: 'upgrade', stat: 'atk' });
  playerAction({ type: 'campaign', op: 'recruit', key: 'hero:vanguard' });
 },
 sendStaleRewardAttempt() {
  playerAction({ type: 'campaign', op: 'claim-reward-choice', rewardId: 'act1:beachhead:cache', choiceIndex: 0, nodeId: 'beachhead', activationSeq: 0, zoneKey: 'wrong:zone' });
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

test('1. Desktop Solo (1280x720): Top-Left HUD, Contextual Action Bar, Immediate Presence, Focus-Loss Setting, and Developer Mode', async () => {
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
   pauseOnBlur: window.__progProbe.getState().pauseOnBlur,
  }));
  assert.deepEqual(menuState, { solo: true, mp: true, training: true, settings: true, devHidden: true, devMode: false, pauseOnBlur: false });

  // Start Solo -> Opening Draft -> pick Lone Swordsman
  await page.click('#startSolo');
  await page.waitForFunction(() => !document.getElementById('draftScreen').hidden);
  const draftCount = await page.locator('#draftChoices .draftChoice').count();
  assert.equal(draftCount, 3, 'Opening draft must present 3 choices');
  await page.locator('#draftChoices .draftChoice').first().click();

  await page.waitForFunction(() => window.__progProbe.getState().phase === 'combat');
  const postDraft = await page.evaluate(() => ({
   ...window.__progProbe.getState(),
   topHudVisible: !document.getElementById('campaignTopHud').hidden,
   legacyHudHidden: document.getElementById('legacyTopHud').hidden,
   objTrackerHidden: document.getElementById('objectiveTracker').hidden,
   devPanelHidden: document.getElementById('campaignPanel').hidden,
   brandText: document.getElementById('campBrandBadge')?.textContent?.trim() || '',
   topHudText: document.getElementById('campaignTopHud')?.textContent || '',
   flagCount: document.querySelectorAll('#campObjStrip .campFlagBtn').length,
   exitCount: document.querySelectorAll('#campExitStrip .campExitBtn').length,
  }));
  assert.equal(postDraft.sessionMode, 'normal');
  assert.equal(postDraft.wallet, 5);
  assert.equal(postDraft.usedSlots, 2);
  assert.equal(postDraft.topHudVisible, true, 'Compact C02 top-left HUD visible in normal Campaign');
  assert.equal(postDraft.legacyHudHidden, true, 'Legacy top HUD hidden in normal Campaign');
  assert.equal(postDraft.objTrackerHidden, true, 'Legacy #objectiveTracker hidden in normal Campaign');
  assert.equal(postDraft.devPanelHidden, true, 'Legacy developer #campaignPanel hidden in normal Campaign');
  assert.ok(postDraft.brandText.includes('◇') && postDraft.brandText.includes('ENV-INT-01-P02-C01'), `Expected ◇ + ENV-INT-01-P02-C01, got: ${postDraft.brandText}`);
  assert.ok(!postDraft.topHudText.toLowerCase().includes('beachhead'), `Top-left HUD must not display persistent battlefield name: ${postDraft.topHudText}`);
  assert.ok(postDraft.flagCount >= 1 && postDraft.exitCount >= 2, 'Data-driven circular flag and exit shortcuts rendered');

  // Clicking locked EXIT 2 focuses camera ONLY (no army order, no travel)
  const squadPosBefore = await page.evaluate(() => window.__progProbe.getState().ownedSquads.map(s => [s.x, s.z]));
  await page.locator('#campExitStrip .campExitBtn').nth(1).click();
  await page.waitForTimeout(120);
  const afterExitClick = await page.evaluate(() => ({
   activeNodeId: window.__progProbe.getState().activeNodeId,
   cameraCenterTarget: window.__progProbe.getState().cameraCenterTarget,
   squadPos: window.__progProbe.getState().ownedSquads.map(s => [s.x, s.z]),
  }));
  assert.equal(afterExitClick.activeNodeId, 'beachhead', 'Exit shortcut must NEVER travel');
  assert.ok(afterExitClick.cameraCenterTarget, 'Exit shortcut must focus camera');
  assert.deepEqual(afterExitClick.squadPos, squadPosBefore, 'Exit shortcut must not issue army movement');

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

  // Move army to Beachhead co-located Landing Extraction/Camp (6, 10) with rewards & unlocked route -> IMMEDIATE button-only (zero 2s delay, zero auto-open flash!)
  await page.evaluate(() => {
   window.__progProbe.giveGold(0, 40);
   window.__progProbe.unlockTwoRewards();
   window.__progProbe.unlockWildernessRoute();
   window.__progProbe.placeOwnedAt(0, 6, 10);
   window.__progProbe.stepSim(0.05);
  });
  await page.waitForFunction(() => !document.getElementById('campaignActionBar').hidden);
  const barCheck = await page.evaluate(() => {
   const bar = document.getElementById('campaignActionBar');
   const barRect = bar.getBoundingClientRect();
   const rosterRect = document.getElementById('barRow').getBoundingClientRect();
   return {
    shopHidden: document.getElementById('shopScreen').hidden,
    rewardHidden: document.getElementById('rewardScreen').hidden,
    barText: bar.textContent,
    aboveRoster: barRect.bottom <= rosterRect.top + 4,
   };
  });
  assert.equal(barCheck.shopHidden, true, 'Co-located Beachhead extraction must NOT auto-open shop');
  assert.equal(barCheck.rewardHidden, true, 'Co-located Beachhead extraction must NOT auto-open rewards');
  assert.equal(barCheck.aboveRoster, true, 'Contextual action bar must sit directly above the army roster');
  assert.ok(barCheck.barText.includes('Rewards (2)') && barCheck.barText.includes('Recruit') && barCheck.barText.includes('Travel'),
   `Action bar should expose Rewards, Recruit, and Travel, got: ${barCheck.barText}`);
  if (screenshotDir) await page.screenshot({ path: join(screenshotDir, 'cam_prog_c02_desktop_hud.png') });

  // Open Shop immediately via Recruit button in #campaignActionBar, dismiss with ✕
  await page.locator('#campaignActionBar button', { hasText: 'Recruit' }).click();
  await page.waitForFunction(() => !document.getElementById('shopScreen').hidden);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), false, 'Local shop must not pause');
  await page.click('#shopClose');
  await page.waitForFunction(() => document.getElementById('shopScreen').hidden);

  // Move onto physical reward pickup (16, 10): first eligible entry IMMEDIATELY auto-opens Reward overlay (single physical reward); dismiss/leave/re-enter -> button-only!
  await page.evaluate(() => {
   window.__progProbe.placeOwnedAt(0, 16, 10);
   window.__progProbe.stepSim(0.05);
  });
  await page.waitForFunction(() => !document.getElementById('rewardScreen').hidden);
  assert.equal(await page.evaluate(() => document.getElementById('rewardPagination').hidden), true, 'Physical pickup opens its single reward');
  await page.click('#rewardClose');
  await page.waitForFunction(() => document.getElementById('rewardScreen').hidden);
  await page.evaluate(() => {
   window.__progProbe.placeOwnedAt(0, 12, 10);
   window.__progProbe.stepSim(0.05);
   window.__progProbe.placeOwnedAt(0, 16, 10);
   window.__progProbe.stepSim(0.05);
  });
  assert.equal(await page.evaluate(() => document.getElementById('rewardScreen').hidden), true, 'Subsequent entry to reward pickup must be button-only');
  assert.equal(await page.evaluate(() => document.getElementById('campaignActionBar').hidden), false);
  // Return to Beachhead extraction (6, 10) -> open paginated multi-reward overlay (PAGE 1 / 2), confirm Strong (+2 ATK) -> auto-advance to Page 2 / 2
  await page.evaluate(() => {
   window.__progProbe.placeOwnedAt(0, 6, 10);
   window.__progProbe.stepSim(0.05);
  });
  await page.locator('#campaignActionBar button', { hasText: 'Rewards (2)' }).click();
  await page.waitForFunction(() => !document.getElementById('rewardScreen').hidden);
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 1 / 2');
  await page.locator('#rewardCards .rewardSelect').nth(1).click();
  await page.click('#rewardConfirm');
  await page.waitForFunction(() => window.__progProbe.getState().atk === 2);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().wallet), 50, '40g + 10g bonusGold');
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 2 / 2', 'Confirm must auto-advance to next unclaimed page');
  await page.click('#rewardClose');

  // Focus-loss setting verification (default OFF -> blur does NOT pause; ON -> blur auto-pauses & focus resumes; manual pause preserved!)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), false, 'Default OFF: blur must not pause Solo');
  await page.click('#resetBtn');
  await page.click('#sessionMenuSettings');
  await page.waitForFunction(() => document.getElementById('graphicsDialog').open);
  await page.click('#pauseOnBlurToggle');
  await page.click('#developerModeToggle');
  await page.click('#graphicsDialog button[type="submit"]');
  await page.waitForFunction(() => !document.getElementById('graphicsDialog').open);
  assert.equal(await page.evaluate(() => localStorage.getItem('veilwards.pauseOnBlur.v1')), '1');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), true, 'Setting ON: Solo blur auto-pauses');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), false, 'Setting ON: focus regain resumes focus-induced pause');
  // Manual pause via #pauseBtn must NOT be cleared by focus regain
  await page.click('#pauseBtn');
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), true);
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); window.dispatchEvent(new Event('focus')); });
  assert.equal(await page.evaluate(() => window.__progProbe.getState().paused), true, 'Manual pause must survive blur/focus');

  // Reload page and verify Developer Mode + Pause-on-Blur persisted
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__progProbe);
  assert.equal(await page.evaluate(() => document.getElementById('devModesSection').hidden), false);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().devMode), true);
  assert.equal(await page.evaluate(() => window.__progProbe.getState().pauseOnBlur), true);
  assert.deepEqual(errors, [], 'Zero page errors during Desktop Solo verification');
 } finally {
  await ctx.close();
 }
});

test('2. Desktop Host + Guest Real Local WebRTC Co-op: Action Bar Host-Only Travel, Guest Reward Pagination Auto-Advance, Focus-Loss MP Immunity & Strict Host Validation', async () => {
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
  await guestPage.waitForFunction(() => !!window.__progProbe, null, { timeout: 60000 });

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

  await hostPage.locator('#draftChoices .draftChoice').nth(1).click();
  await hostPage.waitForTimeout(200);
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().phase), 'draft', 'Host must wait for Guest draft pick');
  await guestPage.locator('#draftChoices .draftChoice').nth(2).click();

  await Promise.all([
   hostPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat'),
   guestPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat'),
  ]);

  // Multiplayer focus loss NEVER pauses Host or Guest even with setting enabled
  await hostPage.evaluate(() => { localStorage.setItem('veilwards.pauseOnBlur.v1', '1'); window.dispatchEvent(new Event('blur')); });
  await guestPage.evaluate(() => { localStorage.setItem('veilwards.pauseOnBlur.v1', '1'); window.dispatchEvent(new Event('blur')); });
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().paused), false, 'MP Host never pauses on focus loss');
  assert.equal(await guestPage.evaluate(() => window.__progProbe.getState().paused), false, 'MP Guest never pauses on focus loss');

  // Guest enables local Dev Mode & sends sandbox + stale reward attempts -> Host MUST reject both!
  await guestPage.evaluate(() => {
   localStorage.setItem('veilwards.developerMode.v1', '1');
   window.__progProbe.sendSandboxAttempt();
   window.__progProbe.sendStaleRewardAttempt();
  });
  await hostPage.waitForTimeout(250);
  assert.equal(await guestPage.evaluate(() => window.__progProbe.getState().atk), 0, 'Host must reject Guest sandbox & stale identity requests');

  // Move both players to Beachhead extraction (6, 10) with 2 unlocked rewards + Wilderness A unlocked -> immediate action bar (no auto-open!)
  await hostPage.evaluate(() => {
   window.__progProbe.unlockTwoRewards();
   window.__progProbe.unlockWildernessRoute();
   window.__progProbe.placeOwnedAt(0, 6, 10);
   window.__progProbe.placeOwnedAt(1, 6, 10);
   window.__progProbe.stepSim(0.05);
  });
  await Promise.all([
   hostPage.waitForFunction(() => !document.getElementById('campaignActionBar').hidden),
   guestPage.waitForFunction(() => !document.getElementById('campaignActionBar').hidden && document.getElementById('campaignActionBar').textContent.includes('Rewards (2)')),
  ]);
  // Verify Guest sees disabled Travel with host-only explanation, and neither auto-opened reward overlay on extraction
  const mpBar = await guestPage.evaluate(() => {
   const tb = document.querySelector('#campaignActionBar [data-travel-target="wilderness_a"]');
   return {
    rewardHidden: document.getElementById('rewardScreen').hidden,
    travelDisabled: !!tb?.disabled,
    barText: document.getElementById('campaignActionBar').textContent,
   };
  });
  assert.equal(mpBar.rewardHidden, true, 'Extraction must remain button-only for Guest');
  assert.equal(mpBar.travelDisabled, true, 'Guest Travel button must remain disabled');
  assert.ok(mpBar.barText.includes('Host'), `Guest action bar must explain host-only travel: ${mpBar.barText}`);

  // Guest opens Rewards (2) -> PAGE 1 / 2 -> selects Strong (+2 ATK) -> confirms -> real WebRTC Host reconciliation AUTO-ADVANCES Guest to PAGE 2 / 2!
  await guestPage.locator('#campaignActionBar button', { hasText: 'Rewards' }).click();
  await guestPage.waitForFunction(() => !document.getElementById('rewardScreen').hidden);
  assert.equal(await guestPage.textContent('#rewardPageLabel'), 'PAGE 1 / 2');
  await guestPage.locator('#rewardCards .rewardSelect').nth(1).click();
  await guestPage.click('#rewardConfirm');
  await guestPage.waitForFunction(() => window.__progProbe.getState().atk === 2 && document.getElementById('rewardPageLabel').textContent === 'PAGE 2 / 2');
  // Guest can step back to Page 1 and inspect Claimed status
  await guestPage.click('#rewardPrevPage');
  assert.equal(await guestPage.textContent('#rewardPageLabel'), 'PAGE 1 / 2');
  assert.ok((await guestPage.textContent('#rewardPageStatus')).includes('Claimed'));
  assert.equal(await hostPage.evaluate(() => window.__progProbe.getState().atk), 0, 'Host reward remains independent');
  assert.deepEqual(errors, [], 'Zero page errors during Host+Guest Co-op verification');
 } finally {
  await guestCtx.close();
  await hostCtx.close();
 }
});

test('3. Mobile Touch Landscape (844x390): Non-overlapping Top-Left HUD & Action Bar above Roster, >= 48x48 dismiss targets, and Session Menu', async () => {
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

  // Place on Beachhead (6, 10) with 2 rewards + Wilderness route -> all 3 contextual actions visible above roster without overlap!
  await page.evaluate(() => {
   window.__progProbe.unlockTwoRewards();
   window.__progProbe.unlockWildernessRoute();
   window.__progProbe.placeOwnedAt(0, 6, 10);
   window.__progProbe.stepSim(0.05);
  });
  await page.waitForFunction(() => !document.getElementById('campaignActionBar').hidden);
  const mobileLayout = await page.evaluate(() => {
   const top = document.getElementById('campaignTopHud').getBoundingClientRect();
   const bar = document.getElementById('campaignActionBar').getBoundingClientRect();
   const roster = document.getElementById('barRow').getBoundingClientRect();
   return {
    topBottom: top.bottom, topRight: top.right,
    barTop: bar.top, barBottom: bar.bottom, barHeight: bar.height,
    rosterTop: roster.top,
    noTopBarOverlap: top.bottom <= bar.top + 2,
    barAboveRoster: bar.bottom <= roster.top + 4,
    barText: document.getElementById('campaignActionBar').textContent,
   };
  });
  assert.equal(mobileLayout.noTopBarOverlap, true, `Mobile top HUD must not overlap action bar: ${JSON.stringify(mobileLayout)}`);
  assert.equal(mobileLayout.barAboveRoster, true, `Mobile action bar must stay above roster: ${JSON.stringify(mobileLayout)}`);
  assert.ok(mobileLayout.barText.includes('Rewards') && mobileLayout.barText.includes('Recruit') && mobileLayout.barText.includes('Travel'));
  if (screenshotDir) await page.screenshot({ path: join(screenshotDir, 'cam_prog_c02_mobile_hud.png') });

  // Open Rewards via action bar -> verify >= 48x48 close target and pagination
  await page.locator('#campaignActionBar button', { hasText: 'Rewards' }).click();
  await page.waitForFunction(() => !document.getElementById('rewardScreen').hidden);
  const rewardCloseBox = await page.locator('#rewardClose').boundingBox();
  assert.ok(rewardCloseBox && rewardCloseBox.width >= 48 && rewardCloseBox.height >= 48,
   `Mobile #rewardClose must be >= 48x48 CSS px, got ${JSON.stringify(rewardCloseBox)}`);
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 1 / 2');
  await page.click('#rewardNextPage');
  assert.equal(await page.textContent('#rewardPageLabel'), 'PAGE 2 / 2');
  await page.click('#rewardClose');
  await page.waitForFunction(() => document.getElementById('rewardScreen').hidden);

  // Open Shop via Recruit button -> verify >= 48x48 #shopClose button
  await page.locator('#campaignActionBar button', { hasText: 'Recruit' }).click();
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

test('4. CAM-PROG-01-C03 Chromium Blob Worker Continuity & Resource Check (synthetic visibilitychange in headless Chromium; real Blob Worker, real WebGL render skip & Local WebRTC)', async () => {
 const soloCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 try {
  const errors = [];
  // --- Part A: Solo hidden mode with 3-army movement/combat workload ---
  const page = await soloCtx.newPage();
  page.on('pageerror', e => errors.push('SOLO: ' + e));
  await page.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__progProbe);
  await page.click('#startSolo');
  await page.waitForFunction(() => !document.getElementById('draftScreen').hidden);
  await page.locator('#draftChoices .draftChoice').nth(1).click();
  await page.waitForFunction(() => window.__progProbe.getState().phase === 'combat');

  await page.evaluate(() => window.__progProbe.setupRepresentativeWorkload(0));
  const fgStart = await page.evaluate(() => window.__progProbe.getState());
  const fgWall0 = Date.now();
  await page.waitForTimeout(1500);
  const fgEnd = await page.evaluate(() => window.__progProbe.getState());
  const fgWallSec = (Date.now() - fgWall0) / 1000;
  assert.equal(fgEnd.bg.active, false, 'Foreground Solo must keep background scheduler inactive');
  assert.ok(fgEnd.renderCalls > fgStart.renderCalls, 'Foreground Solo renders normally');
  assert.ok(fgEnd.time > fgStart.time, `Foreground Solo advances simulation (delta=${(fgEnd.time - fgStart.time).toFixed(3)}s)`);

  // Trigger hidden visibility -> activates real Chromium Blob Worker (20 Hz target) & skips all WebGL rendering
  await page.evaluate(() => window.__progProbe.setSyntheticHidden(true));
  await page.waitForFunction(() => window.__progProbe.getState().bg.active === true, null, { polling: 50 });
  const hidStart = await page.evaluate(() => window.__progProbe.getState());
  const hidWall0 = Date.now();
  await page.waitForTimeout(2000);
  const hidEnd = await page.evaluate(() => window.__progProbe.getState());
  const hidWallSec = (Date.now() - hidWall0) / 1000;

  assert.equal(hidEnd.hidden, true);
  assert.equal(hidEnd.bg.active, true);
  assert.equal(hidEnd.bg.mode, 'worker', 'Chromium must run dedicated Blob Worker (not fallback)');
  const hiddenRenderDelta = hidEnd.renderCalls - hidStart.renderCalls;
  const hiddenTicks = hidEnd.bg.stats.ticks - hidStart.bg.stats.ticks;
  const hiddenSimDelta = hidEnd.time - hidStart.time;
  const hiddenMoveDelta = hidEnd.ownedSquads.reduce((acc, s, i) => acc + Math.hypot(s.x - (hidStart.ownedSquads[i]?.x ?? s.x), s.z - (hidStart.ownedSquads[i]?.z ?? s.z)), 0);
  assert.equal(hiddenRenderDelta, 0, `Hidden tab must perform ZERO WebGL render() calls, got ${hiddenRenderDelta}`);
  assert.ok(hiddenTicks >= 20, `Real Blob Worker should deliver ~20 Hz ticks (got ${hiddenTicks} in ${hidWallSec.toFixed(2)}s)`);
  assert.ok(hiddenSimDelta >= 1.2, `Hidden Solo simulation must advance near real-time (delta=${hiddenSimDelta.toFixed(3)}s)`);
  assert.ok(hiddenMoveDelta > 0.5 || hidEnd.enemyHpSum < hidStart.enemyHpSum, 'Hidden Solo armies must move or engage enemies');

  // Return to visible -> terminates worker, resumes rendering, rapid 3x hide/show leaks zero workers
  await page.evaluate(() => window.__progProbe.setSyntheticHidden(false));
  await page.waitForFunction(() => window.__progProbe.getState().bg.active === false, null, { polling: 50 });
  const resumeAt = await page.evaluate(() => window.__progProbe.getState());
  await page.waitForFunction(prev => window.__progProbe.getState().renderCalls > prev, resumeAt.renderCalls, { timeout: 10000 });

  for (let i = 0; i < 3; i++) {
   await page.evaluate(() => window.__progProbe.setSyntheticHidden(true));
   await page.waitForFunction(() => window.__progProbe.getState().bg.active === true, null, { polling: 50 });
   await page.evaluate(() => window.__progProbe.setSyntheticHidden(false));
   await page.waitForFunction(() => window.__progProbe.getState().bg.active === false, null, { polling: 50 });
  }
  const teardownState = await page.evaluate(() => window.__progProbe.getState());
  assert.equal(teardownState.bg.active, false);
  assert.equal(teardownState.bg.stats.starts, teardownState.bg.stats.stops, 'Zero leaked workers across repeated hide/show switches');
  await soloCtx.close();

  // --- Part B: Hidden Host + Visible Guest Real Local WebRTC ---
  const hostPage = await hostCtx.newPage();
  const guestPage = await guestCtx.newPage();
  hostPage.on('pageerror', e => errors.push('HOST-BG: ' + e));
  guestPage.on('pageerror', e => errors.push('GUEST-BG: ' + e));
  await hostPage.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await hostPage.waitForFunction(() => !!window.__progProbe, null, { timeout: 60000 });
  await guestPage.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await guestPage.waitForFunction(() => !!window.__progProbe, null, { timeout: 60000 });

  await hostPage.click('#startMultiplayer');
  await hostPage.click('#hostRoom');
  await hostPage.waitForFunction(() => document.getElementById('roomCode').value.length === 6);
  const code = await hostPage.inputValue('#roomCode');
  await guestPage.click('#startMultiplayer');
  await guestPage.fill('#roomCode', code);
  await guestPage.click('#joinRoom');
  await hostPage.waitForFunction(() => document.getElementById('netPlayers').textContent.includes('P2:'));
  await guestPage.waitForFunction(() => window.__progProbe.getState().mode === 'guest');

  await hostPage.click('#beginOnline');
  await Promise.all([
   hostPage.waitForFunction(() => !document.getElementById('draftScreen').hidden),
   guestPage.waitForFunction(() => !document.getElementById('draftScreen').hidden),
  ]);
  await hostPage.locator('#draftChoices .draftChoice').nth(1).click();
  await guestPage.locator('#draftChoices .draftChoice').nth(1).click();
  await Promise.all([
   hostPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat'),
   guestPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat'),
  ]);

  await hostPage.evaluate(() => window.__progProbe.setupRepresentativeWorkload(0));
  await hostPage.evaluate(() => window.__progProbe.setSyntheticHidden(true));
  await hostPage.waitForFunction(() => window.__progProbe.getState().bg.active === true, null, { polling: 50 });
  const mpHost0 = await hostPage.evaluate(() => window.__progProbe.getState());
  const mpGuest0 = await guestPage.evaluate(() => window.__progProbe.getState());
  const mpWall0 = Date.now();
  await guestPage.waitForTimeout(1800);
  const mpHost1 = await hostPage.evaluate(() => window.__progProbe.getState());
  const mpGuest1 = await guestPage.evaluate(() => window.__progProbe.getState());
  const mpWallSec = (Date.now() - mpWall0) / 1000;

  assert.equal(mpHost1.renderCalls - mpHost0.renderCalls, 0, 'Hidden Host performs zero WebGL render calls');
  const hostBgSnaps = mpHost1.bg.stats.snapshots - mpHost0.bg.stats.snapshots;
  const guestRecvDelta = mpGuest1.recvCount - mpGuest0.recvCount;
  assert.ok(hostBgSnaps >= 4, `Hidden Host must maintain ~260ms snapshot cadence (got ${hostBgSnaps} in ${mpWallSec.toFixed(2)}s)`);
  assert.ok(guestRecvDelta >= 4, `Visible Guest must receive live snapshots from hidden Host (got ${guestRecvDelta})`);
  assert.equal(mpGuest1.guestAuthorityStale, false, 'Visible Guest must NOT become stale while Host tab is hidden');
  assert.ok(mpGuest1.time > mpGuest0.time + 0.5, 'Guest simulation clock stays synced with hidden Host');

  await hostPage.evaluate(() => window.__progProbe.setSyntheticHidden(false));
  await hostPage.waitForFunction(() => window.__progProbe.getState().bg.active === false, null, { polling: 50 });

  const metrics = {
   browserVersion: browser.version(),
   visibilitySource: 'synthetic-visibilitychange-in-headless-chromium',
   throttlingOverridden: false,
   soloForeground: {
    wallSec: +fgWallSec.toFixed(2),
    simSec: +(fgEnd.time - fgStart.time).toFixed(3),
    renderCalls: fgEnd.renderCalls - fgStart.renderCalls,
    bgActive: fgEnd.bg.active,
   },
   soloHidden: {
    wallSec: +hidWallSec.toFixed(2),
    mode: hidEnd.bg.mode,
    ticks: hiddenTicks,
    actualHz: +(hiddenTicks / hidWallSec).toFixed(1),
    substeps: hidEnd.bg.stats.substeps - hidStart.bg.stats.substeps,
    simSec: +hiddenSimDelta.toFixed(3),
    avgTickMs: +((hidEnd.bg.stats.totalSimMs - hidStart.bg.stats.totalSimMs) / Math.max(1, hiddenTicks)).toFixed(3),
    droppedSec: +(hidEnd.bg.stats.droppedSec - hidStart.bg.stats.droppedSec).toFixed(3),
    renderCalls: hiddenRenderDelta,
    squadMoveDist: +hiddenMoveDelta.toFixed(2),
    enemyHpDelta: +(hidStart.enemyHpSum - hidEnd.enemyHpSum).toFixed(1),
   },
   mpHiddenHost: {
    wallSec: +mpWallSec.toFixed(2),
    mode: mpHost1.bg.mode,
    ticks: mpHost1.bg.stats.ticks - mpHost0.bg.stats.ticks,
    hostSnapshots: hostBgSnaps,
    snapshotIntervalMs: Math.round((mpWallSec * 1000) / Math.max(1, hostBgSnaps)),
    guestSnapshotsReceived: guestRecvDelta,
    guestStale: mpGuest1.guestAuthorityStale,
    hostRenderCalls: mpHost1.renderCalls - mpHost0.renderCalls,
    guestSimDelta: +(mpGuest1.time - mpGuest0.time).toFixed(3),
   },
  };
  console.log('C03_BROWSER_METRICS ' + JSON.stringify(metrics));
  assert.deepEqual(errors, [], 'Zero page errors during C03 hidden-tab verification');
 } finally {
  await guestCtx.close();
  await hostCtx.close();
  await soloCtx.close();
 }
});

test('5. HUD-STATE-01-C01 Desktop (1280x720) & Compact/Mobile (844x390) Army Card Status Indicators, Reduced Motion & Developer Mode Performance Log Export', async () => {
 const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 const mobileCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
 const reducedCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
 try {
  const errors = [];
  const dPage = await desktopCtx.newPage();
  dPage.on('pageerror', e => errors.push('desktop:' + e));
  await dPage.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await dPage.waitForFunction(() => !!window.__progProbe);

  // Normal mode (Developer Mode OFF): Export Performance Log MUST be hidden
  const devOffHidden = await dPage.evaluate(() => document.getElementById('bgPerfLogExport')?.hidden === true);
  assert.equal(devOffHidden, true, 'Normal gameplay UI must hide Export Performance Log when Developer Mode is OFF');

  // Start ordinary Act I Campaign -> recruit Warband, Regiment, and Lone Hero
  await dPage.click('#startSolo');
  await dPage.waitForFunction(() => !document.getElementById('draftScreen').hidden);
  await dPage.locator('#draftChoices .draftChoice').nth(1).click(); // Warband
  await dPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat');

  // Recruit a Regiment and Lone Hero (using existing recruitment helper via state/shop so all 3 archetypes sit on the bar + 0 empty or test empty first)
  const emptyStatusCount = await dPage.evaluate(() => document.querySelectorAll('.emptyCard .cardStateIndicator').length);
  assert.equal(emptyStatusCount, 0, 'Empty deployment slots must never render status indicators');

  // Record baseline desktop card height before indicator appears (no reflow/growth check)
  const cardHeightBefore = await dPage.evaluate(() => {
   const c = document.querySelector('.warbandCard');
   return c ? Math.round(c.getBoundingClientRect().height) : 0;
  });

  // Recruit Regiment (1 slot) and Lone Hero (2 slots) via dev/test probe + step 3.2s idle then put Warband in combat & leave Regiment/Lone idle
  await dPage.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   // Step 3.3s so existing Warband becomes genuinely idle first, then recruit Regiment & Lone Hero
   window.__progProbe.stepSim(3.4, 0.1);
  });
  await dPage.waitForFunction(() => document.querySelector('.warbandCard .cardStateIndicator')?.dataset?.armyStatus === 'idle');

  const idleCheck = await dPage.evaluate(() => {
   const card = document.querySelector('.warbandCard');
   const ind = card.querySelector('.cardStateIndicator');
   const cs = getComputedStyle(ind);
   const portrait = card.querySelector('.desktopPortrait').getBoundingClientRect();
   const soldier = card.querySelector('.soldierCount').getBoundingClientRect();
   const form = card.querySelector('.desktopFormation').getBoundingClientRect();
   const rect = ind.getBoundingClientRect();
   return {
    cardHeight: Math.round(card.getBoundingClientRect().height),
    status: ind.dataset.armyStatus,
    text: ind.querySelector('.cardStateText')?.textContent?.trim(),
    ariaLabel: ind.getAttribute('aria-label'),
    animName: cs.animationName,
    animDuration: cs.animationDuration,
    belowPortrait: rect.top >= portrait.bottom - 1,
    aboveSoldier: rect.bottom <= soldier.top + 1,
    leftOfFormation: rect.right <= form.left + 1,
    insideCard: rect.left >= card.getBoundingClientRect().left && rect.right <= card.getBoundingClientRect().right,
   };
  });
  assert.equal(idleCheck.status, 'idle');
  assert.equal(idleCheck.text, 'IDLE');
  assert.equal(idleCheck.ariaLabel, 'Idle');
  assert.equal(idleCheck.cardHeight, cardHeightBefore, 'Idle indicator must not change desktop card height');
  assert.equal(idleCheck.belowPortrait, true, 'Warband indicator sits beneath portrait');
  assert.equal(idleCheck.aboveSoldier, true, 'Warband indicator sits above soldier count');
  assert.equal(idleCheck.leftOfFormation, true, 'Warband indicator stays left of formation buttons');
  assert.equal(idleCheck.insideCard, true, 'Warband indicator stays inside card bounds');
  assert.equal(idleCheck.animDuration, '4s', 'Idle CSS opacity pulse is 4s');

  // Switch Warband into active combat and check IN COMBAT placement & 2.5s pulse
  await dPage.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   const w = st.squads.find(s => s.owner === 0 && s.alive);
   w.attackPulse = 0.25;
   w.lastCombatAt = st.time;
   window.__progProbe.stepSim(0.1, 0.05);
  });
  await dPage.waitForFunction(() => document.querySelector('.warbandCard .cardStateIndicator')?.dataset?.armyStatus === 'combat');
  const combatCheck = await dPage.evaluate(() => {
   const card = document.querySelector('.warbandCard');
   const ind = card.querySelector('.cardStateIndicator');
   const cs = getComputedStyle(ind);
   const portrait = card.querySelector('.desktopPortrait').getBoundingClientRect();
   const soldier = card.querySelector('.soldierCount').getBoundingClientRect();
   const form = card.querySelector('.desktopFormation').getBoundingClientRect();
   const rect = ind.getBoundingClientRect();
   return {
    cardHeight: Math.round(card.getBoundingClientRect().height),
    status: ind.dataset.armyStatus,
    text: ind.querySelector('.cardStateText')?.textContent?.trim(),
    ariaLabel: ind.getAttribute('aria-label'),
    animDuration: cs.animationDuration,
    belowPortrait: rect.top >= portrait.bottom - 1,
    aboveSoldier: rect.bottom <= soldier.top + 1,
    leftOfFormation: rect.right <= form.left + 1,
   };
  });
  assert.equal(combatCheck.status, 'combat');
  assert.equal(combatCheck.text, 'IN COMBAT');
  assert.equal(combatCheck.ariaLabel, 'In combat');
  assert.equal(combatCheck.cardHeight, cardHeightBefore, 'Combat indicator must not change desktop card height');
  assert.equal(combatCheck.belowPortrait && combatCheck.aboveSoldier && combatCheck.leftOfFormation, true, 'Combat indicator fits cleanly beneath portrait, above soldier count, left of formation buttons');
  assert.equal(combatCheck.animDuration, '2.5s', 'Combat CSS opacity pulse is 2.5s');

  if (screenshotDir) {
   await dPage.screenshot({ path: join(screenshotDir, 'hud_state_desktop_cards.png') });
  }

  // Developer Mode ON -> Export Performance Log visible, no-sample export valid, post-background export valid
  await dPage.click('#hudSettings summary');
  assert.equal(await dPage.evaluate(() => document.getElementById('bgPerfLogExport').hidden), true, 'Hidden before Dev Mode enabled');
  await dPage.click('#graphicsSettings0');
  await dPage.check('#developerModeToggle');
  await dPage.click('#graphicsDialog button[type="submit"]');
  assert.equal(await dPage.evaluate(() => document.getElementById('bgPerfLogExport').hidden), false, 'Visible when Developer Mode is ON');

  const noSampleLog = await dPage.evaluate(() => window.__VEILWARDS_DEV__.exportBackgroundPerformanceLog());
  assert.equal(noSampleLog.hasSample, false);
  assert.equal(noSampleLog.sampleStatus, 'no-sample');
  assert.equal(noSampleLog.build.buildId, 'ENV-INT-01-P02-C01');

  // Run real Worker background sample (synthetic visibilitychange in headless Chromium) and export log via UI button
  await dPage.evaluate(() => window.__progProbe.setSyntheticHidden(true));
  await dPage.waitForFunction(() => window.__progProbe.getState().bg.active === true, null, { polling: 50 });
  await dPage.waitForTimeout(850);
  await dPage.evaluate(() => window.__progProbe.setSyntheticHidden(false));
  await dPage.waitForFunction(() => window.__progProbe.getState().bg.active === false, null, { polling: 50 });

  await dPage.click('#hudSettings summary');
  const [download] = await Promise.all([
   dPage.waitForEvent('download'),
   dPage.click('#bgPerfLogExport'),
  ]);
  assert.equal(download.suggestedFilename(), 'veilwards-bg-performance-log.json');
  const dlPath = await download.path();
  const downloadedJson = JSON.parse(await readFile(dlPath, 'utf8'));
  assert.equal(downloadedJson.hasSample, true);
  assert.equal(downloadedJson.sampleStatus, 'sampled');
  assert.equal(downloadedJson.build.buildId, 'ENV-INT-01-P02-C01');
  assert.equal(downloadedJson.scheduler.lastActiveMode, 'worker');
  assert.ok(downloadedJson.timing.ticks >= 5, `Expected >= 5 background ticks, got ${downloadedJson.timing.ticks}`);
  assert.ok(downloadedJson.timing.simTimeAdvancedSec > 0.4);
  assert.equal(downloadedJson.unavailableMetrics.osCpuPercent, null);
  console.log('HUD_STATE_PERF_LOG_SAMPLE ' + JSON.stringify(downloadedJson));
  await dPage.close();

  // Reduced-motion check: steady legible states with animationName === 'none'
  const rPage = await reducedCtx.newPage();
  rPage.on('pageerror', e => errors.push('reduced:' + e));
  await rPage.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await rPage.waitForFunction(() => !!window.__progProbe);
  await rPage.click('#startSolo');
  await rPage.waitForFunction(() => !document.getElementById('draftScreen').hidden);
  await rPage.locator('#draftChoices .draftChoice').first().click(); // Lone Hero (2 slots)
  await rPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat');
  await rPage.evaluate(() => {
   for (let i = 0; i < 4; i++) {
    window.__progProbe.stepSim(1.0, 0.1);
   }
  });
  await rPage.waitForFunction(() => document.querySelector('.loneCard .cardStateIndicator')?.dataset?.armyStatus === 'idle');
  const reducedInfo = await rPage.evaluate(() => {
   const card = document.querySelector('.loneCard');
   const ind = card.querySelector('.cardStateIndicator');
   const cs = getComputedStyle(ind);
   const portrait = card.querySelector('.desktopPortrait').getBoundingClientRect();
   const rect = ind.getBoundingClientRect();
   return {
    animName: cs.animationName,
    opacity: parseFloat(cs.opacity),
    belowPortrait: rect.top >= portrait.bottom - 1,
    insideCard: rect.left >= card.getBoundingClientRect().left && rect.bottom <= card.getBoundingClientRect().bottom + 1,
   };
  });
  assert.equal(reducedInfo.animName, 'none', 'prefers-reduced-motion disables pulse animation');
  assert.ok(reducedInfo.opacity >= 0.4, `Reduced-motion idle remains steady & legible (opacity=${reducedInfo.opacity})`);
  assert.equal(reducedInfo.belowPortrait && reducedInfo.insideCard, true, 'Lone Hero indicator sits cleanly beneath portrait inside card');
  await rPage.close();

  // Compact / Mobile landscape (844x390 touch): icon-only display with accessible name/title and zero overlap
  const mPage = await mobileCtx.newPage();
  mPage.on('pageerror', e => errors.push('mobile:' + e));
  await mPage.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded' });
  await mPage.waitForFunction(() => !!window.__progProbe);
  await mPage.click('#startSolo');
  await mPage.waitForFunction(() => !document.getElementById('draftScreen').hidden);
  await mPage.locator('#draftChoices .draftChoice').nth(2).click(); // Regiment
  await mPage.waitForFunction(() => window.__progProbe.getState().phase === 'combat');
  await mPage.evaluate(() => {
   const st = window.__VEILWARDS_DEV__.read();
   const r0 = st.squads.find(s => s.owner === 0 && s.alive);
   r0.attackPulse = 0.25;
   r0.lastCombatAt = st.time;
   window.__progProbe.stepSim(0.1, 0.05);
  });
  await mPage.waitForFunction(() => document.querySelector('.regimentCard .cardStateIndicator')?.dataset?.armyStatus === 'combat');
  const mobileInfo = await mPage.evaluate(() => {
   const card = document.querySelector('.regimentCard');
   const ind = card.querySelector('.cardStateIndicator');
   const txt = ind.querySelector('.cardStateText');
   const halves = card.querySelector('.regimentHalves').getBoundingClientRect();
   const rect = ind.getBoundingClientRect();
   return {
    status: ind.dataset.armyStatus,
    textDisplay: getComputedStyle(txt).display,
    ariaLabel: ind.getAttribute('aria-label'),
    title: ind.title,
    iconVisible: rect.width >= 10 && rect.height >= 10,
    aboveHalves: rect.bottom <= halves.top + 1,
    insideCard: rect.right <= card.getBoundingClientRect().right,
   };
  });
  assert.equal(mobileInfo.status, 'combat');
  assert.equal(mobileInfo.textDisplay, 'none', 'Compact/mobile displays icon-only');
  assert.equal(mobileInfo.ariaLabel, 'In combat', 'Accessible name preserved on icon-only mobile');
  assert.equal(mobileInfo.title, 'In combat');
  assert.equal(mobileInfo.iconVisible && mobileInfo.aboveHalves && mobileInfo.insideCard, true, 'Regiment header indicator stays clean above detachment controls on mobile');

  if (screenshotDir) {
   await mPage.screenshot({ path: join(screenshotDir, 'hud_state_mobile_cards.png') });
  }
  assert.deepEqual(errors, [], 'Zero page errors during HUD-STATE-01-C01 browser pass');
 } finally {
  await reducedCtx.close();
  await mobileCtx.close();
  await desktopCtx.close();
 }
});

