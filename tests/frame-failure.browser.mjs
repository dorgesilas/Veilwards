import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,launchOptions} from './silhouette-fixture.mjs';

const require=createRequire(import.meta.url);
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const readBuild=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
const [solo,online,engine]=await Promise.all([buildName,'index.html','game3d.mjs'].map(readBuild));
const origin='http://rel02.veilwards.test';
const end='scheduleFrame();\n})();';
let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());

function instrument(source){
 assert.ok(source.includes(end));
 return source.replace(end,`
 window.rel02={
  start(owners=[0]){
   startDraft(owners,benchmarkDraftRandom());
   if(!draftPick(0,'hero'))throw Error('Hero draft failed');
   if(owners.includes(1)&&!draftPick(1,'hero'))throw Error('Guest draft failed');
   setSelected(0);
  },
  readiness(){
   const dialog=$('frameFailureDialog');
   return {dialog:dialog.open,menu:!$('mainMenu').hidden,focused:document.activeElement.id,
    alpha:fxCtx.globalAlpha,autoClear:renderer.autoClear,target:renderer.getRenderTarget(),
    time:state.time,phase:state.phase};
  },
  schedule(){scheduleFrame();},
  scheduleSpawn(){
   state.queue.unshift({at:state.time+.01,kind:'wisp',side:0,position:{x:4,z:4}});
   return state.nextId;
  },
  spawns(){return {nextId:state.nextId,ids:state.enemies.map(enemy=>enemy.id),queued:state.queue.length};},
  fault(phase,count=1){
   const failure=Error('injected '+phase);
   const fail=()=>{
    if(count>0){count--;throw failure;}
   };
   if(['main-scene','outline-mask','outline-composite'].includes(phase)){
    const original=renderer.render;
    const target={'main-scene':scene,'outline-mask':selectedOutlineMaskScene,'outline-composite':selectedOutlineScreenScene}[phase];
    renderer.render=function(next,...args){
     if(next===target)fail();
     return original.call(this,next,...args);
    };
    return ()=>{renderer.render=original;};
   }
   if(phase==='scene-preparation'){
    const original=drawTerrain;
    drawTerrain=(...args)=>{original(...args);fail();};
    return ()=>{drawTerrain=original;};
   }
   if(phase==='canvas-effects'){
    const original=fxCtx.createRadialGradient;
    fxCtx.createRadialGradient=function(...args){
     if(count>0){fxCtx.save();fxCtx.globalAlpha=.2;}
     fail();return original.apply(this,args);
    };
    return ()=>{fxCtx.createRadialGradient=original;};
   }
   if(phase==='hud'){
    const original=syncHUD;
    syncHUD=()=>{original();fail();};
    return ()=>{syncHUD=original;};
   }
   if(phase==='guest-update'){
    const original=updateGuestPresentation;
    updateGuestPresentation=dt=>{original(dt);fail();};
    return ()=>{updateGuestPresentation=original;};
   }
   const original=phase2UpdateSecondaryArrows;
   phase2UpdateSecondaryArrows=()=>{
    state.beacon-=7;
    fail();
    original();
   };
   return ()=>{phase2UpdateSecondaryArrows=original;};
  },
  transport(mode){
   const player={slot:0,peerId:'host',name:'Host'},visitor={slot:1,peerId:'guest',name:'Guest'};
   net.mode=mode;net.members=[player,visitor];net.slot=mode==='host'?0:1;
   if(mode==='guest'){net.hostPeer='host';state.phase='lobby';}
   else net.peers.set('guest',1);
   const messages=[];
   net.channel={
    makeAction(type){return {send(data){messages.push([type,JSON.parse(JSON.stringify(data))]);return Promise.resolve();}};},
    leave(){}
   };
   configureActions(net.channel);
   return messages;
  },
  receive(type,packet,peerId){net.actions[type].onMessage(packet,{peerId});},
  attemptSend(){sendSnapshot();return sendTargetedSnapshot('guest');},
  setCommandTarget(){
   const squad=state.squads[1];squad.route=[{x:squad.x+1,z:squad.z}];
   return {time:state.time,beacon:state.beacon,route:squad.route,seq:squad.lastMoveSeq??null};
  },
  packet(){return JSON.parse(JSON.stringify(packState()));},
  results(){
   const squad=state.squads[1];
   return {time:state.time,beacon:state.beacon,route:squad?.route??null,seq:squad?.lastMoveSeq??null,
    mode:net.mode,received:net.recvCount};
  }
 };
 `+end);
}
async function newGame(t,{multiplayer=false}={}){
 const page=await browser.newPage({viewport:{width:480,height:270}});
 t.after(()=>page.close());
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},
   body:await readFile(join(three,name))});
 });
 await page.route(origin+'/',route=>route.fulfill({contentType:'text/html',body:multiplayer?online:instrument(solo)}));
 if(multiplayer)await page.route(origin+'/game3d.mjs',route=>route.fulfill({contentType:'text/javascript',body:instrument(engine)}));
 await page.addInitScript(()=>{
  let time=0;
  const queue=[];
  performance.now=()=>time;
  requestAnimationFrame=callback=>queue.push(callback);
  window.frameQueue=()=>queue.length;
  window.stepFrame=(ms=20)=>{
   if(queue.length!==1)throw Error('Unexpected frame queue length '+queue.length);
   time+=ms;queue.shift()(time);
  };
 });
 await page.goto(origin);
 await page.waitForFunction(()=>!!window.rel02,null,{polling:50,timeout:15000});
 return {page,errors};
}

for(const phase of ['scene-preparation','main-scene','outline-mask','outline-composite','canvas-effects','hud']){
 test(phase+' recovers once, escalates a burst and restarts through the menu',async t=>{
  const {page,errors}=await newGame(t);
  const result=await page.evaluate(phase=>{
   const dev=window.__VEILWARDS_DEV__;
   const step=()=>stepFrame(phase==='hud'?160:20);
   rel02.start();step();
   const begin=rel02.readiness().time,restore=rel02.fault(phase);
   step();
   const fault={...dev.runtimeFailure(),queue:frameQueue(),...rel02.readiness()};
   restore();step();
   const recovered=rel02.readiness();
   const persistent=rel02.fault(phase,3);
   step();
   const second={...dev.runtimeFailure(),queue:frameQueue()};
   step();
   const fatal={...dev.runtimeFailure(),queue:frameQueue(),...rel02.readiness()};
   rel02.schedule();rel02.schedule();
   const afterSchedule=frameQueue();
   persistent();
   document.getElementById('leaveFailedFrame').click();
   const menu={...dev.runtimeFailure(),queue:frameQueue(),...rel02.readiness()};
   document.getElementById('startSolo').click();
   dev.draft('hero');
   rel02.schedule();rel02.schedule();step();
   const select=document.getElementById('renderResolution');
   select.value='balanced';select.dispatchEvent(new Event('change'));step();
   return {begin,fault,recovered,second,fatal,afterSchedule,menu,
    restarted:{...rel02.readiness(),queue:frameQueue(),ratio:dev.rendererInstance.getPixelRatio()}};
  },phase);
  assert.equal(result.fault.last.phase,phase);
  assert.equal(result.fault.last.classification,'recoverable-presentation');
  assert.equal(result.fault.last.attempt,1);
  assert.equal(result.fault.fatal,null);
  assert.equal(result.fault.queue,1);
  const dt=phase==='hud'?.06:.02;
  assert.ok(Math.abs(result.fault.time-result.begin-dt)<1e-8);
  assert.ok(Math.abs(result.recovered.time-result.begin-2*dt)<1e-8);
  for(const row of [result.fault,result.recovered]){
   assert.equal(row.autoClear,true);assert.equal(row.target,null);assert.equal(row.alpha,1);
  }
  assert.equal(result.second.last.attempt,2);
  assert.equal(result.second.queue,1);
  assert.equal(result.fatal.last.attempt,3);
  assert.equal(result.fatal.fatal,'persistent-presentation');
  assert.equal(result.fatal.dialog,true);
  assert.equal(result.fatal.focused,'leaveFailedFrame');
  assert.equal(result.fatal.queue,0);
  assert.equal(result.afterSchedule,0);
  assert.equal(result.menu.fatal,null);
  assert.equal(result.menu.menu,true);
  assert.equal(result.menu.dialog,false);
  assert.equal(result.menu.queue,1);
  assert.equal(result.restarted.phase,'combat');
  assert.equal(result.restarted.queue,1);
  assert.equal(result.restarted.ratio,1.2);
  assert.deepEqual(errors,[]);
 });
}

test('a presentation retry does not replay an authoritative spawn',async t=>{
 const {page}=await newGame(t);
 const result=await page.evaluate(()=>{
  rel02.start();stepFrame();
  const previousId=rel02.scheduleSpawn(),before=rel02.spawns();
  const restore=rel02.fault('main-scene');stepFrame();restore();
  const afterFailedRender=rel02.spawns();stepFrame();
  return {previousId,before,afterFailedRender,afterRetry:rel02.spawns(),queue:frameQueue()};
 });
 assert.equal(result.afterFailedRender.nextId,result.previousId+1);
 assert.deepEqual(result.afterFailedRender.ids,[result.previousId+1]);
 assert.equal(result.afterFailedRender.queued,result.before.queued-1);
 assert.deepEqual(result.afterRetry,result.afterFailedRender);
 assert.equal(result.queue,1);
});

test('a healthy presentation streak rearms the bounded retry policy',async t=>{
 const {page}=await newGame(t);
 const result=await page.evaluate(()=>{
  rel02.start();stepFrame();
  const attempts=[];
  for(const healthy of [9,10,0]){
   const restore=rel02.fault('main-scene');stepFrame();restore();
   attempts.push(window.__VEILWARDS_DEV__.runtimeFailure().last.attempt);
   for(let i=0;i<healthy;i++)stepFrame();
  }
  return {attempts,queue:frameQueue()};
 });
 assert.deepEqual(result,{attempts:[1,2,1],queue:1});
});

test('host display failure preserves valid snapshots and failed authority blocks publication and commands',async t=>{
 const {page:host,errors}=await newGame(t,{multiplayer:true});
 const {page:guest}=await newGame(t,{multiplayer:true});
 const start=await host.evaluate(()=>{
  rel02.start([0,1]);window.messages=rel02.transport('host');
  rel02.setCommandTarget();stepFrame(300);
  return messages.filter(m=>m[0]==='state').at(-1)[1];
 });
 await guest.evaluate(packet=>{
  rel02.transport('guest');rel02.receive('state',packet,'host');stepFrame(300);
 },start);
 const live=await host.evaluate(()=>{
  const restore=rel02.fault('main-scene');stepFrame(300);restore();
  const snapshot=messages.filter(m=>m[0]==='state').at(-1)[1];
  const order={squadId:1,seq:1,action:{type:'hold'}};
  rel02.receive('cmd',order,'guest');rel02.receive('cmd',order,'guest');
  return {snapshot,live:rel02.results(),acks:messages.filter(m=>m[0]==='orderAck').map(m=>m[1].accepted)};
 });
 assert.ok(live.snapshot.time>start.time);
 assert.deepEqual(live.acks,[true,false]);
 assert.equal(live.live.seq,1);
 assert.deepEqual(live.live.route,[]);
 await guest.evaluate(packet=>rel02.receive('state',packet,'host'),live.snapshot);
 const fatal=await host.evaluate(()=>{
  const dev=window.__VEILWARDS_DEV__,before=rel02.results();
  const restore=rel02.fault('authority-update');
  stepFrame(300);restore();
  const partial=rel02.results();
  rel02.receive('cmd',{squadId:1,seq:2,action:{type:'hold'}},'guest');
  dev.command(0,{type:'hold'});const targeted=rel02.attemptSend();
  rel02.schedule();
  const stopped={...dev.runtimeFailure(),queue:frameQueue()};
  const after=rel02.results(),snapshots=messages.filter(m=>m[0]==='state').length,acks=messages.filter(m=>m[0]==='orderAck').length;
  document.getElementById('leaveFailedFrame').click();stepFrame();
  return {before,partial,after,stopped,acks,snapshots,targeted,
   menu:{...rel02.readiness(),mode:rel02.results().mode,queue:frameQueue(),fatal:dev.runtimeFailure().fatal}};
 });
 assert.equal(fatal.partial.beacon,fatal.before.beacon-7);
 assert.ok(fatal.partial.time>fatal.before.time);
 assert.deepEqual(fatal.after,fatal.partial);
 assert.equal(fatal.stopped.fatal,'authoritative-failure');
 assert.equal(fatal.stopped.last.phase,'authority-update');
 assert.equal(fatal.stopped.last.role,'host');
 assert.equal(fatal.stopped.queue,0);
 assert.equal(fatal.acks,2);
 assert.equal(fatal.snapshots,2);
 assert.equal(fatal.targeted,false);
 assert.equal(fatal.menu.mode,'solo');
 assert.equal(fatal.menu.fatal,null);
 assert.equal(fatal.menu.menu,true);
 assert.equal(fatal.menu.queue,1);
 assert.equal(await guest.evaluate(()=>rel02.results().received),2);
 assert.deepEqual(errors,[]);
});

test('guest rendering can recover, but a partial guest update stops local presentation',async t=>{
 const {page}=await newGame(t,{multiplayer:true});
 const result=await page.evaluate(()=>{
  const dev=window.__VEILWARDS_DEV__;
  rel02.start();const packet=rel02.packet();
  rel02.transport('guest');rel02.receive('state',packet,'host');stepFrame(300);
  const restoreRender=rel02.fault('main-scene');stepFrame();restoreRender();
  const transient={...dev.runtimeFailure(),queue:frameQueue()};
  const restoreUpdate=rel02.fault('guest-update');stepFrame();restoreUpdate();
  const fatal={...dev.runtimeFailure(),queue:frameQueue(),time:rel02.results().time};
  rel02.receive('state',packet,'host');
  const after=rel02.results().time;
  document.getElementById('leaveFailedFrame').click();stepFrame();
  return {transient,fatal,after,menu:{...rel02.readiness(),queue:frameQueue()}};
 });
 assert.equal(result.transient.fatal,null);
 assert.equal(result.transient.last.role,'guest');
 assert.equal(result.transient.queue,1);
 assert.equal(result.fatal.fatal,'guest-state-failure');
 assert.equal(result.fatal.last.phase,'guest-update');
 assert.equal(result.fatal.queue,0);
 assert.equal(result.after,result.fatal.time);
 assert.equal(result.menu.menu,true);
 assert.equal(result.menu.queue,1);
});

test('an authoritative fault in Performance Lab also cleans up and stays stopped',async t=>{
 const {page}=await newGame(t);
 const result=await page.evaluate(()=>{
  const dev=window.__VEILWARDS_DEV__;
  dev.benchmark.start({scenario:'training-50-idle',shadows:'off',renderResolution:'performance'});
  stepFrame(10020);stepFrame();
  const restore=rel02.fault('authority-update');
  let message;
  try{stepFrame();}catch(error){message=error.message;}
  restore();
  return {message,runtime:dev.runtimeFailure(),queue:frameQueue(),bench:dev.benchmark.status(),
   ratio:dev.rendererInstance.getPixelRatio(),shadows:dev.shadowsEnabled()};
 });
 assert.equal(result.message,'injected authority-update');
 assert.equal(result.runtime.fatal,'authoritative-failure');
 assert.equal(result.queue,0);
 assert.equal(result.bench.phase,'render-failed');
 assert.equal(result.ratio,1);
 assert.equal(result.shadows,true);
});

test('a failed menu reset leaves the original fault and reload action available',async t=>{
 const {page}=await newGame(t);
 const result=await page.evaluate(()=>{
  const dev=window.__VEILWARDS_DEV__;
  rel02.start();stepFrame();
  const authority=rel02.fault('authority-update');
  stepFrame();authority();
  const hud=rel02.fault('hud');
  document.getElementById('leaveFailedFrame').click();
  const blocked={...dev.runtimeFailure(),queue:frameQueue(),dialog:rel02.readiness().dialog,
   reload:!document.getElementById('reloadFailedFrame').disabled};
  hud();
  document.getElementById('leaveFailedFrame').click();
  document.getElementById('leaveFailedFrame').click();
  return {blocked,menu:rel02.readiness().menu,queue:frameQueue()};
 });
 assert.equal(result.blocked.last.classification,'authoritative-failure');
 assert.equal(result.blocked.exit.classification,'exit-failed');
 assert.equal(result.blocked.queue,0);
 assert.equal(result.blocked.dialog,true);
 assert.equal(result.blocked.reload,true);
 assert.equal(result.menu,true);
 assert.equal(result.queue,1);
});
