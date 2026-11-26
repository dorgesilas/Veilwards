import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,launchOptions} from './silhouette-fixture.mjs';

const require=createRequire(import.meta.url);
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const previous=process.env.REL02B_PREVIOUS_DIST;
const readBuild=name=>readFile(previous?join(previous,name):new URL('../dist/'+name,import.meta.url),'utf8');
const [solo,online,engine]=await Promise.all([buildName,'index.html','game3d.mjs'].map(readBuild));
const origin='http://rel02b.veilwards.test';
const end='scheduleFrame();\n})();';
let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());

function instrument(source){
 assert.ok(source.includes(end));
 return source.replace(end,`
 function faultMethod(object,key,when=()=>true,after=false){
  const original=object[key];
  object[key]=function(...args){
   const result=after?original.apply(this,args):undefined;
   if(when(...args))throw Error('injected '+key);
   return after?result:original.apply(this,args);
  };
  return ()=>{object[key]=original;};
 }
 window.review={
  start(owners=[0]){
   startDraft(owners,benchmarkDraftRandom());
   for(const owner of owners)if(!draftPick(owner,'hero'))throw Error('draft failed');
   setSelected(0);
  },
  camera(on){
   cameraFollow.active=on;cameraFollow.restore=null;cameraFollow.span=cameraRig.span;
  },
  select(on){if(on)setSelected(0);else replaceViewerSelection([]);},
  fault(phase){
   if(phase==='camera'){
    const original=stepCameraFollow;
    stepCameraFollow=dt=>{if(cameraFollow.active)throw Error('injected camera');return original(dt);};
    return ()=>{stepCameraFollow=original;};
   }
   if(phase==='authority-loop'){
    const original=update;
    update=()=>{throw Error('injected authority loop');};
    return ()=>{update=original;};
   }
   if(phase==='authority'){
    const original=phase2UpdateSecondaryArrows;
    phase2UpdateSecondaryArrows=()=>{state.beacon--;throw Error('injected authority');};
    return ()=>{phase2UpdateSecondaryArrows=original;};
   }
   const scenes={main:scene,mask:selectedOutlineMaskScene,composite:selectedOutlineScreenScene};
   return faultMethod(renderer,'render',target=>target===scenes[phase]);
  },
  once(phase){const restore=this.fault(phase);try{tick();}finally{restore();}},
  advance(count){for(let i=0;i<count&&queueSize();i++)tick();},
  state(){
   const dialog=$('frameFailureDialog');
   return {...window.__VEILWARDS_DEV__.runtimeFailure(),mode:net.mode,phase:state.phase,
    target:renderer.getRenderTarget()===selectedOutlineMaskTarget?'mask':renderer.getRenderTarget()?'other':'screen',
    dialog:dialog.open,menu:!$('mainMenu').hidden,time:state.time,beacon:state.beacon,
    ratio:renderer.getPixelRatio(),shadows:shadowsEnabled,queue:queueSize(),receive:net.recvCount,
    candidateCount:net.candidates.size,enemies:state.enemies.length,armed:armedTacticalMode,
    captures:[...activeCanvasPointers.keys()].filter(id=>canvas.hasPointerCapture(id)).length,
    held:typeof hold!=='undefined'&&!!hold, popup:!popup.hidden,placing:trainingPlacementArmed,
    closeLabel:$('frameFailureMessage').textContent};
  },
  failRenderRestore(remaining=1){
   const original=renderer.setRenderTarget;
   renderer.setRenderTarget=function(target,...args){
    if(remaining&&target===null&&renderer.getRenderTarget()===selectedOutlineMaskTarget){
     remaining--;throw Error('injected outline target restoration');
    }
    return original.call(this,target,...args);
   };
  },
  auditMain(){
   const original=renderer.render,result=[];
   renderer.render=function(source,...args){
    if(source===scene)result.push(renderer.getRenderTarget()===selectedOutlineMaskTarget?'mask':'screen');
    return original.call(this,source,...args);
   };
   return result;
  },
  preparePointer(){
   startTrainingGround();
   $('trainingFaction').value='ally';$('trainingUnit').value='hero:vanguard';
   $('trainingPlace').click();trainingSpawnAt(9,7);
   $('trainingFaction').value='enemy';
   armTacticalMode('attackMove');
   const rect=canvas.getBoundingClientRect();
   for(let x=30;x<rect.width-20;x+=25){
    for(let y=70;y<rect.height-45;y+=20){
     const tile=pickTile({x,y}),px=rect.left+x,py=rect.top+y;
     if(tile&&!blocked(tile.x,tile.z)&&document.elementFromPoint(px,py)===canvas)return {x:px,y:py};
    }
   }
   throw Error('no visible battlefield tile');
  },
  armFormationHold(){
   const trigger=document.querySelector('.currentForm');
   if(!trigger)throw Error('missing formation button');
   trigger.dispatchEvent(new PointerEvent('pointerdown',{pointerId:88,pointerType:'touch',bubbles:true}));
  },
  directSpawn(){return trainingSpawnAt(9,7);},
  failLogging(){return faultMethod(console,'warn');},
  failModal(){return faultMethod($('frameFailureDialog'),'showModal');},
  benchmark(){
   const select=$('renderResolution');select.value='balanced-high';select.dispatchEvent(new Event('change'));
   window.__VEILWARDS_DEV__.benchmark.start({scenario:'training-50-idle',renderResolution:'performance',shadows:'off'});
   tick(10020);tick();
  },
  benchStatus(){return window.__VEILWARDS_DEV__.benchmark.status().phase;},
  transport(mode,leave=()=>{}){
   const host={slot:0,peerId:'host',name:'Host'},guest={slot:1,peerId:'guest',name:'Guest'};
   const messages=[];
   net.mode=mode;net.room='ABC123';net.members=[host,guest];net.slot=mode==='host'?0:1;net.intent=mode==='connecting'?'guest':null;
   net.peers=new Map([['guest',1]]);net.hostPeer=mode==='guest'?'host':null;
   const channel={makeAction(type){return {send(data){messages.push([type,JSON.parse(JSON.stringify(data))]);return Promise.resolve();}};},leave};
   net.channel=channel;configureActions(channel);
   const actions=net.actions;
   return {messages,discover:channel.onPeerJoin,depart:channel.onPeerLeave,
    emit(type,event,peerId='host'){return actions[type].onMessage(event,{peerId});}};
  },
  packet(){return JSON.parse(JSON.stringify(packState()));},
  snapshot(){sendSnapshot();},
  commandFault(){
   const original=applyAction;
   applyAction=(...args)=>{original(...args);state.beacon-=7;throw Error('injected host command');};
   return ()=>{applyAction=original;};
  },
  snapshotFault(){
   const original=visualGuestImpacts;
   visualGuestImpacts=()=>{throw Error('injected guest snapshot');};
   return ()=>{visualGuestImpacts=original;};
  },
  sequence(){return state.squads[1]?.lastMoveSeq??null;},
  stubJoin(){
   const joins=[];
   p2pLibrary=Promise.resolve({selfId:'local',joinRoom(_config,code){
    joins.push(code);
    return {makeAction(){return {send(){}};},leave(){}};
   }});
   return joins;
  },
  leave(){$('leaveFailedFrame').click();}
 };
 `+end);
}
async function newGame(t,{multiplayer=false,large=false}={}){
 const page=await browser.newPage({viewport:large?{width:960,height:540}:{width:480,height:270}});
 t.after(()=>page.close());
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
  window.queueSize=()=>queue.length;
  window.tick=(ms=20)=>{
   if(queue.length!==1)throw Error('Unexpected queue: '+queue.length);
   time+=ms;
   try{queue.shift()(time);return null;}catch(error){return error.message;}
  };
 });
 await page.goto(origin);
 await page.waitForFunction(()=>!!window.review,null,{polling:50,timeout:15000});
 return page;
}

for(const phase of ['camera','mask','composite']){
 test('V01 inactive '+phase+' does not earn recovery credit',async t=>{
  const page=await newGame(t);
  const rows=await page.evaluate(phase=>{
   const activate=phase==='camera'?review.camera:review.select;
   review.start();
   const rows=[];
   for(let i=0;i<3;i++){
    activate(true);review.once(phase);rows.push(review.state());
    if(i<2){activate(false);review.advance(12);}
   }
   return rows.map(row=>[row.last.attempt,row.fatal]);
  },phase);
  t.diagnostic(JSON.stringify(rows));
  assert.deepEqual(rows,previous?[[1,null],[1,null],[1,null]]:
   [[1,null],[2,null],[3,'persistent-presentation']]);
 });
}
test('V01 alternating paths keep sharing the unresolved budget',async t=>{
 const page=await newGame(t);
 const attempts=await page.evaluate(()=>{
  review.start();review.camera(true);review.once('camera');review.camera(false);review.advance(11);
  review.once('main');review.advance(11);
  review.camera(true);review.once('camera');return review.state();
 });
 t.diagnostic(JSON.stringify(attempts));
 assert.equal(attempts.last.attempt,previous?1:3);
 assert.equal(attempts.fatal,previous?null:'persistent-presentation');
});
test('V01 ten executions of both outstanding paths rearm the episode',async t=>{
 const page=await newGame(t);
 const row=await page.evaluate(()=>{
  review.start();review.camera(true);review.once('camera');
  review.camera(false);review.once('mask');review.advance(10);
  review.camera(true);review.advance(10);
  review.once('camera');return review.state();
 });
 assert.equal(row.last.attempt,1);
 assert.equal(row.last.phase,'camera');
 assert.equal(row.fatal,null);
});

test('V02 failed outline restoration cannot feed another battlefield submission',async t=>{
 const page=await newGame(t);
 const rows=await page.evaluate(()=>{
  review.start();review.failRenderRestore();const targets=review.auditMain();
  tick();
  const after=review.state();
  review.advance(11);
  const continued=review.state(),beforeExit=targets.slice();
  review.leave();
  review.advance(2);
  return {after,continued,beforeExit,targets,exit:review.state()};
 });
 t.diagnostic(JSON.stringify(rows));
 assert.equal(rows.after.target,'mask');
 if(previous){
  assert.equal(rows.after.fatal,null);
  assert.ok(rows.beforeExit.includes('mask'));
  assert.ok(rows.continued.time>rows.after.time);
 }else{
  assert.equal(rows.after.fatal,'renderer-state-failure');
  assert.equal(rows.after.last.phase,'outline-mask');
  assert.deepEqual(rows.beforeExit,['screen']);
  assert.equal(rows.continued.time,rows.after.time);
  assert.equal(rows.exit.target,'screen');
  assert.equal(rows.exit.fatal,null);
  assert.equal(rows.exit.queue,1);
  assert.ok(rows.targets.every(target=>target==='screen'));
 }
});

test('V03 a real captured pointer and a hold timer cannot complete against a stopped Training session',async t=>{
 const page=await newGame(t,{large:true});
 const point=await page.evaluate(()=>review.preparePointer());
 await page.mouse.move(point.x,point.y);
 await page.mouse.down();
 const captured=await page.evaluate(()=>{
  review.armFormationHold();
  const held=review.state();review.once('authority');
  return held;
 });
 assert.equal(captured.captures,1);
 assert.equal(captured.placing,true);
 assert.equal(captured.held,true);
 assert.equal(captured.popup,false);
 await page.mouse.up();
 await page.waitForTimeout(400);
 const stopped=await page.evaluate(()=>review.state());
 t.diagnostic(JSON.stringify({captured,stopped}));
 assert.equal(stopped.fatal,'authoritative-failure');
 assert.equal(stopped.enemies,previous?1:0);
 assert.equal(stopped.popup,!!previous);
 if(!previous){
  assert.equal(stopped.captures,0);assert.equal(stopped.held,false);
  assert.equal(stopped.placing,false);assert.equal(stopped.armed,'neutral');
  assert.equal(await page.evaluate(()=>review.directSpawn()),false);
  await page.evaluate(()=>{review.leave();review.start();tick();});
  assert.equal((await page.evaluate(()=>review.state())).fatal,null);
 }
});

test('V04 a throwing logger cannot block fatal controls or replace the cause',async t=>{
 const page=await newGame(t);
 const row=await page.evaluate(()=>{
  review.start();const restore=review.failLogging();review.once('authority');restore();return review.state();
 });
 t.diagnostic(JSON.stringify(row));
 assert.equal(row.last.message,'injected authority');
 assert.equal(row.dialog,!previous);
 assert.equal(row.queue,0);
});
test('V04 native modal failure leaves a usable fallback and always cleans up an active Lab',async t=>{
 const page=await newGame(t);
 const failure=await page.evaluate(()=>{
  review.benchmark();const replace=review.failModal();review.once('authority');replace();
  return {...review.state(),bench:review.benchStatus()};
 });
 if(!previous)await page.getByRole('button',{name:'Return to menu'}).click();
 const result={failure,exit:await page.evaluate(()=>review.state())};
 t.diagnostic(JSON.stringify(result));
 assert.equal(result.failure.last.message,'injected authority');
 assert.equal(result.failure.dialog,!previous);
 assert.equal(result.failure.bench,previous?'capture':'render-failed');
 assert.equal(result.failure.ratio,previous?1:1.4);
 assert.equal(result.failure.shadows,!previous);
 if(!previous){assert.equal(result.exit.menu,true);assert.equal(result.exit.queue,1);}
});

test('V05 a host command that throws after mutation blocks snapshots and sequence replay',async t=>{
 const page=await newGame(t,{multiplayer:true});
 const rows=await page.evaluate(async()=>{
  review.start([0,1]);const room=review.transport('host');tick(300);
  await new Promise(resolve=>setTimeout(resolve,0));
  const order={seq:17,squadId:1,action:{type:'hold'}};
  const restore=review.commandFault();
  let thrown=null;
  try{room.emit('cmd',order,'guest');}catch(error){thrown=error.message;}
  restore();
  const partial={...review.state(),seq:review.sequence()};
  review.advance(15);review.snapshot();room.emit('cmd',order,'guest');
  return {partial,after:{...review.state(),seq:review.sequence()},thrown,
   snapshots:room.messages.filter(([type])=>type==='state').map(([,data])=>data.beacon),
   acks:room.messages.filter(([type])=>type==='orderAck').map(([,data])=>data.accepted)};
 });
 t.diagnostic(JSON.stringify(rows));
 assert.equal(rows.partial.seq,null);
 assert.equal(rows.partial.fatal,previous?null:'authoritative-failure');
 assert.equal(rows.thrown,previous?'injected host command':null);
 assert.equal(rows.after.seq,previous?17:null);
 assert.deepEqual(rows.acks,previous?[true]:[]);
 assert.deepEqual(rows.snapshots,previous?[220,213]:[220]);
 if(!previous)assert.equal(rows.after.time,rows.partial.time);
});
test('V05 a guest does not progress after partial snapshot application',async t=>{
 const page=await newGame(t,{multiplayer:true});
 const rows=await page.evaluate(()=>{
  review.start();const initial=review.packet(),guest=review.transport('guest');
  guest.emit('state',initial);tick();
  const partial=review.packet();partial.time=3;partial.beacon=111;
  const restore=review.snapshotFault();
  let thrown=null;
  try{guest.emit('state',partial);}catch(error){thrown=error.message;}
  restore();
  const after=review.state();review.advance(3);
  return {thrown,after,later:review.state()};
 });
 t.diagnostic(JSON.stringify(rows));
 assert.equal(rows.after.beacon,111);
 assert.equal(rows.after.fatal,previous?null:'guest-state-failure');
 if(previous)assert.ok(rows.later.time>rows.after.time);
 else{assert.equal(rows.later.time,rows.after.time);assert.equal(rows.after.last.phase,'guest-snapshot');}
});

test('V06 stopped handshakes ignore discovery, welcome, reject and old hello',async t=>{
 const page=await newGame(t,{multiplayer:true});
 const rows=await page.evaluate(()=>{
  review.start();let room=review.transport('connecting');
  review.once('authority');
  const stopped=review.state();room.discover('host');const discovery=review.state();
  room.emit('reject',{reason:'late rejection'});const rejection=review.state();
  room.emit('welcome',{protocol:438,slot:1,members:[{slot:0,peerId:'host',name:'Host'}]});
  const welcomeAfterReject=review.state(),first=room.messages.map(([key])=>key);
  review.leave();review.start();room=review.transport('connecting');review.once('authority');
  room.emit('welcome',{protocol:438,slot:1,members:[{slot:0,peerId:'host',name:'Host'}]});
  const welcome=review.state();
  return {stopped,discovery,rejection,welcomeAfterReject,welcome,first};
 });
 t.diagnostic(JSON.stringify(rows));
 assert.equal(rows.discovery.candidateCount,previous?1:0);
 assert.equal(rows.rejection.mode,previous?'solo':'connecting');
 assert.equal(rows.welcome.mode,previous?'guest':'connecting');
 assert.deepEqual(rows.first,previous?['hello']:[]);
 if(!previous)assert.equal(rows.rejection.phase,rows.stopped.phase);
});

test('V06 late hello and peer departure cannot change a stopped host',async t=>{
 const page=await newGame(t,{multiplayer:true});
 const rows=await page.evaluate(()=>{
  review.start([0,1]);const host=review.transport('host');review.once('authority');
  host.emit('hello',{protocol:438,name:'Guest'},'guest');host.depart('guest');return host.messages;
 });
 assert.deepEqual(rows,[]);
});

test('V07 a rejecting room close stays stopped, and a later successful exit detaches old callbacks',async t=>{
 const page=await newGame(t,{multiplayer:true});
 const rows=await page.evaluate(async()=>{
  review.start([0,1]);let closeCalls=0,resolveClose;
  const old=review.transport('host',()=>{
   if(++closeCalls===1)return Promise.reject(Error('injected room close rejection'));
   return new Promise(resolve=>{resolveClose=resolve;});
  });
  review.once('authority');review.leave();review.leave();
  await new Promise(resolve=>setTimeout(resolve,0));
  const rejected={...review.state(),closeCalls};
  review.leave();review.leave();
  const pending={...review.state(),closeCalls};
  if(resolveClose)resolveClose();
  await new Promise(resolve=>setTimeout(resolve,0));
  const resumed=review.state();
  review.start();const replacement=review.transport('connecting');
  old.discover('stale');old.emit('welcome',{protocol:438,slot:1,members:[{slot:0,peerId:'host'}]});
  old.emit('reject',{reason:'stale'});old.depart('guest');
  return {rejected,pending,resumed,replacement:review.state(),messages:replacement.messages};
 });
 t.diagnostic(JSON.stringify(rows));
 assert.equal(rows.rejected.closeCalls,1);
 assert.equal(rows.rejected.fatal,previous?null:'authoritative-failure');
 assert.equal(rows.rejected.dialog,!previous);
 assert.equal(rows.rejected.exit?.message,previous?undefined:'injected room close rejection');
 assert.equal(rows.pending.closeCalls,previous?1:2);
 assert.equal(rows.resumed.fatal,null);
 assert.equal(rows.resumed.menu,true);
 assert.equal(rows.resumed.queue,1);
 assert.equal(rows.replacement.mode,previous?'guest':'connecting');
 if(!previous)assert.equal(rows.replacement.candidateCount,0);
});

test('V02 a retry of renderer cleanup must succeed before the failed session can exit',async t=>{
 if(previous){t.skip('additional corrective coverage');return;}
 const page=await newGame(t);
 const rows=await page.evaluate(()=>{
  review.start();review.failRenderRestore(2);review.once('mask');
  const failed=review.state();
  review.leave();const exitFailure=review.state();
  review.leave();review.advance(2);
  return {failed,exitFailure,resumed:review.state()};
 });
 assert.equal(rows.failed.fatal,'renderer-state-failure');
 assert.equal(rows.failed.last.message,'injected render');
 assert.equal(rows.failed.issues.outline.message,'injected outline target restoration');
 assert.equal(rows.exitFailure.fatal,'renderer-state-failure');
 assert.equal(rows.exitFailure.exit.phase,'session-exit');
 assert.equal(rows.exitFailure.queue,0);
 assert.equal(rows.exitFailure.dialog,true);
 assert.equal(rows.resumed.fatal,null);
 assert.equal(rows.resumed.target,'screen');
 assert.equal(rows.resumed.queue,1);
});

test('V07 a pending pre-fault Retry Join cannot reopen a room after the menu is restored',async t=>{
 const page=await newGame(t,{multiplayer:true});
 const rows=await page.evaluate(async()=>{
  let finishClose;
  review.transport('connecting',()=>new Promise(resolve=>{finishClose=resolve;}));
  const calls=review.stubJoin();
  const retry=document.getElementById('retryRoom').onclick();
  review.once('authority-loop');
  review.leave();
  const before=review.state();
  finishClose();await retry;
  return {before,after:review.state(),calls};
 });
 t.diagnostic(JSON.stringify(rows));
 assert.equal(rows.before.fatal,null);
 assert.equal(rows.before.mode,'solo');
 assert.equal(rows.after.mode,previous?'connecting':'solo');
 assert.deepEqual(rows.calls,previous?['ABC123']:[]);
});
