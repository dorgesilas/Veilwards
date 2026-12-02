import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions} from './silhouette-fixture.mjs';

const require=createRequire(import.meta.url);
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const root=process.env.RES01_DIST||new URL('../dist/',import.meta.url).pathname;
const [index,engine,solo]=await Promise.all(['index.html','game3d.mjs',process.env.RES01_SOLO||buildName]
 .map(file=>readFile(join(root,file),'utf8')));
const origin='http://localhost:4173';
const probe=`
 function prepareRescueFixture(){
  const owners=net.mode==='host'?[0,1]:[0];
  startDraft(owners,benchmarkDraftRandom());
  for(const owner of owners)draftPick(owner,'regiment');
  for(const owner of owners){
   const helpers=state.squads.filter(u=>u.owner===owner);
   const coords=owner===0?[[10,8],[11,8]]:[[8,7],[7,7]];
   for(const [i,u] of helpers.entries()){
    [u.x,u.z]=coords[i];
    applyAction(u.id,{type:'tactical',mode:'defend',x:u.x,z:u.z},owner);
   }
   if(!recruit(owner,'hero','vanguard',{position:{x:9,z:owner===0?7:8}}))throw Error('fixture recruit');
   enterArmyDBNO(state.squads.at(-1));
  }
  state.paused=true;renderFlow();syncHUD();render();
 }
 window.rescueFixture={
  prepare:prepareRescueFixture,
  role:()=>net.mode,
  enterRoom(mode,code){if(code)$('roomCode').value=code;return room(mode);},
  code:()=>net.room,
  peers:()=>net.peers.size,
  target:owner=>state.squads.find(u=>u.owner===owner&&armyLifecycle(u)==='dbno')?.id,
  select:()=>replaceViewerSelection(state.squads.filter(u=>u.owner===net.slot&&u.alive).map(u=>u.id)),
  aim(owner){
   render();
   const u=state.squads.find(u=>u.owner===owner&&armyLifecycle(u)==='dbno');
   const p=project(u.x,terrain(u.x,u.z)+.04,u.z),rect=canvas.getBoundingClientRect();
   return {x:p.x+rect.left,y:p.y+rect.top};
  },
  helpers:owner=>state.squads.filter(u=>u.owner===owner&&u.alive).map(u=>({
   id:u.id,assigned:u.assistTargetId??null,pending:u.pendingAssistTargetId??null,
   route:u.route.length,order:u.tacticalOrder?.kind??null
  })),
  settle:()=>updateArmyLifecycles(.05),
  count:id=>state.squads[id]?.rescueHelperCount,
  publish:sendSnapshot
 };
 `;
function withProbe(source){
 const boot=fixtureBoot(source),end=boot+'\n})();';
 assert.ok(source.includes(end));
 return source.replace(end,probe+end);
}

let browser;
before(async()=>{browser=await chromium.launch({...launchOptions,args:[...launchOptions.args,
 '--disable-features=WebRtcHideLocalIpsWithMdns']});});
after(()=>browser?.close());

async function openGame(page,{online=false,signaling,trace=true}={}){
 await page.route(origin+'/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:online?index:withProbe(solo)});
  if(path==='/game3d.mjs')return route.fulfill({contentType:'text/javascript',body:withProbe(engine)});
  if(path==='/p2p_transport.mjs'&&signaling)return route.fulfill({contentType:'text/javascript',body:signaling});
  if(path.startsWith('/core/')){
   const file=join(dirname(require.resolve('@trystero-p2p/core')),path.slice('/core/'.length));
   return route.fulfill({contentType:'text/javascript',body:await readFile(file)});
  }
  return route.abort();
 });
 await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
  const file=join(three,new URL(route.request().url()).pathname.split('/').at(-1));
  return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(file)});
 });
 await page.goto(origin+(trace?(online?'/?rescueTrace=1':'/#res-01'):'/'));
 await page.waitForFunction(()=>!!window.rescueFixture);
}
const desktop={viewport:{width:1200,height:675}};
const landscape={viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2};
async function atMarker(page,owner){
 const p=await page.evaluate(owner=>window.rescueFixture.aim(owner),owner);
 assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,p),'scene',
  'the rendered marker is reachable on the canvas');
 return p;
}
const helpers=(page,owner)=>page.evaluate(owner=>window.rescueFixture.helpers(owner),owner);
const select=page=>page.evaluate(()=>window.rescueFixture.select());

test('desktop battlefield marker issues Assist for both helpers and exports the opt-in log',async t=>{
 const page=await browser.newPage(desktop);t.after(()=>page.close());await openGame(page);
 await page.evaluate(()=>window.rescueFixture.prepare());await select(page);
 const target=await page.evaluate(()=>window.rescueFixture.target(0));
 const p=await atMarker(page,0);
 await page.mouse.click(p.x,p.y);
 assert.deepEqual((await helpers(page,0)).map(h=>[h.assigned,h.route]),[[target,0],[target,0]]);
 await page.evaluate(()=>window.rescueFixture.settle());
 assert.equal(await page.evaluate(id=>window.rescueFixture.count(id),target),2);
 if(await page.locator('#recoverySummary').count())await page.locator('#recoverySummary').click();
 assert.ok(await page.getByRole('button',{name:'Assist with selected'}).isVisible());
 if(await page.locator('#hudSettings').count())await page.locator('#hudSettings > summary').click();
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export rescue log'}).click();
 const file=await download,report=JSON.parse(await readFile(await file.path(),'utf8'));
 assert.equal(file.suggestedFilename(),'veilwards-rescue-log.json');
 assert.deepEqual(report.events.filter(e=>e.type==='manual-assist').map(e=>e.result),['active','active']);
 assert.equal(report.events.filter(e=>e.type==='helper-join').length,2);
});

test('landscape touch taps the visible DBNO marker with no ground movement',async t=>{
 const page=await browser.newPage(landscape);t.after(()=>page.close());await openGame(page,{trace:false});
 await page.evaluate(()=>window.rescueFixture.prepare());await select(page);
 const target=await page.evaluate(()=>window.rescueFixture.target(0));
 const p=await atMarker(page,0);
 await page.touchscreen.tap(p.x,p.y);
 assert.deepEqual((await helpers(page,0)).map(h=>[h.assigned,h.route]),[[target,0],[target,0]]);
 assert.equal(await page.getByRole('button',{name:'Export rescue log'}).isVisible(),false);
});

test('desktop drag and right-click over the marker retain camera and forced ground input',async t=>{
 const page=await browser.newPage(desktop);t.after(()=>page.close());await openGame(page);
 await page.evaluate(()=>window.rescueFixture.prepare());await select(page);
 let p=await atMarker(page,0);
 await page.mouse.move(p.x,p.y);await page.mouse.down();
 await page.mouse.move(p.x+40,p.y+20,{steps:3});await page.mouse.up();
 assert.ok((await helpers(page,0)).every(h=>h.assigned===null&&h.order==='defend'));
 p=await atMarker(page,0);
 await page.mouse.click(p.x,p.y,{button:'right'});
 const result=await helpers(page,0);
 assert.ok(result.every(h=>h.assigned===null));assert.ok(result.some(h=>h.route>0));
});

const turnUrl=process.env.RES01_TURN_URL;
const localSignaling=`
 import {createTopicStrategy,selfId} from '/core/index.mjs';
 const subscriptions=new Map();
 window.receiveRescueSignal=(topic,msg)=>subscriptions.get(topic)?.(topic,msg);
 const join=createTopicStrategy({
  steadyAnnounceIntervalMs:1000,
  init:()=>({}),
  subscribeTopic(_relay,topic,onMessage){
   subscriptions.set(topic,onMessage);
   return ()=>subscriptions.delete(topic);
  },
  publishTopic(_relay,topic,message){return window.publishRescueSignal(topic,message);}
 });
 export {selfId};
 export function joinRoom(config,code,options){
  const iceServers=[{urls:${JSON.stringify(turnUrl)},username:'res01',credential:'res01'}];
  return join({...config,trickleIce:false,rtcConfig:{iceServers,iceTransportPolicy:'relay'}},code,options);
 }
 `;
test('native local WebRTC carries desktop Host and landscape Guest battlefield assistance',
 {skip:turnUrl?false:'Set RES01_TURN_URL to a local TCP TURN test relay'},async t=>{
 const host=await browser.newPage(desktop),guest=await browser.newPage(landscape);
 t.after(()=>Promise.all([host.close(),guest.close()]));
 for(const [page,other] of [[host,guest],[guest,host]]){
  await page.exposeFunction('publishRescueSignal',async(topic,message)=>{
   if(!other.isClosed())await other.evaluate(([topic,message])=>window.receiveRescueSignal?.(topic,message),[topic,message]);
  });
  await page.addInitScript(()=>{
   const Native=window.RTCPeerConnection;
   window.rescuePeers=[];
   window.RTCPeerConnection=class extends Native{
    constructor(...args){super(...args);window.rescuePeers.push(this);}
   };
  });
 }
 await Promise.all([host,guest].map(page=>openGame(page,{online:true,signaling:localSignaling})));
 await host.evaluate(()=>window.rescueFixture.enterRoom('host'));
 const roomCode=await host.evaluate(()=>window.rescueFixture.code());
 await guest.evaluate(code=>window.rescueFixture.enterRoom('guest',code),roomCode);
 try{await guest.waitForFunction(()=>window.rescueFixture.role()==='guest',null,{timeout:25000});}
 catch(error){
  const status=await Promise.all([host,guest].map(page=>page.evaluate(()=>({
   role:window.rescueFixture.role(),room:document.getElementById('netStatus').textContent,
   peers:window.rescuePeers.map(p=>({connection:p.connectionState,gathering:p.iceGatheringState,signaling:p.signalingState,
    candidates:p.localDescription?.sdp.split('\n').filter(line=>line.startsWith('a=candidate'))}))
  }))));
  throw new Error(JSON.stringify(status),{cause:error});
 }
 assert.equal(await host.evaluate(()=>window.rescueFixture.peers()),1);
 for(const page of [host,guest])assert.ok(await page.evaluate(()=>window.rescuePeers.some(peer=>peer.connectionState==='connected')));
 await host.evaluate(()=>window.rescueFixture.prepare());
 await host.evaluate(()=>window.rescueFixture.publish());
 await guest.waitForFunction(()=>window.rescueFixture.target(0)!==undefined);
 const [hostTarget,guestTarget]=await host.evaluate(()=>[window.rescueFixture.target(0),window.rescueFixture.target(1)]);
 await Promise.all([select(host),select(guest)]);
 const hp=await atMarker(host,1);
 await host.mouse.click(hp.x,hp.y);
 assert.deepEqual((await helpers(host,0)).map(h=>h.assigned),[guestTarget,guestTarget]);
 const gp=await atMarker(guest,0);
 await guest.touchscreen.tap(gp.x,gp.y);
 await host.waitForFunction(target=>window.rescueFixture.helpers(1).every(h=>h.assigned===target),hostTarget);
 await host.evaluate(()=>{window.rescueFixture.settle();window.rescueFixture.publish();});
 await guest.waitForFunction(ids=>ids.every(id=>window.rescueFixture.count(id)===2),[hostTarget,guestTarget]);
});
