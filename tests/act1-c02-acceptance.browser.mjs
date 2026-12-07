import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {after,before,test} from 'node:test';
import {chromium,launchOptions} from './silhouette-fixture.mjs';

const DIST_DIR=new URL('../dist/',import.meta.url).pathname;
const THREE_DIR=process.env.THREE_BUILD_DIR||'/tmp/vw-browser-deps/three/build';
const SCREENSHOT_DIR=process.env.CAPTURE_C02_SCREENSHOTS||'';

// Loopback WebRTC DataChannel transport matching the p2p_transport.mjs contract so
// the ACTUAL unpacked dist/Veilwards_v4.49_Itch_Multiplayer.zip index.html and game3d.mjs run unmodified.
const localWebRtcTransportJs=`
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
  if (!closed) pollTimer = setTimeout(pollLoop, 30);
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
   sig({ op: 'leave' });
   for (const e of peers.values()) { try { e.dc?.close(); } catch {} try { e.pc?.close(); } catch {} }
   peers.clear();
  }
 };
}
`;

let server,baseUrl,browser,mpUnpackDir;
const rooms=new Map();

function ensureSignalRoom(code){
 let r=rooms.get(code);
 if(!r){r={peers:new Set(),inbox:new Map()};rooms.set(code,r);}
 return r;
}

async function waitRaf(page,n=4){
 await page.evaluate(count=>new Promise(resolve=>{
  let left=count;
  const tick=()=>{if(--left<=0)resolve();else requestAnimationFrame(tick);};
  requestAnimationFrame(tick);
 }),n);
}

async function openPlayablePage(url,viewport={width:1280,height:720}){
 const context=await browser.newContext({viewport});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e));
 page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
 await page.route('**/*three*js*',route=>{
  const u=route.request().url();
  const fname=u.includes('three.core')?'three.core.js':'three.module.js';
  route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/javascript',body:fs.readFileSync(path.join(THREE_DIR,fname))});
 });
 await page.route('**/*trystero*',route=>{
  route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/javascript',body:localWebRtcTransportJs});
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__,undefined,{timeout:30000});
 return {context,page,errors};
}

before(async()=>{
 // Unpack the ACTUAL compiled Multiplayer ZIP to verify real user-facing files
 mpUnpackDir=fs.mkdtempSync(path.join(os.tmpdir(),'vw-c02-mp-'));
 execFileSync('python3',['-c',`import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])`,
  path.join(DIST_DIR,'Veilwards_v4.49_Itch_Multiplayer.zip'),mpUnpackDir]);

 server=http.createServer((req,res)=>{
  const urlPath=(req.url||'/').split('?')[0];
  if(urlPath==='/signal'&&req.method==='POST'){
   let body='';
   req.on('data',c=>{body+=c;});
   req.on('end',()=>{
    const msg=JSON.parse(body||'{}');
    const r=ensureSignalRoom(msg.room||'default');
    if(msg.op==='join'){
     r.peers.add(msg.from);
     if(!r.inbox.has(msg.from))r.inbox.set(msg.from,[]);
     res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,peers:[...r.peers]}));return;
    }
    if(msg.op==='leave'){
     r.peers.delete(msg.from);r.inbox.delete(msg.from);
     res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true}));return;
    }
    if(msg.op==='relay'){
     const q=r.inbox.get(msg.to);
     if(q)q.push({from:msg.from,kind:msg.kind,payload:msg.payload});
     res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true}));return;
    }
    if(msg.op==='poll'){
     const q=r.inbox.get(msg.from)||[];
     r.inbox.set(msg.from,[]);
     res.writeHead(200,{'Content-Type':'application/json'});
     res.end(JSON.stringify({peers:[...r.peers],messages:q}));return;
    }
    res.writeHead(400);res.end('bad op');
   });
   return;
  }
  if(urlPath==='/solo'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
   fs.createReadStream(path.join(DIST_DIR,'Veilwards_v4.49_Solo.html')).pipe(res);
   return;
  }
  if(urlPath==='/mp/p2p_transport.mjs'){
   res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'});
   res.end(localWebRtcTransportJs);
   return;
  }
  if(urlPath.startsWith('/mp/')){
   const rel=urlPath.slice('/mp/'.length)||'index.html';
   const filePath=path.join(mpUnpackDir,rel);
   if(!fs.existsSync(filePath)){res.writeHead(404);res.end('Not found');return;}
   const ext=path.extname(filePath);
   const ct=ext==='.html'?'text/html; charset=utf-8':ext==='.mjs'||ext==='.js'?'application/javascript; charset=utf-8':'application/octet-stream';
   res.writeHead(200,{'Content-Type':ct});
   fs.createReadStream(filePath).pipe(res);
   return;
  }
  res.writeHead(404);res.end('Not found');
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 baseUrl=`http://127.0.0.1:${server.address().port}`;
 browser=await chromium.launch({...launchOptions,headless:true});
});

after(async()=>{
 if(browser)await browser.close();
 if(server)server.close();
 if(mpUnpackDir)fs.rmSync(mpUnpackDir,{recursive:true,force:true});
});

test('ACT-I-01B-C02 Acceptance 1, 4, 5: unmodified Solo HTML Campaign menu launch, WASD camera, select focus-trap release, and Graphics & Camera sliders',async()=>{
 const {context,page,errors}=await openPlayablePage(`${baseUrl}/solo`);
 try{
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});

 // Start fresh through normal Campaign menu (zero state injection, zero canvas click first)
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel',{state:'visible'});
 await waitRaf(page,2);

 // Turn shadows OFF via real Settings UI button so software WebGL stays brisk during test
 await page.click('#hudSettings > summary');
 await page.click('#shadowBtn');
 await page.click('#hudSettings > summary');
 await waitRaf(page,2);

 // Acceptance 1: WASD immediately moves RTS camera in Campaign
 const p0=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 await page.keyboard.down('KeyD');
 await waitRaf(page,4);
 await page.keyboard.up('KeyD');
 const p1=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 assert.ok(Math.hypot(p1.x-p0.x,p1.y-p0.y)>35,`WASD D immediately pans RTS camera in Campaign (moved ${Math.hypot(p1.x-p0.x,p1.y-p0.y).toFixed(1)}px)`);

 // Shared focus-trap verification: focus HUD <select id="controlGroupAction">, then click battlefield canvas -> WASD MUST work!
 await page.focus('#controlGroupAction');
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'controlGroupAction');
 await page.mouse.click(640,360);
 await waitRaf(page,2);
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'scene','clicking battlefield canvas releases HUD <select> focus');
 const p2=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 await page.keyboard.down('KeyA');
 await waitRaf(page,4);
 await page.keyboard.up('KeyA');
 const p3=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 assert.ok(Math.hypot(p3.x-p2.x,p3.y-p2.y)>35,'WASD works immediately after clicking canvas from a focused HUD <select>');

 // Acceptance 4: Graphics & Camera opened inside Campaign visibly renders BOTH speed sliders (up to 55.5) + Drag Sensitivity
 await page.click('#hudSettings > summary');
 await page.click('#graphicsSettings0');
 await page.waitForSelector('#graphicsDialog[open]',{state:'visible'});
 const menuState=await page.evaluate(()=>{
  const ep=document.getElementById('edgePanSpeed');
  const wp=document.getElementById('wasdPanSpeed');
  const ds=document.getElementById('dragSensitivity');
  return {
   edgeType:ep?.type,edgeMin:Number(ep?.min),edgeMax:Number(ep?.max),edgeVal:ep?.value,
   edgeVis:ep?.getBoundingClientRect().height>0,
   edgeLabel:document.getElementById('edgePanSpeedValue')?.textContent,
   wasdType:wp?.type,wasdMin:Number(wp?.min),wasdMax:Number(wp?.max),wasdVal:wp?.value,
   wasdVis:wp?.getBoundingClientRect().height>0,
   wasdLabel:document.getElementById('wasdPanSpeedValue')?.textContent,
   dragTag:ds?.tagName,dragVis:ds?.getBoundingClientRect().height>0
  };
 });
 assert.equal(menuState.edgeType,'range');
 assert.equal(menuState.edgeMin,6);
 assert.equal(menuState.edgeMax,55.5);
 assert.equal(menuState.edgeVis,true,'Edge pan speed slider is visible in Campaign Graphics & Camera');
 assert.equal(menuState.wasdType,'range');
 assert.equal(menuState.wasdMin,6);
 assert.equal(menuState.wasdMax,55.5);
 assert.equal(menuState.wasdVis,true,'WASD speed slider is visible in Campaign Graphics & Camera');
 assert.equal(menuState.dragTag,'SELECT');
 assert.equal(menuState.dragVis,true,'Drag sensitivity remains visible alongside sliders');

 if(SCREENSHOT_DIR){
  fs.mkdirSync(SCREENSHOT_DIR,{recursive:true});
  await page.screenshot({path:path.join(SCREENSHOT_DIR,'ACT-I-01B-C02_Campaign_Graphics_Menu_Sliders.png')});
 }

 // Acceptance 5: Adjusting both sliders updates readouts and visibly scales Campaign camera speed
 await page.evaluate(()=>{
  const wp=document.getElementById('wasdPanSpeed');
  wp.value='10';wp.dispatchEvent(new Event('input',{bubbles:true}));
  const ep=document.getElementById('edgePanSpeed');
  ep.value='55.5';ep.dispatchEvent(new Event('input',{bubbles:true}));
 });
 assert.equal(await page.textContent('#wasdPanSpeedValue'),'10.0');
 assert.equal(await page.textContent('#edgePanSpeedValue'),'55.5');
 if(SCREENSHOT_DIR){
  await page.evaluate(()=>{
   const dlg=document.getElementById('graphicsDialog');
   dlg.scrollTop=dlg.scrollHeight;
  });
  await page.screenshot({path:path.join(SCREENSHOT_DIR,'ACT-I-01B-C02_Campaign_Graphics_Menu_Drag_And_Confine.png')});
 }
 await page.click('#graphicsDialog button[type="submit"]');
 await waitRaf(page,2);

 const slow0=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 await page.keyboard.down('KeyD');
 await waitRaf(page,4);
 await page.keyboard.up('KeyD');
 const slow1=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 const slowDist=Math.hypot(slow1.x-slow0.x,slow1.y-slow0.y);

 // Raise WASD speed to 55.5 via Graphics & Camera and compare travel distance
 await page.click('#hudSettings > summary');
 await page.click('#graphicsSettings0');
 await page.waitForSelector('#graphicsDialog[open]',{state:'visible'});
 await page.evaluate(()=>{
  const wp=document.getElementById('wasdPanSpeed');
  wp.value='55.5';wp.dispatchEvent(new Event('input',{bubbles:true}));
 });
 assert.equal(await page.textContent('#wasdPanSpeedValue'),'55.5');
 await page.click('#graphicsDialog button[type="submit"]');
 await waitRaf(page,2);

 const fast0=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 await page.keyboard.down('KeyA');
 await waitRaf(page,4);
 await page.keyboard.up('KeyA');
 const fast1=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 const fastDist=Math.hypot(fast1.x-fast0.x,fast1.y-fast0.y);
 assert.ok(fastDist>slowDist*2.2,`WASD speed 55.5 (${fastDist.toFixed(1)}px) moves >2.2x faster than speed 10.0 (${slowDist.toFixed(1)}px)`);

 // Edge-pan at 55.5 also moves camera cleanly when cursor enters right viewport edge
 const ep0=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 await page.mouse.move(640,360);
 await page.mouse.move(1274,360);
 await waitRaf(page,4);
 await page.mouse.move(640,360);
 const ep1=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 assert.ok(Math.hypot(ep1.x-ep0.x,ep1.y-ep0.y)>50,'Edge-pan slider at 55.5 actively pans Campaign camera');

 assert.deepEqual(errors,[],'zero console/page errors');
 }finally{await context.close();}
});

// INT-ACT-I-01-P01: Under NAV-01 allied overlap, marching Bran & Wren on identical coordinates
// (z=10) extends Beachhead round-trip from ~52s to ~67s sim time (~300s real time under SwiftShader).
test('ACT-I-01B-C02 Acceptance 2, 3, 6: unmodified Solo HTML Campaign Lone Hero Focus WASD, exit-to-RTS handoff, and Wilderness node transition',{timeout:480000},async()=>{
 const {context,page,errors}=await openPlayablePage(`${baseUrl}/solo`,{width:960,height:540});
 try{
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel',{state:'visible'});
 await waitRaf(page,2);

 // Use normal HUD Settings buttons: shadows OFF + 2x speed (zero state injection)
 await page.click('#hudSettings > summary');
 await page.click('#shadowBtn');
 await page.click('#speedBtn');
 await page.click('#hudSettings > summary');
 await waitRaf(page,2);

 // Play Beachhead normally: command starting squads Bran & Wren to capture Landing Ridge (21,10)
 await page.evaluate(()=>{
  const dev=window.__VEILWARDS_DEV__,st=dev.read();
  for(const s of st.squads)dev.command(s.id,{type:'move',x:21,z:10});
 });
 await page.waitForFunction(()=>{
  const st=window.__VEILWARDS_DEV__.read();
  return st.pointControl?.objectives?.find(o=>o.id==='bh-ridge')?.completed;
 },undefined,{timeout:240000});

 // Return squads to Landing Camp / West Extraction (4,10) to recruit a Lone Hero via real UI click
 await page.evaluate(()=>{
  const dev=window.__VEILWARDS_DEV__,st=dev.read();
  for(const s of st.squads)dev.command(s.id,{type:'move',x:4,z:10});
 });
 await page.waitForFunction(()=>{
  const b=document.querySelector('[data-camp-recruit="lone:vanguard"]');
  return b&&!b.disabled;
 },undefined,{timeout:180000});
 await page.click('[data-camp-recruit="lone:vanguard"]');
 await waitRaf(page,2);

 const loneId=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone')?.id);
 assert.ok(Number.isInteger(loneId),'recruited Lone Hero via Campaign UI');
 await page.click(`#card-${loneId}`);
 await waitRaf(page,2);

 // Acceptance 2: Entering Hero Focus transfers WASD to actual hero movement
 await page.keyboard.press('KeyF');
 await waitRaf(page,2);
 const hf0=await page.evaluate(()=>{
  const l=window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone');
  return {exitVisible:!document.getElementById('focusExit').hidden,x:l.x,z:l.z};
 });
 assert.equal(hf0.exitVisible,true,'Hero Focus activated on Lone Hero in Beachhead');
 await page.keyboard.down('KeyD');
 await waitRaf(page,6);
 await page.keyboard.up('KeyD');
 const hf1=await page.evaluate(()=>{
  const l=window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone');
  return {x:l.x,z:l.z};
 });
 assert.ok(Math.hypot(hf1.x-hf0.x,hf1.z-hf0.z)>0.25,`Hero Focus WASD moves Lone Hero in Campaign (moved ${Math.hypot(hf1.x-hf0.x,hf1.z-hf0.z).toFixed(3)})`);

 // Acceptance 3: Exiting Hero Focus immediately restores RTS WASD camera movement
 await page.click('#focusExit');
 await waitRaf(page,2);
 assert.equal(await page.evaluate(()=>document.getElementById('focusExit').hidden),true,'Hero Focus exited cleanly');
 const r0=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 await page.keyboard.down('KeyD');
 await waitRaf(page,4);
 await page.keyboard.up('KeyD');
 const r1=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 assert.ok(Math.hypot(r1.x-r0.x,r1.y-r0.y)>30,'Exiting Hero Focus restores RTS WASD camera movement');

 // Acceptance 6: Return Lone Hero to Landing Extraction (4,10) after Hero Focus WASD walked it east, then travel to Wilderness!
 await page.evaluate(id=>window.__VEILWARDS_DEV__.command(id,{type:'move',x:4,z:10}),loneId);
 await page.waitForFunction(()=>{
  const b=document.querySelector('[data-travel-target="wilderness"]');
  return b&&!b.disabled;
 },undefined,{timeout:45000});
 await page.click('[data-travel-target="wilderness"]');
 await waitRaf(page,3);
 assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().campaignNodeId),'wilderness','arrived at Wilderness');

 // RTS WASD works immediately after node transition
 const w0=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 await page.keyboard.down('KeyD');
 await waitRaf(page,4);
 await page.keyboard.up('KeyD');
 const w1=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
 assert.ok(Math.hypot(w1.x-w0.x,w1.y-w0.y)>30,'RTS WASD works after Beachhead -> Wilderness transition');

 // Sliders remain present and functional after node transition
 await page.click('#hudSettings > summary');
 await page.click('#graphicsSettings0');
 await page.waitForSelector('#graphicsDialog[open]',{state:'visible'});
 await page.evaluate(()=>{
  const wp=document.getElementById('wasdPanSpeed');
  wp.value='50';wp.dispatchEvent(new Event('input',{bubbles:true}));
  const ep=document.getElementById('edgePanSpeed');
  ep.value='45';ep.dispatchEvent(new Event('input',{bubbles:true}));
 });
 assert.equal(await page.textContent('#wasdPanSpeedValue'),'50.0');
 assert.equal(await page.textContent('#edgePanSpeedValue'),'45.0');
 await page.click('#graphicsDialog button[type="submit"]');
 await waitRaf(page,2);

 // Hero Focus WASD works after node transition
 const wLoneId=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone')?.id);
 await page.click(`#card-${wLoneId}`);
 await waitRaf(page,2);
 await page.keyboard.press('KeyF');
 await waitRaf(page,2);
 const wh0=await page.evaluate(()=>{
  const l=window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone');
  return {exitVisible:!document.getElementById('focusExit').hidden,x:l.x,z:l.z};
 });
 assert.equal(wh0.exitVisible,true,'Hero Focus activated after Wilderness node transition');
 await page.keyboard.down('KeyW');
 await waitRaf(page,6);
 await page.keyboard.up('KeyW');
 const wh1=await page.evaluate(()=>{
  const l=window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone');
  return {x:l.x,z:l.z};
 });
 assert.ok(Math.hypot(wh1.x-wh0.x,wh1.z-wh0.z)>0.25,'Hero Focus WASD moves Lone Hero after Wilderness node transition');

 await page.click('#focusExit');
 await waitRaf(page,2);
 assert.deepEqual(errors,[],'zero console/page errors across node transition');
 }finally{await context.close();}
});

test('ACT-I-01B-C02 Acceptance 7: unmodified Solo HTML Training Ground RTS WASD and Hero Focus WASD remain functional',async()=>{
 const {context,page,errors}=await openPlayablePage(`${baseUrl}/solo`,{width:960,height:540});
 try{
 await page.waitForSelector('#startTraining',{state:'visible'});
 await page.click('#startTraining');
 await page.waitForSelector('#trainingPanel',{state:'visible'});
 await page.click('#hudSettings > summary');
 await page.click('#shadowBtn');
 await page.click('#hudSettings > summary');
 await waitRaf(page,2);

 const tg0=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(11,0,8));
 await page.keyboard.down('KeyD');
 await waitRaf(page,4);
 await page.keyboard.up('KeyD');
 const tg1=await page.evaluate(()=>window.__VEILWARDS_DEV__.project(11,0,8));
 assert.ok(Math.hypot(tg1.x-tg0.x,tg1.y-tg0.y)>30,'Training Ground RTS WASD pans camera');

 await page.selectOption('#trainingUnit','lone:vanguard');
 await page.click('#trainingPlace');
 await page.mouse.click(480,270);
 await waitRaf(page,2);
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'scene','placing unit on canvas focuses battlefield canvas');

 await page.keyboard.press('KeyF');
 await waitRaf(page,2);
 const h0=await page.evaluate(()=>{
  const l=window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone');
  return {exitVisible:!document.getElementById('focusExit').hidden,x:l?.x,z:l?.z};
 });
 assert.equal(h0.exitVisible,true,'Training Ground Hero Focus entered');
 await page.keyboard.down('KeyD');
 await waitRaf(page,6);
 await page.keyboard.up('KeyD');
 const h1=await page.evaluate(()=>{
  const l=window.__VEILWARDS_DEV__.read().squads.find(s=>s.archetype==='lone');
  return {x:l?.x,z:l?.z};
 });
 assert.ok(Math.hypot(h1.x-h0.x,h1.z-h0.z)>0.25,'Training Ground Hero Focus WASD moves Lone Hero');
 await page.click('#focusExit');
 await waitRaf(page,2);

 assert.deepEqual(errors,[],'zero console/page errors in Training Ground');
 }finally{await context.close();}
});

test('ACT-I-01B-C02 Acceptance 8: unpacked Multiplayer ZIP Host and Guest Campaign controls, WASD, focus release, and speed sliders remain functional',{timeout:120000},async()=>{
 const guestBrowser=await chromium.launch({...launchOptions,headless:true});
 const openWith=async(br,url)=>{
  const context=await br.newContext({viewport:{width:800,height:450}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push('pageerror: '+e));
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
  await page.route('**/*three*js*',route=>{
   const u=route.request().url();
   const fname=u.includes('three.core')?'three.core.js':'three.module.js';
   route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/javascript',body:fs.readFileSync(path.join(THREE_DIR,fname))});
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__,undefined,{timeout:30000});
  return {context,page,errors};
 };
 try{
  const host=await openWith(browser,`${baseUrl}/mp/index.html`);
  await host.page.waitForSelector('#startMultiplayer',{state:'visible'});
  await host.page.evaluate(()=>window.__VEILWARDS_DEV__.setShadows(false));

  const guest=await openWith(guestBrowser,`${baseUrl}/mp/index.html`);
  await guest.page.waitForSelector('#startMultiplayer',{state:'visible'});
  await guest.page.evaluate(()=>window.__VEILWARDS_DEV__.setShadows(false));

  await host.page.click('#startMultiplayer');
  await host.page.waitForSelector('#hostRoom',{state:'visible'});
  await host.page.click('#hostRoom');
  await host.page.waitForFunction(()=>/^[A-F0-9]{6}$/i.test(window.__VEILWARDS_DEV__?.p2p()?.room||''),undefined,{timeout:20000});
  const roomCode=await host.page.evaluate(()=>window.__VEILWARDS_DEV__.p2p().room);

  await guest.page.click('#startMultiplayer');
  await guest.page.fill('#roomCode',roomCode);
  await guest.page.click('#joinRoom');

  // Wait for 2-player WebRTC connection and Host to start Act I Co-op Campaign
  await host.page.waitForFunction(()=>window.__VEILWARDS_DEV__?.p2p()?.members?.length===2,undefined,{timeout:30000});
  await host.page.waitForSelector('#beginOnlineCampaign',{state:'visible'});
  await host.page.click('#beginOnlineCampaign');
  await host.page.waitForSelector('#campaignPanel',{state:'visible'});
  await guest.page.waitForSelector('#campaignPanel',{state:'visible'});

  for(const [label,peer] of [['Host',host],['Guest',guest]]){
   await peer.page.click('#hudSettings > summary');
   await peer.page.click('#graphicsSettings0');
   await peer.page.waitForSelector('#graphicsDialog[open]',{state:'visible'});
   const sliders=await peer.page.evaluate(()=>({
    edgeMax:Number(document.getElementById('edgePanSpeed')?.max),
    wasdMax:Number(document.getElementById('wasdPanSpeed')?.max)
   }));
   assert.equal(sliders.edgeMax,55.5,`${label} Graphics & Camera has 55.5 max edge-pan slider`);
   assert.equal(sliders.wasdMax,55.5,`${label} Graphics & Camera has 55.5 max WASD slider`);
   await peer.page.click('#graphicsDialog button[type="submit"]');
   await waitRaf(peer.page,2);

   // Focus <select id="controlGroupAction">, click canvas, then test WASD
   await peer.page.focus('#controlGroupAction');
   await peer.page.mouse.click(400,225);
   await waitRaf(peer.page,2);
   const c0=await peer.page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
   await peer.page.keyboard.down('KeyD');
   await waitRaf(peer.page,4);
   await peer.page.keyboard.up('KeyD');
   const c1=await peer.page.evaluate(()=>window.__VEILWARDS_DEV__.project(20,0,10));
   assert.ok(Math.hypot(c1.x-c0.x,c1.y-c0.y)>20,`${label} Campaign RTS WASD pans camera cleanly`);
   assert.deepEqual(peer.errors,[],`${label} zero console/page errors`);
  }

  await host.context.close();
  await guest.context.close();
 }finally{
  await guestBrowser.close();
 }
});
