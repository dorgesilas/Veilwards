import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {after,before,test} from 'node:test';
import {chromium,fixtureBoot,launchOptions} from './silhouette-fixture.mjs';

const three=process.env.THREE_BUILD_DIR||dirname(createRequire(import.meta.url).resolve('three'));
const dist=new URL('../dist/',import.meta.url).pathname;

// Real browser RTCPeerConnection + RTCDataChannel transport implementing Trystero's
// { joinRoom, selfId } contract over a local loopback HTTP signaling relay (substituting
// only for public internet Nostr relays while running real Chromium WebRTC DataChannels).
const localWebRtcTransportJs=`
const selfId = 'peer-' + Math.random().toString(16).slice(2, 10);
window.__webrtcStats = { peersConnected: 0, dcMessagesSent: 0, dcMessagesReceived: 0, iceStates: {} };

export { selfId };

export function joinRoom(_config, roomCode) {
 const peers = new Map(); // peerId -> { pc, dc, ready, queue }
 const actions = new Map(); // name -> { send, onMessage }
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
    if (act && typeof act.onMessage === 'function') {
     act.onMessage(msg.d, { peerId: remoteId });
    }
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
  pc.onconnectionstatechange = () => {
   window.__webrtcStats.iceStates[remoteId] = pc.connectionState;
  };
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
   // Deterministic tie-breaker: lexicographically smaller ID initiates WebRTC offer.
   if (selfId < from) ensurePeer(from, true);
  } else if (msg.kind === 'offer') {
   const entry = ensurePeer(from, false);
   await entry.pc.setRemoteDescription(msg.payload);
   const answer = await entry.pc.createAnswer();
   await entry.pc.setLocalDescription(answer);
   await sig({ op: 'relay', to: from, kind: 'answer', payload: entry.pc.localDescription.toJSON() });
  } else if (msg.kind === 'answer') {
   const entry = peers.get(from);
   if (entry && entry.pc.signalingState === 'have-local-offer') {
    await entry.pc.setRemoteDescription(msg.payload);
   }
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

 async function pollLoop() {
  if (closed) return;
  try {
   const res = await sig({ op: 'poll' });
   if (res && Array.isArray(res.events)) {
    for (const ev of res.events) await handleSignal(ev);
   }
  } catch {}
  if (!closed) pollTimer = setTimeout(pollLoop, 30);
 }

 sig({ op: 'join' }).then(res => {
  if (res && Array.isArray(res.peers)) {
   for (const remoteId of res.peers) {
    if (remoteId !== selfId && selfId < remoteId) ensurePeer(remoteId, true);
   }
  }
  pollLoop();
 });

 const roomApi = {
  makeAction(name) {
   const act = {
    onMessage: null,
    send(data, opts) {
     const raw = JSON.stringify({ a: name, d: data });
     const target = typeof opts === 'string' ? opts : opts?.target;
     const targets = target ? [target] : [...peers.keys()];
     for (const pid of targets) {
      const entry = peers.get(pid);
      if (!entry) continue;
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
   sig({ op: 'leave' }).catch(() => {});
   for (const entry of peers.values()) {
    try { entry.dc?.close(); } catch {}
    try { entry.pc.close(); } catch {}
   }
   peers.clear();
   return Promise.resolve();
  }
 };
 return roomApi;
}
`;

const probeJs=`
 const __origScheduleFrame = scheduleFrame;
 scheduleFrame = () => setTimeout(__origScheduleFrame, 300);
 window.__coopProbe = {
  getNet: () => ({ mode: net.mode, slot: net.slot, room: net.room, members: net.members.length, recvCount: net.recvCount, frameFatal: net.frameFatal || null, lastFrameFailure: lastFrameFailure || null }),
  getMap: () => ({ activeMapId, W, H, campaignNodeId: state?.campaignNodeId || null }),
  getState: () => ({
   phase: state?.phase, ended: !!state?.ended, win: !!state?.win,
   campaignNodeId: state?.campaignNodeId || null,
   squads: (state?.squads || []).map(s => ({ id: s.id, owner: s.owner, alive: s.alive, lifecycle: s.lifecycle, x: Math.round(s.x*10)/10, z: Math.round(s.z*10)/10, routeLen: s.route?.length || 0, lastMoveSeq: s.lastMoveSeq || 0 }))
  }),
  getCampaign: () => act1Campaign ? ({
   active: !!act1Campaign.active,
   isGuestMirror: !!act1Campaign.isGuestMirror,
   occupancyMode: act1Campaign.occupancyMode || 'shared',
   activeNodeId: act1Campaign.activeNodeId || act1Campaign.viewerNodeId,
   activationSeq: act1Campaign.activationSeq || 1,
   ownerNode: { ...act1Campaign.ownerNode },
   viewerNodeId: act1Campaign.viewerNodeId,
   unlockedNodes: [...act1Campaign.unlockedNodes],
   wipedOwners: [...(act1Campaign.wipedOwners || [])],
   standbyOwners: [...(act1Campaign.standbyOwners || [])],
   disconnectedOwners: [...(act1Campaign.disconnectedOwners || [])],
   departureReadyOwners: [...(act1Campaign.departureReadyOwners || [])],
   walletByOwner: { ...act1Campaign.walletByOwner },
   actComplete: !!act1Campaign.actComplete,
   departed: !!act1Campaign.departed,
   ended: !!act1Campaign.ended,
   win: !!act1Campaign.win
  }) : null,
  assignGroup: (n, ids) => { replaceViewerSelection(ids, ids[0]); return assignControlGroup(n); },
  getControlGroup: (n) => controlGroupMembers(n),
  issueMove: (id, x, z) => { replaceViewerSelection([id], id); return issueArmedBattlefieldOrder({ type: 'move', x, z }); },
  hostStepSim: (seconds, dt = 0.05) => {
   let rem = seconds;
   while (rem > 1e-9) { const d = Math.min(dt, rem); update(d, d); rem -= d; }
   syncHUD(); render();
   if (net.mode === 'host') sendSnapshot();
  },
  hostCompleteBeachheadRidge: () => {
   withCampaignNodeContext('beachhead', () => {
    for (const e of state.enemies.filter(e => e.pcObjectiveId === 'bh-ridge' && e.hp > 0)) hurt(e, 9999);
    for (const s of state.squads.filter(s => s.owner === 0)) { s.x = 21; s.z = 10; s.route = []; s.lastCombatAt = -999; }
   });
   for (let i = 0; i < 200; i++) update(0.05, 0.05);
   syncHUD(); render(); sendSnapshot();
  },
  hostPositionOwnerAt: (owner, nodeId, x, z) => {
   withCampaignNodeContext(nodeId, () => {
    let i = 0;
    for (const s of state.squads.filter(s => !s.retired && s.owner === owner)) {
     s.x = x + (i % 2) * 0.35; s.z = z; s.route = []; s.moveVelocity = 0; s.lastCombatAt = -999; i++;
    }
    act1Campaign.arrivalGuard = null;
    act1Campaign.arrivalGuardByOwner[owner] = null;
   });
   syncHUD(); render(); sendSnapshot();
  },
  hostWipeOwner: (owner) => {
   const nodeId = act1Campaign.activeNodeId || act1Campaign.ownerNode[owner];
   withCampaignNodeContext(nodeId, () => {
    for (const s of state.squads.filter(s => !s.retired && s.owner === owner)) {
     s.alive = false; s.hp = 0; s.lifecycle = 'respawning'; s.respawnRemaining = 9; s.dbnoRemaining = 0;
    }
    refreshCampaignOwnerWipeStates();
   });
   syncHUD(); render(); sendSnapshot();
  },
  hostUnlockOutpostAndCompleteMandatory: () => {
   if (!act1Campaign.unlockedNodes.includes('eastern_front')) act1Campaign.unlockedNodes.push('eastern_front');
   act1Campaign.walletByOwner[0] = Math.max(act1Campaign.walletByOwner[0] || 0, 30);
   campaignSyncSharedWalletsToNode();
   ensureCampaignNodeContext('eastern_front');
   withCampaignNodeContext('eastern_front', () => {
    for (const e of state.enemies.filter(e => (e.pcObjectiveId === 'fo-gate' || e.pcObjectiveId === 'fo-citadel') && e.hp > 0)) hurt(e, 9999);
    for (const obj of state.pointControl.objectives) {
     if (obj.role === 'mandatory' || obj.required) { obj.progress = obj.capacity; obj.owner = 'friendly'; obj.completed = true; }
    }
   });
   syncHUD(); render(); sendSnapshot();
  }
 };
`;

let server, baseUrl, hostBrowser, guestBrowser;
const signalRooms = new Map(); // room -> Map(peerId -> eventQueue[])

function signalRelay(req, res) {
 let raw = '';
 req.on('data', c => raw += c);
 req.on('end', () => {
  const body = JSON.parse(raw || '{}');
  const { room, from, op, to, kind, payload } = body;
  if (!signalRooms.has(room)) signalRooms.set(room, new Map());
  const members = signalRooms.get(room);
  if (op === 'join') {
   const existing = [...members.keys()];
   members.set(from, []);
   for (const pid of existing) {
    if (pid !== from) members.get(pid)?.push({ from, kind: 'peer-present' });
   }
   res.writeHead(200, { 'content-type': 'application/json' });
   res.end(JSON.stringify({ peers: existing }));
  } else if (op === 'relay') {
   members.get(to)?.push({ from, kind, payload });
   res.writeHead(200, { 'content-type': 'application/json' });
   res.end(JSON.stringify({ ok: true }));
  } else if (op === 'poll') {
   const q = members.get(from) || [];
   members.set(from, []);
   res.writeHead(200, { 'content-type': 'application/json' });
   res.end(JSON.stringify({ events: q }));
  } else if (op === 'leave') {
   members.delete(from);
   for (const q of members.values()) q.push({ from, kind: 'peer-left' });
   res.writeHead(200, { 'content-type': 'application/json' });
   res.end(JSON.stringify({ ok: true }));
  } else {
   res.writeHead(400); res.end();
  }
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
  .replace(endFooter, `${probeJs}\n${boot}\n})();`);
 const patchedIndex = indexHtml
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/three.module.js');

 server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/signal' && req.method === 'POST') return signalRelay(req, res);
  if (url === '/' || url === '/index.html') {
   res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
   res.end(patchedIndex);
  } else if (url === '/game3d.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(patchedEngine);
  } else if (url === '/p2p_transport.mjs') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(localWebRtcTransportJs);
  } else if (url === '/three/three.module.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(threeJs);
  } else if (url === '/three/three.core.js') {
   res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
   res.end(threeCoreJs);
  } else if (url === '/favicon.ico') {
   res.writeHead(204); res.end();
  } else {
   console.error('act1-coop unexpected 404:', url);
   res.writeHead(404); res.end('Not found');
  }
 });
 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 baseUrl = `http://127.0.0.1:${server.address().port}`;
 [hostBrowser, guestBrowser] = await Promise.all([
  chromium.launch(launchOptions),
  chromium.launch(launchOptions)
 ]);
});

after(async () => {
 await Promise.all([hostBrowser?.close(), guestBrowser?.close()]);
 if (server) await new Promise(resolve => server.close(resolve));
});

test('CAM-ARCH-01-C01 Chromium WebRTC Co-op: shared battlefield party travel, Guest inner-circle trigger, Host standby + Guest Resume Playing, wiped recovery, and Host departure', async () => {
 const hostCtx = await hostBrowser.newContext({ viewport: { width: 800, height: 450 } });
 const guestCtx = await guestBrowser.newContext({ viewport: { width: 800, height: 450 } });
 const hostPage = await hostCtx.newPage();
 const guestPage = await guestCtx.newPage();
 const errors = [];
 for (const [tag, p] of [['host', hostPage], ['guest', guestPage]]) {
  p.on('pageerror', e => { console.error(`${tag} pageerror:`, e.message); errors.push(`${tag} pageerror: ${e.message}`); });
  p.on('console', async m => {
   if (m.type() === 'error') { console.error(`${tag} console.error:`, m.text()); errors.push(`${tag} console.error: ${m.text()}`); }
   else if (m.type() === 'warning' && m.text().includes('Frame failure')) {
    const vals = await Promise.all(m.args().map(a => a.jsonValue().catch(() => String(a))));
    console.error(`${tag} FRAME FAILURE:`, JSON.stringify(vals));
    errors.push(`${tag} ${JSON.stringify(vals)}`);
   }
  });
 }

 await Promise.all([
  hostPage.goto(baseUrl, { waitUntil: 'domcontentloaded' }),
  guestPage.goto(baseUrl, { waitUntil: 'domcontentloaded' })
 ]);
 await Promise.all([
  hostPage.waitForFunction(() => !!window.__coopProbe, null, { timeout: 30000 }),
  guestPage.waitForFunction(() => !!window.__coopProbe, null, { timeout: 30000 })
 ]);

 // 1) Host creates room -> Guest joins via real RTCPeerConnection + RTCDataChannel!
 await hostPage.click('#startMultiplayer');
 await hostPage.click('#hostRoom');
 await hostPage.waitForFunction(() => window.__coopProbe.getNet().mode === 'host', null, { timeout: 10000 });
 const roomCode = await hostPage.evaluate(() => window.__coopProbe.getNet().room);
 assert.match(roomCode, /^[A-F0-9]{6}$/, 'valid 6-char hex room code generated');

 await guestPage.click('#startMultiplayer');
 await guestPage.fill('#roomCode', roomCode);
 await guestPage.click('#joinRoom');
 await guestPage.waitForFunction(() => window.__coopProbe.getNet().mode === 'guest', null, { timeout: 12000 });
 await hostPage.waitForFunction(() => window.__coopProbe.getNet().members === 2, null, { timeout: 10000 });

 const rtcHost = await hostPage.evaluate(() => window.__webrtcStats);
 const rtcGuest = await guestPage.evaluate(() => window.__webrtcStats);
 assert.ok(rtcHost.peersConnected >= 1 && rtcGuest.peersConnected >= 1, 'real RTCPeerConnection DataChannel opened');

 // 2) Host clicks "✦ Start Act I Campaign (Co-op)" -> BOTH tabs enter shared Beachhead (41x21)!
 await hostPage.click('#beginOnlineCampaign');
 await hostPage.waitForFunction(() => window.__coopProbe.getMap().campaignNodeId === 'beachhead', null, { timeout: 10000 });
 await guestPage.waitForFunction(() => window.__coopProbe.getMap().campaignNodeId === 'beachhead' && !document.getElementById('campaignPanel').hidden, null, { timeout: 10000 });
 assert.equal((await hostPage.evaluate(() => window.__coopProbe.getMap())).W, 41);
 assert.equal((await guestPage.evaluate(() => window.__coopProbe.getMap())).W, 41);

 // 3) Guest assigns persistent control group 1 ([2,3]) and issues an RTS move over WebRTC
 const startS2X = (await hostPage.evaluate(() => window.__coopProbe.getState().squads.find(u => u.id === 2)?.x)) ?? 0;
 await guestPage.evaluate(() => {
  window.__coopProbe.assignGroup(1, [2, 3]);
  window.__coopProbe.issueMove(2, 14, 10);
 });
 await hostPage.waitForFunction(() => {
  const s = window.__coopProbe.getState().squads.find(u => u.id === 2);
  return s && (s.lastMoveSeq > 0 || s.routeLen > 0);
 }, null, { timeout: 10000 });
 await hostPage.evaluate(() => window.__coopProbe.hostStepSim(3));
 const movedS2 = (await hostPage.evaluate(() => window.__coopProbe.getState().squads.find(u => u.id === 2)));
 assert.ok(movedS2 && movedS2.x > startS2X + 0.5, `Guest move executed authoritatively on Host (start=${startS2X}, now=${movedS2?.x})`);

 // 4) Host clears Beachhead mandatory ridge -> Route Selection opens on BOTH clients; Host & Guest vote Wilderness A over real WebRTC!
 await hostPage.evaluate(() => window.__coopProbe.hostCompleteBeachheadRidge());
 await Promise.all([
  hostPage.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 10000 }),
  guestPage.waitForSelector('#routeSelectionOverlay:not([hidden])', { state: 'visible', timeout: 10000 })
 ]);
 await hostPage.click('[data-route-choice="wilderness_a"]');
 await hostPage.click('#routeConfirmBtn');
 await guestPage.click('[data-route-choice="wilderness_a"]');
 await guestPage.click('#routeConfirmBtn');
 await Promise.all([
  hostPage.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true && window.__coopProbe.getCampaign()?.unlockedNodes.includes('wilderness_a'), null, { timeout: 10000 }),
  guestPage.waitForFunction(() => document.getElementById('routeSelectionOverlay')?.hidden === true && window.__coopProbe.getCampaign()?.unlockedNodes.includes('wilderness_a'), null, { timeout: 10000 })
 ]);

 // 5) CA-02 Shared Party Extraction: Guest alone inside inner circle while Host is away -> Host sees blocker "P1", travel disabled on BOTH!
 await hostPage.evaluate(() => window.__coopProbe.hostPositionOwnerAt(1, 'beachhead', 37, 10));
 await hostPage.waitForFunction(() => document.getElementById('campaignPanel')?.textContent?.includes('Waiting on: P1'), null, { timeout: 10000 });
 assert.equal(await hostPage.evaluate(() => document.querySelector('#campaignPanel button[data-travel-target="wilderness_a"]')?.disabled), true, 'Host travel blocked while Host armies outside rally');
 assert.equal(await guestPage.evaluate(() => document.querySelector('#campaignPanel button[data-travel-target="wilderness_a"]')?.disabled), true, 'Guest travel always disabled (host-only)');

 // Host moves into outer rally zone (33.5, 10 — outside inner circle 2.2, inside rally 5.5) while Guest stays in inner circle -> Host travel enables!
 await hostPage.evaluate(() => window.__coopProbe.hostPositionOwnerAt(0, 'beachhead', 33.5, 10));
 await hostPage.waitForFunction(() => {
  const btn = document.querySelector('#campaignPanel button[data-travel-target="wilderness_a"]');
  return btn && !btn.disabled;
 }, null, { timeout: 10000 });
 assert.equal(await guestPage.evaluate(() => document.querySelector('#campaignPanel button[data-travel-target="wilderness_a"]')?.disabled), true, 'Guest travel stays disabled even when party ready');

 // Host clicks "→ Wilderness A" -> BOTH Host and Guest transition atomically to Wilderness A (55x25), activationSeq=2, Guest preserves control group 1!
 await hostPage.click('#campaignPanel button[data-travel-target="wilderness_a"]');
 await Promise.all([
  hostPage.waitForFunction(() => window.__coopProbe.getMap().campaignNodeId === 'wilderness_a' && window.__coopProbe.getMap().W === 55, null, { timeout: 10000 }),
  guestPage.waitForFunction(() => window.__coopProbe.getMap().campaignNodeId === 'wilderness_a' && window.__coopProbe.getMap().W === 55, null, { timeout: 10000 })
 ]);
 assert.equal((await guestPage.evaluate(() => window.__coopProbe.getCampaign())).activationSeq, 2, 'Guest synced activationSeq=2');
 assert.deepEqual(await guestPage.evaluate(() => window.__coopProbe.getControlGroup(1)), [2, 3], 'Guest persistent control group 1 survives shared party travel');

 // 6) CA-06 Host-Managed Standby -> Travel while Guest in Standby -> Guest clicks "▶ Resume Playing" on Eastern Front!
 await hostPage.waitForFunction(() => !!document.querySelector('#campaignPanel button[data-camp-standby="1"]'), null, { timeout: 10000 });
 await hostPage.click('#campaignPanel button[data-camp-standby="1"]');
 await guestPage.waitForFunction(() => !!document.getElementById('campResumeStandbyBtn'), null, { timeout: 10000 });
 assert.equal(await hostPage.evaluate(() => window.__coopProbe.getState().squads.filter(s => s.owner === 1).length), 0, 'Standby Guest armies removed from battlefield');

 // Unlock Eastern Front and travel with Host alone while Guest is in standby!
 await hostPage.evaluate(() => {
  window.__coopProbe.hostUnlockOutpostAndCompleteMandatory();
  window.__coopProbe.hostPositionOwnerAt(0, 'wilderness_a', 50, 12);
 });
 await hostPage.waitForFunction(() => !document.querySelector('#campaignPanel button[data-travel-target="eastern_front"]')?.disabled, null, { timeout: 10000 });
 await hostPage.click('#campaignPanel button[data-travel-target="eastern_front"]');
 await Promise.all([
  hostPage.waitForFunction(() => window.__coopProbe.getMap().campaignNodeId === 'eastern_front', null, { timeout: 10000 }),
  guestPage.waitForFunction(() => window.__coopProbe.getMap().campaignNodeId === 'eastern_front' && !!document.getElementById('campResumeStandbyBtn'), null, { timeout: 10000 })
 ]);
 // Guest clicks "▶ Resume Playing" -> armies redeploy at Eastern Front starting flag!
 await guestPage.click('#campResumeStandbyBtn');
 await hostPage.waitForFunction(() => window.__coopProbe.getState().squads.filter(s => s.owner === 1).length === 2, null, { timeout: 10000 });
 await guestPage.waitForFunction(() => !document.getElementById('campResumeStandbyBtn') && window.__coopProbe.getState().squads.filter(s => s.owner === 1).length === 2, null, { timeout: 10000 });

 // 7) CA-04 Wiped player recovery at Eastern Front Military Camp!
 await hostPage.evaluate(() => window.__coopProbe.hostWipeOwner(1));
 await guestPage.waitForFunction(() => document.getElementById('campaignPanel').textContent.includes('All your armies are defeated'), null, { timeout: 15000 });
 await hostPage.evaluate(() => window.__coopProbe.hostPositionOwnerAt(0, 'eastern_front', 7, 15)); // Eastern Front Military Camp
 await hostPage.waitForFunction(() => {
  const btn = document.querySelector('#campaignPanel button[data-camp-paid-recovery="1"]');
  return btn && !btn.disabled;
 }, null, { timeout: 15000 });
 const hostGoldBefore = (await hostPage.evaluate(() => window.__coopProbe.getCampaign())).walletByOwner[0];
 await hostPage.click('#campaignPanel button[data-camp-paid-recovery="1"]');
 await guestPage.waitForFunction(() => {
  const s2 = window.__coopProbe.getState().squads.find(u => u.id === 2);
  return s2?.alive === true;
 }, null, { timeout: 15000 });
 const hostGoldAfter = (await hostPage.evaluate(() => window.__coopProbe.getCampaign())).walletByOwner[0];
 assert.equal(hostGoldAfter, hostGoldBefore - 15, 'Host paid exactly 15g for Paid Reinforcement Recovery');
 // Confirm Guest's remaining army (id=3) naturally completes its resumed respawn countdown!
 await hostPage.evaluate(() => window.__coopProbe.hostStepSim(10));
 await guestPage.waitForFunction(() => {
  const s3 = window.__coopProbe.getState().squads.find(u => u.id === 3);
  return s3?.alive === true;
 }, null, { timeout: 15000 });

 // 8) Host-authorized Act I Departure at fo-departure on Eastern Front
 await hostPage.evaluate(() => {
  window.__coopProbe.hostStepSim(0.2);
  window.__coopProbe.hostPositionOwnerAt(0, 'eastern_front', 47, 12);
  window.__coopProbe.hostPositionOwnerAt(1, 'eastern_front', 47, 12);
 });
 await hostPage.waitForFunction(() => !document.getElementById('campCompleteActBtn')?.disabled, null, { timeout: 15000 });
 assert.equal(await guestPage.evaluate(() => document.getElementById('campCompleteActBtn')?.disabled), true, 'Guest cannot unilaterally trigger Act I departure');
 await hostPage.click('#campCompleteActBtn');
 await Promise.all([
  hostPage.waitForFunction(() => window.__coopProbe.getState().ended && window.__coopProbe.getState().win && !document.getElementById('endOverlay').hidden, null, { timeout: 15000 }),
  guestPage.waitForFunction(() => window.__coopProbe.getState().ended && window.__coopProbe.getState().win && !document.getElementById('endOverlay').hidden, null, { timeout: 15000 })
 ]);

 const finalRtcHost = await hostPage.evaluate(() => window.__webrtcStats);
 const finalRtcGuest = await guestPage.evaluate(() => window.__webrtcStats);
 assert.ok(finalRtcHost.dcMessagesSent >= 5 && finalRtcGuest.dcMessagesReceived >= 5, 'real WebRTC DataChannel traffic flowed Host -> Guest');
 assert.ok(finalRtcGuest.dcMessagesSent >= 3 && finalRtcHost.dcMessagesReceived >= 3, 'real WebRTC DataChannel traffic flowed Guest -> Host');
 assert.deepEqual(errors, [], `zero browser page/console errors (got: ${errors.join('; ')})`);

 console.log('WebRTC DataChannel stats:', JSON.stringify({ host: finalRtcHost, guest: finalRtcGuest }));
 await hostCtx.close();
 await guestCtx.close();
});

test('CAM-ARCH-01-C01 Mobile Touch Viewport: minimal Standby and Resume Playing controls work cleanly via touch without errors', async () => {
 const hostCtx = await hostBrowser.newContext({ viewport: { width: 800, height: 450 } });
 const mobileGuestCtx = await guestBrowser.newContext({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true
 });
 try {
  const hostPage = await hostCtx.newPage();
  const guestPage = await mobileGuestCtx.newPage();
  const errors = [];
  for (const [tag, p] of [['host', hostPage], ['mobile-guest', guestPage]]) {
   p.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`));
   p.on('console', m => { if (m.type() === 'error') errors.push(`${tag} console.error: ${m.text()}`); });
  }
  await Promise.all([
   hostPage.goto(baseUrl, { waitUntil: 'domcontentloaded' }),
   guestPage.goto(baseUrl, { waitUntil: 'domcontentloaded' })
  ]);
  await Promise.all([
   hostPage.waitForFunction(() => !!window.__coopProbe, null, { timeout: 30000 }),
   guestPage.waitForFunction(() => !!window.__coopProbe, null, { timeout: 30000 })
  ]);

  await hostPage.click('#startMultiplayer');
  await hostPage.click('#hostRoom');
  await hostPage.waitForFunction(() => window.__coopProbe.getNet().mode === 'host', null, { timeout: 10000 });
  const roomCode = await hostPage.evaluate(() => window.__coopProbe.getNet().room);

  await guestPage.tap('#startMultiplayer');
  await guestPage.fill('#roomCode', roomCode);
  await guestPage.tap('#joinRoom');
  await guestPage.waitForFunction(() => window.__coopProbe.getNet().mode === 'guest', null, { timeout: 12000 });
  await hostPage.waitForFunction(() => window.__coopProbe.getNet().members === 2, null, { timeout: 10000 });

  await hostPage.click('#beginOnlineCampaign');
  await guestPage.waitForFunction(() => window.__coopProbe.getMap().campaignNodeId === 'beachhead' && !document.getElementById('campaignPanel').hidden, null, { timeout: 10000 });

  // Host puts mobile guest into standby -> mobile guest taps Resume Playing via touch!
  await hostPage.click('#campaignPanel button[data-camp-standby="1"]');
  await guestPage.waitForFunction(() => !!document.getElementById('campResumeStandbyBtn'), null, { timeout: 10000 });
  await guestPage.tap('#campResumeStandbyBtn');
  await hostPage.waitForFunction(() => window.__coopProbe.getState().squads.filter(s => s.owner === 1).length === 2, null, { timeout: 10000 });
  await guestPage.waitForFunction(() => !document.getElementById('campResumeStandbyBtn'), null, { timeout: 10000 });
  assert.deepEqual(errors, [], `zero mobile touch page/console errors (got: ${errors.join('; ')})`);
 } finally {
  await hostCtx.close();
  await mobileGuestCtx.close();
 }
});

