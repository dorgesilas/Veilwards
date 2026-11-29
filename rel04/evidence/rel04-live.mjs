// Exercise the real Trystero v0.26.0 core with a local signaling adapter.
// Usage: TRYSTERO_CORE_DIR=/path/to/core/dist node tools/rel-04-local-webrtc.mjs BASELINE CANDIDATE
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const launchOptions={executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
const fixtureBoot=source=>source.includes('scheduleFrame();\n})();')?'scheduleFrame();':'requestAnimationFrame(frame);';

const require=createRequire(import.meta.url),core=process.env.TRYSTERO_CORE_DIR;
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const roots=process.argv.slice(2);
assert.ok(core&&roots.length===2,'Provide TRYSTERO_CORE_DIR and two built checkouts.');
const url='https://veilwards.test/';
const rtc=process.env.REL04_TURN_URL?{
 iceTransportPolicy:'relay',iceServers:[{urls:process.env.REL04_TURN_URL,username:'veilwards',credential:'local-fixture'}],
}:{iceServers:[]};
const localSignaling=`
import {createTopicStrategy,selfId} from './core/index.mjs';
export {selfId};
const connect=createTopicStrategy({
 init:()=>true,steadyAnnounceIntervalMs:300,
 subscribeTopic(_relay,topic,receive){
  const channel=new BroadcastChannel(topic);
  channel.onmessage=({data})=>receive(topic,data);
  return ()=>channel.close();
 },
 publishTopic(_relay,topic,data){
  const channel=new BroadcastChannel(topic);
  channel.postMessage(data);channel.close();
 }
});
window.testStateSends=[];
export function joinRoom(config,code,options){
 const room=connect({...config,trickleIce:true,rtcConfig:${JSON.stringify(rtc)}},code,options);
 window.testRoom=room;
 const makeAction=room.makeAction.bind(room);
 room.makeAction=key=>{
  const action=makeAction(key);
  if(key==='state'){
   const send=action.send.bind(action);
   action.send=(packet,options)=>{
    const start=window.realNow();
    const row={at:performance.now(),target:options?.target??'*',gameTime:packet.time,
     codeUnits:JSON.stringify(packet).length};
    window.testStateSends.push(row);
    const sent=send(packet,options);
    row.invocationMs=window.realNow()-start;
    sent.then(()=>{row.completedMs=window.realNow()-start;},
     error=>{row.completedMs=window.realNow()-start;row.error=String(error.message||error);});
    return sent;
   };
  }
  return action;
 };
 return room;
}
window.testCache=async()=>{
 const config={appId:'veilwards-local-cache-probe',rtcConfig:{iceServers:[]}};
 const old=connect(config,'ABC123');
 const cachedBefore=connect(config,'ABC123')===old;
 const pending=old.leave();
 const next=connect(config,'ABC123');
 await pending;
 const nextRemainsCached=connect(config,'ABC123')===next;
 await next.leave();
 return {cachedBefore,distinctDuringClose:old!==next,nextRemainsCached};
};
`;
const setup=`
 const measurement=[];
 window.relLive={
  reserve(code){generateCode=()=>code;},
  async load(){await loadP2P();},
  draft(){playerAction({type:'draft',choice:'hero'});},
  view(){return {...window.__VEILWARDS_DEV__.p2p(),phase:state.phase,time:state.time,
   fatal:net.frameFatal,pending:net.snapshotTransfers?.size??Number(net.sending),
   status:$('netStatus').textContent,clock:performance.now(),id:net.localPeer,
   connected:Object.fromEntries(Object.entries(window.testRoom?.getPeers()??{}).map(([id,pc])=>[id,pc.connectionState]))};},
  serialize(){
   for(let i=0;i<80;i++){
    let at=window.realNow();
    const packet=packState();
    const prepare=window.realNow()-at;
    at=window.realNow();
    const json=JSON.stringify(packet),codeUnits=json.length;
    const stringify=window.realNow()-at;
    measurement.push({prepare,stringify,codeUnits,utf8Bytes:new TextEncoder().encode(json).length});
   }
   return measurement;
  },
  capturePace(){
   const original=useGuestState;
   useGuestState=packet=>{
    const start=window.realNow();
    original(packet);
    (window.guestApplies??=[]).push({at:start,applyMs:window.realNow()-start,time:packet.time});
   };
  },
  slow(peer){
   const pc=window.testRoom.getPeers()[peer];
   const dc=window.peerChannels.get(pc);
   if(!dc||dc.readyState!=='open')throw Error('Missing open channel to slow peer');
   const natural=dc.bufferedAmount;
   Object.defineProperty(dc,'bufferedAmount',{configurable:true,get:()=>dc.bufferedAmountLowThreshold+1});
   window.releaseBuffer=()=>{delete dc.bufferedAmount;dc.dispatchEvent(new Event('bufferedamountlow'));};
   return {natural,forced:dc.bufferedAmount,threshold:dc.bufferedAmountLowThreshold,ordered:dc.ordered};
  },
  async context(lost){
   const event=lost?'webglcontextlost':'webglcontextrestored';
   const ready=new Promise(resolve=>canvas.addEventListener(event,e=>resolve(e.isTrusted),{once:true}));
   if(lost){window.contextExtension=renderer.getContext().getExtension('WEBGL_lose_context');window.contextExtension.loseContext();}
   else{await new Promise(resolve=>setTimeout(resolve,80));window.contextExtension.restoreContext();}
   return ready;
  },
  glError(){return renderer.getContext().getError();}
 };
`;

const view=page=>page.evaluate(()=>relLive.view());
const wait=(page,fn,arg)=>page.waitForFunction(fn,arg,{polling:50,timeout:20000});
const step=(page,ms)=>page.evaluate(ms=>stepFrame(ms),ms);
const browser=await chromium.launch({...launchOptions,args:[...launchOptions.args,'--disable-features=WebRtcHideLocalIpsWithMdns']});
const results=[];
try{
 for(const [side,root] of roots.entries()){
  const [html,source]=await Promise.all(['index.html','game3d.mjs'].map(name=>readFile(join(root,'dist',name),'utf8')));
  const end=fixtureBoot(source)+'\n})();';
  assert.ok(source.includes(end));
  const context=await browser.newContext({viewport:{width:400,height:300},ignoreHTTPSErrors:true});
  const errors=[];
  await context.route(url,route=>route.fulfill({contentType:'text/html',body:html}));
  const sizeLine='const wireBytes=JSON.stringify(packet).length;';
  assert.ok(source.includes(sizeLine));
  const instrumented=source.replace(end,setup+end).replace(sizeLine,`
   const sizeStart=window.realNow();
   ${sizeLine}
   (window.guestSizeSamples??=[]).push({ms:window.realNow()-sizeStart,codeUnits:wireBytes});
  `);
  await context.route(url+'game3d.mjs',route=>route.fulfill({contentType:'text/javascript',body:instrumented}));
  await context.route(url+'p2p_transport.mjs',route=>route.fulfill({contentType:'text/javascript',body:localSignaling}));
  await context.route(url+'core/*.mjs',route=>route.fulfill({contentType:'text/javascript',path:join(core,new URL(route.request().url()).pathname.split('/').pop())}));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',route=>route.fulfill({contentType:'text/javascript',
   headers:{'Access-Control-Allow-Origin':'*'},path:join(three,new URL(route.request().url()).pathname.split('/').pop())}));
  await context.addInitScript(()=>{
   const Original=window.RTCPeerConnection,channels=window.peerChannels=new WeakMap();
   window.RTCPeerConnection=class extends Original{
    constructor(...args){super(...args);this.addEventListener('datachannel',e=>channels.set(this,e.channel));}
    createDataChannel(...args){const channel=super.createDataChannel(...args);channels.set(this,channel);return channel;}
   };
   window.realNow=performance.now.bind(performance);
   let elapsed=0;const frames=[];
   performance.now=()=>elapsed;
   requestAnimationFrame=fn=>frames.push(fn);
   window.stepFrame=(ms=20)=>{assertFrame();elapsed+=ms;frames.shift()(elapsed);};
   function assertFrame(){if(frames.length!==1)throw Error('Unexpected rAF queue');}
  });
  async function open(){
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);await wait(page,()=>!!window.relLive);
   await page.evaluate(()=>relLive.capturePace());
   await page.locator('#startMultiplayer').click();
   return page;
  }
  async function joinGuest(){
   const page=await open();
   await page.locator('#roomCode').fill('ABC123');await page.locator('#joinRoom').click();
   await wait(page,()=>relLive.view().mode==='guest');
   return page;
  }
  try{
   const host=await open();
   await host.evaluate(()=>relLive.load());
   const cache=await host.evaluate(()=>testCache());
   assert.deepEqual(cache,{cachedBefore:true,distinctDuringClose:true,nextRemainsCached:true});
   await host.evaluate(()=>relLive.reserve('ABC123'));
   await host.locator('#hostRoom').click();
   await wait(host,()=>relLive.view().mode==='host');
   const healthy=await joinGuest();
   await step(host,270);
   await wait(healthy,()=>relLive.view().recvCount===1);
   await step(healthy,2201);
   await wait(healthy,()=>relLive.view().rttMs!==null);
   const twoPeer=await view(healthy);
   const slow=await joinGuest();
   await host.locator('#beginOnline').click();
   await Promise.all([healthy,slow].map(p=>wait(p,()=>relLive.view().phase==='draft')));
   await Promise.all([host,healthy,slow].map(p=>p.evaluate(()=>relLive.draft())));
   await wait(host,()=>relLive.view().phase==='combat');
   await step(host,270);
   await Promise.all([healthy,slow].map(p=>wait(p,()=>relLive.view().phase==='combat')));
   const before={healthy:await view(healthy),slow:await view(slow),host:await view(host)};
   for(let i=0;i<4;i++)await step(host,270);
   await wait(healthy,n=>relLive.view().recvCount>=n,before.healthy.recvCount+4);
   await wait(slow,n=>relLive.view().recvCount>=n,before.slow.recvCount+4);
   const normal={healthy:await view(healthy),slow:await view(slow),host:await view(host)};
   const buffering=await host.evaluate(id=>relLive.slow(id),normal.slow.id);
   const index=await host.evaluate(()=>testStateSends.length);
   for(let i=0;i<6;i++)await step(host,270);
   const expected=normal.healthy.recvCount+(side===0?1:6);
   await wait(healthy,n=>relLive.view().recvCount>=n,expected);
   const blocked={healthy:await view(healthy),slow:await view(slow),host:await view(host)};
   assert.equal(blocked.healthy.recvCount,expected);
   assert.equal(blocked.slow.recvCount,normal.slow.recvCount);
   assert.equal(blocked.host.pending,1);
   assert.ok(blocked.host.time>normal.host.time);
   await host.evaluate(()=>releaseBuffer());
   await wait(host,()=>relLive.view().pending===0);
   await wait(slow,n=>relLive.view().recvCount>n,normal.slow.recvCount);
   const degradedSends=await host.evaluate(index=>testStateSends.slice(index),index);
   const oldSeat=(await view(slow)).slot;
   await slow.evaluate(()=>document.getElementById('leaveRoom').onclick());
   await wait(host,()=>relLive.view().members.length===2);
   await slow.evaluate(()=>{document.getElementById('roomCode').value='ABC123';document.getElementById('joinRoom').onclick();});
   await wait(slow,()=>relLive.view().mode==='guest'&&relLive.view().phase==='combat');
   assert.equal((await view(slow)).slot,oldSeat);
   const recvBeforeLoss=(await view(healthy)).recvCount;
   assert.equal(await healthy.evaluate(()=>relLive.context(true)),true);
   await step(host,270);await wait(healthy,n=>relLive.view().recvCount>n,recvBeforeLoss);
   assert.equal(await healthy.evaluate(()=>relLive.context(false)),true);
   await step(healthy,270);
   assert.equal(await healthy.evaluate(()=>relLive.glError()),0);
   assert.equal((await view(healthy)).fatal,null);
   const serialization=await host.evaluate(()=>relLive.serialize());
   const applies=await healthy.evaluate(()=>window.guestApplies);
   const sends=await host.evaluate(()=>testStateSends);
   const guestSize=await healthy.evaluate(()=>window.guestSizeSamples);
   const accepted={healthy:await view(healthy),slow:await view(slow),host:await view(host)};
   assert.deepEqual(errors,[]);
   results.push({side:side===0?'baseline':'candidate',cache,twoPeer,normal,blocked,buffering,degradedSends,serialization,guestSize,applies,sends,accepted});
  }finally{await context.close();}
 }
}finally{await browser.close();}
console.log(JSON.stringify(results,null,2));
